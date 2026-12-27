// Copies real numbers and real code lines from the scan into the video. Run it again after a new scan.
import { readFileSync, writeFileSync } from "node:fs";
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const { meta, leads } = read("leads.json");
const seen = new Set(), lines = [];
for (const l of leads) for (const s of l.signals) for (const e of s.evidence) {
  if (e.code.length < 24 || e.code.length > 62 || !/lemon/i.test(e.code + e.path) || /=$|\[(hidden|email)\]/.test(e.code) || seen.has(e.code)) continue;
  if (lines.filter((x) => x.org === l.org).length >= 2) continue;
  seen.add(e.code); lines.push({ org: l.org, path: e.path.split("/").slice(-2).join("/") + ":" + e.line, code: e.code });
}
const top = leads[0], first = top.signals[0].evidence[0];
writeFileSync(new URL("assets/data.js", import.meta.url), "window.DATA = " + JSON.stringify({ meta, scores: leads.map((l) => l.score), top: { repo: top.repo, path: first.path, line: first.line, code: first.code }, lines: lines.map(({ path, code }) => ({ path, code })) }) + ";\n");
console.log(lines.length, "code lines,", leads.length, "teams");
