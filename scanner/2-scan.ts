// Step 2. Keep live repos owned by organisations, then read their code and record exact lines.
// Personal accounts are dropped here and never reach the output.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ACTIVE_SINCE } from "./config.ts";
import { newHits, scanFile, tidy, wanted, type Hits } from "./lib/detect.ts";
import { cached, getJson, pool, readJson, ROOT, sleep, UA, writeJson } from "./lib/http.ts";
import { readTarball } from "./lib/tar.ts";

type Found = { repo: string; source: string; ownerType?: string; homepage?: string | null; stars?: number; pushed?: string; archived?: boolean; fork?: boolean; description?: string | null; sizeKb?: number };
export type Repo = { repo: string; owner: string; sources: string[]; homepage: string | null; description: string | null; stars: number; pushed: string; sizeKb: number };
export type Org = { login: string; name: string | null; website: string | null; location: string | null; description: string | null; repos: number | null };
export type Scan = { sha: string | null; mb: number; files: number; status: "ok" | "too-big" | "gone" | "error"; hits: Hits };

const MAX_BYTES = 60_000_000;
const api = "https://repos.ecosyste.ms/api/v1/hosts/GitHub";

if (import.meta.main) {
const merged = new Map<string, Found & { sources: Set<string> }>();
for (const name of ["github", "packages", "code"]) {
  const file = `cache/found-${name}.json`;
  if (!existsSync(join(ROOT, file))) { console.log(`missing ${file}, skipped`); continue; }
  for (const f of readJson<Found[]>(file)) {
    const key = f.repo.toLowerCase();
    const had = merged.get(key);
    if (had) { had.sources.add(f.source); for (const [k, v] of Object.entries(f)) if ((had as any)[k] == null) (had as any)[k] = v; }
    else merged.set(key, { ...f, sources: new Set([f.source]) });
  }
}
const all = [...merged.values()];

// Fill in repo details for hits that came from code search only.
await pool(all.filter((r) => !r.pushed), 8, async (r) => {
  const d = await cached(`repo|${r.repo}`, async () => {
    const x = await getJson(`${api}/repositories/${encodeURIComponent(r.repo)}`).catch(() => null);
    return x && { homepage: x.homepage, stars: x.stargazers_count, pushed: x.pushed_at, archived: x.archived, fork: x.fork, description: x.description, sizeKb: x.size };
  });
  if (d) Object.assign(r, d);
});
const live = all.filter((r) => r.pushed && r.pushed.slice(0, 10) >= ACTIVE_SINCE && !r.fork && !r.archived);

// Look up each owner. Emails are never read into our data.
const owners = new Map<string, (Org & { kind: string }) | null>();
const logins = [...new Set(live.filter((r) => r.ownerType !== "User").map((r) => r.repo.split("/")[0]))];
await pool(logins, 10, async (login) => {
  owners.set(login, await cached(`owner|${login}`, async () => {
    const x = await getJson(`${api}/owners/${encodeURIComponent(login)}`).catch(() => null);
    return x && { kind: x.kind, login: x.login, name: x.name, website: x.website, location: x.location, description: x.description, repos: x.repositories_count };
  }));
});
const isOrg = (r: Found) => r.ownerType === "Organization" || owners.get(r.repo.split("/")[0])?.kind === "organization";
const orgRepos = live.filter(isOrg);
console.log(`candidates ${all.length} | active, not fork or archived ${live.length} | owned by an organisation ${orgRepos.length} (${new Set(orgRepos.map((r) => r.repo.split("/")[0])).size} organisations)`);
const sizes = orgRepos.map((r) => r.sizeKb ?? 0);
console.log(`listed size: total ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1e6)} GB, under 60 MB: ${sizes.filter((s) => s < 60_000).length}`);
if (process.argv.includes("--count")) process.exit();

async function scan(repo: string): Promise<Scan> {
  for (let i = 0; ; i++) {
    const h = newHits();
    try {
      const r = await fetch(`https://codeload.github.com/${repo}/tar.gz/HEAD`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(90_000) });
      if (r.status === 404) return { sha: null, mb: 0, files: 0, status: "gone", hits: h };
      if (!r.ok || !r.body) throw new Error(String(r.status));
      const t = await readTarball(r.body as any, wanted, (f) => scanFile(h, f.path, f.text), MAX_BYTES);
      return { sha: t.sha, mb: Math.round(t.bytes / 1e5) / 10, files: t.files, status: t.stopped ?? "ok", hits: tidy(h) };
    } catch { if (i >= 2) return { sha: null, mb: 0, files: 0, status: "error", hits: h }; await sleep(2000 * (i + 1)); }
  }
}

const limit = Number(process.argv.find((a) => a.startsWith("--max="))?.slice(6) ?? Infinity);
const todo = orgRepos.sort((a, b) => (a.sizeKb ?? 0) - (b.sizeKb ?? 0)).slice(0, limit);
const t0 = Date.now(); let done = 0, mb = 0;
const rows = await pool(todo, 12, async (r) => {
  const s = await cached(`scan10|${r.repo}`, () => scan(r.repo));
  mb += s.mb; if (++done % 50 === 0) console.log(`${done}/${todo.length} repos, ${Math.round(mb)} MB, ${Math.round((Date.now() - t0) / 1000)}s`);
  const login = r.repo.split("/")[0]; const o = owners.get(login);
  const org: Org = { login, name: o?.name ?? null, website: o?.website ?? null, location: o?.location ?? null, description: o?.description ?? null, repos: o?.repos ?? null };
  const repo: Repo = { repo: r.repo, owner: login, sources: [...r.sources], homepage: r.homepage ?? null, description: r.description ?? null, stars: r.stars ?? 0, pushed: r.pushed!.slice(0, 10), sizeKb: r.sizeKb ?? 0 };
  return { repo, org, scan: s };
});
writeJson("cache/scanned.json", rows);
const count = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).length;
console.log(`read ${rows.length} repos, ${Math.round(mb)} MB | ok ${count((r) => r.scan.status === "ok")} | too big ${count((r) => r.scan.status === "too-big")} | gone ${count((r) => r.scan.status === "gone")} | error ${count((r) => r.scan.status === "error")}`);
console.log(`with Lemon Squeezy code: ${count((r) => r.scan.hits.files > 0)} repos, ${new Set(rows.filter((r) => r.scan.hits.files > 0).map((r) => r.org.login)).size} organisations`);
writeJson("cache/funnel.json", { candidates: all.length, active: live.length, orgRepos: orgRepos.length, orgs: new Set(orgRepos.map((r) => r.repo.split("/")[0])).size, read: count((r) => r.scan.status === "ok"), tooBig: count((r) => r.scan.status === "too-big"), failed: count((r) => ["gone", "error"].includes(r.scan.status)), withCode: count((r) => r.scan.hits.files > 0) });
}
