# Checkout, SDK, buy links and pop-up checkout: moving off Lemon Squeezy

Checked on 27 December 2026 from vendor documentation. Nothing here was run against a live or sandbox account. Lines marked "Inference" are my reading, not a vendor statement. Lines marked "Not confirmed" could not be verified.

## 1. Corrections to the current guide

1. **Metadata does not travel by itself.** The guide's Stripe snippet sets only `client_reference_id`. Stripe says an object's metadata does not automatically copy to related objects; `subscription_data.metadata` on the Checkout Session is what saves to the subscription, and `payment_intent_data.metadata` to the payment. A subscription's metadata is then copied to each invoice at `parent.subscription_details.metadata`. Without it, renewal webhooks arrive with no user ID. Source: https://docs.stripe.com/metadata.md
2. **Buy links can redirect, in one case.** The guide says none redirect by themselves. That is true, but Lemon Squeezy also says that after you close your store to new sales you can configure a share link to send buyers to a live Stripe payment link. It is manual, and described for Stripe only. Source: https://docs.lemonsqueezy.com/migration/guide/faqs . How long it keeps working after 31 March 2027: not confirmed.
3. **Copied payment links lose trials and setup fees.** They must be set again on the live links. Source: https://docs.lemonsqueezy.com/migration/guide/go-live
4. **Managed Payments rejects many ordinary Checkout parameters** and needs an eligible tax code on every product. See section 3.
5. **Stripe sessions last 24 hours at most.** Lemon Squeezy checkouts could last forever. See section 2.
6. **Custom-domain links are missed by a search for "lemonsqueezy".** See section 5.
7. **`lemon.js` has a second job.** It also opens the "update payment method" window for existing subscribers, so do not delete it while anyone still renews on Lemon Squeezy. Source: https://docs.lemonsqueezy.com/help/lemonjs/opening-overlays

## 2. Field map: `POST /v1/checkouts` (`createCheckout`) to each provider

Sources, unless a row says otherwise:

- Lemon Squeezy: https://docs.lemonsqueezy.com/api/checkouts/create-checkout
- Stripe: https://docs.stripe.com/api/checkout/sessions/create.md
- Paddle: https://developer.paddle.com/paddle-js/methods/paddle-checkout-open.md and https://developer.paddle.com/api-reference/transactions/create-transaction.md
- Polar: https://polar.sh/docs/features/checkout/session.md

| Lemon Squeezy | Stripe Checkout Session (Managed Payments) | Paddle | Polar |
|---|---|---|---|
| Relationship `variant` | `line_items[].price` | `items[].priceId` (Paddle.js), `items[].price_id` (API) | `products` (array of product IDs; the buyer picks one, it is not a bundle) |
| Relationship `store` | None. The API key identifies the account | None | None |
| `custom_price` (cents) | `line_items[].price_data` with `unit_amount`; needs a product `tax_code` | Transaction with a non-catalog price | `prices` (ad hoc, keyed by product ID), or `amount` for pay-what-you-want |
| `checkout_data.email` | `customer_email`, or `customer` for a known customer | `customer.email` or `customer.id` | `customer_email`, `customer_id` or `external_customer_id` |
| `checkout_data.name` | No prefill field found. Set it on a `customer` object. Not confirmed | No prefill field found in `Checkout.open()` | `customer_name` |
| `checkout_data.billing_address` | Via `customer`. `customer_update[address]` is rejected with Managed Payments | `customer.address.countryCode`, `postalCode` | `customer_billing_address` |
| `checkout_data.tax_number` | `tax_id_collection` is rejected with Managed Payments | Not checked | `customer_tax_id` |
| `checkout_data.discount_code` | `discounts[]` with `coupon` or `promotion_code` (one at most) | `discountCode` or `discountId` | `discount_id` |
| `checkout_options.discount` (show code box) | `allow_promotion_codes` | `settings.showAddDiscounts` | `allow_discount_codes` |
| `checkout_data.custom` | `client_reference_id` (200 characters) or `metadata`, **plus** `subscription_data.metadata` | `customData` (Paddle.js), `custom_data` (API); copied to the subscription | `metadata`; copied to the order and subscription |
| `checkout_data.variant_quantities` | `line_items[].quantity` | `items[].quantity` | `seats` or `units`, depending on the price type |
| `product_options.redirect_url` | `success_url` (hosted) or `return_url` (embedded) | `settings.successUrl` | `success_url` (supports `{CHECKOUT_ID}`) |
| `product_options.enabled_variants` | None. Build a plan picker on your own page. Inference | None. Same approach. Inference | Pass several IDs in `products` |
| `product_options.name`, `description`, `media` | On the product, or in `price_data.product_data` | On the product | On the product |
| `product_options.receipt_*` | None. Managed Payments receipts come from Link (https://docs.stripe.com/payments/managed-payments/how-it-works.md) | Not checked | Not checked |
| `checkout_options.embed` | `ui_mode: 'embedded_page'` | `settings.displayMode: 'overlay'` or `'inline'` | `embed_origin` plus the embed script |
| `checkout_options.skip_trial` | Leave out `subscription_data.trial_period_days` | Use a price with no `trial_period` | `allow_trial: false` |
| `checkout_options.locale` | `locale` | `settings.locale` | `locale` |
| `checkout_options` colours | Not mapped | `settings.theme`, `settings.variant` | Embed theme, light or dark |
| `expires_at` (`null` = never) | `expires_at`: 30 minutes to 24 hours after creation, default 24 hours, in **Unix seconds** rather than ISO 8601 | Not checked | Sessions expire after 24 hours |
| `test_mode: true` | None. Use sandbox keys | Separate sandbox account with its own IDs | Separate sandbox |

Two differences cause most of the work:

- **Permanent links.** If the app stored or emailed Lemon Squeezy checkout URLs, a session URL is the wrong replacement. Use a Stripe Payment Link, a Polar Checkout Link (https://polar.sh/docs/features/checkout/links.md), or your own address that creates a new session on each visit.
- **Paddle hosts no product page.** Its payment link is a page on your site that loads Paddle.js, with `?_ptxn=txn_...` added. You must set a default payment link and get the domain approved. Source: https://developer.paddle.com/build/transactions/default-payment-link.md

Custom data was also passed in URLs as `checkout[custom][user_id]=123` and came back in webhooks at `meta.custom_data`. Source: https://docs.lemonsqueezy.com/help/checkout/passing-custom-data

## 3. Stripe Managed Payments: exact settings

Source for this section: https://docs.stripe.com/payments/managed-payments/update-checkout.md

- **Turn it on:** `managed_payments[enabled]=true` on the session, after accepting the terms in the Dashboard.
- **API version:** the setup page says `2025-03-31.basil` or later. The changelog lists the feature as added in `2026-04-22.dahlia` (https://docs.stripe.com/changelog/dahlia/2026-04-22/managed-payments.md). The two pages differ. Pinning a current version avoids the question; the API page showed `2026-12-16.endive`.
- **Modes:** `payment` and `subscription`, on the hosted page or the embedded page.
- **Tax code:** every product needs an eligible one. Examples from https://docs.stripe.com/payments/managed-payments/eligibility.md : `txcd_10103000` (SaaS, personal use) and `txcd_10103001` (SaaS, business use).
- **Tax on top:** tax is added to the price unless the price has `tax_behavior: inclusive`. Check this against the store's Lemon Squeezy setting, or customers will see a different total.
- **New subscriptions only.** It cannot be switched on for a subscription that already exists.

Parameters to remove, because Managed Payments rejects them:

| Area | Parameters |
|---|---|
| Tax | `automatic_tax`, `tax_id_collection`, `subscription_data.default_tax_rates` |
| Payment methods | `payment_method_types`, `payment_method_configuration`; for one-off payments also `excluded_payment_method_types` |
| Currency | `adaptive_pricing` |
| Customer and shipping | `customer_update[name]`, `customer_update[address]`, `shipping_address_collection`, `shipping_options` |
| Invoices and text | `invoice_creation`, `subscription_data.invoice_settings`, `custom_text[submit][message]` |
| Connect | `application_fee_percent`, `on_behalf_of` and `transfer_data` under `subscription_data`; the matching fields under `payment_intent_data` |
| One-off payments | `payment_intent_data.receipt_email`, `statement_descriptor`, `statement_descriptor_suffix`, `shipping`, `transfer_group` |

**Names that changed.** From API version `2026-03-25.dahlia`, `ui_mode` values `hosted`, `embedded` and `custom` fail; use `hosted_page`, `embedded_page` and `elements`. In Stripe.js, `initEmbeddedCheckout()` became `createEmbeddedCheckoutPage()`. AI tools trained on older code will probably write the old names (inference). Sources: https://docs.stripe.com/changelog/dahlia/2026-03-25/updates-available-checkout-session-ui-modes.md and https://docs.stripe.com/changelog/dahlia/2026-03-25/rename-init-embedded-checkout-to-create-embedded-checkout-page.md

Suggested replacement for the guide's snippet. It is assembled from the documented parameters and has not been run:

```js
const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  managed_payments: { enabled: true },
  line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
  customer_email: user.email,
  client_reference_id: user.id,                       // on the session only
  metadata: { user_id: user.id },                     // on checkout.session.completed
  subscription_data: { metadata: { user_id: user.id } }, // on renewals
  success_url: `${APP_URL}/billing/done?session_id={CHECKOUT_SESSION_ID}`,
});
```

**Limits to check before choosing Stripe** (https://docs.stripe.com/payments/managed-payments/eligibility.md):

- The business must be in one of 37 listed locations: US, CA, GB, CH, NO, LI, most EU countries, AU, HK, JP, SG. Stripe's own Managed Payments changelog says 39, so check the live list.
- Not supported: physical goods, professional services (consulting, design, development), live events, anything needing human work such as one-to-one coaching, marketplaces, and Connect accounts.
- Buyers in China, Cuba, Iran, Kosovo, North Korea, Russia, Syria, Ascension Island and Tristan da Cunha are restricted.
- No custom domain on the checkout, and no PayPal (https://docs.stripe.com/payments/managed-payments/how-it-works.md).

## 4. Pop-up checkout

| `lemon.js` | Stripe | Paddle | Polar |
|---|---|---|---|
| Script `https://app.lemonsqueezy.com/js/lemon.js` | Stripe.js | `https://cdn.paddle.com/paddle/v2/paddle.js` | `@polar-sh/checkout` |
| Class `lemonsqueezy-button` | No equal; a button that calls your server | Class `paddle_button` with `data-items` | Attribute `data-polar-checkout` |
| `LemonSqueezy.Url.Open(url)` | `stripe.createEmbeddedCheckoutPage({ fetchClientSecret })`, then mount | `Paddle.Checkout.open({...})` | `PolarEmbedCheckout.create(url, { theme })` |
| `LemonSqueezy.Url.Close()` | Remove the embedded page yourself | Not checked | `checkout.close()` |
| `LemonSqueezy.Setup({ eventHandler })`, `Checkout.Success` | `return_url`, with `redirect_on_completion` | `eventCallback`, event `checkout.completed` | Event `success` |
| `window.createLemonSqueezy()` (React, Vue) | Not applicable | `Paddle.Initialize({ token })` | `PolarEmbedCheckout.init()` |

Sources: https://docs.lemonsqueezy.com/help/lemonjs/methods , https://docs.lemonsqueezy.com/help/lemonjs/handling-events , https://docs.lemonsqueezy.com/help/checkout/checkout-overlay , https://docs.stripe.com/payments/accept-a-payment.md?payment-ui=checkout&ui=embedded-page , https://developer.paddle.com/paddle-js/methods/paddle-checkout-open.md , https://polar.sh/docs/features/checkout/embed.md

- **Stripe:** the embedded page works with Managed Payments, but it is a form inside your page, not a pop-up. Putting it in your own modal is possible in principle; I found no Stripe page that documents it. Not confirmed. `success_url` and `cancel_url` are not allowed with `embedded_page`; `return_url` is required.
- **Paddle and Polar** both offer a true overlay, so they are closest to `lemon.js`.
- **Polar** needs your site listed under Settings, Embedding. Sessions also need `embed_origin`.
- **Security headers:** a Content-Security-Policy that allowed Lemon Squeezy must allow the new provider's script and frame addresses. Inference; exact addresses not checked.
- **All three:** the browser event is for the thank-you message only. Give access from the webhook.

## 5. Hosted buy links

Link shapes: `https://STORE.lemonsqueezy.com/checkout/buy/ID`, `/buy/ID`, and the same paths on a custom domain. Opening one creates a single-use `/checkout/?cart=...` address, which must not be shared. Source: https://docs.lemonsqueezy.com/help/products/sharing-products

**Where they hide.** Lemon Squeezy lists website, checkout links, email sequences, affiliate links, in-app purchase flows, APIs and webhooks (https://docs.lemonsqueezy.com/migration). My additions: README files, docs, changelogs, old blog posts, app store and extension listings, YouTube descriptions, social profiles, QR codes, PDF invoices, support macros, upgrade buttons inside desktop apps already installed, no-code tools, and content stored in a database or CMS rather than in the code.

**Search command.** It adds terms the current guide misses and never prints values from env files:

```bash
grep -rnEi 'lemon[ ._-]?squeezy|lmsqueezy|lemon\.js|createLemonSqueezy|checkout/buy/|x-signature|x-event-name|custom_data|subscription_payment_|customer_portal|update_payment_method|licenses/(activate|validate|deactivate)|\bLS_[A-Z]' . \
  --exclude='.env*' --exclude-dir={node_modules,.git,dist,build,.next,vendor}

# Names only from env files, never the values
grep -rhoE '^(export )?[A-Z0-9_]*(LEMON|LS_)[A-Z0-9_]*' --include='.env*' --exclude-dir=node_modules .
```

I ran both on a two-file sample: they found the custom-domain link, the signature check and the env names, and printed no secret value. I have not run them on a real project. The idea of keeping env values out of the output comes from Kelviq's migration skill (`skills/migrate-to-kelviq/sources/lemon-squeezy.md`, https://github.com/kelviq/agent-toolkit).

**Custom domains.** These links do not contain the word "lemonsqueezy", so also search for the store's own checkout domain. The domain is connected with a DNS record the merchant controls (https://docs.lemonsqueezy.com/help/domains/adding-a-custom-domain). Inference: the merchant can later point that domain at their own redirect service and rescue every old link. Wait until nothing else on that domain is needed, such as the Lemon Squeezy customer portal. Links on `STORE.lemonsqueezy.com` cannot be repointed this way.

**Use your own address from now on.** Publish `https://yourdomain.com/buy/pro` everywhere and keep the provider's link in one place:

```js
const LINKS = { pro: process.env.BUY_LINK_PRO, team: process.env.BUY_LINK_TEAM };

app.get('/buy/:plan', (req, res) => {
  const target = LINKS[req.params.plan];
  if (!target) return res.redirect(302, '/pricing');
  res.redirect(302, target); // 302, so browsers do not remember an old target
});
```

Only redirect to addresses on your own list. Never redirect to an address taken from the query string.

**Order of work**

1. List every link and which product it sells.
2. Create the new links and set trials and setup fees by hand.
3. Publish your own `/buy/...` addresses.
4. Replace links you control. Ask others to replace theirs.
5. After closing the store to new orders, set each Lemon Squeezy share link to redirect (Stripe route). Closing cannot be undone and blocks API calls that create orders (https://docs.lemonsqueezy.com/migration/guide/subscriptions).
6. Watch your server logs for visits still arriving from old places.

**Stripe Payment Links:** Managed Payments cannot be switched on for an existing link. Create a new one. Source: https://docs.stripe.com/payments/managed-payments/use-payment-links.md

## 6. Products, prices, discounts, trials, tax

| Destination | Official help | What to know |
|---|---|---|
| Stripe Managed Payments | Migration Hub at `app.lemonsqueezy.com/migration` plus the "Lemon Squeezy Migration Toolkit" Stripe app | Each product and variant pair becomes its own Stripe product. IDs are kept in metadata and a mapping report. "Copy products" is run once only. Trials and setup fees are not on copied links. Usage-based subscriptions cannot move. (https://docs.lemonsqueezy.com/migration/guide/test , https://docs.lemonsqueezy.com/migration/guide/go-live) |
| Polar | Dashboard: Settings, Migrations | Imports products, discounts, customers, license keys, files and links. Monthly and yearly become two products. (https://polar.sh/docs/migrate-lemon-squeezy.md) |
| Paddle | Assisted migration for card details; an agent skill for the catalog | Discounts are recreated. A repeating discount counted months in Lemon Squeezy but counts billing periods in Paddle, so "3" on a yearly price means three years. Trials are `trial_period` on the price. (https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md) |

Subscribers on old prices: map by the price they pay today, not by variant, or they will be moved to the current price. Paddle's skill lists this as a pitfall: https://developer.paddle.com/.well-known/skills/paddle-migrate-lemon-squeezy/SKILL.md

**Features with no equal in Stripe Managed Payments** (https://docs.lemonsqueezy.com/migration/comparison): storefront, file delivery and license keys, affiliates, email marketing.

- **Affiliates:** Lemon Squeezy points to Dub's importer. Referrals after you close are not tracked. https://docs.lemonsqueezy.com/migration/affiliates
- **Files, links and license keys:** not reachable after 31 March 2027. The API does not return a variant's "links", so copy those by hand. File download URLs expire after one hour. https://docs.lemonsqueezy.com/migration/digital-fulfillment
- **Email marketing:** export the list and use an email tool. No recommended replacement found.

## 7. Packages and env variables

| Language | Remove when nobody bills on Lemon Squeezy | Source |
|---|---|---|
| npm | `@lemonsqueezy/lemonsqueezy.js` (official, 4.0.0). Community packages: `lemonsqueezy.ts`, `lemonsqueezy-webhooks`, `better-auth-lemonsqueezy` | https://www.npmjs.com/package/@lemonsqueezy/lemonsqueezy.js |
| PHP | `lemonsqueezy/laravel` (official). Community: `seisigmasrl/lemonsqueezy-php` | https://packagist.org/packages/lemonsqueezy/laravel |
| Python | `lemonsqueezy` 0.2.0 (describes itself as unofficial). Many apps call the API directly, so search for `api.lemonsqueezy.com` | https://pypi.org/project/lemonsqueezy/ |
| Ruby | `lemonsqueezy` 1.1.0 | https://rubygems.org/gems/lemonsqueezy |

| Old variable | Stripe | Paddle | Polar |
|---|---|---|---|
| `LEMONSQUEEZY_API_KEY` or `LEMON_SQUEEZY_API_KEY` | `STRIPE_SECRET_KEY` | `PADDLE_API_KEY` and a separate client-side token | `POLAR_ACCESS_TOKEN` |
| `LEMON_SQUEEZY_STORE`, `LEMONSQUEEZY_STORE_ID` | Not needed | Not needed | Not needed |
| `LEMON_SQUEEZY_SIGNING_SECRET`, `LEMONSQUEEZY_WEBHOOK_SECRET` | `STRIPE_WEBHOOK_SECRET` | One secret per notification destination | `POLAR_WEBHOOK_SECRET` |
| Variant IDs | Price IDs | Price IDs | Product IDs |

Variable names are only conventions, and the new names are suggestions. The Laravel package uses `LEMON_SQUEEZY_API_KEY`, `LEMON_SQUEEZY_STORE` and `LEMON_SQUEEZY_SIGNING_SECRET` (https://github.com/lmsqueezy/laravel). The official JavaScript README uses both spellings of the API key name (https://github.com/lmsqueezy/lemonsqueezy.js).

## 8. Running both providers

Existing subscribers keep renewing on Lemon Squeezy until they are moved, so add the new provider first and remove the old one last.

1. Add a `provider` column to subscriptions. Existing rows are `lemonsqueezy`. Never guess the provider from which ID fields are filled; after a move both sets are present.
2. Keep Lemon Squeezy IDs and new IDs in separate columns. Lemon Squeezy gives the same advice: https://docs.lemonsqueezy.com/migration/guide/go-live
3. Put one internal interface in front of both: `createCheckout`, `getPortalUrl`, `changePlan`, `cancel`, `handleWebhook`. New sales use the new provider. Every action on an existing subscription uses the provider in its row.
4. Give access if either provider shows a valid subscription.
5. Keep both webhook routes and both secrets.
6. Remove the package, `lemon.js`, the old route and the old variables only when no row bills on Lemon Squeezy.

Polar's migration plan makes the same point about recording who charges next: https://raw.githubusercontent.com/polarsource/agent-toolkit/main/skills/polar-migration/SKILL.md . Rails apps on the Pay gem already have one interface for both (https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/data-and-workflow-mapping.md).

**The move itself looks like a cancellation.** `subscription_migrated` usually carries status `expired`, and the new Stripe IDs are in `meta.migration`. Stripe sends no webhook at that moment; the first one is at the next renewal. Code that removes access on `expired` will lock out paying customers. Source: https://docs.lemonsqueezy.com/migration/digital-fulfillment

## 9. Common mistakes and the test for each

| Mistake | Test that catches it | Evidence |
|---|---|---|
| User ID on the session but not the subscription | Trigger a renewal in the sandbox. The handler must still find the user | https://docs.stripe.com/metadata.md |
| Access given on the success page | Open the success URL without paying. Nothing should unlock | https://docs.lemonsqueezy.com/migration/guide/go-live |
| Product has no eligible tax code | Create a session for every product in the catalog, not only one | https://docs.stripe.com/payments/managed-payments/update-checkout.md |
| Rejected parameters left in | Same loop. Any rejected parameter fails at creation | Same page |
| Trial missing on a copied link | Open every live link and read the first charge and its date | https://docs.lemonsqueezy.com/migration/guide/go-live |
| Session URL sent by email or stored | Open a stored link 25 hours later | https://docs.stripe.com/api/checkout/sessions/create.md |
| Same webhook handled twice | Send one event twice. One order, one email, one key | https://developer.paddle.com/webhooks/about/signature-verification.md |
| Migrated customer treated as cancelled | Send a sample `subscription_migrated` with status `expired`. Access stays | https://docs.lemonsqueezy.com/migration/guide/test |
| Cancelled customer cut off early | Set status `cancelled` with a future `ends_at`. Access stays until that date | https://docs.lemonsqueezy.com/api/subscriptions/the-subscription-object |
| Portal button opens the wrong provider | Log in as one customer on each provider and press it | Inference |
| Sandbox IDs in production | At start-up, fetch every configured price with the live key and stop if one is missing | https://developer.paddle.com/.well-known/skills/paddle-migrate-lemon-squeezy/SKILL.md |
| Customer sees a new total | Compare price, tax and total for one buyer at home and one abroad | https://docs.stripe.com/payments/managed-payments/update-checkout.md |
| Old link still published | Search the code, crawl the live site for the old paths, then check emails and stores by hand | https://docs.lemonsqueezy.com/migration |

Subscription migration cannot be rehearsed in test mode or the sandbox. Lemon Squeezy says to test with a sample event instead: https://docs.lemonsqueezy.com/migration/guide/test

## 10. Not confirmed

- How long a Lemon Squeezy share-link redirect works after 31 March 2027.
- Whether the Stripe embedded page is supported inside a modal.
- Whether Managed Payments works on every API version from `2025-03-31.basil`, given the later changelog date.
- 37 or 39 supported seller locations.
- Prefilling a buyer's name in Stripe or Paddle checkout.
- Paddle's checkout expiry, receipt settings and tax number prefill, and Polar's receipt settings, which I did not check.
