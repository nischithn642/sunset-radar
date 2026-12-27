import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { fromLemonSqueezy, fromPaddle, fromPolar, fromStripe, handleLemonSqueezy, handleStripe, hasAccess, verifyLemonSqueezy } from "../leave-lemon-squeezy/templates/billing.mjs";

const secret = "test-secret", now = new Date("2027-01-10T00:00:00Z"), soon = "2027-01-20T00:00:00.000Z", gone = "2027-01-01T00:00:00.000Z";
const unix = (d) => Date.parse(d) / 1000;
const ls = (status, extra = {}) => ({ type: "subscriptions", id: "77", attributes: { customer_id: 5, variant_id: 9, status, renews_at: soon, ends_at: null, pause: null, updated_at: "2027-01-05T00:00:00Z", ...extra } });
const st = (status, extra = {}) => ({ id: "sub_1", customer: "cus_1", status, items: { data: [{ current_period_end: unix(soon), price: { id: "price_new", product: "prod_pro" } }] }, ...extra });
const pd = (status, extra = {}) => ({ id: "sub_p", customer_id: "ctm_1", status, items: [{ price: { id: "pri_1" } }], next_billed_at: soon, scheduled_change: null, canceled_at: null, ...extra });
const po = (status, extra = {}) => ({ id: "p1", customer_id: "c1", product_id: "pr1", status, current_period_end: soon, cancel_at_period_end: false, ends_at: null, ...extra });
const pause = (mode) => ({ pause: { mode, resumes_at: null } });

test("who gets in, for every status we know", () => {
  const rows = [
    ["trial", fromLemonSqueezy(ls("on_trial")), true], ["active", fromLemonSqueezy(ls("active")), true],
    ["late payer", fromLemonSqueezy(ls("past_due")), true], ["unpaid", fromLemonSqueezy(ls("unpaid")), false],
    ["cancelled, time left", fromLemonSqueezy(ls("cancelled", { ends_at: soon })), true], ["cancelled, time over", fromLemonSqueezy(ls("cancelled", { ends_at: gone })), false],
    ["paused free", fromLemonSqueezy(ls("paused", pause("free"))), true], ["paused void", fromLemonSqueezy(ls("paused", pause("void"))), false],
    ["expired", fromLemonSqueezy(ls("expired", { ends_at: gone })), false],
    ["stripe active", fromStripe(st("active")), true], ["stripe leaving", fromStripe(st("active", { cancel_at_period_end: true })), true],
    ["stripe late", fromStripe(st("past_due")), true], ["stripe first payment open", fromStripe(st("incomplete")), false],
    ["stripe ended", fromStripe(st("canceled", { ended_at: unix(gone) })), false],
    ["stripe pause void", fromStripe(st("active", { pause_collection: { behavior: "void" } })), false], ["stripe pause free", fromStripe(st("active", { pause_collection: { behavior: "mark_uncollectible" } })), true],
    ["paddle active", fromPaddle(pd("active")), true], ["paddle leaving", fromPaddle(pd("active", { scheduled_change: { action: "cancel", effective_at: soon } })), true], ["paddle ended", fromPaddle(pd("canceled", { canceled_at: gone })), false],
    ["polar active", fromPolar(po("active")), true], ["polar leaving", fromPolar(po("active", { cancel_at_period_end: true })), true], ["polar trial over", fromPolar(po("trial_ended")), false],
  ];
  for (const [name, row, want] of rows) assert.equal(hasAccess(row, now), want, name);
  assert.equal(hasAccess(null), false);
  assert.throws(() => fromStripe(st("something_new")), /Unknown Stripe status/);
  assert.throws(() => fromLemonSqueezy(ls("paid")), /Unknown/);       // an invoice sent to the wrong function
});

const sign = (body) => createHmac("sha256", secret).update(body).digest("hex");
test("a wrong, short or missing signature is refused and does not crash", () => {
  assert.equal(verifyLemonSqueezy("{}", sign("{}"), secret), true);
  for (const bad of [undefined, "", "abc", "z".repeat(64), sign("{} ")]) assert.equal(verifyLemonSqueezy("{}", bad, secret), false);
});

/** A tiny in-memory database that really undoes a failed transaction. */
function memory(first = {}) {
  const state = { rows: new Map(Object.entries(first)), seen: new Set(), saves: 0, fail: false };
  return { state, async transaction(fn) {
    const rows = new Map(state.rows), seen = new Set(state.seen);
    try {
      await fn({
        firstTime: async (p, k) => !state.seen.has(p + k) && !!state.seen.add(p + k),
        find: async (id) => state.rows.get(id) ?? null,
        save: async (row, { lemonSqueezyId, at, custom }) => {
          if (state.fail) throw new Error("database down");
          const id = lemonSqueezyId ?? [...state.rows].find(([, r]) => r.provider === row.provider && r.subscriptionId === row.subscriptionId)?.[0] ?? row.subscriptionId;
          state.saves++; state.rows.set(id, { ...row, changedAt: at, user: custom?.user_id ?? state.rows.get(id)?.user });
        },
      });
    } catch (err) { state.rows = rows; state.seen = seen; throw err; }
  } };
}
const event = (name, data, meta = {}) => JSON.stringify({ meta: { event_name: name, ...meta }, data });
const send = (db, rawBody, signature = sign(rawBody)) => handleLemonSqueezy({ rawBody, signature, secret, db, stripeAccountId: "acct_1", getStripeSubscription: async () => st("active") });
const migration = { stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1", stripe_account_id: "acct_1", migrated_at: "2027-01-08T00:00:00Z" };
const active = () => memory({ 77: { ...fromLemonSqueezy(ls("active")), changedAt: "2027-01-05T00:00:00Z" } });

test("a moved customer keeps access, and late events from Lemon Squeezy change nothing", async () => {
  const db = active();
  assert.equal(await send(db, event("subscription_migrated", ls("expired", { ends_at: gone }), { migration })), 200);
  assert.equal(db.state.rows.get("77").provider, "stripe");
  assert.equal(db.state.rows.get("77").plan, "prod_pro");
  for (const name of ["subscription_updated", "subscription_cancelled", "subscription_expired"]) await send(db, event(name, ls("expired", { ends_at: gone, updated_at: "2027-01-09T00:00:00Z" })));
  assert.equal(hasAccess(db.state.rows.get("77"), now), true);
});
test("a new customer is saved with your user id, and Stripe events keep a moved customer up to date", async () => {
  const db = memory();
  await send(db, event("subscription_created", ls("active"), { custom_data: { user_id: "42" } }));
  assert.equal(db.state.rows.get("77").user, "42");
  await send(db, event("subscription_migrated", ls("expired", { ends_at: gone }), { migration }));
  assert.equal(db.state.rows.get("77").user, "42", "a move must not lose the user");
  const stripe = (id, type, object, sub) => handleStripe({ event: { id, type, data: { object } }, db, getStripeSubscription: async () => sub });
  await stripe("evt_1", "invoice.payment_failed", { parent: { subscription_details: { subscription: "sub_1" } } }, st("past_due", { metadata: {} }));
  assert.equal(db.state.rows.get("77").state, "past_due");
  await stripe("evt_2", "customer.subscription.deleted", { id: "sub_1" }, st("canceled", { ended_at: unix(gone) }));
  await stripe("evt_2", "customer.subscription.deleted", { id: "sub_1" }, st("active"));                    // the same event again
  assert.equal(hasAccess(db.state.rows.get("77"), now), false);
  await stripe("evt_3", "checkout.session.completed", { subscription: "sub_9" }, { ...st("active"), id: "sub_9", metadata: { user_id: "43" } });
  assert.equal(db.state.rows.get("sub_9").user, "43");
  const before = db.state.saves;
  await stripe("evt_4", "charge.refunded", { id: "ch_1" }, st("active"));                                  // nothing to do with a subscription
  assert.equal(db.state.saves, before);
});
test("a simulated move with empty ids changes nothing, and another account is refused", async () => {
  const db = active();
  await send(db, event("subscription_migrated", ls("expired"), { migration: { stripe_subscription_id: null } }));
  assert.equal(db.state.saves, 0);
  await assert.rejects(send(db, event("subscription_migrated", ls("expired"), { migration: { ...migration, stripe_account_id: "acct_2" } })), /another Stripe account/);
});
test("repeats, late events, bad signatures and a failed database are handled", async () => {
  const db = active(), body = event("subscription_cancelled", ls("cancelled", { ends_at: soon, updated_at: "2027-01-06T00:00:00Z" }));
  assert.equal(await send(db, body, "bad"), 401);
  db.state.fail = true;
  await assert.rejects(send(db, body));
  db.state.fail = false;
  await send(db, body); await send(db, body);
  assert.equal(db.state.saves, 1);
  assert.equal(hasAccess(db.state.rows.get("77"), now), true);
  await send(db, event("subscription_updated", ls("active", { updated_at: "2027-01-02T00:00:00Z" })));
  assert.equal(db.state.rows.get("77").endsAt, soon);
  await send(db, event("subscription_payment_success", { type: "subscription-invoices", id: "9", attributes: { status: "paid", subscription_id: 77 } }));
  assert.equal(db.state.saves, 1);
});
test("the test-event script signs its event correctly and will not call another computer", async () => {
  const script = fileURLToPath(new URL("../leave-lemon-squeezy/scripts/send-test-event.mjs", import.meta.url));
  const db = active();
  const server = createServer(async (req, res) => { let raw = ""; for await (const c of req) raw += c; res.writeHead(await send(db, raw, req.headers["x-signature"])).end(); });
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  const env = { ...process.env, LEMONSQUEEZY_WEBHOOK_SECRET: secret, STRIPE_ACCOUNT_ID: "acct_1", TEST_STRIPE_SUBSCRIPTION_ID: "sub_1" };
  const run = async (url) => { const p = spawn(process.execPath, [script, url, "subscription_migrated", "77"], { env }); let out = ""; p.stdout.on("data", (d) => (out += d)); const [code] = await once(p, "close"); return { code, out }; };
  const ok = await run(`http://127.0.0.1:${server.address().port}/`);
  server.close();
  assert.match(ok.out, /^200/);
  assert.equal(db.state.rows.get("77").provider, "stripe");
  assert.equal((await run("https://example.com/")).code, 1);
});
