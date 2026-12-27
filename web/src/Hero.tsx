import { leads, meta, signal } from "./data.ts";
import { fixFor } from "./fixes.ts";
import { Out } from "./Shell.tsx";

/** What this is, who it helps and how it works, using the first row as a real example. */
export function Hero() {
  const l = leads[0], s = l.signals[0], e = s.evidence[0];
  return (
    <section className="hero">
      <div className="pitch">
        <h1>When a service shuts down, we find the teams still using it.</h1>
        <p>Most software depends on other companies' services. When one closes, every team on it has to switch before the deadline. We read public code to find those teams, show the proof, and explain how to switch.</p>
        <p><b>The first one we cover is Lemon Squeezy</b>, which small software companies use to sell online. <Out href={meta.target.notice}>It stops taking payments</Out> on 31&nbsp;March&nbsp;2027.</p>
        <div className="paths">
          <div><a className="btn" href="#teams">See the {leads.length} teams</a><p>For people who help companies switch. Find who may need it, with proof for each one.</p></div>
          <div><a className="btn quiet" href="/guide/">Read the switching guide</a><p>For teams on Lemon Squeezy. What to change, in what order, and who can do it.</p></div>
        </div>
      </div>
      <div className="example">
        <h2>How it works, with a real example</h2>
        <ol>
          <li><h3>We read public code</h3><p>This line is in the public code of {l.name}:</p>
            <Out href={e.url} className="code"><code>{e.code}</code></Out></li>
          <li><h3>We work out what has to change</h3><p>{signal(s.id).breaks}</p></li>
          <li><h3>We show how to fix it</h3><p>The guide covers each kind of change. <a href={fixFor(s.id)}>See the fix for this one</a>.</p></li>
        </ol>
      </div>
    </section>
  );
}
