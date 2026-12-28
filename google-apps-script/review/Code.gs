/**
 * Hackcessible Cohort 2027 review desk: the store behind /admin.
 *
 * A separate Apps Script project from the one that receives applications.
 * It only ever READS the applications sheet. Scores, weights, places and the
 * list of people who may sign in live in its own private spreadsheet, which
 * setup() creates.
 *
 * Every request except a sign-in needs a session. A sign-in needs a Google ID
 * token for this site from an address marked "Yes" on the Reviewers tab, so
 * the web app address on its own opens nothing. Names, gender, university and
 * other people's scores stay out of the answer until two reviewers have
 * scored that applicant.
 *
 * Claude also scores each form, blind. checkForNew(), on a timer, copies the
 * hidden version of the answers to a second private spreadsheet under a random
 * code and lets Claude know. Which code belongs to whom stays here. Claude's score is shown beside
 * the team's and never counts as a review.
 *
 * Setup is in README.md beside this file.
 */

var APPLICATIONS_ID = "1ZAs-JuXSj5gKiVRadXxX3ZYuiueOg7bwg2ZzX4jLVvU";
var APPLICATIONS_TAB_ID = 1021745746;
var REVIEWERS_NEEDED = 2;
var SESSION_HOURS = 12;
var CRITERIA = ["listening", "making", "problem", "motivation"];
var DEFAULT_WEIGHTS = { listening: 35, making: 25, problem: 20, motivation: 20 };
var DECISIONS = ["", "place", "reserve", "no"];
var TEAMS = ["", "1", "2", "3", "4", "5"];
var TABS = {
  Reviewers: ["Name", "Google address", "Can sign in"],
  Settings: ["Setting", "Value"],
  Scores: ["Reference", "Reviewer", "Listening", "Making", "Problem", "Motivation", "Note", "First sent", "Last changed", "Changed after opening"],
  Places: ["Reference", "Decision", "Team", "Spoken to", "Team note", "Set aside", "Changed by", "Changed at"],
  Log: ["When", "Who", "What"],
  Blind: ["Code", "Reference"]
};
/* The spreadsheet Claude reads and scores in. Answers go out in the first
   columns; Claude fills the rest of the row in one go. */
var CLAUDE_HEAD = ["Code", "Finding out what someone needs", "Experience", "Something they made, fixed or started", "A persistent problem in Kenya",
  "Why Hackcessible", "Not asked on their form", "Listening", "Making", "Problem", "Motivation", "Reason", "Scored at"];
var CLAUDE_ANSWERS = ["needs", "experience", "built", "problem", "why"];
/* The three questions added on 15 December. Rows stored before the sheet had
   columns for them hold the answers inside "Why Hackcessible", under these labels. */
var EXTRA = { problem: "A persistent problem in Kenya", built: "Something they made, fixed or started", needs: "Finding out what someone needs" };

/** Run once from the editor. Safe to run again: it only adds what is missing. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("REVIEW_SHEET_ID");
  var book = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create("Hackcessible 2027 review scores (private)");
  if (!id) props.setProperty("REVIEW_SHEET_ID", book.getId());
  Object.keys(TABS).forEach(function (name) {
    if (book.getSheetByName(name)) return;
    var tab = book.insertSheet(name);
    tab.getRange(1, 1, tab.getMaxRows(), TABS[name].length).setNumberFormat("@");
    tab.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]).setFontWeight("bold");
    tab.setFrozenRows(1);
  });
  var first = book.getSheetByName("Sheet1");
  if (first) book.deleteSheet(first);
  var settings = readSettings(book);
  var tab = book.getSheetByName("Settings");
  ["google_client_id", "claude_sheet_id", "claude_task_id"].forEach(function (key) { if (!(key in settings)) tab.appendRow([key, ""]); });
  CRITERIA.forEach(function (key) {
    if (!("weight_" + key in settings)) tab.appendRow(["weight_" + key, String(DEFAULT_WEIGHTS[key])]);
  });
  return book.getUrl();
}

function doGet() {
  return answer({ ok: true });
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (!body || typeof body !== "object") return answer({ ok: false, error: "bad_request" });
    return answer(handle(body));
  } catch (err) {
    // Known problems carry a short code. Anything else is reported without detail,
    // so nothing from the sheets can reach a log or a caller.
    return answer({ ok: false, error: (err && err.code) || "script_error" });
  }
}

function answer(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function stop(code) {
  var err = new Error(code);
  err.code = code;
  throw err;
}

function handle(body) {
  var id = PropertiesService.getScriptProperties().getProperty("REVIEW_SHEET_ID");
  if (!id) stop("not_set_up");
  var book = SpreadsheetApp.openById(id);
  claudeRead = null;
  if (body.action === "signin") return signIn(book, body);
  var me = whoIs(book, body.session);
  switch (body.action) {
    case "state": return state(book, me);
    case "links": return links(book, me, body);
    case "score": return locked(function () { return score(book, me, body); });
    case "weights": return locked(function () { return weights(book, me, body); });
    case "place": return locked(function () { return place(book, me, body); });
    case "aside": return locked(function () { return aside(book, me, body); });
    case "signout":
      PropertiesService.getScriptProperties().deleteProperty(sessionKey(body.session));
      return { ok: true };
  }
  return stop("bad_request");
}

function locked(work) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var out = work();
    SpreadsheetApp.flush();
    return out;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- People and sessions ---------- */

/** Gmail ignores dots and anything after a plus, so two spellings can be one account. */
function sameAddress(email) {
  var value = String(email || "").trim().toLowerCase();
  var parts = value.split("@");
  if (parts.length !== 2) return "";
  if (parts[1] === "gmail.com" || parts[1] === "googlemail.com") return parts[0].split("+")[0].replace(/\./g, "") + "@gmail.com";
  return value;
}

function reviewers(book) {
  return rows(book, "Reviewers").map(function (r) {
    return { name: r[0].trim(), key: sameAddress(r[1]), allowed: r[2].trim().toLowerCase() === "yes" };
  }).filter(function (r) { return r.key; });
}

function allowedReviewer(book, key) {
  var found = reviewers(book).filter(function (r) { return r.allowed && r.key === key; })[0];
  return found || null;
}

function sessionKey(token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{43,128}$/.test(token)) stop("signed_out");
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token, Utilities.Charset.UTF_8);
  return "session_" + Utilities.base64EncodeWebSafe(digest);
}

function whoIs(book, token) {
  var props = PropertiesService.getScriptProperties();
  var key = sessionKey(token);
  var saved = props.getProperty(key);
  if (!saved) stop("signed_out");
  var session = JSON.parse(saved);
  if (session.until < Date.now()) {
    props.deleteProperty(key);
    stop("signed_out");
  }
  return allowedReviewer(book, session.who) || stop("not_allowed");
}

/** Google checks the token's signature; this checks who it is for and who it names. */
function signIn(book, body) {
  var clientId = readSettings(book).google_client_id;
  if (!clientId) stop("not_set_up");
  var key = sessionKey(body.session);
  var token = body.id_token;
  if (typeof token !== "string" || token.length > 4096 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) stop("not_allowed");
  // Read the claims first, so junk never costs a call to Google.
  var claims;
  try {
    claims = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(padded(token.split(".")[1]))).getDataAsString());
  } catch (err) { stop("not_allowed"); }
  if (!goodClaims(claims, clientId) || !allowedReviewer(book, sameAddress(claims.email))) stop("not_allowed");
  var reply = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token), { muteHttpExceptions: true });
  if (reply.getResponseCode() !== 200) stop("not_allowed");
  var checked = JSON.parse(reply.getContentText());
  if (!goodClaims(checked, clientId)) stop("not_allowed");
  var me = allowedReviewer(book, sameAddress(checked.email));
  if (!me) stop("not_allowed");

  var props = PropertiesService.getScriptProperties();
  var all = props.getProperties();
  Object.keys(all).forEach(function (name) {
    if (name.indexOf("session_") === 0 && JSON.parse(all[name]).until < Date.now()) props.deleteProperty(name);
  });
  props.setProperty(key, JSON.stringify({ who: me.key, until: Date.now() + SESSION_HOURS * 3600000 }));
  return { ok: true };
}

function padded(text) {
  return text + "===".slice((text.length + 3) % 4);
}

function goodClaims(c, clientId) {
  var now = Date.now() / 1000;
  return Boolean(c) && c.aud === clientId &&
    (c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com") &&
    String(c.email_verified) === "true" && Number(c.exp) > now && Number(c.iat) > now - 600;
}

/* ---------- Reading ---------- */

function rows(book, name) {
  return book.getSheetByName(name).getDataRange().getValues().slice(1).map(function (r) {
    return r.map(function (v) { return v == null ? "" : v instanceof Date ? v.toISOString() : String(v); });
  });
}

function readSettings(book) {
  var out = {};
  rows(book, "Settings").forEach(function (r) { if (r[0]) out[r[0].trim()] = r[1].trim(); });
  return out;
}

function readWeights(book) {
  var settings = readSettings(book), out = {};
  CRITERIA.forEach(function (key) {
    var value = Number(settings["weight_" + key]);
    out[key] = settings["weight_" + key] !== undefined && settings["weight_" + key] !== "" && value >= 0 && value <= 100 ? value : DEFAULT_WEIGHTS[key];
  });
  return out;
}

function readScores(book) {
  return rows(book, "Scores").map(function (r, i) {
    var scores = {};
    CRITERIA.forEach(function (key, n) { scores[key] = /^[1-5]$/.test(r[2 + n]) ? Number(r[2 + n]) : null; });
    return { row: i + 2, ref: r[0], who: r[1], scores: scores, note: r[6].trim(), at: r[7], changed: r[8], late: r[9] === "Yes" };
  }).filter(function (s) { return s.ref && s.who; });
}

function readPlaces(book) {
  var out = {};
  rows(book, "Places").forEach(function (r, i) {
    if (r[0]) out[r[0]] = { row: i + 2, decision: r[1], team: r[2], spoken: r[3] === "Yes", note: r[4].trim(), aside: r[5].trim(), by: r[6] };
  });
  return out;
}

/** Applications, by header name, so a column added at the end of the sheet changes nothing here. */
function readApplications() {
  var tab = SpreadsheetApp.openById(APPLICATIONS_ID).getSheets().filter(function (s) { return s.getSheetId() === APPLICATIONS_TAB_ID; })[0];
  if (!tab) stop("applications_missing");
  var values = tab.getDataRange().getValues();
  var head = values[0].map(function (h) { return String(h).trim(); });
  ["Reference", "Full name", "Email", "Institution", "Course", "Why Hackcessible"].forEach(function (h) {
    if (head.indexOf(h) < 0) stop("applications_changed");
  });
  var seen = {};
  return values.slice(1).map(function (r) {
    var get = function (h) {
      var i = head.indexOf(h), v = i < 0 ? "" : r[i];
      return v == null ? "" : v instanceof Date ? v.toISOString() : String(v).trim();
    };
    var a = {
      ref: get("Reference"), sent: get("Submitted"), name: get("Full name"), email: get("Email"), phone: get("Phone"),
      gender: get("Gender"), university: get("Institution"), course: get("Course"), year: get("Year of study"),
      skills: get("Skills"), links: get("Links").split(/\s+/).filter(function (l) { return /^https?:\/\//i.test(l); }),
      why: get("Why Hackcessible"), experience: get("Experience"), availability: get("Availability").toLowerCase(),
      access: get("Access needs"), heard: get("Heard from"),
      problem: get(EXTRA.problem), built: get(EXTRA.built), needs: get(EXTRA.needs)
    };
    if (!a.problem && !a.built && !a.needs) unfold(a);
    a.older = !a.problem && !a.built && !a.needs;
    return a;
  }).filter(function (a) {
    if (!a.ref || seen[a.ref]) return false;
    return (seen[a.ref] = true);
  });
}

/** Splits the three later answers out of "Why Hackcessible" where an earlier script folded them in. */
function unfold(a) {
  var marks = ["problem", "built", "needs"].map(function (key) {
    return { key: key, label: EXTRA[key] + ":\n", at: a.why.indexOf("\n\n" + EXTRA[key] + ":\n") };
  });
  if (marks.some(function (m) { return m.at < 0; }) || !(marks[0].at < marks[1].at && marks[1].at < marks[2].at)) return;
  var text = a.why;
  marks.forEach(function (m, i) {
    a[m.key] = text.slice(m.at + 2 + m.label.length, i < 2 ? marks[i + 1].at : undefined).trim();
  });
  a.why = text.slice(0, marks[0].at).trim();
}

/* ---------- Hiding who someone is ---------- */

var UNIVERSITIES = [
  "Aga Khan University", "Aga Khan", "Kenyatta University", "University of Nairobi", "Nairobi University", "Mount Kenya University",
  "Jomo Kenyatta University of Agriculture and Technology", "Jomo Kenyatta University", "Technical University of Kenya", "Technical University of Mombasa",
  "Kenya Methodist University", "Kenya Highlands University", "KCA University", "Moi University", "Strathmore University", "Strathmore",
  "Egerton University", "Maseno University", "Daystar University", "Daystar", "United States International University Africa",
  "United States International University", "Catholic University of Eastern Africa", "Masinde Muliro University of Science and Technology",
  "Masinde Muliro University", "Dedan Kimathi University of Technology", "Dedan Kimathi University", "Multimedia University of Kenya",
  "Multimedia University", "Pwani University", "University of Eldoret", "Kisii University", "Machakos University", "Chuka University",
  "University of Embu", "Kabarak University", "Riara University", "Africa Nazarene University"
];
var SHORT_NAMES = ["AKU", "KU", "UoN", "UON", "MKU", "JKUAT", "TUK", "TU-K", "TUM", "KeMU", "KEMU", "USIU", "CUEA", "MMUST", "DeKUT", "DEKUT", "MMU"];

function escaped(text) { return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

/** Takes a person's name, any university, and any link, address or number out of an answer. */
function hidden(text, a) {
  if (!text) return "";
  var out = text
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[link]")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]")
    .replace(/\+?\d[\d ()-]{7,}\d/g, function (m) { return m.replace(/\D/g, "").length >= 9 ? "[number]" : m; });
  var places = UNIVERSITIES.concat(a.university || []).filter(function (n) { return n.length > 3; })
    .sort(function (x, y) { return y.length - x.length; });
  places.forEach(function (n) { out = out.replace(new RegExp("(^|[^\\w])" + escaped(n) + "(?![\\w])", "gi"), "$1[university]"); });
  out = out.replace(new RegExp("(^|[^\\w])(" + SHORT_NAMES.map(escaped).join("|") + ")(?![\\w])", "g"), "$1[university]");
  // Only the capitalised spelling: a name can also be an ordinary word, like joy or grace.
  a.name.split(/[\s.,]+/).filter(function (w) { return w.length > 2; }).forEach(function (w) {
    var forms = [w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(), w.toUpperCase(), w].map(escaped).join("|");
    out = out.replace(new RegExp("(^|[^\\w])(" + forms + ")(?![\\w])", "g"), "$1[name]");
  });
  return out;
}

/** Nobody sees or scores their own form, even if it is brought back. */
function own(a, me) { return sameAddress(a.email) === me.key; }

function reasonAside(a, saved, team) {
  if (saved && saved.aside) return saved.aside === "Brought back" ? "" : saved.aside;
  if (/^TEST ONLY/i.test(a.name) || /\+hk27test/i.test(a.email)) return "Test entry";
  if (team[sameAddress(a.email)]) return "A team member's own form";
  return "";
}

/** One applicant as this reviewer may see them now. The only place that decides what is shown. */
function view(a, me, all) {
  var reviews = all.scores.filter(function (s) { return s.ref === a.ref; });
  var mine = reviews.filter(function (s) { return s.who === me.key; })[0];
  var saved = all.places[a.ref];
  var why = own(a, me) ? "Your own form" : reasonAside(a, saved, all.team);
  var out = {
    ref: a.ref, course: a.course, year: a.year, skills: a.skills, older: a.older, linkCount: a.links.length,
    count: reviews.length, open: !why && reviews.length >= REVIEWERS_NEEDED, aside: why,
    mine: mine ? { scores: mine.scores, note: mine.note, at: mine.at, late: mine.late } : null
  };
  var claude = !why && all.claude[a.ref];
  if (claude) out.claude = { scores: claude.scores, reason: hidden(claude.reason, a) };
  if (why) return { ref: a.ref, aside: why, count: reviews.length, open: false, name: why === "Test entry" ? a.name : "", mine: null };
  var show = out.open ? function (t) { return t; } : function (t) { return hidden(t, a); };
  out.course = show(a.course);
  out.answers = { needs: show(a.needs), experience: show(a.experience), built: show(a.built), problem: show(a.problem), why: show(a.why) };
  if (!out.open) return out;
  out.name = a.name; out.gender = a.gender; out.university = a.university; out.email = a.email; out.phone = a.phone;
  out.links = a.links; out.availability = a.availability; out.access = a.access; out.heard = a.heard;
  out.reviews = reviews.map(function (s) { return { who: all.team[s.who] || "Former reviewer", me: s.who === me.key, scores: s.scores, note: s.note, late: s.late }; });
  out.place = saved ? { decision: saved.decision, team: saved.team, spoken: saved.spoken, note: saved.note } : { decision: "", team: "", spoken: false, note: "" };
  return out;
}

function everything(book) {
  var team = {};
  reviewers(book).forEach(function (r) { team[r.key] = r.name; });
  return { applications: readApplications(), scores: readScores(book), places: readPlaces(book), team: team, claude: readClaude(book) };
}

function state(book, me) {
  var all = everything(book);
  return {
    ok: true, me: { name: me.name }, needed: REVIEWERS_NEEDED, weights: readWeights(book),
    reviewers: reviewers(book).filter(function (r) { return r.allowed; }).map(function (r) { return r.name; }),
    applicants: all.applications.map(function (a) { return view(a, me, all); })
  };
}

function one(all, ref) {
  return all.applications.filter(function (a) { return a.ref === ref; })[0] || stop("not_found");
}

function changed(book, me, refs) {
  var all = everything(book);
  return { ok: true, applicants: refs.map(function (ref) { return view(one(all, ref), me, all); }) };
}

/** The links can show who someone is, so they are a separate request before opening. */
function links(book, me, body) {
  var all = everything(book);
  var a = one(all, body.ref);
  if (view(a, me, all).aside) stop("not_found");
  return { ok: true, ref: a.ref, links: a.links };
}

/* ---------- Claude's blind scores ---------- */

var claudeRead = null;

function claudeTab(book) {
  var id = readSettings(book).claude_sheet_id;
  if (!id) return null;
  var tab = SpreadsheetApp.openById(id).getSheets()[0];
  if (!tab.getLastRow()) return tab;
  var head = tab.getRange(1, 1, 1, CLAUDE_HEAD.length).getValues()[0];
  if (CLAUDE_HEAD.some(function (h, i) { return String(head[i]).trim() !== h; })) stop("claude_sheet_changed");
  return tab;
}

/** One row as Claude left it, or null when it isn't fully and properly scored. */
function claudeScore(r) {
  var scores = {}, given = 0, good = true;
  CRITERIA.forEach(function (key, n) {
    var v = String(r[7 + n]).trim();
    scores[key] = v === "" ? null : Number(v);
    if (v === "") return;
    given++;
    if (!(scores[key] >= 1 && scores[key] <= 5) || scores[key] * 2 % 1) good = false;
  });
  var reason = String(r[11]).trim();
  return good && given && reason && reason.length <= 400 && String(r[12]).trim() ? { scores: scores, reason: reason } : null;
}

/** By applicant. Trouble with this spreadsheet must never close the review page, so it reads as "none yet". */
function readClaude(book) {
  if (claudeRead) return claudeRead;
  claudeRead = {};
  try {
    var tab = claudeTab(book), refs = {};
    if (!tab) return claudeRead;
    rows(book, "Blind").forEach(function (r) { refs[r[0]] = r[1]; });
    tab.getDataRange().getValues().slice(1).forEach(function (r) {
      var found = refs[r[0]] && claudeScore(r);
      if (found) claudeRead[refs[r[0]]] = found;
    });
  } catch (err) { claudeRead = {}; }
  return claudeRead;
}

/** The function the timer runs: put new forms in front of Claude, then ring the bell if there are any. */
function checkForNew() {
  var waiting = sendToClaude();
  return ringClaude(waiting);
}

/**
 * Starts Claude's scheduled task, once for each new form. The call says nothing
 * about anyone. It needs the task's id on the Settings tab and its token in the
 * script property PING_TOKEN, and does nothing until both are there. If Claude
 * doesn't answer it tries again an hour later; the task also runs once a day.
 */
function ringClaude(waiting) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty("PING_TOKEN");
  var task = readSettings(SpreadsheetApp.openById(props.getProperty("REVIEW_SHEET_ID"))).claude_task_id || "";
  if (!token || !/^trig_\w+$/.test(task)) return "off";
  var rung = JSON.parse(props.getProperty("rung") || "{}");
  var fresh = waiting.filter(function (code) { return (rung.codes || []).indexOf(code) < 0; });
  if (!fresh.length) return "nothing new";
  if (rung.wait > Date.now()) return "waiting to try again";
  var good = false;
  try {
    good = UrlFetchApp.fetch("https://api.anthropic.com/v1/claude_code/routines/" + task + "/fire", {
      method: "post", contentType: "application/json", payload: "{}", muteHttpExceptions: true, followRedirects: false,
      headers: { Authorization: "Bearer " + token.trim(), "anthropic-beta": "experimental-cc-routine-2026-04-01", "anthropic-version": "2023-06-01" }
    }).getResponseCode() === 200;
  } catch (err) { good = false; }
  props.setProperty("rung", JSON.stringify(good ? { codes: waiting } : { codes: rung.codes || [], wait: Date.now() + 3600000 }));
  return good ? "rang" : "no answer";
}

/**
 * Puts each new form's hidden answers in front of Claude, and
 * takes them away again once they are scored or the form is set aside.
 * Returns the codes still waiting for a score.
 */
function sendToClaude() {
  return locked(function () {
    var book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("REVIEW_SHEET_ID"));
    var tab = claudeTab(book), codes = {}, at = {}, waiting = [];
    if (!tab) return waiting;
    if (!tab.getLastRow()) put(tab, 1, 1, CLAUDE_HEAD);
    var saved = tab.getDataRange().getValues(), next = saved.length + 1;
    saved.forEach(function (r, i) { if (i) at[r[0]] = i; });
    rows(book, "Blind").forEach(function (r) { codes[r[1]] = r[0]; });
    var team = {}, places = readPlaces(book);
    reviewers(book).forEach(function (r) { team[r.key] = r.name; });
    // Shuffled, so a row's position says nothing about who applied when.
    var list = readApplications().map(function (a) { return { a: a, by: Math.random() }; })
      .sort(function (x, y) { return x.by - y.by; }).map(function (x) { return x.a; });
    list.forEach(function (a) {
      var code = codes[a.ref], away = Boolean(reasonAside(a, places[a.ref], team));
      if (!code) {
        if (away) return;
        do { code = "F" + Math.random().toString(36).slice(2, 8).toUpperCase(); } while (code.length < 7 || at[code]);
        write(book, "Blind", 0, [code, a.ref]);
      }
      var row = at[code] ? saved[at[code]] : null, done = row && claudeScore(row);
      if (!row && away) return;
      // Something was filled in that can't be read as a score: clear it so it is scored again.
      if (row && !done && row.slice(7, 13).join("").trim()) put(tab, at[code] + 1, 8, ["", "", "", "", "", ""]);
      var answers = CLAUDE_ANSWERS.map(function (key) { return done || away ? "" : text(hidden(a[key], a), 6000); });
      var missing = a.older ? "needs, made, problem" : "";
      if (!done && !away) waiting.push(code);
      if (!row) return put(tab, next++, 1, [code].concat(answers, [missing]));
      var same = answers.every(function (v, i) { return String(row[i + 1]).trim() === v.trim(); });
      if (!same) put(tab, at[code] + 1, 2, answers);
    });
    return waiting;
  });
}

/* ---------- Writing (this script's own spreadsheets only) ---------- */

function put(tab, row, col, values) {
  if (row > tab.getMaxRows()) tab.insertRowsAfter(tab.getMaxRows(), 100);
  tab.getRange(row, col, 1, values.length).setNumberFormat("@").setValues([values]);
}

/** Text that starts like a formula gets a space in front, which reading trims again. */
function text(value, max) {
  var out = typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim() : "";
  if (out.length > max) stop("too_long");
  return /^[=+\-@']/.test(out) ? " " + out : out;
}

function write(book, name, row, values) {
  var tab = book.getSheetByName(name);
  put(tab, row || tab.getLastRow() + 1, 1, values);
}

function log(book, me, what) {
  write(book, "Log", 0, [new Date().toISOString(), me.name, what]);
}

function score(book, me, body) {
  var all = everything(book);
  var a = one(all, body.ref);
  var before = view(a, me, all);
  if (before.aside) stop("set_aside");
  var given = CRITERIA.map(function (key) {
    var v = body.scores && body.scores[key];
    if (v === null) return "";
    if (v !== 1 && v !== 2 && v !== 3 && v !== 4 && v !== 5) stop("bad_scores");
    return String(v);
  });
  if (given.join("") === "") stop("bad_scores");
  var mine = all.scores.filter(function (s) { return s.ref === a.ref && s.who === me.key; })[0];
  var now = new Date().toISOString();
  write(book, "Scores", mine ? mine.row : 0, [a.ref, me.key].concat(given, [text(body.note, 1000), mine ? mine.at : now, now,
    before.open || (mine && mine.late) ? "Yes" : ""]));
  log(book, me, (mine ? "Changed scores for " : "Scored ") + a.ref);
  return changed(book, me, [a.ref]);
}

function weights(book, me, body) {
  var next = {}, total = 0;
  CRITERIA.forEach(function (key) {
    var v = body.weights && body.weights[key];
    if (typeof v !== "number" || v % 1 || v < 0 || v > 100) stop("bad_weights");
    next[key] = v;
    total += v;
  });
  if (total !== 100) stop("bad_weights");
  var saved = rows(book, "Settings");
  CRITERIA.forEach(function (key) {
    var at = -1;
    saved.forEach(function (r, i) { if (r[0].trim() === "weight_" + key) at = i; });
    write(book, "Settings", at < 0 ? 0 : at + 2, ["weight_" + key, String(next[key])]);
  });
  log(book, me, "Set weights to " + CRITERIA.map(function (key) { return next[key]; }).join(", "));
  return { ok: true, weights: next };
}

function savePlace(book, me, ref, was, next) {
  var value = {};
  ["decision", "team", "spoken", "note", "aside"].forEach(function (key) { value[key] = key in next ? next[key] : was ? was[key] : ""; });
  write(book, "Places", was ? was.row : 0, [ref, value.decision, value.team, value.spoken ? "Yes" : "", text(value.note || "", 1000), value.aside || "", me.name, new Date().toISOString()]);
}

function place(book, me, body) {
  var changes = body.changes;
  if (!Array.isArray(changes) || !changes.length || changes.length > 60) stop("bad_request");
  var all = everything(book), seen = {};
  // Check every change before writing the first, so a bad one leaves nothing half done.
  var checked = changes.map(function (c) {
    var a = one(all, c && c.ref);
    if (seen[a.ref] || !view(a, me, all).open) stop("not_open");
    seen[a.ref] = true;
    var next = {};
    if ("decision" in c) { if (DECISIONS.indexOf(c.decision) < 0) stop("bad_request"); next.decision = c.decision; if (c.decision !== "place") next.team = ""; }
    if ("team" in c) {
      if (TEAMS.indexOf(c.team) < 0) stop("bad_request");
      var decision = "decision" in next ? next.decision : (all.places[a.ref] || {}).decision;
      if (c.team && decision !== "place") stop("bad_request");
      next.team = c.team;
    }
    if ("spoken" in c) next.spoken = c.spoken === true;
    if ("note" in c) next.note = text(c.note, 1000);
    return { ref: a.ref, next: next };
  });
  checked.forEach(function (c) {
    savePlace(book, me, c.ref, all.places[c.ref], c.next);
    if (!all.places[c.ref]) all.places = readPlaces(book);
  });
  log(book, me, "Changed places for " + checked.map(function (c) { return c.ref; }).join(", "));
  return changed(book, me, checked.map(function (c) { return c.ref; }));
}

/** Sets an entry aside (a test, a duplicate, someone who withdrew) or brings it back. */
function aside(book, me, body) {
  var all = everything(book);
  var a = one(all, body.ref);
  if (own(a, me)) stop("set_aside");
  var reason = body.back === true ? "Brought back" : text(body.reason, 200);
  if (!reason) stop("bad_request");
  savePlace(book, me, a.ref, all.places[a.ref], { aside: reason, decision: "", team: "" });
  log(book, me, (body.back === true ? "Brought back " : "Set aside ") + a.ref);
  return changed(book, me, [a.ref]);
}
