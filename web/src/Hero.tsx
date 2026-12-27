import { useState, type PointerEvent } from "react";
import { Sure } from "./bits.tsx";
import { leads, meta, signal } from "./data.ts";
import { Icon } from "./Icon.tsx";
import { Out } from "./Shell.tsx";

/** The dial: the closing service is the dark half sun, and every ray ends at one real team. */
const W = 640, H = 336, CX = 320, CY = 322, DISC = 106, RINGS = [178, 206, 234, 262, 290], EDGE = 306;
const GROUP = { live: 0, store: 1, code: 2 };
const DOTS = [...leads].sort((a, b) => GROUP[a.use] - GROUP[b.use] || a.name.localeCompare(b.name)).map((l, i) => {
  const a = ((4.5 + (i * 171) / (leads.length - 1)) * Math.PI) / 180;
  // Whole tenths, so the server and the browser draw the same numbers.
  const at = (r: number) => [Math.round((CX - Math.cos(a) * r) * 10) / 10, Math.round((CY - Math.sin(a) * r) * 10) / 10] as const;
  const [x, y] = at(RINGS[(i * 2) % RINGS.length]);
  return { l, x, y, left: a < Math.PI / 2, from: at(DISC + 7), edge: at(EDGE) };
});
type Dot = (typeof DOTS)[number];
const rays = (sure: boolean) => DOTS.filter((d) => (d.l.use !== "code") === sure).map((d) => `M${d.from}L${d.x},${d.y}`).join("");
/** From the service, through the team, around the edge and down to the code. */
const trace = (d: Dot) => `M${d.from}L${d.edge}A${EDGE} ${EDGE} 0 0 ${d.left ? 0 : 1} ${d.left ? CX - EDGE : CX + EDGE} ${CY}V${H}`;
const START = DOTS.findIndex((d) => d.l.org === leads[0].org);
const sure = leads.filter((l) => l.use !== "code").length;

export function Hero() {
  const [at, setAt] = useState(START);
  const [touched, setTouched] = useState(false);
  const dot = DOTS[at], { l } = dot, s = l.signals[0], e = s.evidence[0];
  const go = (i: number) => { if (i !== at) { setAt(i); setTouched(true); } };
  const near = (ev: PointerEvent<SVGSVGElement>) => {
    const box = ev.currentTarget.getBoundingClientRect(), x = ((ev.clientX - box.left) / box.width) * W, y = ((ev.clientY - box.top) / box.height) * H;
    if (Math.hypot(x - CX, y - CY) < DISC) return;
    const far = (d: Dot) => Math.hypot(d.x - x, d.y - y);
    const best = DOTS.reduce((a, b, i) => (far(b) < far(DOTS[a]) ? i : a), 0);
    if (far(DOTS[best]) < 34) go(best);
  };
  return (
    <section className="hero">
      <div className="pitch">
        <h1>When a service shuts down, we find the teams still using it.</h1>
        <p>First one: Lemon Squeezy, an online checkout service. <Out href={meta.target.notice}>Payments stop on 31&nbsp;March&nbsp;2027</Out>.</p>
        <div className="paths">
          <a className="btn" href="#teams">See the {leads.length} teams</a>
          <a href="/guide/">I use it, help me switch</a>
        </div>
      </div>
      <figure className={touched ? "dial" : "dial first"}>
        <ul className="split"><li><b>{sure}</b>confirmed outside the code</li><li><b>{leads.length - sure}</b>seen in code only</li></ul>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Lemon Squeezy at the centre, with a line to each of ${leads.length} teams. ${sure} are confirmed outside the code and ${leads.length - sure} are seen in code only. The line to ${l.name} is lit, and its code is shown below.`} onPointerMove={near} onPointerDown={near}>
          <defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={EDGE}><stop offset=".3" stopColor="#f5b169" stopOpacity=".85" /><stop offset=".62" stopColor="#f7cf8d" stopOpacity=".38" /><stop offset="1" stopColor="#f7cf8d" stopOpacity="0" /></radialGradient></defs>
          <path d={`M${CX - EDGE} ${CY}A${EDGE} ${EDGE} 0 0 1 ${CX + EDGE} ${CY}Z`} fill="url(#glow)" />
          <path className="ray" d={rays(false)} /><path className="ray yes" d={rays(true)} />
          <path className="ground" d={`M0 ${CY}H${W}`} />
          <path key={at} className="trace" d={trace(dot)} pathLength="1" />
          {DOTS.map((d, i) => <circle key={d.l.org} className={d.l.use === "code" ? undefined : "yes"} cx={d.x} cy={d.y} r={i === at ? 9 : 4.8} data-on={i === at ? "" : undefined} />)}
          <path className="service" d={`M${CX - DISC} ${CY}A${DISC} ${DISC} 0 0 1 ${CX + DISC} ${CY}Z`} />
          <text x={CX} y={CY - 40}>Lemon Squeezy</text><text x={CX} y={CY - 16} className="when">stops 31 March</text>
        </svg>
        <div className="lit" aria-live="polite">
          <p><b>{l.name}</b><Sure l={l} /><button type="button" className="plain" onClick={() => go((at + 37) % DOTS.length)}>Try another team<Icon name="next" /></button></p>
          <Out href={e.url} className="code"><span className="path">{signal(s.id).plain}, {e.path.split("/").at(-1)}<em>:{e.line}</em></span><code>{e.code}</code></Out>
        </div>
      </figure>
    </section>
  );
}
