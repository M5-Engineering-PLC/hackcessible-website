(function () {
  var root = document.documentElement;
  var motion = matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "hk-accessibility";
  const options = ["contrast", "motion", "font", "underline", "spacing"];
  function applySettings(settings) {
    root.style.fontSize = [115, 130].includes(settings?.size) ? settings.size + "%" : "";
    for (const name of options) root.toggleAttribute("data-" + name, settings?.[name] === true);
    if (reduceMotion()) root.classList.remove("entering");
  }
  function restoreSettings() {
    try { applySettings(JSON.parse(localStorage.getItem(storageKey))); } catch {}
  }
  function reduceMotion() {
    return motion.matches || root.hasAttribute("data-motion");
  }
  window.hkAccessibility = {
    reduceMotion,
    save(settings) {
      applySettings(settings);
      try {
        if (settings) localStorage.setItem(storageKey, JSON.stringify(settings));
        else localStorage.removeItem(storageKey);
        return true;
      } catch { return false; }
    }
  };
  restoreSettings();
  if (root.hasAttribute("data-font")) {
    for (const weight of [400, 700]) {
      const hint = document.createElement("link");
      hint.rel = "preload";
      hint.as = "font";
      hint.fetchPriority = "high";
      hint.crossOrigin = "anonymous";
      hint.href = "/fonts/atkinson-" + weight + "-latin.woff2";
      document.head.append(hint);
    }
  }
  var navigationType = window.navigation?.activation?.navigationType || performance.getEntriesByType("navigation")[0]?.type;
  if (!reduceMotion() && !["traverse", "back_forward"].includes(navigationType)) root.classList.add("entering");

  const veilKey = "hk-veil-v2";
  const coverMs = 220;
  const revealMs = 360;
  const waitMs = 1400;
  let outgoing;
  let coverTimer;
  let holdTimer;
  let revealTimer;
  let headingTimer;

  function routeKey(url) {
    return url.pathname.replace(/\.html$/, "").replace(/^\/index$/, "/") + url.search;
  }

  function clearVeil() {
    clearTimeout(coverTimer);
    clearTimeout(holdTimer);
    clearTimeout(revealTimer);
    clearTimeout(headingTimer);
    outgoing = undefined;
    delete root.dataset.veil;
    delete root.dataset.veilTitle;
    delete root.dataset.veilWords;
  }

  function removeHandoff() {
    try { sessionStorage.removeItem(veilKey); } catch {}
  }

  function revealVeil() {
    clearTimeout(revealTimer);
    // Resolve the covered pose before changing it, even if the browser has
    // yet to paint this document or activated it directly from a prerender.
    getComputedStyle(root, "::before").transform;
    root.dataset.veil = "reveal";
    headingTimer = setTimeout(() => { delete root.dataset.veilWords; }, 175);
    revealTimer = setTimeout(clearVeil, revealMs + 60);
  }

  function arrive() {
    if (document.prerendering) return;
    try {
      const note = JSON.parse(sessionStorage.getItem(veilKey));
      removeHandoff();
      const type = window.navigation?.activation?.navigationType || navigationType;
      const from = window.navigation?.activation?.from?.url || document.referrer;
      if (!note || !from || reduceMotion() || ["reload", "traverse", "back_forward"].includes(type)
          || note.from !== from.split("#")[0] || note.to !== routeKey(location) || Date.now() >= note.until) return;

      root.dataset.veilTitle = note.title;
      root.dataset.veilWords = "";
      root.dataset.veil = "held";
      const showPage = () => requestAnimationFrame(() => requestAnimationFrame(() => {
        if (root.dataset.veil === "held" && !outgoing) revealVeil();
      }));
      // Bound an early cover even if parsing or a dependent resource stalls.
      revealTimer = setTimeout(() => {
        if (root.dataset.veil === "held" && !outgoing) revealVeil();
      }, waitMs);
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showPage, { once: true });
      else showPage();
    } catch {}
  }

  function leave() {
    if (!outgoing) return;
    clearTimeout(coverTimer);
    root.dataset.veil = "held";
    const { url, note } = outgoing;
    note.until = Date.now() + waitMs;
    try { sessionStorage.setItem(veilKey, JSON.stringify(note)); } catch {}
    holdTimer = setTimeout(() => {
      removeHandoff();
      outgoing = undefined;
      revealVeil();
    }, waitMs);
    location.assign(url.href);
  }

  window.hkRouteVeil = {
    key: routeKey,
    cover(url, title) {
      if (reduceMotion() || document.prerendering) return false;
      const alreadyCovered = root.dataset.veil === "held";
      const note = { from: location.href.split("#")[0], to: routeKey(url), title, until: 0 };
      try { sessionStorage.setItem(veilKey, JSON.stringify(note)); } catch { return false; }

      clearTimeout(holdTimer);
      clearTimeout(revealTimer);
      clearTimeout(headingTimer);
      delete root.dataset.veilWords;
      const wasCovering = root.dataset.veil === "cover";
      outgoing = { url, note };
      root.dataset.veilTitle = title;
      if (alreadyCovered) leave();
      else if (!wasCovering) {
        root.dataset.veil = "cover";
        coverTimer = setTimeout(leave, coverMs + 60);
      }
      return true;
    }
  };

  document.addEventListener("transitionend", event => {
    if (event.target === root && event.pseudoElement === "::before" && event.propertyName === "transform"
        && root.dataset.veil === "cover") leave();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !outgoing) return;
    const wasCovering = root.dataset.veil === "cover";
    removeHandoff();
    clearTimeout(coverTimer);
    clearTimeout(holdTimer);
    outgoing = undefined;
    if (wasCovering) {
      root.dataset.veil = "retreat";
      revealTimer = setTimeout(clearVeil, coverMs + 60);
    } else revealVeil();
  });
  addEventListener("pagehide", () => {
    // Keep a committed handoff for the next document. Discard an uncommitted one.
    if (outgoing && root.dataset.veil === "cover") removeHandoff();
    clearTimeout(coverTimer);
    clearTimeout(holdTimer);
    clearTimeout(revealTimer);
    clearTimeout(headingTimer);
  });
  addEventListener("pageshow", event => {
    if (!event.persisted) return;
    clearVeil();
    removeHandoff();
  });
  if (document.prerendering) document.addEventListener("prerenderingchange", arrive, { once: true });
  else arrive();

  var device = matchMedia("(prefers-color-scheme: dark)");
  var preference;
  try { preference = localStorage.getItem("hk-theme"); } catch (error) {}

  function sync() {
    var dark = preference === "dark" || (preference !== "light" && device.matches);
    root.dataset.theme = dark ? "dark" : "light";
    var button = document.querySelector(".theme-toggle");
    if (button) button.setAttribute("aria-pressed", String(dark));
    var tint = document.querySelector('meta[name="theme-color"]');
    if (tint) tint.content = dark ? "#0b0f19" : "#f7f1e8";
  }

  sync();
  device.addEventListener("change", sync);
  addEventListener("storage", function (event) {
    if (!event.key || event.key === storageKey) restoreSettings();
    if (event.key !== "hk-theme" && event.key !== null) return;
    preference = event.newValue;
    sync();
  });
  addEventListener("pageshow", function () {
    restoreSettings();
    try { preference = localStorage.getItem("hk-theme"); } catch (error) {}
    sync();
  });
  document.addEventListener("click", function (event) {
    var button = event.target.closest(".theme-toggle");
    if (!button || root.classList.contains("theme-change")) return;
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    if (reduceMotion() || !document.startViewTransition) {
      sync();
    } else {
      var rect = button.getBoundingClientRect();
      var centerX = rect.left + rect.width / 2;
      var centerY = rect.top + rect.height / 2;
      var radius = Math.hypot(Math.max(centerX, innerWidth - centerX), Math.max(centerY, innerHeight - centerY));
      root.classList.add("theme-change");
      var transition = document.startViewTransition(sync);
      transition.ready.then(function () {
        root.animate({ clipPath: [0, radius].map(function (size) {
          return "circle(" + size + "px at " + centerX + "px " + centerY + "px)";
        }) }, { duration: 500, easing: "ease-out", pseudoElement: "::view-transition-new(root)" });
      }, function () {});
      transition.finished.finally(function () { root.classList.remove("theme-change"); });
    }
    try { localStorage.setItem("hk-theme", preference); } catch (error) {}
  });
})();
