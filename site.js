(function(){
var root=document.documentElement,path=location.pathname.split("/").pop()||"index";if(path.indexOf(".html")<0)path+=".html";if(path==="groups.html")path="cohorts.html";
var mark='<span class="brand-mark" aria-hidden="true"><img src="/logo.svg" alt="" width="175" height="180"></span>';
var logo=mark+'<svg class="brand-word" viewBox="0 0 266 54" role="img" aria-label="Hackcessible"><text x="0" y="39" font-family="Jakarta,Arial" font-size="35" font-weight="800" letter-spacing="-2">Hackcessible</text></svg>';
var nav=[["index.html","Home"],["cohorts.html","Cohorts"],["people.html","People"],["contact.html","Contact"]],links=nav.map(function(n){return '<a class="nav-link" href="/'+n[0]+'"'+(n[0]===path?' aria-current="page"':'')+'>'+n[1]+'</a>'}).join("");
var themeButton = '<button class="theme-toggle" type="button" aria-label="Dark mode" aria-pressed="'+(root.dataset.theme==="dark")+'"><svg class="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2m20 0h-2M5 5l2 2m10 10 2 2M5 19l2-2M19 5l-2 2"/></svg><svg class="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14a9 9 0 1 1-11-11 7 7 0 0 0 11 11z"/></svg></button>';
var applyLink = '<a class="apply-cta nav-apply" href="/apply.html"'+(path==="apply.html"?' aria-current="page"':'')+'>Apply <span aria-hidden="true">↗</span></a>';
var mount = document.getElementById("site-nav");
if (mount) mount.innerHTML = '<a class="skip" href="#main">Skip to content</a><div class="nav-shell"><nav class="nav" aria-label="Primary"><a class="brand" href="/index.html" aria-label="Hackcessible home">'+logo+'</a><div class="nav-links" id="navLinks">'+links+'</div><div class="nav-actions">'+applyLink+themeButton+'<button class="menu-toggle" type="button" aria-label="Open menu" aria-controls="navLinks" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></nav></div><div class="nav-spacer"></div>';
var foot=document.getElementById("site-footer");if(foot)foot.innerHTML='<footer class="foot-wrap"><div class="wrap foot"><div><h2>Hackcessible</h2><small>Student-led assistive technology exploration in Nairobi.</small></div><div><strong>Explore</strong><a href="/cohorts.html">Cohorts</a><a href="/people.html">People</a><a href="/contact.html">Contact</a><a href="/apply.html">Apply for 2027</a></div><div><strong>Contact</strong><a href="mailto:nbi.cime@aku.edu">nbi.cime@aku.edu</a><small>CIME · Aga Khan University<br>Nairobi, Kenya</small></div></div></footer>';
/* Footer social links. Each opens in a new tab, which screen readers are told about;
   icons are decorative so the visible name is the accessible name. */
var socials=[
["https://www.linkedin.com/company/hackcessible-kenya/","LinkedIn","M5 2h14a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM6.4 10h2.7v8H6.4zM7.75 5.6a1.55 1.55 0 1 1 0 3.1a1.55 1.55 0 1 1 0-3.1zM11 10h2.6v1.1c.4-.7 1.3-1.3 2.6-1.3 2.2 0 2.9 1.4 2.9 3.4V18h-2.7v-4.3c0-1-.3-1.8-1.3-1.8s-1.4.8-1.4 1.8V18H11z"],
["https://www.instagram.com/hackcessiblekenya/","Instagram","M8 2h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6V8a6 6 0 0 1 6-6zM8.2 4A4.2 4.2 0 0 0 4 8.2v7.6A4.2 4.2 0 0 0 8.2 20h7.6a4.2 4.2 0 0 0 4.2-4.2V8.2A4.2 4.2 0 0 0 15.8 4zM12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10zM12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6zM17.3 5.5a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4z"],
["https://www.tiktok.com/@hackcessiblekenya","TikTok","M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"]
];
var footBrand=document.querySelector("#site-footer .foot>div");
if(footBrand)footBrand.insertAdjacentHTML("beforeend",'<strong class="foot-follow" id="footFollow">Follow us</strong><ul class="foot-social" aria-labelledby="footFollow">'+socials.map(function(s){return '<li><a class="social-'+s[1].toLowerCase()+'" href="'+s[0]+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">'+(s[1]==="Instagram"?'<defs><linearGradient id="footer-instagram-gradient" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#e06c0b"/><stop offset=".45" stop-color="#db2676"/><stop offset="1" stop-color="#833ab4"/></linearGradient></defs>':'')+'<path fill-rule="evenodd" d="'+s[2]+'"/></svg><span>'+s[1]+'</span><span class="sr-only"> (opens in a new tab)</span></a></li>'}).join("")+'</ul>');
var menu = document.querySelector(".menu-toggle");
var menuLinks = document.getElementById("navLinks");
var desktopNav = matchMedia("(min-width: 761px)");
function setMenu(open) {
  menuLinks.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
}
if (menu && menuLinks) {
  menu.addEventListener("click", function () { setMenu(menu.getAttribute("aria-expanded") !== "true"); });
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

var motion = matchMedia("(prefers-reduced-motion: reduce)");
var reduce = motion.matches;
motion.addEventListener("change", function () { reduce = motion.matches; });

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

function initFilm() {
  var opener = document.querySelector(".launch-film-link");
  var dialog = document.getElementById("programme-film");
  if (!opener || !dialog || typeof dialog.showModal !== "function") return;
  var video = dialog.querySelector("video");
  var startedOutside;
  opener.addEventListener("click", function (event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    video.currentTime = 0;
    video.play().catch(function () {});
  });
  dialog.addEventListener("pointerdown", function (event) {
    startedOutside = event.target === dialog && outsideDialog(event);
  });
  dialog.addEventListener("click", function (event) {
    if (startedOutside && event.target === dialog && outsideDialog(event)) dialog.close();
    startedOutside = false;
  });
  dialog.addEventListener("close", function () {
    video.pause();
    opener.focus({ preventScroll: true });
  });
  function outsideDialog(event) {
    var rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  }
}
initFilm();

/* Cohort 2026 Case Study Toggle */
function initCohortToggle(){
var controls=document.querySelectorAll("[data-case]"),panels=document.querySelectorAll(".case-panel");
if(!controls.length||!panels.length)return;
var ci=document.getElementById("caseSwitchIndicator");
var switcher = ci && ci.parentElement;
function syncCi() {
  if (!switcher) return;
  var active = switcher.querySelector('button[aria-pressed="true"]');
  if (!active) return;
  ci.style.width = active.offsetWidth + "px";
  ci.style.transform = "translateX(" + active.offsetLeft + "px)";
  switcher.classList.add("has-indicator");
}
function show(k,scroll,writeHash){
panels.forEach(function(p){p.hidden=p.id!==k});
controls.forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.case===k))});
syncCi();
if(writeHash&&history.replaceState)history.replaceState(null,"","#"+k);
if(scroll){var stage=document.querySelector(".case-stage");if(stage)stage.scrollIntoView({behavior:reduce?"auto":"smooth"})}
}
controls.forEach(function (button) {
  button.addEventListener("click", function () {
    var fromCard = button.classList.contains("project-card");
    show(button.dataset.case, fromCard, true);
    if (fromCard && switcher) {
      var active = switcher.querySelector('button[aria-pressed="true"]');
      if (active) active.focus({ preventScroll: true });
    }
  });
});
addEventListener("hashchange", function () {
  var key = location.hash.slice(1);
  if (key === "sawa" || key === "timekeeper") show(key, false, false);
});
var h=(location.hash||"").slice(1);
show(h==="sawa"?"sawa":"timekeeper",false,false);
requestAnimationFrame(syncCi);
if (switcher && "ResizeObserver" in window) new ResizeObserver(syncCi).observe(switcher);
}
initCohortToggle();

/* Contact Sponsor / Student Interest Toggle */
function initContactToggle(){
var buttons=document.querySelectorAll(".contact-switch button"),
panels={sponsor:document.getElementById("sponsor"),interest:document.getElementById("interest")},
panelWrap=document.querySelector(".contact-panels");
if(!buttons.length||!panels.sponsor||!panels.interest)return;
var switchTimer;
function show(mode, animate){
clearTimeout(switchTimer);
var apply=function(){
Object.keys(panels).forEach(function(k){if(panels[k])panels[k].hidden=(k!==mode)});
buttons.forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.mode===mode))});
if(animate&&history.replaceState&&location.hash!=="#"+mode)history.replaceState(null,"","#"+mode);
if(panelWrap)requestAnimationFrame(function(){panelWrap.classList.remove("is-switching")});
};
if(reduce||!animate||!panelWrap){apply();return}
panelWrap.classList.add("is-switching");
switchTimer=setTimeout(apply,160);
}
buttons.forEach(function(b){b.onclick=function(){show(b.dataset.mode,true)}});
var hash=(location.hash||"").replace("#","");
show(panels[hash]?hash:"sponsor");

var form=document.getElementById("interestForm");
if(form&&!form.dataset.bound){
form.dataset.bound="true";
form.onsubmit=function(e){
e.preventDefault();
var f=new FormData(form),lines=["Hello Hackcessible team,","","Please add me to the student interest list.","","Name: "+f.get("name"),"Email: "+f.get("email"),"Discipline: "+f.get("discipline"),"Institution: "+f.get("institution"),"Interest: "+f.get("message")];
location.href="mailto:nbi.cime@aku.edu?subject="+encodeURIComponent("Hackcessible student interest list")+"&body="+encodeURIComponent(lines.join("\n"));
};
}
}
initContactToggle();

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
return people.map(function(p,i){return '<button class="person-card" type="button" data-i="'+i+'"'+(hidden?' aria-hidden="true" tabindex="-1"':'')+'><img src="'+encodeURI(p.i)+'" alt="" width="480" height="560" loading="lazy"><span><strong>'+p.n+'</strong></span></button>'}).join("");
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
pop.style.left=cx+"px";
var below=false,top=r.top-ph-gap;
if(top<navFloor){below=true;top=r.bottom+gap}
if(below&&top+ph>innerHeight-edge)top=Math.min(Math.max(navFloor,r.top+gap),Math.max(navFloor,innerHeight-ph-edge));
pop.classList.toggle("below",below);
pop.style.top=top+"px"}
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
