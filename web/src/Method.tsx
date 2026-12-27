import type { CSSProperties } from "react";
import checkData from "../../data/check.json";
import { Fold, More } from "./bits.tsx";
import { leads, meta } from "./data.ts";
import { Icon } from "./Icon.tsx";
import { Field } from "./pictures.tsx";
import { CONTACT, Out, Shell } from "./Shell.tsx";

const checks = checkData as unknown as { summary: string; rows: [string, string][] };
const n = (x: number) => x.toLocaleString("en");
const parts: [string, string][] = [["funnel", "From search to list"], ["steps", "How it works"], ["score", "The score"], ["right", "How often it is right"], ["wrong", "What it cannot tell you"], ["before", "Similar tools"], ["rules", "Rules it follows"]];
const many = (f: (l: (typeof leads)[number]) => boolean) => leads.filter(f).length;

const POINTS: { name: string; max: number; why: string }[] = [
  { name: "Work to move", max: 40, why: "License checks count most, then webhooks, then subscription calls. A plain link counts least." },
  { name: "Proof it is in use", max: 25, why: "25 if Lemon Squeezy is on a live page, 20 if in a live script, 14 if the code names a store that is open." },
  { name: "Recent activity", max: 15, why: "Up to 10 for a recent push to the code (30, 90 or 180 days). 5 if the website loads." },
  { name: "Fewer easy options", max: 10, why: "10 if the stated country is not on Stripe's list. 5 if it uses license keys." },
  { name: "Audience", max: 10, why: "GitHub stars. A weak sign of size, so it counts little." },
];
/** "20 yes, 6 unclear, 4 no" as three counts. */
const answers = (text: string) => ["yes", "unclear", "no"].map((k) => [k, Number(new RegExp(`(\\d+) ${k}`).exec(text)![1])] as const);

export default function Method() {
  const f = meta.funnel, [first, second] = checks.rows;
  return (
    <Shell page="method">
      <div className="read">
        <header>
          <h1>How this list was made, and where it is wrong</h1>
          <p>One scan of public code, on 27 December 2026.</p>
        </header>
        <nav className="toc" aria-label="On this page">{parts.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
        <div className="prose">
          <section id="funnel">
            <h2>From search to list</h2>
            <Field steps={[[f.candidates, "projects found by search"], [f.orgRepos, "active and run by an organisation"], [f.withCode, "with real Lemon Squeezy code"], [leads.length, "teams on the list"]]} />
            <Fold title="Every step in numbers">
              <ul>
                <li>{n(f.candidates)} public repositories found. {n(f.active)} were active in the last 12 months, not a copy and not archived.</li>
                <li>{n(f.orgRepos)} of those are owned by an organisation account, and {n(f.withCode)} of them have real Lemon Squeezy code.</li>
                <li>They belong to {n(f.orgsWithCode)} organisations. {n(f.product + f.kit)} sell or ship something that uses it.</li>
                <li>{n(f.eligible)} were left after the store and test-file checks, and the first {leads.length} are shown.</li>
              </ul>
            </Fold>
          </section>
          <section id="steps">
            <h2>How it works</h2>
            <div className="stack path">
              <More title={<><Icon name="search" />Find projects that mention it</>}><p>Three sources: GitHub repository search, <Out href="https://ecosyste.ms">ecosyste.ms</Out> for projects that depend on a Lemon Squeezy package, and <Out href="https://grep.app">grep.app</Out> for lines of code. It needed no GitHub login and cost nothing to run.</p></More>
              <More title={<><Icon name="building" />Keep organisations only</>}><p>Personal accounts are dropped at this step.</p></More>
              <More title={<><Icon name="code" />Read the code</>}><p>Each repository is read in memory and checked for eight kinds of use. The file, line and commit are saved. Comments and test files do not count as proof. Anything that looks like a key is hidden.</p></More>
              <More title={<><Icon name="globe" />Check the live website</>}><p>The homepage, up to eight pages that look like pricing or products, and some of the site's scripts are searched for a Lemon Squeezy shop link or checkout. The privacy and terms pages are read to see which payment company they name.</p></More>
              <More title={<><Icon name="eye" />Review every organisation</>}><p>Claude read the evidence for all {n(f.orgsWithCode)} organisations and sorted them. {f.connector} were connectors that only support Lemon Squeezy as one option, {f.vendor} were payment companies or migration tools, {f.unclear} were left out because they were copies, demos or closed products, had already moved to another provider, or showed no real use, and {f.person} were run under a person's own name. None of these are on the list.</p></More>
              <More title={<><Icon name="shop" />Test the store name</>}><p>When code names a shop such as acme.lemonsqueezy.com, that address is opened once. A made-up name answers "not found". Some stores answer "not activated", and <Out href="https://docs.lemonsqueezy.com/help/getting-started/activate-your-store">a store must be activated</Out> before it can sell, so those do not count as proof. {f.noStore} more organisations were dropped because their store does not exist.</p></More>
            </div>
          </section>
          <section id="score">
            <h2>What the score is made of</h2>
            <figure className="points">{POINTS.map((p) => <div key={p.name} style={{ flexGrow: p.max }}><i style={{ "--w": `${p.max * 2.5}%` } as CSSProperties} /><b>{p.max}</b><span>{p.name}</span></div>)}</figure>
            <p><b>The weights are a judgement.</b> There is no evidence yet that they predict who will buy help.</p>
            <Fold title="How the points are given">
              <ul>{POINTS.map((p) => <li key={p.name}><b>{p.name}, 0 to {p.max}:</b> {p.why}</li>)}
                <li><b>Another provider in the code, minus 10:</b> Paddle, Polar, Creem, Dodo, Freemius or Gumroad in the same code can mean the move has begun.</li>
              </ul>
              <p>The work label comes from the first part: big is 28 points or more, medium is 14 to 27, and small is under 14. It is an estimate from public code, not a quote.</p>
              <p>Sectors are Claude's sort, based on each one-line description. Some teams could fit two, and each is in one.</p>
            </Fold>
          </section>
          <section id="right">
            <h2>How often it is right</h2>
            <p>We checked 50 random teams again. Would the shutdown force them to change something?</p>
            <figure className="votes">
              {[["First 30", first[1]], ["Next 20, after fixes", second[1]]].map(([name, text]) => { const v = answers(text); return <div key={name}><p><b>{name}</b> <span>{v.map(([k, c]) => `${c} ${k}`).join(", ")}</span></p><div aria-hidden="true">{v.flatMap(([k, c]) => Array.from({ length: c }, (_, i) => <i key={k + i} className={k} />))}</div></div>; })}
            </figure>
            <p><b>No person has checked the rows yet.</b> Separate Claude agents did, before the last fixes.</p>
            <Fold title="All the checks">
              <p>{checks.summary}</p>
              <div className="scroll"><table>
                <thead><tr><th scope="col">Question</th><th scope="col">Result</th></tr></thead>
                <tbody>{checks.rows.map(([q, a]) => <tr key={q}><td>{q}</td><td>{a}</td></tr>)}</tbody>
              </table></div>
            </Fold>
          </section>
          <section id="wrong">
            <h2>What it cannot tell you</h2>
            <div className="stack">
              <More title={`${many((l) => l.use === "code")} of ${leads.length} rest on code alone`}><p>{many((l) => !!l.live)} rows have live proof and {many((l) => l.use === "store")} more name a store that is open. Live-site checks miss a lot, because many sites open checkout only after login.</p></More>
              <More title="Nobody was contacted"><p>There are no replies, meetings or sales to report.</p></More>
              <More title="Private code is invisible"><p>Most companies keep payment code private. Larger ones are likely missing.</p></More>
              <More title="Old code can stay after a move"><p>A row shows code that exists today, not money moving today.</p></More>
              <More title="Most rows are small teams"><p>{many((l) => l.stars <= 1)} of the {leads.length} have one GitHub star or none on the repository shown. Stars are not revenue, but many of these teams probably have little to spend.</p></More>
              <More title={`${many((l) => l.stripeRoute === "unknown")} of ${leads.length} do not state a country`}><p>Country comes from the GitHub profile. A profile country is not always the business country.</p></More>
              <More title={`${many((l) => l.class === "kit")} rows are starter kits`}><p>They ship Lemon Squeezy code to their own users, who are affected too.</p></More>
              <More title="The bottom of the list is weak"><p>Only {f.eligible} organisations qualified, so the list is nearly everything the scan found, not the best {leads.length} of many.</p></More>
            </div>
          </section>
          <section id="before">
            <h2>Similar tools</h2>
            <p>The pieces exist. We found no public, ranked company list with a line of code behind each row.</p>
            <Fold title="The five closest ones">
              <p>From searches on 27 December 2026. Private tools could not be checked.</p>
              <ul>
                <li><Out href="https://www.npmjs.com/package/ls-exit">ls-exit</Out> scans your own code for Lemon Squeezy. It does not find other companies. <Out href="https://github.com/Antigravity-Comp/ls-sunset-audit">ls-sunset-audit</Out> does a similar job.</li>
                <li><Out href="https://github.com/wevote/WeVoteServer/issues/3329">SerpKite</Out> opened 30 GitHub issues in one day about Google's Custom Search shutdown, naming files and lines. It published no list or ranking.</li>
                <li><Out href="https://apify.com/lizzyyy2/github-lead-signals-ai.md">GitHub Lead Signals</Out> scores GitHub leads by technology, without a shutdown date or a line of code.</li>
                <li><Out href="https://www.understoryagency.com/signals/competitor-acquired-or-sunsetting">Understory</Out> describes the same sales trigger as a manual play.</li>
                <li><Out href="https://www.producthunt.com/products/sunset-radar">Another Sunset Radar</Out> launched on Product Hunt in 2025 as a feed of end-of-life dates. This project is not related to it.</li>
              </ul>
            </Fold>
          </section>
          <section id="rules">
            <h2>Rules it follows</h2>
            <ul className="ticks">
              <li>Organisations only. No personal accounts, names or emails.</li>
              <li>No automatic messages and no GitHub issues.</li>
              <li>Short code lines with a link, never whole files.</li>
              <li>Any organisation that <Out href={CONTACT}>asks to be removed</Out> will be.</li>
            </ul>
            <Fold title="Why these rules">
              <p>Organisation accounts that carry a person's own name were left out too, even when the details are public. <Out href="https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies">GitHub's rules</Out> ban unsolicited email and bulk promotion using its data. They do not clearly say whether a company list is allowed.</p>
            </Fold>
          </section>
        </div>
      </div>
    </Shell>
  );
}
