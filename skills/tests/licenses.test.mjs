import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const skill = fileURLToPath(new URL("../leave-lemon-squeezy/", import.meta.url));
const { open, importKeys, createKey, takeOver, answer, serve } = await import(new URL("../leave-lemon-squeezy/templates/license-server.mjs", import.meta.url));
const pepper = "test-pepper-test-pepper-test-pepper";
const dir = mkdtempSync(join(tmpdir(), "licenses-"));
const stop = [];
after(async () => { for (const s of stop) await s(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

// Made-up data in the shape of the Lemon Squeezy documentation.
const K = (n) => `38b1460a-5104-4067-a91d-77b8729340${String(n).padStart(2, "0")}`;
const I = (n) => `f90ec370-fd83-46a5-8bbd-44a241e786${String(n).padStart(2, "0")}`;
const past = "2022-01-24T14:15:07.000000Z", future = "2099-01-24T14:15:07.000000Z";
const row = (id, extra = {}) => ({ id: String(id), attributes: {
  store_id: 1, customer_id: 6, order_id: 2, order_item_id: id, product_id: 4, user_name: "Test Person", user_email: "test@example.com",
  key: K(id), activation_limit: 2, disabled: 0, status: "active", expires_at: null, created_at: "2021-01-24T14:15:07.000000Z", ...extra } });
const device = (id, key) => ({ id: String(900 + id), attributes: { license_key_id: key, identifier: I(id), name: "Laptop", created_at: "2021-04-06T14:15:07.000000Z" } });
const sample = () => ({
  keys: [row(1), row(2, { status: "inactive" }), row(3, { disabled: 1, status: "disabled" }), row(4, { status: "expired", expires_at: past }),
    row(5, { activation_limit: null }), row(6, { activation_limit: 0, expires_at: future }), row(7, { activation_limit: 1 }), row(8), row(9, { status: "expired" })],
  instances: [device(1, 1), device(2, 7), device(3, 7)],     // key 7 already has more devices than its limit
  orderItems: [{ id: "1", attributes: { product_id: 4, product_name: "Lemonade", variant_id: 5, variant_name: "Citrus" } }],
  subscriptions: [{ id: "80", attributes: { order_item_id: 8, status: "past_due", product_name: "Lemonade", variant_id: 55, variant_name: "Yearly" } }],
});
const fresh = () => { const db = open(":memory:"); importKeys(db, pepper, sample()); return db; };
const ask = (db, action, input) => answer(db, pepper, action, input);

test("a good key with its old device id gets the documented answer", () => {
  const { status, body } = ask(fresh(), "validate", { license_key: K(1), instance_id: I(1) });
  assert.equal(status, 200);
  assert.deepEqual(body, {
    valid: true, error: null,
    license_key: { id: 1, status: "active", key: K(1), activation_limit: 2, activation_usage: 1, created_at: "2021-01-24T14:15:07.000000Z", expires_at: null },
    instance: { id: I(1), name: "Laptop", created_at: "2021-04-06T14:15:07.000000Z" },
    meta: { store_id: 1, order_id: 2, order_item_id: 1, product_id: 4, product_name: "Lemonade", variant_id: 5, variant_name: "Citrus",
      customer_id: 6, customer_name: "Test Person", customer_email: "test@example.com" },
  });
});
test("no device id gives instance null, and a key nobody used yet is valid", () => {
  const db = fresh();
  assert.equal(ask(db, "validate", { license_key: K(1) }).body.instance, null);
  const unused = ask(db, "validate", { license_key: K(2) }).body;
  assert.equal(unused.valid, true);
  assert.equal(unused.license_key.status, "inactive");
});
test("each refusal has the documented code and text", () => {
  const db = fresh();
  const check = (action, input, status, error) => {
    const r = ask(db, action, input);
    assert.deepEqual([r.status, r.body.error ?? r.body.message], [status, error]);
  };
  check("validate", { license_key: "nope" }, 404, "license_key not found.");
  check("validate", { license_key: K(1), instance_id: I(2) }, 404, "instance_id not found.");   // another customer's device
  check("validate", { license_key: K(3) }, 400, "This license key is disabled.");
  check("validate", { license_key: K(4) }, 400, "This license key is expired.");
  check("validate", { license_key: K(9) }, 400, "This license key is expired.");                // subscription over, no date on the key
  check("activate", { license_key: K(8), instance_name: "x" }, 400, "This license key's subscription is not active.");
  check("activate", { license_key: K(1) }, 422, "The instance name field is required.");
  assert.deepEqual(ask(db, "validate", { license_key: "nope" }).body, { valid: false, error: "license_key not found." });
  assert.equal(ask(db, "validate", { license_key: K(8) }).status, 200, "late payment must not stop a device already in use");
});
test("capital letters and a trailing space still match", () => {
  assert.equal(ask(fresh(), "validate", { license_key: `${K(1).toUpperCase()} ` }).body.valid, true);
});
test("limits: the last place, no limit, zero, over the limit, and a place freed", () => {
  const db = fresh();
  const add = (n) => ask(db, "activate", { license_key: K(n), instance_name: "New" });
  const second = add(1);
  assert.equal(second.body.activated, true);
  assert.equal(second.body.license_key.activation_usage, 2);
  const refused = add(1);
  assert.equal(refused.body.error, "This license key has reached the activation limit.");
  assert.equal("instance" in refused.body, false);
  const gone = ask(db, "deactivate", { license_key: K(1), instance_id: I(1) });
  assert.equal(gone.body.deactivated, true);
  assert.equal("instance" in gone.body, false);
  assert.equal(ask(db, "validate", { license_key: K(1), instance_id: I(1) }).status, 404);
  assert.equal(add(1).body.activated, true);
  for (const n of [5, 6]) for (let i = 0; i < 5; i++) assert.equal(add(n).body.activated, true);
  assert.equal(ask(db, "validate", { license_key: K(7), instance_id: I(3) }).body.valid, true);
  assert.equal(add(7).status, 400);
});
test("importing again changes nothing, and does not bring back a removed device", () => {
  const db = fresh();
  ask(db, "deactivate", { license_key: K(1), instance_id: I(1) });
  const again = importKeys(db, pepper, sample());
  assert.deepEqual([again.instances, again.removed], [0, 0]);
  assert.equal(ask(db, "validate", { license_key: K(1), instance_id: I(1) }).status, 404);
  const less = sample(); less.instances = less.instances.filter((d) => d.attributes.identifier !== I(3));
  assert.equal(importKeys(db, pepper, less).removed, 1);
});
test("after a subscription moves, 'expired' from Lemon Squeezy does not lock the customer out", () => {
  const db = fresh();
  assert.equal(takeOver(db, 1), true);
  const later = sample(); later.keys[0].attributes.status = "expired"; later.instances = [];
  assert.equal(importKeys(db, pepper, later).leftAlone, 1);
  assert.equal(ask(db, "validate", { license_key: K(1), instance_id: I(1) }).body.valid, true);
});
test("a new key works and its text is not stored", () => {
  const db = fresh();
  const made = createKey(db, pepper, { activationLimit: 1, meta: { product_id: 4 } });
  assert.ok(made.id > 1_000_000_000 && made.id < 2 ** 31);
  assert.equal(ask(db, "activate", { license_key: made.key, instance_name: "A" }).body.activated, true);
  const stored = JSON.stringify(db.prepare("SELECT * FROM keys").all());
  assert.equal(stored.includes(made.key), false);
  assert.equal(stored.includes(K(1)), false);
});

const post = async (port, action, input, json = false) => {
  const r = await fetch(`http://127.0.0.1:${port}/v1/licenses/${action}`, { method: "POST",
    headers: json ? { "content-type": "application/json" } : {}, body: json ? JSON.stringify(input) : new URLSearchParams(input) });
  return { status: r.status, body: await r.json(), headers: r.headers };
};
const listen = async (server) => { server.listen(0, "127.0.0.1"); await once(server, "listening"); stop.push(() => { server.closeAllConnections(); server.close(); }); return server.address().port; };

test("over HTTP: form and JSON work, other sites may call it, too many calls get 429", async () => {
  const port = await listen(serve(fresh(), { pepper, perKey: 3 }));
  const a = await post(port, "validate", { license_key: K(1) });
  assert.equal(a.body.valid, true);
  assert.equal(a.headers.get("access-control-allow-origin"), "*");
  assert.equal((await post(port, "validate", { license_key: K(1) }, true)).body.valid, true);
  await post(port, "validate", { license_key: K(1) });
  assert.equal((await post(port, "validate", { license_key: K(1) })).status, 429);
  assert.equal((await fetch(`http://127.0.0.1:${port}/v1/licenses/validate`)).status, 405);
});
test("with an empty database it passes calls on, and an outage is never 'bad key'", async () => {
  let mode = "good";
  const old = await listen(createServer((req, res) => {
    if (mode === "html") return res.writeHead(404, { "content-type": "text/html" }).end("<h1>Gone</h1>");
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ valid: true, error: null, from: "old" }));
  }));
  const port = await listen(serve(open(":memory:"), { pepper, fallback: `http://127.0.0.1:${old}` }));
  assert.equal((await post(port, "validate", { license_key: K(1) })).body.from, "old");
  mode = "html";
  const down = await post(port, "validate", { license_key: K(1) });
  assert.equal(down.status, 503);
  assert.equal("valid" in down.body, false);
});
test("a clear no here is not asked again at Lemon Squeezy", async () => {
  let asked = 0;
  const old = await listen(createServer((_, res) => { asked++; res.end(JSON.stringify({ valid: true })); }));
  const db = fresh(); takeOver(db, 1, { ended: true });
  const port = await listen(serve(db, { pepper, fallback: `http://127.0.0.1:${old}` }));
  assert.equal((await post(port, "validate", { license_key: K(1), instance_id: I(1) })).status, 400);
  assert.equal(asked, 0);
});

test("export, import, then 24 devices at once on three servers: only the free places are used", async () => {
  // A stand-in for the Lemon Squeezy API: two rows a page, one "slow down" on the way.
  const data = sample(), lists = { "license-keys": data.keys, "license-key-instances": data.instances, "order-items": data.orderItems, subscriptions: data.subscriptions };
  let slowed = false; const methods = new Set();
  const api = await listen(createServer((req, res) => {
    methods.add(req.method);
    if (!slowed) { slowed = true; return res.writeHead(429, { "retry-after": "0" }).end("{}"); }
    const url = new URL(req.url, `http://${req.headers.host}`), rows = lists[url.pathname.split("/").at(-1)], n = Number(url.searchParams.get("n") ?? 0);
    url.searchParams.set("n", n + 2);
    res.end(JSON.stringify({ data: rows.slice(n, n + 2), meta: { page: { total: rows.length } }, links: n + 2 < rows.length ? { next: url.href } : {} }));
  }));
  const file = join(dir, "keys.json"), db = join(dir, "l.db"), server = join(skill, "templates/license-server.mjs");
  const run = spawn(process.execPath, [join(skill, "scripts/export-licenses.mjs"), file], { env: { ...process.env, LEMONSQUEEZY_API_KEY: "test", LEMONSQUEEZY_API: `http://127.0.0.1:${api}` } });
  assert.equal((await once(run, "exit"))[0], 0);
  assert.deepEqual([...methods], ["GET"]);
  assert.equal(JSON.parse(readFileSync(file, "utf8")).keys.length, 9);

  const env = { ...process.env, LICENSE_KEY_PEPPER: pepper, LICENSE_DB: db, FALLBACK: "" };
  assert.equal(spawnSync(process.execPath, [server, "import", file], { env }).status, 0);
  const ports = [47811, 47812, 47813];
  for (const PORT of ports) {
    const p = spawn(process.execPath, [server], { env: { ...env, PORT: String(PORT) } });
    stop.push(async () => { const gone = once(p, "exit"); p.kill(); await gone; });
    await once(p.stdout, "data");
  }
  const all = await Promise.all(Array.from({ length: 24 }, (_, i) => post(ports[i % 3], "activate", { license_key: K(2), instance_name: `D${i}` })));
  assert.equal(all.filter((r) => r.body.activated === true).length, 2);
  assert.equal(all.filter((r) => r.body.error === "This license key has reached the activation limit.").length, 22);
});
