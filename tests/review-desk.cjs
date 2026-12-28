/* Runs google-apps-script/review/Code.gs against in-memory stand-ins for Google's
   services, with made-up applicants. Used by the tests and by the practice copy. */
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const HEAD = ["Submitted", "Reference", "Status", "Reviewer notes", "Profile PDF", "Full name", "Email", "Phone", "Gender",
  "Institution", "Course", "Year of study", "Skills", "Links", "Why Hackcessible", "Experience", "Availability",
  "Access needs", "Heard from", "Consent at", "A persistent problem in Kenya", "Something they made, fixed or started", "Finding out what someone needs"];

function fakeTab(name, readOnly) {
  const tab = {
    name, cells: [], max: 1000,
    getSheetId: () => 1021745746,
    getMaxRows: () => tab.max,
    insertRowsAfter: (_, n) => { tab.max += n; },
    getLastRow: () => tab.cells.length,
    setFrozenRows() {},
    appendRow(row) { if (readOnly) throw new Error("read only"); tab.cells.push([...row]); },
    getDataRange: () => ({ getValues: () => {
      const width = Math.max(1, ...tab.cells.map((r) => r.length));
      return tab.cells.length ? tab.cells.map((r) => Array.from({ length: width }, (_, i) => r[i] ?? "")) : [[""]];
    } }),
    getRange(row, col, count, width) {
      if (readOnly) throw new Error("read only");
      if (row + count - 1 > tab.max) throw new Error("outside the grid");
      const range = {
        getValues: () => Array.from({ length: count }, (_, i) => Array.from({ length: width }, (_, j) => tab.cells[row + i - 1]?.[col + j - 1] ?? "")),
        setNumberFormat: () => range, setFontWeight: () => range,
        setValues(values) {
          values.forEach((v, i) => {
            if (v.length !== width) throw new Error("wrong width");
            while (tab.cells.length < row + i) tab.cells.push([]);
            v.forEach((cell, j) => { tab.cells[row + i - 1][col + j - 1] = cell; });
          });
          return range;
        }
      };
      return range;
    }
  };
  return tab;
}

function fakeBook(names, readOnly) {
  const tabs = names.map((n) => fakeTab(n, readOnly));
  return {
    tabs, getId: () => "review-book", getUrl: () => "https://example.org/review-book",
    getSheets: () => tabs,
    getSheetByName: (n) => tabs.find((t) => t.name === n) || null,
    insertSheet(n) { const t = fakeTab(n); tabs.push(t); return t; },
    deleteSheet(t) { tabs.splice(tabs.indexOf(t), 1); }
  };
}

function createDesk({ applications, team, tokens = () => null, now = () => Date.now(), clientId = "client.example", ping = () => 200 }) {
  const source = ["Code.gs", "Claude.gs"].map((f) => fs.readFileSync(path.join(__dirname, "../google-apps-script/review", f), "utf8")).join("\n");
  const inbox = fakeBook(["Untitled"], true);
  inbox.tabs[0].cells = [HEAD, ...applications];
  const review = fakeBook(["Sheet1"]);
  const claude = fakeBook(["Sheet1"]);
  const props = new Map();
  let checks = 0;
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [now()])); } static now() { return now(); } }
  const context = {
    Date: Clock,
    SpreadsheetApp: { create: () => review, flush() {}, openById: (id) => (id === "review-book" ? review : id === "claude-book" ? claude : inbox) },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v),
      deleteProperty: (k) => props.delete(k), getProperties: () => Object.fromEntries(props)
    }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ setMimeType: () => t }) },
    Session: { getEffectiveUser: () => ({ getEmail: () => team[0][1] }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
      computeDigest: (_, t) => crypto.createHash("sha256").update(t).digest(),
      base64EncodeWebSafe: (b) => Buffer.from(b).toString("base64url"),
      base64DecodeWebSafe: (t) => Buffer.from(t, "base64url"),
      newBlob: (b) => ({ getDataAsString: () => Buffer.from(b).toString("utf8") })
    },
    UrlFetchApp: { fetch(url, options) {
      if (url.includes("anthropic")) return { getResponseCode: () => ping(url, options) };
      checks++;
      const claims = tokens(new URL(url).searchParams.get("id_token"));
      return { getResponseCode: () => (claims ? 200 : 400), getContentText: () => JSON.stringify(claims) };
    } }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  context.setup();
  context.setupClaude();
  const settings = review.getSheetByName("Settings");
  settings.cells.find((r) => r[0] === "google_client_id")[1] = clientId;
  settings.cells.find((r) => r[0] === "claude_sheet_id")[1] = "claude-book";
  review.getSheetByName("Reviewers").cells.splice(1, 1, ...team);
  return {
    inbox, review, claude: claude.tabs[0], props, context, checks: () => checks,
    post: (body) => (context.claudeRead = null, JSON.parse(context.doPost({ postData: { contents: JSON.stringify(body) } }))),
    /* Practice copy and tests only: a session without Google. */
    enter(email) {
      const session = crypto.randomBytes(32).toString("base64url");
      props.set(context.sessionKey(session), JSON.stringify({ who: context.sameAddress(email), until: now() + 12 * 3600000 }));
      return session;
    }
  };
}

module.exports = { createDesk, HEAD };
