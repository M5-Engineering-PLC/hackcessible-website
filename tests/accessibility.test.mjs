import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const theme = readFileSync(new URL("../theme.js", import.meta.url), "utf8");

const origin = "https://www.hackcessible.co.ke";
const previousPage = origin + "/";
const veilKey = "hk-veil-v2";
const handoff = { from: previousPage, to: "/apply", title: "Cohort 2027", until: Date.now() + 10000 };

function openPage(saved, reduced = false, {
  pathname = "/", navigationType, pending, referrer = previousPage, prerendering = false, blocked = false
} = {}) {
  const attributes = new Set();
  const classes = new Set();
  const root = {
    style: {}, dataset: {}, toggleAttribute(name, on) { if (on) attributes.add(name); else attributes.delete(name); },
    hasAttribute: name => attributes.has(name),
    classList: { add: name => classes.add(name), remove: name => classes.delete(name) }
  };
  const storage = new Map([["hk-accessibility", saved]]);
  const fonts = [];
  const noop = () => {};
  const window = {};
  const session = new Map(pending ? [[veilKey, JSON.stringify(pending)]] : []);
  const docEvents = new Map();
  const pageEvents = new Map();
  const timers = new Map();
  const frames = [];
  const visited = [];
  let timerId = 0;
  const location = new URL(pathname, origin);
  location.assign = href => visited.push(href);
  const document = {
    prerendering, readyState: "complete", referrer, documentElement: root,
    head: { append: hint => fonts.push(hint.href) }, createElement: () => ({}), querySelector: noop,
    addEventListener: (type, fn) => docEvents.set(type, fn)
  };

  runInNewContext(theme, {
    window, location, document,
    sessionStorage: {
      getItem: key => session.get(key) ?? null, removeItem: key => session.delete(key),
      setItem(key, value) {
        if (blocked) throw new Error("Storage unavailable");
        session.set(key, value);
      }
    },
    setTimeout(fn, delay) { timers.set(++timerId, { fn, delay }); return timerId; },
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: fn => frames.push(fn),
    getComputedStyle: () => ({ transform: 'matrix(1, 0, 0, 1, 0, 0)' }),
    performance: { getEntriesByType: () => [{ type: navigationType }] },
    addEventListener: (event, fn) => pageEvents.set(event, [...(pageEvents.get(event) || []), fn]),
    matchMedia: query => ({ matches: reduced && query.includes("reduced-motion"), addEventListener: noop }),
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }
  });

  function runTimer(delay) {
    const [id, { fn }] = [...timers].find(([, timer]) => timer.delay === delay);
    timers.delete(id);
    fn();
  }
  return {
    root, storage, session, fonts, classes, frames, timers, visited, runTimer,
    controller: window.hkRouteVeil,
    fire: (type, event) => (pageEvents.get(type) || []).forEach(fn => fn(event)),
    send: (type, event) => docEvents.get(type)(event),
    activate() { document.prerendering = false; this.send("prerenderingchange"); },
    ...window.hkAccessibility
  };
}

test("reading preferences apply on startup, persist across pages and reset", () => {
  const page = openPage("broken");
  assert.deepEqual(page.fonts, []);
  assert.ok(page.classes.has("entering"));
  const options = { size: 130, contrast: true, motion: true, underline: true, spacing: true, font: true };
  assert.equal(page.save(options), true);
  const next = openPage(page.storage.get("hk-accessibility"));
  assert.equal(next.root.style.fontSize, "130%");
  for (const key of ["contrast", "motion", "underline", "spacing", "font"]) assert.ok(next.root.hasAttribute("data-" + key));
  assert.equal(next.fonts.length, 2);
  assert.equal(next.reduceMotion(), true);
  assert.ok(!next.classes.has("entering"));
  next.save(null);
  assert.equal(next.storage.has("hk-accessibility"), false);
  assert.equal(next.root.style.fontSize, "");
  assert.equal(next.reduceMotion(), false);
  assert.equal(next.root.hasAttribute("data-font"), false);
});

test("bad settings cannot override the system motion preference", () => {
  const page = openPage('{"size":500,"font":"false"}', true);
  assert.deepEqual(page.fonts, []);
  assert.equal(page.root.style.fontSize, "");
  page.save({ size: 115, motion: false });
  assert.equal(page.root.style.fontSize, "115%");
  assert.equal(page.reduceMotion(), true);
});


test("arrival starts covered, reveals once, then clears both veil and heading state", () => {
  const page = openPage(null, false, { pathname: "/apply.html", navigationType: "navigate", pending: handoff });
  assert.equal(page.root.dataset.veil, "held");
  assert.equal(page.root.dataset.veilTitle, "Cohort 2027");
  assert.equal(page.root.dataset.veilWords, "");
  assert.equal(page.session.has(veilKey), false);
  page.frames.shift()();
  assert.equal(page.root.dataset.veil, "held");
  page.frames.shift()();
  assert.equal(page.root.dataset.veil, "reveal");
  page.runTimer(175);
  assert.equal(page.root.dataset.veilWords, undefined);
  page.runTimer(420);
  assert.equal(page.root.dataset.veil, undefined);
});

test("a stale, mismatched, history or reduced-motion visit never draws the veil", () => {
  for (const options of [
    { pathname: "/people" }, { pathname: "/apply?different=1" }, { referrer: origin + "/cohorts" },
    { navigationType: "reload" }, { navigationType: "back_forward" }, { navigationType: "traverse" },
    { pending: { ...handoff, until: Date.now() - 1 } }
  ]) {
    const page = openPage(null, false, { pathname: "/apply", pending: handoff, ...options });
    assert.equal(page.root.dataset.veil, undefined);
    assert.equal(page.session.has(veilKey), false);
  }
  assert.equal(openPage(null, true, { pathname: "/apply", pending: handoff }).root.dataset.veil, undefined);
  const prerender = openPage(null, false, { pathname: "/apply", pending: handoff, prerendering: true });
  assert.equal(prerender.root.dataset.veil, undefined);
  assert.equal(prerender.session.has(veilKey), true);
  prerender.activate();
  assert.equal(prerender.root.dataset.veil, "held");
  prerender.fire("pageshow", { persisted: true });
  assert.equal(prerender.root.dataset.veil, undefined);
});

test("cover retargets within one animation, holds for the request and releases on timeout", () => {
  const page = openPage(null);
  assert.equal(page.controller.cover(new URL("/cohorts", origin), "Cohort 2026"), true);
  const coverTimer = [...page.timers.keys()][0];
  assert.equal(page.root.dataset.veil, "cover");
  assert.deepEqual(page.visited, []);
  page.controller.cover(new URL("/apply?source=home", origin), "Cohort 2027");
  assert.deepEqual([...page.timers.keys()], [coverTimer]);

  page.send("transitionend", { target: page.root, pseudoElement: "::before", propertyName: "transform" });
  assert.equal(page.root.dataset.veil, "held");
  assert.deepEqual(page.visited, [origin + "/apply?source=home"]);
  assert.equal(JSON.parse(page.session.get(veilKey)).to, "/apply?source=home");
  page.runTimer(1400);
  assert.equal(page.root.dataset.veil, "reveal");
  assert.equal(page.session.has(veilKey), false);
  page.runTimer(420);
  assert.equal(page.root.dataset.veil, undefined);
});

test("Escape interrupts an uncommitted cover and blocked storage leaves the link native", () => {
  const destination = new URL("/apply", origin);
  const page = openPage(null);
  page.controller.cover(destination, "Cohort 2027");
  page.send("keydown", { key: "Escape" });
  assert.equal(page.root.dataset.veil, "retreat");
  assert.equal(page.session.has(veilKey), false);
  page.runTimer(280);
  assert.deepEqual(page.visited, []);
  assert.equal(page.root.dataset.veil, undefined);
  const blocked = openPage(null, false, { blocked: true });
  assert.equal(blocked.controller.cover(destination, "Cohort 2027"), false);
  assert.equal(blocked.root.dataset.veil, undefined);
});
