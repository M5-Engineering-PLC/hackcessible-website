import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createDesk } = require("./review-desk.cjs");
const { createHandler } = require("../api/admin/[action].js");
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

const TEAM = [["Ann", "ann.lead@gmail.com", "Yes"], ["Ben", "ben@example.org", "Yes"], ["Cy", "cy@example.org", "Yes"], ["Dee", "dee@example.org", "No"]];
const person = (ref, over = {}) => {
  const p = { name: "Zawadi Testcase", email: ref + "@example.com", phone: "+254 700 000 001", gender: "Female", uni: "Kenyatta University", course: "Nursing",
    year: "2nd year", skills: "Health or clinical", links: "https://example.com/zawadi", why: "I am Zawadi and I study at KU. Write to zawadi@example.com.",
    experience: "My brother is Deaf.", availability: "partly", access: "Step-free room", problem: "Clinics at Kenyatta University have no signs.", built: "Zawadi's ramp, see https://example.com/ramp",
    needs: "I would ask with joy and listen, as on zawadi-shop.co.ke/about.", ...over };
  return [new Date("2026-12-20T09:00:00Z"), ref, "New", "", "", p.name, p.email, p.phone, p.gender, p.uni, p.course, p.year, p.skills, p.links, p.why, p.experience,
    p.availability, p.access, "Friend", "2026-12-20", p.problem, p.built, p.needs];
};
const APPS = [person("HK27-000001"), person("HK27-000002", { name: "Joy Sample", why: "It would be a joy to learn. Joy." }),
  person("HK27-000003", { name: "TEST ONLY row" }), person("HK27-000004", { name: "Ann Lead", email: "annlead@gmail.com" }),
  person("HK27-000005", { problem: "", built: "", needs: "", why: "Because.\n\nA persistent problem in Kenya:\nBuses.\n\nSomething they made, fixed or started:\nA stool.\n\nFinding out what someone needs:\nAsk." }),
  person("HK27-000006", { problem: "", built: "", needs: "" })];
const four = (n) => ({ listening: n, making: n, problem: n, motivation: n });
const desk = (over) => createDesk({ applications: APPS, team: TEAM, ...over });
const find = (out, ref) => out.applicants.find((a) => a.ref === ref);

test("nothing is returned without a session, and an ended or removed reviewer is shut out", () => {
  let clock = Date.UTC(2027, 0, 8, 8);
  const d = desk({ now: () => clock });
  for (const session of [undefined, "", "x", "a".repeat(43), 5, {}]) assert.deepEqual(d.post({ action: "state", session }), { ok: false, error: "signed_out" });
  assert.deepEqual(d.post({ action: "state", session: d.enter("dee@example.org") }), { ok: false, error: "not_allowed" });
  const session = d.enter("ann.lead@gmail.com");
  assert.equal(d.post({ action: "state", session }).ok, true);
  d.review.getSheetByName("Reviewers").cells[1][2] = "No";
  assert.equal(d.post({ action: "state", session }).error, "not_allowed");
  d.review.getSheetByName("Reviewers").cells[1][2] = "Yes";
  clock += 12 * 3600000 + 1;
  assert.equal(d.post({ action: "state", session }).error, "signed_out");
  const again = d.enter("ann.lead@gmail.com");
  assert.equal(d.post({ action: "signout", session: again }).ok, true);
  assert.equal(d.post({ action: "state", session: again }).error, "signed_out");
});

test("before two reviews, name, gender, university, contacts and others' scores are not sent", () => {
  const d = desk();
  const [ann, ben, cy] = ["annlead@gmail.com", "ben@example.org", "cy@example.org"].map(d.enter);
  const first = find(d.post({ action: "state", session: ann }), "HK27-000001");
  const sent = JSON.stringify(first);
  for (const secret of ["Zawadi", "Testcase", "Kenyatta", "KU", "Female", "example.com", "254", "Step-free", "partly"]) {
    assert.ok(!sent.includes(secret), secret);
  }
  for (const key of ["name", "gender", "university", "email", "phone", "links", "access", "availability", "reviews"]) assert.ok(!(key in first), key);
  assert.equal(first.linkCount, 1);
  assert.match(first.answers.why, /I am \[name\] and I study at \[university\]/);
  // An ordinary word that is also a name stays; the capitalised name goes.
  assert.equal(find(d.post({ action: "state", session: ann }), "HK27-000002").answers.why, "It would be a joy to learn. [name].");

  const mine = d.post({ action: "score", session: ann, ref: "HK27-000001", scores: { ...four(4), making: null }, note: "=SUM(1)" }).applicants[0];
  assert.deepEqual([mine.open, mine.count, mine.mine.scores.making, mine.mine.note, mine.reviews], [false, 1, null, "=SUM(1)", undefined]);
  const waiting = find(d.post({ action: "state", session: ben }), "HK27-000001");
  assert.deepEqual([waiting.count, waiting.mine, waiting.reviews, waiting.name], [1, null, undefined, undefined]);
  // The stored note can never run as a formula.
  assert.equal(d.review.getSheetByName("Scores").cells[1][6], " =SUM(1)");

  const opened = d.post({ action: "score", session: ben, ref: "HK27-000001", scores: four(2), note: "" }).applicants[0];
  assert.deepEqual([opened.open, opened.name, opened.university, opened.access, opened.availability], [true, "Zawadi Testcase", "Kenyatta University", "Step-free room", "partly"]);
  assert.deepEqual(opened.reviews.map((r) => [r.who, r.me, r.late]), [["Ann", false, false], ["Ben", true, false]]);
  // A change after opening is kept, and marked.
  const late = d.post({ action: "score", session: ann, ref: "HK27-000001", scores: four(3), note: "" }).applicants[0];
  assert.deepEqual(late.reviews.map((r) => r.late), [true, false]);
  assert.equal(late.count, 2);
  assert.equal(find(d.post({ action: "state", session: cy }), "HK27-000001").open, true);
});

test("tests and team members' own forms are set aside, and nobody scores their own", () => {
  const d = desk();
  const [ann, ben] = ["annlead@gmail.com", "ben@example.org"].map(d.enter);
  const out = d.post({ action: "state", session: ben });
  assert.equal(find(out, "HK27-000003").aside, "Test entry");
  assert.equal(find(out, "HK27-000004").aside, "A team member's own form");
  assert.equal(d.post({ action: "score", session: ben, ref: "HK27-000004", scores: four(5) }).error, "set_aside");
  assert.equal(d.post({ action: "aside", session: ben, ref: "HK27-000004", back: true }).applicants[0].aside, "");
  assert.equal(find(d.post({ action: "state", session: ann }), "HK27-000004").aside, "Your own form");
  assert.equal(d.post({ action: "score", session: ann, ref: "HK27-000004", scores: four(5) }).error, "set_aside");
  assert.equal(d.post({ action: "aside", session: ann, ref: "HK27-000004", back: true }).error, "set_aside");
  assert.equal(d.post({ action: "links", session: ann, ref: "HK27-000004" }).error, "not_found");
  const gone = d.post({ action: "aside", session: ben, ref: "HK27-000002", reason: "Withdrew" }).applicants[0];
  assert.deepEqual([gone.aside, gone.name, gone.answers], ["Withdrew", "", undefined]);
});

test("older rows: folded answers are split out, and missing ones are marked", () => {
  const d = desk();
  const out = d.post({ action: "state", session: d.enter("ben@example.org") });
  const split = find(out, "HK27-000005");
  assert.deepEqual([split.older, split.answers.why, split.answers.problem, split.answers.built, split.answers.needs], [false, "Because.", "Buses.", "A stool.", "Ask."]);
  assert.equal(find(out, "HK27-000006").older, true);
});

test("scores, weights and places are checked before anything is written", () => {
  const d = desk();
  const [ann, ben] = ["annlead@gmail.com", "ben@example.org"].map(d.enter);
  const bad = [undefined, {}, { ...four(3), making: 6 }, { ...four(3), making: "4" }, { ...four(3), making: 2.5 }, four(null)];
  for (const scores of bad) assert.equal(d.post({ action: "score", session: ann, ref: "HK27-000001", scores }).error, "bad_scores");
  assert.equal(d.post({ action: "score", session: ann, ref: "HK27-999999", scores: four(3) }).error, "not_found");
  assert.equal(d.post({ action: "score", session: ann, ref: "HK27-000001", scores: four(3), note: "x".repeat(1001) }).error, "too_long");
  assert.equal(d.review.getSheetByName("Scores").cells.length, 1);

  assert.equal(d.post({ action: "weights", session: ann, weights: { listening: 50, making: 25, problem: 20, motivation: 20 } }).error, "bad_weights");
  const weights = { listening: 40, making: 20, problem: 20, motivation: 20 };
  assert.deepEqual(d.post({ action: "weights", session: ann, weights }).weights, weights);
  assert.deepEqual(d.post({ action: "state", session: ben }).weights, weights);

  const place = (changes) => d.post({ action: "place", session: ann, changes });
  assert.equal(place([{ ref: "HK27-000001", decision: "place" }]).error, "not_open");
  for (const s of [ann, ben]) for (const ref of ["HK27-000001", "HK27-000002"]) d.post({ action: "score", session: s, ref, scores: four(4) });
  assert.equal(place([{ ref: "HK27-000001", decision: "place" }, { ref: "HK27-000002", decision: "maybe" }]).error, "bad_request");
  assert.equal(d.review.getSheetByName("Places").cells.length, 1);
  assert.equal(place([{ ref: "HK27-000001", team: "2" }]).error, "bad_request");
  const both = place([{ ref: "HK27-000001", decision: "place", team: "2" }, { ref: "HK27-000002", decision: "place", team: "3" }]).applicants;
  assert.deepEqual(both.map((a) => a.place.team), ["2", "3"]);
  assert.deepEqual(place([{ ref: "HK27-000001", spoken: true, note: "Free on Saturdays" }]).applicants[0].place, { decision: "place", team: "2", spoken: true, note: "Free on Saturdays" });
  assert.deepEqual(place([{ ref: "HK27-000001", decision: "reserve" }]).applicants[0].place, { decision: "reserve", team: "", spoken: true, note: "Free on Saturdays" });
  assert.equal(d.review.getSheetByName("Places").cells.length, 3);
});

test("the review desk never writes to the applications sheet, and errors carry no detail", () => {
  const d = desk();
  const before = JSON.stringify(d.inbox.tabs[0].cells);
  const s = d.enter("ben@example.org");
  d.post({ action: "score", session: s, ref: "HK27-000001", scores: four(3) });
  d.post({ action: "aside", session: s, ref: "HK27-000002", reason: "Withdrew" });
  assert.equal(JSON.stringify(d.inbox.tabs[0].cells), before);
  d.inbox.tabs[0].getDataRange = () => { throw new Error("Zawadi Testcase"); };
  assert.deepEqual(d.post({ action: "state", session: s }), { ok: false, error: "script_error" });
  assert.equal(JSON.parse(d.context.doPost({ postData: { contents: "{" } })).ok, false);
  for (const file of ["Code.gs", "Claude.gs"]) assert.doesNotMatch(read("google-apps-script/review/" + file), /console\.|Logger\./);
  assert.doesNotMatch(read("api/admin/[action].js"), /console\./);
});

test("Claude gets hidden answers under a code, and its score never opens a form or counts as a review", () => {
  const d = desk();
  const before = JSON.stringify(d.inbox.tabs[0].cells);
  const ben = d.enter("ben@example.org");
  assert.equal(d.context.sendToClaude().length, 4);
  const sheet = d.claude.cells, codes = d.review.getSheetByName("Blind").cells.slice(1);
  assert.equal(sheet.length, 5);
  const code = (ref) => codes.find((c) => c[1] === ref)[0];
  // The made-up answers all mention Zawadi, so the name is checked on that person's own row.
  const out = JSON.stringify([sheet.find((r) => r[0] === code("HK27-000001"))]) + JSON.stringify(sheet).replaceAll("Zawadi", "");
  for (const secret of ["HK27", "Zawadi", "Testcase", "Kenyatta", "KU", "Female", "Nursing", "2nd year", "example.com", "co.ke", "254", "Step-free", "partly", "Friend", "TEST ONLY", "Ann Lead"]) assert.ok(!out.includes(secret), secret);
  const row = (ref) => sheet.findIndex((r) => r[0] === code(ref));
  assert.equal(sheet[row("HK27-000006")][6], "needs, made, problem");
  assert.equal(sheet[row("HK27-000005")][6], "");
  // Running it again adds nothing and keeps the codes.
  const saved = JSON.stringify(sheet);
  d.context.sendToClaude();
  assert.equal(JSON.stringify(sheet), saved);

  const fill = (ref, values) => { const r = sheet[row(ref)]; values.forEach((v, i) => { r[7 + i] = v; }); };
  fill("HK27-000001", ["3.5", "4", 2, "5", "Zawadi asked first and listened.", "2026-12-28"]);
  fill("HK27-000002", ["9", "4", "2", "5", "Too high.", "2026-12-28"]);
  fill("HK27-000006", ["", "", "", "4", "Clear reason to join. The other questions weren't asked.", "2026-12-28"]);
  const state = d.post({ action: "state", session: ben });
  const a = find(state, "HK27-000001");
  assert.deepEqual(a.claude, { scores: { listening: 3.5, making: 4, problem: 2, motivation: 5 }, reason: "[name] asked first and listened." });
  assert.deepEqual([a.count, a.open, a.name], [0, false, undefined]);
  assert.equal(find(state, "HK27-000002").claude, undefined);
  assert.deepEqual(find(state, "HK27-000006").claude.scores, { listening: null, making: null, problem: null, motivation: 4 });
  // A score alone isn't enough: the answers stay until the card has its sentence too.
  assert.equal(a.summary, undefined);
  assert.equal(d.context.sendToClaude().length, 4);
  assert.notEqual(sheet[row("HK27-000001")][5], "");
  assert.equal(sheet[row("HK27-000001")][7], "3.5");
  const sentence = (ref, words) => { sheet[row(ref)][13] = words; };
  sentence("HK27-000001", "Zawadi built a ramp for a clinic.");
  sentence("HK27-000002", "x".repeat(221));
  sentence("HK27-000006", "Their form didn't ask what they've made.");
  const summed = d.post({ action: "state", session: ben });
  assert.equal(find(summed, "HK27-000001").summary, "[name] built a ramp for a clinic.");
  assert.equal(find(summed, "HK27-000002").summary, undefined);
  // Once scored and summed up the answers are taken away; anything that can't be used is cleared and asked for again.
  assert.equal(d.context.sendToClaude().length, 2);
  assert.equal(sheet[row("HK27-000002")][13], "");
  assert.equal(sheet[row("HK27-000001")].slice(1, 6).join(""), "");
  assert.equal(sheet[row("HK27-000001")][11], "Zawadi asked first and listened.");
  assert.equal(sheet[row("HK27-000002")].slice(7).join(""), "");
  assert.notEqual(sheet[row("HK27-000002")][5], "");
  // A sentence shows before there is a score, and not for a form that is set aside.
  sentence("HK27-000002", "Learned to repair radios.");
  assert.equal(find(d.post({ action: "state", session: ben }), "HK27-000002").summary, "Learned to repair radios.");
  // Setting a form aside takes its answers away and hides the score; bringing it back returns both.
  assert.equal(d.post({ action: "aside", session: ben, ref: "HK27-000002", reason: "Withdrew" }).applicants[0].summary, undefined);
  d.context.sendToClaude();
  assert.equal(sheet[row("HK27-000002")].slice(1, 6).join(""), "");
  d.post({ action: "aside", session: ben, ref: "HK27-000002", back: true });
  d.context.sendToClaude();
  assert.notEqual(sheet[row("HK27-000002")][5], "");
  assert.equal(JSON.stringify(d.inbox.tabs[0].cells), before);

  // A sheet from before the summaries still works, and gets the new column.
  sheet[0].length = 13;
  assert.equal(find(d.post({ action: "state", session: ben }), "HK27-000001").claude.scores.making, 4);
  d.context.sendToClaude();
  assert.equal(sheet[0][13], "Summary");

  // A changed or missing sheet stops Claude's part only.
  sheet[0][3] = "Something else";
  const still = d.post({ action: "state", session: ben });
  assert.deepEqual([still.ok, find(still, "HK27-000001").claude, find(still, "HK27-000001").summary], [true, undefined, undefined]);
  assert.throws(() => d.context.sendToClaude(), /claude_sheet_changed/);
});

test("Claude is told once for each new form, with nothing about anyone, and only when it is set up", () => {
  const calls = [];
  let clock = Date.UTC(2026, 11, 29, 8), answer = 200;
  const apps = APPS.slice(0, 1);
  const d = desk({ applications: apps, now: () => clock, ping: (url, options) => { calls.push([url, options]); return answer; } });
  assert.equal(d.context.checkForNew(), "off");
  d.props.set("PING_TOKEN", " made-up-token\n");
  assert.equal(d.context.checkForNew(), "off");
  const setting = d.review.getSheetByName("Settings").cells.find((r) => r[0] === "claude_task_id");
  setting[1] = "https://evil.example/trig_x";
  assert.equal(d.context.checkForNew(), "off");
  setting[1] = "trig_example";
  assert.equal(calls.length, 0);
  assert.equal(d.context.checkForNew(), "rang");
  assert.equal(calls[0][0], "https://api.anthropic.com/v1/claude_code/routines/trig_example/fire");
  assert.deepEqual([calls[0][1].payload, calls[0][1].headers.Authorization], ["{}", "Bearer made-up-token"]);
  assert.equal(d.context.checkForNew(), "nothing new");
  d.inbox.tabs[0].cells.push(APPS[1]);
  answer = 429;
  assert.equal(d.context.checkForNew(), "no answer");
  answer = 200;
  assert.equal(d.context.checkForNew(), "waiting to try again");
  clock += 3600001;
  assert.equal(d.context.checkForNew(), "rang");
  assert.equal(d.context.checkForNew(), "nothing new");
  assert.equal(calls.length, 3);
});

/* ---------- Google sign-in ---------- */

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "RS256" };
const sign = (claims, key = privateKey) => {
  const part = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const text = part({ alg: "RS256", kid: "k1" }) + "." + part(claims);
  return text + "." + crypto.sign("RSA-SHA256", Buffer.from(text), key).toString("base64url");
};

async function visit(handler, { method = "GET", action, headers = {}, body }) {
  const out = { headers: {} };
  const res = { setHeader(k, v) { out.headers[k] = v; }, status(c) { out.code = c; return res; }, json(v) { out.body = v; return res; }, end() { return res; } };
  await handler({ method, query: { action }, headers: { host: "www.hackcessible.co.ke", ...headers }, body }, res);
  return out;
}

function site(t) {
  const before = process.env;
  process.env = { REVIEW_SCRIPT_URL: "https://script.example/exec", GOOGLE_CLIENT_ID: "client.example" };
  t.after(() => { process.env = before; });
  const d = desk({ tokens: (token) => {
    const [head, body, sig] = token.split(".");
    if (!crypto.verify("RSA-SHA256", Buffer.from(head + "." + body), publicKey, Buffer.from(sig, "base64url"))) return null;
    const c = JSON.parse(Buffer.from(body, "base64url"));
    return { ...c, email_verified: String(c.email_verified), exp: String(c.exp), iat: String(c.iat) };
  } });
  const handler = createHandler({ fetch: async (url, options) =>
    url.includes("certs") ? Response.json({ keys: [jwk] }) : Response.json(d.post(JSON.parse(options.body))) });
  const signIn = async (over = {}, { key, state, cookie } = {}) => {
    const start = await visit(handler, { action: "start" });
    const ask = new URL(start.headers.Location);
    const now = Math.floor(Date.now() / 1000);
    const claims = { iss: "https://accounts.google.com", aud: "client.example", email: "annlead@gmail.com", email_verified: true, iat: now, exp: now + 3600, nonce: ask.searchParams.get("nonce"), ...over };
    const back = await visit(handler, { method: "POST", action: "callback", headers: { cookie: cookie ?? start.headers["Set-Cookie"].split(";")[0] },
      body: { state: state ?? ask.searchParams.get("state"), id_token: sign(claims, key) } });
    return { ask, back };
  };
  return { d, handler, signIn };
}

test("a listed Google account gets in and reads the desk through its cookie", async (t) => {
  const { handler, signIn } = site(t);
  const { ask, back } = await signIn();
  assert.equal(ask.origin + ask.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(ask.searchParams.get("redirect_uri"), "https://www.hackcessible.co.ke/api/admin/callback");
  assert.deepEqual([ask.searchParams.get("response_type"), ask.searchParams.get("scope")], ["id_token", "openid email"]);
  assert.equal(back.headers.Location, "/admin");
  const cookie = back.headers["Set-Cookie"][1];
  assert.match(cookie, /^__Host-hk_admin=[\w-]{43}; Path=\/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict$/);
  const call = (body, headers = {}) => visit(handler, { method: "POST", action: "call", body, headers: { "content-type": "application/json", origin: "https://www.hackcessible.co.ke", cookie: cookie.split(";")[0], ...headers } });
  const state = await call({ action: "state" });
  assert.deepEqual([state.code, state.body.me.name, state.headers["Cache-Control"]], [200, "Ann", "no-store"]);
  assert.equal((await call({ action: "state" }, { origin: "https://evil.example" })).code, 403);
  assert.equal((await call({ action: "state" }, { "content-type": "text/plain" })).code, 403);
  assert.equal((await call({ action: "signin" })).code, 400);
  assert.equal((await call({ action: "state" }, { cookie: "" })).code, 401);
  assert.equal((await call({ action: "state" }, { cookie: "__Host-hk_admin=" + "a".repeat(43) })).code, 401);
  assert.match((await call({ action: "signout" })).headers["Set-Cookie"], /Max-Age=0/);
  assert.equal((await call({ action: "state" })).code, 401);
});

test("a stranger, a forged token or a replayed answer never gets a session", async (t) => {
  const { signIn, d } = site(t);
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
  const old = Math.floor(Date.now() / 1000) - 7200;
  const cases = [
    [{ email: "stranger@gmail.com" }, {}, "account"], [{ email: "dee@example.org" }, {}, "account"],
    [{ aud: "another.site" }, {}, "retry"], [{ iss: "https://evil.example" }, {}, "retry"], [{ exp: old }, {}, "retry"], [{ nonce: "other" }, {}, "retry"],
    [{ email_verified: false }, {}, "retry"], [{}, { key: other }, "retry"], [{}, { state: "other" }, "retry"], [{}, { cookie: "" }, "retry"]
  ];
  for (const [claims, options, problem] of cases) {
    const { back } = await signIn(claims, options);
    assert.equal(back.headers.Location, "/admin?problem=" + problem, JSON.stringify([claims, problem]));
    assert.doesNotMatch(String(back.headers["Set-Cookie"]), /hk_admin/);
  }
  assert.equal([...d.props.keys()].filter((k) => k.startsWith("session_")).length, 0);
  // Straight to the review desk, past the website: the same checks apply there.
  const now = Math.floor(Date.now() / 1000), session = "b".repeat(43);
  const good = { iss: "https://accounts.google.com", aud: "client.example", email: "annlead@gmail.com", email_verified: true, iat: now, exp: now + 3600 };
  const ask = (claims, key) => d.post({ action: "signin", session, id_token: sign(claims, key) }).error;
  const before = d.checks();
  assert.deepEqual([ask({ ...good, email: "stranger@gmail.com" }), ask({ ...good, aud: "x" }), ask({ ...good, iat: now - 700 })], Array(3).fill("not_allowed"));
  assert.equal(d.checks(), before);
  assert.equal(ask(good, other), "not_allowed");
  assert.equal(ask(good), undefined);
});

test("until it is set up, the page says so and the apply form is untouched", async (t) => {
  const { handler } = site(t);
  process.env = {};
  assert.equal((await visit(handler, { action: "start" })).headers.Location, "/admin?problem=setup");
  assert.equal((await visit(handler, { method: "POST", action: "call", headers: { "content-type": "application/json" }, body: { action: "state" } })).code, 503);
});

test("the team page is reachable from every footer, kept out of search, and loads nothing from outside", () => {
  assert.match(read("site.js"), /<a class="btn" href="\/admin" rel="nofollow">Team admin<\/a>/);
  const page = read("admin.html");
  assert.match(page, /<meta name="robots" content="noindex,nofollow">/);
  assert.doesNotMatch(page, /src="https?:|vercel-insights/);
  assert.doesNotMatch(read("sitemap.xml"), /admin/);
  assert.doesNotMatch(read("admin.js"), /innerHTML|insertAdjacentHTML|document\.write/);
  const rule = JSON.parse(read("vercel.json")).headers.find((r) => r.source === "/admin").headers;
  assert.deepEqual(rule.map((r) => r.value), ["no-store", "noindex, nofollow"]);
  // The public repository holds no team addresses.
  for (const file of ["google-apps-script/review/Code.gs", "google-apps-script/review/Claude.gs", "google-apps-script/review/README.md", "api/admin/[action].js", "admin.js"]) assert.doesNotMatch(read(file), /@gmail\.com(?!")/, file);
});
