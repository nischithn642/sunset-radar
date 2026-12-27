import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const UA = "sunset-radar-research/0.1";
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const cachePath = (key: string) => join(ROOT, "cache", "http", createHash("sha1").update(key).digest("hex") + ".json");

/** Runs `make` once per key and keeps the answer on disk, so a re-run costs nothing. `keep` can refuse to store a failed answer. */
export async function cached<T>(key: string, make: () => Promise<T>, keep: (v: T) => boolean = () => true): Promise<T> {
  const p = cachePath(key);
  if (existsSync(p)) return JSON.parse(readFileSync(p, "utf8")).value;
  const value = await make();
  if (!keep(value)) return value;
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify({ key, value }));
  return value;
}

export async function getJson(url: string, headers: Record<string, string> = {}, tries = 4): Promise<any> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, ...headers }, signal: AbortSignal.timeout(20_000) });
      if (r.status === 404) return null;
      if (r.status === 403 || r.status === 429) {
        const reset = Number(r.headers.get("x-ratelimit-reset") ?? 0) * 1000 - Date.now();
        await sleep(Math.min(Math.max(reset, 5_000), 65_000) + 500);
        continue;
      }
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return await r.json();
    } catch (e) { last = e; await sleep(1000 * (i + 1)); }
  }
  throw last ?? new Error(`gave up: ${url}`);
}

/** Runs `fn` over `items`, at most `limit` at a time. */
export async function pool<T, R>(items: T[], limit: number, fn: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); }
  }));
  return out;
}

export const readJson = <T>(rel: string): T => JSON.parse(readFileSync(join(ROOT, rel), "utf8"));
export const writeJson = (rel: string, v: unknown) => {
  mkdirSync(dirname(join(ROOT, rel)), { recursive: true });
  writeFileSync(join(ROOT, rel), JSON.stringify(v, null, 1));
};
