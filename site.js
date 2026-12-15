(function(){
var root=document.documentElement,path=location.pathname.split("/").pop()||"index";if(path.indexOf(".html")<0)path+=".html";if(path==="groups.html")path="cohorts.html";
var mark='<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 174.64 179.99" focusable="false"><path fill="#eaeaea" d="M170.89,71.17l-33.32,21.64,30.87,25c3.56,2.87,4.1,8.1,1.22,11.66l-25.81,31.88c-2.88,3.56-8.11,4.11-11.66,1.23l-30.88-25.01-14.24,37.1c-1.64,4.27-6.45,6.41-10.71,4.76l-38.3-14.7c-4.27-1.64-6.4-6.44-4.76-10.7l14.24-37.1-39.69-2.08c-4.56-.24-8.08-4.14-7.84-8.71l2.15-40.96c.24-4.57,4.14-8.09,8.71-7.85l39.67,2.08-10.28-38.37c-1.18-4.41,1.44-8.96,5.86-10.14L85.75.28c4.41-1.18,8.97,1.44,10.15,5.85l10.28,38.37,33.32-21.63c3.83-2.49,8.98-1.39,11.46,2.43l22.34,34.41c2.49,3.84,1.4,8.97-2.43,11.46h.02Z"/><path fill="#f8c018" d="M79.96,17.54c1.49,5.57-1.81,11.29-7.38,12.78s-11.3-1.81-12.79-7.38,1.82-11.29,7.39-12.78,11.29,1.81,12.78,7.38Z"/><path fill="#f8c018" d="M97.86,31.69l4.85,18.11-18.61,12.09c-1.59,1.03-2.68,2.62-3.07,4.47-.4,1.85-.05,3.74.99,5.33l7.17,11.04-23.98-.68c-1.96-.04-3.84-.62-4.34-2.52l-9.68-36.14c-.16-1.67.04-6.03,5.78-9.26.51-.29,1.03-.55,1.55-.78,1.27-.58,2.74-.56,3.97.12s2.52,1.17,3.87,1.49c2.36.56,4.88.56,7.38-.11s4.64-1.9,6.39-3.54c1.03-.95,1.92-2.04,2.64-3.23s1.98-1.92,3.35-2.06c.61-.06,1.23-.1,1.86-.11,8.32-.09,9.9,5.79,9.9,5.79h-.02Z"/><path fill="#1b8943" d="M16.8,76.04c5.75.3,10.18,5.21,9.87,10.97-.3,5.75-5.21,10.19-10.97,9.88-5.75-.3-10.18-5.22-9.87-10.98s5.21-10.18,10.97-9.87Z"/><path fill="#1b8943" d="M35.79,63.38l18.72.98,5.75,21.44c.49,1.83,1.66,3.36,3.3,4.3,1.64.95,3.54,1.2,5.37.71l12.72-3.4-8.06,22.6c-.65,1.85-1.78,3.46-3.73,3.35l-37.36-1.96c-1.64-.36-5.72-1.9-7.02-8.36-.11-.57-.2-1.15-.27-1.71-.16-1.39.32-2.78,1.34-3.73s1.89-2.03,2.61-3.22c1.26-2.07,2.04-4.47,2.17-7.05.13-2.56-.37-5-1.39-7.17-.59-1.27-1.35-2.46-2.26-3.51s-1.22-2.47-.92-3.82c.13-.6.29-1.2.47-1.8,2.48-7.94,8.56-7.63,8.56-7.63v-.02Z"/><path fill="#232c65" d="M52.92,154.18c2.06-5.38,8.1-8.07,13.48-6,5.38,2.06,8.08,8.1,6.01,13.48-2.06,5.38-8.11,8.06-13.49,6s-8.07-8.1-6-13.48Z"/><path fill="#232c65" d="M46.76,132.21l6.72-17.5,22.16,1.16c1.89.1,3.71-.54,5.11-1.81,1.41-1.27,2.24-3,2.33-4.89l.69-13.14,19.01,14.65c1.56,1.19,2.74,2.76,2.04,4.59l-13.41,34.93c-.85,1.45-3.58,4.85-10.12,4.09-.58-.07-1.15-.16-1.71-.27-1.37-.28-2.55-1.16-3.14-2.43s-1.35-2.43-2.26-3.48c-1.58-1.83-3.62-3.32-6.03-4.25-2.39-.92-4.87-1.19-7.25-.89-1.39.16-2.75.52-4.04,1.06-1.28.53-2.73.39-3.92-.3-.53-.31-1.05-.64-1.57-1.01-6.78-4.82-4.61-10.5-4.61-10.5h0Z"/><path fill="#ce2028" d="M138.4,143.98c-4.48-3.63-5.17-10.2-1.54-14.68,3.63-4.48,10.2-5.18,14.68-1.55s5.16,10.2,1.54,14.68c-3.63,4.48-10.2,5.17-14.68,1.54h0Z"/><path fill="#ce2028" d="M115.6,143.05l-14.57-11.8,7.95-20.72c.68-1.77.63-3.7-.15-5.42-.77-1.73-2.16-3.05-3.93-3.73l-12.29-4.72,19.8-13.55c1.61-1.12,3.47-1.75,4.99-.52l29.08,23.55c1.12,1.26,3.51,4.9.77,10.89-.25.53-.51,1.05-.79,1.54-.69,1.22-1.89,2.06-3.28,2.23-1.37.17-2.72.53-4.01,1.07-2.23.94-4.27,2.42-5.9,4.43-1.61,1.99-2.64,4.27-3.09,6.62-.27,1.37-.35,2.78-.24,4.17.11,1.38-.47,2.72-1.5,3.64-.46.41-.94.8-1.44,1.18-6.68,4.96-11.41,1.14-11.41,1.14h0Z"/><path fill="#f89938" d="M155.11,59.53c-4.83,3.14-11.3,1.76-14.43-3.07-3.14-4.83-1.77-11.3,3.06-14.44s11.3-1.76,14.44,3.08c3.14,4.83,1.76,11.3-3.07,14.43h0Z"/><path fill="#f89938" d="M147.19,80.92l-15.72,10.21-17.25-13.96c-1.47-1.19-3.32-1.74-5.2-1.54-1.88.2-3.57,1.11-4.76,2.58l-8.29,10.23-6.77-23.02c-.57-1.88-.6-3.84,1.05-4.91l31.38-20.38c1.54-.67,5.74-1.82,10.59,2.64.43.4.84.81,1.22,1.23.94,1.03,1.38,2.44,1.11,3.81-.26,1.36-.34,2.75-.22,4.14.2,2.41.98,4.81,2.39,6.98,1.39,2.15,3.24,3.83,5.34,4.99,1.22.68,2.53,1.19,3.89,1.51s2.44,1.29,3,2.55c.25.56.47,1.14.68,1.74,2.65,7.88-2.44,11.2-2.44,11.2h0Z"/></svg></span>';
var logo=mark+'<svg class="brand-word" viewBox="0 0 266 54" role="img" aria-label="Hackcessible"><text x="0" y="39" font-family="Jakarta,Arial" font-size="35" font-weight="800" letter-spacing="-2">Hackcessible</text></svg>';
var nav=[["index.html","Home"],["cohorts.html","Cohorts"],["people.html","People"],["contact.html","Contact"]],links=nav.map(function(n){return '<a class="nav-link" href="/'+n[0]+'"'+(n[0]===path?' aria-current="page"':'')+'>'+n[1]+'</a>'}).join("");
var themeButton = '<button class="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="'+(root.dataset.theme==="dark")+'"><svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2m20 0h-2M5 5l2 2m10 10 2 2M5 19l2-2M19 5l-2 2"/></svg><svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14a9 9 0 1 1-11-11 7 7 0 0 0 11 11z"/></svg></button>';
var applyLink = '<a class="apply-cta nav-apply" href="/apply.html"'+(path==="apply.html"?' aria-current="page"':'')+'>Apply <span class="cta-arrow" aria-hidden="true">↗</span></a>';
var accessButton = '<button class="access-toggle" type="button" aria-label="Accessibility" title="Accessibility" aria-haspopup="dialog" data-access><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="M3 8q9 3 18 0M12 10v4m-5 8 5-8 5 8"/></svg></button>';
var mount = document.getElementById("site-nav");
if (mount) mount.innerHTML = '<a class="skip" href="#main">Skip to content</a><div class="nav-shell"><nav class="nav" aria-label="Primary"><a class="brand" href="/index.html" aria-label="Hackcessible home">'+logo+'</a><div class="nav-links" id="navLinks">'+links+'</div><div class="nav-actions">'+applyLink+accessButton+themeButton+'<button class="menu-toggle" type="button" aria-label="Open menu" aria-controls="navLinks" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></nav></div>';
const CONTACT = {
  MAILBOX_LIVE: false,
  MAILBOX: "hello@hackcessible.co.ke",
  CIME: "nbi.cime@aku.edu",
  M5_CONTACT_EMAIL: "m5engineeringllc26@gmail.com"
};
const address = CONTACT.MAILBOX_LIVE ? CONTACT.MAILBOX : CONTACT.CIME;
const copies = [CONTACT.MAILBOX_LIVE && CONTACT.CIME, CONTACT.M5_CONTACT_EMAIL].filter(Boolean);
const mailto = "mailto:" + address + (copies.length ? "?cc=" + copies.join(",") : "");
window.hkContact = { address, mailto };
document.querySelectorAll('a[href^="mailto:"]').forEach(function (link) {
  const params = new URLSearchParams(link.search);
  params.delete("cc");
  link.href = mailto + (params.size ? (copies.length ? "&" : "?") + params.toString().replaceAll("+", "%20") : "");
  if (link.textContent === CONTACT.CIME || link.textContent === CONTACT.MAILBOX) link.textContent = address;
});

var foot=document.getElementById("site-footer");if(foot)foot.innerHTML='<footer class="foot-wrap"><div class="wrap foot"><div><h2>Hackcessible</h2><small>Student-led assistive technology exploration in Nairobi.</small></div><div><strong>Explore</strong><a href="/cohorts.html">Cohorts</a><a href="/people.html">People</a><a href="/contact.html">Contact</a><a href="/apply.html">Apply for 2027</a><button type="button" data-access aria-haspopup="dialog">Accessibility preferences</button><a href="/accessibility.html">Accessibility statement</a></div><div><strong>Contact</strong><a href="'+mailto+'">'+address+'</a><small>CIME · Aga Khan University<br>Nairobi, Kenya</small></div></div></footer>';
/* Footer social links. Each opens in a new tab, which screen readers are told about;
   icons are decorative so the visible name is the accessible name. */
var socials=[
["https://www.linkedin.com/company/hackcessible-kenya/","LinkedIn","M5 2h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM6.4 10h2.7v8H6.4zM7.75 5.6a1.55 1.55 0 1 1 0 3.1a1.55 1.55 0 1 1 0-3.1zM11 10h2.6v1.1c.4-.7 1.3-1.3 2.6-1.3 2.2 0 2.9 1.4 2.9 3.4V18h-2.7v-4.3c0-1-.3-1.8-1.3-1.8s-1.4.8-1.4 1.8V18H11z"],
["https://www.instagram.com/hackcessiblekenya/","Instagram","M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6zM8.2 4A4.2 4.2 0 0 0 4 8.2v7.6A4.2 4.2 0 0 0 8.2 20h7.6a4.2 4.2 0 0 0 4.2-4.2V8.2A4.2 4.2 0 0 0 15.8 4zM12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM17.3 5.5a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4z"],
["https://www.tiktok.com/@hackcessiblekenya","TikTok","M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"]
];
var footBrand=document.querySelector("#site-footer .foot>div");
if(footBrand)footBrand.insertAdjacentHTML("beforeend",'<strong class="foot-follow" id="footFollow">Follow us</strong><ul class="foot-social" aria-labelledby="footFollow">'+socials.map(function(s){return '<li><a class="social-'+s[1].toLowerCase()+'" href="'+s[0]+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">'+(s[1]==="Instagram"?'<defs><linearGradient id="footer-instagram-gradient" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#e06c0b"/><stop offset=".45" stop-color="#db2676"/><stop offset="1" stop-color="#833ab4"/></linearGradient></defs>':'')+'<path fill-rule="evenodd" d="'+s[2]+'"/></svg><span>'+s[1]+'</span><span class="sr-only"> (opens in a new tab)</span></a></li>'}).join("")+'</ul>');
var sourceIcons = new Map(socials.map(function (s) { return [s[1], s[2]]; }));
sourceIcons.set("X", "M2 2h6l5.2 7 6-7H22l-7.5 8.7L22.8 22h-6l-5.7-7.7L4.4 22H1.7l8.1-9.4zM5.6 3.8l12.1 16.4h1.5L7.1 3.8z");
sourceIcons.set("WhatsApp", "M12 1a11 11 0 1 1-5.4 20.6L1 23l1.5-5.5A11 11 0 0 1 12 1zm0 2a9 9 0 0 0-7.4 14.1L3.8 20l3.1-.8A9 9 0 1 0 12 3zM8 6.8q1-.5 1.4.4l1 2.4q.2.5-1 1.6 1.1 2.2 3.8 3.4l1.3-1.5 3 1.4q.2 2.6-2.5 3-3.6 0-7.3-4.5Q5 9 8 6.8z");
document.querySelectorAll(".source-options input").forEach(function (input) {
  var icon = sourceIcons.get(input.value);
  if (icon) input.insertAdjacentHTML("afterend", '<svg class="source-'+input.value.toLowerCase()+'" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+icon+'"/></svg>');
});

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
  desktopNav.addEventListener("change", function () { setMenu(false); });
}

const preferences = document.createElement("dialog");
preferences.className = "preferences";
preferences.setAttribute("aria-labelledby", "preferencesTitle");
preferences.innerHTML = `
  <form method="dialog">
    <header><h2 id="preferencesTitle">Accessibility</h2><button aria-label="Close preferences" autofocus>&times;</button></header>
    <fieldset><legend>Text size</legend>
      <label><input type="radio" name="size" value="100">100%</label>
      <label><input type="radio" name="size" value="115">115%</label>
      <label><input type="radio" name="size" value="130">130%</label>
    </fieldset>
    <label><input type="checkbox" name="contrast">High contrast</label>
    <label><input type="checkbox" name="motion">Reduce motion</label>
    <label><input type="checkbox" name="font">Readable font</label>
    <label><input type="checkbox" name="underline">Underline links</label>
    <label><input type="checkbox" name="spacing">Increase text spacing</label>
    <p role="status" class="sr-only"></p>
    <div><button type="button">Reset</button><button>Done</button></div>
  </form>`;
document.body.append(preferences);
const settingsForm = preferences.querySelector("form");
const toggles = settingsForm.querySelectorAll('[type="checkbox"]');
function showSettings() {
  settingsForm.elements.size.value = parseInt(root.style.fontSize, 10) || 100;
  for (const toggle of toggles) toggle.checked = root.hasAttribute("data-" + toggle.name);
}
document.querySelectorAll("[data-access]").forEach(function (button) {
  button.addEventListener("click", function () {
    showSettings();
    preferences.showModal();
  });
});
function updateSettings(settings, message) {
  const saved = window.hkAccessibility.save(settings);
  preferences.querySelector('[role="status"]').textContent = message + (saved ? "" : " Storage unavailable. Changes apply to this page only.");
}
settingsForm.addEventListener("change", function (event) {
  const settings = { size: Number(settingsForm.elements.size.value) };
  for (const toggle of toggles) settings[toggle.name] = toggle.checked;
  const field = event.target;
  const message = field.name === "size" ? "Text size " + settings.size + "%" :
    field.labels[0].textContent + (field.checked ? " on" : " off");
  updateSettings(settings, message);
});
settingsForm.querySelector('[type="button"]').addEventListener("click", function () {
  updateSettings(null, "Accessibility preferences reset.");
  showSettings();
});

const { reduceMotion } = window.hkAccessibility;

if (menuLinks) {
  const { titles, route } = window.hkRoutes;
  const current = menuLinks.querySelector("[aria-current=page]");
  const items = [...menuLinks.querySelectorAll(".nav-link")];
  menuLinks.insertAdjacentHTML("afterbegin", '<span class="nav-hover" aria-hidden="true"></span><span class="nav-pill" aria-hidden="true"></span>');
  const pill = menuLinks.querySelector(".nav-pill");
  const hover = menuLinks.querySelector(".nav-hover");
  let destination;
  let timer;

  function place(indicator, link, instant) {
    indicator.hidden = !link;
    if (!link) return;
    if (instant) indicator.classList.add("no-anim");
    indicator.style.width = link.offsetWidth + "px";
    indicator.style.transform = "translateX(" + link.offsetLeft + "px)";
    if (instant) {
      indicator.getBoundingClientRect();
      indicator.classList.remove("no-anim");
    }
  }
  function select(link, instant) {
    for (const item of items) item.classList.toggle("selected", item === link);
    place(pill, link, instant);
  }
  select(current, true);
  new ResizeObserver(() => {
    if (!destination) place(pill, current, true);
  }).observe(menuLinks);
  menuLinks.addEventListener("pointerover", event => {
    const link = event.target.closest(".nav-link");
    if (!link || destination || !desktopNav.matches || event.pointerType === "touch") return;
    place(hover, link, !menuLinks.classList.contains("hovering"));
    menuLinks.classList.add("hovering");
  });
  menuLinks.addEventListener("pointerleave", () => menuLinks.classList.remove("hovering"));

  function navigate() {
    clearTimeout(timer);
    root.dataset.veil = "hold";
    location.href = destination.href;
  }
  root.addEventListener("transitionend", event => {
    if (event.target === root && event.pseudoElement === "::before" &&
        event.propertyName === "transform" && root.dataset.veil === "cover") navigate();
  });
  document.addEventListener("click", event => {
    if (reduceMotion() || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
    const url = new URL(link.href, location.href);
    const to = route(url.pathname);
    if (url.origin !== location.origin || url.hash || to === route(location.pathname) || !Object.hasOwn(titles, to)) return;
    try { sessionStorage.setItem("hk-veil", JSON.stringify({ to, t: Date.now() })); }
    catch { return; }
    event.preventDefault();
    setMenu(false);
    destination = url;
    root.dataset.veilTitle = titles[to];
    menuLinks.classList.remove("hovering");
    select(items.find(item => route(item.pathname) === to));
    // A second click retargets the same cover, even while the browser is loading.
    if (root.dataset.veil === "hold" || root.dataset.veil === "covered") return navigate();
    if (root.dataset.veil === "cover") return;
    root.dataset.veil = "cover";
    timer = setTimeout(navigate, 400);
  });
  addEventListener("pageswap", event => {
    if (destination || reduceMotion()) event.viewTransition?.skipTransition();
  });
  addEventListener("pageshow", event => {
    if (!event.persisted) return;
    clearTimeout(timer);
    destination = null;
    select(current, true);
  });
}

/* The CSS fallback in .entering starts showing headings after .6s. Text it has
   already shown is never hidden again: let that rise finish and skip the word split. */
function shownByFallback() {
  return document.getAnimations().filter(function (animation) {
    var target = animation.effect && animation.effect.target;
    return animation.animationName === "rise" && target && target.closest && target.closest("#main") &&
      animation.effect.getTiming().delay > 0 && animation.currentTime >= animation.effect.getTiming().delay;
  });
}
var revealing = false;
function revealPage() {
  if (document.prerendering || revealing || !root.classList.contains("entering")) return;
  var shown = shownByFallback();
  if (shown.length) {
    revealing = true;
    var targets = shown.map(function (animation) { return animation.effect.target; }).filter(function (element) {
      var box = element.getBoundingClientRect();
      return box.bottom > 0 && box.top < innerHeight;
    });
    Promise.all(shown.map(function (animation) { return animation.finished.catch(function () {}); })).then(function () {
      revealing = false;
      splitAndObserve(targets);
    });
    return;
  }
  splitAndObserve([]);
}
function splitAndObserve(skip) {
  root.classList.remove("entering");
  if (reduceMotion()) return;
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("rw-in");
      observer.unobserve(entry.target);
    });
  });
  document.querySelectorAll("#main .reveal, #main h1, #main h2:not(.sr-only), #main .lead").forEach(function (element) {
    const staticHeading = element.closest(".apply-stage, .stack-item") || skip.includes(element);
    if (staticHeading && !element.matches("h1,h2")) return;
    if (element.matches("h1,h2,.lead")) {
      var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      var nodes = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest("button, .sr-only, [aria-hidden=true]")) nodes.push(walker.currentNode);
      }
      var index = 0;
      nodes.forEach(function (node) {
        node.replaceWith(...node.data.split(/(\s+)/).map(function (word) {
          if (!word.trim()) return word;
          var span = document.createElement("span");
          span.className = "rw";
          span.textContent = word;
          span.style.setProperty("--i", Math.min(index++, 12));
          return span;
        }));
      });
    }
    if (staticHeading) return;
    element.classList.add("rw-ready");
    // Start what is already on screen now: waiting for the observer costs one more frame before the entrance.
    var box = element.getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight) element.classList.add("rw-in");
    else observer.observe(element);
  });
}
function enterPage() {
  if (document.prerendering) return;
  document.fonts.load("800 1em Bricolage").then(revealPage, revealPage);
  setTimeout(revealPage, 200);
}
addEventListener("pagereveal", enterPage);
addEventListener("pageshow", enterPage);
document.addEventListener("prerenderingchange", enterPage);
enterPage();

const doors = document.querySelectorAll(".door-grid > .door");
if (doors.length) {
  const drift = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle("in-view", entry.isIntersecting);
  });
  doors.forEach(door => drift.observe(door));
}

const footerMark = document.querySelector(".foot h2");
if (footerMark) {
  const word = footerMark.textContent;
  footerMark.setAttribute("aria-label", word);
  footerMark.replaceChildren(...Array.from(word, (letter, index) => {
    const span = document.createElement("span");
    span.setAttribute("aria-hidden", "true");
    span.style.setProperty("--j", index);
    span.textContent = letter;
    return span;
  }));
}

var navShell = document.querySelector(".nav-shell");
if (navShell) {
  function onScrollNav() { navShell.classList.toggle("scrolled", window.scrollY > 36); }
  onScrollNav();
  addEventListener("scroll", onScrollNav, { passive: true });
  if ("ResizeObserver" in window) {
    new ResizeObserver(function () {
      root.style.setProperty("--nav-offset", (Math.ceil(navShell.getBoundingClientRect().bottom) + 12) + "px");
    }).observe(navShell);
  }
}

/* Cohort 2026 Case Study Toggle */
function initCohortToggle(){
var controls=document.querySelectorAll("[data-case]"),panels=document.querySelectorAll(".case-panel");
if(!controls.length||!panels.length)return;
var switcher = document.querySelector(".case-switch");
var stage = document.querySelector(".case-stage");
function show(k,scroll,writeHash){
panels.forEach(function(p){p.hidden=p.id!==k});
controls.forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.case===k))});
if(writeHash&&history.replaceState)history.replaceState(null,"","#"+k);
if (scroll && stage) stage.scrollIntoView({ behavior: reduceMotion() ? "auto" : "smooth" });
}
controls.forEach(function (button) {
  button.addEventListener("click", function () {
    var fromCard = button.classList.contains("project-card");
    var activePanel = stage?.querySelector(".case-panel:not([hidden])");
    var switchingBelowStart = !fromCard && switcher && activePanel &&
      activePanel.id !== button.dataset.case &&
      activePanel.getBoundingClientRect().top < switcher.getBoundingClientRect().bottom;
    show(button.dataset.case, fromCard || switchingBelowStart, true);
    if (fromCard && switcher) {
      var active = switcher.querySelector('button[aria-pressed="true"]');
      if (active) active.focus({ preventScroll: true });
    }
  });
});
addEventListener("hashchange", function () {
  var key = location.hash.slice(1);
  if (key !== "sawa" && key !== "timekeeper") return;
  show(key, false, false);
  document.getElementById(key).scrollIntoView();
});
var h=(location.hash||"").slice(1);
show(h==="sawa"?"sawa":"timekeeper",false,false);
}
initCohortToggle();

/* People carousel & hover popover */
function initPeopleCarousel(){
var track=document.getElementById("peopleTrack"),pop=document.getElementById("personPop");
if(!track)return;
var people=[
{n:"Dr Michael Moneypenny",r:"CIME programme lead. He helped convene the clinical learning environment and guide the cohort’s collaboration.",i:"images/site/dr-michael.webp"},
{n:"Dr Raana",r:"Clinical consultant. She brought clinical perspective into team discussions and prototype review.",i:"images/site/dr-raana.webp"},
{n:"Dr Susan Wamithi",r:"Clinical consultant. She supported the cohort’s understanding of people, care contexts and responsible design.",i:"images/site/dr-susan.webp"},
{n:"Austin Muchiri",r:"Project organizer at CIME. He coordinated the people, spaces and practical details that kept the cohort moving.",i:"images/site/austin-muchiri.webp"},
{n:"Jaki Mathaga",r:"Parent and Hackcessible mentor. She brought a parent’s perspective into the room and mentored teams as they tested their ideas.",i:"images/site/jaki-mathaga.webp"},
{n:"Kayuyu Mwaura",r:"Software developer and Hackcessible mentor. She supported teams as they translated ideas into working software.",i:"images/site/kayuyu-mwaura.webp"},
{n:"Stacy Awinja",r:"Biomedical engineer and Hackcessible mentor. She supported teams across clinical context, engineering decisions and prototyping.",i:"images/site/stacy-awinja.webp"},
{n:"Melissa Kimari",r:"TimeKeeper student lead. She helped guide the team from observation through prototype learning.",i:"images/site/melissa-kimari.webp"},
{n:"Munene Mwaniki",r:"Sawa student lead. He helped connect the team’s software and device work into one prototype system.",i:"images/site/munene-mwaniki.webp"}
];
function cards(hidden){
return people.map(function(p,i){return '<button class="person-card" type="button" aria-description="'+p.r+'" data-i="'+i+'"'+(hidden?' aria-hidden="true" tabindex="-1"':'')+'><img src="'+encodeURI(p.i)+'" alt="" width="480" height="560" loading="lazy"><span><strong>'+p.n+'</strong></span></button>'}).join("");
}
if(!track.children.length){
track.innerHTML='<div class="people-set">'+cards(false)+'</div><div class="people-set" aria-hidden="true">'+cards(true)+'</div>';
}
/* Mobile gets a sticky stack instead of the marquee: there is no hover on a
   phone, so a card that carries its own name and role and settles under the
   nav as you scroll beats a strip that has to be tapped to be read. Built from
   the same list, so there is one place to edit a person. */
var stack=document.getElementById("peopleStack");
if(stack&&!stack.children.length){
stack.innerHTML=people.map(function(p,i){
/* The first card is the mobile LCP element: load it eagerly and early. */
var load=i===0?'fetchpriority="high"':'loading="lazy" decoding="async"';
return '<li class="stack-item" style="--i:'+i+'"><article class="stack-card"><img src="'+encodeURI(p.i)+'" alt="" width="480" height="560" '+load+'><div><h2>'+p.n+'</h2><p>'+p.r+'</p></div></article></li>'
}).join("");
}
if(!pop)return;
var img=document.getElementById("popImage"),name=document.getElementById("popName"),role=document.getElementById("popRole");
var current=null,downBefore=null,raf=0;
function fill(card){var p=people[+card.dataset.i];if(!p)return;if(img){img.src=encodeURI(p.i);img.alt=p.n}if(name)name.textContent=p.n;if(role)role.textContent=p.r}
/* Sit the card's popover against the card: centred on it, above where there is
   room under the floating nav, below otherwise, and always inside the viewport. */
function place(card){var r=card.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight,gap=14,edge=12,navFloor=96;
var cx=Math.min(Math.max(r.left+r.width/2,edge+pw/2),innerWidth-edge-pw/2);
var below=false,top=r.top-ph-gap;
if(top<navFloor){below=true;top=r.bottom+gap}
if(below&&top+ph>innerHeight-edge)top=Math.min(Math.max(navFloor,r.top+gap),Math.max(navFloor,innerHeight-ph-edge));
pop.classList.toggle("below",below);
pop.style.translate=cx+"px "+top+"px"}
function show(card){fill(card);track.classList.add("paused");pop.classList.add("show");pop.setAttribute("aria-hidden","false");current=card;place(card)}
function close(){if(raf){cancelAnimationFrame(raf);raf=0}track.classList.remove("paused");pop.classList.remove("show");pop.setAttribute("aria-hidden","true");current=null}
/* The track runs on the compositor, so it keeps sliding for a beat after the
   main thread pauses it. Follow the card the pointer entered — do NOT re-read
   whatever has since slid under the cursor. Chrome recomputes :hover only on
   real input, so the card the reader sees enlarged stays the one they entered;
   re-reading the hit test each frame named the next card along instead.
   Only the position is refreshed, so the popover stays glued while it settles. */
function follow(){if(!current){raf=0;return}
place(current);
raf=requestAnimationFrame(follow)}

if(!track.dataset.bound){
track.dataset.bound="true";
/* Branch on the pointer that is actually being used, not on a media query: a
   touchscreen laptop reports both, and a mouse-only branch leaves phones with
   no way in at all. A mouse hovers; touch and pen tap. */
track.addEventListener("pointerover",function(e){if(e.pointerType&&e.pointerType!=="mouse")return;
var b=e.target.closest(".person-card");if(!b)return;
if(b!==current)show(b);
if(!raf)raf=requestAnimationFrame(follow)});
track.addEventListener("pointerleave",function(e){if(e.pointerType&&e.pointerType!=="mouse")return;close()});
/* Tapping a card also focuses it, and focusin opens the popover — so a naive
   toggle would read its own focus-open as "already open" and shut it again,
   making the first tap look dead. Compare against the state before the tap. */
track.addEventListener("pointerdown",function(e){if(e.pointerType!=="mouse")downBefore=current});
track.addEventListener("click",function(e){if(e.pointerType==="mouse")return;
var b=e.target.closest(".person-card");if(!b)return;
e.preventDefault();
if(downBefore===b)close();else show(b);
downBefore=null});
document.addEventListener("click",function(e){if(current&&!e.target.closest(".person-card")&&!e.target.closest(".person-pop"))close()});
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && current) close();
});
track.addEventListener("focusin",function(e){var b=e.target.closest(".person-card");if(b&&b!==current)show(b)});
track.addEventListener("focusout",function(e){var b=e.target.closest(".person-card");if(b&&!b.contains(e.relatedTarget))close()});
/* Keep the popover glued while the page moves — tapping a card focuses it,
   which can scroll it into view, and closing on that made the first tap look
   like it did nothing. Dismiss only once the card itself has left. */
addEventListener("scroll",function(){if(!current)return;
var r=current.getBoundingClientRect();
if(r.bottom<80||r.top>innerHeight-40)close();else place(current)},{passive:true});
addEventListener("resize",close);
}
}
initPeopleCarousel();
})();
