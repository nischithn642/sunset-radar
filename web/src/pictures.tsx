import { Icon } from "./Icon.tsx";

const n = (x: number) => x.toLocaleString("en");

/** The cells from a to b, filled one column of `size` cells at a time. `flip` fills rows instead. */
function cells(a: number, b: number, size: number, flip: boolean) {
  const [c0, r0, c1, r1] = [Math.floor(a / size), a % size, Math.floor(b / size), b % size];
  const p: [number, number][] = [[c0, r0], [c0 + 1, r0], [c0 + 1, 0], [r1 ? c1 + 1 : c1, 0], [r1 ? c1 + 1 : c1, r1], [c1, r1], [c1, size], [c0, size]];
  return `M${p.map(([x, y]) => (flip ? `${y} ${x}` : `${x} ${y}`)).join("L")}Z`;
}
/** Every project the search found, one dot each. Each step is a part of the one before it, so all four fit in one picture. */
export function Field({ steps }: { steps: [number, string][] }) {
  const total = steps[0][0];
  const draw = (size: number, flip: boolean) => {
    const long = Math.ceil(total / size);
    return (
      <svg className={flip ? "tall" : "wide"} viewBox={flip ? `0 0 ${size} ${long}` : `0 0 ${long} ${size}`} aria-hidden="true">
        <defs>{steps.map((_, i) => <pattern key={i} id={`d${size}-${i}`} width="1" height="1" patternUnits="userSpaceOnUse"><circle cx=".5" cy=".5" r={0.3 + i * 0.045} className={`s${i}`} /></pattern>)}</defs>
        {steps.map(([v], i) => <path key={i} d={cells(total - v, total - (steps[i + 1]?.[0] ?? 0), size, flip)} fill={`url(#d${size}-${i})`} />)}
      </svg>
    );
  };
  return (
    <figure className="field-of" aria-label={steps.map(([v, t]) => `${n(v)} ${t}`).join(", then ")}>
      {draw(40, false)}{draw(84, true)}
      <ol>{steps.map(([v, t], i) => <li key={t}><i className={`s${i}`} /><b>{n(v)}</b><span>{t}</span></li>)}</ol>
    </figure>
  );
}

/** Today and after, as two short chains. A star marks the part that changes. */
export function Swap({ today, after }: { today: string[]; after: string[] }) {
  const row = (name: string, list: string[]) => <div className={name.toLowerCase()}><b>{name}</b><ol>{list.map((t, i) => <li key={t} className={t[0] === "*" ? "it" : undefined}>{i > 0 && <Icon name="next" />}<span>{t.replace("*", "")}</span></li>)}</ol></div>;
  return <figure className="swap">{row("Today", today)}{row("After", after)}</figure>;
}
