import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundle, DIR, files, zipSkill } from "../../scripts/pack.ts";

const tmp = mkdtempSync(join(tmpdir(), "skill-"));
after(() => rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }));
const put = (path, text) => { mkdirSync(join(tmp, "app", path, ".."), { recursive: true }); writeFileSync(join(tmp, "app", path), text); };

test("the skill follows the Agent Skills rules", () => {
  const text = readFileSync(`${DIR}/SKILL.md`, "utf8").replace(/\r\n/g, "\n"), head = /^---\n([\s\S]*?)\n---\n/.exec(text)[1];
  const field = (name) => new RegExp(`^${name}: (.+)$`, "m").exec(head)[1];
  assert.equal(field("name"), DIR.split("/").at(-1));
  assert.ok(field("description").length <= 1024);
  assert.ok(field("compatibility").length <= 500);
  assert.ok(text.split("\n").length < 500);
  for (const key of head.match(/^[a-z-]+(?=:)/gm)) assert.ok(["name", "description", "license", "compatibility", "metadata", "allowed-tools"].includes(key), key);
});
test("every file the skill names exists, and every file is named", () => {
  const have = files().map((f) => f.slice(DIR.length + 1)), text = files().filter((f) => f.endsWith(".md")).map((f) => readFileSync(f, "utf8")).join("\n");
  for (const [name] of text.matchAll(/(?:scripts|templates|references)\/[a-z-]+\.(?:mjs|md)/g)) assert.ok(have.includes(name), name);
  for (const f of have) if (f !== "SKILL.md") assert.ok(text.includes(f.split("/").at(-1)), `${f} is never mentioned`);
});
test("the one-file version holds everything and has no links to missing files", () => {
  const one = bundle();
  for (const f of files()) if (f.endsWith(".mjs")) assert.ok(one.includes(readFileSync(f, "utf8").replace(/\r\n/g, "\n").trimEnd()), f);
  assert.deepEqual([...one.matchAll(/\]\(([^)\s]*\.md)\)/g)].map((m) => m[1]).filter((l) => !l.startsWith("https:")), []);
  assert.equal(one.startsWith("# Leave Lemon Squeezy"), true);
});
test("the zip opens with an ordinary tool and holds the same files", () => {
  writeFileSync(join(tmp, "s.zip"), zipSkill());
  // Python's zip reader checks every file against its checksum.
  const out = execFileSync("python", ["-I", "-c", "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; z.extractall(sys.argv[2]); print('\\n'.join(z.namelist()))", join(tmp, "s.zip"), tmp], { encoding: "utf8" });
  assert.deepEqual(out.trim().split(/\r?\n/), files().map((f) => f.slice("skills/".length)));
  assert.equal(readFileSync(join(tmp, "leave-lemon-squeezy/SKILL.md"), "utf8"), readFileSync(`${DIR}/SKILL.md`, "utf8").replace(/\r\n/g, "\n"));
});
test("the search script from the zip sorts what it finds and never prints a key", () => {
  put("src/license.ts", "await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', { method: 'POST' })");
  put("src/hook.ts", "import x from '@lemonsqueezy/lemonsqueezy.js'\nif (meta.event_name === 'subscription_cancelled') end();\nreq.headers['x-signature']");
  put("site/index.html", '<a href="https://acme.lemonsqueezy.com/buy/11111111-2222-3333-4444-555555555555">Buy</a>');
  put(".env.example", "LEMONSQUEEZY_API_KEY=eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.SECRETSECRETSECRET.abc");
  put("node_modules/a/index.js", "https://api.lemonsqueezy.com/v1/licenses/activate");
  put("src/other.ts", "getSubscription(id)");
  put("src/events.ts", "switch (name) { case 'subscription_plan_changed': break }\nif (event.startsWith('subscription_')) save();\nexport const ok = (s) => s !== 'cancelled' && s !== 'unpaid';\nconst SUBSCRIPTION = 'subscription_cancelled'");
  put("src/plans.ts", "import {\n  getPrice,\n  type Price,\n} from '@lemonsqueezy/lemonsqueezy.js';\nconst p = await getPrice(1);");
  put(".agents/skills/leave-lemon-squeezy/SKILL.md", "lemonsqueezy OWNFILE");
  put("MIGRATION.md", "Lemon Squeezy OWNFILE");
  const run = (...args) => spawnSync(process.execPath, [join(tmp, "leave-lemon-squeezy/scripts/find.mjs"), join(tmp, "app"), ...args], { encoding: "utf8" });
  const text = run().stdout, data = JSON.stringify(JSON.parse(run("--json").stdout));
  for (const out of [text, data]) {
    for (const f of ["license.ts", "hook.ts", "index.html"]) assert.ok(out.includes(f), f);
    for (const f of ["node_modules", "other.ts", "SECRETSECRET", "OWNFILE", ".agents", "MIGRATION"]) assert.equal(out.includes(f), false, f);
  }
  const groups = Object.fromEntries(JSON.parse(run("--json").stdout).groups.map((g) => [g.id, g.hits.map((h) => `${h.file}:${h.line}`)]));
  assert.ok(groups.webhook.includes("src/events.ts:1"));
  assert.ok(groups.access.includes("src/events.ts:3"));
  assert.ok(groups.checkout.includes("src/plans.ts:5"), "a library function we do not know by name");
});
