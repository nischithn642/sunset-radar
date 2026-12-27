# Non-AI developer API, SDK and SaaS shutdowns (as of 27 December 2026)

How to read this file:

- "Official, opened" means the vendor page was downloaded and its text was read on 27 December 2026.
- "Pointer only" means the date came from a tracker or a search summary. Do not publish it before opening the vendor page.
- Day counts are from 27 December 2026.
- Wording is paraphrased. Use the links for the exact text.

## What is ending, when, and what breaks?

### Takeaway

Lemon Squeezy is the best fit. It stops processing all payments on 31 March 2027 (94 days away), offers no extensions, and tells ineligible stores to find another provider. Its successor also lacks license keys, file delivery, storefronts, affiliates and PayPal, so even eligible stores must change code.

### Cited Findings

**1. Lemon Squeezy (payments, merchant of record). FUTURE: 31 March 2027. Official, opened.**

- It stops processing transactions, including subscription renewals, on 31 March 2027. All stores must leave by then, and no extensions will be given. — [Lemon Squeezy migration guide](https://docs.lemonsqueezy.com/migration)
- The home page banner gives the same date and says new sign-ups are closed. — [Lemon Squeezy](https://www.lemonsqueezy.com/)
- New store sign-ups closed on 16 November 2026. Migration tooling was planned for 2 December 2026. The vendor's recommended latest start is mid-January 2027, because the process can take up to 8 weeks. — [Lemon Squeezy migration guide](https://docs.lemonsqueezy.com/migration)
- The recommended successor is Stripe Managed Payments. It does not include storefronts, delivery of files or license keys, affiliates, or PayPal. Checkout overlays and custom checkouts need updating. — [Lemon Squeezy migration guide](https://docs.lemonsqueezy.com/migration)
- Existing checkout links, API calls and webhooks do not redirect automatically. PayPal-funded subscriptions cannot migrate. — [Lemon Squeezy migration guide](https://docs.lemonsqueezy.com/migration)
- Stores in countries Managed Payments does not support cannot be moved. They must export their data and pick another provider. — [Lemon Squeezy](https://www.lemonsqueezy.com/)
- Managed Payments lists 37 supported business locations: US, Canada, 31 in Europe, plus Australia, Hong Kong, Japan and Singapore. India, Brazil and Turkey are not on the list. Connect platforms are not supported. — [Stripe eligibility page](https://docs.stripe.com/payments/managed-payments/eligibility.md)

**2. Google Custom Search JSON API. FUTURE: 1 January 2027 (5 days). Official, opened.**

- The API is closed to new customers. Existing customers have until 1 January 2027 to move. — [Google Custom Search overview](https://developers.google.com/custom-search/v1/overview)
- Google points to Vertex AI Search for searching up to 50 domains. For full web search it only offers a contact form. — [Google Custom Search overview](https://developers.google.com/custom-search/v1/overview)
- By the time the project ships this date will be past, so the angle becomes "already broken" rather than "about to break".

**3. Opsgenie (on-call and alerting). FUTURE: 5 April 2027 (99 days). Official, opened.**

- Atlassian ends support on 5 April 2027. Access is shut off and unmigrated data is deleted. Sales ended on 4 June 2025. — [Atlassian blog, 3 March 2025](https://www.atlassian.com/blog/company-news/evolution-of-it-operations)
- For customers who move to Jira Service Management, the alert, heartbeat and integration-event APIs keep working. Only configuration APIs stop. — [Atlassian support](https://support.atlassian.com/opsgenie/docs/what-happens-when-opsgenie-is-turned-off/)
- An Atlassian support engineer also said the Alert API endpoints will continue and end systems do not need changing, while configuration endpoints must move to the Jira Service Management ops API. — [Atlassian Community](https://community.atlassian.com/forums/discussion/3313548/good-news-for-the-future-of-api-opsgenie-com-and-api-eu-opsgenie-com)
- This is a serious weakness: a repo that calls `api.opsgenie.com` to send alerts may need no code change.

**4. Deno Deploy (hosting, plus Deno KV). FUTURE: April 2027, no exact day published. Official, opened.**

- On 9 October 2026 Deno said its team is joining Cloudflare. Deno Deploy runs for six more months and then shuts down. Paying customers get help moving to Cloudflare Workers. — [Deno blog](https://deno.com/blog/cloudflare)
- Deno's docs say Deploy will be sunset in April 2027. — [Deno Deploy docs](https://docs.deno.com/deploy/)
- The Deno runtime gets one more year of monthly releases. After that the team ends its development, though it stays open source. — [Deno blog](https://deno.com/blog/cloudflare)

**5. Instant Cloud (InstantDB, realtime database). FUTURE: 31 August 2027 (247 days). Official, opened.**

- The Instant team is joining OpenAI. All cloud apps shut down on 31 August 2027. Backups stay until 31 August 2028. New signups are closed. — [Instant essay](https://www.instantdb.com/essays/instant_team_joins_openai)
- The product is open source and there is a self-hosting guide, so a vendor switch is not strictly required. — [Instant essay](https://www.instantdb.com/essays/instant_team_joins_openai)

**6. Gadget (full-stack platform, mostly Shopify apps). FUTURE: 31 March 2027 (94 days). Official, opened.**

- The platform stays up until 31 March 2027. No new apps can be started. Support runs until the end of 2026. — [Gadget blog, 9 November 2026](https://gadget.dev/blog/gadget-wind-down)
- Gadget promised migration guides to other platforms and named no successor in the post. — [Gadget blog](https://gadget.dev/blog/gadget-wind-down)

**7. Smartlook (session replay). FUTURE: 30 September 2027 (277 days). Official, opened.**

- Paid plans end by 31 August 2027. The platform is decommissioned and data deleted on 30 September 2027. The suggested path is Splunk's Digital Experience Analytics, and historical data will not be moved. — [Smartlook](https://www.smartlook.com/)

**8. Reddit public Data API. FUTURE: from 12 January 2027, then March 2027 (no exact day). Official, opened.**

- From 12 January 2027 Reddit starts removing access for unregistered apps. Remaining public API access ends in March 2027. — [Reddit app registration](https://developers.reddit.com/app-registration)
- Reddit's own path is its Developer Platform. — [Reddit app registration](https://developers.reddit.com/app-registration). Inference: no other vendor sells the same data freely, so this is a platform cut-off, not a vendor switch.

**Checked and ranked lower**

- Twilio Notify. FUTURE: 31 October 2027. Twilio moved it from 31 January 2027 on 18 November 2026. Twilio offers its own replacements for SMS and push. Official, opened. — [Twilio changelog](https://www.twilio.com/en-us/changelog/twilio-notify-end-of-life-timing-update)
- Auth0 Hooks. FUTURE: 30 April 2027. Auth0 Rules: 31 January 2028. Both move to Auth0 Actions, so there is no vendor switch. Official, opened. — [Auth0 deprecations](https://auth0.com/docs/troubleshoot/product-lifecycle/deprecations-and-migrations.md)
- Firebase Extensions. FUTURE: 31 March 2027, but already installed extensions keep running, so little breaks. Official, opened. — [Firebase Extensions](https://firebase.google.com/docs/extensions)
- Stackify Retrace. FUTURE: 31 March 2027. SaaS-only, no access afterwards. The logger package is small (1,107 npm downloads a month). Official, opened. — [Stackify notice](https://docs.stackify.com/docs/stackify-end-of-life-customer-letter), [npm](https://api.npmjs.org/downloads/point/last-month/stackify-logger)
- LeanCloud (Chinese backend service). FUTURE: 12 January 2027. Official, opened. Likely a poor fit because its customer base is mainly in China (inference). — [LeanCloud export guide](https://docs.leancloud.cn/en/sdk/announcements/sunset-export/)
- Pipedream Workflows. PAST: deprecated effective 17 December 2026 after a security incident. Data is deleted on 30 April 2027. Pipedream Connect is not affected. A tracker still shows 31 March 2027, which the vendor page contradicts. Official, opened. — [Pipedream docs](https://pipedream.com/docs/workflows.md); contradicted by [AgentDeals tracker](https://agentdeals.dev/shutdowns)
- Amazon Pinpoint. PAST: 30 October 2026. SMS, voice, push and OTP APIs continue under AWS End User Messaging. Seen in search summaries of AWS pages, not opened. — [AWS Pinpoint end of support](https://docs.aws.amazon.com/pinpoint/latest/userguide/migrate.html)
- Tenor GIF API. PAST: 30 June 2026, outside the three-month window. Pointer only. — [AgentDeals tracker](https://agentdeals.dev/shutdowns)
- AWS App Runner. Closed to new customers on 30 April 2026. No shutdown date for existing customers was found. Pointer only. — [AgentDeals tracker](https://agentdeals.dev/shutdowns)

**Pointer-only 2027 dates (open the vendor page before using)**

- Azure Cache for Redis Enterprise tiers 31 March 2027; Basic, Standard and Premium 30 September 2028; Azure Fluid Relay 2 June 2027; Google Cloud Video Intelligence 14 September 2027; Netlify Visual Editor 8 February 2027; HubSpot design manager serverless functions 1 February 2027; New Relic REST API v2 31 July 2027; Val Town 10 January 2027. — [AgentDeals tracker](https://agentdeals.dev/shutdowns)
- Red Hat 3scale hosted service 30 June 2027. — [Red Hat](https://access.redhat.com/node/7147515)
- Akamai Identity Cloud 31 December 2027. — [personal blog](https://guptadeepak.com/changelog/akamai-identity-cloud-end-of-life/)
- TomTom Notifications API 31 January 2027. — [TomTom release notes](https://developer.tomtom.com/notifications-api/documentation/product-information/release-notes)
- Buffer legacy REST API 1 February 2027, replaced by Buffer's own GraphQL API. — [Buffer](https://buffer.com/resources/legacy-rest-api-retired/)

### Inferences

- Lemon Squeezy's mid-January start advice makes late December to January the strongest moment to contact affected teams.
- Sellers in India and other unsupported countries are the cleanest "must switch" group. That gives the lead score a strong, explainable signal, if company country can be established.

### Gaps

- Whether the Lemon Squeezy migration tooling actually launched on 2 December 2026 was not checked. It needs a login.
- Whether license-key validation calls keep answering after 31 March 2027 is not stated on the pages read. Do not claim they fail without checking.
- Deno has published no exact day for the Deploy shutdown.
- Searches on headless CMS, maps, SparkPost, Bird, Mandrill, Statsig, Stytch, PlanetScale, Xata, Upstash, Neon and Algolia found no 2027 shutdown notice. That is absence of evidence, not proof.

## Which exact code strings identify usage?

### Takeaway

Lemon Squeezy has several strong, distinct signatures, and they map to different migration work. That lets the scanner score pain, not only presence.

### Cited Findings

**Lemon Squeezy, confirmed on vendor or registry pages**

- `@lemonsqueezy/lemonsqueezy.js` in `package.json` — [npm registry](https://registry.npmjs.org/@lemonsqueezy/lemonsqueezy.js/latest)
- `https://api.lemonsqueezy.com/v1/licenses/activate` (license-key checks, a feature Managed Payments does not deliver) — [License API docs](https://docs.lemonsqueezy.com/api/license-api/activate-license-key)
- `X-Signature` header checked with HMAC SHA-256 (webhook handler). Search it only together with a Lemon Squeezy string, because the header name is generic. — [Webhook signing docs](https://docs.lemonsqueezy.com/help/webhooks/signing-requests)
- `https://app.lemonsqueezy.com/js/lemon.js` (checkout overlay) — [Lemon.js docs](https://docs.lemonsqueezy.com/help/lemonjs)

**Deno Deploy, confirmed**

- `denoland/deployctl@v1` in `.github/workflows/*.yml`. The repo says this tool now covers only Deno Deploy Classic. — [denoland/deployctl](https://github.com/denoland/deployctl)

**Not confirmed on an official page in this session (from general knowledge, test before use)**

- Lemon Squeezy: `lemonSqueezySetup(`, `LEMONSQUEEZY_API_KEY`, `LEMON_SQUEEZY_API_KEY`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `lemonsqueezy.com/checkout/buy`, `lemonsqueezy.com/buy/`, older package `lemonsqueezy.ts`
- Google: `googleapis.com/customsearch/v1`, `build("customsearch", "v1"`, `customsearch.cse.list`
- Opsgenie: `api.opsgenie.com`, `api.eu.opsgenie.com`, `opsgenie-sdk`, `opsgenie-go-sdk`, `opsgenie_configs`, Terraform `opsgenie/opsgenie`
- Deno: `Deno.openKv(`
- Instant: `@instantdb/react`, `@instantdb/admin`, `instant.schema.ts`
- Gadget: `@gadgetinc/react`, `@gadget-client/`, `gadget.app`
- Smartlook: `smartlook-client`, `react-native-smartlook-analytics`, `web-sdk.smartlook.com`

### Inferences

- A sensible Lemon Squeezy pain score: license API (highest), then webhook handler, then subscription API calls, then overlay script or plain checkout link (lowest).

### Gaps

- No GitHub code search was run, because it needs a signed-in token. The strings above still need a trial run.

## Is it a forced vendor switch or an in-vendor upgrade?

### Takeaway

Only a few are truly forced. Lemon Squeezy is forced for unsupported countries and for sellers who need the missing features. For others Stripe, its owner, is the default path, though it is still a different product and API.

### Cited Findings

- Lemon Squeezy: mostly yes. Ineligible stores must choose another provider, and eligible stores must rebuild parts that Managed Payments lacks. — [Lemon Squeezy migration guide](https://docs.lemonsqueezy.com/migration)
- Google Custom Search: yes for full web search, partly no for site search. — [Google Custom Search overview](https://developers.google.com/custom-search/v1/overview)
- Opsgenie: partly. Atlassian offers Jira Service Management and keeps the alert API alive for customers who migrate. — [Atlassian support](https://support.atlassian.com/opsgenie/docs/what-happens-when-opsgenie-is-turned-off/)
- Deno Deploy: yes in practice, with help offered towards the acquirer's Workers platform. — [Deno blog](https://deno.com/blog/cloudflare)
- Instant Cloud: no if the team self-hosts, otherwise yes. — [Instant essay](https://www.instantdb.com/essays/instant_team_joins_openai)
- Gadget: yes. No successor named. — [Gadget blog](https://gadget.dev/blog/gadget-wind-down)
- Smartlook: partly, because Splunk is offered. — [Smartlook](https://www.smartlook.com/)

### Inferences

- Do not say every Lemon Squeezy user "must switch vendors". The accurate line is: every store must leave Lemon Squeezy, and some cannot use the recommended successor.

### Gaps

- The share of Lemon Squeezy stores that are ineligible for Managed Payments is not published on the pages read.

## Is there evidence of adoption size?

### Takeaway

Lemon Squeezy's official SDK had about 605,000 npm downloads in the last month, and a small public code index shows it in repos that look like real products (judged by repo name, not checked one by one). Downloads count installs, not companies.

### Cited Findings

Downloads for 27 November to 26 December 2026 (npm) or the last month (PyPI):

| Package | Downloads | Source |
|---|---|---|
| `@lemonsqueezy/lemonsqueezy.js` | 605,050 | [npm](https://api.npmjs.org/downloads/point/last-month/@lemonsqueezy/lemonsqueezy.js) |
| `lemonsqueezy.ts` | 5,476 | [npm](https://api.npmjs.org/downloads/point/last-month/lemonsqueezy.ts) |
| `@instantdb/react` | 1,108,594 | [npm](https://api.npmjs.org/downloads/point/last-month/@instantdb/react) |
| `smartlook-client` | 234,032 | [npm](https://api.npmjs.org/downloads/point/last-month/smartlook-client) |
| `@gadgetinc/react` | 59,439 | [npm](https://api.npmjs.org/downloads/point/last-month/@gadgetinc/react) |
| `@deno/kv` | 23,507 | [npm](https://api.npmjs.org/downloads/point/last-month/@deno/kv) |
| `opsgenie-sdk` (Node) | 19,124 | [npm](https://api.npmjs.org/downloads/point/last-month/opsgenie-sdk) |
| `opsgenie-sdk` (Python) | 1,366,538 | [PyPI Stats](https://pypistats.org/api/packages/opsgenie-sdk/recent) |
| `praw` (Reddit) | 1,472,313 | [PyPI Stats](https://pypistats.org/api/packages/praw/recent) |

- A Sourcegraph public search for the Lemon Squeezy SDK in `package.json` returned 19 repos. They include `elie222/inbox-zero`, `customermates/customermates`, `schedule-x/schedule-x`, `merlinfuchs/kite`, `msgbyte/tianji` and `AmoabaKelvin/ishortn.ink`, along with starter kits such as `wasp-lang/open-saas` and `uixmat/firestarta`. — [Sourcegraph search](https://sourcegraph.com/search?q=context:global+file:package.json+%22@lemonsqueezy/lemonsqueezy.js%22+select:repo)
- Same index, other candidates: `api.opsgenie.com` 17 repos, `@instantdb/react` in `package.json` 3, `smartlook-client` in `package.json` 2, `googleapis.com/customsearch/v1` 0. The zero is probably a limit of the search or the index, not real absence. — [Sourcegraph search](https://sourcegraph.com/search?q=context:global+%22api.opsgenie.com%22+select:repo)
- A Sourcegraph search for `api.lemonsqueezy.com` returned 5 repos, including `monoscope-tech/monoscope` and `every-app/every-app`. — [Sourcegraph search](https://sourcegraph.com/search?q=context:global+%22api.lemonsqueezy.com%22)

### Inferences

- Sourcegraph indexes only part of GitHub, and forks and archived repos were excluded. The count of 19 is a sample, not a total.
- Starter kits and SaaS templates will pollute the results. The scanner should mark a repo as a template or fork, and require a live product domain before calling it a company.
- Most Lemon Squeezy users are probably small software businesses. They fit LightSprint's buyer (a product team with an existing codebase and engineers who approve merges) less well than Opsgenie users do. The report should admit this.

### Gaps

- 100 qualified company leads for Lemon Squeezy is plausible but not proven. Run a one-hour pilot with a GitHub token before committing.
- GitHub's dependents page showed 0 repositories for the Lemon Squeezy SDK, which contradicts the search results above, so it is unusable as a count. — [GitHub dependents](https://github.com/lmsqueezy/lemonsqueezy.js/network/dependents)
- grep.app blocked automated queries, so it gave no counts.

## Ranked shortlist and recommendation

### Takeaway

Pick Lemon Squeezy. Keep Opsgenie as the fallback if the pilot finds too few real companies.

### Cited Findings

| Rank | Candidate | Date | Status | Forced switch | Main weakness |
|---|---|---|---|---|---|
| 1 | Lemon Squeezy | 31 March 2027 | Future, 94 days | Mostly | Many small sellers and templates |
| 2 | Opsgenie | 5 April 2027 | Future, 99 days | Partly | Alert API continues for migrated customers |
| 3 | Deno Deploy | April 2027, day not published | Future | Yes | Smaller user base, vague date |
| 4 | Google Custom Search JSON API | 1 January 2027 | Future, 5 days | Yes for full web search | Expires before launch, small code change, many hobby repos |
| 5 | Gadget | 31 March 2027 | Future, 94 days | Yes | Public repos may be scarce |
| 6 | Instant Cloud | 31 August 2027 | Future, 247 days | Only if not self-hosting | Self-host option, likely many hobby apps |

Dates are sourced in the first section.

### Inferences

- The ranking is a judgement based on date, clarity of signature, forced switch, likely company share and code pain. It is not a measured score.

### Gaps

- The assignment suggested about 30 searches and fetches. This work used roughly 50 page and API requests, because verifying dates on vendor pages took priority.
