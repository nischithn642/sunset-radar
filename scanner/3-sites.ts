// Step 3. Open each organisation's own website and look for Lemon Squeezy on the live pages.
// Also ask whether each store address named in the code exists.
// Reads the homepage, up to eight pages that look like pricing or products and a few of the site's own scripts.
import { cached, pool, readJson, sleep, writeJson } from "./lib/http.ts";
import type { Org, Repo, Scan } from "./2-scan.ts";

export type Site = { url: string; ok: boolean; status: number | null; finalHost: string | null; title: string | null; description: string | null; live: { url: string; kind: "page" | "script"; match: string } | null; otherCheckouts: string[]; pages: number; legal: string[] };

const NOT_OWN = /(^|\.)(github\.com|gitlab\.com|npmjs\.com|npmjs\.org|pypi\.org|vercel\.app|netlify\.app|herokuapp\.com|pages\.dev|workers\.dev|onrender\.com|railway\.app|up\.railway\.app|fly\.dev|web\.app|firebaseapp\.com|google\.com|apple\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|linkedin\.com|discord\.gg|discord\.com|t\.me|medium\.com|notion\.site|gitbook\.io|readthedocs\.io|wordpress\.org|packagist\.org|lemonsqueezy\.com|figma\.com|producthunt\.com|linktr\.ee|surge\.sh|replit\.app|lovable\.app|instagram\.com|facebook\.com|vercel\.com|huggingface\.co|opencollective\.com|patreon\.com|marketplace\.visualstudio\.com|streamlit\.app|bsky\.app|localhost)$/i;

export function ownSite(raw: string | null | undefined): URL | null {
  if (!raw?.trim()) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
    return !u.hostname.includes(".") || NOT_OWN.test(u.hostname) ? null : u;
  } catch { return null; }
}

// Lemon Squeezy shops can sit on a company's own domain, but the path stays /checkout/buy/<id>.
// A mention of the name, or a link to Lemon Squeezy's own site or docs, is not use. A shop address, checkout link or checkout script is.
const IN_USE = /(?:https?:)?(?:\\?\/){2}(?!(?:www|docs|app|api|assets|help|status|blog)\.)[\w-]+\.lemonsqueezy\.com[\w\/?=&%.-]*|(?:app|assets)\.lemonsqueezy\.com\/(?:js\/)?lemon\.js|lemonsqueezy-button|api\.lemonsqueezy\.com\/v1\/licenses|https?:\/\/[\w.-]+\/checkout\/buy\/[0-9a-f]{8}-[0-9a-f-]{27}/i;
export const storeIn = (text?: string | null) => /\/\/([a-z0-9-]+)\.lemonsqueezy\.com/i.exec(text ?? "")?.[1].toLowerCase() ?? null;
const inUse = (t: string) => IN_USE.exec(t)?.[0].slice(0, 90) ?? null;

/** Payment companies named on the privacy and terms pages. Used when reviewing whether an organisation has already moved. */
const NAMED: Record<string, RegExp> = { "Lemon Squeezy": /lemon\s?squeezy/i, Stripe: /\bstripe\b/i, Paddle: /\bpaddle\b/i, Polar: /\bpolar\b/i, Creem: /\bcreem\b/i, "Dodo Payments": /\bdodo\s?payments\b/i, Gumroad: /\bgumroad\b/i, Freemius: /\bfreemius\b/i, Razorpay: /\brazorpay\b/i };
const CHECKOUTS: Record<string, RegExp> = { Paddle: /cdn\.paddle\.com|buy\.paddle\.com/, "Stripe": /buy\.stripe\.com|js\.stripe\.com|checkout\.stripe\.com/, Polar: /buy\.polar\.sh|polar\.sh\/checkout/, Creem: /creem\.io\/(payment|checkout)/, "Dodo Payments": /checkout\.dodopayments\.com/, Gumroad: /gumroad\.com\/l\//, Freemius: /checkout\.freemius\.com/ };
const browser = { "User-Agent": "Mozilla/5.0 (compatible; sunset-radar-research/0.1)", Accept: "text/html,*/*" };

const SITE_BUDGET = 35_000; // no single website may hold up the run
async function page(url: string, max = 3_000_000): Promise<{ status: number; url: string; text: string } | null> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { headers: browser, redirect: "follow", signal: AbortSignal.timeout(12_000) });
      return { status: r.status, url: r.url, text: (await r.text()).slice(0, max) };
    } catch { await sleep(800); }
  }
  return null;
}
const clean = (s?: string) => s?.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().slice(0, 200) || null;

async function visit(start: URL): Promise<Site> {
  const s: Site = { url: start.href, ok: false, status: null, finalHost: null, title: null, description: null, live: null, otherCheckouts: [], pages: 0, legal: [] };
  const home = await page(start.href);
  if (!home) return s;
  s.status = home.status; s.finalHost = new URL(home.url).hostname; s.ok = home.status < 400;
  if (!s.ok) return s;
  // A parked domain loads, but nobody is running a business there.
  if (/sedoparking|parkingcrew|hugedomains\.com|this domain (is|may be) for sale/i.test(home.text)) { s.ok = false; return s; }
  s.title = clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(home.text)?.[1]);
  s.description = clean(/<meta[^>]+(?:name|property)=["'](?:og:)?description["'][^>]+content=["']([^"']*)/i.exec(home.text)?.[1]);
  const base = new URL(home.url);
  const same = (h: string) => { try { const u = new URL(h, base); const a = u.hostname.replace(/^www\./, ""), b = base.hostname.replace(/^www\./, ""); return a === b || a.endsWith("." + b) || b.endsWith("." + a) ? u.href.split("#")[0] : null; } catch { return null; } };
  const links = [...home.text.matchAll(/href=["']([^"']+)["']/gi)].map((m) => m[1]);
  const next = new Set(links.filter((h) => /pric|buy|purchase|upgrade|plans?\b|checkout|\bpro\b|license|download|product|plugin|store|shop|\bget\b/i.test(h)).map(same).filter(Boolean) as string[]);
  next.add(new URL("/pricing", base).href);
  const more = (await Promise.all([...next].filter((u) => u !== home.url && !/\.(css|js|png|svg|ico|zip|dmg|exe|pdf)/i.test(u)).slice(0, 8).map((u) => page(u)))).filter((p) => p && p.status < 400) as { url: string; text: string }[];
  const pages = [home, ...more]; s.pages = pages.length;
  for (const p of pages) {
    const m = s.live ? null : inUse(p.text);
    if (m) s.live = { url: p.url, kind: "page", match: m };
    for (const [n, re] of Object.entries(CHECKOUTS)) if (re.test(p.text) && !s.otherCheckouts.includes(n)) s.otherCheckouts.push(n);
  }
  if (!s.live) {
    const scripts = [...new Set(pages.flatMap((p) => [...p.text.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => same(m[1])).filter(Boolean) as string[]))].slice(0, 14);
    const got = await pool(scripts, 5, (u) => page(u));
    const i = got.findIndex((g) => g && g.status < 400 && inUse(g.text));
    if (i >= 0) s.live = { url: scripts[i], kind: "script", match: inUse(got[i]!.text)! };
  }
  // A leftover script next to another company's checkout is not proof of use.
  if (s.live && /lemon\.js|lemonsqueezy-button/.test(s.live.match) && s.otherCheckouts.some((o) => o !== "Stripe")) s.live = null;
  const legal = new Set([...links.filter((h) => /privacy|terms|refund|legal|tos\b/i.test(h)).map(same).filter(Boolean) as string[], new URL("/privacy", base).href, new URL("/terms", base).href]);
  const text = (await Promise.all([...legal].slice(0, 5).map((u) => page(u)))).filter((p) => p && p.status < 400).map((p) => p!.text.replace(/<script[\s\S]*?<\/script>|<[^>]+>/gi, " ")).join(" ");
  s.legal = Object.entries(NAMED).filter(([, re]) => re.test(text)).map(([n]) => n);
  return s;
}

type Row = { repo: Repo; org: Org; scan: Scan };
if (import.meta.main) {
  const rows = readJson<Row[]>("cache/scanned.json").filter((r) => r.scan.hits.files > 0);
  const urls = new Map<string, URL>();
  for (const r of rows) for (const u of [ownSite(r.repo.homepage), ownSite(r.org.website)]) if (u) urls.set(u.href, u);
  // Sites found by hand during the review.
  for (const r of Object.values(readJson<Record<string, { site?: string }>>("data/review.json"))) { const u = ownSite(r.site); if (u) urls.set(u.href, u); }
  const t = Date.now();
  const out: Record<string, Site> = {};
  const none = (u: URL): Site => ({ url: u.href, ok: false, status: null, finalHost: null, title: null, description: null, live: null, otherCheckouts: [], pages: 0, legal: [] });
  const check = (list: URL[], atOnce: number) => pool(list, atOnce, async (u) => {
    out[u.href] = await cached(`site6|${u.href}`, () => Promise.race([visit(u), sleep(SITE_BUDGET).then(() => none(u))]), (s) => s.status !== null);
  });
  await check([...urls.values()], 16);
  // A timeout on a busy connection is not a dead website, so sites with no answer get a second, slower try.
  await check([...urls.values()].filter((u) => out[u.href].status === null), 6);
  writeJson("cache/sites.json", out);
  const v = Object.values(out);
  console.log(`${v.length} own-domain sites, ${v.filter((s) => s.ok).length} load, ${v.filter((s) => s.live).length} show Lemon Squeezy live, ${Math.round((Date.now() - t) / 1000)}s`);

  // A made-up store name answers 404. An open store answers 200 or redirects to its own domain.
  // 403 comes with "This store has not been activated": it exists, but Lemon Squeezy says a store must be activated before it can sell.
  const stores: Record<string, number | null> = {};
  const shown = v.flatMap((s) => storeIn(s.live?.match) ?? []);
  await pool([...new Set([...rows.flatMap((r) => r.scan.hits.stores), ...shown])], 4, async (name) => {
    stores[name] = await cached(`store|${name}`, () => fetch(`https://${name}.lemonsqueezy.com/`, { headers: browser, redirect: "manual", signal: AbortSignal.timeout(12_000) }).then((r) => r.status).catch(() => null), (s) => s !== null);
  });
  writeJson("cache/stores.json", stores);
  const st = Object.values(stores);
  console.log(`${st.length} store addresses, ${st.filter((s) => s === 404).length} do not exist, ${st.filter((s) => s === 403).length} are not activated, ${st.filter((s) => s === null).length} no answer`);
  process.exit(); // drop any request still hanging
}
