(function(){
var root = document.documentElement;
const address = "info@hackcessible.co.ke";
const mailto = "mailto:" + address;
window.hkContact = { address, mailto };

var foot=document.getElementById("site-footer");if(foot)foot.innerHTML='<footer class="foot-wrap"><div class="wrap foot"><div><h2>Hackcessible</h2><small>Student-led assistive technology exploration in Nairobi.</small></div><div><strong>Explore</strong><a href="/cohorts">Cohorts</a><a href="/people">People</a><a href="/contact">Contact</a><a href="/apply">Apply late for 2027</a><a href="/accessibility">Accessibility</a></div><div><strong>Contact</strong><a href="'+mailto+'">'+address+'</a><small>CIME · Aga Khan University<br>Nairobi, Kenya</small></div></div><div class="wrap foot-team"><a class="btn" href="/admin" rel="nofollow">Team admin</a></div></footer>';
/* Footer social links. Each opens in a new tab, which screen readers are told about;
   icons are decorative so the visible name is the accessible name. */
var socials=[
["https://www.linkedin.com/company/hackcessible-kenya/","LinkedIn","M5 2h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM6.4 10h2.7v8H6.4zM7.75 5.6a1.55 1.55 0 1 1 0 3.1a1.55 1.55 0 1 1 0-3.1zM11 10h2.6v1.1c.4-.7 1.3-1.3 2.6-1.3 2.2 0 2.9 1.4 2.9 3.4V18h-2.7v-4.3c0-1-.3-1.8-1.3-1.8s-1.4.8-1.4 1.8V18H11z"],
["https://www.instagram.com/hackcessiblekenya/","Instagram","M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6zM8.2 4A4.2 4.2 0 0 0 4 8.2v7.6A4.2 4.2 0 0 0 8.2 20h7.6a4.2 4.2 0 0 0 4.2-4.2V8.2A4.2 4.2 0 0 0 15.8 4zM12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM17.3 5.5a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4z"],
["https://www.tiktok.com/@hackcessiblekenya","TikTok","M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"]
];
var footBrand=document.querySelector("#site-footer .foot>div");
if(footBrand)footBrand.insertAdjacentHTML("beforeend",'<ul class="foot-social" aria-label="Social media">'+socials.map(function(s){return '<li><a class="social-'+s[1].toLowerCase()+'" href="'+s[0]+'" target="_blank" rel="noopener" aria-label="'+s[1]+' (opens in a new tab)"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">'+(s[1]==="Instagram"?'<defs><linearGradient id="footer-instagram-gradient" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#e06c0b"/><stop offset=".45" stop-color="#db2676"/><stop offset="1" stop-color="#833ab4"/></linearGradient></defs>':'')+'<path fill-rule="evenodd" d="'+s[2]+'"/></svg></a></li>'}).join("")+'</ul>');
var sourceIcons = new Map(socials.map(function (s) { return [s[1], s[2]]; }));
sourceIcons.set("WhatsApp", "M12 1a11 11 0 1 1-5.4 20.6L1 23l1.5-5.5A11 11 0 0 1 12 1zm0 2a9 9 0 0 0-7.4 14.1L3.8 20l3.1-.8A9 9 0 1 0 12 3zM8 6.8q1-.5 1.4.4l1 2.4q.2.5-1 1.6 1.1 2.2 3.8 3.4l1.3-1.5 3 1.4q.2 2.6-2.5 3-3.6 0-7.3-4.5Q5 9 8 6.8z");
document.querySelectorAll(".source-options input").forEach(function (input) {
  var icon = sourceIcons.get(input.value);
  if (icon) input.insertAdjacentHTML("afterend", '<svg class="source-'+input.value.toLowerCase()+'" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+icon+'"/></svg>');
});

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

function celebrateApply(link) {
  const box = link.getBoundingClientRect();
  const burst = document.createElement("span");
  burst.className = "apply-burst";
  burst.setAttribute("aria-hidden", "true");
  const colors = ["#ffd634", "#ff786d", "#8aa8ff", "#79dcaa"];
  for (let index = 0; index < 12; index++) {
    const ray = document.createElement("i");
    const angle = (index + .5) * Math.PI / 6;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const scale = index % 2 ? 15 : 25;
    ray.style.setProperty("--start-x", x * (box.width / 2 + 3) + "px");
    ray.style.setProperty("--start-y", y * (box.height / 2 + 3) + "px");
    ray.style.setProperty("--end-x", x * (box.width / 2 + scale) + "px");
    ray.style.setProperty("--end-y", y * (box.height / 2 + scale) + "px");
    ray.style.setProperty("--angle", angle + "rad");
    ray.style.setProperty("--spark", colors[index % colors.length]);
    ray.style.setProperty("--spark-delay", (index % 4) * -115 + "ms");
    burst.append(ray);
  }
  link.append(burst);
}

const topApply = document.querySelector(".nav-apply:not([aria-current=page])");
function clearSparks() {
  topApply?.querySelector(".apply-burst")?.remove();
}
topApply?.addEventListener("pointerenter", event => {
  if (!reduceMotion() && event.pointerType === "mouse") celebrateApply(topApply);
});
topApply?.addEventListener("pointerleave", clearSparks);

addEventListener("pagehide", clearSparks);

const menuLinks = document.getElementById("navLinks");
if (menuLinks) {
  const desktopNav = matchMedia("(min-width: 761px)");
  menuLinks.insertAdjacentHTML("afterbegin", '<span class="nav-hover" aria-hidden="true"></span>');
  const hover = menuLinks.querySelector(".nav-hover");
  menuLinks.addEventListener("pointerover", event => {
    const link = event.target.closest(".nav-link");
    if (!link || !desktopNav.matches || event.pointerType === "touch") return;
    const instant = !menuLinks.classList.contains("hovering");
    if (instant) hover.classList.add("no-anim");
    hover.style.width = link.offsetWidth + "px";
    hover.style.transform = "translateX(" + link.offsetLeft + "px)";
    if (instant) {
      hover.getBoundingClientRect();
      hover.classList.remove("no-anim");
    }
    menuLinks.classList.add("hovering");
  });
  menuLinks.addEventListener("pointerleave", () => menuLinks.classList.remove("hovering"));
}

const doors = document.querySelectorAll(".door-grid > .door");
if (doors.length && "IntersectionObserver" in window) {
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
