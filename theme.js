(function () {
  var root = document.documentElement;
  var device = matchMedia("(prefers-color-scheme: dark)");
  var preference;
  try { preference = localStorage.getItem("hk-theme"); } catch (error) {}

  function sync() {
    var dark = preference === "dark" || (preference !== "light" && device.matches);
    root.dataset.theme = dark ? "dark" : "light";
    var button = document.querySelector(".theme-toggle");
    if (button) button.setAttribute("aria-pressed", String(dark));
    var tint = document.querySelector('meta[name="theme-color"]');
    if (tint) tint.content = dark ? "#0b0f19" : "#f2f3f7";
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
    if (!event.target.closest(".theme-toggle")) return;
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("hk-theme", preference); } catch (error) {}
    sync();
  });
})();
