# Moving webhooks and subscriptions off Lemon Squeezy

Researched 27 December 2026. Lemon Squeezy (LS) stops processing transactions on 31 March 2027.

How to read this file:

- Every section gives the page the facts came from. Official docs come first; GitHub issues are marked as community evidence.
- "Our mapping" means the vendor does not publish that row. We built it from the two vendors' own field and event definitions.
- "Not confirmed" means no source settled it. Do not write code that depends on it.
- The code in section 9 and the verify calls in section 3 were run locally with `stripe` 23.4.0, `@paddle/paddle-node-sdk` 3.13.0 and `@polar-sh/sdk` 1.9.0, using hand-made payloads. No live account was used and no real migration was run.

## 1. What matters most

1. **`cancelled` in LS still means paid access until `ends_at`.** So does Polar's `subscription.canceled`. Stripe's `customer.subscription.deleted` and Paddle's `subscription.canceled` mean the subscription has ended.
2. **The three routes announce a moved subscriber in three different ways.** Moving to Stripe Managed Payments sends one LS event, `subscription_migrated`, with status `expired`. Moving to Polar sends Polar's `subscription.migrated` plus LS `subscription_cancelled`, then `subscription_expired`. Moving to Paddle sends Paddle's `subscription.imported`, and you cancel on LS yourself.
3. **LS tries a webhook three times in about 30 seconds, then stops.** If your server is down when `subscription_migrated` arrives, the link between the old and new subscription is lost until you repair it from the mapping report.
4. **`DELETE` does not mean the same thing.** LS `DELETE /v1/subscriptions/:id` cancels at period end. Stripe and Polar `DELETE` end the subscription now.
5. **Old Stripe code breaks.** Managed Payments needs API version `2025-03-31.basil` or later, where `subscription.current_period_end` and `invoice.subscription` no longer exist.
6. **`subscription_payment_*` events carry an invoice, not a subscription.** Their `status` is `paid`, not `active`.

## 2. Lemon Squeezy webhooks as they are now

### 2.1 All 21 events

Source: https://docs.lemonsqueezy.com/help/webhooks/event-types and, for `subscription_migrated`, https://docs.lemonsqueezy.com/api/getting-started/changelog (added 2 December 2026).

| Event | `data` object | Meaning |
|---|---|---|
| `order_created` | Order | New order placed |
| `order_refunded` | Order | Full or partial refund on an order |
| `dispute_created` | Order or Subscription invoice | Dispute opened |
| `dispute_resolved` | Order or Subscription invoice | Dispute closed |
| `customer_updated` | Customer | Customer record changed |
| `subscription_created` | Subscription | New subscription |
| `subscription_updated` | Subscription | Catch-all, sent with most other changes |
| `subscription_cancelled` | Subscription | Cancelled, still paid until `ends_at` |
| `subscription_resumed` | Subscription | Cancellation undone |
| `subscription_expired` | Subscription | Ended |
| `subscription_paused` | Subscription | Payment collection paused |
| `subscription_unpaused` | Subscription | Collection resumed |
| `subscription_plan_changed` | Subscription | Product or variant changed. Not sent for a quantity change made through a subscription item |
| `subscription_payment_success` | **Subscription invoice** | Payment succeeded |
| `subscription_payment_failed` | **Subscription invoice** | Renewal payment failed |
| `subscription_payment_recovered` | **Subscription invoice** | Paid after an earlier failure. Always comes with `subscription_payment_success` |
| `subscription_payment_refunded` | **Subscription invoice** | Subscription payment refunded |
| `subscription_migrated` | Subscription | Moved to Stripe |
| `license_key_created` | License key | Key made |
| `license_key_updated` | License key | Key changed |
| `affiliate_activated` | Affiliate | Affiliate turned on |

For the four `subscription_payment_*` events, `data.id` is the invoice ID. The subscription ID is `data.attributes.subscription_id`.

### 2.2 Which events arrive together

Source: https://docs.lemonsqueezy.com/help/webhooks/event-types

- New subscription: `order_created`, `subscription_created`, `subscription_payment_success`, and `license_key_created` if the product has keys.
- Renewal: `subscription_payment_success` and `subscription_updated`.
- Cancellation: `subscription_cancelled` and `subscription_updated`. At `ends_at`: `subscription_expired` and `subscription_updated`.
- Failed renewal: `subscription_payment_failed` and `subscription_updated`, up to four times, then `subscription_expired` if dunning is set to expire.

LS does not document an order guarantee. Not confirmed either way. Do not depend on order.

### 2.3 Delivery

Sources: https://docs.lemonsqueezy.com/help/webhooks/webhook-requests and https://docs.lemonsqueezy.com/help/webhooks

- Headers: `Content-Type: application/json`, `X-Event-Name`, `X-Signature`.
- Your server must return HTTP 200.
- After a failure LS tries again up to two more times, at 5 and 25 seconds. It then stops. You can resend a recent event by hand from Settings, Webhooks in the dashboard.
- The request timeout is not documented. Not confirmed.
- `meta.event_name` repeats the event name. `meta.custom_data` holds the checkout custom data, and is sent for Order, Subscription and License key events.
- **No event ID is documented.** You have to make your own key. Our proposal: SHA-256 of the raw body.

### 2.4 Signature

Source: https://docs.lemonsqueezy.com/help/webhooks/signing-requests

`X-Signature` is the hex HMAC SHA-256 of the raw request body, using the signing secret you typed in when you made the webhook (6 to 40 characters).

The sample in the docs calls `crypto.timingSafeEqual` directly. When the header is missing or has the wrong length, Node throws `RangeError ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH`, so the route answers 500 instead of rejecting the request (we ran this). Check the format first:

```js
import crypto from 'node:crypto';

export function verifyLemonSqueezy(rawBody, header, secret) {
  if (!/^[0-9a-f]{64}$/i.test(header || '')) return false;
  const want = crypto.createHmac('sha256', secret).update(rawBody).digest();
  return crypto.timingSafeEqual(want, Buffer.from(header, 'hex'));
}
```

### 2.5 Subscription fields apps use

Source: https://docs.lemonsqueezy.com/api/subscriptions/the-subscription-object

| Field under `data.attributes` | Notes |
|---|---|
| `status` | `on_trial`, `active`, `paused`, `past_due`, `unpaid`, `cancelled`, `expired` |
| `customer_id`, `order_id`, `order_item_id`, `product_id`, `variant_id` | LS IDs. Keep them all |
| `user_email`, `user_name` | |
| `renews_at` | Next renewal. While `past_due`, the next retry |
| `ends_at` | Only set when cancelled or expired |
| `trial_ends_at`, `billing_anchor` | |
| `cancelled` | Boolean |
| `pause` | `null`, or `{ mode: "void" or "free", resumes_at }` |
| `payment_processor` | `stripe` or `paypal`. Tells you who cannot be moved with a saved payment method |
| `card_brand`, `card_last_four` | |
| `first_subscription_item` | `{ id, price_id, quantity }`. `null` during a free trial |
| `urls.customer_portal`, `urls.update_payment_method`, `urls.customer_portal_update_subscription` | Signed. Valid for 6 hours |
| `test_mode` | |

What each status means for access:

- `past_due`: up to four retries over two weeks. The customer keeps access. (https://docs.lemonsqueezy.com/help/online-store/recovery-dunning)
- `unpaid`: all retries failed. The customer loses access. If dunning is off it stays `unpaid`.
- `cancelled`: valid until `ends_at`.
- `expired`: no access.
- `paused` with mode `free`: you offer the service free. With mode `void`: you cannot offer the service.

### 2.6 `subscription_migrated`

Sources: https://docs.lemonsqueezy.com/help/webhooks/example-payloads and https://docs.lemonsqueezy.com/migration/digital-fulfillment

- `meta.migration` holds `stripe_subscription_id`, `stripe_customer_id`, `stripe_account_id`, `migrated_at`.
- `data.attributes.status` is `expired` and `cancelled` is `true`, although the customer is still paying. **Ignore the status in this event.**
- Simulated events send `null` for the IDs. Skip those.
- Compare `stripe_account_id` with your own account before you save anything.
- LS says this event is the cutover and that it sends no other webhooks for the move.
- LS also says not to expect a Stripe webhook at the moment of migration. The first Stripe event usually comes at the next renewal. Your code has to fetch the Stripe subscription itself when `subscription_migrated` arrives.
- If you missed the event, use the subscription mapping report in the Migration Hub. Its columns include `ls_subscription_id`, `stripe_subscription_id`, `stripe_customer_id` and `migration_status`.

Community evidence, both found by reading code rather than from a live migration:

- LS's own Next.js billing template writes `expired` to the subscription and drops the Stripe IDs: https://github.com/lmsqueezy/nextjs-billing/issues/25
- Open SaaS has the same gap: https://github.com/wasp-lang/open-saas/issues/810

A team that did prepare for it has a useful public write-up: https://github.com/NdoleStudio/httpsms/pull/1142. They link by LS subscription ID and never by email, keep the current plan until the first Stripe invoice is paid, and accept the new price ID that LS creates for each subscription.

## 3. Verifying webhooks at each new provider

| | Stripe | Paddle Billing | Polar |
|---|---|---|---|
| Header | `Stripe-Signature` | `Paddle-Signature` | `webhook-id`, `webhook-timestamp`, `webhook-signature` |
| Format | `t=...,v1=...` | `ts=...;h1=...` | `v1,<base64>` |
| Signed text | `t.rawBody` | `ts:rawBody` | `id.timestamp.rawBody` |
| Algorithm | HMAC SHA-256, hex | HMAC SHA-256, hex | HMAC SHA-256, base64 (Standard Webhooks) |
| Default time window | 5 minutes | **5 seconds** | Set by the SDK |
| Node call | `stripe.webhooks.constructEvent(raw, header, secret)` | `await paddle.webhooks.unmarshal(raw, secret, header)` | `await webhooks.validateEvent(raw, headers, secret)` |
| Reply | 2xx, quickly | 200 within 5 seconds | 2xx within 10 seconds |
| Retries, live | Up to 3 days | Up to 60 over about 2 days | 10, up to 20 minutes apart |
| Retries, sandbox | 3 over a few hours | 3 in about 2 minutes | Not confirmed |
| Order guaranteed | No | No | No |
| ID to store so you act once | `event.id` | `event_id`, not `notification_id` | `webhook-id` header, not `data.id` |
| Resend | `stripe events resend <id> --webhook-endpoint=<id>`, up to 30 days | Replay through the API | `polar webhooks redeliver_webhook_event <event_id>` |

Note the argument order: Stripe takes the header second and the secret third. Paddle takes the secret second and the header third.

Sources:

- Stripe: https://docs.stripe.com/webhooks.md and https://docs.stripe.com/events/manage-webhook-endpoints.md
- Paddle: https://developer.paddle.com/webhooks/about/signature-verification.md, https://developer.paddle.com/webhooks/about/respond-to-webhooks.md, https://developer.paddle.com/webhooks/about/how-webhooks-work.md
- Polar: https://polar.sh/docs/integrate/webhooks/delivery.md, https://polar.sh/docs/integrate/webhooks/endpoints.md

### Stripe

```js
const event = stripe.webhooks.constructEvent(rawBody, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
```

- Use the raw body. In Express, register the webhook route before `express.json()`.
- On edge runtimes use `constructEventAsync` with `Stripe.createSubtleCryptoProvider()`.
- The header can contain extra entries. Do not write a parser that rejects unknown ones.
- Stripe now recommends thin events for new integrations. They carry an ID and you fetch the object. The LS guides and the map below use the older snapshot events, which still work. (https://docs.stripe.com/events/how-events-work.md)
- Stripe can send two different Event objects for one change. For those, also compare `event.data.object.id` with `event.type`.
- Do not sort by the event's `created` time. Fetch the subscription and store what you get back.

### Paddle

```js
const event = await paddle.webhooks.unmarshal(rawBody, process.env.PADDLE_WEBHOOK_SECRET, req.headers['paddle-signature']);
// event.eventId, event.eventType, event.occurredAt, event.data
```

- The SDK rejects a signature older than 5 seconds. We confirmed that a 10-second-old one fails. Verify when the request arrives, before you put it on a queue, and keep the server clock in sync.
- The SDK returns camelCase (`currentBillingPeriod.endsAt`). The raw JSON is snake_case (`current_billing_period.ends_at`).
- To decide which of two events is newer, compare `occurred_at`.

### Polar

```js
import { webhooks } from '@polar-sh/sdk/2026-10';

const event = await webhooks.validateEvent(rawBody, {
  'webhook-id': req.headers['webhook-id'],
  'webhook-timestamp': req.headers['webhook-timestamp'],
  'webhook-signature': req.headers['webhook-signature'],
}, process.env.POLAR_WEBHOOK_SECRET);
```

- Reply 403 on `webhooks.PolarWebhookVerificationError` and 202 on `webhooks.PolarWebhookUnknownTypeError`.
- Secrets made by Polar on or after 8 September 2026 follow Standard Webhooks. Older secrets use the whole `whsec_` string as the key. SDK 1.9.0 accepted both in our test, so use the SDK rather than your own HMAC code.
- Polar counts a redirect as a failure and turns the endpoint off after 10 failed events in a row. Give it the final URL.
- **Version trap.** Polar versions its API by quarter. `2026-10` is Current today, and `2027-01` becomes Current in early January 2027. By Polar's published schedule `2026-10` is then removed in the first week of April 2027, days after LS closes. Pin the API version, the endpoint version and the SDK import to the same version, and plan the move to `2027-01`. (https://polar.sh/docs/api-reference/versioning.md)
- `2027-01` changes that touch this work: payloads gain an `event_id`; the signing secret can no longer be read back after you create the endpoint; checkouts take a `products` array; the old `price`, `price_id` and `user_id` fields are gone from subscriptions. (https://polar.sh/docs/changelog/api.md)

## 4. Event map

Sources: LS to Stripe, https://docs.lemonsqueezy.com/migration/guide/go-live (LS calls its list "starting points", not one-to-one) and https://docs.stripe.com/billing/subscriptions/webhooks.md. LS to Paddle, https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/data-and-workflow-mapping.md. LS to Polar, https://polar.sh/docs/integrate/webhooks/events.md. Rows marked * are our mapping for at least one column.

| Lemon Squeezy | Stripe | Paddle Billing | Polar |
|---|---|---|---|
| `order_created` | `checkout.session.completed`. Check `payment_status`. For slow payment methods wait for `checkout.session.async_payment_succeeded` | `transaction.completed` | `order.paid`. Not `order.created`, which can still be unpaid |
| `order_refunded` * | `charge.refunded` | `adjustment.created` with action `refund`, then `adjustment.updated`. Act when status is `approved` | `order.refunded` |
| `dispute_created` * | `charge.dispute.created` | An adjustment with action `chargeback`. Paddle's map does not list disputes | `dispute.created` |
| `dispute_resolved` * | `charge.dispute.closed` | An adjustment with action `chargeback_reverse` when you win. Not in Paddle's map | `dispute.updated` |
| `customer_updated` * | `customer.updated` | `customer.updated` | `customer.updated` |
| `subscription_created` | `customer.subscription.created`, can be `incomplete` | `subscription.created`, then `subscription.trialing` or `subscription.activated` | `subscription.created`, then `subscription.active` |
| `subscription_updated` | `customer.subscription.updated` | `subscription.updated` | `subscription.updated` |
| `subscription_cancelled` | `customer.subscription.updated` with `cancel_at_period_end: true` | `subscription.updated` with `scheduled_change.action: "cancel"` | `subscription.canceled` |
| `subscription_resumed` | `customer.subscription.updated` with `cancel_at_period_end: false` | `subscription.updated` with `scheduled_change: null` | `subscription.uncanceled` |
| `subscription_expired` | `customer.subscription.deleted` | `subscription.canceled`, or `subscription.paused` if recovery is set to pause | `subscription.revoked` |
| `subscription_paused` * | `customer.subscription.updated` with `pause_collection` set, or `customer.subscription.paused`. See section 6 | `subscription.paused` | `subscription.paused` |
| `subscription_unpaused` * | `customer.subscription.updated`, or `customer.subscription.resumed` | `subscription.resumed` | `subscription.resumed` |
| `subscription_plan_changed` * | `customer.subscription.updated`. Compare `previous_attributes.items` | `subscription.updated`. Compare `items` with your stored plan | `subscription.updated`. Compare `product_id` |
| `subscription_payment_success` | `invoice.paid` | `transaction.completed`. Renewals have `origin: "subscription_recurring"` | `order.paid`. Renewals have `billing_reason: "subscription_cycle"` |
| `subscription_payment_failed` | `invoice.payment_failed`. One failure does not end the subscription | `transaction.payment_failed`, then `subscription.past_due` | `subscription.past_due` |
| `subscription_payment_recovered` | `invoice.paid` on an invoice that failed before | `transaction.completed`, then `subscription.updated` with status `active` | `order.paid`, then `subscription.active` |
| `subscription_payment_refunded` * | `charge.refunded` | `adjustment.created` with action `refund` | `order.refunded` |
| `subscription_migrated` | None expected at the time of the move | `subscription.imported` (Paddle-assisted import) | `subscription.migrated` |
| `license_key_created`, `license_key_updated` * | None. Make keys in your own code | None. Make the key on `transaction.completed` | `benefit_grant.created`, `benefit_grant.updated`, `benefit_grant.revoked` |
| `affiliate_activated` | None | None | None |

Extra events worth handling:

- Stripe `invoice.payment_action_required`: the customer has to confirm the payment (3D Secure). There is no LS equivalent.
- Polar `customer.state_changed`: one event with everything the customer can use. It is the simplest base for access checks.
- In current Stripe API versions a charge does not point to its invoice. To connect a refund to a subscription, go from `charge.payment_intent` through the Invoice Payments API. (https://docs.lemonsqueezy.com/migration/digital-fulfillment)

### Where to find each value

| Value | Lemon Squeezy | Stripe | Paddle (raw JSON) | Polar |
|---|---|---|---|---|
| Customer | `data.attributes.customer_id` | `data.object.customer` | `data.customer_id` | `data.customer_id`. Your own ID is `data.customer.external_id` |
| Subscription, on subscription events | `data.id` | `data.object.id` | `data.id` | `data.id` |
| Subscription, on payment events | `data.attributes.subscription_id` | `data.object.parent.subscription_details.subscription` | `data.subscription_id` | `data.subscription_id` |
| Plan | `data.attributes.variant_id` | `data.object.items.data[0].price.id` and `.price.product` | `data.items[].price.id` and `.price.product_id` | `data.product_id` |
| Status | `data.attributes.status` | `data.object.status` | `data.status` | `data.status` |
| Period end | `data.attributes.renews_at` | `data.object.items.data[0].current_period_end` (Unix seconds) | `data.current_billing_period.ends_at`; next charge is `data.next_billed_at` | `data.current_period_end` |
| Set to end | `status: "cancelled"` and `ends_at` | `cancel_at_period_end`, `cancel_at` | `data.scheduled_change.action` and `.effective_at` | `data.cancel_at_period_end`, `data.ends_at` |
| Your own data | `meta.custom_data` | `data.object.metadata` | `data.custom_data` | `data.metadata` |

Stripe version facts:

- `current_period_end` moved from the subscription to its items in `2025-03-31.basil`. (https://docs.stripe.com/changelog/basil/2025-03-31/deprecate-subscription-current-period-start-and-end.md)
- `invoice.subscription` moved to `invoice.parent.subscription_details.subscription` in the same version. Check `invoice.parent.type === "subscription_details"` first. (https://docs.stripe.com/changelog/basil/2025-03-31/adds-new-parent-field-to-invoicing-objects.md)
- The newest stable version we saw is `2026-12-16.endive`. (https://docs.stripe.com/changelog.md)

Passing your own user ID, the replacement for `checkout[custom][user_id]`:

- Stripe: set `subscription_data.metadata` on the Checkout Session. It is saved on the subscription and copied to each invoice at `parent.subscription_details.metadata`. Metadata set only on the session does not reach the subscription. (https://docs.stripe.com/metadata.md)
- Paddle: pass `customData` to `Paddle.Checkout.open()`. It is copied from the transaction to the subscription and on to renewal transactions. (https://developer.paddle.com/build/transactions/custom-data.md)
- Polar: set `external_customer_id` on the checkout. It cannot be changed later, so use a stable ID and not an email. (https://polar.sh/docs/migrate-lemon-squeezy.md)

## 5. Status map

| Lemon Squeezy | Access | Stripe | Paddle | Polar |
|---|---|---|---|---|
| `on_trial` | Yes | `trialing` | `trialing` | `trialing` |
| `active` | Yes | `active` | `active` | `active` |
| `paused`, mode `free` | Yes | `active` with `pause_collection` set | No direct match | No direct match |
| `paused`, mode `void` | No | `paused`, or `active` with `pause_collection.behavior: "void"` | `paused` | `paused` |
| `past_due` | Yes, while retrying | `past_due` | `past_due` | `past_due`. **Polar removes benefits at once by default** |
| `unpaid` | No | `unpaid`, `canceled` or `past_due`, by your dashboard setting | `paused` or `canceled`, by your recovery setting | `canceled` |
| `cancelled` | **Yes, until `ends_at`** | `active` with `cancel_at_period_end: true` | `active` with `scheduled_change.action: "cancel"` | `active` with `cancel_at_period_end: true` |
| `expired` | No | `canceled` | `canceled` | `canceled` |

New statuses with no LS equivalent:

- Stripe `incomplete`: the first payment has not gone through. It becomes `incomplete_expired` after 23 hours. Do not give access.
- Polar `incomplete` and `trial_ended`. Do not give access.

Sources: https://docs.stripe.com/billing/subscriptions/overview.md, https://developer.paddle.com/build/subscriptions/provision-access-webhooks.md, https://polar.sh/docs/concepts/orders-and-subscriptions.md

To match LS behaviour on Polar, set `subscription_settings.benefit_revocation_grace_period` to 14 days. The choices are 0, 2, 7, 14 and 21. Polar retries on days 2, 7, 14 and 21. (https://polar.sh/docs/features/subscriptions/failed-payments.md)

**The `cancelled` trap, both ways.** Treat `cancelled` as ended and you cut off someone who has paid. Look only at `status === "active"` on the new provider and you miss that the customer is leaving. Store the end date in its own column. Community evidence: https://github.com/JohnDominicJasmin/liquidity-hq/issues/1429, where a cancellation removed paid access at once and also overwrote a newer subscription belonging to the same user.

## 6. API call map

LS base URL is `https://api.lemonsqueezy.com`, with `Accept` and `Content-Type` set to `application/vnd.api+json`.

| Job | Lemon Squeezy | Stripe | Paddle | Polar |
|---|---|---|---|---|
| Cancel at period end | `DELETE /v1/subscriptions/:id`, or `PATCH` with `cancelled: true` | `POST /v1/subscriptions/:id` with `cancel_at_period_end=true` | `POST /subscriptions/{id}/cancel` with `effective_from: "next_billing_period"` | `PATCH /v1/subscriptions/{id}` with `cancel_at_period_end: true` |
| Cancel now | Not offered | `DELETE /v1/subscriptions/:id` | Same call with `effective_from: "immediately"` | `DELETE /v1/subscriptions/{id}` |
| Undo a cancellation | `PATCH` with `cancelled: false`, before `ends_at` | `cancel_at_period_end=false` | `PATCH /subscriptions/{id}` with `scheduled_change: null` | `PATCH` with `cancel_at_period_end: false` |
| Pause | `PATCH` with `pause: { mode, resumes_at }` | `pause_collection[behavior]`, or `POST /v1/subscriptions/:id/pause` | `POST /subscriptions/{id}/pause` | `PATCH` with `pause_at_period_end: true` |
| End a pause | `PATCH` with `pause: null` | Clear `pause_collection`, or `POST /v1/subscriptions/:id/resume` | `POST /subscriptions/{id}/resume` | `PATCH` with `resume: true`. Charges now |
| Change plan | `PATCH` with `variant_id` | `POST` with `items[0][id]` and `items[0][price]` | `PATCH` with the full `items` list and `proration_billing_mode` | `PATCH` with `product_id` and `proration_behavior` |
| Change quantity | `PATCH /v1/subscription-items/:id` | `items[0][id]` and `items[0][quantity]` | Same `PATCH`, full `items` list | `PATCH` the seats on a seat-based subscription. CLI: `polar subscriptions update <id> --seats 25` |
| Update card | `urls.update_payment_method` | `POST /v1/billing_portal/sessions` with `flow_data[type]=payment_method_update` | `GET /subscriptions/{id}/update-payment-method-transaction`, then open it in Paddle.js | Customer portal |
| Portal link | `urls.customer_portal` | `POST /v1/billing_portal/sessions` | `POST /customers/{id}/portal-sessions`, use `urls.general.overview` | `POST /v1/customer-sessions/`, use `customer_portal_url` |
| Invoices | `GET /v1/subscription-invoices?filter[subscription_id]=` | `GET /v1/invoices?subscription=` | `GET /transactions?subscription_id=`; PDF at `GET /transactions/{id}/invoice`, link lasts 1 hour | Orders. `polar.orders.generateInvoice(id)`, then `polar.orders.invoice(id)` |
| Usage | `POST /v1/usage-records` | `POST /v1/billing/meter_events` | Prepaid balances only, early access | `POST /v1/events/ingest` |

Sources: https://docs.lemonsqueezy.com/api/subscriptions/update-subscription, https://docs.stripe.com/billing/subscriptions/cancel.md, https://docs.stripe.com/billing/subscriptions/change-price.md, https://docs.stripe.com/customer-management/portal-deep-links.md, https://developer.paddle.com/build/subscriptions/replace-products-prices-upgrade-downgrade.md, https://developer.paddle.com/build/subscriptions/update-payment-details.md, https://developer.paddle.com/build/customers/integrate-customer-portal.md, https://developer.paddle.com/api-reference/transactions/get-transaction-invoice.md, https://polar.sh/docs/features/subscriptions/manage.md, https://polar.sh/docs/features/customer-portal/navigate-customers.md

### Traps by call

**Cancel.** Copying `DELETE` from LS code to Stripe or Polar ends paid access on the spot. On Polar it cannot be undone. On Paddle, you cannot cancel or pause within 30 minutes of the next billing time, and a cancelled subscription cannot be brought back.

**Pause on Stripe.** There are two different features.

- `pause_collection` stops charging but the status stays `active`, and `customer.subscription.paused` is **not** sent. Behaviours are `keep_as_draft`, `mark_uncollectible` and `void`. Use this for LS mode `free`. (https://docs.stripe.com/billing/subscriptions/pause-payment.md)
- `POST /v1/subscriptions/:id/pause` sets the status to `paused` and sends the event. It needs flexible billing mode. (https://docs.stripe.com/billing/subscriptions/pause.md) Which billing mode migrated subscriptions get is not confirmed, so check `billing_mode` on a real one first.

**Change plan.** If you leave out the item ID on Stripe, the new price is added next to the old one and the customer pays for both.

Proration, closest match to each LS option:

| Lemon Squeezy | Stripe `proration_behavior` | Paddle `proration_billing_mode` | Polar `proration_behavior` |
|---|---|---|---|
| Default: prorate on the next renewal | `create_prorations` | `prorated_next_billing_period` | `prorate` |
| `invoice_immediately: true` | `always_invoice` | `prorated_immediately` | `invoice` |
| `disable_prorations: true` | `none` | `do_not_bill`, or `full_next_billing_period` | `next_period`. Not the same: the plan changes at the next renewal, not now |

- Paddle: cannot change items while a change is scheduled. A change between monthly and yearly only allows `prorated_immediately`, `full_immediately` or `do_not_bill`. Preview with `PATCH /subscriptions/{id}/preview`. (https://developer.paddle.com/concepts/subscriptions/proration.md)
- Polar: when the interval changes, `prorate` behaves like `invoice`. (https://polar.sh/docs/features/subscriptions/proration.md)
- LS: PayPal subscriptions cannot change plan through the API at all.

**Portal links.** All of them expire: LS after 6 hours, Polar after 1 hour, and Stripe and Paddle after a short time. Create one when the customer clicks. Search the code and the emails for stored `lemonsqueezy.com` links.

**Update card on Managed Payments.** You cannot set `default_payment_method` through the API. The customer does it in the portal. (https://docs.stripe.com/payments/managed-payments/how-it-works.md)

**Usage billing.** Usage-based LS subscriptions cannot migrate to Managed Payments. Whether new metered prices work with Managed Payments is not confirmed. Paddle's usage billing is prepaid and in early access. To bill for use after it happens, Paddle says to meter it yourself and add a one-time charge each period to a zero-priced subscription. (https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/data-and-workflow-mapping.md)

## 7. Moving people who already pay

### 7.1 The three routes side by side

| | Stripe Managed Payments | Paddle | Polar |
|---|---|---|---|
| Who runs it | You, in the LS Migration Hub | A Paddle specialist, or your customers re-subscribe | You, in Polar under Settings, Migrations |
| Saved cards | Carried over | Copied from LS to Paddle on the assisted route | Copied from LS to Polar, usually starting within a week |
| Customer has to act | No. They get 14 days' notice and can opt out | No on the assisted route | No for cards |
| Who cancels on LS | LS | **You** | Polar |
| Signal to your app | LS `subscription_migrated` | Paddle `subscription.imported` | Polar `subscription.migrated`, plus LS `subscription_cancelled`, then `subscription_expired` |
| PayPal | Cannot migrate | Customer re-subscribes | Subscription switches, the first renewal fails, and Polar asks for a new payment method |
| Usage-based | Cannot migrate | No direct match. Meter it yourself, see section 6 | Not confirmed |
| India-issued cards | May need the customer to approve the first renewal | Import works, renewals are declined. Use the customer route | Move without their mandate |
| Can you undo it | Not documented. Closing LS to new orders cannot be undone | Not documented | No |

Sources: https://docs.lemonsqueezy.com/migration, https://docs.lemonsqueezy.com/migration/guide/subscriptions, https://docs.lemonsqueezy.com/migration/guide/eligibility, https://docs.lemonsqueezy.com/migration/guide/faqs, https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/migration-checklist.md, https://polar.sh/docs/migrate-lemon-squeezy.md

### 7.2 Lemon Squeezy to Stripe Managed Payments

**Dates**

- LS says to allow four to eight weeks from start to finish.
- Each batch has its own 14-day notice. By arithmetic the last batch must start by 17 March 2027. That leaves no room for a failed batch, so aim to start in mid-January.

**What moves and what does not**

- Kept: amount, billing interval, discounts, trial, renewal date and payment method. The migration itself charges nobody.
- Every migrated subscription gets a **new Stripe price ID**. Map plans by product ID, not price ID, or your webhook will reject unknown prices.
- Not eligible: PayPal, usage-based, cancelled subscriptions without a payment method, and `unpaid` or `past_due` until they are fixed. Customers with no name, email or address must fill those in on LS first.
- Trials and 100%-off-forever subscriptions can move without a payment method.
- Some subscriptions are "Eligible but not for Managed Payments", for example buyers in China or Kosovo. Those go to normal Stripe Billing and **you become responsible for the tax**.
- Business countries: https://docs.stripe.com/payments/managed-payments/eligibility.md

**What the customer sees**

- An email from the LS domain about the move to Sold Through Link.
- A customer who opts out is cancelled on LS straight away and keeps access until the period ends. They can opt back in until the notice ends.
- Statements then show `LINK.COM*`. Link sends the receipts, and customers can cancel through Link, so handle cancellations your app did not start.

**Limits that affect code** (https://docs.stripe.com/payments/managed-payments.md, https://docs.stripe.com/payments/managed-payments/update-checkout.md)

- New subscriptions must come from a Checkout Session with `managed_payments[enabled]=true`. You cannot create one directly or switch it on later.
- No one-off invoice items on a Managed Payments subscription.
- Remove parameters it does not accept, including `automatic_tax`, `tax_id_collection`, `payment_method_types`, `adaptive_pricing`, `invoice_creation` and the shipping options.

**Do this first.** Starting the subscription migration permanently blocks API requests that create new LS orders. New sales must already be on Stripe.

**Avoiding double billing.** LS stops billing after a successful move. The risk is in your own process: a customer who buys again on the new checkout while the old subscription is still waiting to migrate. Block a second checkout for anyone with a live LS subscription.

### 7.3 Lemon Squeezy to Paddle

- Two routes. **Assisted:** ask at https://www.paddle.com/compare/lemon-squeezy, a specialist confirms you qualify, you fill in the LS form with Paddle as the new provider, and card details go straight from LS to Paddle. **Customer-led:** each customer checks out again.
- LS only sends **card** subscriptions to another provider. (https://docs.lemonsqueezy.com/migration)
- The import takes `active`, `trialing` and `paused` only, and the next billing date must be in the future.
- Paddle does not email customers when it imports them. You have to.
- **You cancel on LS yourself, after the Paddle subscription is active.** Paddle warns that subscriptions renewing close to the import date could be billed by both. Agree a cut-off with the specialist and leave those for a later batch.
- For customer-led moves, Paddle's guide avoids an early charge by starting on a zero-price item, swapping to the real price with `do_not_bill`, and setting `next_billed_at` to the LS `renews_at`.
- `subscription.imported` carries `import_meta.external_id`. Use it to match your LS ID. It does not carry `management_urls`.
- Paddle publishes an agent skill for this, `paddle-migrate-lemon-squeezy`.

### 7.4 Lemon Squeezy to Polar

- Steps: connect the LS API key, import the catalog, update your app, move new sales, ask LS for the card copy, then switch.
- When you switch, Polar cancels on LS and bills the next renewal. This cannot be undone.
- Subscriptions renewing within 24 hours are skipped. Switch them again after they renew.
- Subscriptions already cancelled move too, and still end on the same date.
- **LS sends `subscription_cancelled` for every customer you move, and later `subscription_expired`.** If your code emails people or removes access on those events, it will do so to everyone. Turn off the LS cancellation emails as well.
- Do not write your own cutover script. Polar warns it can bill people twice.
- Polar publishes an agent skill: https://raw.githubusercontent.com/polarsource/agent-toolkit/main/skills/polar-migration/SKILL.md

### 7.5 A safe order for any route

1. **Count.** List live subscriptions by status, `payment_processor`, country, usage-based or not, and `renews_at`.
2. **Export everything.** See section 8.
3. **Add columns, do not replace any.** `billing_provider`, `ls_subscription_id`, `ls_customer_id`, `new_subscription_id`, `new_customer_id`, `ends_at`, `migrated_at`.
4. **Add a table of handled events** with a unique key on `(provider, event_id)`.
5. **Deploy the new webhook route next to the old one.** Keep both on until the last LS subscription is gone.
6. **Deploy the moved-subscriber handler** for your route, and test it with a signed sample event.
7. **Add the owner rule:** once a row says another provider bills this customer, LS events may no longer change its access.
8. **Move new sales** to the new checkout. Block a second purchase by existing subscribers.
9. **Move a small batch.** Choose renewals that are not in the next few days.
10. **Check the batch** against the provider's report: count, amount, renewal date, one biller for each customer.
11. **Wait for one real renewal** on the new provider before the large batch.
12. **Move the rest.** Handle PayPal, usage-based, `past_due` and India-issued cards as their own list.
13. **Final export, final check, then remove LS code** after 31 March 2027.

## 8. Exporting from Lemon Squeezy

Sources: https://docs.lemonsqueezy.com/api and https://docs.lemonsqueezy.com/api/getting-started/requests

- Limit: 300 calls a minute. Read `X-Ratelimit-Remaining`, and wait on a 429.
- Pages: `page[number]` and `page[size]`. The default is 10 and the maximum is 100. Follow `links.next`, and compare your total with `meta.page.total`.
- Keys last one year. Check that yours does not run out before you finish. A test key only returns test data.

Export in this order, so the links between records can be checked: `/v1/stores`, `/v1/products`, `/v1/variants`, `/v1/prices`, `/v1/files`, `/v1/discounts`, `/v1/customers`, `/v1/orders`, `/v1/order-items`, `/v1/subscriptions`, `/v1/subscription-items`, `/v1/subscription-invoices`, `/v1/usage-records`, `/v1/discount-redemptions`, `/v1/license-keys`, `/v1/license-key-instances`, `/v1/affiliates`, `/v1/webhooks`.

```js
export async function* listAll(path, key) {
  let url = `https://api.lemonsqueezy.com/v1/${path}?page[size]=100`;
  while (url) {
    const res = await fetch(url, { headers: { Accept: 'application/vnd.api+json', Authorization: `Bearer ${key}` } });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 60_000)); continue; }
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    const page = await res.json();
    yield* page.data;
    url = page.links?.next ?? null;
  }
}
```

This function was not run against a live store.

What the API does not give you:

| Item | What to do |
|---|---|
| Card numbers | Never exportable. Only a provider-to-provider copy moves them |
| Customer postal code and tax number | Use the order CSV from the dashboard. It is emailed to the store owner (https://docs.lemonsqueezy.com/help/orders/exporting-orders) |
| Checkout custom data | Not listed as a field on the Order or Subscription object. It arrives in webhooks, so export it from your own database. Not confirmed as retrievable from the API |
| Invoice PDFs | `urls.invoice_url` points to a page hosted by LS. Download the files |
| Product files | Download links are signed and hosted by LS. Download the files |
| Webhook history | Only recent events, in the dashboard |
| Email subscribers | Separate export in the dashboard (https://docs.lemonsqueezy.com/help/email/exporting-subscribers) |

After 31 March 2027: LS's digital products page says everything hosted on LS, including the License API, becomes inaccessible. Whether the rest of the API can still be read is not confirmed. Treat 31 March as the last day.

## 9. Code: one shape for all four providers

Turn every provider's subscription into the same small record and decide access from that. We ran this against hand-made payloads for active, past due, cancelled with time left, cancelled with time over, ended, paused `free`, paused `void`, unpaid and trial.

```js
const iso = (v) => (v == null ? null : new Date(typeof v === 'number' ? v * 1000 : v).toISOString());

// Use only for LS events whose data.type is "subscriptions", and never for subscription_migrated.
export function fromLemonSqueezy(sub) {
  const a = sub.attributes;
  const state = {
    on_trial: 'trialing', active: 'active', past_due: 'past_due', unpaid: 'unpaid',
    cancelled: 'active', // paid until ends_at
    paused: a.pause?.mode === 'free' ? 'active' : 'paused',
    expired: 'ended',
  }[a.status];
  if (!state) throw new Error(`Unknown Lemon Squeezy status: ${a.status}`);
  return { provider: 'lemonsqueezy', subscriptionId: String(sub.id), customerId: String(a.customer_id),
    plan: String(a.variant_id), state, renewsAt: a.status === 'cancelled' ? null : iso(a.renews_at), endsAt: iso(a.ends_at) };
}

export function fromStripe(sub) {
  const item = sub.items.data[0];
  const state = {
    trialing: 'trialing', active: 'active', past_due: 'past_due', unpaid: 'unpaid', paused: 'paused',
    canceled: 'ended', incomplete_expired: 'ended', incomplete: 'pending',
  }[sub.status];
  if (!state) throw new Error(`Unknown Stripe status: ${sub.status}`);
  const endsAt = sub.ended_at ?? sub.cancel_at ?? (sub.cancel_at_period_end ? item.current_period_end : null);
  return { provider: 'stripe', subscriptionId: sub.id, customerId: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
    plan: typeof item.price.product === 'string' ? item.price.product : item.price.product.id, // migrated subscriptions get new price IDs
    state, renewsAt: endsAt ? null : iso(item.current_period_end), endsAt: iso(endsAt) };
}

// Raw webhook JSON (snake_case). The Paddle Node SDK returns the same fields in camelCase.
export function fromPaddle(sub) {
  const state = { trialing: 'trialing', active: 'active', past_due: 'past_due', paused: 'paused', canceled: 'ended' }[sub.status];
  if (!state) throw new Error(`Unknown Paddle status: ${sub.status}`);
  const endsAt = sub.canceled_at ?? (sub.scheduled_change?.action === 'cancel' ? sub.scheduled_change.effective_at : null);
  return { provider: 'paddle', subscriptionId: sub.id, customerId: sub.customer_id, plan: sub.items[0].price.id,
    state, renewsAt: iso(sub.next_billed_at), endsAt: iso(endsAt) };
}

export function fromPolar(sub) {
  const state = {
    trialing: 'trialing', active: 'active', past_due: 'past_due', paused: 'paused', incomplete: 'pending',
    unpaid: 'ended', canceled: 'ended', incomplete_expired: 'ended', trial_ended: 'ended',
  }[sub.status];
  if (!state) throw new Error(`Unknown Polar status: ${sub.status}`);
  const endsAt = sub.ends_at ?? (sub.cancel_at_period_end ? sub.current_period_end : null);
  return { provider: 'polar', subscriptionId: sub.id, customerId: sub.customer_id, plan: sub.product_id,
    state, renewsAt: endsAt ? null : iso(sub.current_period_end), endsAt: iso(endsAt) };
}

export function hasAccess(row, now = new Date()) {
  if (!['trialing', 'active', 'past_due'].includes(row.state)) return false;
  return !row.endsAt || now < new Date(row.endsAt);
}
```

Limits of this sample: it reads only the first item, so a subscription with several items needs more. `hasAccess` ignores Stripe's `pause_collection`; decide whether those customers keep access.

### Handler rules

This is an outline, not tested code. `db` stands for your own database layer.

```js
async function handleLemonSqueezy(rawBody, header) {
  if (!verifyLemonSqueezy(rawBody, header, process.env.LEMONSQUEEZY_WEBHOOK_SECRET)) return 401;
  const body = JSON.parse(rawBody);
  const key = crypto.createHash('sha256').update(rawBody).digest('hex'); // LS documents no event ID

  await db.transaction(async (tx) => {
    if (!(await tx.markHandled('lemonsqueezy', key))) return; // a repeat

    if (body.meta.event_name === 'subscription_migrated') {
      const m = body.meta.migration;
      if (!m?.stripe_subscription_id) return;                           // simulated event
      if (m.stripe_account_id !== process.env.STRIPE_ACCOUNT_ID) throw new Error('Wrong Stripe account');
      const sub = await stripe.subscriptions.retrieve(m.stripe_subscription_id);
      await tx.linkByLemonSqueezyId(body.data.id, fromStripe(sub));     // sets billing_provider = stripe
      return;                                                           // never copy the "expired" status
    }

    if (body.data.type !== 'subscriptions') return handleOther(tx, body); // invoices, orders, keys
    const row = await tx.findByLemonSqueezyId(body.data.id);
    if (row && row.billing_provider !== 'lemonsqueezy') return;         // the owner rule
    await tx.saveIfNewer(fromLemonSqueezy(body.data), body.data.attributes.updated_at);
  });
  return 200;
}
```

- Mark the event as handled in the same transaction as the change. If the change fails, the mark goes too and the retry works.
- Update by subscription ID, not by user ID. One user can have an old cancelled subscription and a new active one.
- Find migrated customers by LS subscription ID. Do not match by email: emails change, and one customer can pay for two accounts.
- For Stripe, fetch the subscription inside the handler and save that, so late events do no harm. For Paddle compare `occurred_at`, and for Polar compare `timestamp`.

## 10. Common mistakes

| Mistake | Result | Evidence |
|---|---|---|
| Copy the status from `subscription_migrated` | Everyone who migrates loses access | https://github.com/lmsqueezy/nextjs-billing/issues/25 |
| Ignore unknown LS events with a 200 | The Stripe IDs are dropped and LS never resends | https://github.com/wasp-lang/open-saas/issues/810 |
| Treat `subscription_payment_success` as a subscription | Status `paid` is not `active`, so paying removes access | https://github.com/JohnDominicJasmin/liquidity-hq/issues/1422, seen on a test purchase |
| Treat `cancelled` as ended | Paid time is cut off | https://github.com/JohnDominicJasmin/liquidity-hq/issues/1429, seen on a test cancellation |
| Let an old subscription's event overwrite a newer one | An active customer goes to the free plan | Same issue |
| Read `subscription.current_period_end` on a new Stripe version | `undefined` instead of a date | https://github.com/Hylozoic/hylo/issues/1726 |
| Use Stripe or Polar `DELETE` for "cancel" | Access ends now | https://docs.stripe.com/billing/subscriptions/cancel.md |
| Wait for a Stripe event to learn about a move | Nothing arrives until renewal | https://docs.lemonsqueezy.com/migration/digital-fulfillment |
| Accept only known Stripe price IDs | Renewals of migrated customers are rejected | https://github.com/NdoleStudio/httpsms/pull/1142 |
| Verify Paddle signatures inside a queue worker | Valid events fail after 5 seconds | https://developer.paddle.com/webhooks/about/signature-verification.md |
| Remove Paddle duplicates by `notification_id` | Replays are handled twice | https://developer.paddle.com/webhooks/about/how-webhooks-work.md |
| Send a churn email on LS `subscription_cancelled` during a Polar move | Every moved customer gets it | https://polar.sh/docs/migrate-lemon-squeezy.md |
| Give access on Polar `order.created` | Access before payment | https://polar.sh/docs/integrate/webhooks/events.md |
| Save a portal link in the database | Broken link within hours | https://docs.lemonsqueezy.com/api/subscriptions/the-subscription-object |

We searched for public reports of customers being charged twice during an LS to Stripe migration and found none. The tool has been live only since 2 December 2026, so this is weak evidence that it is safe.

## 11. Tests that prove it worked

### Commands

**Stripe** (https://docs.stripe.com/stripe-cli/use-cli.md)

```sh
# With --forward-to you must now also choose the events, or the command exits with an error
stripe listen --all-snapshot --forward-to localhost:4242/webhooks/stripe

stripe trigger checkout.session.completed
stripe trigger customer.subscription.updated
stripe trigger customer.subscription.deleted
stripe trigger invoice.paid
stripe trigger invoice.payment_failed
stripe trigger invoice.payment_action_required
stripe trigger charge.refunded
stripe trigger charge.dispute.created
```

`stripe trigger` makes objects with no link to your users, so it proves routing and signatures only. For real renewals use a test clock. (https://docs.stripe.com/billing/testing/test-clocks.md)

**Paddle** (https://developer.paddle.com/sdks/cli.md, https://developer.paddle.com/webhooks/simulator/test-webhooks.md)

```sh
paddle simulation-types list -o json
paddle simulations create
paddle simulation-runs create <simulation_id> -o json
paddle simulation-run-events list <simulation_id> <run_id>
```

Scenarios: `subscription_creation`, `subscription_renewal`, `subscription_pause`, `subscription_resume`, `subscription_cancellation`. You can also send a single `subscription.imported` or `transaction.payment_failed`. The destination's usage type must be `all` or `simulation`. Check the flags for `simulations create` with `--help`; we did not run it.

**Polar** (https://polar.sh/docs/integrate/cli/webhooks.md)

```sh
polar auth login --sandbox
polar webhook listen http://localhost:3000/api/webhooks/polar
polar webhook trigger --list
polar webhook trigger subscription.canceled
polar webhook trigger order.paid
```

`trigger` delivers through your open `listen` session, so start `listen` first and run `trigger` in a second terminal. Run `--list` to confirm the event names; the docs show `order.created` and `subscription.active` as examples.

**Lemon Squeezy**

- The dashboard can simulate `order_created`, `order_refunded`, all eight `subscription_*` lifecycle events and `subscription_migrated`. (https://docs.lemonsqueezy.com/help/webhooks/simulate-webhook-events)
- It cannot simulate `subscription_payment_*` without a real renewal. Make a test product that renews daily. (https://docs.lemonsqueezy.com/guides/developer-guide/webhooks)
- Migration does not run in LS test mode or in Stripe sandboxes. Send your own signed event with real-looking IDs:

```js
// node send-migrated.mjs http://localhost:3000/api/webhooks/lemonsqueezy
import crypto from 'node:crypto';

const body = JSON.stringify({
  meta: {
    event_name: 'subscription_migrated',
    migration: {
      stripe_subscription_id: process.env.TEST_STRIPE_SUBSCRIPTION_ID, // a real sandbox subscription
      stripe_customer_id: process.env.TEST_STRIPE_CUSTOMER_ID,
      stripe_account_id: process.env.STRIPE_ACCOUNT_ID,
      migrated_at: new Date().toISOString(),
    },
  },
  data: {
    type: 'subscriptions',
    id: process.env.TEST_LS_SUBSCRIPTION_ID, // already in your test database
    attributes: { status: 'expired', cancelled: true, updated_at: new Date().toISOString() },
  },
});
const signature = crypto.createHmac('sha256', process.env.LEMONSQUEEZY_WEBHOOK_SECRET).update(body).digest('hex');
const res = await fetch(process.argv[2], {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Event-Name': 'subscription_migrated', 'X-Signature': signature },
  body,
});
console.log(res.status, await res.text());
```

The signing was checked against `verifyLemonSqueezy`. The script as a whole was not run against an app.

### Checklist

**Webhook safety**

- [ ] A wrong signature, a missing header and a changed body are all rejected, and none of them returns 500.
- [ ] The same event sent twice changes the database once and sends one email.
- [ ] Two events sent in the wrong order leave the newer state.
- [ ] If the database fails halfway, the retry works.

**Access**

- [ ] A cancelled customer keeps access until `ends_at` and loses it after.
- [ ] A `past_due` customer keeps access while the provider retries.
- [ ] A successful payment never lowers the plan.
- [ ] A late event for an old subscription does not change the newer one.

**The move**

- [ ] A signed `subscription_migrated` saves the new IDs and leaves access alone.
- [ ] The same event with `null` IDs changes nothing.
- [ ] After the move, late LS `subscription_updated`, `subscription_cancelled` and `subscription_expired` events do not change access.
- [ ] A migrated subscription with an unknown price ID still maps to the right plan.
- [ ] A customer who opted out ends on the right date and is not billed anywhere.
- [ ] An existing subscriber cannot buy a second subscription.

**After each batch**

- [ ] Rows in the provider's report match rows in your database.
- [ ] Amount, currency and next renewal date match the LS export.
- [ ] No customer has a renewing subscription on two providers. Check with both APIs, not only your database.
- [ ] The first real renewal is charged once, for the right amount, on the right day.

## 12. What the current guide should change

Compared with `web/src/Guide.tsx`:

1. **The webhook table covers 4 of 21 events and leaves out Polar.** Use section 4.
2. **It has no row for `subscription_cancelled`.** This is the event most likely to cut off paying customers.
3. **"PayPal subscriptions cannot be moved to anyone" is too strong.** The PayPal payment method cannot move. On Polar the subscription still switches and Polar asks the customer for a new payment method. On Stripe and Paddle the customer subscribes again.
4. **"Check for `subscription_migrated`" only covers the Stripe route.** Polar and Paddle signal the move differently.
5. **It should say to fetch the Stripe subscription at migration,** because no Stripe event arrives until renewal.
6. **Missing warnings:** `DELETE`, period end on items, new price IDs, Paddle's 5 seconds, Polar's `past_due` default, Polar's version removal in April 2027, and `stripe listen` needing `--all-snapshot`.
7. **17 March is correct as arithmetic** but leaves no spare day. Say "start by mid-January".

## 13. Not confirmed

- Whether LS sends `subscription_updated` or `subscription_expired` as well as `subscription_migrated`. LS says it sends no other webhooks for the move. The owner rule makes the answer irrelevant.
- Whether LS custom data is copied to metadata on the migrated Stripe subscription. Match on the subscription ID.
- Whether LS custom data can be read back through the API.
- LS webhook timeout, order and duplicate behaviour.
- Whether the LS API can still be read after 31 March 2027.
- Which Stripe billing mode migrated subscriptions use, and so whether the Pause API works on them.
- Whether metered prices work with Managed Payments.
- How long a Paddle import takes, and who qualifies. Paddle decides case by case.
- How Paddle disputes map to LS dispute events. The actions exist in the adjustment schema (https://developer.paddle.com/webhooks/adjustments/adjustment-created.md) but Paddle's migration page does not mention them.
- India-issued cards on the Stripe route. One LS page says customers need to approve again once the subscription moves; the FAQ says they may need to at the first renewal.
- Whether variant download links are in the LS API. The digital products page says no; the changelog for 9 June 2024 says a `links` property was added.
