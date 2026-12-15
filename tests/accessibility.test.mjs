import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const theme = readFileSync(new URL("../theme.js", import.meta.url), "utf8");

function openPage(saved, reduced = false, { pathname = "/", navigationType, pending } = {}) {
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
  const session = new Map(pending ? [["hk-route-motion", JSON.stringify(pending)]] : []);

  runInNewContext(theme, {
    window, location: { pathname },
    sessionStorage: { getItem: key => session.get(key), removeItem: key => session.delete(key) },
    performance: { getEntriesByType: () => [{ type: navigationType }] },
    addEventListener: noop,
    matchMedia: query => ({ matches: reduced && query.includes("reduced-motion"), addEventListener: noop }),
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    document: { documentElement: root, head: { append: hint => fonts.push(hint.href) }, createElement: () => ({}), querySelector: noop, addEventListener: noop }
  });
  return { root, storage, session, fonts, classes, ...window.hkAccessibility };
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


test("the arrival veil is one-use and only plays for a fresh matching link", () => {
  const pending = { to: "/apply", title: "Cohort 27", apply: true, at: Date.now() };
  const page = openPage(null, false, { pathname: "/apply.html", pending });
  assert.equal(page.root.dataset.routeMotion, "apply-arrival");
  assert.equal(page.session.has("hk-route-motion"), false);
  for (const options of [
    { pathname: "/people" },
    { pathname: "/apply", navigationType: "reload" },
    { pathname: "/apply", navigationType: "back_forward" },
    { pathname: "/apply", pending: { ...pending, at: 0 } }
  ]) {
    const skipped = openPage(null, false, { pending, ...options });
    assert.equal(skipped.root.dataset.routeMotion, undefined);
  }
  assert.equal(openPage(null, true, { pathname: "/apply", pending }).root.dataset.routeMotion, undefined);
});
