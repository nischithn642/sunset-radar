# Choosing Lemon Squeezy for Sunset Radar

**The best target is Lemon Squeezy, a payments service that stops processing all transactions, including subscription renewals, on 31 March 2027** ([Lemon Squeezy](https://docs.lemonsqueezy.com/migration)). Of the shutdowns checked, it has the best mix of an exact official date, time left to act, code that shows what work is needed, and users who very likely charge money for something. Every store has to leave, but the destination differs: eligible stores can move to Stripe, which owns Lemon Squeezy, and the rest need another provider. The idea behind Sunset Radar is not new. In November 2026, one account opened 30 GitHub issues warning public projects about a different API shutdown, naming the exact file and line ([example issue](https://github.com/wevote/WeVoteServer/issues/3329)). This research found no public tool that turns a shutdown date plus code evidence into a ranked company list, and that is the gap. The main doubt is that many Lemon Squeezy users are probably small sellers. The scan that followed found 100 organisations to list, and its results are in the last section. Everything was checked on 27 December 2026.

## Dates and exit routes ruled out most rivals

| Candidate | Official end date | Where users can go | Main reason for its place |
|---|---|---|---|
| **Lemon Squeezy** (payments) | [31 March 2027](https://docs.lemonsqueezy.com/migration) | Stripe if eligible, otherwise another provider | Chosen: 94 days left and distinct code strings |
| Opsgenie (on-call alerts) | [5 April 2027](https://www.atlassian.com/blog/company-news/evolution-of-it-operations) | Jira Service Management, same vendor | Fallback: the alert API keeps working for customers who move |
| Deno Deploy (hosting) | [April 2027, no day given](https://docs.deno.com/deploy/) | Paying customers get help moving to Cloudflare Workers | Vague date, probably fewer users |
| Gadget (app platform) | [31 March 2027](https://gadget.dev/blog/gadget-wind-down) | No successor named | Public repos may be scarce |
| Microsoft Foundry Agents (classic) | [31 March 2027](https://learn.microsoft.com/en-us/azure/foundry-classic/agents/whats-new) | New Foundry agents, same vendor | A real rewrite, but no vendor decision |
| Azure prompt flow | [20 April 2027](https://learn.microsoft.com/en-us/azure/machine-learning/prompt-flow/overview-what-is-prompt-flow) | Microsoft Agent Framework, same vendor | Few public repos found, mostly Microsoft samples |
| Instant Cloud (database) | [31 August 2027](https://www.instantdb.com/essays/instant_team_joins_openai) | Self-hosting, or another vendor | Self-hosting avoids a switch |
| OpenAI text-to-speech models | [6 January 2027](https://developers.openai.com/api/docs/guides/text-to-speech) | A different OpenAI API | 10 days left |
| Google Custom Search JSON API | [1 January 2027](https://developers.google.com/custom-search/v1/overview) | Vertex AI Search for up to 50 domains; contact Google for full web search | 5 days left, small code change, already crowded |

This order is a judgement, not a measured score. OpenAI and Google went out mainly on time. Google's shutdown also already had a public scanner and a $29 kit ([GitHub](https://github.com/aliuynk/google-custom-search-2027-migration)).

**Opsgenie is the closest rival.** Its users are probably better buyers of engineering help, because more of them have engineering teams. Its problem is the evidence. Atlassian says the alert, heartbeat and integration-event APIs keep working for customers who move, and only the configuration APIs stop ([Atlassian](https://support.atlassian.com/opsgenie/docs/what-happens-when-opsgenie-is-turned-off/)). So a matched Opsgenie call may need no change.

## Lemon Squeezy code shows what must be rebuilt

Moving to Stripe still means moving to a different product. Stripe Managed Payments, the recommended successor, has **no storefront, file delivery, license keys, affiliates or PayPal** ([comparison page](https://docs.lemonsqueezy.com/migration/comparison)). Existing checkout links, API calls and webhooks do not redirect ([migration guide](https://docs.lemonsqueezy.com/migration)). License keys and files hosted on Lemon Squeezy become inaccessible after 31 March 2027 ([fulfilment page](https://docs.lemonsqueezy.com/migration/digital-fulfillment)).

A scanner can match these gaps to code. The package name `@lemonsqueezy/lemonsqueezy.js` shows that a project uses the service. A call to `/v1/licenses/activate` ([docs](https://docs.lemonsqueezy.com/api/license-api/activate-license-key)) depends on a feature the successor lacks. A webhook handler needs new event names, and Lemon Squeezy says its event map is only a starting point ([go-live guide](https://docs.lemonsqueezy.com/migration/guide/go-live)). The `lemon.js` checkout overlay is probably the lightest job. So the score can reflect the amount of work. License code is not always the biggest job, though: if the seller runs a license service that copies the old API, shipped software only needs a new base URL ([fulfilment page](https://docs.lemonsqueezy.com/migration/digital-fulfillment)).

Location is a second signal. Managed Payments supports 37 business locations, and India, Brazil, Nigeria, Turkey, Israel and South Korea are not among them ([Stripe](https://docs.stripe.com/payments/managed-payments/eligibility.md)). **Stores there need another provider**, as do stores that need unsupported features ([migration guide](https://docs.lemonsqueezy.com/migration)). The country signal only helps if a company's location can be found.

## Five weak points need stating openly

**Stripe is an easy default.** Migration tooling is live ([FAQ](https://docs.lemonsqueezy.com/migration/guide/faqs)), and migrating stores pay 1.5% instead of 3.5%, plus processing fees, through 1 December 2027 ([comparison page](https://docs.lemonsqueezy.com/migration/comparison)). The pages read do not say what share of stores is ineligible.

**The customers are probably small.** Small software businesses are a weaker fit for engineering help than Opsgenie's users.

**Adoption evidence is thin.** The official package had 605,050 downloads in the last month ([npm](https://api.npmjs.org/downloads/point/last-month/@lemonsqueezy/lemonsqueezy.js)), but downloads count installs, not companies. Two searches of a partial code index found only 12 and 19 repos, and the results included starter kits ([Sourcegraph](https://sourcegraph.com/search?q=context:global+file:package.json+%22@lemonsqueezy/lemonsqueezy.js%22+select:repo)).

**The window is short.** Lemon Squeezy advises starting by mid-January 2027, because the move can take up to 8 weeks ([migration guide](https://docs.lemonsqueezy.com/migration)).

**Migration guides already exist.** [Paddle](https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md), [Creem](https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md), [Polar](https://polar.sh/docs/migrate-lemon-squeezy.md), [Dodo Payments](https://docs.dodopayments.com/migrate-to-dodo.md) and [Freemius](https://freemius.com/blog/lemon-squeezy-migration/) each publish one, and each wants the customer. None found starts from the code in the repo or splits the work between product people and engineers.

## Others built the parts, not the list

The November 2026 campaign is the closest earlier work. Its author disclosed working on SerpKite, a paid API compatible with the Google one being shut down ([example issue](https://github.com/wevote/WeVoteServer/issues/3329)). By 27 December, 22 of the 30 issues were open and 8 were closed ([GitHub search](https://github.com/search?q=%22Google+Custom+Search+JSON+API+is+discontinued+on+January+1%2C+2027%22+in%3Atitle&type=issues)). Those counts say nothing about sales. A second account did the same for an Apple Ads API ([example](https://github.com/bruin-data/ingestr/issues/1387)).

Other tools cover one half each. [ls-exit](https://www.npmjs.com/package/ls-exit) and [ls-sunset-audit](https://github.com/Antigravity-Comp/ls-sunset-audit) were found after the first draft. Both scan a developer's own code for Lemon Squeezy, and neither lists other companies. Scanners such as [arol](https://github.com/benminor/arol) and [sunsetpatch](https://github.com/beingRealFrank/sunsetpatch) check code the developer already has. An [Apify lead tool](https://apify.com/lizzyyy2/github-lead-signals-ai.md) finds GitHub accounts by technology, with no shutdown trigger. [Understory](https://www.understoryagency.com/signals/competitor-acquired-or-sunsetting) publishes the same sales play, but finds customers through tech-stack data and never mentions code search.

**The gap is a public, ranked company list where every row links the exact line, the official date and a confidence label, with a checked error rate.** The correct claim is "I found none", because private tools cannot be seen. The name is also taken: another "Sunset Radar" launched on [Product Hunt](https://www.producthunt.com/products/sunset-radar) in 2025 as a free feed of end-of-life dates.

## Public data works, but GitHub's rules are narrow

GitHub's code search is the most direct source. It needs a login and allows 10 requests a minute, returns at most 1,000 results per search, and covers only default branches ([GitHub docs](https://docs.github.com/en/rest/search/search?apiVersion=2022-11-28)). Without a login, Grep's public endpoint searches about 1 million repos ([Vercel](https://vercel.com/blog/grep-a-million-github-repositories-via-mcp)), but it states no usage terms, returned at most 10 results per query in tests, and sometimes failed. ecosyste.ms lists repos that depend on a package. Its data is CC BY-SA 4.0, yet its platform terms say "personal use" and exclude commercial use ([terms](https://ecosyste.ms/terms)), so a paid product should ask first.

Separating companies from hobby projects needs several signals plus a manual check. GitHub's verified badge proves only that an organisation controls its domain ([GitHub docs](https://docs.github.com/en/organizations/managing-organization-settings/verifying-or-approving-a-domain-for-your-organization)). In one published study, two human raters agreed on what counts as a company project only 78% of the time ([study](https://ar5iv.labs.arxiv.org/html/2002.03927)).

**Using this data for sales is a grey area.** GitHub's policy names two permitted uses, open-access research and archiving, and bans spam and selling personal information ([section 7](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions)). It also bans advertising in other users' accounts, including bulk posts in issues ([section 10](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#10-advertising-on-github)). The safer design lists organisations only, leaves out people's names and emails, masks possible secret keys, offers removal on request, and never sends messages or opens issues. Privacy and marketing law was not researched, and this is not legal advice.

## What the scan found

The scan ran on the same day. It started from 8,534 public repositories, kept the 687 owned by organisations, and could read 659 of them. Of these, 312 had real Lemon Squeezy code, from 252 organisations. After removing connectors, payment companies, copies, companies that had already moved and stores that do not exist, 104 were left and 100 are listed.

**The doubt about small sellers was right.** On the listed repositories, 60 of 100 have one GitHub star or none. 19 show Lemon Squeezy on their live site and 14 more name a store that is open. The other 67 rest on code alone.

**Accuracy was checked twice, by AI reviewers.** In a first random sample of 30 rows, 20 were confirmed as affected, 4 were wrong and 6 were unclear. After fixes, a second sample of 20 other rows gave 10 confirmed, 0 wrong and 10 unclear. The faults from both rounds were then fixed across the list. No person has checked the rows, and the final version has not been sampled again.

## Conclusion

The method works, but this target gives a weak list of buyers. Each row should say "public code references this API", because a line of code does not prove a live store, a paying company or a team that has not already moved. Private code is invisible, so the list is a sample, not a market size.

No evidence was found that stars, recent activity or file counts predict who will buy, so the score is shown as a judgement with visible weights. If the aim is companies with engineering teams, Opsgenie is the better second target, although its evidence in code is weaker.
