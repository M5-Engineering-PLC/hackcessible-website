/* /api/admin/start, /callback and /call: the way in to the review page.

   Google sign-in uses an ID token posted back to /callback, so it needs only a
   client ID and no client secret. This function checks the token's signature,
   nonce and state, then hands it to the review desk (google-apps-script/review),
   which checks it again and decides whether that address may sign in. The
   session is a random token in an HttpOnly cookie. The review desk decides what
   each reviewer may see; this function stores and logs nothing.

   Needs two Vercel environment variables, neither of them a secret:
     REVIEW_SCRIPT_URL   the review desk's web app URL (ends in /exec)
     GOOGLE_CLIENT_ID    the OAuth client ID for this site */

const crypto = require("crypto");

const HOME = "https://www.hackcessible.co.ke";
const KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const FLOW = "__Host-hk_flow";
const SESSION = "__Host-hk_admin";
const ACTIONS = ["state", "links", "score", "weights", "place", "aside", "signout"];
const STATUS = { signed_out: 401, not_allowed: 403, not_set_up: 503, not_found: 404 };

const cookie = (name, value, seconds, sameSite) =>
  `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=${sameSite}`;

function readCookie(req, name) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const at = part.indexOf("=");
    if (part.slice(0, at).trim() === name) return part.slice(at + 1).trim();
  }
  return "";
}

function same(a, b) {
  const [x, y] = [a, b].map((v) => crypto.createHash("sha256").update(String(v)).digest());
  return Boolean(a) && Boolean(b) && crypto.timingSafeEqual(x, y);
}

function createHandler({ fetch: request = (...args) => fetch(...args), now = Date.now } = {}) {
  let keys = { at: 0, list: [] };

  async function googleKey(kid) {
    const find = () => keys.list.find((k) => k.kid === kid);
    if (!find() || now() - keys.at > 3600000) {
      const r = await request(KEYS_URL, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("keys");
      keys = { at: now(), list: (await r.json()).keys };
    }
    return find();
  }

  async function verified(token, nonce, clientId) {
    try {
      const [head, body, signature] = String(token).split(".");
      const { alg, kid } = JSON.parse(Buffer.from(head, "base64url"));
      if (alg !== "RS256") return false;
      const jwk = await googleKey(kid);
      if (!jwk) return false;
      const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
      if (!crypto.verify("RSA-SHA256", Buffer.from(head + "." + body), key, Buffer.from(signature, "base64url"))) return false;
      const c = JSON.parse(Buffer.from(body, "base64url"));
      return c.aud === clientId && ["https://accounts.google.com", "accounts.google.com"].includes(c.iss) &&
        c.exp * 1000 > now() && c.email_verified === true && same(c.nonce, nonce);
    } catch { return false; }
  }

  /* Apps Script answers with a redirect to its output; fetch follows it. */
  async function desk(url, body) {
    try {
      const r = await request(url, {
        method: "POST", redirect: "follow", signal: AbortSignal.timeout(28000),
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body)
      });
      const out = await r.json();
      return out && typeof out === "object" ? out : { ok: false, error: "unreachable" };
    } catch { return { ok: false, error: "unreachable" }; }
  }

  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");
    const script = process.env.REVIEW_SCRIPT_URL?.trim();
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const action = req.query?.action;
    const back = (problem) => {
      res.setHeader("Location", "/admin" + (problem ? "?problem=" + problem : ""));
      return res.status(303).end();
    };

    if (action === "start" && req.method === "GET") {
      if (!script || !clientId) return back("setup");
      /* Google only returns to the www address, and the cookie has to be there too. */
      if (req.headers.host !== new URL(HOME).host) {
        res.setHeader("Location", HOME + "/api/admin/start");
        return res.status(303).end();
      }
      const state = crypto.randomBytes(24).toString("base64url");
      const nonce = crypto.randomBytes(24).toString("base64url");
      /* Google's reply is a cross-site POST, so this short-lived cookie has to be SameSite=None. */
      res.setHeader("Set-Cookie", cookie(FLOW, state + "." + nonce, 600, "None"));
      res.setHeader("Location", "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
        client_id: clientId, redirect_uri: HOME + "/api/admin/callback", response_type: "id_token",
        response_mode: "form_post", scope: "openid email", prompt: "select_account", state, nonce
      }));
      return res.status(303).end();
    }

    if (action === "callback" && req.method === "POST") {
      const [state, nonce] = readCookie(req, FLOW).split(".");
      const form = req.body && typeof req.body === "object" ? req.body : {};
      const done = cookie(FLOW, "", 0, "None");
      res.setHeader("Set-Cookie", done);
      if (!script || !clientId) return back("setup");
      if (form.error) return back("cancelled");
      if (!same(form.state, state) || !(await verified(form.id_token, nonce, clientId))) return back("retry");
      const session = crypto.randomBytes(32).toString("base64url");
      const out = await desk(script, { action: "signin", id_token: form.id_token, session });
      if (out.ok !== true) return back(out.error === "not_allowed" ? "account" : out.error === "not_set_up" ? "setup" : "retry");
      res.setHeader("Set-Cookie", [done, cookie(SESSION, session, 12 * 3600, "Strict")]);
      return back();
    }

    if (action === "call") {
      if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method" }); }
      const origin = req.headers.origin;
      if (!String(req.headers["content-type"] || "").includes("application/json") ||
        (origin && origin.replace(/^https?:\/\//, "") !== req.headers.host)) return res.status(403).json({ error: "forbidden" });
      const body = req.body;
      if (!body || typeof body !== "object" || Array.isArray(body) || !ACTIONS.includes(body.action) ||
        JSON.stringify(body).length > 20000) return res.status(400).json({ error: "bad_request" });
      if (!script || !clientId) return res.status(503).json({ error: "not_set_up" });
      const session = readCookie(req, SESSION);
      if (!session) return res.status(401).json({ error: "signed_out" });
      const { ref, scores, note, weights, changes, reason, back: bring } = body;
      const out = await desk(script, { action: body.action, session, ref, scores, note, weights, changes, reason, back: bring });
      if (out.error === "signed_out" || body.action === "signout") res.setHeader("Set-Cookie", cookie(SESSION, "", 0, "Strict"));
      if (out.ok === true) return res.status(200).json(out);
      return res.status(STATUS[out.error] || (["unreachable", "script_error"].includes(out.error) ? 502 : 400)).json({ error: out.error || "unreachable" });
    }

    return res.status(404).json({ error: "not_found" });
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
