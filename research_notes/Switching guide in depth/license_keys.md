# Replacing the Lemon Squeezy license key system

Read on 27 December 2026. LS = Lemon Squeezy. Wording is paraphrased unless it is a field name, endpoint or error string.

Labels used here:
- **Doc**: stated on the linked official page.
- **Observed**: we sent one harmless request on 27 December 2026 and saw this.
- **Inference**: our reading of documented facts. Not stated by the vendor.
- **Not confirmed**: we looked and could not settle it.

## 0. The short answer

1. Put the license check on a domain you own, and release that app update first. Do it before choosing a payment provider. After that, changing the backend never needs another app release.
2. Behind that domain, serve the same three paths, request fields, response fields, status codes and error strings as LS.
3. Import every key and every activation from the LS main API. Keep the key text, the limits and each activation's `identifier`, because `identifier` is the `instance_id` saved on customers' machines.
4. Keep the import in sync until 31 March 2027, because old app versions keep activating on LS.
5. If you do not want to run a service, Polar is the hosted option whose docs most clearly keep both the key and the activated devices. It still needs an app update.

Biggest risk: app versions already installed with `api.lemonsqueezy.com` built in. Nobody but LS can redirect that domain. Those customers must install an update while the old check still answers.

## 1. The Lemon Squeezy License API as it is now

Sources: https://docs.lemonsqueezy.com/api/license-api , https://docs.lemonsqueezy.com/api/license-api/activate-license-key , https://docs.lemonsqueezy.com/api/license-api/validate-license-key , https://docs.lemonsqueezy.com/api/license-api/deactivate-license-key , https://docs.lemonsqueezy.com/guides/tutorials/license-keys

### Requests
Base `https://api.lemonsqueezy.com`. No API key. Headers: `Accept: application/json`, `Content-Type: application/x-www-form-urlencoded`.

| Call | Required | Optional |
| - | - | - |
| `POST /v1/licenses/activate` | `license_key`, `instance_name` | none |
| `POST /v1/licenses/validate` | `license_key` | `instance_id` |
| `POST /v1/licenses/deactivate` | `license_key`, `instance_id` | none |

### Response shape
| Field | Type / meaning | activate | validate | deactivate |
| - | - | - | - | - |
| `activated` / `valid` / `deactivated` | boolean | `activated` | `valid` | `deactivated` |
| `error` | string, or `null` on success | yes | yes | yes |
| `license_key.id` | integer; same ID as the main API | yes | yes | yes |
| `license_key.status` | `inactive`, `active`, `expired`, `disabled` | yes | yes | yes |
| `license_key.key` | full key text | yes | yes | yes |
| `license_key.activation_limit` | integer or `null` | yes | yes | yes |
| `license_key.activation_usage` | integer | yes | yes | yes |
| `license_key.created_at` | `2021-01-24T14:15:07.000000Z` | yes | yes | yes |
| `license_key.expires_at` | same format, or `null` | yes | yes | yes |
| `instance.id` / `instance.name` / `instance.created_at` | UUID string / string / date | yes | yes, or `"instance": null` when no `instance_id` is sent | **no `instance` key at all** |
| `meta.store_id`, `order_id`, `order_item_id`, `product_id`, `variant_id`, `customer_id` | integers | yes | yes | yes |
| `meta.product_name`, `variant_name`, `customer_name`, `customer_email` | strings | yes | yes | yes |

- If the key belongs to a subscription, `meta` product and variant are the subscription's **current** ones, not the ones first bought. Doc.
- The documented error body for a reached limit still contains `license_key` and `meta`, but has no `instance`. Doc (activate page).
- The date format changed in January 2024 to the six-decimal form above. Copy it exactly; strict date parsers in shipped apps can fail otherwise. Doc: https://docs.lemonsqueezy.com/api/getting-started/changelog (the older tutorial page still shows `2021-03-25 11:10:18`).

### Status values
- `inactive`: valid, but no activations yet. **This is a good key.**
- `active`: one or more activations.
- `expired`: past its expiry date, or its subscription expired.
- `disabled`: turned off by the seller.

### Errors
Doc: https://docs.lemonsqueezy.com/api/license-api

| HTTP | `error` text, exact | Returned by |
| - | - | - |
| 404 | `license_key not found.` | all three |
| 404 | `instance_id not found.` | deactivate; validate when `instance_id` is sent |
| 400 | `This license key is disabled.` | table does not limit it to one call |
| 400 | `This license key is expired.` | table does not limit it to one call |
| 400 | `This license key's subscription is not active.` | activate only (subscription past due, unpaid or incomplete) |
| 400 | `This license key has reached the activation limit.` | activate only |
| 422 | a required field is missing or invalid | all three |

Observed bodies:
- Unknown key, HTTP 404: `{"valid":false,"error":"license_key not found."}`. Only the flag and `error`; no `license_key`, `instance` or `meta`. The same form for `activated` and `deactivated`.
- Missing `license_key`, HTTP 422: `{"message":"The license key field is required.","errors":{"license_key":["The license key field is required."]}}`. **This body has no `valid` and no `error`.** Client code that reads `body.error` gets nothing.

Important difference: a past-due subscription blocks **activate** but not **validate**, according to the docs. A service that locks out past-due customers on validate is stricter than LS.

### Rules found only in LS's migration prompt
LS publishes a long prompt for coding agents that states behaviour its API pages leave out. Doc: https://docs.lemonsqueezy.com/migration/digital-fulfillment
- Keys match case-insensitively.
- `activation_limit` of `null` **or `0`** means unlimited (also on https://docs.lemonsqueezy.com/api/license-keys/the-license-key-object ).
- `validate` and `deactivate` fail if the key or instance is not found, or if the key is disabled or expired.
- 404 bodies hold only the flag and `error`.
- Any browser origin is allowed. Observed too: `access-control-allow-origin: *`.
- LS issues one key per line item. A one-time key expires after the variant's license length. A subscription key has no expiry of its own.
- Full refund of the first payment: activations are deleted and the key expires. Dispute: key disabled, then enabled again unless the dispute is lost. Refund of a renewal: no change.

### Rate limits
- License API: 60 requests a minute. Doc. The page does not say whether that is per IP address or per key. **Not confirmed.**
- Observed response header on the License API: `x-ratelimit-limit: 300`. This disagrees with the docs. Plan for 60.
- Main API: 300 calls a minute, then HTTP 429. Headers `X-Ratelimit-Limit` and `X-Ratelimit-Remaining`. Doc: https://docs.lemonsqueezy.com/api

### Seller duty that must survive the move
LS tells sellers to compare `store_id`, `product_id` and/or `variant_id` from the response with their own hard-coded values, because a key from another LS product also validates. Doc: https://docs.lemonsqueezy.com/guides/tutorials/license-keys . Shipped apps may therefore reject your replacement if `meta` holds new IDs. **Return the original LS IDs.**

## 2. Exporting every key and activation

Main API. Needs `Authorization: Bearer {api_key}`, `Accept: application/vnd.api+json`, `Content-Type: application/vnd.api+json`. API keys last one year. Doc: https://docs.lemonsqueezy.com/api/getting-started/requests

| What | Call | Filters |
| - | - | - |
| Keys | `GET /v1/license-keys` | `store_id`, `order_id`, `order_item_id`, `product_id`, `status` |
| Activations | `GET /v1/license-key-instances` | `license_key_id` |
| One key | `GET /v1/license-keys/:id` | |

Docs: https://docs.lemonsqueezy.com/api/license-keys/list-all-license-keys , https://docs.lemonsqueezy.com/api/license-key-instances/list-all-license-key-instances

- **Full key text is readable**: attribute `key` is the full license key. Doc: https://docs.lemonsqueezy.com/api/license-keys/the-license-key-object
- Paging: `page[number]` and `page[size]`; default 10, maximum 100. Follow `links.next` until it is absent. Compare your row count with `meta.page.total`.
- Order is by `id`, newest first. New sales during an export shift the pages. Record by ID, and run the export again to catch rows that moved.
- `/v1/license-key-instances` works without a filter, so you can page through all activations at 100 per call instead of one call per key. The unfiltered request is the first example on the doc page.

Key attributes: `store_id`, `customer_id`, `order_id`, `order_item_id`, `product_id`, `user_name`, `user_email`, `key`, `key_short` (`XXXX-` plus the last 12 characters), `activation_limit`, `instances_count`, `disabled` (shown as `0`, not `false`, in the example), `status`, `status_formatted`, `expires_at`, `created_at`, `updated_at`.

Instance attributes: `license_key_id`, `identifier`, `name`, `created_at`, `updated_at`. Doc: https://docs.lemonsqueezy.com/api/license-key-instances/the-license-key-instance-object

Three traps:
1. **`identifier` is the activation ID, not `id`.** The numeric `id` is internal. `identifier` is the UUID the app stored as `instance_id`.
2. **Keys have no `variant_id`.** For a subscription key, take the subscription's current variant. Otherwise take the order item's. License settings live on the variant: `has_license_keys`, `license_activation_limit`, `is_license_limit_unlimited`, `license_length_value`, `license_length_unit`, `is_license_length_unlimited`. Doc: https://docs.lemonsqueezy.com/api/variants/the-variant-object
3. **The webhook does not carry activations.** `license_key_updated` fires on activation and deactivation, but instances are not in the payload. Re-fetch them. Doc: https://docs.lemonsqueezy.com/help/webhooks/event-types . LS retries a failed webhook only twice, after 5 and 25 seconds. Doc: https://docs.lemonsqueezy.com/help/webhooks/webhook-requests . So also run a scheduled re-export.

Update call, if you need it: `PATCH /v1/license-keys/:id` accepts `activation_limit`, `expires_at`, `disabled`. Doc: https://docs.lemonsqueezy.com/api/license-keys/update-license-key . The older tutorial says keys cannot be disabled by API; the endpoint page is newer. There is no documented call to create a key.

## 3. What happens after 31 March 2027

- License keys, files and links hosted on LS become inaccessible after 31 March 2027. Doc: https://docs.lemonsqueezy.com/migration/guide/faqs and https://docs.lemonsqueezy.com/migration/digital-fulfillment
- The License API is named once, inside the LS coding-agent prompt: it says everything hosted on LS, including its License API, becomes inaccessible after that date. Doc: https://docs.lemonsqueezy.com/migration/digital-fulfillment
- **No separate end date for read or validate access is given.** We did not find one on the migration page, FAQ, license API page or API changelog. Creem's guide also says LS has not said whether the License API keeps answering: https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md . Treat 31 March 2027 as the last day for reads, exports and validation.
- **Not confirmed:** what an old app will receive after that date. It could be a 404, 410, 5xx, an HTML page, or no connection. This matters, because many apps treat 404 as "bad key".
- Nothing redirects automatically. Doc: https://docs.lemonsqueezy.com/migration

**A customer can break before 31 March.** LS ends its own copy of a subscription when it moves. The `subscription_migrated` event usually shows status `expired` because LS stopped billing, not because the customer cancelled (Doc: digital-fulfillment page). LS also says a key becomes `expired` when its subscription expires (Doc: https://docs.lemonsqueezy.com/help/licensing/license-keys-subscriptions ). Put together, an old app that still asks LS may be told `expired` soon after that customer's subscription moves. This is an **inference**; LS does not state what happens to the LS-side key at migration. Two rules follow:
- Release the app update before moving any subscription. Polar gives the same order for its own migration: https://polar.sh/docs/migrate-lemon-squeezy.md
- Take your trusted export **before** the first subscription moves, and never copy `expired` from LS onto a key whose subscription you moved.

## 4. Replacement options

### Import summary
| Option | Existing key text | Existing activations | App can call it without a secret | Price seen |
| - | - | - | - | - |
| Own service (section 5) | Yes | Yes, same ID | Yes | Your hosting |
| Polar | Yes, through its assisted LS migration only | **Yes, same ID** | Yes, `/v1/customer-portal/...` | Starter 5% + 50¢, no monthly fee |
| Creem | Yes | **Docs conflict** (below) | Yes, after a per-product switch | 3.9% + 40¢ |
| Dodo Payments | Yes, `POST /license_keys` or CLI | **No**, devices activate again | Yes | 4% + 40¢, with add-ons |
| Keygen Cloud | Yes, set `key` | Yes, as machines (you script it) | Yes | Free to 100 active licensed users; paid tiers after |
| Keygen CE (self-hosted) | Yes | Yes, as machines | Yes | Free software; you run it |
| Freemius | Yes, `license_key` + `source: 11` | **No**, starts at zero | Yes | 3.8% + 50¢ plus gateway fees |
| Cryptlex | Yes, custom `key` | Not confirmed | Through its client library | From $100 a month |
| Gumroad | **No**, stated | No | Yes | 10% + 50¢ |
| Unkey | Yes, as SHA-256 hashes | No such idea | **No**, root key needed | Not checked |
| Paddle | No license keys | | | |
| Stripe Managed Payments | No license keys | | | |

Price sources: https://polar.sh/docs/merchant-of-record/fees.md , https://www.creem.io/pricing , https://dodopayments.com/pricing , https://keygen.sh/pricing/ , https://freemius.com/help/documentation/migration/migrating-from-lemon-squeezy-to-freemius.md , https://cryptlex.com/pricing , https://gumroad.com/pricing . Extra charges apply in places; check each page.

No license keys: Paddle says keys, files and affiliates are not part of Paddle (https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md). Stripe Managed Payments does not manage license keys (https://docs.lemonsqueezy.com/migration/guide/faqs and https://docs.lemonsqueezy.com/migration/comparison).

### Polar
Docs: https://polar.sh/docs/migrate-lemon-squeezy.md , https://polar.sh/docs/features/benefits/validate-license-keys.md , https://polar.sh/docs/features/benefits/license-keys.md

- Public: `POST https://api.polar.sh/v1/customer-portal/license-keys/validate`, `/activate`, `/deactivate`. JSON body, no token.
- Server: `POST /v1/license-keys/validate`, `/activate`, `/deactivate`, with a token that has `license_keys:write`.
- validate body: `key`, `organization_id` required; `activation_id`, `benefit_id`, `customer_id`, `conditions`, `increment_usage` optional.
- activate body: `key`, `organization_id`, `label` required; `conditions`, `meta` optional.
- deactivate body: `key`, `organization_id`, `activation_id`. Answers `204` with no body.
- Limit on the public three: 3 requests a second. The page does not say per what. Doc: https://polar.sh/docs/api-reference/2026-04/introduction.md . If your own server sits in front, use the server endpoints instead (500 a minute).

| Lemon Squeezy | Polar |
| - | - |
| `license_key` (request) | `key`, plus `organization_id` |
| `instance_name` | `label` |
| `instance_id` / `instance.id` | `activation_id` / the activation's `id` |
| `valid: true` | HTTP `200` |
| `valid: false` | HTTP `404`; reason in `detail` |
| `license_key.status` | `status`: `granted`, `disabled`, `revoked`. No `inactive`. Expiry is not a status |
| `license_key.activation_limit` | `limit_activations` |
| `license_key.activation_usage` | no direct count. `usage` is a different thing (quota) |
| `license_key.expires_at` | `expires_at`; empty for subscription keys, which are revoked instead |
| `meta.product_id` | `benefit_id` |
| `meta.customer_id`, `customer_email` | `customer_id`, `customer` |
| 400 limit reached | `403` |

What does not come across (Doc, migration page):
- Past buyers whose key is disabled or expired get no Polar key.
- A customer who bought the same product more than once keeps only one key.
- Keys with unlimited activations: existing devices work, but Polar does not activate new ones. Validate those keys without a device ID.
- Devices activated on LS after the key moved must activate again.
- An activation whose ID is not a standard UUID does not carry over.
- Subscribers' keys arrive when their subscription switches; one-time buyers' keys arrive when you set up benefits. During the gap the app must check both.

Overlap rule from Polar: ask Polar first. `404` with `License key is no longer active.` or `License key has expired.` is final. `404` with `Not found` means ask LS. Anything else is an outage.

Note: Polar's general migration skill says license keys cannot be imported from other providers. The LS import is a special assisted flow. Doc: https://raw.githubusercontent.com/polarsource/agent-toolkit/main/skills/polar-migration/SKILL.md

### Creem
Docs: https://docs.creem.io/features/addons/licenses.md , https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md , https://creem.io/MIGRATE-LEMONSQUEEZY.md

- Public: `POST https://api.creem.io/v1/client/licenses/activate|validate|deactivate`. Works only for products where "Let apps check keys without an API key" is on. It is off by default, also on imported products. While off, every key answers `404`.
- Server: `POST /v1/licenses/activate|validate|deactivate` with `x-api-key`.
- Bodies: `key` with `instance_name` or `instance_id`.
- Import: `POST /v1/licenses` with `key`, `customer_id`, `product_id`, `subscription_id`, `activation_limit`, `expires_at`, `disabled`, `source: {provider, reference}`, `activations: [{instance_id, name, created_at}]`.

**The docs disagree about activations.** The agent file (`MIGRATE-LEMONSQUEEZY.md`) says activations import with their LS `identifier` unchanged. The migration page (https://docs.creem.io/getting-started/migrate/lemon-squeezy.md ) says keys import **without** activations and each device activates once. The agent file also lists errors `license_key_import_disabled` and `license_key_activation_import_disabled`, so import may be switched on per store. Ask Creem in writing before relying on it. That import runs in test mode first; import to live is done later.

| Lemon Squeezy | Creem |
| - | - |
| `license_key` | `key` |
| `valid` | **no such field.** Validate answers `200` even for a dead key |
| `license_key.status` | `status`: `active`, `inactive`, `expired`, `disabled` |
| `activation_usage` | `activation` |
| `activation_limit`, `expires_at`, `created_at` | same names, top level |
| `instance.id`, `instance.name` | same, plus `instance.status`: `active` or `deactivated` |
| `meta.store_id`, `product_id` | `store_id` (public calls only), `product_id`, top level |
| `meta.customer_email` | not returned to apps |
| `error` | `message`, an **array** |

Check three fields: `status`, `instance.status`, `product_id`. A public lookup can find a key from another seller's store.

### Dodo Payments
Docs: https://docs.dodopayments.com/features/license-keys.md , https://docs.dodopayments.com/api-reference/licenses/create-license-key.md , https://docs.dodopayments.com/migrate-to-dodo.md

- Public: `POST https://live.dodopayments.com/licenses/activate|validate|deactivate`. Test host `https://test.dodopayments.com`. Without an API key: 20 requests a second and 100 a minute per IP (https://docs.dodopayments.com/api-reference/introduction.md).
- activate: `license_key`, `name`. Answers `201` with `id` (starts `lki_`), `license_key_id`, `product.product_id`, `customer`. Errors: `403` inactive, `404` not found, `422` limit reached.
- validate: `license_key`, optional `license_key_instance_id`. Answers **only** `{"valid": true}` or false.
- deactivate: `license_key`, `license_key_instance_id`.
- Import: `POST /license_keys` with `key`, `customer_id`, `product_id`; optional `activations_limit`, `expires_at`, `external_license_id`, `subscription_id`. `409` if the key exists. `subscription_id` and `expires_at` cannot be sent together.
- CLI: `dodo-migrate lemonsqueezy`. Disabled and expired keys are skipped unless you pass `--include-inactive-licenses`. Activations do not move. Products and customers must move in the same run.

| Lemon Squeezy | Dodo |
| - | - |
| `instance_name` | `name` |
| `instance_id` | `license_key_instance_id` |
| `valid` | `valid` |
| status, expiry, limit, usage, `meta` on validate | **nothing returned**. Save the product ID at activation time |

### Keygen (cloud and self-hosted)
Docs: https://keygen.sh/docs/api/licenses/ , https://keygen.sh/docs/api/machines/ , https://keygen.sh/docs/self-hosting/

- Import a key: `POST https://api.keygen.sh/v1/accounts/<account>/licenses` with `data.attributes.key` (at least 8 characters, cannot be changed later), `expiry`, `maxMachines`, `suspended`, `metadata`, and a `policy` relationship.
- Import an activation: `POST /v1/accounts/<account>/machines` with `data.attributes.fingerprint` set to the LS `identifier`, `name`, and a `license` relationship. Fingerprints can be any text unique within the license.
- Validate: `POST /v1/accounts/<account>/licenses/actions/validate-key` with `{"meta":{"key":"...","scope":{"fingerprint":"..."}}}`. No token in the documented example.
- Activate from the app: the same `machines` call with `Authorization: License <key>`; the policy must allow license authentication (https://keygen.sh/docs/api/authentication/).

| Lemon Squeezy | Keygen |
| - | - |
| `valid` | `meta.valid` |
| `error` | `meta.code` + `meta.detail`. Codes include `VALID`, `NOT_FOUND`, `SUSPENDED`, `EXPIRED`, `NO_MACHINE`, `NO_MACHINES`, `TOO_MANY_MACHINES`, `FINGERPRINT_SCOPE_MISMATCH` |
| `license_key.key`, `expires_at` | `data.attributes.key`, `expiry` |
| `activation_limit` | `data.attributes.maxMachines` |
| `activation_usage` | `data.relationships.machines.meta.count` |
| `disabled` | `suspended` |
| `status` | `status` exists but is **activity**, not validity. Do not use it to allow access |
| `meta.*` IDs | put in `metadata` yourself |

Independent test (third party, not official): a synthetic set of 8 LS-shaped keys and 11 activations imported into Keygen CE, all kept. The same key in capitals returned `NOT_FOUND`, because Keygen matched exactly and LS does not. https://devtoolpicks.com/blog/lemon-squeezy-license-keys-migration-tested . Lowercase keys at import and in the app.

Price: Dev tier is free up to 100 active licensed users with a hard stop (HTTP 402). Paid tier amounts load by script and were not readable by us; the third-party test above reports 299 USD a month at 10,000. Pointing your own domain at Keygen Cloud costs $995 a year per domain (pricing page). Keygen CE needs Docker, Postgres, Redis and a TLS proxy.

### Freemius
Docs: https://freemius.com/help/documentation/migration/migrating-from-lemon-squeezy-to-freemius.md , https://freemius.com/help/documentation/migration/self-service-migration.md , https://freemius.com/help/api/plans/create-license.md , https://freemius.com/help/api/licenses/activate.md

- Import: `POST https://api.freemius.com/v1/products/{product_id}/plans/{plan_id}/pricing/{pricing_id}/licenses.json` with `license_key`, `email`, `expires_at`, `source` (`11` is Lemon Squeezy), `send_email: false`. Send `expires_at` **without** `period`, or `period` wins.
- Imported licenses start with zero activations, and take their limit from the pricing option, not from the key.
- Activate: `POST /v1/products/{product_id}/licenses/activate.json` with `uid` (exactly 32 characters, made by you) and `license_key`. No auth header. Error codes in `error.code`: `license_expired`, `invalid_license_key`, `license_utilized`, `license_activated`, `license_error`.
- Deactivate: `POST /v1/products/{product_id}/licenses/deactivate.json`. Later checks: `GET /v1/products/{product_id}/installs/{install_id}/license.json`, by install, not by key.
- A UUID v4 key has its hyphens removed in storage. Send the original text anyway.
- There is no direct equivalent of `instance_id`: an LS UUID has 36 characters with hyphens and 32 without. Whether a hyphen-free LS ID is accepted as `uid` is **not confirmed**.

### Gumroad
`POST https://api.gumroad.com/v2/licenses/verify` with `product_id`, `license_key`, `increment_uses_count` (default true). Counts uses, has no device IDs. The help page says there is no way to import license keys. Doc: https://gumroad.com/help/article/76-license-keys

### Cryptlex
Licenses can be created through its web API with your own `key` value. Doc: https://cryptlex.com/docs/license-management/license-templates . Its API reference did not load for us, so import of activations and exact fields are **not confirmed**. It uses its own client library, so expect a larger app change.

### Unkey
Built for API keys, not devices. `POST https://api.unkey.com/v2/keys.migrateKeys` imports base64 SHA-256 hashes of existing keys; support must first issue a `migrationId`. Verification needs a root key, so it can only sit behind your own server, and you would still build activations. Doc: https://www.unkey.com/docs/api-management/keys/migrating-keys.md . Relevant only as storage behind section 5.

## 5. The self-owned service: smallest correct design

LS says that if your API matches the License API, the software only needs a new base URL. Doc: https://docs.lemonsqueezy.com/migration/digital-fulfillment

LS's own agent prompt already builds a version of this for Stripe plus Supabase. Our guide should add what that prompt leaves out: the app-side change and grace period, customers on old versions, hashing keys at rest, offline tokens, destinations other than Stripe, and a shutdown rehearsal.

### Tables (Postgres)
The SQL and the activation function below were run on 27 December 2026 on an in-process Postgres (PGlite) with one connection. The limit, unknown-key and capital-letters cases passed. **Behaviour with two connections at once was not tested here**; see test 8.

```sql
CREATE TABLE license_keys (
  id                  bigint PRIMARY KEY,          -- keep the LS id for imported keys
  key_hash            bytea NOT NULL UNIQUE,       -- HMAC-SHA-256 of the normalised key
  key_short           text  NOT NULL,              -- 'XXXX-' + last 12 characters, as LS does
  activation_limit    integer,                     -- NULL or 0 = unlimited
  disabled            boolean NOT NULL DEFAULT false,
  expires_at          timestamptz,
  created_at          timestamptz NOT NULL,
  source              text NOT NULL DEFAULT 'lemonsqueezy', -- who owns the truth for this key
  subscription_status text,                        -- NULL for one-time purchases
  store_id bigint NOT NULL, order_id bigint, order_item_id bigint,
  product_id bigint, product_name text, variant_id bigint, variant_name text,
  customer_id bigint, customer_name text, customer_email text
);
CREATE TABLE license_key_instances (
  identifier     text PRIMARY KEY,                 -- the instance_id saved in the app
  license_key_id bigint NOT NULL REFERENCES license_keys(id),
  name           text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  source         text NOT NULL DEFAULT 'own'       -- 'lemonsqueezy' or 'own'
);
CREATE INDEX ON license_key_instances (license_key_id);
```

- `identifier` is `text`, not `uuid`, on purpose. A malformed ID then gives a clean 404 instead of a database error.
- New keys sold elsewhere need IDs that cannot collide with imported LS IDs. Start your own sequence far above the highest imported ID.
- Do not store `status`. Work it out on each request: `disabled`, else `expired` if `expires_at` has passed, else `active` if it has activations, else `inactive`. LS does not document the order when a key is both disabled and expired. **Not confirmed**; test with a real key.
- Do not store a usage counter. Count the rows, so it cannot drift.

### Endpoint behaviour
`POST /v1/licenses/activate`, `/validate`, `/deactivate`. Accept form-encoded **and** JSON. No auth. Allow any origin. Return the bodies and codes in section 1 exactly.

| Step | activate | validate | deactivate |
| - | - | - | - |
| Field missing | 422 | 422 | 422 |
| Key unknown | 404, flag + `error` only | same | same |
| `instance_id` not on this key | n/a | 404 if one was sent | 404 |
| Disabled / expired | 400 | 400 | 400 |
| Subscription `past_due`, `unpaid`, `incomplete`, `incomplete_expired` | 400 | **no error** | no error |
| Limit reached | 400 | no error | no error |
| Success | 200, new `instance` | 200, `instance` or `null` | 200, no `instance` key |

- Look up the instance by identifier **and** license key. Otherwise one customer's ID validates with another customer's key.
- `license_key.id` and all `meta` IDs must be numbers, not text. Postgres drivers often return `bigint` as text; convert it.
- Dates: `to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')` gives the LS format. Tested.
- `meta.customer_email` goes to anyone who holds the key. LS does this. Keep it only if your shipped app reads it.

### The activation limit must be atomic
Two requests that both count "1 of 2 used" will both insert. Lock the key's row first, then count, then insert, in one transaction:

```js
await db.transaction(async tx => {
  const [row] = (await tx.query(
    `SELECT *, (expires_at IS NOT NULL AND expires_at <= now()) AS is_expired
       FROM license_keys WHERE key_hash = $1 FOR UPDATE`, [hash(key)])).rows;
  if (!row)            return fail(404, 'license_key not found.');
  if (row.disabled)    return fail(400, 'This license key is disabled.');
  if (row.is_expired)  return fail(400, 'This license key is expired.');
  if (['past_due','unpaid','incomplete','incomplete_expired'].includes(row.subscription_status))
    return fail(400, "This license key's subscription is not active.");
  const used = (await tx.query(
    `SELECT count(*)::int AS n FROM license_key_instances WHERE license_key_id = $1`, [row.id])).rows[0].n;
  if (row.activation_limit && used >= row.activation_limit)   // null and 0 both mean unlimited
    return fail(400, 'This license key has reached the activation limit.');
  await tx.query(`INSERT INTO license_key_instances (identifier, license_key_id, name)
                  VALUES ($1, $2, $3)`, [crypto.randomUUID(), row.id, instanceName]);
});
```

Why it works: a second `SELECT ... FOR UPDATE` on the same row waits until the first transaction ends. Doc: https://www.postgresql.org/docs/current/transaction-iso.html . The count must be a **separate statement after** the lock, at the default isolation level. A single `INSERT ... SELECT` with the count inside it is not safe on its own.

If an imported key already has more activations than its limit, keep them all. Refuse only new ones.

### Hashing keys at rest
```js
const normalise = k => k.trim().toLowerCase();            // LS matches case-insensitively
const hash = k => createHmac('sha256', process.env.LICENSE_KEY_PEPPER).update(normalise(k)).digest();
```
- A fast hash is acceptable because LS keys are random UUIDs, not passwords. If you issue short or guessable keys, this is not true.
- Use one fixed secret, not a random salt per row. A per-row salt makes lookup by key impossible.
- Keep the secret outside the database, and back it up. If you lose it, every key stops matching.
- Consequences to accept **before** deleting the plain text:
  - Support can no longer read a customer's key. Keep `key_short` so staff can match the last 12 characters.
  - A portal cannot show the key again, and you cannot re-send it. LS's own advice is a portal where customers see their keys. To keep that, store a second copy encrypted (for example AES-256-GCM) with a key held elsewhere, or offer "issue a new key".
  - A later move needs the plain text. Polar, Creem, Dodo, Freemius and Keygen all import text, not hashes. Keep one encrypted offline export.
  - `license_key.key` in responses must be the text from the request, because the database no longer has it.
- Never write the key to logs, error reports or URLs.
- Check before import that no two keys become equal after lowercasing.

### Rate limiting
- Limit by IP address and by key hash. LS documents 60 a minute.
- Answer `429` with `Retry-After`, and make the app treat 429 as "unavailable", never "invalid".
- Offices share one IP address. Set the IP limit well above the per-key limit.
- If your service forwards to LS during the overlap, **all your customers now share your server's IP address** at LS. If the 60 a minute is per IP (not confirmed), a busy app can hit it. Answer from imported data first and ask LS only for keys you do not have.

### Signed offline tokens (Ed25519)
On each good activate or validate, also return a short signed token. Unknown extra fields should not break old apps, but a strict parser could reject them, so send it only to app versions that ask for it.

```js
// server: privateKey never leaves the server
const b64 = x => Buffer.from(x).toString('base64url');
const mint = claims => { const p = b64(JSON.stringify(claims));
  return p + '.' + crypto.sign(null, Buffer.from(p), privateKey).toString('base64url'); };
// claims: { v:1, kid:'k1', license_key_id, instance_id, product_id, variant_id, iat, exp }

// app: publicKey is built in
const [p, s] = token.split('.');
if (!crypto.verify(null, Buffer.from(p), publicKey, Buffer.from(s, 'base64url'))) reject();
```
Tested in Node: good token passes; wrong device, past `exp` and a changed payload all fail. Node API: https://nodejs.org/api/crypto.md

- Verify the signature **before** reading the contents.
- `kid` names the signing key. Build two public keys into the app from day one so you can change keys later.
- `exp` is the offline limit, not the license expiry. A refunded key keeps working offline until `exp`. Shorter is stricter; longer is kinder.
- Keep the last seen server time, so moving the computer clock back does not extend the token.
- Keygen offers the same idea ready-made as signed license files: https://keygen.sh/docs/choosing-a-licensing-model/offline-licenses/

### Keeping it in sync until the end
1. Subscribe to `license_key_created` and `license_key_updated`. On each, re-fetch that key's instances and merge by `identifier`.
2. Remove an LS activation only if it came from LS and LS no longer lists it. Never remove one your service made.
3. Re-export everything once a day.
4. Give every key one owner (`source`). Once a key's subscription moves, ignore LS updates for it.
5. Lock writes from LS and take a last encrypted export before 31 March 2027.

## 6. Apps already on customers' machines

### What does not work
- Redirecting `api.lemonsqueezy.com`. It is not your domain, and LS says nothing redirects automatically.
- Editing a customer's hosts file or running a local proxy. The connection is HTTPS, so your server cannot present a valid certificate for that name.
- Emailing customers a new key. The old program still asks the old address.
- Waiting for a possible extension. LS says there will be none.

### What works
1. **Release now, to your own domain.** The first version may be a thin service that forwards to LS. This removes the hurry from the provider choice. The Koel project answered the same problem by saying its next version uses its own license proxy: https://github.com/koel/koel/issues/2649
2. **Keep the saved values.** The update must read the existing stored key and `instance_id`. Do not ask the customer to type the key again, and do not call activate on update. Call validate with the saved ID.
3. **Overlap order.** Ask your service first. Ask LS only if your service answers 404 `license_key not found.`. Never ask LS after "disabled" or "expired": a key refunded in the new place can still look good at LS. Polar and Creem both give this rule. Put an end date on the LS fallback inside the app.
4. **Update must not depend on the license.** Check that your updater runs before the license screen, and does not need a valid key.

### Grace period: when to allow and when to block
| Answer | Meaning | App does |
| - | - | - |
| 200 and `valid: true` | good | allow; save time and token |
| 400 "disabled" or "expired" from **your** service | clear no | block, with a renew link |
| 404 from **your** service, not found at LS either | clear no | block, with a support link |
| Timeout, DNS failure, TLS error, 429, 5xx, HTML instead of JSON, JSON without `valid` | no information | allow on the last good answer until the grace period ends; show a small notice |
| Any error from `api.lemonsqueezy.com` after 31 March 2027 | no information | never block on it |

- "Allow on outage" applies only where there was once a good answer. A first activation still needs a real yes.
- Suggested grace: 14 to 30 days. This is our judgement, not a vendor rule. Creem suggests a few days for outages: https://docs.creem.io/features/addons/licenses.md
- Failing closed on outages hurts paying customers. Failing open forever lets anyone block the address and keep access. A signed token with an end date is the middle path.
- Perpetual licenses: consider turning to a long or no re-check. The customer already paid in full.

### Update channels
| Channel | Useful feature | Watch for |
| - | - | - |
| Sparkle (macOS) | `<sparkle:criticalUpdate>` is shown sooner and cannot be skipped; a version can be given so only older copies see it as critical. https://sparkle-project.org/documentation/publishing/ | `sparkle:minimumAutoupdateVersion` can hold old copies back from the fix |
| electron-updater | Your own feed; staged rollouts. https://www.electron.build/docs/features/auto-update | We found no built-in "forced" setting. Add your own minimum-version check. Do not leave a partial `stagingPercentage` on this release |
| WordPress, outside wordpress.org | `Update URI` header with the `update_plugins_{$hostname}` filter (WordPress 5.8+), including an `autoupdate` value. https://developer.wordpress.org/reference/hooks/update_plugins_hostname/ | **LS's own updater example validates the key through LS and downloads the zip from an LS link**: https://github.com/Make-Lemonade/lemonsqueezy-wp-updater-example . If you copied it, your updates stop when LS stops. Move the update server first |
| App with no updater | Email, website notice, in-app message if you have one | Slowest. Start first |

Measure it: log the app version on every call to your service, and compare the devices seen there with the number of exported activations. The gap is the group still at risk.

If your installers are LS files, host them elsewhere too. They become inaccessible on the same date.

## 7. Common mistakes, with evidence

| Mistake | Result | Evidence |
| - | - | - |
| A network error is treated as a bad license | Paying customers cannot use the product | Koel: a 10-second timeout to the LS validate address broke requests for a valid perpetual license. https://github.com/koel/koel/issues/2649 |
| Calling activate again instead of validate | One machine uses up several activations | https://github.com/Make-Lemonade/lemonsqueezy-wp/issues/22 ; Creem also warns that every activate call makes a new instance, even with the same name |
| Paid license fails after a restart | Customer must deactivate and activate by hand | https://github.com/yuezk/GlobalProtect-openconnect/issues/358 (cause not stated) |
| Keys matched exactly by letter case | Keys typed in capitals fail | LS prompt says LS ignores case; third-party Keygen test got `NOT_FOUND` |
| Importing numeric `id` instead of `identifier` | Every installed app gets `instance_id not found.` | LS instance object page; Creem's agent file gives the same warning |
| `0` treated as "no activations allowed" | Unlimited customers are blocked | LS key object page: `null` or `0` means unlimited |
| `inactive` treated as invalid | New buyers are blocked | LS status list |
| No product check | A key from another product or seller unlocks yours | LS tutorial; Creem licenses page |
| New product IDs in `meta` | Old apps with built-in ID checks reject good keys | LS tutorial tells sellers to hard-code the IDs |
| Asking LS after a clear "no" | Refunded keys work again | Polar and Creem migration pages |
| Acting on `subscription_expired` during a move | Good customers are locked out | LS digital-fulfillment page; Polar and Freemius pages |
| Turning on Creem's public check late | All keys answer 404 | Creem technical guide |
| Import skips disabled or expired keys unnoticed | Customers who renew later have no key | Dodo CLI default; Polar past-buyer rule |
| Webhook alone used for activations | Lost devices | LS event page: instances are not in the payload |

We found no public report of a real store finishing this move with live customers. The one public import test used made-up data.

## 8. Tests that prove the move worked

Run them against the new service, with real exported keys, before the switch.

**Data**
1. Row counts equal `meta.page.total` for keys and for instances, per store. Run the export twice; the second run adds only new rows.
2. For every key: limit, disabled flag, expiry and number of instances match LS. List every difference.
3. No two keys become equal after trimming and lowercasing.

**Same answers as LS** (send the same request to both and compare JSON, code and value types)
4. Active key with its **old** `instance_id`: 200, `valid: true`, same `instance.id`.
5. Active key, no `instance_id`: `"instance": null`. Never-activated key: valid, `inactive`.
6. Disabled key, expired key, unknown key, another customer's `instance_id`, missing field: same code and same text as section 1.
7. Key in capitals with a space at the end: valid.

Send activate and deactivate comparisons only with your own test key. They change real data. LS test mode can create test keys.

**Limits**
8. Key with one place left, 20 activate calls at the same moment over separate connections: exactly one succeeds.
9. Limit `null` and limit `0`: many activations succeed.
10. Deactivate, then activate: the place is free again; the old `instance_id` gives 404.
11. Imported key already over its limit: old devices still validate; a new one is refused.

**The app**
12. Install the **old** version, activate it on LS, then update. It opens with no key prompt, and `activation_usage` does not rise.
13. Shutdown rehearsal: block `api.lemonsqueezy.com` on a test machine, then try the new version. Repeat with 404, 410, 500, an HTML page and a 30-second delay. Nobody with a good license is blocked.
14. Do the same with the **old** version and write down what customers will see. That is your support plan.
15. Take your own service offline: the app opens until the grace period ends, then explains why it stopped. Change the clock back: the grace period does not grow.
16. Changed token, token from another device, token signed with an old key: rejected, rejected, handled as planned.

**Life cycle**
17. Renewal keeps the key good. Cancel, full refund, dispute opened and dispute won each change it as in section 1.
18. Send every webhook twice and in the wrong order: one key, one email.
19. Simulated `subscription_migrated` whose LS status says `expired`: the key stays good, and later LS updates are ignored.
20. A new purchase from the new checkout gets a key that activates in the shipped app.

**Done when** all pass, every key is exported and stored encrypted, and requests to your service come from nearly all known devices.

## 9. Not confirmed
- What `api.lemonsqueezy.com` will answer after 31 March 2027, and whether validation or exports get any extra time.
- Whether an LS key turns `expired` as soon as its subscription moves away.
- Whether the License API limit is per IP address or per key, and whether it is 60 (docs) or 300 (header).
- Whether Creem imports activations into a live store. Its two pages disagree.
- What LS returns when a key is both disabled and expired, and whether 400 bodies for those cases include `license_key` and `meta` on validate and deactivate.
- Cryptlex activation import; Freemius accepting LS IDs as `uid`; Keygen Cloud paid prices from its own page.
- Our activation code with real parallel connections (test 8).
- Legal point, not researched: how long you may keep customer names and emails from the export.
