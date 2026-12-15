(function () {
  var root = document.documentElement;
  var motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!motion.matches) root.classList.add("entering");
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
    if (event.key !== "hk-theme" && event.key !== null) return;
    preference = event.newValue;
    sync();
  });
  addEventListener("pageshow", function () {
    try { preference = localStorage.getItem("hk-theme"); } catch (error) {}
    sync();
  });
  document.addEventListener("click", function (event) {
    var button = event.target.closest(".theme-toggle");
    if (!button || root.classList.contains("theme-change")) return;
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    if (motion.matches || !document.startViewTransition) {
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
