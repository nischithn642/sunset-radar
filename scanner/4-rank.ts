// Step 4. Score the reviewed organisations and write the public files.
// Input: scanned code, live-site checks, data/review.json (a read-through of every organisation) and data/sectors.json.
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { SIGNALS, TARGET, type SignalId } from "./config.ts";
import { countryOf, MANAGED_PAYMENTS } from "./lib/country.ts";
import { onlyInTests, onlySetting, type Evidence, type Hits } from "./lib/detect.ts";
import { readJson, ROOT, writeJson } from "./lib/http.ts";
import { ownSite, storeIn, type Site } from "./3-sites.ts";
import type { Org, Repo, Scan } from "./2-scan.ts";

type Row = { repo: Repo; org: Org; scan: Scan };
type Review = { class: "product" | "kit" | "connector" | "vendor" | "unclear" | "person"; note?: string; name?: string; what?: string; repo?: string; site?: string; country?: string };
export type Lead = {
  rank: number; org: string; name: string; what: string; sector: string; class: "product" | "kit"; site: string | null; country: string | null; stripeRoute: "listed" | "not-listed" | "unknown";
  repo: string; commit: string; stars: number; pushed: string; otherRepos: number;
  score: number; parts: { work: number; proof: number; activity: number; options: number; size: number; moving: number };
  live: { url: string; kind: "page" | "script"; match: string } | null; siteUp: boolean; others: string[];
  /** How sure we are that a real store is behind the code. */
  use: "live" | "store" | "code"; store: string | null; storeOpen: boolean;
  signals: { id: SignalId; files: number; evidence: (Evidence & { url: string })[] }[];
};

const AS_OF = "2026-12-27";
const LIMIT = 100;
/** A signal counts only if at least one of its lines is outside test files. Evidence is stored with real source first. */
export const real = (h: Hits, id: SignalId) => { const s = h.signals[id]; return s && !onlyInTests(s.evidence[0].path) ? s : undefined; };
const work = (s: Scan) => SIGNALS.reduce((n, x) => n + (real(s.hits, x.id) ? x.work : 0), 0);
const days = (d: string) => (Date.parse(AS_OF) - Date.parse(d)) / 86_400_000;

export function score(x: { work: number; live: Lead["live"]; siteUp: boolean; store: string | null; pushed: string; stripeRoute: Lead["stripeRoute"]; license: boolean; stars: number; others: string[] }) {
  const age = days(x.pushed);
  const parts = {
    work: Math.min(40, Math.round(x.work * 0.6)),
    proof: x.live ? (x.live.kind === "page" ? 25 : 20) : x.store ? 14 : 0,
    activity: (age <= 30 ? 10 : age <= 90 ? 7 : age <= 180 ? 3 : 0) + (x.siteUp ? 5 : 0),
    options: x.stripeRoute === "not-listed" ? 10 : x.license ? 5 : 0,
    size: x.stars >= 1000 ? 10 : x.stars >= 100 ? 6 : x.stars >= 10 ? 3 : 0,
    // Another Lemon Squeezy alternative already in the code can mean the move has started.
    moving: x.others.some((o) => o !== "Stripe") ? -10 : 0,
  };
  return { parts, score: Math.max(0, Object.values(parts).reduce((a, b) => a + b, 0)) };
}

if (import.meta.main) {
  const rows = readJson<Row[]>("cache/scanned.json").filter((r) => r.scan.hits.files > 0);
  const sites = readJson<Record<string, Site>>("cache/sites.json");
  const storeStatus = readJson<Record<string, number | null>>("cache/stores.json");
  const exists = (name: string) => storeStatus[name] !== 404 && storeStatus[name] != null;
  // 403 means the store was never activated, so it cannot sell.
  const open = (name: string) => exists(name) && storeStatus[name] !== 403;
  const saved = readJson<Record<string, Review>>("data/review.json");
  // Accounts that carry a person's own name are stored as a hash, so the file does not publish the name.
  const review = new Proxy({} as Record<string, Review | undefined>, { get: (_, login: string) => saved[login] ?? saved[`sha256:${createHash("sha256").update(login).digest("hex").slice(0, 16)}`] });
  const byOrg = Map.groupBy(rows, (r) => r.org.login);
  const missing = [...byOrg.keys()].filter((o) => !review[o]);
  if (missing.length) console.log(`not reviewed yet (${missing.length}): ${missing.join(", ")}`);

  const sectorOf = new Map(Object.entries(readJson<Record<string, string[]>>("data/sectors.json")).flatMap(([name, orgs]) => orgs.map((o) => [o, name] as const)));
  const leads: Lead[] = [], testsOnly: string[] = [], noStore: string[] = [];
  for (const [login, rs] of byOrg) {
    const v = review[login];
    if (!v || (v.class !== "product" && v.class !== "kit")) continue;
    const weight = (r: Row) => work(r.scan) * 0.6 + (r.scan.hits.stores.some(open) ? 14 : 0);
    const main = rs.find((r) => r.repo.repo === v.repo) ?? rs.toSorted((a, b) => weight(b) - weight(a) || b.repo.stars - a.repo.stars)[0];
    if (!work(main.scan)) { testsOnly.push(login); continue; }
    const urls = [ownSite(v.site), ownSite(main.repo.homepage), ownSite(main.org.website)].filter((u) => u !== null);
    const seen = urls.map((u) => sites[u.href]).filter(Boolean);
    const live = seen.find((s) => { const shop = storeIn(s.live?.match); return s.live && (!shop || open(shop)); })?.live ?? null;
    const country = v.country ?? countryOf(main.org.location);
    const stripeRoute = !country ? "unknown" : MANAGED_PAYMENTS.has(country) ? "listed" : "not-listed";
    const siteUp = seen.some((s) => s.ok);
    const store = main.scan.hits.stores.find(open) ?? main.scan.hits.stores.find(exists) ?? null;
    const storeOpen = store !== null && open(store);
    // The code names a store, and Lemon Squeezy says there is no such store.
    if (!store && !live && main.scan.hits.stores.length) { noStore.push(login); continue; }
    const s = score({ work: work(main.scan), live, siteUp, store: storeOpen ? store : null, pushed: main.repo.pushed, stripeRoute, license: !!real(main.scan.hits, "license"), stars: main.repo.stars, others: main.scan.hits.others });
    leads.push({
      rank: 0, org: login, name: v.name ?? main.org.name ?? login, what: v.what ?? main.repo.description ?? "", sector: sectorOf.get(login) ?? "Not clear", class: v.class, site: urls[0]?.href ?? null, country, stripeRoute,
      repo: main.repo.repo, commit: main.scan.sha ?? "HEAD", stars: main.repo.stars, pushed: main.repo.pushed, otherRepos: rs.length - 1, ...s, live, siteUp, others: main.scan.hits.others, use: live ? "live" : storeOpen ? "store" : "code", store, storeOpen,
      signals: SIGNALS.flatMap(({ id }) => { const h = real(main.scan.hits, id); // Best line first: one that names the store, then real use, then a line that only reads a setting.
      const named = (e: Evidence) => (store && e.code.toLowerCase().includes(`${store}.lemonsqueezy.com`) ? 0 : id !== "config" && (onlySetting(e.code) || onlyInTests(e.path)) ? 2 : 1); return h ? [{ id, files: h.files, evidence: h.evidence.toSorted((a, b) => named(a) - named(b)).slice(0, 2).map((e) => ({ ...e, url: `https://github.com/${main.repo.repo}/blob/${main.scan.sha ?? "HEAD"}/${e.path.split("/").map(encodeURIComponent).join("/")}#L${e.line}` })) }] : []; }),
    });
  }
  const order = (a: Lead, b: Lead) => b.score - a.score || b.parts.work - a.parts.work || b.stars - a.stars || a.org.localeCompare(b.org);
  const top = leads.sort(order).slice(0, LIMIT).map((l, i) => ({ ...l, rank: i + 1 }));

  const cls = (c: string) => [...byOrg.keys()].filter((o) => review[o]?.class === c).length;
  const funnel = readJson<Record<string, number>>("cache/funnel.json");
  const meta = { target: TARGET, asOf: AS_OF, funnel: { ...funnel, orgsWithCode: byOrg.size, product: cls("product"), kit: cls("kit"), connector: cls("connector"), vendor: cls("vendor"), unclear: cls("unclear"), person: cls("person"), testsOnly: testsOnly.length, noStore: noStore.length, eligible: leads.length, listed: top.length } };
  writeJson("data/leads.json", { meta, leads: top });

  const q = (s: unknown) => `"${String(s ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  const head = ["rank", "organisation", "what_it_does", "sector", "website", "score", "proof_of_use", "seen_on_live_site", "country", "stripe_managed_payments_lists_country", "code_uses", "repository", "proof_line", "last_push"];
  const csv = [head.join(","), ...top.map((l) => [l.rank, l.name, l.what, l.sector, l.site, l.score, { live: "Lemon Squeezy on live site", store: "own store is open", code: "integration code only" }[l.use], l.live?.url ?? "no", l.country ?? "unknown", { listed: "yes", "not-listed": "no", unknown: "unknown" }[l.stripeRoute], l.signals.map((s) => SIGNALS.find((x) => x.id === s.id)!.label).join("; "), `https://github.com/${l.repo}`, l.signals[0]?.evidence[0]?.url, l.pushed].map(q).join(","))].join("\n");
  writeFileSync(join(ROOT, "data", "leads.csv"), "\uFEFF" + csv);
  console.log(meta.funnel);
  const unsorted = top.filter((l) => !sectorOf.has(l.org)).map((l) => l.org);
  if (unsorted.length) console.log(`no sector yet, add to data/sectors.json: ${unsorted.join(", ")}`);
  if (noStore.length) console.log(`store address does not exist, dropped: ${noStore.join(", ")}`);
  if (testsOnly.length) console.log(`only in test files, dropped: ${testsOnly.join(", ")}`);
  console.log(`${top.length} leads | own store open ${top.filter((l) => l.use === "store").length} | live on site ${top.filter((l) => l.live).length} | license API ${top.filter((l) => l.signals.some((s) => s.id === "license")).length} | country not on Stripe's list ${top.filter((l) => l.stripeRoute === "not-listed").length} | score ${top.at(-1)?.score}-${top[0]?.score}`);
}
