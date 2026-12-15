/**
 * Hackcessible Cohort 2027 applications — Google Apps Script backend.
 *
 * Lives inside the "Hackcessible Cohort 2027 applications" Google Sheet
 * (Extensions > Apps Script). The website's /api/apply function POSTs each
 * application here with a shared secret. This script:
 *   1. appends a row to the "Applications" tab,
 *   2. makes a one-page PDF profile in the "Applicant profiles (PDF)" folder,
 *   3. links the PDF from the row, and
 *   4. optionally emails a notification.
 *
 * Setup is in google-apps-script/README.md.
 */

var SPREADSHEET_ID = "1ZAs-JuXSj5gKiVRadXxX3ZYuiueOg7bwg2ZzX4jLVvU";
var APPLICATIONS_TAB_ID = 1021745746;
var PDF_FOLDER_ID = "15kKnTTzH0-oE5BgqVjZsYdVVxjGwUvNR"; // Hackcessible > Cohort 2027 applications > Applicant profiles (PDF)
var STATUSES = ["New", "Shortlisted", "Interview", "Offered", "Accepted", "Declined", "Withdrawn"];
var HEADERS = ["Submitted", "Reference", "Status", "Reviewer notes", "Profile PDF", "Full name", "Email", "Phone", "Gender",
  "Institution", "Course", "Year of study", "Skills", "Links", "Why Hackcessible", "Experience", "Availability",
  "Access needs", "Heard from", "Consent at"];
// Added for the "How you think" step. They sit after "Consent at" (columns U to W)
// so the original 20 columns and every existing row stay where they are.
var EXTRA_HEADERS = ["A persistent problem in Kenya", "Something they made, fixed or started", "Finding out what someone needs"];
var EXTRA_FIELDS = ["persistent_problem", "something_built", "user_needs"];

/** Writes the extra headers into empty cells. Returns false if those cells hold anything else. */
function extraColumnsReady(sh) {
  var range = sh.getRange(1, HEADERS.length + 1, 1, EXTRA_HEADERS.length);
  var current = range.getValues()[0].map(function (v) { return String(v == null ? "" : v); });
  if (JSON.stringify(current) !== JSON.stringify(EXTRA_HEADERS)) {
    if (current.join("") !== "") return false;
    range.setValues([EXTRA_HEADERS]).setFontWeight("bold").setBackground("#10131a").setFontColor("#ffffff");
  }
  // A filter that stops at column T would sort applicants without their answers in U to W.
  try { widenFilter(sh); } catch (err) { console.error("Could not widen the filter: " + err); }
  return true;
}

/** Makes the header filter cover A to W, keeping any column criteria already set. */
function widenFilter(sh) {
  var width = HEADERS.length + EXTRA_HEADERS.length;
  var filter = sh.getFilter();
  if (!filter) { sh.getRange(1, 1, sh.getMaxRows(), width).createFilter(); return; }
  var range = filter.getRange();
  if (range.getColumn() === 1 && range.getNumColumns() >= width) return;
  var criteria = [];
  for (var c = range.getColumn(); c < range.getColumn() + range.getNumColumns(); c++) {
    var current = filter.getColumnFilterCriteria(c);
    if (current) criteria.push([c, current.copy().build()]);
  }
  filter.remove();
  var created = sh.getRange(1, 1, sh.getMaxRows(), width).createFilter();
  criteria.forEach(function (pair) { created.setColumnFilterCriteria(pair[0], pair[1]); });
}

function hasNewAnswers(a) {
  return EXTRA_FIELDS.every(function (k) { return typeof a[k] === "string"; }) && typeof a.why === "string";
}

function applicationTab() {
  var spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
  var tab = spreadsheet.getSheets().find(function (sheet) { return sheet.getSheetId() === APPLICATIONS_TAB_ID; });
  if (!tab) throw new Error("The configured applications tab is missing.");
  return tab;
}

/** Run once from the editor as the account deploying the web app. */
function setup() {
  var sh = applicationTab();
  var header = sh.getRange(1, 1, 1, HEADERS.length);
  if (JSON.stringify(header.getValues()[0]) !== JSON.stringify(HEADERS)) {
    throw new Error("The applications tab headers do not match. No cells were changed.");
  }
  header.setFontWeight("bold").setBackground("#10131a").setFontColor("#ffffff");
  sh.setFrozenRows(1);
  sh.setFrozenColumns(2);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build();
  sh.getRange(2, 3, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  [150, 110, 120, 240, 120, 180, 220, 140, 110, 180, 180, 120, 220, 260, 420, 320, 110, 260, 160, 150]
    .forEach(function (w, i) { sh.setColumnWidth(i + 1, w); });
  sh.getRange("O:P").setWrap(true);
  if (extraColumnsReady(sh)) {
    [360, 360, 360].forEach(function (w, i) { sh.setColumnWidth(HEADERS.length + i + 1, w); });
    sh.getRange(1, HEADERS.length + 1, sh.getMaxRows(), EXTRA_HEADERS.length).setWrap(true);
  }
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), HEADERS.length).createFilter();
  var colours = { New: "#eaefff", Shortlisted: "#fff4c2", Interview: "#ffe2c7", Offered: "#d9f2df", Accepted: "#b9e5c4", Declined: "#f6d4d0", Withdrawn: "#e6e6e6" };
  var statusCol = sh.getRange(2, 3, sh.getMaxRows() - 1, 1);
  sh.setConditionalFormatRules(Object.keys(colours).map(function (s) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s).setBackground(colours[s]).setRanges([statusCol]).build();
  }));
  if (!PropertiesService.getScriptProperties().getProperty("SHARED_SECRET")) {
    PropertiesService.getScriptProperties().setProperty("SHARED_SECRET", Utilities.getUuid() + Utilities.getUuid().slice(0, 8));
  }
}

function doPost(e) {
  var out = function (o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); };
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: "bad json" }); }
  var secret = PropertiesService.getScriptProperties().getProperty("SHARED_SECRET");
  if (!secret || !body || body.secret !== secret) return out({ ok: false, error: "unauthorised" });
  if (body.probe === true) {
    var headers = applicationTab().getRange(1, 1, 1, HEADERS.length).getValues()[0];
    return out({ ok: JSON.stringify(headers) === JSON.stringify(HEADERS) });
  }
  var a = body.application;
  if (!a || !a.email || !a.reference) return out({ ok: false, error: "missing application" });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = applicationTab();
    var last = sh.getLastRow();
    if (last > 1) {
      var emails = sh.getRange(2, 7, last - 1, 1).getValues().map(function (r) { return String(r[0]).toLowerCase(); });
      if (emails.indexOf(String(a.email).toLowerCase()) > -1) return out({ ok: true, duplicate: true });
    }
    var links = (a.links || []).filter(function (l) { return /^https?:\/\//i.test(l); });
    // With the extra columns, "Why Hackcessible" holds only the motivation and the three
    // answers get their own columns. Otherwise all four stay together in "Why Hackcessible".
    var split = hasNewAnswers(a) && extraColumnsReady(sh);
    var row = [new Date(), a.reference, "New", "", "", a.full_name, a.email, a.phone, a.gender || "", a.institution, a.programme,
      a.year_of_study, (a.skills || []).join(", "), links.join("\n"), split ? a.why : a.motivation, a.experience || "", a.availability,
      a.access_needs || "", a.heard_from || "", a.consent_at];
    if (split) row = row.concat(EXTRA_FIELDS.map(function (k) { return a[k]; }));
    // Neutralise spreadsheet formulas typed into answers.
    row = row.map(function (v) { return typeof v === "string" && /^[=+\-@]/.test(v) ? "'" + v : v; });
    sh.appendRow(row);
    var r = sh.getLastRow();
    try {
      if (links.length) sh.getRange(r, 14).setRichTextValue(richLinks(links));
      var pdf = makePdf(a, links);
      sh.getRange(r, 5).setRichTextValue(SpreadsheetApp.newRichTextValue().setText("Open PDF").setLinkUrl(pdf.getUrl()).build());
      notify(a, pdf, sh.getParent().getUrl());
    } catch (err) {
      console.error("Application saved, follow-up failed: " + a.reference);
    }
    return out({ ok: true, reference: a.reference });
  } catch (err) {
    console.error(err);
    return out({ ok: false, error: "script error" });
  } finally {
    lock.releaseLock();
  }
}

function richLinks(links) {
  var text = links.join("\n"), b = SpreadsheetApp.newRichTextValue().setText(text), at = 0;
  links.forEach(function (l) { b.setLinkUrl(at, at + l.length, l); at += l.length + 1; });
  return b.build();
}

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

function makePdf(a, links) {
  var rows = [["Email", a.email], ["Phone", a.phone], ["Gender", a.gender || "Not given"], ["Institution", a.institution],
    ["Course", a.programme], ["Year of study", a.year_of_study], ["Skills", (a.skills || []).join(", ") || "None selected"],
    ["Availability", { yes: "Yes", partly: "Partly, wants to discuss", no: "Not this time" }[a.availability] || a.availability],
    ["Heard from", a.heard_from || "—"]];
  var html = '<html><head><meta charset="utf-8"><style>' +
    'body{font-family:Arial,sans-serif;color:#10131a;font-size:11pt;line-height:1.45;margin:28px}' +
    'h1{font-size:24pt;margin:0 0 2px}.ref{color:#5f6673;margin:0 0 18px}' +
    'table{border-collapse:collapse;width:100%;margin-bottom:16px}td{border-bottom:1px solid #d6dae2;padding:6px 8px;vertical-align:top}' +
    'td:first-child{width:28%;font-weight:bold;color:#3155e7}h2{font-size:13pt;margin:18px 0 6px;color:#3155e7}' +
    '.box{background:#f2f3f7;padding:10px 12px;border-radius:6px;white-space:pre-wrap}a{color:#3155e7}' +
    '</style></head><body>' +
    '<p class="ref">HACKCESSIBLE · COHORT 2027 APPLICATION · ' + esc(a.reference) + '</p>' +
    '<h1>' + esc(a.full_name) + '</h1><p class="ref">Submitted ' + esc(Utilities.formatDate(new Date(), "Africa/Nairobi", "d MMM yyyy, HH:mm")) + ' (Nairobi)</p>' +
    '<table>' + rows.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</table>" +
    (hasNewAnswers(a)
      ? "<h2>Why Hackcessible</h2><div class=box>" + esc(a.why) + "</div>" +
        EXTRA_FIELDS.map(function (k, i) { return "<h2>" + esc(EXTRA_HEADERS[i]) + "</h2><div class=box>" + esc(a[k]) + "</div>"; }).join("")
      : "<h2>Why Hackcessible</h2><div class=box>" + esc(a.motivation) + "</div>") +
    (a.experience ? "<h2>Experience with disability, accessibility or co-design</h2><div class=box>" + esc(a.experience) + "</div>" : "") +
    (links.length ? "<h2>Links</h2><ul>" + links.map(function (l) { return '<li><a href="' + esc(l) + '">' + esc(l) + "</a></li>"; }).join("") + "</ul>" : "") +
    (a.access_needs ? "<h2>Adjustments requested</h2><div class=box>" + esc(a.access_needs) + "</div>" : "") +
    "</body></html>";
  var blob = Utilities.newBlob(html, "text/html", "profile.html").getAs("application/pdf")
    .setName(a.reference + " — " + a.full_name + ".pdf");
  return DriveApp.getFolderById(PDF_FOLDER_ID).createFile(blob);
}

/** Optional: set Script Property NOTIFY_EMAIL to get an email for each application. */
function notify(a, pdf, sheetUrl) {
  var to = PropertiesService.getScriptProperties().getProperty("NOTIFY_EMAIL");
  if (!to) return;
  MailApp.sendEmail({
    to: to,
    subject: "New Hackcessible 2027 application: " + a.full_name + " (" + a.reference + ")",
    htmlBody: "<p><b>" + esc(a.full_name) + "</b>, " + esc(a.programme) + " at " + esc(a.institution) + ".</p>" +
      '<p><a href="' + pdf.getUrl() + '">Open the PDF profile</a> · <a href="' + sheetUrl + '">Open the sheet</a></p>'
  });
}
