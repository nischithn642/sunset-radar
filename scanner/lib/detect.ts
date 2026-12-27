import { ANY_MENTION, OTHER_PROVIDERS, SIGNALS, type SignalId } from "../config.ts";

export type Evidence = { path: string; line: number; code: string };
export type Hits = { signals: Partial<Record<SignalId, { files: number; evidence: Evidence[] }>>; files: number; others: string[]; stores: string[]; leaving: Evidence[] };

const SKIP_DIR = /(^|\/)(\.claude|\.agents?|\.cursor|\.codex|\.github\/skills|skills|secrets|node_modules|vendor|dist|build|out|\.next|coverage|\.git|third_party|Pods|__snapshots__)\//;
const SKIP_FILE = /(\.min\.(js|css)|\.map|\.lock|-lock\.(json|yaml)|lock\.json|\.snap|\.svg|\.csv|\.ipynb)$/i;
const TEXT = /\.(m?[jt]sx?|c[jt]s|vue|svelte|astro|html?|php|py|rb|go|rs|swift|kt|java|cs|dart|ex|exs|sql|prisma|json|ya?ml|toml|liquid|twig|erb|ejs|hbs|mdx?|plist|xml|graphql|env[\w.]*)$|(^|\/)\.env[\w.]*$/i;
const PROSE = /\.(mdx?)$/i;
const TESTY = /(^|\/)(tests?|__tests__|spec|fixtures|mocks?|examples?|docs?)\/|\.(test|spec|stories)\./i;

const IN_TESTS = /(^|\/)(tests?|__tests__|specs?|(test-)?fixtures|mocks?|e2e)\/|[._](test|spec|stories)\.|Tests?\.\w+$/;
export const onlyInTests = (path: string) => IN_TESTS.test(path);

// A shop address such as acme.lemonsqueezy.com shows that somebody opened a real store.
// Lemon Squeezy's own hosts and stand-in names do not.
const STORE = /https?:(?:\\?\/){2}([a-z0-9][a-z0-9-]*)\.lemonsqueezy\.com/gi;
const NOT_A_STORE = /^(www|docs|app|api|assets|help|status|blog|cdn|checkout|store|shop|x+|abc|foo|test|demo|example|sample|acme|prova|synthetic-store|company|domain|subdomain|slug|name)$|(^|-)(your|my)-?|your|^my-?(store|shop|app)|store-?(name|slug|id)|placeholder|example|replace|harlantest/i;
export const realStore = (name: string) => !NOT_A_STORE.test(name);

export const wanted = (path: string, size: number) => size > 0 && size < 1_000_000 && TEXT.test(path) && !SKIP_DIR.test("/" + path) && !SKIP_FILE.test(path);

/** Hides anything that looks like a real key before a line of code is stored. */
export const mask = (s: string) => s
  // NAME=value lines keep the name only.
  .replace(/^((?:export |ENV |#\s*)?[A-Z][A-Z0-9_]{5,}\s*=).+$/, "$1")
  .replace(/eyJ[\w-]{10,}\.[\w-]+\.?[\w-]*/g, "[hidden]")
  .replace(/\b(sk|pk|whsec|rk|ghp|gho)_[\w-]{8,}/g, "[hidden]")
  .replace(/\b(?=[A-Za-z0-9+/_-]*\d)(?=[A-Za-z0-9+/_-]*[A-Za-z])[A-Za-z0-9+_-]{32,}\b/g, "[hidden]")
  .replace(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g, "[email]");

/** A comment describes code. It does not run, so it is not proof of use. */
export const isComment = (line: string) => /^\s*(\/\/|\/\*|\*(\s|\/|$)|#(?!\[)|<!--|\{\/\*|--\s)/.test(line);

// These names are also common in code that has nothing to do with Lemon Squeezy.
const COMMON_NAME = /\b(activateLicense|validateLicense|deactivateLicense|listLicenseKeys|(update|cancel|get)Subscription|listSubscriptions|createCheckout|getAuthenticatedUser|listOrders|getOrder|listVariants|listProducts)\s*\(|\bsubscription_(paused|unpaused|expired|resumed)\b/i;
const OWN_METHOD = /(this->|this\.|self\.)\w+\s*\(|\b(function|func|def|fn)\s/;
const USES_CLIENT = /(import|from|require|use)\b[^\n]*(lemon[_-]?squeezy|lmsqueezy)/i;
// A buy link that still holds a stand-in was never switched on.
const STAND_IN = /REPLACE|PLACEHOLDER|CHANGE_?ME|YOUR[-_]|\bTODO\b/i;
/** A common name counts only when the line, the file path or an import ties it to Lemon Squeezy. */
const tied = (raw: string, path: string, usesClient: boolean) =>
  /lemon|lmsqueezy/i.test(raw) || /lemon|lmsqueezy/i.test(path) || (usesClient && !OWN_METHOD.test(raw));

// Words that suggest the move has already begun. A person or Claude reads these lines. They do not change the score.
const LEAVING = /lemon[\s_-]?squeezy.{0,80}\b(legacy|deprecated|removed|sunset|shut(ting)? ?down|no longer|replaced|being retired)\b|\b(legacy|deprecated|migrat\w+ (from|off|away)|replac(es?|ed|ing)|moved? (from|off|away)|removed?|sunset|formerly)\b.{0,60}lemon[\s_-]?squeezy/i;

export function newHits(): Hits { return { signals: {}, files: 0, others: [], stores: [], leaving: [] }; }

export function scanFile(h: Hits, path: string, text: string) {
  const prose = PROSE.test(path);
  if (!prose) for (const [name, re] of Object.entries(OTHER_PROVIDERS)) if (!h.others.includes(name) && re.test(text)) h.others.push(name);
  if (!ANY_MENTION.test(text)) return;
  // In prose, only a real checkout link counts. A mention of the name does not.
  const checks = prose ? SIGNALS.filter((s) => s.id === "link") : SIGNALS;
  if (!onlyInTests(path)) for (const m of text.matchAll(STORE)) {
    const store = m[1].toLowerCase();
    if (realStore(store) && !h.stores.includes(store) && h.stores.length < 6) h.stores.push(store);
  }
  const lines = text.split("\n");
  const seen = new Set<SignalId>();
  const usesClient = USES_CLIENT.test(text);
  lines.forEach((raw, i) => {
    if (raw.length > 2000) return;
    if (h.leaving.length < 8 && LEAVING.test(raw)) h.leaving.push({ path, line: i + 1, code: mask(raw.trim()).slice(0, 180) });
    if (!prose && isComment(raw)) return;
    for (const s of checks) {
      if (seen.has(s.id) || !s.test.test(raw)) continue;
      if (s.id === "link" && STAND_IN.test(raw)) continue;
      if (COMMON_NAME.test(raw) && !tied(raw, path, usesClient)) continue;
      seen.add(s.id);
      const slot = (h.signals[s.id] ??= { files: 0, evidence: [] });
      slot.files++;
      slot.evidence.push({ path, line: i + 1, code: mask(raw.trim()).slice(0, 180) });
    }
  });
  if (seen.size) h.files++;
}

/** A line that only names a secret or key shows less than a line that does something with it. */
export const onlySetting = (code: string) => /_(SECRET|KEY)\b/.test(code);

/** Keeps the best few lines per signal: real source first, then lines that only name a setting, tests and docs last. */
export function tidy(h: Hits, keep = 3): Hits {
  const rank = (e: Evidence) => (TESTY.test(e.path) ? 2 : 0) + (PROSE.test(e.path) ? 1 : 0);
  const plain = (e: Evidence) => Number(onlySetting(e.code));
  for (const s of Object.values(h.signals)) s!.evidence = s!.evidence.sort((a, b) => rank(a) - rank(b) || plain(a) - plain(b) || a.path.length - b.path.length).slice(0, keep);
  return h;
}
