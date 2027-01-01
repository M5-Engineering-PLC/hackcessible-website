/* PRACTICE COPY ONLY. Never merge this branch: it signs anyone in as a made-up
   reviewer and shows made-up applicants, held in memory. */
const { createDesk } = require("../_practice/desk.js");
const people = require("../_practice/people.js");

const team = ["Amani", "Bakari", "Chela", "Dalila", "Eshe"].map((n) => [n, n.toLowerCase() + "@example.org", "Yes"]);
const desk = createDesk({ applications: people, team });
const tokens = Object.fromEntries(team.map(([n, email]) => {
  const token = (n + "-practice-").padEnd(43, "0");
  desk.props.set(desk.context.sessionKey(token), JSON.stringify({ who: email, until: Date.UTC(2030, 0, 1) }));
  return [n, token];
}));
const pick = (n) => Math.max(1, Math.min(5, n));
people.slice(0, 29).forEach((p, i) => {
  const base = [4, 2, 3, 5, 3, 4, 2][i % 7];
  [0, 1].forEach((k) => {
    if (i > 25 && k) return;
    const who = team[1 + ((i + k * 2) % 4)][0], off = (n) => ((i * 7 + n * 5 + k * 3) % 3) - 1;
    const late = p[20] === "";
    desk.post({ action: "score", session: tokens[who], ref: p[1], note: k || i % 4 ? "" : "Clear about one person and one place.",
      scores: { listening: late ? null : pick(base + off(1) + (i % 8 === 3 && k ? -2 : 0)), making: late ? null : pick(base + off(2)), problem: late ? null : pick(base + off(3)), motivation: pick(base + off(4)) } });
  });
});
const chosen = people.slice(0, 26).filter((_, i) => ![1, 6, 15, 24].includes(i)).map((p, i) => ({ ref: p[1], decision: i > 19 ? "reserve" : "place" }));
desk.post({ action: "place", session: tokens.Eshe, changes: chosen });

/* Made-up blind scores, the way the scheduled task would write them. */
const sums = [["pump", "Repaired a leaking pump on a family farm, cutting a second seal from an old tube after the first one failed."],
  ["reading club", "Started a Saturday reading club for six children and moved its time when two stopped coming."],
  ["ideas for apps", "Says they have ideas for apps, and doesn't describe anything they have made yet."],
  ["soil sensor", "Built a soil sensor and sealed its board with nail varnish after candle wax cracked."]];
const reasons = ["Starts by watching how the person already copes, and says what went wrong with the pump. Little on what they would give the programme.",
  "Names a real problem but nobody in particular. Would design from a questionnaire rather than time with the person.",
  "Close to a real situation and ready to drop the first idea. The thing they made is described in one line."];
desk.context.sendToClaude();
desk.claude.cells.slice(1).forEach((r, i) => {
  if (i % 11 === 7) return;
  const n = (k) => String(Math.max(1, Math.min(5, 3.5 + ((i * 5 + k * 3) % 7 - 3) / 2)));
  const old = r[6] !== "";
  [old ? "" : n(0), old ? "" : n(1), old ? "" : n(2), n(3), old ? "A clear reason to join. The form they used didn't ask the other three questions." : reasons[i % 3], "2026-12-28"].forEach((v, k) => { r[7 + k] = v; });
  r[13] = old ? "Their form didn't ask what they've made. They write about a brother's hearing aid and wanting to learn to ask people what they need." : sums.find(([k]) => r[3].includes(k))[1];
});

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const { action, as } = req.query;
  if (action === "start") {
    if (tokens[as]) { res.setHeader("Set-Cookie", "practice=" + as + "; Path=/; HttpOnly; Secure; SameSite=Lax"); res.setHeader("Location", "/admin"); return res.status(303).end(); }
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Practice sign-in</title><link rel="stylesheet" href="/styles.css?v=20261228a"><main class="wrap" style="padding:3rem 0"><h1>Practice sign-in</h1><p>On the real page this is Google. Choose a made-up reviewer:</p>' +
      team.map(([n]) => '<p><a class="btn" href="/api/admin/start?as=' + n + '">' + n + "</a></p>").join("") + "</main></html>");
  }
  if (action !== "call" || req.method !== "POST") return res.status(404).json({ error: "not_found" });
  const as2 = (/practice=(\w+)/.exec(req.headers.cookie || "") || [])[1];
  if (req.body.action === "signout") { res.setHeader("Set-Cookie", "practice=; Path=/; Max-Age=0"); return res.status(200).json({ ok: true }); }
  if (!tokens[as2]) return res.status(401).json({ error: "signed_out" });
  await new Promise((r) => setTimeout(r, 700));
  const out = desk.post({ ...req.body, session: tokens[as2] });
  return res.status(out.ok ? 200 : 400).json(out.ok ? out : { error: out.error });
};
