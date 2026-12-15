import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const theme = readFileSync(new URL("../theme.js", import.meta.url), "utf8");

function openPage(saved, reduced = false) {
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

  runInNewContext(theme, {
    window, performance: { getEntriesByType: () => [] },
    addEventListener: noop,
    matchMedia: query => ({ matches: reduced && query.includes("reduced-motion"), addEventListener: noop }),
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    document: { documentElement: root, head: { append: hint => fonts.push(hint.href) }, createElement: () => ({}), querySelector: noop, addEventListener: noop }
  });
  return { root, storage, fonts, classes, ...window.hkAccessibility };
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
