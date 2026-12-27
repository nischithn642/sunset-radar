import { test } from "node:test";
import assert from "node:assert/strict";
import { readJson } from "../lib/http.ts";
import type { Lead } from "../4-rank.ts";

test("every listed organisation is in exactly one sector", () => {
  const sorted = Object.values(readJson<Record<string, string[]>>("data/sectors.json")).flat();
  assert.equal(new Set(sorted).size, sorted.length);
  for (const l of readJson<{ leads: Lead[] }>("data/leads.json").leads) assert.ok(sorted.includes(l.org), l.org);
});
