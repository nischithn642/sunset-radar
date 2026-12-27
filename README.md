# Sunset Radar

[![A 29-second film: when a service shuts down, Sunset Radar finds the teams still using it, shows the line of code as proof, and explains how to switch.](video/launch.webp)](https://sunset-radar-lake.vercel.app/launch.mp4)

**When a service shuts down, who still uses it?** Sunset Radar reads public GitHub code, finds the teams that have to switch, shows the exact line of code as proof, and explains how to do it.

The first service it covers is **Lemon Squeezy**, which small software companies use to sell online. It [stops processing payments on 31 March 2027](https://docs.lemonsqueezy.com/migration) and says no extensions will be given. The same steps work for other services, but no other one has been added yet.

**Live site:** https://sunset-radar-lake.vercel.app · **[Watch the film with sound](https://sunset-radar-lake.vercel.app/launch.mp4)**

This is an independent project. It is not connected to Lemon Squeezy, Stripe, LightSprint or any organisation on the list.

## What is here

| Page | What it does |
|---|---|
| The 100 teams (`/`) | A picture of the service and the 100 teams tied to it, then the list, with charts that filter it, search, sorting, line-by-line proof and a CSV download |
| Switching guide (`/guide/`) | How to leave Lemon Squeezy, starting from what your code does. Five in-depth fixes: license keys, webhooks, subscriptions, checkout and buy links |
| Method (`/method/`) | How the list was made, how often it is right, and what it cannot tell you |

## Give the guide to your AI

The five fixes also come as a skill that coding tools can use. It searches your project, writes a plan, then changes one part at a time. It stops for your approval before anything that touches money or customers, and it never needs a live key to make the plan.

```
npx skills add https://sunset-radar-lake.vercel.app
```

Then ask your tool to "plan our move off Lemon Squeezy". The installer needs Node 22.20 or newer.

| Form | For | Where |
|---|---|---|
| Skill | Claude Code, Codex, Cursor and others | The command above, or [the zip](https://sunset-radar-lake.vercel.app/ai/leave-lemon-squeezy-skill.zip) |
| One Markdown file | Any AI tool | [leave-lemon-squeezy.md](https://sunset-radar-lake.vercel.app/ai/leave-lemon-squeezy.md) |
| Pages | People | [The switching guide](https://sunset-radar-lake.vercel.app/guide/) |

All three are made from one folder, [`skills/leave-lemon-squeezy/`](skills/leave-lemon-squeezy/), so they cannot disagree. It also holds code to start from:

- `find.mjs` lists every use of Lemon Squeezy in a project, and hides keys.
- `license-server.mjs` answers like Lemon Squeezy's license service, so an app only needs a new address.
- `billing.mjs` turns four companies' subscriptions into one shape, with one rule for who has access.
- `export-licenses.mjs` and `send-test-event.mjs` copy keys out and test a webhook.

**What was tested:** 24 automated tests with made-up data. A separate AI agent also used the skill on a copy of [Lemon Squeezy's own Next.js example](https://github.com/lmsqueezy/nextjs-billing), without a network. It finished the webhook step, and it found real faults in the skill: the search counted the skill's own files, missed some webhook code, and a template lost the user ID. Those are fixed. That trial has not been repeated since.

**What was not tested:** nothing has run against a live store, a live payment account or a real move. Read the code before you use it.

Why a skill and not an MCP server? A server is useful for live data. This is a one-time job with fixed steps, so a server would add something to run and trust, for no gain.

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
- [Paddle](https://developer.paddle.com/.well-known/skills/paddle-migrate-lemon-squeezy/SKILL.md), [Polar](https://github.com/polarsource/agent-toolkit), [Creem](https://creem.io/MIGRATE-LEMONSQUEEZY.md) and [Kelviq](https://github.com/kelviq/agent-toolkit) each publish an AI skill for leaving Lemon Squeezy. Each one leads to its own product. If you have chosen Paddle or Polar, read theirs too: they go deeper on their own side.
- `squeezyexit-audit` is a neutral skill, but it only reports. It does not change code.
- In November 2026, one account [opened 30 GitHub issues](https://github.com/wevote/WeVoteServer/issues/3329) warning projects about a Google API shutdown.
- [Another product called Sunset Radar](https://www.producthunt.com/products/sunset-radar) launched in 2025 as a feed of end-of-life dates. This project is not related to it.

Searches on 27 December 2026 found no public, ranked list of companies with a line of code behind each row. They also found no neutral skill that goes past the audit into code changes, tests and approvals. Private tools could not be checked.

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
| `skills/` | The switching skill, its scripts and their tests |
| `video/` | The launch film, made in code |
| `data/` | The list, the review decisions and the check results |
| `research_notes/`, `reports/` | Research behind the choice of target |

## Credits

Music in the film: "Floating Cities" Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/. It was shortened and faded.

The files in `skills/` are under the [MIT license](skills/LICENSE).

Built with Claude Code.
