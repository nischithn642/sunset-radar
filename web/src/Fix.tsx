import { useEffect, useState, type MouseEvent } from "react";
import { FIXES } from "./fixes.ts";
import { Icon } from "./Icon.tsx";
import { Swap } from "./pictures.tsx";
import { Shell } from "./Shell.tsx";

const flash = (b: HTMLButtonElement, text: string) => { const old = b.textContent; b.textContent = text; setTimeout(() => { b.textContent = old; }, 1600); };
/** The article is HTML made from Markdown at build time, so its Copy buttons share one click handler. */
const copyBlock = (e: MouseEvent) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button.copy");
  if (b) navigator.clipboard.writeText(b.parentElement!.querySelector("code")!.textContent!).then(() => flash(b, "Copied"), () => flash(b, "Select it instead"));
};

export type FixProps = { slug: string; html: string; toc: [string, string][] };
export default function Fix({ slug, html, toc }: FixProps) {
  const at = FIXES.findIndex((f) => f.slug === slug), fix = FIXES[at], next = FIXES[at + 1];
  const [said, setSaid] = useState("");
  // A link to a part of the guide opens that part.
  useEffect(() => {
    const show = () => { const part = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); const d = part && part.closest("details"); if (d) { d.open = true; part.scrollIntoView(); } };
    show(); addEventListener("hashchange", show);
    return () => removeEventListener("hashchange", show);
  }, []);
  const openAll = () => document.querySelectorAll<HTMLDetailsElement>("#article > details").forEach((d) => { d.open = true; });
  const copy = () => fetch(`/ai/${slug}.md`).then((r) => r.text()).then((t) => navigator.clipboard.writeText(t)).then(() => setSaid("Copied. Paste it into your AI tool."), () => setSaid("Could not copy. Use the download instead."));
  return (
    <Shell page="guide">
      <div className="read fix">
        <header>
          <p className="crumb"><a href="/guide/">Switching guide</a></p>
          <h1>{fix.title}</h1>
          <p>{fix.line} <span className="doer">Who: {fix.who}.</span></p>
          <Swap today={fix.today} after={fix.after} />
          <div className="hand">
            <button type="button" className="btn" onClick={copy}>Copy this fix for your AI</button>
            <a className="btn quiet" href={`/ai/${slug}.md`} download><Icon name="download" />Download as .md</a>
            <a href="/guide/#ai">All five fixes as one file</a>
            <span role="status">{said}</span>
          </div>
        </header>
        <nav className="toc" aria-label="On this page">{toc.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}<button type="button" className="plain" onClick={openAll}>Open every step</button></nav>
        <div className="prose">
          <div id="article" onClick={copyBlock} dangerouslySetInnerHTML={{ __html: html }} />
          <p className="next">{next ? <>Next: <a href={`/guide/${next.slug}/`}>{next.title}</a></> : <a href="/guide/#switch">Next: switch without double charging</a>}</p>
        </div>
      </div>
    </Shell>
  );
}
