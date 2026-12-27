import { useState } from "react";
import { Fold } from "./bits.tsx";
import { leads, needs } from "./data.ts";
import { FIXES } from "./fixes.ts";
import { Icon } from "./Icon.tsx";
import { Horizon, Out, Shell } from "./Shell.tsx";

const LS = "https://docs.lemonsqueezy.com/migration";
function Block({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <div className="block"><pre><code>{text}</code></pre>{label && <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); })}>{ok ? "Copied" : label}</button>}</div>;
}

const SEARCH = `git grep -nIiE "lemon[ _-]?squeezy|lmsqueezy"`;
const ADD = `npx skills add https://sunset-radar-lake.vercel.app`;
const INSTALL = `Claude Code:      .claude/skills/leave-lemon-squeezy/SKILL.md
Most other tools: .agents/skills/leave-lemon-squeezy/SKILL.md`;

const parts: [string, string][] = [["dates", "Dates"], ["find", "Find it"], ["choose", "Choose where to go"], ["change", "Change the code"], ["ai", "Give it to your AI"], ["who", "Who does what"], ["switch", "Switch safely"], ["done", "Final check"]];

/** Days from 1 January to 31 March 2027, as a share of the width. */
const day = (iso: string) => ((Date.parse(iso) - Date.parse("2027-01-01")) / (Date.parse("2027-04-01") - Date.parse("2027-01-01"))) * 100;
const PLAN: { from: string; to: string; name: string; when: string; tone: string }[] = [
  { from: "2027-01-01", to: "2027-01-16", name: "Start by mid-January", when: "Lemon Squeezy's advice", tone: "calm" },
  { from: "2027-02-03", to: "2027-04-01", name: "The move, up to 8 weeks", when: "3 Feb is the last start that fits", tone: "work" },
  { from: "2027-03-17", to: "2027-04-01", name: "Customer notice, 14 days", when: "17 Mar is the last day to send it", tone: "late" },
];

type Mark = "yes" | "no" | "part";
const PROVIDERS: { name: string; href: string; keys: [Mark, string]; cards: [Mark, string]; fee: string }[] = [
  { name: "Stripe Managed Payments", href: `${LS}/comparison`, keys: ["no", "Not included"], cards: ["yes", "Most move"], fee: "3.5% + processing" },
  { name: "Paddle", href: "https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md", keys: ["no", "Not included"], cards: ["part", "Eligible stores"], fee: "5% + 50¢" },
  { name: "Polar", href: "https://polar.sh/docs/migrate-lemon-squeezy.md", keys: ["yes", "Keys move across"], cards: ["yes", "Can be copied"], fee: "5% + 50¢" },
  { name: "Creem", href: "https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md", keys: ["yes", "Included"], cards: ["no", "Entered again"], fee: "3.9% + 40¢" },
  { name: "Dodo Payments", href: "https://docs.dodopayments.com/migrate-to-dodo.md", keys: ["yes", "Tool moves keys"], cards: ["part", "Separate process"], fee: "4% + 40¢" },
];
const Cell = ({ v: [mark, text] }: { v: [Mark, string] }) => <td><span className={`mark-${mark}`}>{mark === "part" ? <i aria-hidden="true" /> : <Icon name={mark === "yes" ? "check" : "close"} />}{text}</span></td>;

const STEPS = ["Test", "Update app", "New sales", "Watch", "Batches", "Clean up"];

export default function Guide() {
  return (
    <Shell page="guide">
      <Horizon />
      <div className="read">
        <header>
          <h1>Leave Lemon Squeezy, starting from your code</h1>
          <p>Open only the parts your code uses. No preferred provider.</p>
        </header>
        <nav className="toc" aria-label="On this page">{parts.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
        <div className="prose">
          <section id="dates">
            <h2>Dates, worked backwards</h2>
            <figure className="plan">
              {PLAN.map((p) => <div key={p.name}><p><b>{p.name}</b> <span>{p.when}</span></p><i className={p.tone} style={{ marginLeft: `${day(p.from)}%`, width: `${day(p.to) - day(p.from)}%` }} /></div>)}
              <ol aria-hidden="true"><li>Jan</li><li>Feb</li><li>Mar</li><li>Payments stop</li></ol>
            </figure>
            <p><b>Does your app check license keys?</b> Start earlier. Customers need time to install the update.</p>
            <Fold title="Where these dates come from">
              <ul>
                <li><b>Mid-January 2027:</b> the latest start <Out href={LS}>Lemon Squeezy recommends</Out>. It says the move can take up to 8 weeks.</li>
                <li><b>3 February 2027:</b> 8 weeks before the end. Our arithmetic.</li>
                <li><b>17 March 2027:</b> the last day a batch of subscriptions can begin its <Out href={`${LS}/guide/subscriptions`}>14-day customer notice</Out> and finish by the 31st. It leaves no time to fix anything. Our arithmetic.</li>
                <li><b>31 March 2027:</b> payments and renewals stop. <Out href={`${LS}/digital-fulfillment`}>License keys, files and links</Out> hosted on Lemon Squeezy become inaccessible.</li>
              </ul>
            </Fold>
          </section>

          <section id="find">
            <h2>Find it in your code</h2>
            <Block text={SEARCH} label="Copy" />
            <p>This search cannot see these places. Check them by hand:</p>
            <ul className="places">
              <li><Icon name="phone" />Installed apps</li><li><Icon name="gear" />Hosting settings</li><li><Icon name="repeat" />Zapier and similar</li><li><Icon name="mail" />Emails and help pages</li><li><Icon name="globe" />Your store's own domain</li>
            </ul>
            <Fold title="More on finding every use">
              <ul>
                <li>A store on its own domain, such as store.yourproduct.com, does not contain the name Lemon Squeezy. Search for that address too.</li>
                <li>Buy links also sit in app store pages and videos. <Out href={LS}>None of them redirect by themselves.</Out> <a href="/guide/buy-links/">How to replace them</a></li>
                <li>A free third-party tool, <Out href="https://www.npmjs.com/package/ls-exit"><code>ls-exit</code></Out>, gives a fuller report. It also reads built apps and old release tags. We have read its description but not tested it.</li>
              </ul>
            </Fold>
          </section>

          <section id="choose">
            <h2>Choose where to go</h2>
            <div className="scroll"><table className="match">
              <thead><tr><th scope="col">Provider</th><th scope="col">License keys</th><th scope="col">Saved cards</th><th scope="col">Listed fee</th></tr></thead>
              <tbody>{PROVIDERS.map((p) => <tr key={p.name}><th scope="row"><Out href={p.href}>{p.name}</Out></th><Cell v={p.keys} /><Cell v={p.cards} /><td>{p.fee}</td></tr>)}</tbody>
            </table></div>
            <p><b>PayPal customers have to act.</b> Turn PayPal off at checkout now, so that group stops growing.</p>
            <Fold title="Countries, fees in full and PayPal">
              <p>These facts come from each company's own pages, read on 27 December 2026. Check them again before you decide.</p>
              <ul>
                <li><b>Stripe Managed Payments:</b> open to businesses in <Out href="https://docs.stripe.com/payments/managed-payments/eligibility.md">37 countries and territories</Out>. 3.5% plus Stripe processing fees. For Lemon Squeezy stores, 1.5% plus processing through 1 December 2027.</li>
                <li><b>Paddle:</b> can import card subscriptions for eligible stores. Countries not checked here.</li>
                <li><b>Polar:</b> its <Out href="https://polar.sh/docs/merchant-of-record/supported-countries.md">payout list</Out> includes India, Nigeria, Türkiye and South Korea. The fee is for the <Out href="https://polar.sh/docs/merchant-of-record/fees.md">free plan</Out>. Activations move with the keys.</li>
                <li><b>Creem:</b> <Out href="https://docs.creem.io/merchant-of-record/supported-countries.md">143 countries and territories</Out>. <Out href="https://www.creem.io/pricing">Pricing</Out>.</li>
                <li><b>Dodo Payments:</b> countries not checked here. <Out href="https://dodopayments.com/pricing">Extra charges</Out> apply in some cases.</li>
                <li><b>PayPal:</b> the payment method <Out href={`${LS}/guide/eligibility`}>cannot move</Out>. With Stripe and Paddle, those customers have to subscribe again. <Out href="https://polar.sh/docs/migrate-lemon-squeezy.md">Polar</Out> moves the subscription, then asks them for a new way to pay.</li>
              </ul>
            </Fold>
          </section>

          <section id="change">
            <h2>Change the code</h2>
            <p>Five fixes with working code and tests. The bar shows how many of our {leads.length} teams need each one.</p>
            <ol className="fixes">{FIXES.map((f) => { const n = needs(f.ids); return <li key={f.slug}>{f.ids.map((id) => <span key={id} id={`fix-${id}`} className="anchor" />)}<a href={`/guide/${f.slug}/`}><Icon name={f.icon} /><b>{f.title}</b><span className="doer">{f.who}</span><span className="share"><i style={{ width: `${n}%` }} /></span><em>{n}</em></a></li>; })}</ol>
          </section>

          <section id="ai">
            <h2>Give it to your AI</h2>
            <p>It plans first, changes one part at a time, and stops before anything that touches money.</p>
            <div className="ways">
              <div><h3>One file</h3><p>For any AI tool.</p><a className="btn" href="/ai/leave-lemon-squeezy.md" download><Icon name="download" />Download the .md file</a></div>
              <div><h3>A skill</h3><p>For Claude Code, Codex and Cursor.</p><a className="btn quiet" href="/ai/leave-lemon-squeezy-skill.zip" download><Icon name="download" />Download the skill (.zip)</a></div>
            </div>
            <Block text={ADD} label="Copy" />
            <Fold title="Help with installing">
              <p>The command needs Node 22.20 or newer. It uses a <Out href="https://github.com/vercel-labs/skills">free installer</Out> that puts the files where your tool looks for them. Or unzip the download yourself, so that one of these files exists:</p>
              <Block text={INSTALL} />
              <p>Then ask your tool to “plan our move off Lemon Squeezy”. Read the files before you use them, as you would with any code from the internet. No live keys are needed for the plan.</p>
            </Fold>
          </section>

          <section id="who">
            <h2>Who does what</h2>
            <div className="lanes">
              <div><h3>Product or operations</h3><ul><li>List products, prices and PayPal customers</li><li>Export orders and customers</li><li>Replace buy links and help pages <span>Engineer approves</span></li><li>Write the customer emails <span>Founder approves</span></li></ul></div>
              <div><h3>Engineer</h3><ul><li>Webhooks and access rules</li><li>License service</li><li>Start moving subscriptions <span>Founder approves too</span></li></ul></div>
            </div>
          </section>

          <section id="switch">
            <h2>Switch without double charging</h2>
            <figure className="tracks" aria-label="New sales move at step 3. Existing subscriptions stay on Lemon Squeezy until step 5, then move in batches.">
              <ol>{STEPS.map((s, i) => <li key={s}><b>{i + 1}</b>{s}</li>)}</ol>
              <p>New sales</p><div><i className="old" style={{ gridColumn: "1 / 3" }}>Lemon Squeezy</i><i className="new" style={{ gridColumn: "3 / 7" }}>New provider</i></div>
              <p>Existing subscriptions</p><div><i className="old" style={{ gridColumn: "1 / 5" }}>Lemon Squeezy</i><i className="mix" style={{ gridColumn: "5 / 6" }} /><i className="new" style={{ gridColumn: "6 / 7" }}>New</i></div>
            </figure>
            <p><b>Step 5 cannot be undone.</b> On the Stripe route it <Out href={`${LS}/guide/subscriptions`}>blocks new Lemon Squeezy orders made through the API</Out>. Finish step 3 first.</p>
            <Fold title="The six steps in full">
              <ol>
                <li>Build and test everything in the new provider's test mode.</li>
                <li>Release the license update, if you have one.</li>
                <li>Move new sales first. Leave existing subscriptions alone.</li>
                <li>Watch real orders for a few days. Check payment, access and receipt for each.</li>
                <li>Move subscriptions in small batches. One provider bills each customer, never two.</li>
                <li>Export everything you may need for tax, then remove the old code and delete the old API key.</li>
              </ol>
            </Fold>
          </section>

          <section id="done">
            <h2>Before you call it done</h2>
            <ul className="ticks">
              <li>The search above finds nothing you did not mean to keep.</li>
              <li>A new customer can buy, get access and cancel.</li>
              <li>A customer from two years ago can still use their key.</li>
              <li>A failed renewal does what you expect.</li>
              <li>The same webhook sent twice changes nothing.</li>
              <li>No subscription is active in both places.</li>
            </ul>
            <p>This is a technical guide, not tax or legal advice. If your new provider is not the seller of record, sales tax becomes your job.</p>
          </section>
        </div>
      </div>
    </Shell>
  );
}
