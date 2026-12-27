import { useEffect, useState, type ReactNode } from "react";
import { meta } from "./data.ts";

export const Out = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => <a href={href} className={className} target="_blank" rel="noreferrer">{children}</a>;

export const CONTACT = "https://nischithnportfolio.vercel.app/#contact";

export function Shell({ page, children }: { page: "radar" | "guide" | "method"; children: ReactNode }) {
  const link = (id: string, href: string, text: string) => <a href={href} aria-current={page === id ? "page" : undefined}>{text}</a>;
  return (
    <>
      <header className="top">
        <a className="mark" href="/"><img src="/icon.svg" alt="" width="22" height="22" />Sunset Radar</a>
        <nav aria-label="Pages">{link("radar", "/", "Ranked list")}{link("guide", "/guide/", "Migration guide")}{link("method", "/method/", "Method")}</nav>
      </header>
      <main>{children}</main>
      <footer>
        <p>An independent project. Not connected to Lemon Squeezy, Stripe or any organisation listed. Company data from public GitHub code and <Out href="https://ecosyste.ms">ecosyste.ms</Out> (CC BY-SA 4.0), read on 27 December 2026. No emails or personal accounts are collected.</p>
        <p>Made by <Out href={CONTACT}>Nischith N</Out>. To correct or remove a row, get in touch through that page.</p>
      </footer>
    </>
  );
}

const DAY = 86_400_000;
const START = Date.parse("2026-11-16"), END = Date.parse(meta.target.shutdown);
const at = (iso: string) => ((Date.parse(iso) - START) / (END - START)) * 100;

/** The sky strip: colour is the time left until the shutdown date. */
export function Horizon() {
  // Rendered with the data date first, then corrected to the visitor's date.
  const [today, setToday] = useState(meta.asOf);
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const left = Math.max(0, Math.ceil((END - Date.parse(today)) / DAY));
  const marks = [
    { iso: "2026-11-16", day: "16 Nov", text: "New sign-ups closed" },
    { iso: "2027-01-15", day: "Mid-Jan", text: "Latest start the vendor advises" },
    { iso: "2027-03-31", day: "31 Mar", text: "Payments and renewals stop" },
  ];
  return (
    <figure className="horizon" aria-label={`${left} days left until 31 March 2027`}>
      <div className="sky">
        <div className="now" style={{ left: `${Math.min(100, Math.max(0, at(today)))}%` }}><b>{left ? `${left} days left` : "Shut down"}</b></div>
        {marks.slice(1, 2).map((m) => <i key={m.iso} style={{ left: `${at(m.iso)}%` }} />)}
      </div>
      <ol>{marks.map((m) => <li key={m.iso} style={{ left: `${at(m.iso)}%` }}><b>{m.day}</b> {m.text}</li>)}</ol>
    </figure>
  );
}
