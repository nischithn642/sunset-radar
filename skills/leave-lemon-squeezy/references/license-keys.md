# License keys

## What stops working

Your app asks `api.lemonsqueezy.com` whether a customer's license key is good. Lemon Squeezy says everything it hosts, including that license service, [becomes unreachable after 31 March 2027](https://docs.lemonsqueezy.com/migration/digital-fulfillment). An app that treats "no answer" as "bad key" will lock out every paying customer at once.

**This is the first thing to fix, for two reasons:**

- **Apps already installed cannot be redirected.** The address is built into them and it belongs to Lemon Squeezy. Each customer has to install an update, and that takes weeks.
- **It may break before 31 March.** When a subscription moves to another company, Lemon Squeezy marks its own copy as expired, and [a key expires with its subscription](https://docs.lemonsqueezy.com/help/licensing/license-keys-subscriptions). Put together, an old app may be told "expired" for a customer who is still paying. Lemon Squeezy does not say this outright. It is our reading, so plan for it.

So the order is: **update the app first, export the keys second, move subscriptions last.**

## Choose where keys will live

| Option | Keeps existing keys | Keeps activated devices | Good to know |
|---|---|---|---|
| Your own small server | Yes | Yes, with the same device ID | Only the address changes in your app. You run it |
| [Polar](https://polar.sh/docs/migrate-lemon-squeezy.md) | Yes, through its Lemon Squeezy import | Yes, with the same device ID | Sells for you too. The answers look different, so the app code changes |
| [Keygen](https://keygen.sh/docs/api/licenses/) | Yes, you script it | Yes, as "machines" | Compares letter case, which Lemon Squeezy does not. Lowercase every key |
| [Creem](https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md) | Yes | Its own pages disagree. Ask first | Checks from an app are off until you allow them for each product |
| [Dodo Payments](https://docs.dodopayments.com/features/license-keys.md) | Yes | No. Every device activates again | The check answers only yes or no |
| [Freemius](https://freemius.com/help/documentation/migration/migrating-from-lemon-squeezy-to-freemius.md) | Yes | No. Every device activates again | Made for WordPress and desktop software |
| Paddle, Stripe Managed Payments | No license keys | | Pair them with one of the others |
| [Gumroad](https://gumroad.com/help/article/76-license-keys) | No import | | |

**Our pick for most apps is your own small server.** It is about 300 lines, it needs no packages, and customers never type a key again. Choose Polar if you are moving your payments there anyway.

## Step 1: put your own address in the app

Do this now, before you choose anything else. Change the address in your app to one you own:

```diff
- const API = "https://api.lemonsqueezy.com";
+ const API = "https://licenses.yourproduct.com";
```

The skill includes `templates/license-server.mjs`. It answers on the same three paths, with the same fields and the same error texts. With an empty database it passes each call on to Lemon Squeezy, so you can release this step on day one:

```bash
LICENSE_KEY_PEPPER="$(openssl rand -hex 32)" \
FALLBACK=https://api.lemonsqueezy.com \
node license-server.mjs
```

Save that long random text somewhere safe. It protects the stored keys, and if you lose it, no key will match again.

**Four rules for the update:**

1. Read the key and `instance_id` that are already saved on the device. Do not ask the customer to type anything.
2. Call `validate`, not `activate`. [Each call to activate uses up another device](https://github.com/Make-Lemonade/lemonsqueezy-wp/issues/22).
3. Make sure the app can update itself without a valid license.
4. Keep the check on `store_id` and `product_id` if you have one. The server returns the original numbers, so it still passes.

## Step 2: decide what "no answer" means

This one table decides whether customers get locked out. Compare it with what your app does today.

| The answer | What it means | What the app should do |
|---|---|---|
| `200` with `valid: true` | Good | Open. Save the time |
| `400` with "disabled" or "expired" | A clear no | Stop, with a link to renew |
| `404` with "license_key not found." | A clear no | Stop, with a link to support |
| Timeout, no connection, `429`, any `5xx`, a web page, or an answer without `valid` | **Nothing at all** | Keep working on the last good answer, for a limited time |

We suggest 14 to 30 days for that limited time. It is our judgement, not a rule. A real case shows why it matters: a [10-second timeout](https://github.com/koel/koel/issues/2649) at Lemon Squeezy broke an app for someone with a valid lifetime license.

```js
const GRACE_DAYS = 21;

async function licenseOk(saved) {
  try {
    const res = await fetch(`${API}/v1/licenses/validate`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ license_key: saved.key, instance_id: saved.instanceId }),
    });
    const answer = await res.json();
    if (answer.valid === true) { saved.lastGood = Date.now(); await store(saved); return true; }
    if (answer.valid === false && (res.status === 400 || res.status === 404)) return false;   // a clear no
  } catch { /* no answer: fall through */ }
  return Date.now() - (saved.lastGood ?? 0) < GRACE_DAYS * 86_400_000;
}
```

When someone updates from an old version, `lastGood` is empty. Set it once from the license the old version had saved, or the first outage locks them out.

## Step 3: export every key and device

Take the first full export **before the first subscription moves**.

```bash
LEMONSQUEEZY_API_KEY=... node export-licenses.mjs keys.json
```

The skill includes this script. It only reads, waits when Lemon Squeezy asks it to, and compares its count with theirs. A person should run it, because it needs a live key. The file holds real keys, names and emails. Keep it out of git and store it encrypted.

If you write your own, four details matter:

- The full key is in the field [`key`](https://docs.lemonsqueezy.com/api/license-keys/the-license-key-object), so nobody needs a new one.
- The device ID that your app saved is [`identifier`](https://docs.lemonsqueezy.com/api/license-key-instances/the-license-key-instance-object), **not** `id`. Mix these up and every installed app fails.
- Ask for 100 rows a page and follow `links.next` to the end. The default is 10.
- Keys do not say which variant was bought. Take it from the subscription, or from the order item.

## Step 4: load them into the new place

```bash
LICENSE_KEY_PEPPER=... node license-server.mjs import keys.json
```

Things that go wrong here, and how the template handles them:

- **`0` and empty both mean "no limit".** Reading `0` as "no devices allowed" blocks your best customers.
- **`inactive` is a good key.** It means nobody has used it yet.
- **Capital letters do not matter.** Lemon Squeezy ignores case, so the template compares lowercase.
- **Two devices at the same moment.** If both count "1 of 2 used", both get in. The template locks before it counts.
- **Keys are not stored as text.** It keeps a one-way hash and the last 12 characters. Support can match a key a customer reads out, but cannot look one up. To show keys in a customer portal, store a second, encrypted copy.

## Step 5: keep both in step until the end

Old versions of your app keep activating on Lemon Squeezy. Until 31 March:

1. Run the export and the import once a day. Running them again is safe.
2. When a subscription moves, call `takeOver(keyId)`. From then on Lemon Squeezy cannot change that key, so its "expired" does no harm.
3. Never ask Lemon Squeezy after your own server gave a clear no. A refunded key can still look good there.
4. Count the devices that call your server and compare them with the export. The gap is the people who still need the update.
5. Turn `FALLBACK` off, and take a last encrypted export, before 31 March.

## Step 6: give keys to new customers

Nobody creates keys for you now. When your new provider's webhook says "paid", call `createKey`, send the key by email, and show it on the account page. Refunds, late payments and cancellations have to reach the key as well. [Webhooks](webhooks.md) lists the event for each.

## If you sell a WordPress plugin

Lemon Squeezy's [example updater](https://github.com/Make-Lemonade/lemonsqueezy-wp-updater-example) checks the key **and downloads the zip** from Lemon Squeezy. If you copied it, your updates stop on the same day. Move the update server before anything else, or you cannot ship the fix.

## The three calls, for anyone writing their own

`POST /v1/licenses/activate`, `/validate` and `/deactivate`. No API key. Form fields or JSON.

| Code | `error` | When |
|---|---|---|
| 404 | `license_key not found.` | All three. The body has only the flag and `error` |
| 404 | `instance_id not found.` | Unknown device, or a device of another key |
| 400 | `This license key is disabled.` | All three |
| 400 | `This license key is expired.` | All three |
| 400 | `This license key's subscription is not active.` | Activate only, so late payers keep the devices they have |
| 400 | `This license key has reached the activation limit.` | Activate only |
| 422 | none: the text is in `message` | A field is missing |

- The flag is `activated`, `valid` or `deactivated`.
- `instance` is `null` when you validate without a device ID, and is left out when you deactivate.
- Dates look like `2021-01-24T14:15:07.000000Z`. Copy that exactly, because strict apps can fail on another form.

Sources: [license API](https://docs.lemonsqueezy.com/api/license-api), and Lemon Squeezy's own [prompt for AI tools](https://docs.lemonsqueezy.com/migration/digital-fulfillment), which covers Stripe with Supabase.

## Prove it works

- [ ] An active key with its **old** device ID gets the same answer from both servers.
- [ ] An unused key, a disabled key, an expired key and a wrong key each get the same code and text from both.
- [ ] Twenty devices ask for the last place at the same moment. One gets it.
- [ ] Install the **old** version, activate it, then update. It opens without asking for a key, and uses no extra device.
- [ ] Block `api.lemonsqueezy.com` on a test computer. The new version works. Write down what the old one shows, because that is what support will hear about.
- [ ] Switch your own server off. The app keeps working, then explains why when the time runs out.
- [ ] The number of keys and devices matches Lemon Squeezy's own count.

## Not certain

- What `api.lemonsqueezy.com` will answer after 31 March: an error, a web page, or nothing.
- Whether a key turns expired the moment its subscription moves.
- The call limit. The documentation says 60 a minute. When we looked, the live answer said 300. Plan for 60.

We tested the server and the export script with made-up data: 12 tests, including 24 devices at once on three copies of the server. They have not been run against a real store.
