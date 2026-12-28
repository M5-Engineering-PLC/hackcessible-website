(function () {
  var root = document.documentElement;
  var motion = matchMedia("(prefers-reduced-motion: reduce)");
  const storageKey = "hk-accessibility";
  const options = ["contrast", "motion", "font", "underline", "spacing"];
  function applySettings(settings) {
    root.style.fontSize = [115, 130].includes(settings?.size) ? settings.size + "%" : "";
    for (const name of options) root.toggleAttribute("data-" + name, settings?.[name] === true);
    if (reduceMotion()) clearEntrance();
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
  function clearEntrance() {
    delete root.dataset.entrance;
  }

  function startEntrance() {
    if (reduceMotion() || !matchMedia("(min-width: 761px) and (hover: hover) and (pointer: fine)").matches) return;
    // Home always opens with the hero drop, reloads included.
    if (location.pathname === "/" || location.pathname === "/index.html") {
      root.dataset.entrance = "home";
    }
  }
  addEventListener("pagehide", clearEntrance);
  for (const event of ["animationend", "animationcancel"]) {
    document.addEventListener(event, ({ animationName }) => {
      if (animationName === "hero-drop") clearEntrance();
    });
  }
  if (document.prerendering) document.addEventListener("prerenderingchange", startEntrance, { once: true });
  else startEntrance();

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
  // Interactive fires after parsing, before deferred scripts have to finish loading.
  document.addEventListener("readystatechange", function () {
    if (document.readyState !== "interactive") return;
    sync();
    var menu = document.querySelector(".menu-toggle");
    var menuLinks = document.getElementById("navLinks");
    var desktopNav = matchMedia("(min-width: 761px)");
    function setMenu(open) {
      menuLinks.classList.toggle("open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (menu && menuLinks) {
      menu.addEventListener("click", function () {
        const open = menu.getAttribute("aria-expanded") !== "true";
        setMenu(open);
        if (open) menuLinks.querySelector("a").focus();
      });
      document.addEventListener("focusin", function (event) {
        if (event.target !== menu && !menuLinks.contains(event.target)) setMenu(false);
      });
      document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
          setMenu(false);
          menu.focus();
        }
      });
      document.addEventListener("click", function (event) {
        if (event.target.closest(".nav")) return;
        setMenu(false);
      });
      if (desktopNav.addEventListener) desktopNav.addEventListener("change", () => setMenu(false));
      else desktopNav.addListener(() => setMenu(false));
    }

    const opening = document.querySelector(".home-opening");
    if (!opening) return;
    const brand = document.querySelector(".nav .brand");
    const lockup = document.createElement("div");
    lockup.className = "opening-lockup";
    lockup.innerHTML = brand.innerHTML;
    const word = lockup.querySelector(".brand-word");
    const wordSlot = document.createElement("span");
    wordSlot.className = "opening-word";
    word.replaceWith(wordSlot);
    wordSlot.append(word);
    opening.append(lockup);
    const wheelSlot = lockup.querySelector(".brand-mark");
    const navWheel = brand.querySelector(".brand-mark svg");
    const navWord = brand.querySelector(".brand-word");
    // Land on the nav artwork itself: one uniform scale for the whole lockup, plus a
    // small correction on the word because the nav's gap and padding differ.
    function measureLanding() {
      if (root.dataset.entrance !== "home" || !lockup.offsetWidth) return;
      const wheel = navWheel.getBoundingClientRect(), text = navWord.getBoundingClientRect();
      const ox = lockup.offsetLeft + wheelSlot.offsetLeft + wheelSlot.offsetWidth / 2;
      const oy = lockup.offsetTop + wheelSlot.offsetTop + wheelSlot.offsetHeight / 2;
      const scale = wheel.width / wheelSlot.offsetWidth;
      const navX = wheel.left + wheel.width / 2, navY = wheel.top + wheel.height / 2;
      lockup.style.setProperty("--tx", navX - ox + "px");
      lockup.style.setProperty("--ty", navY - oy + "px");
      lockup.style.setProperty("--ts", scale);
      const wx = lockup.offsetLeft + wordSlot.offsetLeft + wordSlot.offsetWidth / 2;
      const wy = lockup.offsetTop + wordSlot.offsetTop + wordSlot.offsetHeight / 2;
      const landsX = navX + (wx - ox) * scale, landsY = navY + (wy - oy) * scale;
      // Narrow desktops show only the wheel in the nav: the word stays visible and tucks into the wheel.
      if (!text.width) {
        word.style.setProperty("--wx", (navX - landsX) / scale + "px");
        word.style.setProperty("--wy", (navY - landsY) / scale + "px");
        word.style.setProperty("--ws", .12);
        return;
      }
      word.style.setProperty("--wx", (text.left + text.width / 2 - landsX) / scale + "px");
      word.style.setProperty("--wy", (text.top + text.height / 2 - landsY) / scale + "px");
      word.style.setProperty("--ws", text.width / (wordSlot.offsetWidth * scale));
    }
    measureLanding();
    // Chrome resolves var() in keyframes when an animation starts, so restart the flight after measuring.
    for (const element of [lockup, word]) {
      element.style.animationName = "none";
      void element.offsetWidth;
      element.style.animationName = "";
    }
    addEventListener("resize", measureLanding);
    const landingObserver = new ResizeObserver(measureLanding);
    landingObserver.observe(opening);
    landingObserver.observe(brand.closest(".nav"));
    landingObserver.observe(navWord);
    document.fonts?.addEventListener("loadingdone", measureLanding);
    if (document.getAnimations) {
      for (const animation of document.getAnimations()) {
        if (/^(hero-drop|hero-fall|brand-drop|word-meet|lockup-fly|lockup-shrink|nav-brand-in)$/.test(animation.animationName)) animation.currentTime = 0;
      }
    }
  });

  if (device.addEventListener) device.addEventListener("change", sync);
  else device.addListener(sync);
  addEventListener("storage", function (event) {
    if (!event.key || event.key === storageKey) restoreSettings();
    if (event.key !== "hk-theme" && event.key !== null) return;
    preference = event.newValue;
    sync();
  });
  addEventListener("pageshow", function (event) {
    restoreSettings();
    if (event.persisted) startEntrance();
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

/* Three quick taps on the logo open the team page. One tap still goes home: it
   waits just long enough to see whether a second is coming. Keyboard, modified
   and middle clicks are left alone. */
(function () {
  var taps = 0, timer;
  document.addEventListener("mousedown", function (event) {
    if (event.detail > 1 && event.target.closest(".nav .brand")) event.preventDefault(); // no text selection
  });
  document.addEventListener("click", function (event) {
    var brand = event.target.closest(".nav .brand");
    if (!brand || event.defaultPrevented || !event.detail || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    clearTimeout(timer);
    taps += 1;
    if (taps === 3) { taps = 0; location.href = "/admin"; return; }
    timer = setTimeout(function () { taps = 0; location.href = brand.href; }, taps === 1 ? 280 : 450);
  });
  addEventListener("pagehide", function () { clearTimeout(timer); taps = 0; });
})();
