// Runs after the site build. Writes finished HTML into each page, turns the skill's Markdown into guide pages,
// and packs the same Markdown as downloads: one file per fix, one file with everything, and the installable skill.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";
import { Marked } from "marked";
import { FIXES } from "../web/src/fixes.ts";
import { bundle, DIR, files, reference, zipSkill } from "./pack.ts";
const { render, renderFix } = await import(pathToFileURL(resolve("cache/ssr/prerender.js")).href);

const save = (file: string, html: string) => { writeFileSync(file, html); console.log(file, Math.round(html.length / 1024) + " KB"); };
const guide = readFileSync("dist/guide/index.html", "utf8");
for (const [page, file] of [["radar", "dist/index.html"], ["guide", "dist/guide/index.html"], ["method", "dist/method/index.html"]])
  save(file, readFileSync(file, "utf8").replace("<!--app-->", () => render(page)));

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slugOf = (s: string) => s.toLowerCase().replace(/<[^>]+>|&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function toHtml(md: string) {
  const toc: [string, string][] = [];
  const m = new Marked({ renderer: {
    heading({ tokens, depth, text }) { const id = slugOf(text); if (depth === 2) toc.push([id, text.replace(/`/g, "")]); return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`; },
    code({ text }) { return `<div class="block"><pre><code>${esc(text)}</code></pre><button type="button" class="copy">Copy</button></div>\n`; },
    checkbox() { return '<span class="tick" aria-hidden="true"></span>'; },
    link({ href, tokens }) {
      const fix = /^(?:references\/)?([a-z-]+)\.md(#.*)?$/.exec(href);
      if (fix && FIXES.some((f) => f.slug === fix[1])) return `<a href="/guide/${fix[1]}/${fix[2] ?? ""}">${this.parser.parseInline(tokens)}</a>`;
      if (!/^(https:|#)/.test(href)) throw new Error(`Link would break on the site: ${href}`);
      return `<a href="${esc(href)}"${href[0] === "#" ? "" : ' target="_blank" rel="noreferrer"'}>${this.parser.parseInline(tokens)}</a>`;
    },
  } });
  const html = (m.parse(md) as string).replace(/<table>/g, '<div class="scroll"><table>').replace(/<\/table>/g, "</table></div>").replace(/<th>/g, '<th scope="col">');
  // Each part folds, with the first one open, so the page starts as a short list of steps.
  const folded = html.split(/(?=<h2 )/).filter((x) => x.trim()).map((part, i) => part.replace(/^(<h2 .*?<\/h2>)([\s\S]*)$/, (_, h: string, rest: string) => `<details${i ? "" : " open"}><summary>${h}</summary><div>${rest}</div></details>`)).join("");
  return { html: folded, toc };
}
for (const f of FIXES) {
  const { html, toc } = toHtml(reference(f.slug).replace(/^# .*\n+/, ""));
  mkdirSync(`dist/guide/${f.slug}`, { recursive: true });
  save(`dist/guide/${f.slug}/index.html`, guide.replace(/<title>.*?<\/title>/, `<title>${f.title}: leaving Lemon Squeezy | Sunset Radar</title>`)
    .replace(/(name="description" content=")[^"]*/, `$1${f.covers}.`).replace('data-page="guide"', `data-page="fix" data-slug="${f.slug}"`).replace("<!--app-->", () => renderFix({ slug: f.slug, html, toc })));
}
mkdirSync("dist/ai", { recursive: true });
for (const f of FIXES) copyFileSync(`skills/leave-lemon-squeezy/references/${f.slug}.md`, `dist/ai/${f.slug}.md`);
writeFileSync("dist/ai/leave-lemon-squeezy.md", bundle());
writeFileSync("dist/ai/leave-lemon-squeezy-skill.zip", zipSkill());
// The same folder again, laid out so that "npx skills add <this site>" can find it.
const list = files().map((f) => f.slice(DIR.length + 1)), about = /^description: (.+)$/m.exec(readFileSync(`${DIR}/SKILL.md`, "utf8"))![1].trim();
for (const f of list) { const to = `dist/.well-known/skills/leave-lemon-squeezy/${f}`; mkdirSync(dirname(to), { recursive: true }); copyFileSync(`${DIR}/${f}`, to); }
writeFileSync("dist/.well-known/skills/index.json", JSON.stringify({ skills: [{ name: "leave-lemon-squeezy", description: about, files: list }] }));
copyFileSync("data/leads.csv", "dist/leads.csv");
copyFileSync("video/launch.mp4", "dist/launch.mp4"); // The README links here: GitHub does not play a video file of this size.
