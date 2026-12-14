import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url)));
const csp = vercel.headers.find((r) => r.source === "/(.*)").headers.find((h) => h.key === "Content-Security-Policy").value;

test("every inline script is allowed by a CSP hash (edit an inline script => update vercel.json)", () => {
  const root = new URL("../", import.meta.url);
  for (const f of readdirSync(root).filter((n) => n.endsWith(".html"))) {
    const html = readFileSync(new URL(f, root), "utf8");
    for (const m of html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (m[1].includes("ld+json")) continue;
      const h = "'sha256-" + createHash("sha256").update(m[2]).digest("base64") + "'";
      assert.ok(csp.includes(h), `${f}: inline script not in CSP: ${h}`);
    }
  }
});

test("apply endpoint validates and normalises applications", () => {
  const { validate } = require("../api/apply.js");
  const good = { full_name: "Wanjiru K", email: "w@example.com", phone: "+254 712 345 678", institution: "KU", programme: "Law",
    year_of_study: "2nd year", motivation: "x".repeat(50), availability: "yes", consent: "yes", skills: ["Software or coding", "Hacking"] };
  const ok = validate(good);
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.row.skills, ["Software or coding"]);
  assert.ok(validate({ ...good, consent: undefined }).errors.includes("consent is required"));
  assert.ok(validate({ ...good, email: "nope" }).errors.length > 0);
  assert.ok(validate({ ...good, year_of_study: "DROP TABLE" }).errors.length > 0);
  assert.ok(validate({ ...good, motivation: "short" }).errors.length > 0);
  assert.deepEqual(validate({ ...good, links: ["https://youtu.be/x", " "] }).row.links, ["https://youtu.be/x"]);
  assert.ok(validate({ ...good, links: ["javascript:alert(1)"] }).errors.length > 0);
  assert.ok(validate({ ...good, links: ["https://a.b", "https://a.b", "https://a.b", "https://a.b"] }).errors.length > 0);
});

test("apply page is linked from nav, home and sitemap", () => {
  const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
  assert.match(read("site.js"), /\["apply\.html","Apply"\]/);
  assert.match(read("index.html"), /href="apply\.html"/);
  assert.match(read("sitemap.xml"), /hackcessible\.co\.ke\/apply/);
});
