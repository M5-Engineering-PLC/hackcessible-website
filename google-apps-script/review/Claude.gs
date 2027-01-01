/**
 * Claude's blind scores, a second opinion beside the team's, and the one
 * sentence on the front of each applicant's card.
 *
 * checkForNew(), on a timer, copies the hidden version of each new form's
 * answers to a second private spreadsheet under a random code, and lets Claude
 * know. Which code belongs to whom stays on the Blind tab of the review
 * spreadsheet. Claude's score never counts as a review and never opens a form.
 */

/* The spreadsheet Claude reads and scores in. Answers go out in the first
   columns; Claude fills the rest of the row in one go. */
var CLAUDE_HEAD = ["Code", "Finding out what someone needs", "Experience", "Something they made, fixed or started", "A persistent problem in Kenya",
  "Why Hackcessible", "Not asked on their form", "Listening", "Making", "Problem", "Motivation", "Reason", "Scored at"];
/* The sentence has its own column after those. It says what someone did and never how good it is. */
var CLAUDE_SUMMARY = "Summary";
var CLAUDE_ANSWERS = ["needs", "experience", "built", "problem", "why"];

/** Run once, after setup(). Safe to run again: it only adds what is missing. */
function setupClaude() {
  var book = reviewBook();
  if (!book.getSheetByName("Blind")) {
    book.insertSheet("Blind").setFrozenRows(1);
    put(book.getSheetByName("Blind"), 1, 1, ["Code", "Reference"]);
  }
  var settings = readSettings(book);
  ["claude_sheet_id", "claude_task_id"].forEach(function (key) {
    if (!(key in settings)) book.getSheetByName("Settings").appendRow([key, ""]);
  });
}

function reviewBook() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("REVIEW_SHEET_ID"));
}

function put(tab, row, col, values) {
  if (row > tab.getMaxRows()) tab.insertRowsAfter(tab.getMaxRows(), 100);
  tab.getRange(row, col, 1, values.length).setNumberFormat("@").setValues([values]);
}

var claudeRead = null;

function claudeTab(book) {
  var id = readSettings(book).claude_sheet_id;
  if (!id) return null;
  var tab = SpreadsheetApp.openById(id).getSheets()[0];
  if (!tab.getLastRow()) return tab;
  var head = tab.getRange(1, 1, 1, CLAUDE_HEAD.length + 1).getValues()[0].map(function (h) { return String(h).trim(); });
  // A sheet from before the summaries has nothing above that column yet.
  if (CLAUDE_HEAD.some(function (h, i) { return head[i] !== h; }) || ["", CLAUDE_SUMMARY].indexOf(head[CLAUDE_HEAD.length]) < 0) stop("claude_sheet_changed");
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

/** The sentence as Claude left it, or nothing when there is none that fits on a card. */
function claudeSummary(r) {
  var words = String(r[13] == null ? "" : r[13]).trim();
  return words.length <= 220 ? words : "";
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
      if (refs[r[0]]) claudeRead[refs[r[0]]] = { score: claudeScore(r), summary: claudeSummary(r) };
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
  var task = readSettings(reviewBook()).claude_task_id || "";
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
 * takes them away again once they are scored and summed up, or the form is set aside.
 * Returns the codes still waiting for a score or a sentence.
 */
function sendToClaude() {
  return locked(function () {
    var book = reviewBook(), tab = claudeTab(book), codes = {}, at = {}, waiting = [];
    if (!tab) return waiting;
    if (!tab.getLastRow()) put(tab, 1, 1, CLAUDE_HEAD);
    var saved = tab.getDataRange().getValues(), next = saved.length + 1;
    if (!saved[0][13]) put(tab, 1, 14, [CLAUDE_SUMMARY]);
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
      var row = at[code] ? saved[at[code]] : null, scored = row && claudeScore(row), summed = row && claudeSummary(row), done = scored && summed;
      if (!row && away) return;
      // Something was filled in that can't be used: clear it so it is done again.
      if (row && !scored && row.slice(7, 13).join("").trim()) put(tab, at[code] + 1, 8, ["", "", "", "", "", ""]);
      if (row && !summed && String(row[13]).trim()) put(tab, at[code] + 1, 14, [""]);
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
