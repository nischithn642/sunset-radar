import { test } from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { mask, newHits, onlyInTests, scanFile, tidy, wanted } from "../lib/detect.ts";
import { readTarball } from "../lib/tar.ts";

const scan = (path: string, text: string) => { const h = newHits(); scanFile(h, path, text); return h; };

test("finds a license call and its line number", () => {
  const h = scan("src/license.ts", "// check\nawait fetch('https://api.lemonsqueezy.com/v1/licenses/activate')");
  assert.equal(h.signals.license?.evidence[0].line, 2);
  assert.equal(h.files, 1);
});
test("a generic function name without Lemon Squeezy in the file is ignored", () => {
  assert.deepEqual(scan("a.ts", "createCheckout()\ncancelSubscription(id)").signals, {});
});
test("the name alone in a README is not evidence, a checkout link is", () => {
  assert.deepEqual(scan("README.md", "We use Lemon Squeezy. LEMONSQUEEZY_API_KEY=").signals, {});
  assert.ok(scan("README.md", "[Buy](https://acme.lemonsqueezy.com/buy/abc)").signals.link);
});
test("the plain checkout address is a link, not a webhook", () => {
  const h = scan("a.tsx", 'href="https://acme.lemonsqueezy.com/checkout/buy/1"');
  assert.ok(h.signals.link); assert.equal(h.signals.webhook, undefined);
});
test("keys, tokens and emails are hidden", () => {
  assert.ok(!mask("KEY=eyJ0eXAiOiJKV1QiLCJhbGciOiJ9.abcdef.ghi").includes("eyJ"));
  assert.ok(!mask("k = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6'").includes("a1b2c3"));
  assert.equal(mask("mail me@acme.com"), "mail [email]");
  assert.equal(mask("LEMONSQUEEZY_API_KEY=short-secret"), "LEMONSQUEEZY_API_KEY=");
});
test("a named store is kept, stand-in names and tests are not", () => {
  assert.deepEqual(scan("a.ts", 'x="https://heg.lemonsqueezy.com/checkout/buy/1"').stores, ["heg"]);
  for (const name of ["YOURSTORE", "your-store", "my-store", "store", "app", "api", "example", "YOUR-STORE"])
    assert.deepEqual(scan("a.ts", `x="https://${name}.lemonsqueezy.com/buy/1"`).stores, [], name);
  assert.deepEqual(scan("test/a.test.ts", 'x="https://heg.lemonsqueezy.com/buy/1"').stores, []);
  assert.equal(onlyInTests("src/test/java/A.java"), true);
  assert.equal(onlyInTests("src/latest/a.ts"), false);
});
test("a project's own getLicenseKey is not a Lemon Squeezy license check", () => {
  assert.equal(scan("a.java", "// LemonSqueezy checkout\nfreeLicense.getLicenseKey()").signals.license, undefined);
  assert.ok(scan("a.dart", "// lemonsqueezy\nUri.parse('$_baseUrl/licenses/validate')").signals.license);
});
test("a comment is not proof, but a comment about leaving is kept for review", () => {
  const h = scan("src/pay.js", "// lemonsqueezy: the legacy provider\n// api.lemonsqueezy.com/v1/licenses/activate\nconst a = 1;");
  assert.deepEqual(h.signals, {});
  assert.equal(h.leaving.length, 1);
});
test("a buy link with a stand-in is not proof", () => {
  assert.equal(scan("README.md", "[Buy](https://acme.lemonsqueezy.com/buy/REPLACE_BEFORE_LAUNCH)").signals.link, undefined);
});
test("a project's own method is not a Lemon Squeezy call", () => {
  const own = "use App\\LemonSqueezy\\Client;\n$s = $this->getSubscription();";
  assert.equal(scan("a.php", own).signals.subscription, undefined);
  assert.equal(scan("b.ts", "// falls back to lemonsqueezy\nconst o = await getOrder(id)").signals.api, undefined);
  assert.equal(scan("b.go", "// lemonsqueezy later\nfunc (h *Billing) GetSubscription(c *gin.Context) {").signals.subscription, undefined);
  assert.ok(scan("c.ts", 'import { getSubscription } from "@lemonsqueezy/lemonsqueezy.js";\nawait getSubscription(id)').signals.subscription);
});
test("skips vendored and built files", () => {
  assert.equal(wanted("node_modules/x/a.js", 10), false);
  assert.equal(wanted("app/package-lock.json", 10), false);
  assert.equal(wanted(".claude/skills/billing/a.ts", 10), false);
  assert.equal(wanted("app/.env.example", 10), true);
  assert.equal(wanted("app/page.tsx", 10), true);
});
test("other payment providers are noticed", () => {
  assert.deepEqual(scan("package.json", '{"dependencies":{"stripe":"^1","@polar-sh/sdk":"1"}}').others.sort(), ["Polar", "Stripe"]);
});
test("source files come before tests and docs", () => {
  const h = newHits();
  scanFile(h, "tests/a.ts", "api.lemonsqueezy.com/v1/licenses/validate");
  scanFile(h, "src/very/long/path/license.ts", "api.lemonsqueezy.com/v1/licenses/validate");
  assert.equal(tidy(h).signals.license?.evidence[0].path, "src/very/long/path/license.ts");
});

test("a line that does something beats a line that only names a secret", () => {
  const h = newHits();
  scanFile(h, "env.ts", "LEMONSQUEEZY_WEBHOOK_SECRET: process.env.LEMONSQUEEZY_WEBHOOK_SECRET,");
  scanFile(h, "src/app/api/webhooks/billing/route.ts", "// lemonsqueezy\ncase 'subscription_payment_success':");
  assert.equal(tidy(h).signals.webhook?.evidence[0].path, "src/app/api/webhooks/billing/route.ts");
});

function tar(entries: [string, string, string][]) {
  const blocks: Buffer[] = [];
  for (const [name, body, type] of entries) {
    const h = Buffer.alloc(512); h.write(name, 0); h.write(Buffer.byteLength(body).toString(8).padStart(11, "0"), 124); h.write(type, 156);
    const b = Buffer.from(body); blocks.push(h, b, Buffer.alloc((512 - (b.length % 512)) % 512));
  }
  return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]));
}
test("reads files, long paths and the commit id from a tarball", async () => {
  const sha = "a".repeat(40);
  const long = "root/" + "d/".repeat(80) + "x.ts";
  const pax = (s: string) => { let n = s.length + 3; while (`${n} ${s}\n`.length !== n) n++; return `${n} ${s}\n`; };
  const gz = tar([["pax", pax(`comment=${sha}`), "g"], ["root/a.ts", "one", "0"], ["pax", pax(`path=${long}`), "x"], ["root/cut", "two", "0"], ["root/b.ts", "x".repeat(1500), "0"]]);
  const got: string[] = [];
  const r = await readTarball(new Blob([gz]).stream() as any, () => true, (f) => got.push(`${f.path}:${f.text.length}`), 1e9);
  assert.equal(r.sha, sha);
  assert.deepEqual(got, ["a.ts:3", long.slice(5) + ":3", "b.ts:1500"]);
});
