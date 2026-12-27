# Handing the switching guide to AI coding tools

Checked on 27 December 2026. No skill was installed or run. Lines marked "Inference" are my judgement. Lines marked "Not confirmed" could not be verified.

## 1. Short answer

- Build **one Agent Skill** and offer the same content as **one plain .md file**. Do not build an MCP server for this.
- Similar skills **already exist**. Paddle, Polar, Creem, Kelviq and AgentaOS each ship one, and each leads to its own product. One neutral skill exists, but it stops after an audit.
- **None found** that is neutral between providers and goes past the audit into staged code changes with tests and approval stops. **None found** that covers the code side of moving to Stripe Managed Payments. This was a search of public registries, not proof that none exists.

## 2. The Agent Skills format

Source: https://agentskills.io/specification

A skill is a folder holding `SKILL.md`, with optional `scripts/`, `references/` and `assets/`.

| Front matter field | Required | Limit |
|---|---|---|
| `name` | Yes | 64 characters; lowercase letters, numbers, hyphens; no hyphen at either end or two in a row; must match the folder name |
| `description` | Yes | 1,024 characters; say what it does and when to use it |
| `license` | No | |
| `compatibility` | No | 500 characters |
| `metadata` | No | Key and value pairs |
| `allowed-tools` | No | Experimental |

- Keep `SKILL.md` under 500 lines and about 5,000 tokens. Put detail in `references/`, one level deep, and tell the agent when to open each file (https://agentskills.io/skill-creation/best-practices.md).
- Use only these six fields. Claude Code accepts more, but claude.ai uploads fail with "Unexpected key(s) in SKILL.md frontmatter" (https://code.claude.com/docs/en/skills.md).
- Check it with `skills-ref validate ./my-skill`.

### Where each tool looks

| Tool | Project folder | Personal folder | Source |
|---|---|---|---|
| Claude Code | `.claude/skills/` | `~/.claude/skills/` | https://code.claude.com/docs/en/skills.md |
| Codex | `.agents/skills/` | `~/.agents/skills/` | https://learn.chatgpt.com/docs/build-skills.md |
| Cursor | `.agents/skills/`, `.cursor/skills/`; also reads `.claude/skills/` | `~/.agents/skills/`, `~/.cursor/skills/` | https://docs.grok.com/build/agents-window/skills.md (where cursor.com/docs/skills now redirects) |
| Gemini CLI | `.gemini/skills/`, `.agents/skills/` | `~/.gemini/skills/`, `~/.agents/skills/` | https://raw.githubusercontent.com/google-gemini/gemini-cli/main/docs/cli/skills.md |
| GitHub Copilot | `.github/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.copilot/skills/`, `~/.agents/skills/` | https://docs.github.com/en/copilot/concepts/customizations/agent-skills |
| OpenCode, Windsurf, Cline, Amp, Zed, Goose and others | `.agents/skills/` | Varies | https://github.com/vercel-labs/skills/blob/main/docs/agents.md |

Two copies cover every tool in this table: `.claude/skills/` for Claude Code and `.agents/skills/` for the rest. The Claude Code page does not list `.agents/skills/`.

Codex shows only skill **names** in its first list since CLI 0.176.0, not descriptions, so the name must say what the skill does. Source: https://learn.chatgpt.com/docs/build-skills.md

## 3. Ways to install

| Method | What the person does | What we need | Notes |
|---|---|---|---|
| Zip download | Download, unzip into the folder above | A zip on the site | Works today, no accounts. Claude Code can also load a plugin `.zip` with `claude --plugin-dir` (https://code.claude.com/docs/en/plugins/publish.md) |
| `npx skills` | `npx skills add owner/repo --skill NAME` | A public Git repository, or an address the tool accepts | Needs Node.js 22.20 or later. Finds the right folder for each tool |
| Run once | `npx skills use owner/repo@NAME --agent claude-code` | Same | Does not install. Good fit for a one-time move |
| GitHub CLI | `gh skill install OWNER/REPO` | Public repository | Public preview, needs `gh` 2.90.0. `gh skill preview` shows the content first |
| Gemini CLI | `gemini skills install URL` | Git repository or local folder | Asks for consent |
| Claude Code plugin | `claude plugin marketplace add owner/repo`, then `claude plugin install NAME@MARKETPLACE` | `.claude-plugin/marketplace.json` in the repository | Check with `claude plugin validate .` |

Sources: https://github.com/vercel-labs/skills , https://docs.github.com/en/copilot/how-tos/copilot-on-github/customize-copilot/customize-cloud-agent/add-skills , https://code.claude.com/docs/en/plugins/create-marketplace.md

- `npx skills` installs into the project by default; `-g` installs for the user, `--list` previews, and `owner/repo@v1.2.3` pins a version. It sends anonymous usage data unless `DISABLE_TELEMETRY=1` is set.
- The tool also accepts a direct `SKILL.md`, `.zip` or `.tar.gz` address and a site's `/.well-known/skills/` index. Paddle and Stripe use the second: `npx skills add https://developer.paddle.com/` and `npx skills add https://docs.stripe.com`. So the skill could be installed straight from our site **without GitHub**. Inference from the README; test it before publishing the command.
- GitHub warns that it does not verify skills and that they may hold hidden instructions or harmful scripts. Tell people to read the files first. Keep them short and plain enough to read.

## 4. Skill, .md file or MCP server

| Form | Best for | Weak at |
|---|---|---|
| Skill | A staged job in a real codebase. Loads detail only when needed and can include a search script | People who only use a chat window |
| Plain .md | Any tool, any chat, no install. Easy to read before trusting | Long text loads all at once |
| MCP server | Live data and actions: looking up products, making prices, searching current docs | Fixed instructions. Needs hosting or a local process, and usually account access |

Inference: the move is a one-time change guided by fixed steps, so a server adds setup, upkeep and a security question for no gain. The skill should instead point to the vendor's own server or docs for live facts:

- Stripe: `npx skills add https://docs.stripe.com`, and its MCP server (https://docs.stripe.com/skills.md , https://docs.stripe.com/mcp.md)
- Paddle: docs MCP server (https://developer.paddle.com/sdks/ai/agent-skills.md)
- Polar: `https://mcp.polar.sh/mcp/polar-sandbox` for testing; its docs tell agents to stay on the sandbox until the user says otherwise

## 5. What already exists

### From payment providers

| Skill or file | Covers | Misses for our reader |
|---|---|---|
| **Paddle** `paddle-migrate-lemon-squeezy`, https://developer.paddle.com/.well-known/skills/paddle-migrate-lemon-squeezy/SKILL.md . 607 installs from the Paddle site and 41 from GitHub on skills.sh | The deepest found: audit, catalog, webhooks, license keys, subscriber file, cutover, pitfalls. Reads Lemon Squeezy with GET only | Paddle only. One file of about 75 KB, past the format's advice. Says it was not run against a live store |
| **Polar** `polar-migration`, https://github.com/polarsource/agent-toolkit . 130 installs | Plan first, wait for approval, no secrets in chat, running both, clean-up gates. Marks each fact Observed, Documented or Proposed | Polar only. No code search, no field-by-field checkout map, no buy links |
| **Creem** `creem-migrate-lemonsqueezy`, https://creem.io/MIGRATE-LEMONSQUEEZY.md | Copies store data into a sandbox after one confirmation. Strict rules: sandbox only, read-only on Lemon Squeezy | Creem only. Going live and switching subscribers are listed as "coming next" |
| **Kelviq** `migrate-to-kelviq`, https://github.com/kelviq/agent-toolkit | Good code inventory and env safety, "add, don't replace", checkout, webhook and portal maps | Kelviq only |
| **AgentaOS** `agentaos-migrate-from-stripe-paddle-lemonsqueezy` (`agentaos/skills`). 3 installs | Dry run, plan, apply after a yes, link swapping | AgentaOS only |
| **Dodo Payments** `dodo-migrate` command line tool | Data copy | Not a skill |
| **Lemon Squeezy**, https://docs.lemonsqueezy.com/migration/digital-fulfillment | An official prompt for an AI tool to build file and license delivery | Delivery only, not checkout, webhooks or links |
| **Stripe**, https://docs.stripe.com/.well-known/skills/index.json | General Stripe skills | No Lemon Squeezy migration skill found in the index |

Install counts are from the skills.sh search on 27 December 2026.

### From others

- **squeezyexit-audit** (`npx skills add misssilvermaris-pm/squeezyexit-audit`) is the closest neutral match. It is a read-only audit and makes no changes. Its site also lists an MCP server. 0 stars when checked.
- **Carrykeys** has an MCP server in the official registry, published 24 December 2026: "Check what a Lemon Squeezy store loses on Stripe, and validate license keys after the move." It covers license keys only. https://carrykeys.vercel.app/docs
- **Scanners**, not skills: `sunset-scan` (`npx sunset-scan`; reads JavaScript and TypeScript, gives the closest Stripe equivalent, changes nothing), `ls-exit`, and `walker512/payment-migration-check`.
- **Miniswarm ls-to-stripe-guide** is a short, useful list of traps for the Stripe route: https://github.com/Miniswarm/ls-to-stripe-guide
- **crisp-polar-kit** sells a local MCP server and command line tool for Polar only.
- Many skills and MCP servers help you **use** Lemon Squeezy. They do not help you leave.

### What would make ours different

1. Neutral: it asks which provider, and why, before touching code.
2. It covers the Stripe Managed Payments code changes: rejected parameters, tax codes, `subscription_data.metadata` and renamed values.
3. It finds links outside the code, on custom domains, in emails and in stores.
4. It goes all the way: audit, plan, staged changes, tests, cutover, clean-up.
5. It sends people to the vendor's own skill when that is deeper. For Paddle and Polar this is honest and saves us upkeep.

Avoid the name `lemon-squeezy-migration-audit`, which squeezyexit uses. `leave-lemon-squeezy` was free on npm and gave no match on skills.sh when checked, and it says what the skill does.

## 6. How the skill should behave

Drawn from the vendor skills above and https://agentskills.io/skill-creation/best-practices.md

**Rules to put at the top**

1. Never ask for, print or store a key. Read env variable names, never values.
2. Send only GET requests to Lemon Squeezy. Never cancel, refund or edit there.
3. Use sandbox or test keys only. A person does every live step.
4. Add the new provider beside the old one. Remove nothing until the last stage.
5. If a price, tax setting or plan match is unclear, stop and ask. Never guess.
6. Check parameter names against current vendor docs before writing code.
7. Work on a branch, one stage per commit, so each stage can be undone.

**Stages and stops**

| Stage | Agent does | Proof before moving on | Person must approve |
|---|---|---|---|
| 1. Audit | Lists every use with file and line. Changes nothing | Report file written | Yes: is the list complete? What is outside the code? |
| 2. Plan | Writes the provider, plan map and price map | Every old variant has a match or an open question | Yes: provider, prices, tax |
| 3. Database | Adds `provider` and new ID columns | Migration runs forward and back on a copy | Yes, before any production database |
| 4. Interface | Puts existing Lemon Squeezy code behind one internal interface | Existing tests pass, no change in behaviour | No |
| 5. Checkout | Adds the new checkout behind a switch, default off | A session is created for every plan in the sandbox | No |
| 6. Webhooks | Adds the new route: signature check, duplicate check, access rules | Paid, renewed, failed, cancelled and repeated events pass | Yes: read the access rules |
| 7. Portal, keys, files | Routes each customer to their own provider | One test customer on each provider | No |
| 8. Links | Replaces links with own addresses | No old links left in the code; list of outside links given | Yes: the outside list |
| 9. Go live | Gives a checklist only | One real small purchase, made and refunded by a person | Yes. The agent does not do this stage |
| 10. Clean up | Removes old code | No row in the database bills on Lemon Squeezy | Yes |

**Suggested folder**

```
leave-lemon-squeezy/
  SKILL.md                     rules, stages, stops (under 500 lines)
  references/
    stripe-managed-payments.md field map, rejected parameters, tax codes
    paddle.md                  field map, link to Paddle's own skill
    polar.md                   field map, link to Polar's own skill
    webhooks.md                event map and test events
    links.md                   where buy links hide
    licenses-and-files.md
  scripts/
    find-usage.mjs             read-only search, never prints env values
  assets/
    plan-template.md
```

Offer the plain .md as the same rules and stages in one file, with one provider's reference included. Generate both from one source so they cannot drift apart.

**Before publishing**

- Run it on two or three small open-source apps that use Lemon Squeezy, and read the full agent log, not only the result. The best-practice page recommends this.
- State the date the facts were checked, and what was and was not tested. Paddle does this.
- Say plainly that Lemon Squeezy, Stripe, Paddle and Polar did not make or approve it.

## 7. Not confirmed

- Whether `npx skills add` works from our own site address. It is documented; I did not test it.
- What the squeezyexit MCP server does. Its site lists the address; I did not connect to it.
- Whether AI tools write outdated Stripe names in practice. Likely, not tested.
- Whether a skill exists outside skills.sh, npm, GitHub, the official MCP registry and vendor docs, which are the places searched.
- The Cursor page now sits on a different company's docs site after a redirect. Check the folder paths in the product before printing them.
