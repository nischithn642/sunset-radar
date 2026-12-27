// One small shape for a subscription, whichever company bills it, and one rule for access.
// Copy what you need. No packages. Tested with made-up payloads, not with a live account.
//
// The database calls are passed in, so this works with any database:
//   db.transaction(fn)                  runs fn(tx) in one transaction
//   tx.firstTime(provider, eventKey)    saves the key, returns false if it was there already
//   tx.find(lemonSqueezyId)             returns the saved row or null
//   tx.save(row, { lemonSqueezyId, at, custom })   inserts or updates one subscription. Find it by lemonSqueezyId
//                                       if that is given, otherwise by row.provider and row.subscriptionId, never by
//                                       user or email. custom holds your own user id. When it is empty, keep the old one.
//
// No transactions in your database driver? Save the change first and the event key last. Every save writes the
// full state, so doing it twice is harmless. Put the "someone else bills them" check inside the UPDATE itself.
//
// Does your app compare status words in other places? Move them all to hasAccess(). A check such as
// status !== "cancelled" lets Stripe's "canceled" in, because it has one l.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** True only if Lemon Squeezy signed this exact body. Pass the raw text, not parsed JSON. */
export function verifyLemonSqueezy(rawBody, header, secret) {
  // Check the shape first: timingSafeEqual throws on a missing or short header.
  if (!/^[0-9a-f]{64}$/i.test(header ?? "")) return false;
  const want = createHmac("sha256", secret).update(rawBody).digest();
  return timingSafeEqual(want, Buffer.from(header, "hex"));
}

const iso = (v) => (v == null ? null : new Date(typeof v === "number" ? v * 1000 : v).toISOString());
const pick = (map, status, who) => {
  if (!Object.hasOwn(map, status)) throw new Error(`Unknown ${who} status: ${status}`);
  return map[status];
};

/** For events that carry a subscription. Not for subscription_payment_*, which carry an invoice. */
export function fromLemonSqueezy(sub) {
  const a = sub.attributes;
  const state = pick({
    on_trial: "trialing", active: "active", past_due: "past_due", unpaid: "unpaid",
    cancelled: "active",                       // paid for until ends_at
    paused: a.pause?.mode === "free" ? "active" : "paused",
    expired: "ended",
  }, a.status, "Lemon Squeezy");
  return {
    provider: "lemonsqueezy", subscriptionId: String(sub.id), customerId: String(a.customer_id), plan: String(a.variant_id),
    state, renewsAt: a.status === "cancelled" ? null : iso(a.renews_at), endsAt: iso(a.ends_at),
  };
}

/** Needs API version 2025-03-31 or later, where the period end sits on the item. */
export function fromStripe(sub) {
  const item = sub.items.data[0];
  let state = pick({
    trialing: "trialing", active: "active", past_due: "past_due", unpaid: "unpaid", paused: "paused",
    canceled: "ended", incomplete_expired: "ended", incomplete: "pending",
  }, sub.status, "Stripe");
  if (state === "active" && sub.pause_collection?.behavior === "void") state = "paused";
  const endsAt = sub.ended_at ?? sub.cancel_at ?? (sub.cancel_at_period_end ? item.current_period_end : null);
  const id = (x) => (typeof x === "string" ? x : x.id);
  return {
    provider: "stripe", subscriptionId: sub.id, customerId: id(sub.customer),
    plan: id(item.price.product),              // the product, because moved subscriptions get new price ids
    state, renewsAt: endsAt ? null : iso(item.current_period_end), endsAt: iso(endsAt),
  };
}

/** Raw webhook JSON. Paddle's own library gives the same fields in camelCase. */
export function fromPaddle(sub) {
  const state = pick({ trialing: "trialing", active: "active", past_due: "past_due", paused: "paused", canceled: "ended" }, sub.status, "Paddle");
  const endsAt = sub.canceled_at ?? (sub.scheduled_change?.action === "cancel" ? sub.scheduled_change.effective_at : null);
  return {
    provider: "paddle", subscriptionId: sub.id, customerId: sub.customer_id, plan: sub.items[0].price.id,
    state, renewsAt: iso(sub.next_billed_at), endsAt: iso(endsAt),
  };
}

export function fromPolar(sub) {
  const state = pick({
    trialing: "trialing", active: "active", past_due: "past_due", paused: "paused", incomplete: "pending",
    unpaid: "ended", canceled: "ended", incomplete_expired: "ended", trial_ended: "ended",
  }, sub.status, "Polar");
  const endsAt = sub.ends_at ?? (sub.cancel_at_period_end ? sub.current_period_end : null);
  return {
    provider: "polar", subscriptionId: sub.id, customerId: sub.customer_id, plan: sub.product_id,
    state, renewsAt: endsAt ? null : iso(sub.current_period_end), endsAt: iso(endsAt),
  };
}

/** The only place that decides who gets in. Late payers keep access while the card is retried. */
export function hasAccess(row, now = new Date()) {
  if (!row || !["trialing", "active", "past_due"].includes(row.state)) return false;
  return !row.endsAt || now < new Date(row.endsAt);
}

/**
 * The Lemon Squeezy webhook, ready for the move to Stripe. Returns the HTTP status to send.
 * getStripeSubscription(id) should call stripe.subscriptions.retrieve(id).
 */
export async function handleLemonSqueezy({ rawBody, signature, secret, db, stripeAccountId, getStripeSubscription, onOther }) {
  if (!verifyLemonSqueezy(rawBody, signature, secret)) return 401;
  const { meta, data } = JSON.parse(rawBody);
  const key = createHash("sha256").update(rawBody).digest("hex");   // Lemon Squeezy documents no event id

  // Mark and change in one transaction. If the change fails, the mark goes too and the retry works.
  await db.transaction(async (tx) => {
    if (!(await tx.firstTime("lemonsqueezy", key))) return;

    if (meta.event_name === "subscription_migrated") {
      const moved = meta.migration;
      if (!moved?.stripe_subscription_id) return;                   // a simulated event has empty ids
      if (moved.stripe_account_id !== stripeAccountId) throw new Error("This move belongs to another Stripe account.");
      // The status in this event says "expired". Ignore it and ask Stripe.
      await tx.save(fromStripe(await getStripeSubscription(moved.stripe_subscription_id)), { lemonSqueezyId: String(data.id), at: moved.migrated_at });
      return;
    }
    if (data.type !== "subscriptions") { await onOther?.(tx, meta.event_name, data); return; }

    const row = await tx.find(String(data.id));
    if (row && row.provider !== "lemonsqueezy") return;             // someone else bills them now
    if (row?.changedAt && new Date(data.attributes.updated_at) < new Date(row.changedAt)) return;   // an old event, late
    await tx.save(fromLemonSqueezy(data), { lemonSqueezyId: String(data.id), at: data.attributes.updated_at, custom: meta.custom_data });
  });
  return 200;
}

/**
 * The Stripe webhook. It must be live before the first customer moves, or nobody hears about a cancellation there.
 * Check the signature first: event = stripe.webhooks.constructEvent(rawBody, header, secret).
 * Listen to checkout.session.completed, customer.subscription.created, .updated and .deleted,
 * invoice.paid and invoice.payment_failed. Every one of them does the same thing: ask Stripe how it stands now.
 */
export async function handleStripe({ event, db, getStripeSubscription }) {
  const o = event.data.object;
  const sub = event.type.startsWith("customer.subscription.") ? o.id
    : o.parent?.subscription_details?.subscription ?? o.subscription;   // from an invoice, or a finished checkout
  await db.transaction(async (tx) => {
    if (!(await tx.firstTime("stripe", event.id)) || !sub) return;
    const now = await getStripeSubscription(typeof sub === "string" ? sub : sub.id);
    await tx.save(fromStripe(now), { at: new Date().toISOString(), custom: now.metadata });
  });
  return 200;
}
