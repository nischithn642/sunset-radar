#!/usr/bin/env node
// Finds every place a project uses Lemon Squeezy and sorts it by the kind of work it needs.
// Usage: node find.mjs [folder] [--json]     Needs Node 18 or newer. Reads files only: no network, no changes.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const args = process.argv.slice(2), json = args.includes("--json"), root = resolve(args.find((a) => !a.startsWith("--")) ?? ".");
if (!existsSync(root)) { console.error(`No such folder: ${root}`); process.exit(2); }

const EVENTS = "order_(?:created|refunded)|dispute_(?:created|resolved)|customer_updated|subscription_(?:created|updated|cancelled|resumed|expired|paused|unpaused|migrated|plan_changed|payment_(?:success|failed|recovered|refunded))|license_key_(?:created|updated)|affiliate_activated";
const KINDS = [
  ["license", "License keys", "license-keys.md", /api\.lemonsqueezy\.com\/v1\/(licenses|license-keys|license-key-instances)\b|\/licenses\/(activate|validate|deactivate)\b|\b(activateLicense|validateLicense|deactivateLicense|listLicenseKeys|getLicenseKey|updateLicenseKey|LemonSqueezyLicens\w*)\s*\(/],
  ["webhook", "Webhooks", "webhooks.md", /LEMON_?SQUEEZY_(WEBHOOK_)?(SIGNING_)?SECRET|lemon-?_?squeezy[\w\/-]*webhook|webhooks?[\/_-]lemon-?_?squeezy|startsWith\(["'`](subscription_|order_|license_key_)|\b(createWebhook|updateWebhook|listWebhooks)\s*\(/i],
  ["subscription", "Subscriptions", "subscriptions.md", /api\.lemonsqueezy\.com\/v1\/(subscriptions|subscription-items|subscription-invoices|usage-records)|\b(updateSubscription|cancelSubscription|getSubscription|listSubscriptions|createUsageRecord|getSubscriptionItem|updateSubscriptionItem)\s*\(|lemon_?squeezy_?(subscription|customer|order|variant|product)?_?id\b|\b(customer_portal|update_payment_method|updatePaymentMethod|customerPortal)\w*/i],
  ["checkout", "Checkout, library and settings", "checkout.md", /api\.lemonsqueezy\.com|\b(createCheckout|lemonSqueezySetup|getAuthenticatedUser|listOrders|getOrder|listVariants|listProducts)\s*\(|["'](@lemonsqueezy\/[\w.-]+|lemonsqueezy\.ts|@lmsqueezy\/[\w.-]+|lemonsqueezy\/laravel|lmsqueezy\/laravel)["'\/]|NdoleStudio\/lemonsqueezy-go|LEMON_?SQUEEZY_[A-Z_]+/],
  ["links", "Buy links and pop-up checkout", "buy-links.md", /(app|assets)\.lemonsqueezy\.com\/(js\/)?lemon\.js|lemonsqueezy-button|createLemonSqueezy|LemonSqueezy\.(Url|Setup|Affiliate)|[\w-]+\.lemonsqueezy\.com\/(checkout|buy|billing|affiliates)/],
  ["access", "Status words, which may decide who has access", "webhooks.md", null],
  ["mention", "Other mentions", null, /lemon[ _-]?squeezy|lmsqueezy/i],
];
const ANY = /lemon[ _-]?squeezy|lmsqueezy/i;
// These names are common in code that has nothing to do with Lemon Squeezy. They count only in files that mention it.
const SKIP = /(^|\/)(node_modules|vendor|dist|build|out|\.next|\.nuxt|\.svelte-kit|coverage|\.git|Pods|target|__pycache__)\/|(\.min\.(js|css)|\.map|\.lock|lock\.(json|yaml)|\.(png|jpe?g|gif|webp|ico|pdf|zip|gz|woff2?|ttf|mp[34]|mov|wasm|exe|dmg|sqlite|db))$/i;
// This skill's own files, and the plan it writes, are not part of the project.
const OWN = /(^|\/)leave-lemon-squeezy\/|(^|\/)(MIGRATION\.md|skills-lock\.json)$/;
const DOC = /\.(mdx?|txt|rst|adoc)$/i, CODE = /\.(m?[jt]sx?|cjs|vue|svelte|astro|php|py|rb|go|java|kt|cs|swift|rs|ex|sql|prisma)$/i;
const EVENT = new RegExp(`\\b(${EVENTS})\\b`, "g"), STATUS = /["'`](on_trial|past_due|unpaid|cancelled|expired)["'`]/;
/** Names a file imports from a Lemon Squeezy library. A call to any of them counts, whatever it is called. */
const imported = (text) => [...text.matchAll(/import\s+(?!type\b)\{([^}]*)\}\s*from\s*["'](?:@lemonsqueezy\/lemonsqueezy\.js|lemonsqueezy\.ts)["']/g)].flatMap((m) => m[1].split(",")).map((n) => n.trim().split(/\s+as\s+/).at(-1)).filter((n) => /^[a-z]\w*$/.test(n));
const sortCall = (name) => (/licen[sc]e/i.test(name) ? "license" : /webhook/i.test(name) ? "webhook" : /subscription|usage/i.test(name) ? "subscription" : "checkout");
const COMMENT = /^\s*(\/\/|\/\*|\*(\s|\/|$)|#(?!\[)|<!--|\{\/\*|--\s)/;
const hide = (s) => s.replace(/eyJ[\w-]{8,}\.[\w-]+(\.[\w-]+)?/g, "[key hidden]").replace(/\b(sk|rk|pk|whsec)_[\w-]{8,}/g, "[key hidden]").replace(/^(\s*(?:export |ENV )?[A-Z][A-Z0-9_]*(?:SECRET|KEY|TOKEN)[A-Z0-9_]*\s*[=:]\s*).+$/, "$1[value hidden]");

function list() {
  try { return execFileSync("git", ["-C", root, "ls-files", "-co", "--exclude-standard"], { encoding: "utf8", maxBuffer: 1e8, stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch { /* not a git folder */ }
  const out = [], walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name), r = relative(root, p).replace(/\\/g, "/"); if (SKIP.test(r + (e.isDirectory() ? "/" : ""))) continue; if (e.isDirectory()) walk(p); else if (e.isFile()) out.push(r); } };
  walk(root); return out;
}

const hits = [], events = new Set(), links = new Set(), keys = []; let read = 0;
for (const path of list()) {
  if (SKIP.test(path) || OWN.test(path)) continue;
  let text; try { const f = join(root, path); if (statSync(f).size > 2_000_000) continue; text = readFileSync(f, "utf8"); } catch { continue; }
  read++;
  if (text.includes("\0")) continue;
  const about = ANY.test(text) || ANY.test(path), calls = imported(text), call = calls.length ? new RegExp(`\\b(${calls.join("|")})\\s*\\(`) : null;
  // A webhook file may never name the company, so events and status words are looked for everywhere.
  if (!about && !(CODE.test(path) && (STATUS.test(text) || /\bsubscription_(migrated|payment_success|cancelled|expired|unpaused)\b/.test(text)))) continue;
  text.split(/\r?\n/).forEach((line, i) => {
    if (line.length > 3000) return;
    const comment = COMMENT.test(line), used = call?.exec(line)?.[1], names = [...line.matchAll(EVENT)].map((m) => m[1]);
    const found = (about && KINDS.find((k) => k[0] !== "mention" && k[3]?.test(line))?.[0]) || (used && sortCall(used)) || (names.length && "webhook")
      || (!comment && CODE.test(path) && STATUS.test(line) && "access") || (about && ANY.test(line) && "mention");
    if (!found) return;
    const real = comment && found !== "links" ? "mention" : found;
    hits.push({ kind: real, file: path, line: i + 1, code: hide(line.trim()).slice(0, 160) });
    if (!comment && CODE.test(path)) for (const e of names) events.add(e);
    for (const m of line.matchAll(/https?:\/\/[\w-]+\.lemonsqueezy\.com\/(?:checkout\/)?buy\/[\w-]+/g)) links.add(m[0]);
    if (/eyJ[\w-]{20,}\.[\w-]{20,}\.[\w-]{10,}/.test(line)) keys.push(`${path}:${i + 1}`);
  });
}

const by = KINDS.map(([id, title, guide]) => ({ id, title, guide, hits: hits.filter((h) => h.kind === id).sort((a, b) => DOC.test(a.file) - DOC.test(b.file)) })).filter((g) => g.hits.length);
if (json) console.log(JSON.stringify({ folder: root, filesRead: read, groups: by, events: [...events].sort(), buyLinks: [...links].sort(), possibleKeys: keys }, null, 2));
else {
  console.log(`# Lemon Squeezy in this project\n\nRead ${read} files. Found ${hits.length} lines in ${new Set(hits.map((h) => h.file)).size} files.\n`);
  if (keys.length) console.log(`**Warning: something that looks like a live API key is written in the code.** Replace it at Lemon Squeezy now, before anything else:\n${keys.map((k) => `- ${k}`).join("\n")}\n`);
  for (const g of by) {
    console.log(`## ${g.title} (${g.hits.length})${g.guide ? `\n\nRead: references/${g.guide}` : ""}\n`);
    for (const h of g.hits.slice(0, 60)) console.log(`- ${h.file}:${h.line}  \`${h.code.replace(/`/g, "'")}\``);
    if (g.hits.length > 60) console.log(`- and ${g.hits.length - 60} more. Use --json to see all.`);
    console.log("");
  }
  if (events.size) console.log(`## Webhook events named in the code\n\n${[...events].sort().map((e) => `- ${e}`).join("\n")}\n`);
  if (links.size) console.log(`## Buy links written in the code\n\n${[...links].sort().map((l) => `- ${l}`).join("\n")}\n`);
  if (!hits.length) console.log("Nothing found. Also check your hosting settings, automations, emails and apps customers already installed.");
  else console.log("This cannot see hosting settings, automation tools, emails, app store pages, or apps customers already installed. Check those by hand.");
}
