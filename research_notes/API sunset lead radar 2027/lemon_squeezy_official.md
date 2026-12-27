# Lemon Squeezy shutdown: vendor pages read on 27 December 2026

All points below were read directly on the linked page. Wording is paraphrased.

## The shutdown
- Stops processing transactions, renewals included, on 31 March 2027. No extensions. New sign-ups closed 16 November 2026. Recommended latest start: mid-January 2027. Up to 8 weeks. — https://docs.lemonsqueezy.com/migration
- Checkout links, in-app purchase flows, API calls and webhooks do not redirect automatically. — https://docs.lemonsqueezy.com/migration
- After 31 March 2027, license keys, files and links hosted on Lemon Squeezy become inaccessible. — https://docs.lemonsqueezy.com/migration/digital-fulfillment
- Businesses outside the supported countries, or needing unsupported features, must move to another provider. — https://docs.lemonsqueezy.com/migration
- PayPal subscriptions cannot migrate. Cards issued in India need the customer to reauthorise. Only card subscriptions can go to another provider. — https://docs.lemonsqueezy.com/migration
- Migration tooling is live. — https://docs.lemonsqueezy.com/migration/guide/faqs

## Stripe Managed Payments (the recommended successor)
- No storefront, file delivery, license keys, affiliates or email marketing. No PayPal. — https://docs.lemonsqueezy.com/migration/comparison
- 3.5% per transaction plus Stripe processing fees. Migrating stores pay 1.5% instead of 3.5% through 1 December 2027. — https://docs.lemonsqueezy.com/migration/comparison
- New checkouts need `managed_payments[enabled]=true`. — https://docs.lemonsqueezy.com/migration/guide/go-live
- Event map: `order_created` to `checkout.session.completed`; `subscription_payment_success` to `invoice.paid`; `subscription_payment_failed` to `invoice.payment_failed`; `subscription_updated/cancelled/expired` to `customer.subscription.updated/deleted`. The vendor calls these starting points, not one-to-one replacements. — https://docs.lemonsqueezy.com/migration/guide/go-live
- Starting the subscription migration blocks API requests that create new Lemon Squeezy orders, and that cannot be undone. Customers get 14 days' notice. — https://docs.lemonsqueezy.com/migration/guide/subscriptions
- If your own license service copies the Lemon Squeezy License API, the shipped software only needs a new base URL. — https://docs.lemonsqueezy.com/migration/digital-fulfillment
- Supported business locations are listed by country code. India, Brazil, Nigeria, Turkey, Israel and South Korea are not on the list. — https://docs.stripe.com/payments/managed-payments/eligibility.md

## Existing migration guides from payment vendors (so ours must differ)
- Paddle: guide, checklist, agent skill. License keys, files and affiliates are not part of Paddle. 5% + 50 cents. — https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md
- Creem: technical guide, CLI, agent prompt. Has license keys, files and affiliates. No PayPal. USD and EUR only. Saved cards cannot move yet. — https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md
- Polar: https://polar.sh/docs/migrate-lemon-squeezy.md
- Dodo Payments: https://docs.dodopayments.com/migrate-to-dodo.md
- Freemius: https://freemius.com/blog/lemon-squeezy-migration/

Each of these is written by a vendor who wants the customer. None found starts from the code in the repo or splits the work between product people and engineers.
