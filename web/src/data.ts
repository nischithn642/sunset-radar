import raw from "../../data/leads.json";
import type { Lead } from "../../scanner/4-rank.ts";
export type { Lead };
export type SignalId = Lead["signals"][number]["id"];
export const { meta, leads } = raw as unknown as { meta: { target: { name: string; shutdown: string; startBy: string; notice: string }; asOf: string; funnel: Record<string, number> }; leads: Lead[] };

export const SIGNALS: { id: SignalId; short: string; label: string; breaks: string }[] = [
  { id: "license", short: "License keys", label: "License API", breaks: "The code asks Lemon Squeezy whether a license key is valid. That answer goes away, and Stripe's replacement has no license keys." },
  { id: "webhook", short: "Webhooks", label: "Webhook handler", breaks: "Payment events will come from another provider, with new names and a new signature check." },
  { id: "subscription", short: "Subscriptions", label: "Subscription calls", breaks: "Plan changes, cancellations and renewals run through the old API." },
  { id: "api", short: "API calls", label: "Other API calls", breaks: "Checkouts, orders or products are requested from an API that is going away." },
  { id: "sdk", short: "SDK", label: "SDK package", breaks: "A Lemon Squeezy library is a direct dependency and has to be replaced." },
  { id: "overlay", short: "Overlay", label: "Checkout overlay", breaks: "The pop-up checkout script has to be replaced with another checkout." },
  { id: "link", short: "Buy links", label: "Checkout link", breaks: "Buy buttons point at Lemon Squeezy pages. They do not redirect by themselves." },
  { id: "config", short: "Settings", label: "Settings", breaks: "Environment settings name Lemon Squeezy keys and need new ones." },
];
export const signal = (id: SignalId) => SIGNALS.find((s) => s.id === id)!;
export const has = (l: Lead, id: SignalId) => l.signals.some((s) => s.id === id);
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
export const USE: Record<Lead["use"], string> = { live: "Seen on their live site", store: "Store is open", code: "Code only" };
