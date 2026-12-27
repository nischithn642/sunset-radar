# Sunset Radar

**Who has to switch vendors, and by when?** Sunset Radar reads public GitHub code, finds organisations that still use a service with a shutdown date, and ranks them. Every row links to the exact line of code.

The first target is **Lemon Squeezy**, a payments service for software sellers. It [stops processing payments on 31 March 2027](https://docs.lemonsqueezy.com/migration) and says no extensions will be given.

Live site: https://sunset-radar-lake.vercel.app

This is an independent project. It is not connected to Lemon Squeezy, Stripe, LightSprint or any organisation on the list.

## What is here

| Page | What it does |
|---|---|
| The 100 teams (`/`) | A plain explanation, then 100 organisations split by sector, with search, dropdown filters, sorting, line-by-line proof and a CSV download |
| Switching guide (`/guide/`) | How to leave Lemon Squeezy, starting from what your code does. Includes who can prepare each step and who must approve it |
| Method (`/method/`) | How the list was made, how often it is right, and what it cannot tell you |

## Result

Scan date: 27 December 2026.

| Step | Count |
|---|---|
| Public repositories found | 8,534 |
| Active in the last 12 months, not a copy, not archived | 7,795 |
| Owned by an organisation account | 687 |
| With real Lemon Squeezy code | 312 |
| Organisations behind them | 252 |
| Sell or ship something that uses it | 111 |
| Left after the store and test-file checks | 104 |
| Shown on the list | 100 |

Only 104 organisations qualified, so the list is nearly everything the scan found, not the best 100 of many. The rows near the bottom have weak proof.

How strong the proof is for the 100:

- **19** have a Lemon Squeezy shop link or checkout on their live website.
- **14** more name a Lemon Squeezy store that is open.
- **67** rest on code alone. The code is there, but nothing public confirms it is in use.

### The less flattering part

- **Most rows are very small teams.** 60 of the 100 have one GitHub star or none on the repository shown. Many are probably poor buyers of engineering help.
- **Bigger companies are likely missing,** because they usually keep payment code private.
- **19 of the 100 are starter kits.** They ship Lemon Squeezy code to their own users.
- **Nobody was contacted.** There are no replies, meetings or sales, so nothing shows that this list produces customers.

## How accurate is it?

Two samples were checked by separate Claude agents that read the code and the websites for themselves. **No person has checked the rows yet.**

| Question | First sample (30 rows) | Second sample (20 other rows) |
|---|---|---|
| Would the shutdown force a change? | 20 yes, 6 unclear, 4 no | 10 yes, 10 unclear, 0 no |
| Is there real Lemon Squeezy code or a buy link? | 28 of 30 | 20 of 20 |
| Is the description right? | 28 of 30 | 17 of 20 |
| Is the proof label right? | 25 of 30 | 16 of 20 |

After each round, the faults found were looked for across the whole list and fixed. So these numbers describe the list **before** those fixes, and the current version has not been sampled again.

What the checks caught:

- Some companies had already moved to another provider. The old code was still there.
- Some products had not launched, or their website was gone.
- The scanner counted comments, and functions that only shared a name with Lemon Squeezy's.
- Stores that were never activated had been labelled as confirmed. They cannot sell, so they no longer count as proof.

"Unclear" mostly means that no public sign shows the product is on sale.

A script also fetched every stored line of code again from GitHub. **474 of 474 matched.**

## Run it

You need Node 24 or newer. The scanner uses no outside packages; only the website does.

```
npm install
npm run build
npm run preview
```

Then open http://localhost:4791.

To repeat the scan:

```
npm run discover   # find candidate repositories
npm run scan       # read their code, in memory
npm run sites      # check live websites and store addresses
npm run rank       # score, sort, write data/leads.json and data/leads.csv
npm run verify     # fetch every quoted line again and compare
npm test
```

No login is needed. GitHub limits searches without one, so `discover` is the slow step. Setting `GITHUB_TOKEN` speeds it up. A new scan can find new organisations. Those have to be sorted in `data/review.json` before they can appear on the list.

## Method, in short

1. **Find candidates** with GitHub repository search, ecosyste.ms (projects that depend on a Lemon Squeezy package) and grep.app (lines of code).
2. **Keep organisations only.** Personal accounts are dropped.
3. **Read the code** and look for eight kinds of use: license checks, webhooks, subscription calls, other API calls, the SDK, the pop-up checkout, buy links and settings.
4. **Check the live site** and test whether a named store is open. A made-up store name returns "not found". A store that was never activated cannot sell, so it does not count as proof.
5. **Sort the 252 organisations.** Claude did this from the evidence. 73 were connectors that only support Lemon Squeezy as one option, 16 were payment companies or migration tools, 5 were accounts under a person's own name, and 47 were copies, demos, closed products, had already moved, or showed no real use. All of those were left out.
6. **Score and rank** the rest.

### Score

| Part | Points |
|---|---|
| Work to move (license checks count most) | 0 to 40 |
| Proof it is in use | 0 to 25 |
| Recent activity | 0 to 15 |
| Fewer easy options (country not on Stripe's list, license keys) | 0 to 10 |
| Audience (GitHub stars) | 0 to 10 |
| Another alternative already in the code | minus 10 |

The weights are a judgement. Nothing yet shows that they predict who will buy.

## Why Lemon Squeezy

Nine shutdowns were compared. Lemon Squeezy had the best mix of an exact official date, enough time left, code that shows what work is needed, and users who charge money. The full comparison is in [`reports/`](reports/).

## Who did this before

The idea is not new, and the pieces exist:

- [ls-exit](https://www.npmjs.com/package/ls-exit) and [ls-sunset-audit](https://github.com/Antigravity-Comp/ls-sunset-audit) scan your own code for Lemon Squeezy.
- In November 2026, one account [opened 30 GitHub issues](https://github.com/wevote/WeVoteServer/issues/3329) warning projects about a Google API shutdown.
- [Another product called Sunset Radar](https://www.producthunt.com/products/sunset-radar) launched in 2025 as a feed of end-of-life dates. This project is not related to it.

Searches on 27 December 2026 found no public, ranked list of companies with a line of code behind each row. Private tools could not be checked.

## Limits

- Public code only. The list is a sample, not a market size.
- Code can stay in a repository after a company has moved.
- Country comes from the GitHub profile, which may not be the business country.
- 20 repositories were too big to read, and 8 had gone.
- The scanner can miss calls whose address is split across files.
- The guide's provider facts were read on 27 December 2026 and can change.

## Privacy and use

- Organisations only. No personal names or emails are collected.
- Accounts named after a person were left out. The review file stores them as a hash.
- Anything that looks like a secret key is hidden.
- The tool sends no messages and opens no issues.
- [GitHub's rules](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) ban spam that uses its data. They do not clearly say whether a company list like this is allowed. Privacy and marketing law was not researched.

## Folders

| Folder | Contents |
|---|---|
| `scanner/` | The five scan steps, detection rules and tests |
| `web/` | The website (React and TypeScript) |
| `data/` | The list, the review decisions and the check results |
| `research_notes/`, `reports/` | Research behind the choice of target |

Built with Claude Code.
