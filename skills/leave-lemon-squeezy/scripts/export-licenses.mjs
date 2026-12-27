#!/usr/bin/env node
// Copies every license key and activated device out of Lemon Squeezy into one file.
// It only reads: every request is a GET.
//
//   LEMONSQUEEZY_API_KEY=... node export-licenses.mjs keys.json
//
// A person should run this, not an AI tool, because it needs a live key.
// The file holds real license keys, names and emails. Keep it out of git and store it encrypted.
// Take one export BEFORE you move the first subscription. Needs Node 18 or newer.

import { writeFileSync } from "node:fs";

const base = process.env.LEMONSQUEEZY_API ?? "https://api.lemonsqueezy.com";
const key = process.env.LEMONSQUEEZY_API_KEY;
const file = process.argv[2];
if (!key || !file) {
  console.error("Use: LEMONSQUEEZY_API_KEY=... node export-licenses.mjs keys.json");
  process.exit(1);
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function get(url, tries = 5) {
  const res = await fetch(url, { headers: { authorization: `Bearer ${key}`, accept: "application/vnd.api+json" } });
  if ((res.status === 429 || res.status >= 500) && tries > 1) {
    await wait(Number(res.headers.get("retry-after") ?? 15) * 1000);
    return get(url, tries - 1);
  }
  if (!res.ok) throw new Error(`Lemon Squeezy answered ${res.status} for ${new URL(url).pathname}`);
  return res.json();
}

/** Read every page. A sale during the export moves rows to the next page, so keep each id once. */
async function all(name) {
  const rows = new Map();
  let total = 0;
  for (let url = `${base}/v1/${name}?page[size]=100`; url; ) {
    const page = await get(url);
    total = page.meta?.page?.total ?? total;
    for (const { id, attributes } of page.data) rows.set(id, { id, attributes });
    url = page.links?.next;
    if (url && new URL(url).origin !== new URL(base).origin) throw new Error("The next page is on another site. Stopped.");
  }
  console.log(`${name}: ${rows.size} of ${total}${rows.size < total ? "  <- some are missing, run it again" : ""}`);
  if (rows.size < total) process.exitCode = 2;
  return [...rows.values()];
}

const out = {
  exportedAt: new Date().toISOString(),
  keys: await all("license-keys"),
  instances: await all("license-key-instances"),
  orderItems: await all("order-items"),
  subscriptions: await all("subscriptions"),
};
writeFileSync(file, JSON.stringify(out), { mode: 0o600 });

// Lemon Squeezy ignores letter case, so two keys that differ only by case would clash later.
const clash = out.keys.length - new Set(out.keys.map((k) => k.attributes.key.trim().toLowerCase())).size;
if (clash) console.log(`${clash} keys are the same apart from letter case. Look at them before you import.`);
console.log(`Saved ${file}. It holds real keys and personal data: do not commit it.`);
