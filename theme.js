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

  function playArrivalVeil() {
    if (document.prerendering || reduceMotion()) return;
    try {
      const pending = JSON.parse(sessionStorage.getItem("hk-route-motion"));
      if (!pending) return;
      sessionStorage.removeItem("hk-route-motion");
      const route = location.pathname.replace(/\.html$/, "").replace(/^\/index$/, "/");
      const type = window.navigation?.activation?.navigationType || navigationType;
      if (["reload", "traverse", "back_forward"].includes(type) || pending.to !== route || Date.now() - pending.at > 12000) return;
      root.dataset.routeTitle = pending.title;
      root.dataset.routeMotion = pending.apply ? "apply-arrival" : "arrival";
    } catch {}
  }

  playArrivalVeil();
  if (document.prerendering) document.addEventListener("prerenderingchange", playArrivalVeil, { once: true });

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
