// Writes the finished HTML into each page, so the list is readable before any script runs.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { render } = await import(pathToFileURL(resolve("cache/ssr/prerender.js")).href);
for (const [page, file] of [["radar", "dist/index.html"], ["guide", "dist/guide/index.html"], ["method", "dist/method/index.html"]]) {
  const html = readFileSync(file, "utf8").replace("<!--app-->", () => render(page));
  writeFileSync(file, html);
  console.log(file, Math.round(html.length / 1024) + " KB");
}
copyFileSync("data/leads.csv", "dist/leads.csv");
