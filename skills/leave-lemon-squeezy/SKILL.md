---
name: leave-lemon-squeezy
description: Plan and carry out a move off Lemon Squeezy, which stops processing payments on 31 March 2027. Use when a project uses Lemon Squeezy (lemonsqueezy, lmsqueezy, lemon.js, api.lemonsqueezy.com) for checkout, subscriptions, webhooks, license keys or buy links, or when the user asks to migrate from Lemon Squeezy to Stripe Managed Payments, Paddle, Polar or another provider. Neutral about the provider. Finds every use, writes a plan, then changes one part at a time with tests and stops for approval.
license: MIT
compatibility: The search script needs Node 18 or newer. The license server template needs Node 22.13 or newer.
metadata:
  facts-checked: "2026-12-27"
  source: https://sunset-radar-lake.vercel.app/guide/
---

# Leave Lemon Squeezy

Lemon Squeezy stops processing payments on 31 March 2027. License keys and files hosted there become unreachable after that date. This skill moves a project to another provider without locking out or double-charging customers.

It is independent. Lemon Squeezy, Stripe, Paddle and Polar did not make or approve it.

## Rules

1. **Never ask for, print or store a live key.** Read the names of environment variables, never their values.
2. **Only read from Lemon Squeezy.** Send GET requests at most. Never cancel, refund or edit anything there.
3. **Use test accounts only.** A person does every step that touches live money or live customers.
4. **Add the new provider beside the old one.** Remove nothing until the last stage.
5. **Do not guess** a price, a tax setting or which plan matches which. Stop and ask.
6. **Check names against the provider's current documentation** before you write code. These files were checked on 27 December 2026, and names change.
7. **Work on a branch, one stage per commit,** so each stage can be undone.
8. **Stop at every line marked "Ask".** Show what you did and wait for a yes.

## Start here

1. Run the search. It reads files only, and it hides anything that looks like a key.

   ```bash
   node <this skill's folder>/scripts/find.mjs /path/to/project
   ```

   It leaves out this skill's own files. Add `--json` to see every line when a list is cut short.

   If you cannot run scripts, search the project for `lemon[ _-]?squeezy`, `lmsqueezy`, `lemon.js` and `checkout/buy/` in any letter case.

2. Open only the references for the parts it found:

   | Found | Read | Why it matters |
   |---|---|---|
   | License keys | [references/license-keys.md](references/license-keys.md) | Do this first. Apps people already installed cannot be changed in a day |
   | Webhooks, status words | [references/webhooks.md](references/webhooks.md) | Decides who has access |
   | Subscriptions | [references/subscriptions.md](references/subscriptions.md) | Holds the steps that can charge someone twice |
   | Checkout, library, settings | [references/checkout.md](references/checkout.md) | New sales |
   | Buy links, pop-up | [references/buy-links.md](references/buy-links.md) | Most links are outside the code |

3. Ask the questions below, then write the plan. Do not change code yet.

## Questions only a person can answer

- Which country is the business registered in? Stripe Managed Payments covers a limited list.
- Which provider did you choose? If none, compare them for this project and recommend one, with reasons.
- Do customers install your software, and does it check a license key?
- How many people pay by PayPal? On Stripe and Paddle they must buy again. On Polar they are asked for a new way to pay.
- Do any plans bill by usage? Check that the new provider can take them.
- Which places outside the code hold buy links: emails, app stores, docs, automations?
- Who approves a change to live billing?

If the choice is Paddle or Polar, also read that company's own migration skill, which goes deeper on its own product: [Paddle](https://developer.paddle.com/.well-known/skills/paddle-migrate-lemon-squeezy/SKILL.md), [Polar](https://raw.githubusercontent.com/polarsource/agent-toolkit/main/skills/polar-migration/SKILL.md).

## Stages

The skill also holds tested starting points. Read them before you use them, and adapt them to the project:

- `templates/license-server.mjs` answers like the Lemon Squeezy license service, for a project that checks keys.
- `templates/billing.mjs` turns every provider's subscription into one shape, with one access rule and a safe webhook handler.
- `scripts/send-test-event.mjs` sends a signed, made-up webhook to a local server.
- `scripts/export-licenses.mjs` copies keys and devices out. **A person runs this one,** because it needs a live key.

Do them in order. Skip a stage if the search found nothing for it. Finish the proof before you move on.

| Stage | What you do | Proof | Ask? |
|---|---|---|---|
| 1. Find | Run the search. Write `MIGRATION.md` with every file and line, sorted by type | The report exists. No code changed | **Ask:** is anything missing, such as links outside the code? |
| 2. Plan | Add the price map, the event list, the stored IDs and the order of work | Every old variant has a match or an open question | **Ask:** provider, prices, tax and order |
| 3. License address | Put license checks behind your own address, first passing them on to Lemon Squeezy | Old and new answers match for the same key | **Ask** before releasing to customers |
| 4. Database | Add `provider` and the new ID columns | The change runs forward and back on a copy | **Ask** before any live database |
| 5. One door | Put the existing Lemon Squeezy code behind one small interface | All existing tests pass. Nothing behaves differently | |
| 6. Checkout | Add the new checkout behind a switch that is off | A test checkout works for every plan | |
| 7. Webhooks | Teach the **old** handler about moved customers. Then add the new handler next to it. Put every status check behind one access rule | Paid, renewed, failed, cancelled, repeated and `subscription_migrated` events all pass | **Ask:** read the access rules together, and have a person tick `subscription_migrated` on the live Lemon Squeezy webhook |
| 8. Accounts | Send each customer's cancel, plan change and billing page to their own provider | One test customer on each provider works | |
| 9. Buy links | Move links to your own address | The search finds none left. The outside list is written | **Ask:** who changes each outside link? |
| 10. Go live | Write a checklist. A person does it | One small real purchase, made and refunded by a person | **Ask.** You do not do this stage |
| 11. Move subscribers | Only after 4, 7 and 8 are live. Prepare the export, the batches and the checks | No customer is active in both places | **Ask** before each batch |
| 12. Clean up | Remove the old code, library, settings and webhook | No row in the database is billed by Lemon Squeezy | **Ask** |

## What to write in the plan

Use this shape for `MIGRATION.md`:

```markdown
# Moving off Lemon Squeezy
Provider: …   Decided by: …   Date: …

## What we use
| Type | File and line | What it does | Stage |

## Price map
| Old variant ID | Plan | Price | Period | Trial | Setup fee | New price ID | Status |

## Events we handle
| Lemon Squeezy event | What our code does | New event | Tested |

## Open questions
| Question | Who answers | Answer |

## Log
| Stage | Date | Commit | Proof | Approved by |
```

## Four traps that hurt paying customers

1. **Moved looks like expired.** On the Stripe route, `subscription_migrated` arrives with status `expired`. On the Polar route, `subscription_cancelled` and `subscription_expired` arrive for everyone who moves. Save who bills each customer, and ignore Lemon Squeezy once it is someone else.
2. **Cancelled is not over.** A Lemon Squeezy subscription with status `cancelled` still has access until `ends_at`.
3. **`DELETE` is not the same everywhere.** At Lemon Squeezy it cancels at the end of the period. At Stripe and Polar it ends access now.
4. **An app that cannot reach the license server.** If it locks people out when the server is gone, everyone on the old version is locked out in April.

## When you finish

Say what was changed, what was tested, what was not, and which steps are waiting for a person. Do not say the move is complete while any customer is still billed by Lemon Squeezy.
