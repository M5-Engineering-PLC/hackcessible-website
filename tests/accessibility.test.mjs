import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const theme = readFileSync(new URL("../theme.js", import.meta.url), "utf8");

const origin = "https://www.hackcessible.co.ke";

function openPage(saved, reduced = false, {
  pathname = "/", navigationType = "navigate", session = new Map(), referrer = "",
  prerendering = false, blocked = false, desktop = true, touch = false, activation, clock = { setTimeout, clearTimeout }
} = {}) {
  const attributes = new Set();
  const root = {
    style: {}, dataset: {}, toggleAttribute(name, on) { if (on) attributes.add(name); else attributes.delete(name); },
    hasAttribute: name => attributes.has(name),
  };
  const storage = new Map([["hk-accessibility", saved]]);
  const fonts = [];
  const noop = () => {};
  const window = { navigation: { activation: { navigationType: activation } } };
  const docEvents = new Map();
  const pageEvents = new Map();
  const location = new URL(pathname, origin);
  const document = {
    prerendering, readyState: "complete", referrer, documentElement: root,
    head: { append: hint => fonts.push(hint.href) }, createElement: () => ({}), querySelector: noop,
    addEventListener: (type, fn) => docEvents.set(type, fn)
  };

  runInNewContext(theme, {
    window, location, document, ...clock,
    sessionStorage: {
      getItem: key => session.get(key) ?? null, removeItem: key => session.delete(key),
      setItem(key, value) {
        if (blocked) throw new Error("Storage unavailable");
        session.set(key, value);
      }
    },
    navigator: { maxTouchPoints: touch ? 1 : 0 }, URL,
    performance: { getEntriesByType: () => [{ type: navigationType }] },
    addEventListener: (event, fn) => pageEvents.set(event, [...(pageEvents.get(event) || []), fn]),
    matchMedia: query => ({ matches: query.includes("pointer: fine") ? desktop : reduced && query.includes("reduced-motion"), addEventListener: noop }),
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }
  });

  return {
    root, storage, session, fonts, location,
    fire: (type, event) => (pageEvents.get(type) || []).forEach(fn => fn(event)),
    send: (type, event) => docEvents.get(type)(event),
    activate() { document.prerendering = false; this.send("prerenderingchange"); },
    ...window.hkAccessibility
  };
}

test("reading preferences apply on startup, persist across pages and reset", () => {
  const page = openPage("broken");
  assert.deepEqual(page.fonts, []);
  assert.equal(page.root.dataset.entrance, "home");
  const options = { size: 130, contrast: true, motion: true, underline: true, spacing: true, font: true };
  assert.equal(page.save(options), true);
  const next = openPage(page.storage.get("hk-accessibility"));
  assert.equal(next.root.style.fontSize, "130%");
  for (const key of ["contrast", "motion", "underline", "spacing", "font"]) assert.ok(next.root.hasAttribute("data-" + key));
  assert.equal(next.fonts.length, 2);
  assert.equal(next.reduceMotion(), true);
  assert.equal(next.root.dataset.entrance, undefined);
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



test("destination pages never start the Home hero drop", () => {
  for (const pathname of ["/people", "/contact", "/apply", "/cohorts"]) {
    const page = openPage(null, false, { pathname, referrer: origin });
    assert.equal(page.root.dataset.entrance, undefined);
    page.fire("pagehide", { persisted: true });
    page.fire("pageshow", { persisted: true });
    assert.equal(page.root.dataset.entrance, undefined);
  }
  assert.equal(openPage(null, false, { pathname: "/accessibility" }).root.dataset.entrance, undefined);
});

test("home plays the hero drop on every desktop load, reloads included", () => {
  const page = openPage(null, false, { referrer: "https://example.org/" });
  assert.equal(page.root.dataset.entrance, "home");
  page.send("animationend", { animationName: "hero-drop" });
  assert.equal(page.root.dataset.entrance, undefined);
  page.fire("pagehide", { persisted: true });
  page.fire("pageshow", { persisted: true });
  assert.equal(page.root.dataset.entrance, "home");
  for (const options of [{ session: page.session }, { referrer: origin + "/apply" }, { navigationType: "reload" }, { activation: "traverse" }]) {
    assert.equal(openPage(null, false, options).root.dataset.entrance, "home");
  }
});

test("the hero drop respects device and motion preferences", () => {
  for (const pathname of ["/", "/apply"]) {
    const history = pathname === "/" ? [] : [{ navigationType: "back_forward" }, { activation: "traverse" }, { navigationType: "reload" }, { pathname: pathname + "#main" }];
    for (const options of [{ desktop: false }, { desktop: false, touch: true }, ...history]) {
      assert.equal(openPage(null, false, { pathname, ...options }).root.dataset.entrance, undefined);
    }
    assert.equal(openPage(null, false, { pathname, touch: true }).root.dataset.entrance, pathname === "/" ? "home" : undefined);
    assert.equal(openPage(null, true, { pathname }).root.dataset.entrance, undefined);
    assert.equal(openPage('{"motion":true}', false, { pathname }).root.dataset.entrance, undefined);
    const page = openPage(null, false, { pathname, prerendering: true });
    assert.equal(page.root.dataset.entrance, undefined);
    assert.equal(page.session.size, 0);
    page.activate();
    assert.equal(page.root.dataset.entrance, pathname === "/" ? "home" : undefined);
    page.save({ motion: true });
    assert.equal(page.root.dataset.entrance, undefined);
  }
});

test("one tap on the logo goes home, three quick taps open the team page, and the keyboard is untouched", () => {
  const visit = () => {
    let due = null;
    const page = openPage(null, false, { pathname: "/people", clock: { setTimeout: (fn, ms) => { due = { fn, ms }; return 1; }, clearTimeout: () => { due = null; } } });
    const tap = (over = {}) => {
      let stopped = false;
      const brand = { href: origin + "/" };
      page.send("click", { detail: 1, button: 0, target: { closest: (q) => (q === ".nav .brand" ? brand : null) }, preventDefault() { stopped = true; }, ...over });
      return stopped;
    };
    return { page, tap, due: () => due };
  };
  const one = visit();
  assert.equal(one.tap(), true);
  assert.equal(one.page.location.pathname, "/people");
  assert.ok(one.due().ms <= 300);
  one.due().fn();
  assert.equal(one.page.location.pathname, "/");

  const two = visit();
  two.tap(); two.tap(); two.due().fn();
  assert.equal(two.page.location.pathname, "/");

  const three = visit();
  three.tap(); three.tap();
  const seen = [];
  Object.defineProperty(three.page.location, "href", { set: (v) => seen.push(v), get: () => origin + "/people" });
  three.tap();
  assert.deepEqual(seen, ["/admin"]);
  assert.equal(three.due(), null);

  const plain = visit();
  for (const over of [{ detail: 0 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }, { target: { closest: () => null } }]) assert.equal(plain.tap(over), false);
  assert.equal(plain.due(), null);
});
