import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { countryName, has, leads, longDate, meta, opening, SIGNALS, signal, USE, type Lead, type SignalId } from "./data.ts";
import { Horizon, Out, Shell } from "./Shell.tsx";

type Toggle = "confirmed" | "elsewhere";
const TOGGLES: { id: Toggle; label: string; test: (l: Lead) => boolean }[] = [
  { id: "confirmed", label: "Store confirmed", test: (l) => l.use !== "code" },
  { id: "elsewhere", label: "Country not on Stripe's list", test: (l) => l.stripeRoute === "not-listed" },
];

function Check({ on }: { on: boolean }) {
  return <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="check">{on && <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />}</svg>;
}

function Proof({ l }: { l: Lead }) {
  const [copied, setCopied] = useState(false);
  const line = opening(l);
  const rows: [string, number, string][] = [
    ["Work to move", l.parts.work, "of 40"], ["Proof it is in use", l.parts.proof, "of 25"], ["Recent activity", l.parts.activity, "of 15"],
    ["Fewer easy options", l.parts.options, "of 10"], ["Audience (GitHub stars)", l.parts.size, "of 10"],
  ];
  return (
    <article className="proof" aria-label={`Evidence for ${l.name}`}>
      <h2>{l.site ? <Out href={l.site}>{l.name}</Out> : l.name}</h2>
      <p className="what">{l.what}{l.class === "kit" && " Others build on this code, so the change reaches them too."}</p>
      <div className="say">
        <p>{line}</p>
        <button type="button" onClick={() => navigator.clipboard.writeText(line).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); })}>{copied ? "Copied" : "Copy this summary"}</button>
      </div>
      <h3>Lines in their public code</h3>
      <ol className="lines">
        {l.signals.map((s) => (
          <li key={s.id}>
            <h4>{signal(s.id).label} <span>{s.files === 1 ? "1 file" : `${s.files} files`}</span></h4>
            <p>{signal(s.id).breaks}</p>
            {s.evidence.slice(0, 1).map((e) => (
              <Out key={e.url} href={e.url} className="code"><span className="path">{e.path}<em>:{e.line}</em></span><code>{e.code}</code></Out>
            ))}
          </li>
        ))}
      </ol>
      <h3>Other facts</h3>
      <dl>
        <dt>Store</dt><dd>{l.store ? <>The code names <span className="mono">{l.store}.lemonsqueezy.com</span>, {l.storeOpen ? "and that store is open." : "which exists but is not activated. A store must be activated before it can sell."}</> : "The code does not name one."}</dd>
        <dt>Live site</dt><dd>{l.live ? <>Lemon Squeezy found on <Out href={l.live.url}>{l.live.kind === "page" ? "this page" : "a script on their site"}</Out></> : l.siteUp ? "Site loads. No Lemon Squeezy link found on the pages checked." : l.site ? "Site did not load when checked." : "No website listed."}</dd>
        <dt>Stripe's successor</dt><dd>{l.stripeRoute === "unknown" ? "Country not stated, so eligibility is unknown." : l.stripeRoute === "listed" ? `Profile says ${countryName(l.country!)}, which is on the supported list.` : `Profile says ${countryName(l.country!)}, which is not on the supported list.`}</dd>
        <dt>Other providers in code</dt><dd>{l.others.length ? l.others.join(", ") : "None found."}</dd>
        <dt>Repository</dt><dd><Out href={`https://github.com/${l.repo}`}>{l.repo}</Out>, {l.stars.toLocaleString("en")} stars, last push {longDate(l.pushed)}</dd>
      </dl>
      <details><summary>Why {l.score} points</summary>
        <table><tbody>{rows.map(([n, v, of]) => <tr key={n}><th scope="row">{n}</th><td>{v}</td><td>{of}</td></tr>)}{l.parts.moving < 0 && <tr><th scope="row">Another alternative already in code</th><td>{l.parts.moving}</td><td /></tr>}</tbody></table>
      </details>
    </article>
  );
}

export default function Radar() {
  const [query, setQuery] = useState("");
  const [toggles, setToggles] = useState<Toggle[]>([]);
  const [uses, setUses] = useState<SignalId[]>([]);
  const [open, setOpen] = useState<string | null>(leads[0]?.org ?? null);
  const [narrow, setNarrow] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = matchMedia("(max-width: 1080px)");
    const set = () => setNarrow(mq.matches);
    set(); if (mq.matches) setOpen(null);
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  useEffect(() => { panel.current?.scrollTo({ top: 0 }); }, [open]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => uses.every((u) => has(l, u)) && toggles.every((t) => TOGGLES.find((x) => x.id === t)!.test(l))
      && (!q || [l.name, l.org, l.what, l.site, l.country && countryName(l.country)].some((x) => x?.toLowerCase().includes(q))));
  }, [query, toggles, uses]);
  const flip = <T,>(list: T[], x: T) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);
  const current = shown.find((l) => l.org === open) ?? (narrow ? null : shown[0] ?? null);
  const filtered = query || toggles.length || uses.length;
  const clear = () => { setQuery(""); setToggles([]); setUses([]); };

  return (
    <Shell page="radar">
      <section className="intro">
        <h1>{leads.length} organisations still have Lemon Squeezy in their public code. It stops taking payments on 31&nbsp;March&nbsp;2027.</h1>
        <p>Lemon Squeezy handles checkout, tax and license keys for software sellers. Its <Out href={meta.target.notice}>shutdown notice</Out> says every store must move and no extensions will be given. Each row below links to the exact line of code.</p>
      </section>
      <Horizon />

      <section className="tools" aria-label="Filters">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, product or country" aria-label="Search organisations" />
        <div className="toggles">{TOGGLES.map((t) => <button key={t.id} type="button" aria-pressed={toggles.includes(t.id)} onClick={() => setToggles(flip(toggles, t.id))}><Check on={toggles.includes(t.id)} />{t.label} <span>{leads.filter(t.test).length}</span></button>)}</div>
        <p role="status">{filtered ? <>{shown.length} of {leads.length} shown. <button type="button" className="plain" onClick={clear}>Clear filters</button></> : `All ${leads.length} shown, highest score first.`}</p>
        <a className="csv" href="/leads.csv" download>Download CSV</a>
      </section>

      <div className="board">
        <table className="list">
          <thead>
            <tr>
              <th scope="col" className="r">#</th><th scope="col">Organisation</th>
              {SIGNALS.map((s) => <th key={s.id} scope="col" className="sig"><button type="button" aria-pressed={uses.includes(s.id)} onClick={() => setUses(flip(uses, s.id))} title={`Show only organisations with: ${s.label}`}><span>{s.short}</span><b>{leads.filter((l) => has(l, s.id)).length}</b></button></th>)}
              <th scope="col" className="r">Score</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => {
              const on = current?.org === l.org;
              return (
                <Fragment key={l.org}>
                  <tr className={on ? "on" : undefined} onClick={() => setOpen(on && narrow ? null : l.org)}>
                    <td className="r rank">{l.rank}</td>
                    <th scope="row"><button type="button" aria-expanded={narrow ? on : undefined} aria-current={!narrow && on ? "true" : undefined}>{l.name}</button>{l.use !== "code" && <span className="tag">{USE[l.use]}</span>}<span className="what">{l.what}</span>
                      <span className="words">{l.signals.slice(0, 4).map((s) => signal(s.id).short).join(", ")}</span></th>
                    {SIGNALS.map((s) => <td key={s.id} className="sig"><i className={has(l, s.id) ? "yes" : undefined} />{<span className="sr">{has(l, s.id) ? "yes" : "no"}</span>}</td>)}
                    <td className="r score">{l.score}</td>
                  </tr>
                  {on && narrow && <tr className="inline"><td colSpan={3 + SIGNALS.length}><Proof l={l} /></td></tr>}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {!shown.length && <p className="empty">No organisation matches these filters. <button type="button" className="plain" onClick={clear}>Clear filters</button></p>}
        {!narrow && <div className="side" ref={panel}>{current && <Proof key={current.org} l={current} />}</div>}
      </div>
      <p className="caveat">A row means public code refers to Lemon Squeezy. It does not prove the organisation still sells through it. Rows marked "Store exists" or "Seen on their live site" have a second proof. <a href="/method/">See how rows were checked</a>.</p>
    </Shell>
  );
}
