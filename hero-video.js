/* Home hero: the cohort photo shows for three seconds, then the application video plays.
   Phones get a full-screen video under the nav; wider screens get a portrait player beside the headline.
   It starts muted, once per visit, and only when the visitor is still looking at the hero and motion and data settings allow it.
   Otherwise, and afterwards, the hero offers "Watch the video". */
(function () {
  const hero = document.querySelector(".home-hero");
  const layer = hero?.querySelector(".hero-video");
  if (!layer) return;

  const HERO_MS = 3000;
  const WAIT_FOR_DATA_MS = 8000;
  const STALL_MS = 8000;
  const SEEN = "hk-hero-video-seen";

  const { reduceMotion } = window.hkAccessibility;
  const root = document.documentElement;
  const video = layer.querySelector("video");
  const [soundButton, playButton, closeButton] = ["sound", "play", "close"].map(name => layer.querySelector(`[data-video="${name}"]`));
  const watch = hero.querySelector(".hero-watch");
  const status = hero.querySelector("#heroVideoStatus");
  const title = hero.querySelector("h1");
  const photo = hero.querySelector("picture img");
  const fullScreen = matchMedia("(max-width: 760px), (max-height: 500px)");

  let open = false;
  let openedAt = 0;
  let pausedByPage = false;
  let stallTimer = 0;
  let hideTimer = 0;

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const once = (target, ...names) => new Promise(resolve => {
    for (const name of names) target.addEventListener(name, resolve, { once: true });
  });

  /* ---------- the player ---------- */
  function paintControls() {
    soundButton.classList.toggle("on", !video.muted);
    soundButton.querySelector("span").textContent = video.muted ? "Turn on sound" : "Mute";
    playButton.classList.toggle("on", !video.paused);
    playButton.setAttribute("aria-label", video.paused ? "Play video" : "Pause video");
  }

  // Beside the player the headline shrinks by transform, so nothing on the page moves.
  function fitTitle() {
    if (!open || fullScreen.matches) return;
    const words = document.createRange();
    words.selectNodeContents(title);
    title.style.transform = "none";
    const width = words.getBoundingClientRect().width;
    const room = layer.querySelector(".hero-video-frame").offsetLeft - title.parentElement.offsetLeft - 32;
    title.style.transform = "";
    const scale = Math.min(1, room / width);
    hero.style.setProperty("--title-scale", scale.toFixed(3));
    hero.style.setProperty("--title-drop", Math.round(title.offsetHeight * (1 - scale)) + "px");
  }

  async function start(byVisitor) {
    if (open) return false;
    clearTimeout(hideTimer);
    layer.hidden = false;
    layer.inert = true;
    // Safari only starts a video that is laid out on screen, so play first and fade in after.
    video.muted = !byVisitor;
    video.currentTime = 0;
    open = true;
    openedAt = scrollY;
    if (byVisitor) reveal();
    if (video.error) video.load();
    const playing = await Promise.race([
      video.play().then(() => true, () => false),
      wait(WAIT_FOR_DATA_MS).then(() => byVisitor)
    ]);
    if (!open) return false;
    if (!byVisitor) {
      if (!playing) { stop(); return false; }
      try { sessionStorage.setItem(SEEN, "1"); } catch {}
      reveal();
      status.textContent = "The application video is playing without sound.";
    }
    return true;
  }

  function reveal() {
    watch.hidden = true;
    layer.inert = false;
    fitTitle();
    layer.getBoundingClientRect();
    hero.classList.add("video-on");
    paintControls();
  }

  function stop() {
    if (!open) return;
    open = false;
    pausedByPage = false;
    clearTimeout(stallTimer);
    const hadFocus = layer.contains(document.activeElement);
    video.pause();
    hero.classList.remove("video-on");
    status.textContent = "";
    watch.hidden = false;
    if (hadFocus) watch.focus({ preventScroll: true });
    layer.inert = true;
    hideTimer = setTimeout(() => { layer.hidden = true; }, 600);
  }

  function togglePlay() {
    pausedByPage = false;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }

  soundButton.addEventListener("click", () => {
    video.muted = !video.muted;
    status.textContent = "";
    if (video.paused) togglePlay();
  });
  playButton.addEventListener("click", togglePlay);
  video.addEventListener("click", togglePlay);
  closeButton.addEventListener("click", stop);
  watch.addEventListener("click", () => {
    start(true);
    playButton.focus({ preventScroll: true });
  });
  for (const name of ["play", "pause", "volumechange"]) video.addEventListener(name, paintControls);
  video.addEventListener("ended", stop);
  video.addEventListener("error", stop);

  // A dead connection should not leave a frozen frame over the page.
  video.addEventListener("waiting", () => {
    clearTimeout(stallTimer);
    stallTimer = setTimeout(stop, STALL_MS);
  });
  for (const name of ["playing", "pause"]) video.addEventListener(name, () => clearTimeout(stallTimer));

  addEventListener("keydown", event => {
    if (event.key !== "Escape" || !open || document.querySelector("dialog[open], .cmdk.open, .nav-links.open")) return;
    stop();
  });
  // Full screen, the video covers the page: moving on to the page below puts it away.
  addEventListener("scroll", () => {
    if (open && fullScreen.matches && Math.abs(scrollY - openedAt) > 60) stop();
  }, { passive: true });
  document.addEventListener("focusin", event => {
    if (open && fullScreen.matches && event.target.closest("main, #site-footer") && !layer.contains(event.target)) stop();
  });

  function pauseForPage(away) {
    if (!open) return;
    if (away && !video.paused) {
      pausedByPage = true;
      video.pause();
    } else if (!away && pausedByPage) {
      pausedByPage = false;
      video.play().catch(() => {});
    }
  }
  new IntersectionObserver(entries => pauseForPage(!entries.at(-1).isIntersecting), { threshold: .25 }).observe(hero);
  document.addEventListener("visibilitychange", () => pauseForPage(document.hidden));
  addEventListener("pagehide", stop);
  addEventListener("resize", fitTitle);
  new MutationObserver(() => { if (reduceMotion()) stop(); }).observe(root, { attributeFilter: ["data-motion"] });

  /* ---------- the automatic start ---------- */
  function seenAlready() {
    if (performance.getEntriesByType("navigation")[0]?.type === "reload") return false;
    try { return sessionStorage.getItem(SEEN) === "1"; } catch { return false; }
  }
  function lightConnection() {
    const connection = navigator.connection;
    return Boolean(connection && (connection.saveData || /2g/.test(connection.effectiveType)));
  }
  // Still downloading and unable to keep up. iPhones hold back until play(), so an idle download is not a slow one.
  function tooSlow() {
    const heldBack = video.readyState > 0 && !video.buffered.length;
    return video.networkState === video.NETWORK_LOADING && video.readyState < 4 && !heldBack;
  }
  function stillOnHero() {
    const busy = document.querySelector("dialog[open], .cmdk.open, .nav-links.open");
    return !open && !busy && !document.hidden && scrollY < 60 && !document.activeElement?.closest("main, #site-footer");
  }

  async function autoplay() {
    if (document.prerendering) await once(document, "prerenderingchange");
    if (reduceMotion() || lightConnection() || seenAlready()) return false;
    if (document.readyState !== "complete") await once(window, "load");
    if (!photo.complete) await once(photo, "load", "error");
    if (root.dataset.entrance === "home") {
      await Promise.race([wait(2600), new Promise(resolve => {
        document.addEventListener("animationend", event => { if (event.animationName === "hero-drop") resolve(); });
      })]);
    }
    if (document.hidden) await once(document, "visibilitychange");
    if (open) return true;
    video.preload = "auto";
    await wait(HERO_MS);
    if (tooSlow()) await Promise.race([once(video, "canplaythrough", "suspend", "error"), wait(WAIT_FOR_DATA_MS)]);
    if (open) return true;
    if (tooSlow() || video.error || reduceMotion() || !stillOnHero()) return false;
    return start(false);
  }
  autoplay().then(started => {
    if (started || open) return;
    video.preload = "none";
    watch.hidden = false;
  });
})();
