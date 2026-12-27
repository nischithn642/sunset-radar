# Subscriptions

## What stops working

Two different things, and it helps to keep them apart:

1. **Your code.** Cancel buttons, plan changes and billing pages call Lemon Squeezy. Those calls will fail.
2. **The people who already pay you.** Their cards are stored at Lemon Squeezy. Someone has to move them, or their renewals stop.

Lemon Squeezy says to allow [four to eight weeks](https://docs.lemonsqueezy.com/migration/guide/faqs) and to start by the middle of January 2027.

## Part A: move the customers

### The three routes

| | Stripe Managed Payments | Polar | Paddle |
|---|---|---|---|
| Who runs it | You, in Lemon Squeezy's Migration Hub | You, in Polar's dashboard | A Paddle specialist, or your customers sign up again |
| Saved cards | Move | Move | Move, with the specialist |
| Customer does anything? | No. They get 14 days' notice and can say no | No, for cards | No, with the specialist |
| **Who cancels at Lemon Squeezy** | Lemon Squeezy | Polar | **You do** |
| PayPal customers | Must buy again | Move, then Polar asks for a new way to pay | Must buy again |
| Billing by usage | Cannot move | Not confirmed | No direct match |
| Can you undo it | Not documented | No | Not documented |

Sources: [Stripe route](https://docs.lemonsqueezy.com/migration/guide/subscriptions), [who can move](https://docs.lemonsqueezy.com/migration/guide/eligibility), [Polar](https://polar.sh/docs/migrate-lemon-squeezy.md), [Paddle](https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/migration-checklist.md).

### Dates, counting back from 31 March 2027

- **Mid-January:** start, as Lemon Squeezy recommends.
- **17 March:** the last day a Stripe batch could begin, because each batch waits 14 days. That leaves no spare day for a batch that fails, so do not plan on it.
- **31 March:** the last payment. Treat it as the last day to read anything too.

### Step 1: count who you have

List live subscriptions by status, `payment_processor` (`stripe` or `paypal`), country, plan and `renews_at`. Then make a separate list of the people who need help:

| Group | What to do |
|---|---|
| Pays by PayPal | On Stripe and Paddle they buy again. On Polar they get an email asking for a new way to pay. Contact them early |
| Late or unpaid | Get the payment fixed at Lemon Squeezy first. They cannot move until then |
| Billed by usage | Cannot move to Stripe Managed Payments. They need a new subscription |
| Cards issued in India | They may have to approve the next payment again. Tell them before it happens |
| No name, email or address | They must fill it in first |
| Buyers in a few countries, such as China | They may move to ordinary Stripe Billing instead, and then **you** handle the tax |

### Step 2: export everything

Do this before the first batch. Lemon Squeezy allows [300 calls a minute](https://docs.lemonsqueezy.com/api) and 100 rows a page. Follow `links.next` to the end, and compare your count with `meta.page.total`.

Take stores, products, variants, prices, discounts, customers, orders, order items, subscriptions, subscription invoices, license keys, license key instances and files.

Some things the API does not give you:

- Card numbers. Only one payment company can hand them to another.
- Postal codes and tax numbers. Use the [order export](https://docs.lemonsqueezy.com/help/orders/exporting-orders) in the dashboard.
- Invoice PDFs and product files. Download the files, not only the links.
- Your custom data. It arrives in webhooks, so export it from your own database.

### Step 3: prepare your own app

Before any customer moves:

- [ ] The [license update](license-keys.md) is out, if you use license keys.
- [ ] The [webhook handler](webhooks.md) understands a move and has the owner rule.
- [ ] New sales go to the [new checkout](checkout.md). On the Stripe route, starting the move [closes your store to new orders for good](https://docs.lemonsqueezy.com/migration/guide/subscriptions).
- [ ] **People who already pay cannot buy a second time.** This is the most likely way to charge someone twice.
- [ ] Lemon Squeezy's cancellation emails are off, and so are your own. On the Polar route, every customer you move triggers `subscription_cancelled`, so all of them would get a goodbye email.

### Step 4: move a small batch first

1. Pick 10 to 20 customers whose renewal is more than a week away.
2. Move them, then check each one: same amount, same currency, same renewal date, billed by one company only.
3. **Wait for one real renewal** on the new side. Until you have seen it, you do not know that it works.
4. Then move the rest, in batches you can check by hand.

### How people get charged twice

- **They buy again** while their old subscription is still waiting to move. Block it, as above.
- **On the Paddle route you forget to cancel.** Cancel at Lemon Squeezy only after the Paddle subscription is active. [Paddle warns](https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/migration-checklist.md) that renewals close to the import date can be billed by both, so leave those for a later batch.
- **You write your own script** to cancel in one place and start in the other. [Polar warns against this](https://polar.sh/docs/migrate-lemon-squeezy.md). Use the official tools.

### What your customers will notice

- **Stripe:** an email about the move, then `LINK.COM*` on the card statement and receipts from Link. They can also cancel through Link, so expect cancellations that did not start in your app. Anyone who says no is cancelled and keeps access until the end of the period.
- **Paddle:** Paddle does not email them. You have to.
- **Polar:** most notice nothing until the next receipt.

Send your own short email first: what changes, what stays the same, and the name they will see on their statement.

## Part B: change the code

| Job | Lemon Squeezy | Stripe | Paddle | Polar |
|---|---|---|---|---|
| **Cancel at the end of the period** | `DELETE /v1/subscriptions/:id` | `POST /v1/subscriptions/:id` with `cancel_at_period_end=true` | `POST /subscriptions/{id}/cancel` with `effective_from: "next_billing_period"` | `PATCH /v1/subscriptions/{id}` with `cancel_at_period_end: true` |
| Undo a cancellation | `PATCH` with `cancelled: false` | `cancel_at_period_end=false` | `PATCH` with `scheduled_change: null` | `cancel_at_period_end: false` |
| Change plan | `PATCH` with `variant_id` | `items[0][id]` **and** `items[0][price]` | `PATCH` with the full `items` list | `PATCH` with `product_id` |
| Pause | `PATCH` with `pause` | `pause_collection` | `POST /subscriptions/{id}/pause` | `pause_at_period_end: true` |
| Billing page | `urls.customer_portal` | `POST /v1/billing_portal/sessions` | `POST /customers/{id}/portal-sessions` | `POST /v1/customer-sessions/` |
| Invoices | `GET /v1/subscription-invoices` | `GET /v1/invoices?subscription=` | `GET /transactions?subscription_id=` | orders |

> **The most expensive line in this guide:** `DELETE` at Lemon Squeezy cancels at the end of the period. `DELETE` at [Stripe](https://docs.stripe.com/billing/subscriptions/cancel.md) and Polar ends it **now**. Copy the old code across and you cut off people who have paid.

**More traps**

- **Stripe plan change without the item ID** adds the new plan next to the old one. The customer pays for both.
- **Moved Stripe subscriptions get a new price ID.** Match plans by product. A list of allowed price IDs [will refuse them](https://github.com/NdoleStudio/httpsms/pull/1142).
- **Never save a billing page link.** Lemon Squeezy's lasts 6 hours, Polar's 1 hour, the others a short time. Create one when the customer clicks. Search your emails for old ones.
- **Pausing at Stripe does not change the status.** With `pause_collection` it stays `active`, and `customer.subscription.paused` is not sent.
- **Paddle cannot cancel or pause** within 30 minutes of the next billing time.
- **A cancelled subscription** cannot be brought back at Paddle, or at Polar once it was ended at once.

**What a plan change costs the customer.** The defaults differ, so choose one on purpose:

| You want | Lemon Squeezy | Stripe `proration_behavior` | Paddle `proration_billing_mode` | Polar `proration_behavior` |
|---|---|---|---|---|
| Difference on the next bill | the default | `create_prorations` | `prorated_next_billing_period` | `prorate` |
| Difference now | `invoice_immediately` | `always_invoice` | `prorated_immediately` | `invoice` |
| No difference | `disable_prorations` | `none` | `do_not_bill` | no exact match: `next_period` changes the plan later |

**Send each customer to the company that bills them:**

```js
app.post("/billing/portal", async (req, res) => {
  const sub = await findSubscriptionByUser(req.user.id);
  if (!sub) return res.redirect(303, "/pricing");
  res.redirect(303, await providers[sub.provider].portalUrl(sub));   // made fresh on every click
});
```

## Prove it works

- [ ] Cancel in your app: access stays until the end date, on both providers.
- [ ] Undo the cancellation: the next payment is back.
- [ ] Change plan: one plan on the subscription, not two, and the price you expected.
- [ ] The billing button opens the right company for a moved customer and for one who has not moved.
- [ ] Someone who already pays cannot start a second subscription.
- [ ] After each batch, the count in the provider's report equals the count in your database.
- [ ] No customer has a renewing subscription in two places. Check with both companies, not only your own database.
- [ ] The first real renewal is charged once, on the right day, for the right amount.

## Not certain

- Whether Lemon Squeezy's API can still be read after 31 March 2027.
- How long a Paddle import takes, and who may use it. Paddle decides case by case.
- Whether prices based on usage work with Stripe Managed Payments.

Lemon Squeezy's migration tool has been open since 2 December 2026. We looked for public reports of customers charged twice and found none, but the tool is too new for that to prove much. We have not run a real migration ourselves.
