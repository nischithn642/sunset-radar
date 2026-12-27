// Step 1. Collect candidate repos from three public sources. No login needed.
// Run one source with: node scanner/1-discover.ts github|packages|code
import { ACTIVE_SINCE, CODE_SEARCHES, PACKAGES, REPO_SEARCHES } from "./config.ts";
import { cached, getJson, pool, sleep, UA, writeJson } from "./lib/http.ts";

type Found = { repo: string; source: string; ownerType?: string; homepage?: string | null; stars?: number; pushed?: string; archived?: boolean; fork?: boolean; description?: string | null; sizeKb?: number };

const token = process.env.GITHUB_TOKEN;
const gh = { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
const gap = token ? 2_100 : 6_300; // 30 or 10 searches a minute

async function github(): Promise<Found[]> {
  const out = new Map<string, Found>();
  const search = (q: string, page: number) => cached(`gh|${q}|${page}`, async () => {
    await sleep(gap);
    const d = await getJson(`https://api.github.com/search/repositories?${new URLSearchParams({ q, per_page: "100", page: String(page) })}`, gh, 8);
    return { total: d.total_count, items: d.items.map((x: any): Found => ({ repo: x.full_name, source: "github-search", ownerType: x.owner.type, homepage: x.homepage, stars: x.stargazers_count, pushed: x.pushed_at, archived: x.archived, fork: x.fork, description: x.description, sizeKb: x.size })) };
  });
  const day = (t: number) => new Date(t).toISOString().slice(0, 10);
  // GitHub returns at most 1,000 results per search, so split busy date ranges in half.
  async function range(base: string, from: number, to: number): Promise<void> {
    const q = `${base} pushed:${day(from)}..${day(to)}`;
    const first = await search(q, 1);
    if (first.total > 1000 && to - from > 86_400_000) {
      const mid = from + Math.floor((to - from) / 2 / 86_400_000) * 86_400_000;
      await range(base, from, mid);
      return range(base, mid + 86_400_000, to);
    }
    console.log(q, first.total);
    for (const f of first.items) out.set(f.repo, f);
    for (let p = 2; p <= Math.ceil(Math.min(first.total, 1000) / 100); p++) for (const f of (await search(q, p)).items) out.set(f.repo, f);
  }
  const end = Date.UTC(2026, 11, 27);
  for (const base of REPO_SEARCHES) {
    // Recent pushes are the densest, so start with uneven slices to save requests.
    const cuts = [Date.parse(ACTIVE_SINCE), Date.UTC(2026, 3, 1), Date.UTC(2026, 6, 1), Date.UTC(2026, 8, 1), Date.UTC(2026, 9, 15), Date.UTC(2026, 10, 16), Date.UTC(2026, 11, 7), end + 86_400_000];
    for (let i = 0; i < cuts.length - 1; i++) await range(base, cuts[i], cuts[i + 1] - 86_400_000);
  }
  return [...out.values()];
}

async function packages(): Promise<Found[]> {
  const jobs = PACKAGES.flatMap((p) => Array.from({ length: 10 }, (_, i) => ({ ...p, page: i + 1 })));
  const lists = await pool(jobs, 6, (j) => cached(`eco|${j.ecosystem}|${j.name}|${j.page}`, async () => {
    const d = await getJson(`https://repos.ecosyste.ms/api/v1/usage/${j.ecosystem}/${encodeURIComponent(j.name)}/dependent_repositories?per_page=100&page=${j.page}`).catch(() => null);
    return (d ?? []).map((x: any): Found => ({ repo: x.full_name, source: `package:${j.name}`, homepage: x.homepage, stars: x.stargazers_count, pushed: x.pushed_at, archived: x.archived, fork: x.fork, description: x.description, sizeKb: x.size }));
  }));
  return lists.flat();
}

async function code(): Promise<Found[]> {
  const qs = [
    ...CODE_SEARCHES.wide.flatMap((query) => [{ query }, ...CODE_SEARCHES.languages.map((l) => ({ query, language: [l] }))]),
    ...CODE_SEARCHES.narrow.flatMap((query) => [{ query }, ...["TypeScript", "TSX", "JavaScript", "Python", "PHP"].map((l) => ({ query, language: [l] }))]),
  ];
  let failed = 0;
  const lists = await pool(qs, 4, (args) => cached(`grep|${JSON.stringify(args)}`, async () => {
    for (let i = 0; i < 4; i++) {
      try {
        const r = await fetch("https://mcp.grep.app", { method: "POST", signal: AbortSignal.timeout(15_000), headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", "User-Agent": UA }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "searchGitHub", arguments: args } }) });
        if (!r.ok) throw new Error(String(r.status));
        const line = (await r.text()).split("\n").filter((l) => l.startsWith("data:")).at(-1)!;
        return (JSON.parse(line.slice(5)).result?.content ?? []).map((c: any) => /Repository: (\S+)/.exec(c.text)?.[1]).filter(Boolean) as string[];
      } catch { await sleep(1500 * (i + 1)); }
    }
    failed++;
    return [] as string[];
  }));
  console.log(`grep.app: ${qs.length} searches, ${failed} failed`);
  return lists.flat().map((repo) => ({ repo, source: "grep.app" }));
}

const which = process.argv[2] ?? "all";
for (const [name, run] of Object.entries({ packages, code, github })) {
  if (which !== "all" && which !== name) continue;
  const t = Date.now();
  const found = await run();
  writeJson(`cache/found-${name}.json`, found);
  console.log(`${name}: ${new Set(found.map((f) => f.repo)).size} repos in ${Math.round((Date.now() - t) / 1000)}s`);
}
