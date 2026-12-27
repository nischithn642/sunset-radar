import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { countryName, has, leads, longDate, opening, SECTORS, SIGNALS, signal, USE, WORK, workOf, type Lead } from "./data.ts";
import { Hero } from "./Hero.tsx";
import { Icon } from "./Icon.tsx";
import { Horizon, Out, Shell } from "./Shell.tsx";
import { fixFor } from "./fixes.ts";

const PAGE = 20;
type Key = "sector" | "change" | "proof" | "work" | "country";
type Option = { value: string; label: string; test: (l: Lead) => boolean };
const countries = [...new Set(leads.flatMap((l) => l.country ?? []))].map((c) => ({ value: c, label: countryName(c), test: (l: Lead) => l.country === c })).sort((a, b) => a.label.localeCompare(b.label));
const FILTERS: Record<Key, { label: string; any: string; options: Option[] }> = {
  sector: { label: "Sector", any: "All sectors", options: SECTORS.map(({ name }) => ({ value: name, label: name, test: (l) => l.sector === name })) },
  change: { label: "What has to change", any: "Anything", options: SIGNALS.map((s) => ({ value: s.id, label: s.plain, test: (l) => has(l, s.id) })) },
  proof: { label: "How sure we are", any: "Any proof", options: [
    { value: "confirmed", label: "Seen outside the code", test: (l) => l.use !== "code" },
    ...(["live", "store", "code"] as const).map((u) => ({ value: u, label: USE[u].tag, test: (l: Lead) => l.use === u })),
  ] },
  work: { label: "Work to switch", any: "Any amount", options: (["big", "medium", "small"] as const).map((w) => ({ value: w, label: WORK[w].tag, test: (l) => workOf(l) === w })) },
  country: { label: "Country", any: "Any country", options: [
    { value: "not-listed", label: "Not on Stripe's list", test: (l) => l.stripeRoute === "not-listed" },
    ...countries,
    { value: "unknown", label: "Not stated", test: (l) => !l.country },
  ] },
};
const KEYS = Object.keys(FILTERS) as Key[];
const SORTS: Record<string, { label: string; by: (a: Lead, b: Lead) => number }> = {
  score: { label: "Highest score", by: (a, b) => a.rank - b.rank },
  work: { label: "Most work to switch", by: (a, b) => b.parts.work - a.parts.work || a.rank - b.rank },
  proof: { label: "Strongest proof", by: (a, b) => b.parts.proof - a.parts.proof || a.rank - b.rank },
  recent: { label: "Code updated most recently", by: (a, b) => b.pushed.localeCompare(a.pushed) || a.rank - b.rank },
  name: { label: "Name, A to Z", by: (a, b) => a.name.localeCompare(b.name) },
};
type Picked = Partial<Record<Key, string>>;
const find = (k: Key, v?: string) => FILTERS[k].options.find((o) => o.value === v);
const text = (l: Lead) => [l.name, l.org, l.what, l.sector, l.site, l.country && countryName(l.country), ...l.signals.map((s) => signal(s.id).plain)].join(" ").toLowerCase();
const match = (l: Lead, picked: Picked, words: string[], skip?: Key) => KEYS.every((k) => k === skip || !picked[k] || find(k, picked[k])!.test(l)) && words.every((w) => text(l).includes(w));

/** The facts worth knowing first. Each one is also a shortcut to the teams behind it. */
const FACTS: { pick: Picked; text: string }[] = [
  { pick: { proof: "confirmed" }, text: "are confirmed outside the code: on their website, or by an open store" },
  { pick: { change: "license" }, text: "check customers' license keys through it, the hardest part to move" },
  { pick: { country: "not-listed" }, text: "are in countries not on the list for Stripe's replacement service, so they have fewer options" },
];

const Sure = ({ l }: { l: Lead }) => <span className={`tag ${l.use === "code" ? "weak" : ""}`}>{l.use !== "code" && <Icon name="check" />}{USE[l.use].tag}</span>;
function Effort({ l }: { l: Lead }) {
  const w = WORK[workOf(l)];
  return <span className="effort"><span className="steps" aria-hidden="true">{[1, 2, 3].map((n) => <i key={n} className={n <= w.bars ? "on" : undefined} />)}</span>{w.tag}</span>;
}
function Pick({ id, value, onChange, count }: { id: Key; value?: string; onChange: (v: string) => void; count: (o: Option) => number }) {
  const f = FILTERS[id];
  return (
    <label className={`field ${id}`}><span>{f.label}</span>
      <select value={value ?? ""} onChange={(e) => onChange(e.target.value)} data-on={value ? "" : undefined}>
        <option value="">{f.any}</option>
        {f.options.map((o) => { const n = count(o); return <option key={o.value} value={o.value} disabled={!n && o.value !== value}>{o.label} ({n})</option>; })}
      </select>
    </label>
  );
}
const More = ({ title, open, children }: { title: ReactNode; open?: boolean; children: ReactNode }) => <details open={open}><summary>{title}<Icon name="down" /></summary><div className="inside">{children}</div></details>;

function Team({ l }: { l: Lead }) {
  const [copied, setCopied] = useState(false);
  const line = opening(l);
  const points: [string, number, string][] = [
    ["Work to switch", l.parts.work, "of 40"], ["Proof it is in use", l.parts.proof, "of 25"], ["Recent activity", l.parts.activity, "of 15"],
    ["Fewer easy options", l.parts.options, "of 10"], ["Audience (GitHub stars)", l.parts.size, "of 10"],
  ];
  return (
    <article className="team" aria-label={`Details for ${l.name}`}>
      <h3>{l.name}</h3>
      <p className="what">{l.what}{l.class === "kit" && ". Others build on this code, so the change reaches them too"}.</p>
      {l.site && <p className="visit"><Out href={l.site}>Visit website<Icon name="out" /></Out></p>}
      <dl className="key">
        <div><dt>How sure we are</dt><dd><Sure l={l} /><p>{USE[l.use].why}</p></dd></div>
        <div><dt>Work to switch</dt><dd><Effort l={l} /><p>Our estimate from the public code.</p></dd></div>
      </dl>
      <h4>What has to change</h4>
      <div className="stack">
        {l.signals.map((s, i) => { const e = s.evidence[0]; return (
          <More key={s.id} open={i === 0} title={signal(s.id).plain}>
            <p>{signal(s.id).breaks} <a href={fixFor(s.id)}>How to fix it</a>.</p>
            <Out href={e.url} className="code"><span className="path">{e.path}<em>:{e.line}</em></span><code>{e.code}</code></Out>
            <p className="tech">{signal(s.id).label}, found in {s.files === 1 ? "1 file" : `${s.files} files`}.</p>
          </More>
        ); })}
      </div>
      <h4>Summary to share</h4>
      <div className="say">
        <p>{line}</p>
        <button type="button" className="btn small" onClick={() => navigator.clipboard.writeText(line).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); })}>{copied ? "Copied" : "Copy summary"}</button>
      </div>
      <div className="stack">
        <More title="More about this team">
          <dl className="facts">
            <dt>Sector</dt><dd>{l.sector}</dd>
            <dt>Store</dt><dd>{l.store ? <>The code names <span className="mono">{l.store}.lemonsqueezy.com</span>, {l.storeOpen ? "and that store is open." : "which exists but is not activated. A store must be activated before it can sell."}</> : "The code does not name one."}</dd>
            <dt>Website check</dt><dd>{l.live ? <>Lemon Squeezy found on <Out href={l.live.url}>{l.live.kind === "page" ? "this page" : "a script on their site"}</Out>.</> : l.siteUp ? "Site loads. No Lemon Squeezy link found on the pages checked." : l.site ? "Site did not load when checked." : "No website listed."}</dd>
            <dt>Country</dt><dd>{l.stripeRoute === "unknown" ? "Not stated, so we cannot tell if Stripe's replacement is open to them." : `${countryName(l.country!)}, which is ${l.stripeRoute === "listed" ? "" : "not "}on the list for Stripe's replacement.`}</dd>
            <dt>Other payment services</dt><dd>{l.others.length ? `${l.others.join(", ")}, also in the code.` : "None found in the code."}</dd>
            <dt>Code</dt><dd><Out href={`https://github.com/${l.repo}`}>{l.repo}</Out>, {l.stars.toLocaleString("en")} {l.stars === 1 ? "star" : "stars"}, updated {longDate(l.pushed)}.</dd>
          </dl>
        </More>
        <More title={`Why the score is ${l.score}`}>
          <table><tbody>{points.map(([n, v, of]) => <tr key={n}><th scope="row">{n}</th><td>{v}</td><td>{of}</td></tr>)}{l.parts.moving < 0 && <tr><th scope="row">Another provider already in the code</th><td>{l.parts.moving}</td><td /></tr>}</tbody></table>
        </More>
      </div>
    </article>
  );
}

export default function Radar() {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Picked>({});
  const [sort, setSort] = useState("score");
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(leads[0]?.org ?? null);
  const [narrow, setNarrow] = useState(false);
  const panel = useRef<HTMLDivElement>(null), ready = useRef(false);

  useEffect(() => {
    const mq = matchMedia("(max-width: 1120px)");
    const set = () => setNarrow(mq.matches);
    set(); if (mq.matches) setOpen(null);
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  // Filters live in the address, so a filtered list can be shared as a link.
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setQuery(p.get("q") ?? "");
    setPicked(Object.fromEntries(KEYS.flatMap((k) => { const v = p.get(k); return v && find(k, v) ? [[k, v]] : []; })));
    if (Object.hasOwn(SORTS, p.get("sort") ?? "")) setSort(p.get("sort")!);
  }, []);
  useEffect(() => {
    if (!ready.current) { ready.current = true; return; }
    const p = new URLSearchParams();
    if (query.trim()) p.set("q", query.trim());
    for (const k of KEYS) if (picked[k]) p.set(k, picked[k]);
    if (sort !== "score") p.set("sort", sort);
    history.replaceState(null, "", `${location.pathname}${p.size ? `?${p}` : ""}${location.hash}`);
  }, [query, picked, sort]);
  useEffect(() => { setLimit(PAGE); }, [query, picked, sort]);
  useEffect(() => { panel.current?.scrollTo({ top: 0 }); }, [open]);

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const found = useMemo(() => leads.filter((l) => match(l, picked, words)).sort(SORTS[sort].by), [picked, words, sort]);
  const shown = found.slice(0, limit);
  /** How many teams an option would give, with the other filters kept. */
  const count = (k: Key) => { const pool = leads.filter((l) => match(l, picked, words, k)); return (o: Option) => pool.filter(o.test).length; };
  const pick = (k: Key, v: string) => setPicked(({ [k]: _, ...rest }) => (v ? { ...rest, [k]: v } : rest));
  const clear = () => { setQuery(""); setPicked({}); };
  const active = KEYS.filter((k) => picked[k]);
  const current = shown.find((l) => l.org === open) ?? (narrow ? null : shown[0] ?? null);
  const sector = count("sector");

  return (
    <Shell page="radar">
      <Hero />
      <Horizon />

      <section className="teams" id="teams">
        <h2>{leads.length} teams with Lemon Squeezy in their code</h2>
        <p className="lead">Pick a team to see what has to change and the proof. A higher score means more work to switch and stronger proof.</p>
        <ul className="known">
          {FACTS.map((f) => { const [k, v] = Object.entries(f.pick)[0] as [Key, string]; const on = picked[k] === v; return (
            <li key={v}><button type="button" aria-pressed={on} onClick={() => pick(k, on ? "" : v)}><b>{leads.filter(find(k, v)!.test).length}</b> {f.text}</button></li>
          ); })}
        </ul>

        <div className="sectors" role="group" aria-label="Sector">
          <button type="button" aria-pressed={!picked.sector} onClick={() => pick("sector", "")}>All sectors <span>{sector({ value: "", label: "", test: () => true })}</span></button>
          {FILTERS.sector.options.map((o) => { const n = sector(o), on = picked.sector === o.value; return <button key={o.value} type="button" aria-pressed={on} disabled={!n && !on} onClick={() => pick("sector", on ? "" : o.value)}>{o.label} <span>{n}</span></button>; })}
        </div>

        <div className="filters">
          <label className="field find"><span>Search</span><Icon name="search" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, product or country" /></label>
          {KEYS.map((k) => <Pick key={k} id={k} value={picked[k]} onChange={(v) => pick(k, v)} count={count(k)} />)}
        </div>

        <div className="result">
          <p role="status">{active.length || words.length ? <><b>{found.length}</b> of {leads.length} teams match</> : <><b>{leads.length}</b> teams</>}</p>
          {active.map((k) => <button key={k} type="button" className="chip" aria-label={`Remove filter: ${find(k, picked[k])!.label}`} onClick={() => pick(k, "")}>{find(k, picked[k])!.label}<Icon name="close" /></button>)}
          {(active.length > 0 || words.length > 0) && <button type="button" className="plain" onClick={clear}>Clear all</button>}
          <label className="sort">Sort by <select value={sort} onChange={(e) => setSort(e.target.value)}>{Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}</select></label>
          <a className="csv" href="/leads.csv" download>Download all (CSV)</a>
        </div>

        <div className="board">
          <div>
            {found.length > 0 && <table className="list">
              <thead><tr><th scope="col">Team</th><th scope="col" className="c-sector">Sector</th><th scope="col">What has to change</th><th scope="col">How sure we are</th><th scope="col">Work</th><th scope="col" className="r">Score</th></tr></thead>
              <tbody>
                {shown.map((l) => {
                  const on = current?.org === l.org, rest = l.signals.length - 2;
                  return (
                    <Fragment key={l.org}>
                      <tr className={on ? "on" : undefined} onClick={() => setOpen(on && narrow ? null : l.org)}>
                        <th scope="row"><button type="button" aria-expanded={narrow ? on : undefined} aria-current={!narrow && on ? "true" : undefined}>{l.name}</button><span className="what">{l.what}</span></th>
                        <td className="c-sector">{l.sector}</td>
                        <td className="c-change">{l.signals.slice(0, 2).map((s, i) => (i ? signal(s.id).plain.toLowerCase() : signal(s.id).plain)).join(", ")}{rest > 0 && <span> and {rest} more</span>}</td>
                        <td className="c-sure"><Sure l={l} /></td>
                        <td className="c-work"><Effort l={l} /></td>
                        <td className="r c-score">{l.score}</td>
                      </tr>
                      {on && narrow && <tr className="inline"><td colSpan={6}><Team l={l} /></td></tr>}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>}
            {!found.length && <div className="empty"><h3>No team matches all of these</h3><p>Try a shorter search, or remove a filter.</p><button type="button" className="btn small" onClick={clear}>Clear all filters</button></div>}
            {found.length > shown.length && <div className="more"><button type="button" className="btn quiet" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, found.length - shown.length)} more</button><button type="button" className="plain" onClick={() => setLimit(leads.length)}>Show all {found.length}</button></div>}
          </div>
          {!narrow && current && <div className="side" ref={panel}><Team key={current.org} l={current} /></div>}
        </div>
        <p className="caveat">Being on this list means public code refers to Lemon Squeezy. It does not prove the team still sells through it. <a href="/method/">See how the list was made and checked</a>.</p>
      </section>
    </Shell>
  );
}
