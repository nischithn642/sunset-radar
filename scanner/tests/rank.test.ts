import { test } from "node:test";
import assert from "node:assert/strict";
import { real, score } from "../4-rank.ts";
import { newHits, scanFile, tidy } from "../lib/detect.ts";

const base = { work: 0, live: null, siteUp: false, store: null, pushed: "2025-12-27", stripeRoute: "unknown" as const, license: false, stars: 0, others: [] };

test("the top score is 100 and the lowest is 0", () => {
  const best = score({ work: 98, live: { url: "x", kind: "page", match: "x" }, siteUp: true, store: "a", pushed: "2026-12-26", stripeRoute: "not-listed", license: true, stars: 5000, others: ["Stripe"] });
  assert.equal(best.score, 100);
  assert.equal(score({ ...base, others: ["Polar"] }).score, 0);
});
test("live proof beats a named store, which beats code alone", () => {
  const live = score({ ...base, live: { url: "x", kind: "script", match: "x" } }).score;
  const store = score({ ...base, store: "a" }).score;
  assert.ok(live > store && store > score(base).score);
});
test("Stripe in the code is not treated as a move, another alternative is", () => {
  assert.equal(score({ ...base, store: "a", others: ["Stripe"] }).parts.moving, 0);
  assert.equal(score({ ...base, store: "a", others: ["Paddle"] }).parts.moving, -10);
});
test("a signal found only in test files does not count", () => {
  const h = newHits();
  scanFile(h, "test/registry.test.mjs", 'x = "https://abc.lemonsqueezy.com/checkout/buy/1"');
  assert.equal(real(tidy(h), "link"), undefined);
  scanFile(h, "src/buy.ts", 'x = "https://abc.lemonsqueezy.com/checkout/buy/1"');
  assert.ok(real(tidy(h), "link"));
});
