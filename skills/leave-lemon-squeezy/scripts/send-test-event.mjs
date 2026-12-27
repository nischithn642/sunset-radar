#!/usr/bin/env node
// Sends one signed, made-up Lemon Squeezy event to your own test server.
// Lemon Squeezy cannot rehearse a real move in test mode, so this is how you check your handler.
//
//   LEMONSQUEEZY_WEBHOOK_SECRET=<test secret> node send-test-event.mjs <url> <event> <subscription id>
//
//   node send-test-event.mjs http://localhost:3000/api/webhooks/lemonsqueezy subscription_migrated 1234 --user=42
//
// --user=42 is sent as meta.custom_data.user_id. Use a user that exists in your test database.
//
// For subscription_migrated also set STRIPE_ACCOUNT_ID, TEST_STRIPE_SUBSCRIPTION_ID and
// TEST_STRIPE_CUSTOMER_ID from your Stripe sandbox. It refuses to send anywhere but this computer
// unless you add --allow-remote. Needs Node 18 or newer.

import { createHmac } from "node:crypto";

const [url, event, id] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const user = process.argv.find((a) => a.startsWith("--user="))?.slice(7);
const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
const day = 86_400_000, at = (days) => new Date(Date.now() + days * day).toISOString();
const states = {
  subscription_created: { status: "active", cancelled: false, renews_at: at(30), ends_at: null },
  subscription_updated: { status: "active", cancelled: false, renews_at: at(30), ends_at: null },
  subscription_cancelled: { status: "cancelled", cancelled: true, renews_at: at(10), ends_at: at(10) },
  subscription_expired: { status: "expired", cancelled: true, renews_at: at(-1), ends_at: at(-1) },
  subscription_migrated: { status: "expired", cancelled: true, renews_at: at(10), ends_at: at(0) },
};
if (!url || !id || !secret || !states[event]) {
  console.error(`Use: LEMONSQUEEZY_WEBHOOK_SECRET=... node send-test-event.mjs <url> <event> <subscription id>\nEvents: ${Object.keys(states).join(", ")}`);
  process.exit(1);
}
if (!["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname) && !process.argv.includes("--allow-remote")) {
  console.error("That is not this computer. Add --allow-remote if it is your own test server.");
  process.exit(1);
}

const body = JSON.stringify({
  meta: {
    event_name: event, test_mode: true, ...(user && { custom_data: { user_id: user } }),
    ...(event === "subscription_migrated" && { migration: {
      stripe_subscription_id: process.env.TEST_STRIPE_SUBSCRIPTION_ID ?? null,
      stripe_customer_id: process.env.TEST_STRIPE_CUSTOMER_ID ?? null,
      stripe_account_id: process.env.STRIPE_ACCOUNT_ID ?? null, migrated_at: at(0),
    } }),
  },
  data: { type: "subscriptions", id, attributes: {
    store_id: 1, customer_id: 1, order_id: 1, order_item_id: 1, product_id: 1, variant_id: 1, product_name: "Test", variant_name: "Test",
    user_name: "Test Person", user_email: "test@example.com", status_formatted: "Test", payment_processor: "stripe", card_brand: "visa", card_last_four: "4242",
    pause: null, trial_ends_at: null, billing_anchor: 1, first_subscription_item: { id: 1, subscription_id: Number(id) || 1, price_id: 1, quantity: 1 },
    urls: { update_payment_method: "https://example.com", customer_portal: "https://example.com" },
    created_at: at(-30), updated_at: at(0), test_mode: true, ...states[event],
  } },
});
const res = await fetch(url, {
  method: "POST", body,
  headers: { "content-type": "application/json", "x-event-name": event, "x-signature": createHmac("sha256", secret).update(body).digest("hex") },
});
console.log(res.status, (await res.text()).slice(0, 500));
