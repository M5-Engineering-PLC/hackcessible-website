/* POST /api/apply — Cohort 2027 applications.
   Validates on the server, drops honeypot submissions, then forwards the
   application to the Google Apps Script web app that sits on the
   "Hackcessible Cohort 2027 applications" Google Sheet (see
   google-apps-script/). That script appends a row and makes a PDF profile.
   Needs two Vercel environment variables (server-only, never sent to the browser):
     APPLY_WEBHOOK_URL     the Apps Script web app URL (ends in /exec)
     APPLY_WEBHOOK_SECRET  the shared secret that setup() printed
   Without them the endpoint answers 503 and the browser keeps the draft. */

const crypto = require("crypto");

const LIMITS = {
  full_name: [2, 120, true], email: [5, 200, true], phone: [7, 30, true],
  gender: [0, 40, false], institution: [2, 160, true], programme: [2, 160, true],
  year_of_study: [2, 40, true], motivation: [40, 1500, true], experience: [0, 1000, false],
  availability: [2, 10, true], access_needs: [0, 1000, false], heard_from: [2, 160, true],
  other_skill: [0, 120, false], referred_by: [0, 120, false],
  persistent_problem: [40, 1000, true], something_built: [40, 1000, true], user_needs: [40, 1000, true]
};
/* Labels for the three "How you think" answers, in form order. */
const QUESTIONS = [
  ["persistent_problem", "A persistent problem in Kenya"],
  ["something_built", "Something they made, fixed or started"],
  ["user_needs", "Finding out what someone needs"]
];
const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "5th year or above", "Postgraduate", "Recent graduate"];
const AVAIL = ["yes", "partly", "no"];
const GENDERS = ["", "Male", "Female"];
const SKILLS = ["Electronics or hardware", "Software or coding", "Design or making", "Health or clinical", "Research or writing", "Business or project management",
  "AI and agent orchestration", "Software and apps", "Design and accessibility", "Storytelling and media", "Community and lived experience", "Other"];

function clean(v) { return typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim() : ""; }

function validate(body) {
  const errors = [], row = {};
  for (const [k, [min, max, req]] of Object.entries(LIMITS)) {
    const v = clean(body[k]);
    if (req && !v) { errors.push(`${k.replace(/_/g, " ")} is required`); continue; }
    if (v && (v.length < min || v.length > max)) { errors.push(`${k.replace(/_/g, " ")} must be ${min}–${max} characters`); continue; }
    row[k] = v || null;
  }
  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(row.email)) errors.push("email address looks wrong");
  if (row.phone && !/^\+?[0-9 ()-]{7,20}$/.test(row.phone)) errors.push("phone number looks wrong");
  if (row.year_of_study && !YEARS.includes(row.year_of_study)) errors.push("year of study is not one of the options");
  if (row.availability && !AVAIL.includes(row.availability)) errors.push("availability is not one of the options");
  if (!GENDERS.includes(row.gender || "")) errors.push("gender is not one of the options");
  const skills = Array.isArray(body.skills) ? body.skills.map(clean).filter((s) => SKILLS.includes(s)) : [];
  row.skills = [...new Set(skills)];
  if (!row.skills.includes("Other")) row.other_skill = null;
  if (row.heard_from !== "Friend") row.referred_by = null;
  const links = Array.isArray(body.links) ? body.links.map(clean).filter(Boolean) : [];
  if (!links.length) errors.push("Add at least one link to your work.");
  if (links.length > 3) errors.push("add at most 3 links");
  for (const l of links) {
    let u = null;
    try { u = new URL(l); } catch {}
    if (!u || !/^https?:$/.test(u.protocol) || l.length > 300) { errors.push(`"${l.slice(0, 60)}" is not a web link`); }
  }
  row.links = links.slice(0, 3);
  if (body.consent !== "yes") errors.push("consent is required");
  row.consent_at = new Date().toISOString();
  return { errors, row };
}

/* The full copy of each application, with every answer, goes to the team only.
   Applicants get a short confirmation from the M5 mailbox instead, so the site
   never emails their answers back to them. */
const TEAM_INBOXES = ["m5engineeringllc26@gmail.com", "nbi.cime@aku.edu"];

async function sendTeamCopy(row) {
  const { RESEND_API_KEY, MAIL_FROM, MAIL_REPLY_TO } = process.env;
  if (!RESEND_API_KEY || !MAIL_FROM || !MAIL_REPLY_TO) return;

  const answers = Object.entries(row)
    .filter(([key]) => key !== "reference")
    .map(([key, value]) => {
      const label = key.replaceAll("_", " ");
      const answer = Array.isArray(value) ? value.join(", ") : value;
      const fallback = key === "gender" ? "Not provided (optional)" : "No answer";
      return label[0].toUpperCase() + label.slice(1) + ": " + (answer || fallback);
    });
  const text = [
    "New application to Hackcessible Kenya Cohort 2027.",
    "Reference: " + row.reference + ".",
    "This full copy goes only to the team. The applicant does not receive it.",
    "Answers",
    ...answers
  ].join("\n\n");
  const escaped = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(4000),
    headers: { Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: MAIL_FROM, to: TEAM_INBOXES, reply_to: MAIL_REPLY_TO,
      subject: "New Cohort 2027 application: " + row.full_name + " (" + row.reference + ")",
      text, html: "<p>" + escaped.replaceAll("\n\n", "</p><p>").replaceAll("\n", "<br>") + "</p>"
    })
  });
  if (!response.ok) console.error("apply: team copy rejected", response.status);
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const url = process.env.APPLY_WEBHOOK_URL?.trim();
  const secret = process.env.APPLY_WEBHOOK_SECRET?.trim();
  if (req.method === "GET") {
    const configured = Boolean(url && secret);
    return res.status(configured ? 200 : 503).json({ configured });
  }
  if (req.method !== "POST") { res.setHeader("Allow", "GET, POST"); return res.status(405).json({ error: "Method not allowed" }); }
  const ct = String(req.headers["content-type"] || "");
  if (!ct.includes("application/json")) return res.status(415).json({ error: "Send JSON" });
  const origin = req.headers.origin;
  if (origin && !/^https:\/\/(www\.)?hackcessible\.co\.ke$|\.vercel\.app$|^http:\/\/localhost(:\d+)?$/.test(origin)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== "object" || Array.isArray(body) || JSON.stringify(body).length > 16000) return res.status(400).json({ errors: ["The application could not be read"] });

  const reference = "HK27-" + crypto.randomBytes(3).toString("hex").toUpperCase();
  /* Honeypot: bots fill every field. Pretend success, store nothing. */
  if (clean(body.website)) return res.status(200).json({ ok: true, reference });

  /* A tab opened before the new questions shipped sends none of them. */
  if (QUESTIONS.every(([key]) => body[key] === undefined)) {
    return res.status(400).json({ errors: ["We’ve added three new questions. Refresh this page to answer them. Your answers so far are saved in this browser."] });
  }
  const { errors, row } = validate(body);
  if (errors.length) return res.status(400).json({ errors });

  if (!url || !secret) return res.status(503).json({ error: "Applications are not connected yet" });

  row.reference = reference;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    /* Apps Script answers with a redirect to its output; fetch follows it. */
    // The deployed Sheet and PDF read only the original two columns.
    const application = { ...row };
    // An Apps Script without the new columns still stores the new answers:
    // it gets them inside "motivation". A current script uses "why" and the
    // separate fields instead.
    application.why = row.motivation;
    application.motivation = [row.motivation, ...QUESTIONS.map(([key, label]) => label + ":\n" + row[key])].join("\n\n");
    if (row.other_skill) application.skills = row.skills.map(skill => skill === "Other" ? "Other: " + row.other_skill : skill);
    if (row.referred_by) application.heard_from += ": " + row.referred_by;
    const r = await fetch(url, {
      method: "POST", redirect: "follow", signal: ctrl.signal,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret, application })
    });
    const out = await r.json();
    if (r.ok && out?.ok === true && out.duplicate === true) {
      return res.status(200).json({ ok: true, duplicate: true, reference: "already received" });
    }
    if (!r.ok || out?.ok !== true || out.reference !== reference) {
      console.error("apply: storage did not acknowledge the reference", r.status);
      return res.status(502).json({ error: "Storage error" });
    }
  } catch (error) {
    console.error("apply: storage request failed", error?.name);
    return res.status(502).json({ error: "Storage unreachable" });
  } finally {
    clearTimeout(timer);
  }
  try {
    await sendTeamCopy(row);
  } catch (error) {
    console.error("apply: team copy failed", error?.name);
  }
  return res.status(201).json({ ok: true, reference });
};

module.exports.validate = validate;
