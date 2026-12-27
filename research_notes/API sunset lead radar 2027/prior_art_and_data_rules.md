# Sunset Radar: prior art, data sources and rules

Checked 27 December 2026. "Tested" means I called the endpoint without a login on that date from one machine. This is not legal advice. Usernames of private individuals are left out on purpose. Claims about Sumble, TheirStack, BuiltWith, Bloomberry, Common Room, Reo.dev, PageCrawl and drift-detector-scan come from search-result summaries of the linked pages, which I did not open in full.

## 1. Prior art: has anyone already done this?

### Takeaway
All the parts exist, and the full play has already been run by hand. In November 2026 a search-API vendor opened 30 near-identical GitHub issues on public repos that call Google's Custom Search JSON API, naming the file and line, the shutdown date and its own product. I found no public product or repo that turns a shutdown date plus code evidence into a ranked list of companies.

### Cited Findings

**Closest: shutdown-triggered outreach that used code evidence**
- On 5 November 2026, one account opened 30 issues titled "Google Custom Search JSON API is discontinued on January 1, 2027". Each names the exact file and line and lists options. The author discloses working on SerpKite, a compatible paid API. — [Example issue, WeVoteServer #3329](https://github.com/wevote/WeVoteServer/issues/3329); all 30 found with the [GitHub issue search](https://github.com/search?q=%22Google+Custom+Search+JSON+API+is+discontinued+on+January+1%2C+2027%22+in%3Atitle&type=issues)
- As of 27 December 2026, 22 of those 30 issues are open and 8 are closed (7 "completed", 1 "not planned"). 11 of 30 have at least one comment. I did not read the comments, so these are not reply or sales rates. — same [issue search](https://github.com/search?q=%22Google+Custom+Search+JSON+API+is+discontinued+on+January+1%2C+2027%22+in%3Atitle&type=issues)
- A second account did the same for Apple Ads API v5 between 8 and 10 November 2026. My search found 14 issues, many naming the affected file. The one issue body I read links a free scanner and discloses work on an ad tool. 3 of 14 are closed, and 2 of 14 have comments. — [ingestr #1387](https://github.com/bruin-data/ingestr/issues/1387), [searchads_api #18](https://github.com/phiture/searchads_api/issues/18)

**Scanners for your own code (inbound, no company list)**
- `sunsetpatch`: free browser and Python scanner for Apple Ads API v5 (January 26, 2027), Google Custom Search (January 1, 2027), Exchange Online EWS (April 1, 2027), HubSpot and Keap, plus at least 17 migration guides. Its GitHub description says it sells "fixed-price Platform API migrations". — [GitHub](https://github.com/beingRealFrank/sunsetpatch)
- `google-custom-search-2027-migration`: scanner, GitHub Action, MCP server, alternatives benchmark and a $29 proxy kit. — [GitHub](https://github.com/aliuynk/google-custom-search-2027-migration)
- `api-sunset-tracker`: dated list of shutdowns from December 2026 to September 2027 (OpenAI, Google, Shopify, Apple, Microsoft, HubSpot). Each row links a free scanner and a paid migration kit. — [GitHub](https://github.com/PrajwalSaggurthi/api-sunset-tracker)
- `arol-ai`: local scan and CI gate, with an auto-updating deprecation dataset. "Your code never leaves your machine." — [GitHub](https://github.com/benminor/arol)
- `sunsetscan`: JavaScript/TypeScript AST scanner with dated rules. — [GitHub](https://github.com/CVamsi27/sunsetscan)
- `drift-detector-scan`: finds retiring vendor APIs and end-of-life packages. — [PyPI](https://pypi.org/project/drift-detector-scan/)

**Date trackers (no code search, no companies)**
- deprecations.info: feeds of AI model shutdowns. — [Site](https://deprecations.info/), [GitHub](https://github.com/deprecations/deprecations-rss)
- PageCrawl promotes monitoring vendor pages for sunset notices. — [Blog](https://pagecrawl.io/blog/saas-api-deprecation-sunset-notice-monitoring)
- An Apify actor scores API-change rows you supply. It does not search GitHub or output companies. — [Apify](https://apify.com/rotvuvo/api-deprecation-migration-risk-scorer.md)

**The name is already used**
- "Sunset Radar" launched on Product Hunt in 2025 as a free feed of end-of-life dates, CVEs and breaking changes. The page does not mention code search or leads. — [Product Hunt](https://www.producthunt.com/products/sunset-radar)
- Its domain showed a "Domain registration has expired" parking page on 27 December 2026. — [sunsetradar.com](https://sunsetradar.com/)

**GitHub-to-leads tools (no shutdown trigger)**
- "GitHub Lead Signals + AI" on Apify: takes a technology term, searches GitHub repositories, reduces them to the owning accounts, and adds a fit score and outreach opener. It matches repositories, not lines of code. It lists 2 total users. — [Apify](https://apify.com/lizzyyy2/github-lead-signals-ai.md)
- "GitHub Org / Dev-Tool Company Lead Extractor" on Apify: A to D lead score using stars, recency and `is_verified`. It also lists 2 total users. — [Apify](https://apify.com/ayeeyee/github-org-devtool-lead-extractor.md)
- Autobound maps GitHub organisations to company domains and claims about 15 million companies. Its signals are repository-level, such as star growth. The docs do not mention code search or deprecated APIs. — [Docs](https://autobound-api.readme.io/docs/github)
- Common Room's GitHub integration covers activity such as contributors, pull requests, stars and issues. Its technographics come from third parties. — [GitHub integration](https://www.commonroom.io/integrations/github/), [technographics](https://www.commonroom.io/docs/signals/technographics/)
- Reo.dev combines first-party developer signals (GitHub, CLI, installs, docs) with third-party technology data. Only secondary sources checked. — [I Programmer](https://i-programmer.info/news/90-tools/18369-meet-reodev-the-developer-intent-platform.html)

**Technology-used-by-company databases (no code evidence)**
- Sumble uses organisation websites, job posts and people profiles. — [Sumble docs](https://docs.sumble.com/our-data)
- TheirStack says it uses job postings. — [TheirStack](https://theirstack.com/en/comparisons/theirstack-vs-builtwith)
- Bloomberry says it reads infrastructure signals, not job posts. — [Docs](https://docs.bloomberry.com/)
- BuiltWith is described as crawling websites. This comes from a competitor's page. — [TheirStack comparison](https://theirstack.com/en/comparisons/theirstack-vs-builtwith)

**Go-to-market write-ups of the same idea**
- Understory Agency publishes a "competitor acquired or sunsetting a product" play: watch the news, then pull affected customers from tech-stack data, case studies and reviews, and offer a migration plan. It names Google News, BuiltWith, Clay and Apify. It mentions neither GitHub nor code search, and gives no results. — [Understory](https://www.understoryagency.com/signals/competitor-acquired-or-sunsetting)

### Inferences
- The idea is not new. The honest claim is a public, repeatable, evidence-linked version with a measured error rate.
- Google Custom Search and Apple Ads v5 are already crowded: scanners, paid kits and issue campaigns exist for both. An API with less coverage would be more distinctive.
- Opening issues on affected repos is the tactic already in use. Repeating it would add to the same noise.

### Gaps
- I could not confirm that no private tool or Clay template joins the two. "I found none" is the correct wording.
- Hacker News: four short queries on the Algolia API returned no matching Show HN. That is a weak negative.
- I did not check Onfire, Wappalyzer, PublicWWW, endoflife.date, Releasebot or Sourcegraph Code Monitors on primary pages.

## 2. What gap is left?

### Takeaway
Existing tools either tell a developer that their own code is affected, or tell a seller who uses a technology without a deadline or a line of code. I found nobody publishing a ranked company list where each row links the exact line, the official shutdown date, and an honest confidence label.

### Cited Findings
- Scanners run on code the user already has. — [arol](https://github.com/benminor/arol), [sunsetpatch](https://github.com/beingRealFrank/sunsetpatch)
- Published shutdown plays find accounts through tech-stack data, not code. — [Understory](https://www.understoryagency.com/signals/competitor-acquired-or-sunsetting)
- The vendor issue campaign had code evidence, but its public trace is only a set of issues. — [Example](https://github.com/wevote/WeVoteServer/issues/3329)

### Inferences
- Defensible additions: company versus hobby filtering, a check that the line still exists today, a confidence label, a hand-checked precision figure, and a migration guide.
- Public code shows only public repos. Many companies call APIs from private code. The list is a sample, not a market count.

### Gaps
- There is no evidence that such a list converts better than normal prospecting. Do not claim it.

## 3. Data sources: what works without a login?

### Takeaway
Usable today without a token: the Grep MCP server for code search, ecosyste.ms for SDK dependents and owner data, GitHub REST for small lookups, and raw.githubusercontent.com for checking lines. GitHub code search needs a login. Sourcegraph's public API answered but returned no matches.

### Cited Findings

| Source | No-login test on 27 Dec 2026 | Limits and terms |
|---|---|---|
| GitHub REST code search | Failed: 401 "Requires authentication" | Login required, 10 requests a minute, 1,000 results a search, default branch only, files under 384 KB. [Docs](https://docs.github.com/en/rest/search/search?apiVersion=2022-11-28) |
| GitHub REST (orgs, repos) | Works | 60 requests an hour per response headers. Returns `type`, `is_verified`, `blog`, `archived_at`. [Example](https://api.github.com/orgs/shopify) |
| GitHub REST issue and repo search | Works | 10 requests a minute without login. [Docs](https://docs.github.com/en/rest/search/search?apiVersion=2022-11-28) |
| Grep MCP, `https://mcp.grep.app` | Works, but patchy: 2 of 6 queries in one run returned 504 | About 1 million public repos. No login, limits or terms stated. [Vercel blog](https://vercel.com/blog/grep-a-million-github-repositories-via-mcp) |
| grep.app website API | Blocked by "Vercel Security Checkpoint" | Do not work around it. Use the MCP endpoint. [grep.app](https://grep.app) |
| Sourcegraph stream API | HTTP 200 but 0 matches in 3 of 3 queries, each run 35 to 55 seconds | Terms do not address public search or its API. They allow "internal business purposes" and mention unspecified "reasonable use standards". [Terms](https://sourcegraph.com/terms/tos) |
| ecosyste.ms | Works | Header showed 5,000 requests, anonymous tier. The "polite pool" asks for an email in `mailto` or the User-Agent; it is optional. [API page](https://ecosyste.ms/api) |
| deps.dev API v3 | Works: project stars, forks, Scorecard | Google API Terms apply. Caching is expressly allowed. Generated data is CC-BY 4.0. [Docs](https://docs.deps.dev/api/v3/) |
| Software Heritage | Works: header showed a 120-request limit | Not for bulk extraction. Bans using personal information to send unsolicited requests. [API terms](https://www.softwareheritage.org/legal/api-terms-of-use/) |
| GH Archive | Works: hourly file downloads | Event metadata; BigQuery copy needs a Google project. [Site](https://www.gharchive.org/) |
| npm | Not needed | No automated access to the website. Registry API copying is allowed, under 5 million requests a month. [Terms](https://docs.npmjs.com/policies/open-source-terms) |

**Details that affect the build**
- The Grep MCP tool takes a query, regex, language, repo and path. Its schema has no page parameter, and no successful query returned more than 10 results. — tested on [mcp.grep.app](https://mcp.grep.app), tool `searchGitHub`
- ecosyste.ms lists repos that depend on a package at `/api/v1/usage/{ecosystem}/{package}/dependent_repositories`. Rows include `owner`, `archived`, `fork`, `pushed_at` and `stargazers_count`. For npm `node-ews` it reported 52 dependents. — [Tested endpoint](https://repos.ecosyste.ms/api/v1/usage/npm/node-ews)
- ecosyste.ms terms conflict with its API page. The data is CC BY-SA 4.0 with attribution, but the platform licence is for "personal use" and excludes commercial use and data-gathering robots. — [Terms](https://ecosyste.ms/terms), [API page](https://ecosyste.ms/api)
- ecosyste.ms owner records can be old: the `vercel` record was last synced in April 2024. — [Record](https://repos.ecosyste.ms/api/v1/hosts/GitHub/owners/vercel)

### Inferences
- Reaching 100 real companies through Grep alone needs many queries split by language, path and code variant, with retries and caching. It may still fall short.
- For an API with its own SDK package, start with ecosyste.ms dependents. For plain HTTP endpoints, start with Grep on the hostname.
- One free GitHub token with no scopes would remove most of this difficulty. Creating it is the user's decision.
- ecosyste.ms is reasonable for a free, attributed portfolio project. A paid product should ask them first. A published dataset built from it should carry attribution and CC BY-SA.

### Gaps
- No terms page found for Grep. Treat the lack of stated limits as unknown, not as permission. Its stated purpose is helping AI agents find code examples.
- I could not tell why Sourcegraph returned nothing.
- GH Archive's data licence and PyPI's dependents options were not confirmed.

## 4. Compliance: what do GitHub's rules mean here?

### Takeaway
A list of organisations with links to public code is much safer than a list of people. Even so, GitHub's list of permitted uses is narrow, so sales use is a grey area rather than clearly allowed.

### Cited Findings
- Section 7 names two permitted uses: research on public, non-personal information, if resulting publications are open access; and archiving. It applies "regardless of whether the information was scraped, collected through our API, or obtained otherwise". — [Acceptable Use Policies, s.7](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions)
- Section 7 bans using the information "for spamming purposes, including for the purposes of sending unsolicited emails to users or selling personal information". — [same](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions)
- "Scraping" there means automated extraction, and excludes the API. The API has its own terms. — [same](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions)
- Section 8: personal information may be used only for the purpose the user authorised. Collectors must secure it and respond to removal and "do not contact" requests. — [s.8](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#8-privacy)
- Section 10: "You may not advertise in other Users' Accounts, such as by posting monetized or excessive bulk content in issues." — [s.10](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#10-advertising-on-github)
- API Terms: no sharing tokens to exceed rate limits, and no downloading data for spam or for selling users' personal information. They also cover third-party products that access GitHub through its API. — [Terms of Service, s.H](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#h-api-terms)

### Inferences
**Leave out**
- Commit author names and emails, contributor lists, personal profiles, and personal accounts as leads.
- The `email` field, even on organisation profiles.
- Any "send" button, and any automated issue, pull request or message.
- Secrets. Search results may contain live API keys. Show only the matching line, and mask key-like strings.
- Long code excerpts. Link to the file instead.

**Put in**
- Organisation name, website, repo, file and line link, date checked, confidence label.
- Source credits, and a visible way to ask for removal.
- Wording such as "public code references this API", not "this company is affected".
- A method page that is openly readable, which fits the research wording in section 7.

### Gaps
- Privacy and marketing law (GDPR, UK PECR, CAN-SPAM, India's DPDP Act) was not researched.
- GitHub has not, as far as I found, said whether company-level lead lists are allowed.

## 5. Telling companies from hobby or university accounts

### Takeaway
No single field is enough. Use several public signals, then check the top 100 by hand and publish the error rate.

### Cited Findings
- GitHub's "Verified" badge means the organisation proved it controls its domain through a DNS record. — [GitHub Docs](https://docs.github.com/en/organizations/managing-organization-settings/verifying-or-approving-a-domain-for-your-organization)
- The REST API returns this as `is_verified` without a login. — [Example](https://api.github.com/orgs/shopify)
- Best published benchmark found: Spinellis and co-authors matched commit email domains to companies and identified 17,264 enterprise projects. 89% of a 378-project sample was confirmed by hand (95% interval 87% to 93%). — [arXiv 2002.03927](https://arxiv.org/abs/2002.03927), [full text](https://ar5iv.labs.arxiv.org/html/2002.03927)
- In that study the two human raters agreed only 78% of the time (Cohen's kappa 29%). Even people disagree on what counts as a company project. — [full text](https://ar5iv.labs.arxiv.org/html/2002.03927)
- My own small sample: 27 accounts whose repos matched Google Custom Search or Apple Ads hostnames on Grep. 18 were organisations and 9 were personal accounts. 17 of 18 organisations listed a website, but so did 6 of 9 personal accounts. — tested on [mcp.grep.app](https://mcp.grep.app) and [ecosyste.ms owners](https://repos.ecosyste.ms/api/v1/hosts/GitHub/owners/swirlai)

### Inferences
- A website alone does not separate companies from people. Account type removes about a third of this sample. The sample is small and not random.
- Many hits were frameworks or connectors, such as LiteLLM, AutoGen, n8n and LlamaIndex. Those projects support the API as an option. That is different from a business that depends on it. Give them their own label.
- Suggested order: drop personal accounts; drop `.edu`, `.ac.*` and `.gov` websites; raise confidence for `is_verified` and for a live company website; drop forks, archives, tutorials and course names; review by hand.
- Do not copy the commit-email method. It needs personal data that this project should avoid.

### Gaps
- I found no published error rate for `is_verified` or for the website field.

## 6. Which scoring signals have evidence?

### Takeaway
There is weak evidence that many projects are slow to react to deprecations. I found no evidence that stars, recency or file count predict who will buy. Present the score as stated judgement, with visible weights.

### Cited Findings
- In a study of 14 top-starred GitHub apps, only half promptly removed deprecated API usage. — [PROFES 2023](https://conf.researchr.org/details/profes-2023/profes-2023-papers/17/On-Deprecated-API-Usages-an-Exploratory-Study-of-Top-starred-Projects-on-GitHub)
- Across more than 25,000 clients of popular Java APIs, only a small share reacted to a deprecation. — [Empirical Software Engineering](https://link.springer.com/article/10.1007/s10664-017-9554-9)
- An existing lead tool scores on stars, recency and `is_verified`. That shows common practice, not proof. — [Apify](https://apify.com/ayeeyee/github-org-devtool-lead-extractor.md)

### Inferences
| Signal | Why it is reasonable | Status |
|---|---|---|
| Line still present on the default branch | Without it there is no lead | Direct check |
| Real call, not a comment, doc or test | Removes false hits | Direct check |
| Repo pushed recently, not archived or forked | Someone may still run it | Judgement |
| `is_verified`, company website | More likely a real company | Judgement |
| App or service, not a connector library | Dependence rather than support | Judgement, label by hand |
| Number of files or call sites | Rough size of the migration | Judgement |
| Days to shutdown | Urgency, but the same for every lead | Do not use for ranking |
| Stars | Popularity, not budget | Small weight or none |

- Both studies cover library deprecation, where old code keeps working. A hosted API shutdown forces a change, so the behaviour may differ.

### Gaps
- Both studies were read as search summaries or abstracts, not in full.
- No conversion data exists for any of these signals.
