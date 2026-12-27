// A small license server that answers like the Lemon Squeezy License API:
// same three paths, same fields, same error texts. Your app only needs a new address.
//
//   LICENSE_KEY_PEPPER=<long random text> node license-server.mjs                 start it
//   LICENSE_KEY_PEPPER=<the same text>    node license-server.mjs import keys.json  load an export
//
// Settings: PORT (8787), LICENSE_DB (licenses.db), TRUST_PROXY=1 if a proxy you run sets
// x-forwarded-for, FALLBACK=https://api.lemonsqueezy.com to ask Lemon Squeezy about keys
// that are not here yet. Turn FALLBACK off before 31 March 2027.
//
// Needs Node 22.13 or newer and no packages. Back up the pepper: without it no key matches.
// This is a starting point to read and change, not a finished product.

import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

export function open(path) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS keys (
      id               INTEGER PRIMARY KEY,   -- the Lemon Squeezy id for imported keys
      hash             TEXT NOT NULL UNIQUE,  -- never the key itself
      last12           TEXT NOT NULL,         -- so support can match what a customer reads out
      activation_limit INTEGER,               -- empty or 0 means no limit
      disabled         INTEGER NOT NULL DEFAULT 0,
      ended            INTEGER NOT NULL DEFAULT 0,  -- subscription over, or refunded
      past_due         INTEGER NOT NULL DEFAULT 0,  -- blocks new devices only
      expires_at       TEXT,
      created_at       TEXT NOT NULL,
      owner            TEXT NOT NULL DEFAULT 'lemonsqueezy',  -- who decides if this key is good
      meta             TEXT NOT NULL          -- original store, product and variant ids
    );
    CREATE TABLE IF NOT EXISTS instances (
      id         TEXT PRIMARY KEY,            -- the instance_id saved on the customer's device
      key_id     INTEGER NOT NULL REFERENCES keys(id),
      name       TEXT NOT NULL,
      created_at TEXT NOT NULL,
      source     TEXT NOT NULL,
      removed_at TEXT                         -- kept, so a later import does not bring it back
    );
    CREATE INDEX IF NOT EXISTS by_key ON instances(key_id);
  `);
  return db;
}

// Lemon Squeezy ignores letter case, so this does too.
const normal = (key) => key.trim().toLowerCase();
// A fast hash is fine because these keys are long and random. It is not fine for passwords.
const hash = (key, pepper) => createHmac("sha256", pepper).update(normal(key)).digest("hex");
const stamp = (d) => (d ? new Date(d).toISOString().replace("Z", "000Z") : null);

/** One transaction. IMMEDIATE takes the write lock first, so two devices cannot share one place. */
function locked(db, work) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = work();
    db.exec("COMMIT");
    return out;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

/** Load the file made by scripts/export-licenses.mjs. Safe to run again every day. */
export function importKeys(db, pepper, data) {
  const byItem = (rows) => new Map(rows.map((r) => [String(r.attributes.order_item_id ?? r.id), r.attributes]));
  const items = byItem(data.orderItems ?? []);
  const subs = byItem(data.subscriptions ?? []);
  const count = { keys: 0, instances: 0, removed: 0, leftAlone: 0 };
  const putKey = db.prepare(`
    INSERT INTO keys (id, hash, last12, activation_limit, disabled, ended, past_due, expires_at, created_at, meta)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET activation_limit = excluded.activation_limit, disabled = excluded.disabled,
      ended = excluded.ended, past_due = excluded.past_due, expires_at = excluded.expires_at, meta = excluded.meta`);
  const putInstance = db.prepare(
    "INSERT OR IGNORE INTO instances (id, key_id, name, created_at, source) VALUES (?, ?, ?, ?, 'lemonsqueezy')");

  return locked(db, () => {
    // Once you own a key, for example after its subscription moved, Lemon Squeezy has no say in it.
    const mine = new Set(db.prepare("SELECT id FROM keys WHERE owner <> 'lemonsqueezy'").all().map((r) => r.id));
    for (const row of data.keys) {
      const id = Number(row.id), a = row.attributes;
      if (mine.has(id)) { count.leftAlone++; continue; }
      const sub = subs.get(String(a.order_item_id));
      const bought = sub ?? items.get(String(a.order_item_id)) ?? {};
      const datePassed = a.expires_at && new Date(a.expires_at) <= new Date();
      putKey.run(id, hash(a.key, pepper), a.key.slice(-12), a.activation_limit ?? null, a.disabled ? 1 : 0,
        a.status === "expired" && !datePassed ? 1 : 0,
        ["past_due", "unpaid"].includes(sub?.status) ? 1 : 0,
        a.expires_at ?? null, a.created_at,
        JSON.stringify({
          store_id: a.store_id, order_id: a.order_id, order_item_id: a.order_item_id, product_id: a.product_id,
          product_name: bought.product_name ?? null, variant_id: bought.variant_id ?? null,
          variant_name: bought.variant_name ?? null, customer_id: a.customer_id,
          customer_name: a.user_name, customer_email: a.user_email,
        }));
      count.keys++;
    }
    const seen = new Set();
    for (const row of data.instances) {
      const a = row.attributes;
      seen.add(a.identifier);                 // identifier is what the app saved, not the numeric id
      if (!mine.has(Number(a.license_key_id))) {
        count.instances += Number(putInstance.run(a.identifier, Number(a.license_key_id), a.name, a.created_at).changes);
      }
    }
    // Devices removed at Lemon Squeezy since the last import. Devices added here are not touched.
    const old = db.prepare(`SELECT i.id, i.key_id FROM instances i JOIN keys k ON k.id = i.key_id
      WHERE i.source = 'lemonsqueezy' AND i.removed_at IS NULL AND k.owner = 'lemonsqueezy'`).all();
    const drop = db.prepare("UPDATE instances SET removed_at = ? WHERE id = ?");
    for (const i of old) if (!seen.has(i.id)) { drop.run(new Date().toISOString(), i.id); count.removed++; }
    return count;
  });
}

/** Make a key for a new sale. The full text is returned once and is not stored. */
export function createKey(db, pepper, { activationLimit = null, expiresAt = null, meta }) {
  const key = randomUUID();
  return locked(db, () => {
    // New ids start far above imported ones, and still fit in 32 bits for strict apps.
    const id = Math.max(1_000_000_000, db.prepare("SELECT max(id) AS m FROM keys").get().m ?? 0) + 1;
    db.prepare(`INSERT INTO keys (id, hash, last12, activation_limit, expires_at, created_at, owner, meta)
      VALUES (?, ?, ?, ?, ?, ?, 'own', ?)`)
      .run(id, hash(key, pepper), key.slice(-12), activationLimit, expiresAt, new Date().toISOString(), JSON.stringify(meta));
    return { id, key };
  });
}

/** Call this from your new provider's webhook. After it, Lemon Squeezy cannot change the key. */
export function takeOver(db, keyId, { ended = false, pastDue = false, disabled = false } = {}) {
  return db.prepare("UPDATE keys SET owner = 'own', ended = ?, past_due = ?, disabled = ? WHERE id = ?")
    .run(ended ? 1 : 0, pastDue ? 1 : 0, disabled ? 1 : 0, keyId).changes === 1;
}

const FLAG = { activate: "activated", validate: "valid", deactivate: "deactivated" };
const MUST = { activate: ["license_key", "instance_name"], validate: ["license_key"], deactivate: ["license_key", "instance_id"] };

/** The three calls. Returns { status, body }, plus askOld when Lemon Squeezy may know more. */
export function answer(db, pepper, action, input) {
  const missing = MUST[action].filter((f) => typeof input[f] !== "string" || !input[f].trim());
  if (missing.length) {
    const say = (f) => `The ${f.replaceAll("_", " ")} field is required.`;
    return { status: 422, body: { message: say(missing[0]), errors: Object.fromEntries(missing.map((f) => [f, [say(f)]])) } };
  }
  const flag = FLAG[action];
  const none = (error, askOld = false) => ({ status: 404, body: { [flag]: false, error }, askOld });

  return locked(db, () => {
    const row = db.prepare("SELECT * FROM keys WHERE hash = ?").get(hash(input.license_key, pepper));
    if (!row) return none("license_key not found.", true);
    const usage = () => db.prepare("SELECT count(*) AS n FROM instances WHERE key_id = ? AND removed_at IS NULL").get(row.id).n;
    const over = row.ended || (row.expires_at && new Date(row.expires_at) <= new Date());
    const view = () => {
      const n = usage();
      return {
        license_key: {
          id: row.id, status: row.disabled ? "disabled" : over ? "expired" : n ? "active" : "inactive",
          key: input.license_key.trim(), activation_limit: row.activation_limit, activation_usage: n,
          created_at: stamp(row.created_at), expires_at: stamp(row.expires_at),
        },
        meta: JSON.parse(row.meta),
      };
    };
    const no = (error) => ({ status: 400, body: { [flag]: false, error, ...view() } });
    const yes = (instance) => {
      const { license_key, meta } = view();
      return { status: 200, body: { [flag]: true, error: null, license_key, ...(instance !== undefined && { instance }), meta } };
    };

    // Look the device up together with the key, or one customer's device id would work with another's key.
    let device = null;
    if (action !== "activate" && input.instance_id) {
      device = db.prepare("SELECT * FROM instances WHERE id = ? AND key_id = ?").get(input.instance_id, row.id);
      if (!device || device.removed_at) return none("instance_id not found.", !device && row.owner === "lemonsqueezy");
    }
    if (row.disabled) return no("This license key is disabled.");
    if (over) return no("This license key is expired.");

    if (action === "activate") {
      if (row.past_due) return no("This license key's subscription is not active.");
      if (row.activation_limit && usage() >= row.activation_limit) return no("This license key has reached the activation limit.");
      device = { id: randomUUID(), name: input.instance_name, created_at: new Date().toISOString() };
      db.prepare("INSERT INTO instances (id, key_id, name, created_at, source) VALUES (?, ?, ?, ?, 'own')")
        .run(device.id, row.id, device.name, device.created_at);
    }
    if (action === "deactivate") {
      db.prepare("UPDATE instances SET removed_at = ? WHERE id = ?").run(new Date().toISOString(), device.id);
      return yes(undefined);                  // Lemon Squeezy sends no instance here
    }
    return yes(device && { id: device.id, name: device.name, created_at: stamp(device.created_at) });
  });
}

/** Counts calls per minute in memory. Put a shared limiter in front if you run several servers. */
function limiter(max) {
  let hits = new Map(), started = Date.now();
  return (who) => {
    if (Date.now() - started > 60_000) { hits = new Map(); started = Date.now(); }
    hits.set(who, (hits.get(who) ?? 0) + 1);
    return hits.get(who) <= max;
  };
}

async function readBody(req) {
  let text = "";
  for await (const part of req) if ((text += part).length > 10_000) throw new Error("too big");
  if ((req.headers["content-type"] ?? "").includes("json")) return Object(JSON.parse(text || "{}"));
  return Object.fromEntries(new URLSearchParams(text));
}

export function serve(db, { pepper, fallback, trustProxy = false, perKey = 60, perAddress = 600 }) {
  const keyOk = limiter(perKey), addressOk = limiter(perAddress);
  return createServer(async (req, res) => {
    const send = (status, body, extra = {}) =>
      res.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*", ...extra }).end(JSON.stringify(body));
    try {
      if (req.method === "OPTIONS") return send(200, {}, { "access-control-allow-methods": "POST", "access-control-allow-headers": "content-type, accept" });
      const action = /^\/v1\/licenses\/(activate|validate|deactivate)\/?$/.exec(new URL(req.url, "http://x").pathname)?.[1];
      if (!action) return send(404, { error: "Not found." });
      if (req.method !== "POST") return send(405, { error: "Use POST." }, { allow: "POST" });

      const input = await readBody(req).catch(() => null);
      if (!input) return send(400, { error: "The request could not be read." });
      const from = (trustProxy && req.headers["x-forwarded-for"]?.split(",").at(-1).trim()) || req.socket.remoteAddress;
      if (!addressOk(from) || !keyOk(hash(String(input.license_key ?? from), pepper))) {
        return send(429, { error: "Too many requests." }, { "retry-after": "60" });
      }

      const out = answer(db, pepper, action, input);
      if (!out.askOld || !fallback) return send(out.status, out.body);
      // Not here yet. If Lemon Squeezy cannot be reached, say "try again", never "bad key".
      const old = await fetch(`${fallback}/v1/licenses/${action}`, {
        method: "POST", signal: AbortSignal.timeout(8000), headers: { accept: "application/json" },
        body: new URLSearchParams(Object.entries(input).filter(([, v]) => typeof v === "string")),
      }).then(async (r) => ({ status: r.status, body: await r.json() })).catch(() => null);
      const clear = old && FLAG[action] in old.body;
      return clear ? send(old.status, old.body) : send(503, { error: "License check is not available. Try again." }, { "retry-after": "30" });
    } catch (err) {
      console.error("license server:", err.message);   // the message only: never log a key
      if (!res.headersSent) send(500, { error: "Something went wrong. Try again." });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pepper = process.env.LICENSE_KEY_PEPPER;
  if (!pepper || pepper.length < 32) {
    console.error("Set LICENSE_KEY_PEPPER to at least 32 random characters, and keep a copy somewhere safe.");
    process.exit(1);
  }
  const db = open(process.env.LICENSE_DB ?? "licenses.db");
  if (process.argv[2] === "import") {
    console.log(importKeys(db, pepper, JSON.parse(readFileSync(process.argv[3], "utf8"))));
  } else {
    const port = Number(process.env.PORT ?? 8787);
    serve(db, { pepper, fallback: process.env.FALLBACK, trustProxy: process.env.TRUST_PROXY === "1" })
      .listen(port, () => console.log(`License server on port ${port}`));
  }
}
