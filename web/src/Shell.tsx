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
        <nav aria-label="Pages">{link("radar", "/", "The 100 teams")}{link("guide", "/guide/", "Switching guide")}{link("method", "/method/", "How we made it")}</nav>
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

/** How far the sun has sunk, from 0 (sign-ups closed) to 100 (shutdown). */
const sunk = (x: number) => 26 + 74 * (1 - Math.cos((Math.min(100, Math.max(0, x)) / 100) * (Math.PI / 2)));
const path = Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${i * 2.5} ${sunk(i * 2.5).toFixed(2)}`).join("");

/** The sky strip: the sun sinks from left to right and touches the ground on the shutdown date. */
export function Horizon() {
  // Rendered with the data date first, then corrected to the visitor's date.
  const [today, setToday] = useState(meta.asOf);
  useEffect(() => setToday(new Date().toISOString().slice(0, 10)), []);
  const left = Math.max(0, Math.ceil((END - Date.parse(today)) / DAY));
  const now = Math.min(100, Math.max(0, at(today)));
  const marks = [
    { iso: "2026-11-16", day: "16 Nov", text: "Closed to new sellers" },
    { iso: "2027-01-15", day: "Mid-Jan", text: "Latest start Lemon Squeezy advises" },
    { iso: "2027-03-31", day: "31 Mar", text: "Payments and renewals stop" },
  ];
  return (
    <figure className="horizon" aria-label={`${left} days left until 31 March 2027`}>
      <div className="sky">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ clipPath: now > 70 ? `inset(0 0 0 ${now}%)` : `inset(0 ${100 - now}% 0 0)` }}><path d={path} /></svg>
        {marks.slice(1, 2).map((m) => <i key={m.iso} style={{ left: `${at(m.iso)}%` }} />)}
        <div className={now > 70 ? "sun late" : "sun"} style={{ left: `${now}%`, top: `${sunk(now)}%` }}><b>{left ? `${left} days left` : "Shut down"}<span>{left ? "until payments stop" : "Payments have stopped"}</span></b></div>
      </div>
      <ol>{marks.map((m) => <li key={m.iso} style={{ left: `${at(m.iso)}%` }}><b>{m.day}</b> {m.text}</li>)}</ol>
    </figure>
  );
}
