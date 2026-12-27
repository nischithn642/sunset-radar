import { useState } from "react";
import { FIXES } from "./fixes.ts";
import { Icon } from "./Icon.tsx";
import { Horizon, Out, Shell } from "./Shell.tsx";

const LS = "https://docs.lemonsqueezy.com/migration";
function Block({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <div className="block"><pre><code>{text}</code></pre>{label && <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); })}>{ok ? "Copied" : label}</button>}</div>;
}
const Eng = () => <span className="who eng">Engineer</span>;
const Team = () => <span className="who team">Product or operations</span>;

const SEARCH = `git grep -nIiE "lemon[ _-]?squeezy|lmsqueezy"`;
const ADD = `npx skills add https://sunset-radar-lake.vercel.app`;
const INSTALL = `Claude Code:      .claude/skills/leave-lemon-squeezy/SKILL.md
Most other tools: .agents/skills/leave-lemon-squeezy/SKILL.md`;

const parts: [string, string][] = [["dates", "Dates, worked backwards"], ["find", "Find it in your code"], ["choose", "Choose where to go"], ["change", "Change the code"], ["ai", "Give it to your AI"], ["who", "Who can do what"], ["switch", "Switch without double charging"], ["done", "Before you call it done"]];

export default function Guide() {
  return (
    <Shell page="guide">
      <Horizon />
      <div className="read">
        <header>
          <h1>Leave Lemon Squeezy, starting from your code</h1>
          <p>Payment companies have written guides that end at their own product. This one starts with what your code does today, then says what to change, in what order, and who can do it. It has no preferred provider.</p>
        </header>
        <nav className="toc" aria-label="On this page">{parts.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav>
        <div className="prose">
          <section id="dates">
            <h2>Dates, worked backwards</h2>
            <div className="scroll"><table>
              <thead><tr><th scope="col">Date</th><th scope="col">What it means</th></tr></thead>
              <tbody>
                <tr><th scope="row">Mid-January 2027</th><td>Latest start <Out href={LS}>Lemon Squeezy recommends</Out>. It says the move can take up to 8 weeks.</td></tr>
                <tr><th scope="row">3 February 2027</th><td>8 weeks before the end. Start later than this and the vendor's own upper estimate no longer fits. (Our arithmetic.)</td></tr>
                <tr><th scope="row">17 March 2027</th><td>Last day a batch of subscriptions can begin its <Out href={`${LS}/guide/subscriptions`}>14-day customer notice</Out> and finish by the 31st. It leaves no time to fix anything. (Our arithmetic.)</td></tr>
                <tr><th scope="row">31 March 2027</th><td>Payments and renewals stop. <Out href={`${LS}/digital-fulfillment`}>License keys, files and links</Out> hosted on Lemon Squeezy become inaccessible.</td></tr>
              </tbody>
            </table></div>
            <p><b>If customers install your software and it checks license keys, your real date is earlier.</b> They need time to update before the old address stops answering for their key.</p>
          </section>

          <section id="find">
            <h2>Find it in your code</h2>
            <p>Run this in your repository. It lists each file and line.</p>
            <Block text={SEARCH} label="Copy" />
            <p><b>If your store has its own domain,</b> such as store.yourproduct.com, search for that too. Those links do not contain the name Lemon Squeezy.</p>
            <p>For a fuller report, there is a free third-party tool, <Out href="https://www.npmjs.com/package/ls-exit"><code>ls-exit</code></Out>. It also reads built apps and old release tags. We have read its description but not tested it.</p>
            <p>Then look where code search cannot see:</p>
            <ul>
              <li>Versions of your app that customers already have installed.</li>
              <li>Settings in your hosting account, and automations in tools such as Zapier.</li>
              <li>Buy links in emails, help pages, app store pages and videos. <Out href={LS}>None of them redirect by themselves.</Out> <a href="/guide/buy-links/">How to replace them.</a></li>
            </ul>
          </section>

          <section id="choose">
            <h2>Choose where to go</h2>
            <p>Two questions settle most of it: where is your business based, and do you sell license keys? Facts below come from each company's own pages, read on 27 December 2026. Check them again before you decide.</p>
            <div className="scroll"><table>
              <thead><tr><th scope="col">Provider</th><th scope="col">License keys</th><th scope="col">Existing card subscriptions</th><th scope="col">Business location</th><th scope="col">Listed fee</th></tr></thead>
              <tbody>
                <tr><th scope="row"><Out href={`${LS}/comparison`}>Stripe Managed Payments</Out></th><td>Not included</td><td>Most move without re-entering the card</td><td><Out href="https://docs.stripe.com/payments/managed-payments/eligibility.md">37 countries and territories</Out></td><td>3.5% plus Stripe processing fees (1.5% plus processing for Lemon Squeezy stores, through 1 December 2027)</td></tr>
                <tr><th scope="row"><Out href="https://developer.paddle.com/migrate/other-platforms/lemon-squeezy.md">Paddle</Out></th><td>Not included</td><td>Paddle can import them for eligible stores</td><td>Not checked here</td><td>5% + 50¢</td></tr>
                <tr><th scope="row"><Out href="https://polar.sh/docs/migrate-lemon-squeezy.md">Polar</Out></th><td>Move across, with activations</td><td>Saved cards can be copied</td><td><Out href="https://polar.sh/docs/merchant-of-record/supported-countries.md">Payout list</Out> includes India, Nigeria, Türkiye and South Korea</td><td><Out href="https://polar.sh/docs/merchant-of-record/fees.md">5% + 50¢</Out> on the free plan</td></tr>
                <tr><th scope="row"><Out href="https://docs.creem.io/getting-started/migrate/lemon-squeezy/technical-guide.md">Creem</Out></th><td>Included</td><td>Customers enter the card again</td><td><Out href="https://docs.creem.io/merchant-of-record/supported-countries.md">143 countries and territories</Out></td><td><Out href="https://www.creem.io/pricing">3.9% + 40¢</Out></td></tr>
                <tr><th scope="row"><Out href="https://docs.dodopayments.com/migrate-to-dodo.md">Dodo Payments</Out></th><td>Included. The tool moves keys</td><td>Not moved by the tool. Separate process</td><td>Not checked here</td><td><Out href="https://dodopayments.com/pricing">4% + 40¢</Out>, with extra charges in some cases</td></tr>
              </tbody>
            </table></div>
            <p><b>PayPal customers need help from you.</b> Their payment method <Out href={`${LS}/guide/eligibility`}>cannot move</Out>. With Stripe and Paddle they have to subscribe again. <Out href="https://polar.sh/docs/migrate-lemon-squeezy.md">Polar</Out> moves the subscription, then asks them for a new way to pay. If you still offer PayPal at checkout, turn it off now so the group stops growing.</p>
          </section>

          <section id="change">
            <h2>Change the code</h2>
            <p>Open only the fixes your search found. They are in order of how much time they need. Each one has the steps, working code, mistakes to avoid and tests.</p>
            <ol className="fixes">{FIXES.map((f) => <li key={f.slug}>{f.ids.map((id) => <span key={id} id={`fix-${id}`} className="anchor" />)}<a href={`/guide/${f.slug}/`}><b>{f.title}</b><span>{f.covers}</span><span className="doer">{f.who}</span></a></li>)}</ol>
          </section>

          <section id="ai">
            <h2>Give it to your AI</h2>
            <p>The same five fixes come in a form that coding tools can use. They plan first, change one part at a time, and stop before anything that touches money or customers.</p>
            <div className="ways">
              <div><h3>One file</h3><p>Works with any AI tool. Attach it, then ask for a plan.</p><a className="btn" href="/ai/leave-lemon-squeezy.md" download><Icon name="download" />Download the .md file</a></div>
              <div><h3>A skill</h3><p>For Claude Code, Codex, Cursor and other tools that read skills. It also has a script that finds the code and a small license server to start from.</p><a className="btn quiet" href="/ai/leave-lemon-squeezy-skill.zip" download><Icon name="download" />Download the skill (.zip)</a></div>
            </div>
            <p><b>To install the skill,</b> run this in your project. It needs Node 22.20 or newer, and it uses a <Out href="https://github.com/vercel-labs/skills">free installer</Out> that puts the files where your tool looks for them.</p>
            <Block text={ADD} label="Copy" />
            <p>Or unzip the download yourself, so that one of these files exists:</p>
            <Block text={INSTALL} />
            <p>Then ask your tool to “plan our move off Lemon Squeezy”. Read the files before you use them, as you would with any code from the internet. No live keys are needed for the plan.</p>
          </section>

          <section id="who">
            <h2>Who can do what</h2>
            <p>Much of this work is not engineering. Splitting it early is the easiest way to save engineer time.</p>
            <div className="scroll"><table>
              <thead><tr><th scope="col">Step</th><th scope="col">Can prepare it</th><th scope="col">Must approve it</th></tr></thead>
              <tbody>
                <tr><td>List products, prices, discounts and who pays by PayPal</td><td><Team /></td><td>Same person</td></tr>
                <tr><td>Export orders, customers and subscriptions</td><td><Team /></td><td>Same person</td></tr>
                <tr><td>Replace buy links, pricing page text and help pages</td><td><Team /></td><td><Eng /></td></tr>
                <tr><td>Write the customer emails</td><td><Team /></td><td>Founder</td></tr>
                <tr><td>Webhooks, access rules, license service</td><td><Eng /></td><td><Eng /></td></tr>
                <tr><td>Start moving subscriptions</td><td><Eng /></td><td>Founder and engineer</td></tr>
              </tbody>
            </table></div>
          </section>

          <section id="switch">
            <h2>Switch without double charging</h2>
            <ol>
              <li>Build and test everything in the new provider's test mode.</li>
              <li>Release the license update, if you have one.</li>
              <li>Move new sales first. Leave existing subscriptions alone.</li>
              <li>Watch real orders for a few days. Check payment, access and receipt for each.</li>
              <li>Move subscriptions in small batches. One provider bills each customer, never two.</li>
              <li>Export everything you may need for tax, then remove the old code and delete the old API key.</li>
            </ol>
            <p><b>One step cannot be undone.</b> On the Stripe route, starting the subscription migration <Out href={`${LS}/guide/subscriptions`}>blocks new Lemon Squeezy orders made through the API</Out>. Do step 3 fully before it.</p>
          </section>

          <section id="done">
            <h2>Before you call it done</h2>
            <ul>
              <li>The search command above returns nothing you did not mean to keep.</li>
              <li>A new customer can buy, get access, receive a receipt and cancel.</li>
              <li>A customer who bought two years ago can still use their key and download their file.</li>
              <li>A failed renewal does what you expect.</li>
              <li>Sending the same webhook twice changes nothing the second time.</li>
              <li>No subscription is active in both places.</li>
            </ul>
            <p>This is a technical guide, not tax or legal advice. If your new provider is not the seller of record, sales tax becomes your job.</p>
          </section>
        </div>
      </div>
    </Shell>
  );
}
