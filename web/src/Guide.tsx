import { useState, type ReactNode } from "react";
import type { SignalId } from "./data.ts";
import { Horizon, Out, Shell } from "./Shell.tsx";

const LS = "https://docs.lemonsqueezy.com/migration";
function Block({ text, label }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <div className="block"><pre><code>{text}</code></pre>{label && <button type="button" onClick={() => navigator.clipboard.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); })}>{ok ? "Copied" : label}</button>}</div>;
}
const Eng = () => <span className="who eng">Engineer</span>;
const Team = () => <span className="who team">Product or operations</span>;

const SEARCH = `git grep -nIiE "lemon[ _-]?squeezy|lmsqueezy"`;
const LICENSE = `// Before: the address is fixed inside an app that is already on customers' computers.
const LICENSE_API = "https://api.lemonsqueezy.com/v1/licenses";

// After: your own domain. You can change what sits behind it without another release.
const LICENSE_API = "https://licenses.yourproduct.com/v1/licenses";`;
const CHECKOUT = `const session = await stripe.checkout.sessions.create({
  mode: "subscription",
  line_items: [{ price: PRICE_ID, quantity: 1 }],
  managed_payments: { enabled: true }, // Stripe acts as the seller and handles sales tax
  client_reference_id: user.id,        // replaces Lemon Squeezy's checkout custom data
  success_url: "https://yourproduct.com/thanks",
});`;
const PROMPT = `Read this repository and write a plan to move it off Lemon Squeezy, which stops processing payments on 31 March 2027. Do not change any code yet.

1. List every place that uses Lemon Squeezy, with file and line. Search for "lemonsqueezy", "lemon squeezy", "lemon_squeezy" and "lmsqueezy" in any letter case. Include tests, environment files, docs and emails.
2. Sort them into: license checks, webhooks, subscription calls, checkout creation, overlay script, plain links, settings.
3. For license checks, say whether the call ships inside something customers install. If it does, put it first in the plan.
4. For webhooks, list each event we handle and what our code does when it arrives. Say what happens if the same event arrives twice.
5. List the Lemon Squeezy IDs we store in our database and what depends on them.
6. Propose small pull requests in a safe order. New sales move first. Existing subscriptions keep working on Lemon Squeezy until each one has moved.
7. Mark each step as safe for a product person to prepare, or as needing an engineer. Anything that touches money, access or license checks needs an engineer.
8. List the questions only a person can answer, such as our business country and which provider we chose.

Read the provider's current docs before naming any API field. Never ask me to paste a live key into this chat.`;

const parts: [string, string][] = [["dates", "Dates, worked backwards"], ["find", "Find it in your code"], ["choose", "Choose where to go"], ["change", "Change the code"], ["who", "Who can do what"], ["switch", "Switch without double charging"], ["prompt", "Prompt for a coding agent"], ["done", "Before you call it done"]];

/** ids: the kinds of change on the ranked list that this part fixes. The list links here. */
function Change({ title, who, ids, children }: { title: string; who: ReactNode; ids: SignalId[]; children: ReactNode }) {
  return <>{ids.map((id) => <span key={id} id={`fix-${id}`} className="anchor" />)}<h3>{title}</h3><p>{who}</p>{children}</>;
}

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
            <p>For a fuller report, there is a free third-party tool, <Out href="https://www.npmjs.com/package/ls-exit"><code>ls-exit</code></Out>. It also reads built apps and old release tags. We have read its description but not tested it.</p>
            <p>Then look where code search cannot see:</p>
            <ul>
              <li>Versions of your app that customers already have installed.</li>
              <li>Settings in your hosting account, and automations in tools such as Zapier.</li>
              <li>Buy links in emails, help pages, app store pages and videos. <Out href={LS}>None of them redirect by themselves.</Out></li>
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
            <p>PayPal subscriptions <Out href={LS}>cannot be moved to anyone</Out>. Those customers have to subscribe again. If you still offer PayPal at checkout, turn it off now so the group stops growing.</p>
          </section>

          <section id="change">
            <h2>Change the code</h2>
            <p>Do only the parts your search found. They are in order of how much time they need.</p>
            <Change ids={["license"]} title="License checks" who={<><Eng /> writes it. Start this first.</>}>
              <p>Move the check to an address you own, and release that update early. Behind the address, keep the same keys, activation limits and activation IDs. Lemon Squeezy says that if your service <Out href={`${LS}/digital-fulfillment`}>matches its License API</Out>, the app only needs a new base address.</p>
              <Block text={LICENSE} />
              <p>Decide what happens when the check fails. An app that locks people out because a server is gone will lock out everyone who has not updated.</p>
            </Change>
            <Change ids={["webhook"]} title="Webhooks" who={<><Eng /> writes it and approves it.</>}>
              <p>Add a second handler. Keep the Lemon Squeezy one running until the last subscription has moved. The matches are close, not exact.</p>
              <div className="scroll"><table>
                <thead><tr><th scope="col">Lemon Squeezy</th><th scope="col">Stripe</th><th scope="col">Paddle</th></tr></thead>
                <tbody>
                  <tr><td><code>order_created</code></td><td><code>checkout.session.completed</code>, then check the payment status</td><td><code>transaction.completed</code></td></tr>
                  <tr><td><code>subscription_payment_success</code></td><td><code>invoice.paid</code></td><td><code>transaction.completed</code></td></tr>
                  <tr><td><code>subscription_payment_failed</code></td><td><code>invoice.payment_failed</code></td><td><code>transaction.payment_failed</code></td></tr>
                  <tr><td><code>subscription_updated</code></td><td><code>customer.subscription.updated</code></td><td><code>subscription.updated</code></td></tr>
                  <tr><td><code>subscription_expired</code></td><td><code>customer.subscription.deleted</code></td><td><code>subscription.canceled</code></td></tr>
                </tbody>
              </table></div>
              <p>Sources: <Out href={`${LS}/guide/go-live`}>Lemon Squeezy</Out> and <Out href="https://developer.paddle.com/migrate/other-platforms/lemon-squeezy/data-and-workflow-mapping.md">Paddle</Out>. Two traps:</p>
              <ul>
                <li><b>Expired does not always mean lost.</b> When a subscription moves to Stripe, Lemon Squeezy <Out href={`${LS}/digital-fulfillment`}>may report it as expired</Out>. Check for <code>subscription_migrated</code> before you remove access.</li>
                <li><b>The same event can arrive twice.</b> Save the event ID and skip repeats, or a customer may get two keys.</li>
              </ul>
            </Change>
            <Change ids={["subscription"]} title="Subscription calls" who={<><Eng /></>}>
              <p>Keep the Lemon Squeezy and new IDs in separate columns. Add a column that says who bills this customer. Send plan changes and cancellations to that provider only.</p>
            </Change>
            <Change ids={["api", "sdk", "config"]} title="Creating a checkout" who={<><Eng /> changes the call. <Team /> tests it.</>}>
              <p>This is the Stripe version. <Out href="https://docs.stripe.com/payments/managed-payments/update-checkout.md">Stripe asks for</Out> API version <code>2025-03-31.basil</code> or later.</p>
              <Block text={CHECKOUT} />
              <p>In the same change, remove the Lemon Squeezy library and replace its keys and IDs in your settings with the new provider's.</p>
            </Change>
            <Change ids={["link", "overlay"]} title="Buy links and the pop-up checkout" who={<><Team /> can prepare it. <Eng /> approves the merge.</>}>
              <p>Remove <code>lemon.js</code> and the <code>lemonsqueezy-button</code> class. Replace each link with the new one. Put the links in one file so the next change is one edit.</p>
            </Change>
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

          <section id="prompt">
            <h2>Prompt for a coding agent</h2>
            <p>Works in Claude Code, Codex, Cursor or a similar tool. It asks for a plan only. Read the plan before any code changes.</p>
            <Block text={PROMPT} label="Copy prompt" />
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
