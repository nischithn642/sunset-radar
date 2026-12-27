// Step 5. Fetch every quoted line again from GitHub, at the saved commit, and compare it with the list.
import { mask } from "./lib/detect.ts";
import { pool, readJson, UA, writeJson } from "./lib/http.ts";
import type { Lead } from "./4-rank.ts";

const { leads } = readJson<{ leads: Lead[] }>("data/leads.json");
const lines = leads.flatMap((l) => l.signals.flatMap((s) => s.evidence.map((e) => ({ org: l.org, repo: l.repo, commit: l.commit, ...e }))));
const bad: string[] = [];
const files = new Map<string, Promise<string | null>>();
await pool(lines, 16, async (e) => {
  const url = `https://raw.githubusercontent.com/${e.repo}/${e.commit}/${e.path.split("/").map(encodeURIComponent).join("/")}`;
  if (!files.has(url)) files.set(url, fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(20_000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null));
  const text = await files.get(url)!;
  const line = text?.split("\n")[e.line - 1];
  if (line === undefined || mask(line.trim()).slice(0, 180) !== e.code) bad.push(`${e.org} ${e.path}:${e.line}${text === null ? " (file did not load)" : ""}`);
});
writeJson("cache/lines.json", { checked: lines.length, matched: lines.length - bad.length, bad });
console.log(`${lines.length} quoted lines, ${lines.length - bad.length} match`, bad);
