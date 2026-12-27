import checkData from "../../data/check.json";
import { has, leads, meta, SIGNALS } from "./data.ts";
import { CONTACT, Out, Shell } from "./Shell.tsx";

const checks = checkData as unknown as { summary: string; rows: [string, string][] };
const n = (x: number) => x.toLocaleString("en");
const parts: [string, string][] = [["funnel", "From search to list"], ["steps", "How it works"], ["score", "How the score works"], ["right", "How often it is right"], ["wrong", "What it cannot tell you"], ["before", "Who did this before"], ["rules", "Rules it follows"]];

export default function Method() {
  const f = meta.funnel;
  const rows: [string, number][] = [["Public repositories found", f.candidates], ["Active in the last 12 months, not a copy, not archived", f.active], ["Owned by an organisation account", f.orgRepos], ["With real Lemon Squeezy code", f.withCode], ["Organisations behind them", f.orgsWithCode], ["Sell or ship something that uses it", f.product + f.kit], ["Still there after the store and test-file checks", f.eligible], ["Shown on the list", leads.length]];
  return (
    <Shell page="method">
      <div className="read">
        <header>
          <h1>How this list was made, and where it is wrong</h1>
          <p>The scan ran on 27 December 2026. It reads public code only. It needed no GitHub login and cost nothing to run.</p>
        </header>
        <nav className="toc" aria-label="On this page">{parts.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
        <div className="prose">
          <section id="funnel">
            <h2>From search to list</h2>
            <ul className="bars">{rows.map(([t, v]) => <li key={t}><span>{t}</span><b>{n(v)}</b><i style={{ width: `${(v / rows[0][1]) * 100}%` }} /></li>)}</ul>
          </section>
          <section id="steps">
            <h2>How it works</h2>
            <ol>
              <li><b>Find candidates.</b> Three sources: GitHub repository search, <Out href="https://ecosyste.ms">ecosyste.ms</Out> for projects that depend on a Lemon Squeezy package, and <Out href="https://grep.app">grep.app</Out> for lines of code.</li>
              <li><b>Keep organisations.</b> Personal accounts are dropped at this step.</li>
              <li><b>Read the code.</b> Each repository is read in memory and checked for eight kinds of use. The file, line and commit are saved. Comments and test files do not count as proof. Anything that looks like a key is hidden.</li>
              <li><b>Check the live site.</b> The homepage, up to eight pages that look like pricing or products, and some of the site's scripts are searched for a Lemon Squeezy shop link or checkout. The privacy and terms pages are read to see which payment company they name.</li>
              <li><b>Review.</b> Claude read the evidence for all {n(f.orgsWithCode)} organisations and sorted them. {f.connector} were connectors that only support Lemon Squeezy as one option, {f.vendor} were payment companies or migration tools, {f.unclear} were left out because they were copies, demos or closed products, had already moved to another provider, or showed no real use, and {f.person} were run under a person's own name. None of these are on the list.</li>
              <li><b>Test the store name.</b> When code names a shop such as acme.lemonsqueezy.com, that address is opened once. A made-up name answers "not found". Some stores answer "not activated", and <Out href="https://docs.lemonsqueezy.com/help/getting-started/activate-your-store">a store must be activated</Out> before it can sell, so those do not count as proof. {f.noStore} more organisations were dropped because their store does not exist.</li>
            </ol>
          </section>
          <section id="score">
            <h2>How the score works</h2>
            <p>The weights are a judgement. There is no evidence yet that they predict who will buy help. Use the order to decide what to read first.</p>
            <div className="scroll"><table>
              <thead><tr><th scope="col">Part</th><th scope="col">Points</th><th scope="col">Reason</th></tr></thead>
              <tbody>
                <tr><th scope="row">Work to move</th><td>0 to 40</td><td>License checks count most, then webhooks, then subscription calls. A plain link counts least.</td></tr>
                <tr><th scope="row">Proof it is in use</th><td>0 to 25</td><td>25 if Lemon Squeezy is on a live page, 20 if in a live script, 14 if the code names a store that is open.</td></tr>
                <tr><th scope="row">Recent activity</th><td>0 to 15</td><td>Up to 10 for a recent push to the code (30, 90 or 180 days). 5 if the website loads.</td></tr>
                <tr><th scope="row">Fewer easy options</th><td>0 to 10</td><td>10 if the stated country is not on Stripe's list. 5 if it uses license keys.</td></tr>
                <tr><th scope="row">Audience</th><td>0 to 10</td><td>GitHub stars. A weak sign of size, so it counts little.</td></tr>
                <tr><th scope="row">Another alternative in code</th><td>Minus 10</td><td>Paddle, Polar, Creem, Dodo, Freemius or Gumroad in the same code can mean the move has begun.</td></tr>
              </tbody>
            </table></div>
            <p>The work label comes from the first row: big is 28 points or more, medium is 14 to 27, and small is under 14. It is an estimate from public code, not a quote.</p>
            <p>Sectors are Claude's sort, based on each one-line description. Some teams could fit two, and each is in one.</p>
          </section>
          <section id="right">
            <h2>How often it is right</h2>
            <p>{checks.summary}</p>
            <div className="scroll"><table>
              <thead><tr><th scope="col">Question</th><th scope="col">Result</th></tr></thead>
              <tbody>{checks.rows.map(([q, a]) => <tr key={q}><td>{q}</td><td>{a}</td></tr>)}</tbody>
            </table></div>
          </section>
          <section id="wrong">
            <h2>What it cannot tell you</h2>
            <ul>
              <li><b>Private code is invisible.</b> Most companies keep payment code private. Larger ones are likely missing.</li>
              <li><b>Old code can stay after a move.</b> A row shows code that exists today, not money moving today.</li>
              <li><b>Live-site checks miss a lot.</b> Many sites open checkout only after login. {leads.filter((l) => l.live).length} of {leads.length} rows have live proof and {leads.filter((l) => l.use === "store").length} more name a store that is open. The other {leads.filter((l) => l.use === "code").length} rest on code alone.</li>
              <li><b>Country is self-reported.</b> It comes from the GitHub profile, and {leads.filter((l) => l.stripeRoute === "unknown").length} of {leads.length} do not state one. A profile country is not always the business country.</li>
              <li><b>Most rows are small teams.</b> {leads.filter((l) => l.stars <= 1).length} of the 100 have one GitHub star or none on the repository shown. Stars are not revenue, but many of these teams probably have little to spend.</li>
              <li><b>{leads.filter((l) => l.class === "kit").length} rows are starter kits.</b> They ship Lemon Squeezy code to their own users, who are affected too.</li>
              <li><b>The bottom of the list is weak.</b> Only {f.eligible} organisations qualified, so the list is nearly everything the scan found, not the best 100 of many.</li>
              <li><b>Nobody was contacted.</b> There are no replies, meetings or sales to report.</li>
            </ul>
          </section>
          <section id="before">
            <h2>Who did this before</h2>
            <p>The pieces exist. Searches on 27 December 2026 found no public, ranked company list with a line of code behind each row. Private tools could not be checked.</p>
            <ul>
              <li><Out href="https://www.npmjs.com/package/ls-exit">ls-exit</Out> scans your own code for Lemon Squeezy. It does not find other companies. <Out href="https://github.com/Antigravity-Comp/ls-sunset-audit">ls-sunset-audit</Out> does a similar job.</li>
              <li><Out href="https://github.com/wevote/WeVoteServer/issues/3329">SerpKite</Out> opened 30 GitHub issues in one day about Google's Custom Search shutdown, naming files and lines. It published no list or ranking.</li>
              <li><Out href="https://apify.com/lizzyyy2/github-lead-signals-ai.md">GitHub Lead Signals</Out> scores GitHub leads by technology, without a shutdown date or a line of code.</li>
              <li><Out href="https://www.understoryagency.com/signals/competitor-acquired-or-sunsetting">Understory</Out> describes the same sales trigger as a manual play.</li>
              <li><Out href="https://www.producthunt.com/products/sunset-radar">Another Sunset Radar</Out> launched on Product Hunt in 2025 as a feed of end-of-life dates. This project is not related to it.</li>
            </ul>
          </section>
          <section id="rules">
            <h2>Rules it follows</h2>
            <ul>
              <li>Organisations only. No personal accounts, commit names or emails, even public ones. Organisation accounts that carry a person's own name were left out too.</li>
              <li>No send button, no automatic messages and no GitHub issues. <Out href="https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies">GitHub's rules</Out> ban unsolicited email and bulk promotion using its data. They do not clearly say whether a company list is allowed.</li>
              <li>Short code lines with a link to the source, never whole files.</li>
              <li>An organisation that asks to be removed will be removed. <Out href={CONTACT}>Ask here</Out>.</li>
            </ul>
            <p>Kinds of use found across the list: {SIGNALS.map((s) => `${s.label.toLowerCase()} ${leads.filter((l) => has(l, s.id)).length}`).join(", ")}.</p>
          </section>
        </div>
      </div>
    </Shell>
  );
}
