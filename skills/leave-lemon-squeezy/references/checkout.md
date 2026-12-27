# Checkout, library and settings

## What stops working

Any code that creates a checkout, lists products or reads orders through `api.lemonsqueezy.com` has to call someone else. Lemon Squeezy [stops taking payments on 31 March 2027](https://docs.lemonsqueezy.com/migration).

Calling the new provider is the easy part. Three differences cause most of the trouble:

1. **Links expire.** A Lemon Squeezy checkout could last forever. A Stripe Checkout Session [lasts 24 hours at most](https://docs.stripe.com/api/checkout/sessions/create.md), and a Polar one lasts 24 hours. If you email or store checkout addresses, do not replace them with session addresses. See [buy links](buy-links.md).
2. **Your user ID can get lost.** Lemon Squeezy sent your custom data back with every event. Stripe [does not copy it](https://docs.stripe.com/metadata.md) from the checkout to the subscription unless you ask.
3. **Tax may move.** Lemon Squeezy was the legal seller and handled sales tax. Check that your new choice does the same, or that job becomes yours.

## Before you start

- Choose the provider and open its **test** account. Never build this against live keys.
- Make a price map: one line for each Lemon Squeezy variant, with its variant ID, name, price, billing period, trial, setup fee, and the new price ID.
- Are the variant IDs not in the code? Many apps load them into a database table from the Lemon Squeezy API. Read that table, or the products page in the dashboard. That loading code stops working too.
- Map subscribers by the price they **pay today**, not by the variant. Otherwise people on an old price are moved to the current one. [Paddle's own migration skill](https://developer.paddle.com/.well-known/skills/paddle-migrate-lemon-squeezy/SKILL.md) lists this as a common trap.
- Write down whether your Lemon Squeezy prices include tax. Stripe adds tax on top unless the price is set to [`tax_behavior: inclusive`](https://docs.stripe.com/payments/managed-payments/update-checkout.md).

## Step 1: put one door in front of both providers

Existing customers keep renewing on Lemon Squeezy until you move them, so both have to work for a while. Add a column that says who bills each customer. Do not guess it from which IDs are filled in, because after a move both sets are there.

```sql
ALTER TABLE subscriptions ADD COLUMN provider text NOT NULL DEFAULT 'lemonsqueezy';
ALTER TABLE subscriptions ADD COLUMN provider_customer_id text;
ALTER TABLE subscriptions ADD COLUMN provider_subscription_id text;
-- Keep the old Lemon Squeezy columns. You need them until the last customer has moved.
```

Then hide both providers behind the same few functions:

```js
import * as lemonsqueezy from "./lemonsqueezy.js";
import * as stripe from "./stripe.js";
const providers = { lemonsqueezy, stripe };

// New sales go to the new provider. The switch lets you turn it back without a release.
export const createCheckout = (user, plan) =>
  providers[process.env.NEW_SALES_PROVIDER ?? "lemonsqueezy"].createCheckout(user, plan);

// Everything about an existing customer goes to whoever bills them.
export const cancel = (sub) => providers[sub.provider].cancel(sub);
export const changePlan = (sub, plan) => providers[sub.provider].changePlan(sub, plan);
export const portalUrl = (sub) => providers[sub.provider].portalUrl(sub);
```

Do this step first and release it. Nothing changes for customers, and every later step becomes small.

## Step 2: create the checkout

### Stripe Managed Payments

Accept the terms in the Stripe Dashboard, then give **every** product an [eligible tax code](https://docs.stripe.com/payments/managed-payments/eligibility.md). A product without one fails when you create the checkout.

```js
const session = await stripe.checkout.sessions.create({
  mode: "subscription",                                   // or "payment" for a one-off sale
  managed_payments: { enabled: true },                    // Stripe is the seller and handles sales tax
  line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
  customer_email: user.email,
  client_reference_id: user.id,                           // on this checkout only
  metadata: { user_id: user.id },                         // on checkout.session.completed
  subscription_data: { metadata: { user_id: user.id } },  // on the subscription and every renewal
  success_url: `${APP_URL}/billing/done?session_id={CHECKOUT_SESSION_ID}`,
});
```

For a one-off sale, use `payment_intent_data: { metadata: … }` instead of `subscription_data`.

Managed Payments [refuses many ordinary settings](https://docs.stripe.com/payments/managed-payments/update-checkout.md). Remove these if you have them:

| About | Remove |
|---|---|
| Tax | `automatic_tax`, `tax_id_collection`, `subscription_data.default_tax_rates` |
| Ways to pay | `payment_method_types`, `payment_method_configuration` |
| Currency | `adaptive_pricing` |
| Customer and delivery | `customer_update[name]`, `customer_update[address]`, `shipping_address_collection`, `shipping_options` |
| Invoices and text | `invoice_creation`, `subscription_data.invoice_settings`, `custom_text[submit][message]` |

> **Some names changed in 2026.** From API version `2026-03-25.dahlia`, [`ui_mode`](https://docs.stripe.com/changelog/dahlia/2026-03-25/updates-available-checkout-session-ui-modes.md) takes `hosted_page`, `embedded_page` or `elements`. The older `hosted`, `embedded` and `custom` fail. AI tools may still write the old names, so check them.

### Paddle

Paddle has no hosted product page. Its checkout opens on [a page of your own site](https://developer.paddle.com/build/transactions/default-payment-link.md) that loads Paddle.js, and the domain must be approved first, so ask early.

```js
Paddle.Initialize({ token: PADDLE_CLIENT_TOKEN });
Paddle.Checkout.open({
  items: [{ priceId: PRICE_IDS[plan], quantity: 1 }],
  customer: { email: user.email },
  customData: { user_id: user.id },                       // copied to the subscription
  settings: { displayMode: "overlay", successUrl: `${APP_URL}/billing/done` },
});
```

### Polar

```js
const checkout = await polar.checkouts.create({
  products: [PRODUCT_IDS[plan]],                          // several IDs let the buyer pick one
  external_customer_id: user.id,                          // Polar then knows the customer by your ID
  customer_email: user.email,
  metadata: { user_id: user.id },                         // copied to the order and subscription
  success_url: `${APP_URL}/billing/done?checkout_id={CHECKOUT_ID}`,
});
```

Older versions of Polar's library wrote these names as `externalCustomerId` and `successUrl`. Use the spelling of the version you install.

In Polar, a monthly plan and a yearly plan are [two products](https://polar.sh/docs/migrate-lemon-squeezy.md), not two variants of one.

## Field by field

From `POST /v1/checkouts` to each provider. Sources: [Lemon Squeezy](https://docs.lemonsqueezy.com/api/checkouts/create-checkout), [Stripe](https://docs.stripe.com/api/checkout/sessions/create.md), [Paddle](https://developer.paddle.com/paddle-js/methods/paddle-checkout-open.md), [Polar](https://polar.sh/docs/features/checkout/session.md).

| Lemon Squeezy | Stripe | Paddle.js | Polar API |
|---|---|---|---|
| variant | `line_items[].price` | `items[].priceId` | `products` |
| store | not needed | not needed | not needed |
| `custom_price` | `line_items[].price_data`, with a product tax code | a transaction with its own price | `prices`, or `amount` |
| `checkout_data.email` | `customer_email` or `customer` | `customer.email` | `customer_email` |
| `checkout_data.custom` | `metadata` **and** `subscription_data.metadata` | `customData` | `metadata` |
| `checkout_data.discount_code` | `discounts[]`, one at most | `discountCode` | `discount_id` |
| `checkout_options.discount` | `allow_promotion_codes` | `settings.showAddDiscounts` | `allow_discount_codes` |
| `checkout_data.variant_quantities` | `line_items[].quantity` | `items[].quantity` | `seats` or `units` |
| `product_options.redirect_url` | `success_url` | `settings.successUrl` | `success_url` |
| `product_options.enabled_variants` | none: show the plans on your own page | none: same | several IDs in `products` |
| `checkout_options.skip_trial` | leave out the trial setting | a price without a trial | `allow_trial: false` |
| `expires_at` | 30 minutes to 24 hours, in Unix seconds | not checked | 24 hours |
| `test_mode` | sandbox keys | separate sandbox account | separate sandbox |

## Step 3: give access from the webhook only

The success page proves nothing. Anyone can open its address without paying. Show "thank you" there, and unlock the product when the [webhook](webhooks.md) arrives. Lemon Squeezy's own guide [says the same](https://docs.lemonsqueezy.com/migration/guide/go-live).

If the webhook is slow, let the page ask your server every two seconds whether access is ready.

## Step 4: swap the settings

| Old | Stripe | Paddle | Polar |
|---|---|---|---|
| `LEMONSQUEEZY_API_KEY` or `LEMON_SQUEEZY_API_KEY` | `STRIPE_SECRET_KEY` | `PADDLE_API_KEY`, plus a client-side token | `POLAR_ACCESS_TOKEN` |
| `LEMONSQUEEZY_STORE_ID` or `LEMON_SQUEEZY_STORE` | none | none | none |
| `LEMONSQUEEZY_WEBHOOK_SECRET` or `LEMON_SQUEEZY_SIGNING_SECRET` | `STRIPE_WEBHOOK_SECRET` | one secret per destination | `POLAR_WEBHOOK_SECRET` |
| none | `STRIPE_ACCOUNT_ID`, to check that a moved subscription is in your account | none | none |
| variant IDs | price IDs | price IDs | product IDs |

The new names are suggestions. Set them in your hosting account too, not only in local files. Check every ID when the app starts, so that a test ID never reaches live customers:

```js
for (const [plan, id] of Object.entries(PRICE_IDS)) {
  const price = await stripe.prices.retrieve(id).catch(() => null);
  if (!price?.active) throw new Error(`Price for "${plan}" is missing or switched off: ${id}`);
}
```

## Step 5: remove the old library, last

Do this only when no row in your database says `lemonsqueezy`.

| Language | Packages to remove |
|---|---|
| JavaScript | `@lemonsqueezy/lemonsqueezy.js`, `lemonsqueezy.ts`, `lemonsqueezy-webhooks` |
| PHP | `lemonsqueezy/laravel` |
| Python | `lemonsqueezy`, `lemonsqueezy-py-api` |
| Ruby, Go | `lemonsqueezy`, `github.com/NdoleStudio/lemonsqueezy-go` |

`@lemonsqueezy/wedges` can stay. It is a set of buttons and menus and does not call the payment service.

Then delete the API key in the Lemon Squeezy dashboard.

## Mistakes to avoid

- **User ID on the checkout but not on the subscription.** The first payment works. The first renewal arrives with no user.
- **Testing one product.** One missing tax code breaks only that product. Create a checkout for every row in the price map.
- **Trials and setup fees that vanish.** Payment links that Lemon Squeezy copies to Stripe [do not include them](https://docs.lemonsqueezy.com/migration/guide/go-live).
- **A new total.** If tax was included before and is added now, the customer pays more. Compare a buyer at home and one abroad.
- **Discounts that change length.** In Paddle, a repeating discount counts billing periods, not months, so "3" on a yearly price [means three years](https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md).

## Prove it works

- [ ] A checkout is created for every plan in the price map, in the test account.
- [ ] The total, tax and currency match the old checkout for a buyer at home and one abroad.
- [ ] After payment, the webhook carries your user ID.
- [ ] After a **renewal** in the test account, the webhook still carries your user ID.
- [ ] Opening the success page without paying unlocks nothing.
- [ ] Every trial shows the right first charge and date.
- [ ] A person makes one small real purchase and refunds it.

## Not certain

- Stripe's setup page asks for API version `2025-03-31.basil` or later, but its [changelog](https://docs.stripe.com/changelog/dahlia/2026-04-22/managed-payments.md) lists the feature in `2026-04-22.dahlia`. Use a current version and the question goes away.
- Stripe's pages give both 37 and 39 countries for sellers. Check the [live list](https://docs.stripe.com/payments/managed-payments/eligibility.md).

These examples follow the documentation as read on 27 December 2026. They have not been run against a live account.
