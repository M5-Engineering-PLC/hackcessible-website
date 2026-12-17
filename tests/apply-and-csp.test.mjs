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

test("navigation prefetches only public pages and briefly caches their documents", () => {
  const header = vercel.headers.find(rule => rule.source === "/(.*)").headers.find(item => item.key === "Speculation-Rules");
  const path = JSON.parse(header.value);
  const content = vercel.headers.find(rule => rule.source === path).headers.find(item => item.key === "Content-Type");
  assert.equal(content.value, "application/speculationrules+json");
  const rules = JSON.parse(readFileSync(new URL(".." + path, import.meta.url)));
  assert.equal(rules.prefetch[0].eagerness, "eager");
  assert.equal(rules.prerender, undefined);
  const routes = ["/", "/cohorts", "/people", "/contact", "/apply", "/accessibility"];
  const selector = rules.prefetch[0].where.selector_matches;
  assert.deepEqual([...selector.matchAll(/\[href='([^']+)'\]/g)].map(match => match[1]), routes);
  assert.match(selector, /:not\(\[aria-current\]\):not\(\[target\]\):not\(\[download\]\)/);
  const cacheControl = source => vercel.headers.find(rule => rule.source === source).headers.find(item => item.key === "Cache-Control").value;
  assert.equal(cacheControl("/"), "public, max-age=60");
  assert.equal(cacheControl("/(cohorts|people|contact|apply|accessibility)"), "public, max-age=60");
  assert.equal(cacheControl("/api/(.*)"), "no-store");
});

test("apply endpoint validates and normalises applications", () => {
  const { validate } = require("../api/apply.js");
  const good = { full_name: "Wanjiru K", gender: "Female", email: "w@example.com", phone: "+254 712 345 678", institution: "KU", programme: "Law",
    year_of_study: "2nd year", motivation: "x".repeat(50), availability: "yes", heard_from: "Other", consent: "yes", skills: ["Software or coding", "Hacking"], links: ["https://example.com/portfolio"],
    persistent_problem: "Wheelchair users cannot board most matatus, so I would push for ramps.", something_built: "I built a soil sensor that kept shorting out until I sealed the board.", user_needs: "I would spend a day with them and watch before asking what to build." };
  for (const gender of ["Male", "Female"]) {
    const result = validate({ ...good, gender });
    assert.deepEqual(result.errors, []);
    assert.equal(result.row.gender, gender);
  }
  assert.ok(validate({ ...good, gender: "" }).errors.some(message => message.includes("gender")));
  assert.ok(validate({ ...good, gender: "self-described" }).errors.some(message => message.includes("gender")));
  const details = { ...good, skills: ["Other"], other_skill: " Sewing ", heard_from: "Friend", referred_by: " Jamie " };
  const { row, errors } = validate(details);
  assert.deepEqual(errors, []);
  assert.deepEqual(row.skills, ["Other"]);
  assert.equal(row.other_skill, "Sewing");
  assert.equal(row.referred_by, "Jamie");
  for (const key of ["other_skill", "referred_by"]) {
    assert.equal(validate({ ...details, [key]: "a".repeat(121) }).errors.length, 1);
    assert.equal(validate({ ...good, [key]: "stale" }).row[key], null);
  }
  const ok = validate(good);
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.row.skills, ["Software or coding"]);
  assert.ok(validate({ ...good, heard_from: undefined }).errors.includes("heard from is required"));
  assert.ok(validate({ ...good, consent: undefined }).errors.includes("consent is required"));
  assert.ok(validate({ ...good, email: "nope" }).errors.length > 0);
  assert.ok(validate({ ...good, year_of_study: "DROP TABLE" }).errors.length > 0);
  assert.ok(validate({ ...good, motivation: "short" }).errors.length > 0);
  for (const links of [undefined, [], ["", " "]]) {
    assert.ok(validate({ ...good, links }).errors.includes("Add at least one link to your work."));
  }
  assert.deepEqual(validate({ ...good, links: ["", "https://youtu.be/x", " "] }).row.links, ["https://youtu.be/x"]);
  assert.ok(validate({ ...good, links: ["javascript:alert(1)"] }).errors.length > 0);
  assert.ok(validate({ ...good, links: ["https://a.b", "https://a.b", "https://a.b", "https://a.b"] }).errors.length > 0);
});

test("apply page is linked from nav, home and sitemap", () => {
  const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
  assert.match(read("index.html"), /class="apply-cta nav-apply" href="\/apply"/);
  assert.match(read("index.html"), /href="\/apply"/);
  assert.match(read("sitemap.xml"), /hackcessible\.co\.ke\/apply/);
});

test("apply succeeds only when storage acknowledges that application", async (t) => {
  const handler = require("../api/apply.js");
  const previousUrl = process.env.APPLY_WEBHOOK_URL;
  const previousSecret = process.env.APPLY_WEBHOOK_SECRET;
  process.env.APPLY_WEBHOOK_URL = "https://example.com/exec";
  process.env.APPLY_WEBHOOK_SECRET = "test-only";
  t.after(() => {
    if (previousUrl === undefined) delete process.env.APPLY_WEBHOOK_URL;
    else process.env.APPLY_WEBHOOK_URL = previousUrl;
    if (previousSecret === undefined) delete process.env.APPLY_WEBHOOK_SECRET;
    else process.env.APPLY_WEBHOOK_SECRET = previousSecret;
  });

  const request = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: {
      full_name: "Test Applicant", gender: "Female", email: "test@example.com", phone: "+254 700 000 000",
      institution: "Test College", programme: "Design", year_of_study: "2nd year",
      motivation: "I want to learn how to prototype with co-designers.", availability: "yes", heard_from: "Other", consent: "yes", links: ["https://example.com/work"],
      persistent_problem: "Wheelchair users cannot board most matatus, so I would push for ramps.", something_built: "I built a soil sensor that kept shorting out until I sealed the board.", user_needs: "I would spend a day with them and watch before asking what to build."
    }
  };
  let result;
  const response = {
    setHeader() {},
    status(status) { result = { status }; return this; },
    json(body) { result.body = body; }
  };
  await handler({ method: "GET" }, response);
  assert.deepEqual(result, { status: 200, body: { configured: true } });
  delete process.env.APPLY_WEBHOOK_SECRET;
  await handler({ method: "GET" }, response);
  assert.deepEqual(result, { status: 503, body: { configured: false } });
  await handler(request, response);
  assert.equal(result.status, 503);
  process.env.APPLY_WEBHOOK_SECRET = "test-only";
  let upstream = { ok: true, reference: "HK27-000000" };
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const reference = JSON.parse(options.body).application.reference;
    const body = upstream === "acknowledge" ? { ok: true, reference } : upstream;
    return new Response(JSON.stringify(body), { status: 200 });
  });

  await handler(request, response);
  assert.equal(result.status, 502);
  upstream = { ok: false, duplicate: true };
  await handler(request, response);
  assert.equal(result.status, 502);
  upstream = { ok: true, duplicate: true };
  await handler(request, response);
  assert.deepEqual(result, { status: 200, body: { ok: true, duplicate: true, reference: "already received" } });
  upstream = "acknowledge";
  await handler(request, response);
  assert.equal(result.status, 201);
  assert.match(result.body.reference, /^HK27-[0-9A-F]{6}$/);
});

test("phone field accepts Kenyan numbers pasted with +254, 254 or a trunk 0", () => {
  const source = readFileSync(new URL("../apply-form.js", import.meta.url), "utf8");
  const body = source.match(/function syncPhone\(\) \{[\s\S]*?\n  \}\n/)[0];
  const format = (value) => {
    const phone = { value, selectionStart: value.length, setSelectionRange() {} };
    new Function("phone", body + "syncPhone();")(phone);
    return phone.value;
  };
  for (const pasted of ["+254 0712 345 678", "+254712345678", "254712345678", "0712 345 678", "712345678", "(0712) 345-678"]) {
    assert.equal(format(pasted), "712 345 678", pasted);
  }
  assert.equal(format("+254 0112 345 678"), "112 345 678");
});

test("only new, stored applications send the team copy, never to the applicant, and delivery cannot undo storage", async t => {
  const handler = require("../api/apply.js");
  const env = { APPLY_WEBHOOK_URL: "https://example.org/exec", APPLY_WEBHOOK_SECRET: "test", MAIL_FROM: "sender@example.org", MAIL_REPLY_TO: "team@example.org" };
  const before = process.env;
  process.env = env;
  t.after(() => { process.env = before; });
  const body = {
    full_name: "Test Applicant", gender: "Female", email: "test@example.com", phone: "+254 700 000 000",
    institution: "Test College", programme: "Design", year_of_study: "2nd year",
    motivation: "I want to learn how to prototype with <co-designers> & students.", availability: "yes", consent: "yes",
    skills: ["Other"], other_skill: "Sewing", heard_from: "Friend", referred_by: "Jo", links: ["https://example.com/work"],
    persistent_problem: "Wheelchair users cannot board most matatus, so I would push for ramps.", something_built: "I built a soil sensor that kept shorting out until I sealed the board.", user_needs: "I would spend a day with them and watch before asking what to build."
  };
  const request = { method: "POST", headers: { "content-type": "application/json" }, body };
  const response = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { return data; } };
  const receipts = [];
  let duplicate = false;
  const log = t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const payload = JSON.parse(options.body);
    if (url === env.APPLY_WEBHOOK_URL) {
      assert.deepEqual(payload.application.skills, ["Other: Sewing"]);
      assert.equal(payload.application.heard_from, "Friend: Jo");
      return Response.json({ ok: true, reference: payload.application.reference, duplicate });
    }
    receipts.push({ url, auth: options.headers.Authorization, ...payload });
    if (receipts.length === 2) return new Response(null, { status: 503 });
    if (receipts.length === 3) throw new Error("Offline");
    return Response.json({ id: "sent" });
  });
  const submit = async () => {
    const result = await handler(request, response);
    assert.equal(response.code, duplicate ? 200 : 201);
    return result.reference;
  };
  await submit();
  assert.equal(receipts.length, 0);
  env.RESEND_API_KEY = "test-key";
  duplicate = true;
  await submit();
  assert.equal(receipts.length, 0);
  duplicate = false;
  const reference = await submit();
  const [mail] = receipts;
  assert.equal(mail.url, "https://api.resend.com/emails");
  assert.equal(mail.auth, "Bearer test-key");
  assert.equal(mail.from, env.MAIL_FROM);
  assert.equal(mail.reply_to, env.MAIL_REPLY_TO);
  assert.deepEqual(mail.to, ["m5engineeringllc26@gmail.com", "nbi.cime@aku.edu"]);
  assert.ok(!mail.to.includes(body.email));
  assert.equal(mail.bcc, undefined);
  assert.ok(mail.subject.includes(body.full_name) && mail.subject.includes(reference));
  assert.ok(mail.text.includes(reference) && mail.text.includes(body.motivation));
  assert.ok(mail.html.includes("&lt;co-designers&gt; &amp; students"));
  env.MAIL_BCC = "copy@example.org";
  await submit();
  assert.equal(receipts[1].bcc, undefined);
  assert.ok(!receipts[1].to.includes(body.email));
  await submit();
  assert.equal(log.mock.callCount(), 2);
});

test("the sheet probe writes nothing and a PDF failure cannot undo a saved application", async () => {
  const { runInNewContext } = await import("node:vm");
  const source = readFileSync(new URL("../google-apps-script/Code.gs", import.meta.url), "utf8");
  const rows = [];
  const sheet = {
    getSheetId: () => 1021745746,
    getRange: () => ({ getValues: () => [context.HEADERS] }),
    getLastRow: () => rows.length + 1,
    appendRow: row => rows.push(row)
  };
  const context = {
    console: { error() {} },
    SpreadsheetApp: {
      openById(id) {
        assert.equal(id, "1ZAs-JuXSj5gKiVRadXxX3ZYuiueOg7bwg2ZzX4jLVvU");
        return { getSheets: () => [sheet] };
      }
    },
    ContentService: { MimeType: { JSON: "application/json" }, createTextOutput: body => ({ setMimeType: () => JSON.parse(body) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => "test-only" }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }
  };
  runInNewContext(source, context);
  context.makePdf = () => { throw new Error("PDF unavailable"); };
  const post = body => context.doPost({ postData: { contents: JSON.stringify(body) } });
  assert.deepEqual(post({ secret: "wrong", probe: true }), { ok: false, error: "unauthorised" });
  assert.deepEqual(post({ secret: "test-only", probe: true }), { ok: true });
  assert.equal(rows.length, 0);
  assert.deepEqual(post({ secret: "test-only", application: { reference: "HK27-000001", email: "synthetic@example.com" } }),
    { ok: true, reference: "HK27-000001" });
  assert.equal(rows.length, 1);
});

test("work links: the form requires one URL, not a specific slot or platform", () => {
  const html = readFileSync(new URL("../apply.html", import.meta.url), "utf8");
  assert.match(html, /<legend>Links to your work <span aria-hidden="true">\*<\/span><\/legend>/);
  assert.match(html, /Add at least one link, up to three/);
  const js = readFileSync(new URL("../apply-form.js", import.meta.url), "utf8");
  const fn = js.match(/function errorsFor\(index\) \{[\s\S]*?\n  \}\n/)[0];
  const validate = new Function("fields", "reviewIndex", "validationMessage", fn + "return errorsFor(0);");
  const link = value => ({ name: "links", type: "url", value });
  assert.equal(validate([[[link(" "), link(""), link("")]]], 4, () => "").length, 1);
  assert.equal(validate([[[link(""), link("https://example.com/work"), link("")]]], 4, () => "").length, 0);
});

const newAnswers = {
  persistent_problem: "Wheelchair users cannot board most matatus, so I would push for ramps.",
  something_built: "I built a soil sensor that kept shorting out until I sealed the board.",
  user_needs: "I would spend a day with them and watch before asking what to build."
};

test("the three new questions are required on the form and the server", () => {
  const html = readFileSync(new URL("../apply.html", import.meta.url), "utf8");
  for (const name of Object.keys(newAnswers)) {
    assert.match(html, new RegExp(`name="${name}"[^>]*required minlength="40" maxlength="1000"`), name);
  }
  assert.match(html, /Step 1 of 6/);
  assert.match(html, /<progress max="6"/);
  assert.equal((html.match(/data-stage/g) || []).length, 6);
  for (const skill of ["AI and agent orchestration", "Software and apps", "Design and accessibility", "Storytelling and media", "Community and lived experience"]) {
    assert.match(html, new RegExp(`value="${skill}"`), skill);
  }
  assert.doesNotMatch(html, /Data and machine learning/);
  const { validate } = require("../api/apply.js");
  const good = { full_name: "Test Applicant", gender: "Female", email: "a@example.com", phone: "+254712345678", institution: "KU", programme: "Design",
    year_of_study: "2nd year", motivation: "x".repeat(50), availability: "yes", heard_from: "Other", consent: "yes",
    links: ["https://example.com"], skills: ["AI and agent orchestration", "Community and lived experience"], ...newAnswers };
  const ok = validate(good);
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.row.skills, ["AI and agent orchestration", "Community and lived experience"]);
  for (const key of Object.keys(newAnswers)) {
    assert.ok(validate({ ...good, [key]: "" }).errors.includes(key.replace(/_/g, " ") + " is required"), key);
    assert.equal(validate({ ...good, [key]: "too short" }).errors.length, 1, key);
    assert.equal(validate({ ...good, [key]: "a".repeat(1001) }).errors.length, 1, key);
  }
});

test("an old tab without the new questions is told to refresh, and nothing is stored", async (t) => {
  const handler = require("../api/apply.js");
  const before = process.env;
  process.env = { APPLY_WEBHOOK_URL: "https://example.org/exec", APPLY_WEBHOOK_SECRET: "test" };
  t.after(() => { process.env = before; });
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true }));
  let result;
  const response = { setHeader() {}, status(code) { result = { code }; return this; }, json(body) { result.body = body; } };
  await handler({ method: "POST", headers: { "content-type": "application/json" }, body: {
    full_name: "Old Tab", gender: "Female", email: "old@example.com", phone: "+254712345678", institution: "KU", programme: "Design",
    year_of_study: "2nd year", motivation: "x".repeat(50), availability: "yes", heard_from: "Other", consent: "yes", links: ["https://example.com"] } }, response);
  assert.equal(result.code, 400);
  assert.match(result.body.errors[0], /Refresh this page/);
  assert.equal(fetch.mock.callCount(), 0);
});

test("the sheet gets the new answers in new end columns, and an older script still keeps them", async (t) => {
  const handler = require("../api/apply.js");
  const before = process.env;
  process.env = { APPLY_WEBHOOK_URL: "https://example.org/exec", APPLY_WEBHOOK_SECRET: "test" };
  t.after(() => { process.env = before; });
  let sent;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    sent = JSON.parse(options.body).application;
    return Response.json({ ok: true, reference: sent.reference });
  });
  const response = { setHeader() {}, status() { return this; }, json() {} };
  const motivation = "I want to learn how to prototype with co-designers.";
  await handler({ method: "POST", headers: { "content-type": "application/json" }, body: {
    full_name: "Test Applicant", gender: "Female", email: "t@example.com", phone: "+254712345678", institution: "KU", programme: "Design",
    year_of_study: "2nd year", motivation, availability: "yes", heard_from: "Other", consent: "yes", links: ["https://example.com"], ...newAnswers } }, response);
  assert.equal(sent.why, motivation);
  for (const value of Object.values(newAnswers)) assert.ok(sent.motivation.includes(value));
  assert.ok(sent.motivation.startsWith(motivation));

  const { runInNewContext } = await import("node:vm");
  const source = readFileSync(new URL("../google-apps-script/Code.gs", import.meta.url), "utf8");
  const run = (extraCells) => {
    const rows = [], writes = [];
    const sheet = {
      getSheetId: () => 1021745746,
      getRange: (row, col, rows_, cols) => ({
        getValues: () => [row === 1 && col === 21 ? extraCells.slice() : context.HEADERS],
        setValues: (v) => { writes.push(v[0]); extraCells.splice(0, 3, ...v[0]); return { setFontWeight: () => ({ setBackground: () => ({ setFontColor() {} }) }) }; }
      }),
      getLastRow: () => rows.length + 1,
      appendRow: row => rows.push(row)
    };
    const context = {
      console: { error() {} },
      SpreadsheetApp: { openById: () => ({ getSheets: () => [sheet] }) },
      ContentService: { MimeType: { JSON: "application/json" }, createTextOutput: body => ({ setMimeType: () => JSON.parse(body) }) },
      PropertiesService: { getScriptProperties: () => ({ getProperty: () => "test-only" }) },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }
    };
    runInNewContext(source, context);
    context.makePdf = () => { throw new Error("PDF unavailable"); };
    const out = context.doPost({ postData: { contents: JSON.stringify({ secret: "test-only", application: { ...sent, links: [] } }) } });
    return { out, rows, writes };
  };
  const empty = run(["", "", ""]);
  assert.equal(empty.out.ok, true);
  assert.equal(empty.writes.length, 1);
  assert.equal(empty.rows[0].length, 23);
  assert.equal(empty.rows[0][14], motivation);
  assert.deepEqual([...empty.rows[0].slice(20)], Object.values(newAnswers));
  const ready = run(["A persistent problem in Kenya", "Something they made, fixed or started", "Finding out what someone needs"]);
  assert.equal(ready.writes.length, 0);
  assert.equal(ready.rows[0].length, 23);
  const taken = run(["Someone's notes", "", ""]);
  assert.equal(taken.writes.length, 0);
  assert.equal(taken.rows[0].length, 20);
  assert.ok(Object.values(newAnswers).every(value => taken.rows[0][14].includes(value)));
});

test("drafts saved before the new questions keep their answers and get a one-time note", () => {
  const js = readFileSync(new URL("../apply-form.js", import.meta.url), "utf8");
  assert.match(js, /const draftVersion = 3;/);
  assert.match(js, /version: draftVersion/);
  const fn = js.match(/function announceNewQuestions\(\) \{[\s\S]*?\n  \}\n/)[0];
  const store = new Map();
  const window = { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } };
  const notice = { hidden: true, textContent: "" };
  const announce = new Function("window", "updatedNotice", "updatedKey", fn + "return announceNewQuestions;")(window, notice, "seen");
  announce();
  assert.equal(notice.hidden, false);
  assert.match(notice.textContent, /new questions/);
  notice.hidden = true;
  announce();
  assert.equal(notice.hidden, true);
});

test("the sheet filter is widened to cover the new answer columns, keeping its criteria", async () => {
  const { runInNewContext } = await import("node:vm");
  const source = readFileSync(new URL("../google-apps-script/Code.gs", import.meta.url), "utf8");
  const context = {};
  runInNewContext(source, context);
  const made = [];
  const sheetWith = (filter) => ({
    getMaxRows: () => 1000,
    getFilter: () => filter,
    getRange: (row, col, rows, cols) => ({ createFilter: () => {
      const created = { cols, criteria: [], setColumnFilterCriteria(c, v) { this.criteria.push([c, v]); } };
      made.push(created);
      return created;
    } })
  });
  let removed = false;
  const old = {
    getRange: () => ({ getColumn: () => 1, getNumColumns: () => 20 }),
    getColumnFilterCriteria: c => c === 3 ? { copy: () => ({ build: () => "status-is-new" }) } : null,
    remove: () => { removed = true; }
  };
  context.widenFilter(sheetWith(old));
  assert.equal(removed, true);
  assert.equal(made[0].cols, 23);
  assert.deepEqual([...made[0].criteria.map(p => [...p])], [[3, "status-is-new"]]);
  const wide = { getRange: () => ({ getColumn: () => 1, getNumColumns: () => 23 }), remove: () => assert.fail("should keep a wide filter") };
  context.widenFilter(sheetWith(wide));
  context.widenFilter(sheetWith(null));
  assert.equal(made.length, 2);
  assert.equal(made[1].cols, 23);
});
