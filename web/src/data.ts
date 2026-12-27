import raw from "../../data/leads.json";
import type { Lead } from "../../scanner/4-rank.ts";
export type { Lead };
export type SignalId = Lead["signals"][number]["id"];
export const { meta, leads } = raw as unknown as { meta: { target: { name: string; shutdown: string; startBy: string; notice: string }; asOf: string; funnel: Record<string, number> }; leads: Lead[] };

/** plain: words for any reader. label: the technical name, shown beside the code. */
export const SIGNALS: { id: SignalId; plain: string; label: string; breaks: string }[] = [
  { id: "license", plain: "License key checks", label: "License API", breaks: "The code asks Lemon Squeezy whether a customer's license key is valid. Stripe's replacement has no license keys, so this needs a new home." },
  { id: "webhook", plain: "Payment alerts", label: "Webhook handler", breaks: "Lemon Squeezy sends this code a message when someone pays. A new provider sends different messages, so it has to be rewritten." },
  { id: "subscription", plain: "Subscriptions", label: "Subscription calls", breaks: "Plan changes, cancellations and renewals run through Lemon Squeezy and need to run somewhere else." },
  { id: "api", plain: "Orders and checkout", label: "Other API calls", breaks: "The code asks Lemon Squeezy for checkouts, orders or products. It has to ask the new provider instead." },
  { id: "sdk", plain: "Code library", label: "SDK package", breaks: "The product is built with a Lemon Squeezy library, which has to be swapped for another one." },
  { id: "overlay", plain: "Pop-up checkout", label: "Checkout overlay", breaks: "The pop-up checkout has to be replaced with a different one." },
  { id: "link", plain: "Buy buttons", label: "Checkout link", breaks: "Buy buttons open Lemon Squeezy pages. They do not redirect by themselves, so each one needs a new link." },
  { id: "config", plain: "Account settings", label: "Settings", breaks: "The settings hold Lemon Squeezy account keys and IDs, which need new values." },
];
export const signal = (id: SignalId) => SIGNALS.find((s) => s.id === id)!;
export const has = (l: Lead, id: SignalId) => l.signals.some((s) => s.id === id);
/** How many teams on the list use any of these. */
export const needs = (ids: SignalId[]) => leads.filter((l) => l.signals.some((s) => ids.includes(s.id))).length;
const month = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const longDate = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${month[m - 1]} ${y}`; };
export const countryName = (code: string) => new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;

/** One plain sentence built only from what the scan found. */
export function opening(l: Lead): string {
  const s = l.signals[0]; const e = s.evidence[0]; const at = `${e.path.split("/").at(-1)}, line ${e.line}`;
  const lead: Record<SignalId, string> = {
    license: `${l.name} checks license keys at Lemon Squeezy (${at}). Lemon Squeezy says keys it hosts become inaccessible after 31 March 2027, so this check needs a new home before then.`,
    webhook: `${l.name} handles Lemon Squeezy payment events (${at}). Those events stop after 31 March 2027, and the next provider sends different ones.`,
    subscription: `${l.name} manages subscriptions through Lemon Squeezy (${at}). Renewals there stop on 31 March 2027.`,
    api: `${l.name} calls the Lemon Squeezy API (${at}). Lemon Squeezy stops taking payments on 31 March 2027.`,
    sdk: `${l.name} depends on the Lemon Squeezy library (${at}). Lemon Squeezy stops taking payments on 31 March 2027.`,
    overlay: `${l.name} opens the Lemon Squeezy checkout on its pages (${at}). It stops taking payments on 31 March 2027.`,
    link: `${l.name} sends buyers to a Lemon Squeezy checkout link (${at}). It stops taking payments on 31 March 2027 and does not redirect.`,
    config: `${l.name} has Lemon Squeezy settings in its code (${at}). Lemon Squeezy stops taking payments on 31 March 2027.`,
  };
  const text = lead[s.id];
  // Without a live page or an open store, say only what the code shows.
  return l.use === "code" ? `${l.name} has Lemon Squeezy code in a public repository (${at}). ${l.store ? "It names a store that Lemon Squeezy lists as not activated, so it probably cannot take real payments yet." : "We could not confirm that it is in use."} Lemon Squeezy stops taking payments on 31 March 2027.` : text;
}
export const USE: Record<Lead["use"], { tag: string; why: string }> = {
  live: { tag: "Seen on their website", why: "Their site links to Lemon Squeezy or loads its checkout." },
  store: { tag: "Store is open", why: "The code names a store, and it is open." },
  code: { tag: "Only seen in code", why: "Nothing else confirms it is in use." },
};

export type Work = "big" | "medium" | "small";
/** Three even-sized groups of the 0 to 40 work points. An estimate from public code, not a quote. */
export const workOf = (l: Lead): Work => (l.parts.work >= 28 ? "big" : l.parts.work >= 14 ? "medium" : "small");
export const WORK: Record<Work, { tag: string; bars: number }> = { big: { tag: "Big", bars: 3 }, medium: { tag: "Medium", bars: 2 }, small: { tag: "Small", bars: 1 } };

const count = (f: (l: Lead) => boolean) => leads.filter(f).length;
export const NOT_CLEAR = "Not clear";
export const SECTORS = [...new Set(leads.map((l) => l.sector))].map((name) => ({ name, n: count((l) => l.sector === name) }))
  .sort((a, b) => Number(a.name === NOT_CLEAR) - Number(b.name === NOT_CLEAR) || b.n - a.n || a.name.localeCompare(b.name));
