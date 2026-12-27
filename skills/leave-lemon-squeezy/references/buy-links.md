# Buy links and pop-up checkout

## What stops working

Every button and link that opens a Lemon Squeezy page will stop selling on 31 March 2027. They do not redirect by themselves. There is one exception, for the Stripe route: after you close your store to new sales, you can set each share link to [send buyers to a Stripe payment link](https://docs.lemonsqueezy.com/migration/guide/faqs). It is done by hand, one link at a time. Lemon Squeezy does not say how long it will keep working after March, so treat it as a safety net, not a plan.

## Step 1: find every link

Most links are not in your code. Start with the code, then go through the list below it.

```bash
grep -rnEi 'lemon[ ._-]?squeezy|lmsqueezy|lemon\.js|createLemonSqueezy|checkout/buy/|/buy/[0-9a-f]{8}-' . \
  --exclude='.env*' --exclude-dir={node_modules,.git,dist,build,.next,vendor}
```

**If your store uses its own domain**, such as `store.yourproduct.com`, its links do not contain the word "lemonsqueezy". Search for that domain as well.

Places that code search cannot see:

- [ ] Pricing pages and posts stored in a website builder, a CMS or a database
- [ ] Welcome, trial-ending and "please upgrade" emails, and your email signature
- [ ] The upgrade button inside apps people have already installed
- [ ] README files, docs, changelogs and old blog posts
- [ ] App store, browser extension, WordPress and marketplace pages
- [ ] Video descriptions, social profiles and QR codes
- [ ] Support replies you have saved, and PDF invoices
- [ ] Links that affiliates and partners share
- [ ] Automations in tools such as Zapier

Write them in one table: where it is, which plan it sells, who can change it, done or not.

## Step 2: use an address you own

Do not paste the new provider's link in all those places. Publish your own address once, and keep the real target in one file. The next change is then one edit.

```js
const LINKS = { pro: process.env.BUY_LINK_PRO, team: process.env.BUY_LINK_TEAM };

app.get("/buy/:plan", (req, res) => {
  const target = Object.hasOwn(LINKS, req.params.plan) && LINKS[req.params.plan];
  res.redirect(302, target || "/pricing");   // 302, so browsers do not remember an old target
});
```

Two rules keep this safe. Only send people to addresses on your own list, and never to one taken from the web address itself, or someone can use your domain to send people to a fake shop.

**What to put behind it**

| Provider | Use this for a link that lasts |
|---|---|
| Stripe | A [Payment Link](https://docs.stripe.com/payments/managed-payments/use-payment-links.md). Managed Payments cannot be switched on for an old one, so create a new one |
| Paddle | A page on your own site that opens Paddle's checkout. Paddle has no hosted product page |
| Polar | A [Checkout Link](https://polar.sh/docs/features/checkout/links.md) |

To carry the buyer's ID, as `?checkout[custom][user_id]=123` did, make `/buy/:plan` create a fresh checkout for the signed-in user instead of using a fixed link. The code is in [checkout](checkout.md).

## Step 3: replace the links

1. Create the new links in the test account and open each one. Read the plan, price, trial and first charge date.
2. Set trials and setup fees by hand. Links that Lemon Squeezy copies to Stripe [do not include them](https://docs.lemonsqueezy.com/migration/guide/go-live).
3. Publish `/buy/...` and test every plan.
4. Replace the links you control, then ask affiliates and partners to replace theirs.
5. Watch your server log for visits from old places, and fix what you missed.

**If your store had its own domain**, you control it. Once customers no longer need anything there, including the Lemon Squeezy customer portal, you can point it at your own redirects and rescue every old link at once. This is our reading of how domains work, not advice from Lemon Squeezy. Links on `yourstore.lemonsqueezy.com` cannot be saved this way.

## Step 4: replace the pop-up

| `lemon.js` | Stripe | Paddle | Polar |
|---|---|---|---|
| `app.lemonsqueezy.com/js/lemon.js` | Stripe.js | `cdn.paddle.com/paddle/v2/paddle.js` | `@polar-sh/checkout` |
| class `lemonsqueezy-button` | a button that calls your server | class `paddle_button` | attribute `data-polar-checkout` |
| `LemonSqueezy.Url.Open(url)` | `stripe.createEmbeddedCheckoutPage(…)`, then mount it | `Paddle.Checkout.open({…})` | `PolarEmbedCheckout.create(url)` |
| `Checkout.Success` event | `return_url` | `checkout.completed` in `eventCallback` | `success` event |
| `window.createLemonSqueezy()` | not needed | `Paddle.Initialize({ token })` | `PolarEmbedCheckout.init()` |

- **Paddle and Polar have a real pop-up**, so they are the closest match.
- **Stripe's version is a form inside your page.** It works with Managed Payments. We found no Stripe page that covers putting it in a pop-up window.
- **Polar needs your site on its list** under Settings, Embedding, and [`embed_origin`](https://polar.sh/docs/features/checkout/embed.md) on each session.
- **If your site sends a Content-Security-Policy**, allow the new script and frame addresses, or the checkout will be blank.

Whichever you use, the browser event is only for the thank-you message. Give access from the [webhook](webhooks.md).

> **Do not delete `lemon.js` too early.** It also opens the "update payment method" window for people who still renew on Lemon Squeezy. Remove it from buy buttons now, and from account pages after the last customer has moved. [Source](https://docs.lemonsqueezy.com/help/lemonjs/opening-overlays).

## Things Stripe Managed Payments does not replace

[Lemon Squeezy's comparison](https://docs.lemonsqueezy.com/migration/comparison) lists these. Plan for each one you use:

- **The hosted shop page.** Use your own pricing page.
- **File downloads.** Files and links hosted there become unreachable after 31 March 2027. Copy them now. A variant's "links" are not in the API, so [copy those by hand](https://docs.lemonsqueezy.com/migration/digital-fulfillment).
- **License keys.** See [license keys](license-keys.md).
- **Affiliates.** Lemon Squeezy [points to Dub's importer](https://docs.lemonsqueezy.com/migration/affiliates). Referrals made after you close are not tracked.
- **Email marketing.** Export the list first.

## Prove it works

- [ ] The search command finds no link you did not mean to keep.
- [ ] A crawl of your live site finds no `lemonsqueezy.com` address and no old store domain.
- [ ] Each `/buy/...` address opens the right plan, price and trial, on a phone too.
- [ ] `/buy/anything-else` goes to your pricing page.
- [ ] The oldest version of your app that people still use reaches a working page.
- [ ] A customer who still renews on Lemon Squeezy can update their card.

Facts were read from the companies' own pages on 27 December 2026.
