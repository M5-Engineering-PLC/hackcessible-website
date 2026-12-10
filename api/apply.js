/* POST /api/apply — Cohort 2027 applications.
   Validates on the server, drops honeypot submissions, and stores the row in
   Supabase through its REST API with a server-only key (never sent to the
   browser). Needs two Vercel environment variables:
     SUPABASE_URL         https://<ref>.supabase.co
     SUPABASE_SECRET_KEY  secret (service-role) key for that project
   Without them the endpoint answers 503 and the form offers an email fallback. */

const crypto = require("crypto");

const LIMITS = {
  full_name: [2, 120, true], email: [5, 200, true], phone: [7, 30, true],
  gender: [0, 40, false], institution: [2, 160, true], programme: [2, 160, true],
  year_of_study: [2, 40, true], motivation: [40, 1500, true], experience: [0, 1000, false],
  availability: [2, 10, true], access_needs: [0, 1000, false], heard_from: [0, 160, false]
};
const YEARS = ["1st year", "2nd year", "3rd year", "4th year", "5th year or above", "Postgraduate", "Recent graduate"];
const AVAIL = ["yes", "partly", "no"];
const GENDERS = ["", "Woman", "Man", "Non-binary", "self-described"];
const SKILLS = ["Electronics or hardware", "Software or coding", "Design or making", "Health or clinical", "Research or writing", "Business or project management"];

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
  if (body.consent !== "yes") errors.push("consent is required");
  row.consent_at = new Date().toISOString();
  return { errors, row };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Method not allowed" }); }
  const ct = String(req.headers["content-type"] || "");
  if (!ct.includes("application/json")) return res.status(415).json({ error: "Send JSON" });
  const origin = req.headers.origin;
  if (origin && !/^https:\/\/(www\.)?hackcessible\.co\.ke$|\.vercel\.app$|^http:\/\/localhost(:\d+)?$/.test(origin)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== "object" || JSON.stringify(body).length > 12000) return res.status(400).json({ errors: ["The application could not be read"] });

  const reference = "HK27-" + crypto.randomBytes(3).toString("hex").toUpperCase();
  /* Honeypot: bots fill every field. Pretend success, store nothing. */
  if (clean(body.website)) return res.status(200).json({ ok: true, reference });

  const { errors, row } = validate(body);
  if (errors.length) return res.status(400).json({ errors });

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return res.status(503).json({ error: "Applications are not connected yet" });

  row.reference = reference;
  row.user_agent = String(req.headers["user-agent"] || "").slice(0, 300);
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/cohort_2027_applications`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row)
    });
    if (r.status === 409) return res.status(200).json({ ok: true, reference: "already-received" });
    if (!r.ok) { console.error("apply: storage error", r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ error: "Storage error" }); }
  } catch (e) {
    console.error("apply: storage unreachable", e && e.message);
    return res.status(502).json({ error: "Storage unreachable" });
  }
  return res.status(201).json({ ok: true, reference });
};

module.exports.validate = validate;
