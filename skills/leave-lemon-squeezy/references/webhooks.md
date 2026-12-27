# Webhooks

## What stops working

A webhook is a message Lemon Squeezy sends your server when something happens: paid, cancelled, refunded. Your server uses it to decide who has access. After 31 March 2027 the messages stop. A new provider sends different ones, with different names, shapes and signatures.

**The dangerous part is not the end. It is the move.** Three mistakes lock out people who are paying:

1. **"Expired" can mean "moved".** When a subscription moves to Stripe, Lemon Squeezy sends `subscription_migrated` with the status `expired`. [It means they stopped billing](https://docs.lemonsqueezy.com/migration/digital-fulfillment), not that the customer left.
2. **"Cancelled" does not mean "over".** The customer has paid until `ends_at` and keeps access until then.
3. **Paying can look like failing.** `subscription_payment_success` carries an invoice, whose status is `paid`. Code that expects `active` [removes access from someone who just paid](https://github.com/JohnDominicJasmin/liquidity-hq/issues/1422).

## Step 1: get ready for the move, before anything moves

Even if you change nothing else, add this to your existing Lemon Squeezy handler. Lemon Squeezy tries each message [three times within about 30 seconds](https://docs.lemonsqueezy.com/help/webhooks/webhook-requests), then gives up. If your code ignores `subscription_migrated`, the link between the old and the new subscription is lost.

```js
if (meta.event_name === "subscription_migrated") {
  const moved = meta.migration;
  if (!moved?.stripe_subscription_id) return;                  // a simulated event has empty IDs
  if (moved.stripe_account_id !== process.env.STRIPE_ACCOUNT_ID) throw new Error("Another Stripe account");
  const sub = await stripe.subscriptions.retrieve(moved.stripe_subscription_id);
  await saveSubscription(data.id, fromStripe(sub));            // provider is now "stripe"
  return;                                                      // never copy the "expired" status
}
```

- **Turn the event on first.** Lemon Squeezy only sends events you ticked. A person opens Settings > Webhooks, on the **live** webhook, and ticks `subscription_migrated`. Without that, this code never runs.
- **What this code needs:** the `stripe` package, `STRIPE_SECRET_KEY` and `STRIPE_ACCOUNT_ID` on the server, and database columns for the provider and the new ID. Add the columns to the live database before you release the code.
- **Have the Stripe webhook running too** (step 3) before the first customer moves. Otherwise nobody tells you when a moved customer cancels.
- **Ask Stripe for the subscription yourself.** Stripe usually sends nothing until the next renewal, which can be a year away.
- **Find the customer by the Lemon Squeezy subscription ID,** never by email. Emails change, and one person can pay for two accounts.
- **Missed one?** The Migration Hub has a mapping report with both IDs. Load the missing rows from it.

Public code reviews found this gap in [Lemon Squeezy's own Next.js template](https://github.com/lmsqueezy/nextjs-billing/issues/25) and in [Open SaaS](https://github.com/wasp-lang/open-saas/issues/810). If you started from a template, check yours.

**Each route announces a move differently:**

| Moving to | What you receive |
|---|---|
| Stripe | `subscription_migrated` from Lemon Squeezy |
| Polar | `subscription.migrated` from Polar, **and** `subscription_cancelled`, then `subscription_expired`, from Lemon Squeezy |
| Paddle | `subscription.imported` from Paddle. You cancel at Lemon Squeezy yourself |

## Step 2: one owner for each subscription

Save who bills each customer. Once it is someone else, Lemon Squeezy may not change that customer any more:

```js
const row = await findSubscription(data.id);
if (row && row.provider !== "lemonsqueezy") return;            // someone else bills them now
```

This one line makes every late "cancelled" and "expired" **message** harmless, on all three routes.

Messages are not the only way in. If your cancel, pause or change-plan button calls Lemon Squeezy and saves the answer, it can overwrite a moved customer too. Put the same check there, or finish [subscriptions](subscriptions.md) before anyone moves.

## Step 3: add the new handler next to the old one

Keep both addresses and both secrets until nobody is billed by Lemon Squeezy.

**Check the signature on the raw body**, before anything parses it. In Express, put the webhook route above `express.json()`.

| | Stripe | Paddle | Polar |
|---|---|---|---|
| Header | `Stripe-Signature` | `Paddle-Signature` | `webhook-id`, `webhook-timestamp`, `webhook-signature` |
| Check | `stripe.webhooks.constructEvent(raw, header, secret)` | `await paddle.webhooks.unmarshal(raw, secret, header)` | `await webhooks.validateEvent(raw, headers, secret)` |
| Too old after | 5 minutes | **5 seconds** | set by the library |
| Answer within | quickly | 5 seconds | 10 seconds |
| Tries again for | up to 3 days | about 2 days | 10 times |
| Save this ID to act once | `event.id` | `event_id`, not `notification_id` | the `webhook-id` header |

- **The arguments are in a different order.** Stripe takes the header first, Paddle takes the secret first.
- **Paddle: check on arrival, not in a queue.** After 5 seconds a good message is refused. Keep the server clock right.
- **Polar: ten failures in a row turn your address off.** A redirect counts as a failure, so give it the final address.
- **Polar: pin the version.** By its [published schedule](https://polar.sh/docs/api-reference/versioning.md), API `2026-10` is removed in the first week of April 2027, days after Lemon Squeezy closes. Plan for `2027-01`.

Sources: [Stripe](https://docs.stripe.com/webhooks.md), [Paddle](https://developer.paddle.com/webhooks/about/signature-verification.md), [Polar](https://polar.sh/docs/integrate/webhooks/delivery.md).

**The old Lemon Squeezy check may crash.** The sample in their documentation throws an error when the signature is missing or short, so your server answers 500. Check the shape first:

```js
export function verifyLemonSqueezy(rawBody, header, secret) {
  if (!/^[0-9a-f]{64}$/i.test(header ?? "")) return false;
  const want = createHmac("sha256", secret).update(rawBody).digest();
  return timingSafeEqual(want, Buffer.from(header, "hex"));
}
```

## Step 4: swap the events

| When this happens | Lemon Squeezy | Stripe | Paddle | Polar |
|---|---|---|---|---|
| Someone buys | `order_created` | `checkout.session.completed`, and check `payment_status` | `transaction.completed` | `order.paid`, **not** `order.created` |
| Subscription starts | `subscription_created` | `customer.subscription.created` | `subscription.created` | `subscription.active` |
| Payment works | `subscription_payment_success` | `invoice.paid` | `transaction.completed` | `order.paid` |
| Payment fails | `subscription_payment_failed` | `invoice.payment_failed` | `subscription.past_due` | `subscription.past_due` |
| Plan changes | `subscription_plan_changed` | `customer.subscription.updated` | `subscription.updated` | `subscription.updated` |
| **Cancels, still paid up** | `subscription_cancelled` | `customer.subscription.updated` with `cancel_at_period_end` | `subscription.updated` with `scheduled_change` | `subscription.canceled` |
| Changes their mind | `subscription_resumed` | `customer.subscription.updated` | `subscription.updated` | `subscription.uncanceled` |
| **Access really ends** | `subscription_expired` | `customer.subscription.deleted` | `subscription.canceled` | `subscription.revoked` |
| Refund | `order_refunded`, `subscription_payment_refunded` | `charge.refunded` | `adjustment.updated`, once approved | `order.refunded` |
| Dispute | `dispute_created` | `charge.dispute.created` | `adjustment.created` for a chargeback | `dispute.created` |
| License key made | `license_key_created` | none: make it yourself | none: make it yourself | `benefit_grant.created` |

> **Read the two bold rows twice.** Paddle's `subscription.canceled` means it is over. Polar's `subscription.canceled` means the customer still has time left.

Two more to handle: Stripe's `invoice.payment_action_required`, when the customer must confirm a payment, and Polar's `customer.state_changed`, one message with everything the customer may use.

This table joins [Lemon Squeezy's list](https://docs.lemonsqueezy.com/migration/guide/go-live), [Paddle's](https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/data-and-workflow-mapping.md) and [Polar's](https://polar.sh/docs/integrate/webhooks/events.md). The rows for refunds, disputes, plan changes and keys are our own match.

## Step 5: turn every provider into one shape

Do not spread four companies' status words through your app. Turn each subscription into the same small record, and decide access in one place:

```js
export function hasAccess(row, now = new Date()) {
  if (!row || !["trialing", "active", "past_due"].includes(row.state)) return false;
  return !row.endsAt || now < new Date(row.endsAt);
}
```

| Lemon Squeezy status | Access | Stripe | Paddle | Polar |
|---|---|---|---|---|
| `on_trial` | Yes | `trialing` | `trialing` | `trialing` |
| `active` | Yes | `active` | `active` | `active` |
| `past_due` | Yes, while the card is retried | `past_due` | `past_due` | `past_due` |
| `cancelled` | **Yes, until `ends_at`** | `active`, set to end | `active`, set to end | `active`, set to end |
| `paused` | Yes for `free`, no for `void` | `active` with `pause_collection`, or `paused` | `paused` | `paused` |
| `unpaid` | No | `unpaid` or `canceled` | `paused` or `canceled` | `canceled` |
| `expired` | No | `canceled` | `canceled` | `canceled` |

- **Look for checks that name the bad words.** `status !== "cancelled"` lets everyone else in, including Stripe's `canceled`, which has one l. Replace every such check with `hasAccess`. The search script lists them under "Status words".
- **Stripe's `incomplete`** is new to you. The first payment has not gone through, so give no access.
- **Polar takes benefits away at the first failed payment** unless you set a [grace period](https://polar.sh/docs/features/subscriptions/failed-payments.md). Lemon Squeezy retries for two weeks, so 14 days is the closest match.

The skill includes `templates/billing.mjs` with this record for all four companies, the signature check and the handlers for Lemon Squeezy and Stripe. It asks your database for one thing, `transaction`. If your driver has none, the notes at the top of the file say what to do.

**Where the values moved**

| Value | Lemon Squeezy | Stripe | Paddle | Polar |
|---|---|---|---|---|
| Your user ID | `meta.custom_data` | `metadata`, on renewals `parent.subscription_details.metadata` | `custom_data` | `metadata`, or `customer.external_id` |
| Plan | `variant_id` | `items.data[0].price.product` | `items[0].price.id` | `product_id` |
| Subscription, on a payment | `attributes.subscription_id` | `parent.subscription_details.subscription` | `subscription_id` | `subscription_id` |
| Period end | `renews_at` | `items.data[0].current_period_end` | `current_billing_period.ends_at` | `current_period_end` |

Older Stripe code reads `subscription.current_period_end` and `invoice.subscription`. Both [moved in March 2025](https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end.md), so AI tools and old posts get this wrong.

## Step 6: survive repeats and wrong order

No provider promises that messages arrive once or in order.

- **Repeats:** save the ID from the table in step 3, in the same database transaction as the change. If the change fails, the saved ID goes too, and the retry works. Lemon Squeezy documents no event ID, so use a SHA-256 of the raw body.
- **Order:** for Stripe, fetch the subscription and save what you get. For Paddle compare `occurred_at`. For Lemon Squeezy compare `updated_at`.
- **Update by subscription ID, not by user.** Otherwise an old cancelled subscription [overwrites a newer paid one](https://github.com/JohnDominicJasmin/liquidity-hq/issues/1429).

## Prove it works

Lemon Squeezy cannot rehearse a real move in test mode. The skill includes a script that sends your own test server a signed, made-up event:

```bash
node send-test-event.mjs http://localhost:3000/api/webhooks/lemonsqueezy subscription_migrated 1234 --user=42
```

`--user` sends your own user ID as custom data. Many handlers refuse an event without it.

Test tools for the new side: `stripe listen --all-snapshot --forward-to localhost:3000/...` with `stripe trigger`, Paddle's [webhook simulator](https://developer.paddle.com/webhooks/simulator/test-webhooks.md), and `polar webhook listen` with `polar webhook trigger`.

- [ ] A wrong signature, a missing one and a changed body are all refused, and none gives a 500.
- [ ] The same message twice changes the database once and sends one email.
- [ ] `subscription_migrated` saves the new IDs, and the customer keeps access.
- [ ] The same message with empty IDs changes nothing.
- [ ] After a move, late `cancelled` and `expired` messages from Lemon Squeezy change nothing.
- [ ] A customer who cancels keeps access until the end date and loses it after.
- [ ] A customer whose card failed keeps access while it is retried.
- [ ] A renewal in the test account still finds your user.

- [ ] `subscription_migrated` is ticked on the live Lemon Squeezy webhook. A person checks this in the dashboard.

## Not certain

- Whether Lemon Squeezy also sends `subscription_updated` or `subscription_expired` with a move to Stripe. It says it does not. Step 2 makes the answer unimportant.
- Whether your custom data is copied to the moved Stripe subscription. Match on the subscription ID instead.

We tested the template with made-up messages, not with a live account: 7 tests, covering all four companies' statuses, repeats, late messages and a failed database.
