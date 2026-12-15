# Round 2 motion studies · 15 December 2026

Keep the site's type, colours and real links. Give the click immediate feedback, let the opaque surface hide the document swap, then let the incoming heading take attention. The old Home → Cohorts sheet shows the entire heading on its first visible frame. Home → Apply also exposes both pages through the root fade.

Run `node server.cjs` in `D:/T3Code/tmp/hackcessible-polish/round2/prototypes/` and open [the six studies](http://127.0.0.1:8181/). These are isolated experiments. The recipes below adapt them to the site. All timings are design choices. The Awwwards links are visual references, not measurements of those sites.

## Shared curves

Keep the existing pill, word and original veil curves. Add the quick-start drawer and symmetric drift curves. Use the site preference as well as the OS setting. Keep keyboard focus rings and hit areas intact.


~~~css
:root {
  --ease-out:cubic-bezier(.16,1,.3,1);       /* existing: entrances, pill, hover settle */
  --ease-in-out:cubic-bezier(.76,0,.24,1);   /* existing: da5b210 veil reveal */
  --ease-word:cubic-bezier(.2,.75,.25,1);    /* existing: word-in, nav condense */
  --ease-drawer:cubic-bezier(.32,.72,0,1);   /* new: veil cover, moves on the first frame */
  --ease-sine:cubic-bezier(.37,0,.63,1);     /* new: idle float */
  --dur-press:140ms;--dur-hover:220ms;--dur-roll:320ms;
  --dur-veil-cover:320ms;--dur-veil-reveal:560ms;--dur-condense:360ms;
}
~~~


## 1 · Carry the destination across the swap

[Cuberto, Site of the Day](https://www.awwwards.com/sites/cuberto) lists an interactive transition. [Keny Zachelin, nominee](https://www.awwwards.com/sites/keny-zachelin-portfolio-2026) separates its main and project transitions. Use a single branded layer here. The actual gradient, title and upward path come from `da5b210`, including the route names in `site.js` and the veil rules in `styles.css`.

* **Click.** Show the bottom 2% on the first painted frame. Move the rest up over 320 ms. The title rises 28 px over 260 ms and fades in over 200 ms, both starting at 60 ms. Move one active pill to its destination during the cover. Preserve the actual aria-current until the browser changes documents.
* **Handoff.** Wait for the root pseudo-element's transform end. The 400 ms fallback covers missing transition events. Freeze fully covered until navigation wins. A second eligible click changes the destination and reuses the running cover. An arrival interrupted by another click reverses from its current transform. Keep the speculation rules. Avoid a second root fade by skipping the cross-document View Transition only on covered routes or reduced motion. Leave the theme circle alone.
* **Arrival.** Match the outgoing frame before first paint. After two animation frames, slide the surface upward for 560 ms. Lift the title 40 px over 480 ms and fade it over 280 ms. Release the words 380 ms into that reveal, as the upper heading clears. A 200 ms start spent most of the entrance behind the surface. Keep each word's .42em rise, .96 → 1 scale and 550 ms fade, staggered 38 ms with a 12-step cap. Back, Forward, reload and direct visits do not consume a replayable animation.
* **Storage.** Transfer only a path and timestamp. With blocked storage, keep native navigation. Do not use a referrer as proof of a covered exit.

### Head script

Place this inside `theme.js` after `restoreSettings()` has run, before first paint. Keep the existing `reduceMotion()`. A prerender has a separate session-storage view until activation. Read the flag on activation there. A head listener can catch pagereveal even if the body script has yet to execute.


~~~js
(function () {
  var root = document.documentElement;

  var titles = window.hkRouteTitles = {
    "/":"Hackcessible", "/index.html":"Hackcessible", "/groups.html":"Cohort 2026",
    "/cohorts.html":"Cohort 2026", "/people.html":"People", "/contact.html":"Two ways in.",
    "/apply.html":"Cohort 2027", "/accessibility.html":"Accessibility"
  };
  var REVEAL_MS = 560, revealTimer = 0;
  root.dataset.veilTitle = titles[location.pathname] || document.title;

  /* Start covered only when this site's exit veil sent us here (flag written at the click).
     Back/Forward and reload never start covered. */
  function arrive() {
    var note = null;
    try { note = JSON.parse(sessionStorage.getItem("hk-veil") || "null"); sessionStorage.removeItem("hk-veil"); } catch (e) {}
    var act = window.navigation && navigation.activation;
    var traverse = act && (act.navigationType === "traverse" || act.navigationType === "reload");
    if (!reduceMotion() && note && note.to === location.pathname && Date.now() - note.t < 60000 && !traverse) root.dataset.veil = "covered";
  }
  function reveal() {
    if (root.dataset.veil !== "covered") return;
    /* Two frames: the covered frame paints first, then the transition has a start value. */
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      if (root.dataset.veil !== "covered") return;
      root.dataset.waitWords = "";
      root.dataset.veil = "reveal";
      setTimeout(function () { delete root.dataset.waitWords; }, 380);
      clearTimeout(revealTimer);
      revealTimer = setTimeout(function () { if (root.dataset.veil === "reveal") delete root.dataset.veil; }, REVEAL_MS + 40);
    }); });
  }
  /* A prerendered page ran this before the click: decide again at activation. */
  if (document.prerendering) document.addEventListener("prerenderingchange", function () { arrive(); reveal(); }, { once: true });
  else arrive();

  addEventListener("pagereveal", function (e) {
    /* The veil is the transition: drop the root cross-fade so covered meets covered. */
    if ((reduceMotion() || root.dataset.veil === "covered") && e.viewTransition) e.viewTransition.skipTransition();
    reveal();
  });
  addEventListener("pageshow", function (e) {
    /* bfcache restore of a page that left covered: clear it at once, no animation. */
    if (e.persisted) { clearTimeout(revealTimer); delete root.dataset.veil; delete root.dataset.waitWords; }
    reveal(); /* browsers without pagereveal */
  });
})();
~~~


### Exit and navigation

In `site.js`, after the nav is mounted and reduceMotion is in scope, add the following. Close the mobile menu on an eligible click using the existing toggle before starting the cover. The pill uses local offsets so a scaled parent does not distort its coordinates. Apply keeps its blue button and has no dark pill. Avoid a second pending style. Restore layout instantly on pageshow. Keep a route allowlist so documents, forms, downloads, fragments and modified clicks keep browser behaviour.


~~~js
(function () {
  var root = document.documentElement;

  var titles = window.hkRouteTitles;
  var COVER_MS = 320;
  var links = document.querySelector(".nav-links");
  if (!links || !titles) return;
  links.insertAdjacentHTML("afterbegin", '<span class="nav-hover" aria-hidden="true"></span><span class="nav-pill" aria-hidden="true"></span>');
  var pill = links.querySelector(".nav-pill"), hover = links.querySelector(".nav-hover");
  var leaving = null, leaveTimer = 0;

  function place(el, link, instant) {
    el.hidden = !link;
    if (!link) return;
    if (instant) el.classList.add("no-anim");
    el.style.width = link.offsetWidth + "px";
    el.style.transform = "translateX(" + link.offsetLeft + "px)";
    if (instant) { el.offsetWidth; el.classList.remove("no-anim"); }
  }
  function current() { return links.querySelector('[aria-current="page"]'); }
  function linkFor(path) { return [].find.call(links.querySelectorAll(".nav-link"), function (a) { return new URL(a.href).pathname === path; }); }
  place(pill, current(), true);
  new ResizeObserver(() => { if (!leaving) place(pill,current(),true); }).observe(links);
  links.addEventListener("pointerover", function (e) { var a = e.target.closest(".nav-link"); if (!a || leaving) return; place(hover, a, !links.classList.contains("hovering")); links.classList.add("hovering"); });
  links.addEventListener("pointerleave", function () { links.classList.remove("hovering"); });

  /* ---- exit ---- */
  document.addEventListener("click", function (e) {
    if (reduceMotion() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var url = new URL(a.href, location.href);
    if (url.hash || url.origin !== location.origin || url.pathname === location.pathname || !/(\.html|\/)$/.test(url.pathname)) return;
    if (!Object.hasOwn(titles,url.pathname)) return;
    try { sessionStorage.setItem("hk-veil", JSON.stringify({to:url.pathname,t:Date.now()})); }
    catch { return; }
    e.preventDefault();
    leave(url);
  });
  function leave(url) {
    leaving = url;
    root.dataset.veilTitle = titles[url.pathname] || "Hackcessible";
    var alreadyCovered = root.dataset.veil === "covered" && leaveTimer;
    root.dataset.veil = "cover";                 /* a transition: retargets from wherever the veil is */
    links.classList.remove("hovering");          /* one pill only: no grey "pending" state */
    var dest = linkFor(url.pathname === "/" ? "/index.html" : url.pathname);
    links.classList.add("moving");
    links.querySelectorAll(".nav-link").forEach(a => a.classList.toggle("destination", a === dest));
    place(pill, dest);
    /* Navigate once the veil has fully covered (so the old document's last frame is the
       covered one), at most 400 ms after the click. A second click retargets; it never
       restarts the wait. */
    if (alreadyCovered) return go();
    if (leaveTimer) return;
    leaveTimer = setTimeout(go, COVER_MS + 80);
    root.addEventListener("transitionend", onCovered);
  }
  function onCovered(e) { if (e.target === root && e.pseudoElement === "::before" && e.propertyName === "transform" && root.dataset.veil === "cover") go(); }
  function go() {
    clearTimeout(leaveTimer); root.removeEventListener("transitionend", onCovered);
    if (leaving) { root.dataset.veil = "covered"; location.href = leaving.href; }
  }
  /* Old side of a cross-document view transition: the veil already hides the swap. */
  addEventListener("pageswap", function (e) { if (leaving && e.viewTransition) e.viewTransition.skipTransition(); });
  /* bfcache restore: theme.js clears the veil; here reset the exit state and the pill. */
  addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    root.removeEventListener("transitionend", onCovered);
    clearTimeout(leaveTimer); leaveTimer = 0; leaving = null;
    links.classList.remove("moving");
    place(pill, current(), true);
  });

})();
~~~


### Styles and the existing split

Append the following after the current rules. Keep `@view-transition`, the named nav and footer snapshots, and theme selectors. Use the existing `splitAndObserve` walker. Replace its inline animationDelay assignment with `span.style.setProperty("--i", Math.min(index++, 12))`. Keep `enterPage` gated on prerender activation. Suppress the delayed fallback rise while covered so shownByFallback does not skip a heading the visitor could never see. Use backwards fill to let hover take over opacity after the animation.


~~~css
/* Route veil: two pseudo-elements on <html>, so it can paint on the first frame
   of the new document with no DOM. Sits under the nav (z 50) so the nav and its
   pill stay visible and stable for the whole change. */
html::before,html::after{position:fixed;z-index:49;pointer-events:none;visibility:hidden}
html::before{content:"";inset:0;background:linear-gradient(135deg,#1b35b4,#0b0f19);transform:translateY(98%)}
html::after{
  content:attr(data-veil-title) / "";  /* alt text "" keeps the title out of the accessibility tree */
  inset:0;display:grid;place-items:center;padding:0 24px;text-align:center;color:#fff;
  font:800 clamp(44px,9vw,120px)/.9 var(--font-display);letter-spacing:-.06em;
  opacity:0;transform:translateY(28px)
}
html[data-veil]::before,html[data-veil]::after{visibility:visible}
/* Exit: starts on the click frame. ease-drawer moves ~20% in the first 50 ms. */
html[data-veil=cover]::before{transform:none;transition:transform var(--dur-veil-cover) var(--ease-drawer)}
html[data-veil=cover]::after{opacity:1;transform:none;transition:opacity 200ms ease 60ms,transform 260ms var(--ease-out) 60ms}
/* Arrival: the first frame of the new page matches the last frame of the old one. */
html[data-veil=covered]::before{transform:none}
html[data-veil=covered]::after{opacity:1;transform:none}
/* Reveal: the veil keeps travelling up, the title lifts and fades a beat earlier. */
html[data-veil=reveal]::before{transform:translateY(-100%);transition:transform var(--dur-veil-reveal) var(--ease-in-out)}
html[data-veil=reveal]::after{opacity:0;transform:translateY(-40px);transition:transform 480ms var(--ease-in-out),opacity 280ms ease}
/* Words wait under the veil, then start 380 ms into the reveal so they play in view. */
html[data-veil=covered] .rw, html[data-wait-words] .rw{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){html::before,html::after{display:none}}


[data-motion]::before,[data-motion]::after{display:none}
[data-veil].entering #main :is(h1,.reveal,.lead){animation:none}
@media(prefers-reduced-motion:no-preference){
  .rw-in > .rw,.rw-in .hl .rw{
    animation:word-in 550ms var(--ease-word) backwards;
    animation-delay:calc(var(--i,0)*38ms)
  }
}
@media(min-width:761px){
  .nav-links{isolation:isolate}
  .nav .nav-links.moving .nav-link[aria-current=page]:not(.destination){color:var(--ink)}
  .nav .nav-link:is(:hover,:active,[aria-current=page]){background:transparent;color:var(--ink)}
  .nav .nav-links:not(.moving) .nav-link[aria-current=page],.nav .nav-links.moving .nav-link.destination{color:var(--paper)}
.nav-pill,.nav-hover{position:absolute;z-index:-1;left:0;top:0;height:44px;border-radius:999px;pointer-events:none}
.nav-pill{background:var(--ink);transition:transform var(--dur-veil-cover) var(--ease-out),width var(--dur-veil-cover) var(--ease-out)}
.nav-hover{background:color-mix(in srgb,var(--ink) 10%,transparent);opacity:0;transition:transform .42s var(--ease-out),width .42s var(--ease-out),opacity .2s ease}
.nav-links.hovering .nav-hover{opacity:1}
.nav-pill.no-anim,.nav-hover.no-anim{transition:none}

}
@media(max-width:760px){.nav-pill,.nav-hover{display:none}}
@media(prefers-reduced-motion:reduce){.nav-pill,.nav-hover{transition:none}}
~~~


### Quick check

[Home → Cohorts contact sheet](D:/T3Code/tmp/hackcessible-polish/round2/prototypes/captures/1-transition/handoff-sheet.png) uses Edge at 1440 × 900, a 250 ms hover and a script-triggered click. The first changed tile shows the bottom blue edge. The title stays on a solid gradient through the swap. The heading words visibly fade and rise as it clears. The sheet samples every 40 ms and can repeat the previous frame. It cannot prove the exact first physical display refresh. GPU-enabled headless capture stalled during the exit on this machine. The saved check uses `--disable-gpu`. Keep a hardware-accelerated recording in the full verification pass.

`node smoke.cjs` exercised Back, Forward and reduced motion. Neither history destination retained the veil. The reduced-motion destination had zero split words. This does not establish an actual bfcache hit. DevTools reported PrerenderingDisabledByDevTools. Running `node activation.cjs` outside DevTools confirmed an activated prerender with the veil covered. Mobile, cold cache and 3G remain for the recording pass.

## 2 · Emphasise one headline word

[makemepulse, Site of the Day](https://www.awwwards.com/sites/makemepulse) uses pointer-driven emphasis in its image trail. Borrow the local response and leave the type stationary. Only the hovered heading changes. Moving into whitespace restores every word. CSS retargets opacity over 160 ms without stagger. Skip focus, coarse pointers, high contrast and reduced motion.

Reuse the existing .rw spans including those under .hl. For visible headings skipped by the entrance walker, run the same text-node split once without adding .rw-in. Exclude .sr-only, controls and the footer. Keep spaces as text nodes and preserve link markup.


~~~css
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
  :root:not([data-motion],[data-contrast]) #main :is(h1,h2) .rw { transition:opacity 160ms var(--ease-word) }
  :root:not([data-motion],[data-contrast]) #main :is(h1,h2):not(:focus-within):has(.rw:hover) .rw:not(:hover) { opacity:.42 }
}
~~~


## 3 · Lift the CTA and send its arrow ahead

[Hello Monday, Site of the Day](https://www.awwwards.com/sites/hello-monday) showcases small local interactions. [Dennis Snellenberg, Site of the Day](https://www.awwwards.com/sites/dennis-snellenberg) provides the navigation reference. Keep the label readable throughout. Lift Apply, ordinary buttons and door labels 2 px in 220 ms. Move an existing arrow 3 px right and diagonal arrows 2 px up in parallel. Press to +1 px in 100 ms. Release from the current value. No stagger or pointer tracking.

Replace the two old .apply-cta and .btn hover/active transform rules to avoid doubling the lift. Run this after mounting the nav and footer. Keep the arrow wrapper already hidden on mobile. Text-only submit buttons need no extra glyph. Reduced motion keeps colour and focus feedback.


~~~css
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
  :root:not([data-motion]) :is(.apply-cta,.btn,.door b){
    transition:translate 220ms var(--ease-out),background-color 180ms ease;
  }
  .door b{display:inline-block}
  :root:not([data-motion]) :is(.apply-cta,.btn):enabled:hover,
  :root:not([data-motion]) a:is(.apply-cta,.btn):hover,
  :root:not([data-motion]) .door:hover b{translate:0 -2px}
  :root:not([data-motion]) :is(.apply-cta,.btn,.door) .cta-arrow{
    display:inline-block;transition:translate 220ms var(--ease-out)
  }
  :root:not([data-motion]) :is(.apply-cta,.btn,.door):hover .cta-arrow{translate:3px var(--dy,0px)}
  :root:not([data-motion]) :is(.apply-cta,.btn):not(:disabled):active,
  :root:not([data-motion]) .door:hover:active b{translate:0 1px;transition-duration:100ms}
}
@media(max-width:760px){:root .nav .nav-apply .cta-arrow{display:none}}
~~~



~~~js
for(const el of document.querySelectorAll('.apply-cta,.btn,.door b')){
 const tail=el.lastElementChild?.matches('[aria-hidden=true]') ? el.lastElementChild : el;
 const node=tail.lastChild;
 if(node?.nodeType!==3 || tail.classList.contains('cta-arrow')) continue;
 const m=node.data.match(/([↗→])\s*$/u);
 if(!m) continue;
 const arrow=document.createElement('i');
 arrow.className='cta-arrow'; arrow.setAttribute('aria-hidden','true');
 arrow.style.fontStyle='normal'; arrow.textContent=m[1];
 if(m[1]==='↗') arrow.style.setProperty('--dy','-2px');
 node.data=node.data.slice(0,m.index); tail.append(arrow);
}
~~~


## 4 · Drift between interactions

[Lusion v3, Site of the Day](https://www.awwwards.com/sites/lusion-v3) lists a reactive cursor and scroll animation. Use a much smaller movement on the existing colour blocks. Each rises 4 px in 3.2 s and returns in 3.2 s. Offset the phases by 0, 2.1 and 4.2 s. Pause at the current position on hover, focus or leaving the viewport. Resume in place. Keep the existing 350 ms transform lift, border, spotlight and shadow. Reduced motion removes both drift and lift.

Keep the outer .wrap as the width boundary. Remove .reveal from the three door anchors so the existing .reveal.rw-in shorthand cannot replace drift or pin transform. Keep the section kicker entrance. The independent translate property composes with hover transform.


~~~css
.door-grid{width:100%;max-width:none;margin-inline:0;gap:clamp(16px,2vw,24px)}
@keyframes door-drift{from{translate:0 0}to{translate:0 -4px}}
@media(prefers-reduced-motion:no-preference){
  :root:not([data-motion]) .door-grid>.door{
    animation:door-drift 3200ms var(--ease-sine) var(--phase,0ms) infinite alternate paused;
  }
  .door:nth-child(2){--phase:-2100ms}
  .door:nth-child(3){--phase:-4200ms}
  :root:not([data-motion]) .door-grid>.door.in-view:not(:hover,:focus-within){animation-play-state:running}
}
@media(prefers-reduced-motion:reduce){.door-grid>.door:hover{transform:none}}
[data-motion] .door-grid>.door:hover{transform:none}
~~~



~~~js
const drift=new IntersectionObserver(entries=>{
 for(const e of entries) e.target.classList.toggle('in-view',e.isIntersecting);
});
document.querySelectorAll('.door-grid>.door').forEach(a=>drift.observe(a));
~~~


## 5 · Colour the footer wordmark

[Four Forty, nominee](https://www.awwwards.com/sites/four-forty) documents a mark forming in stages. Use colour alone. Keep the accessible heading name and original inline letter spacing. Cycle the five chromatic fills from logo.svg in order, leaving the grey ground out. Start letters 20 ms apart. Each settles in 140 ms, so the last lands at 360 ms. Leaving cancels pending delays and returns all letters together over 140 ms. Reduced motion applies the palette instantly. High contrast keeps the normal text colour.

Run after the footer mount. Some unmodified logo colours have low contrast on paper. For production, preserve the solid readable word underneath a decorative colour treatment or use contrast-adjusted variants if the contrast check fails.


~~~css
.foot h2.wave{width:fit-content}
@media(hover:hover) and (pointer:fine){
  :root:not([data-contrast]) .foot h2.wave:hover>span{color:var(--logo)}
}
@media(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
  :root:not([data-motion]) .foot h2.wave>span{transition:color 140ms ease}
  :root:not([data-motion]) .foot h2.wave:hover>span{transition-delay:calc(var(--j)*20ms)}
}
~~~



~~~js
const mark=document.querySelector('.foot h2');
if(mark && !mark.classList.contains('wave')){
 const palette=['#232c65','#ce2028','#f89938','#f8c018','#1b8943'];
 const word=mark.textContent.trim();
 mark.classList.add('wave'); mark.setAttribute('aria-label',word);
 mark.replaceChildren(...Array.from(word,(letter,j)=>{
   const s=document.createElement('span'); s.setAttribute('aria-hidden','true');
   s.style.setProperty('--logo',palette[j%palette.length]); s.style.setProperty('--j',j);
   s.textContent=letter; return s;
 }));
}
~~~


## 6 · Make the condense visible

[Dennis Snellenberg, Site of the Day](https://www.awwwards.com/sites/dennis-snellenberg) and [Keny Zachelin, nominee](https://www.awwwards.com/sites/keny-zachelin-portfolio-2026) both document dedicated navigation studies. Preserve the fixed shell and its space. Widen the resting bar up to 1080 px on wide screens. Crossing the existing 36 px threshold scales it from the top centre to .90 over 360 ms. At 761–1059 px keep .94. Keep mobile and reduced motion stationary. Reversing scroll retargets the transition immediately. No stagger.

Keep onScrollNav and the shell ResizeObserver unchanged. Replace the old desktop .scrolled transform rule and nav transition with these rules. Leave the 54 px resting height alone. Only transform and shadow change while scrolling. Verify controls still fit with enlarged text before enabling the wider breakpoint.


~~~css
@media(min-width:1060px){
  .nav-shell .nav{width:min(1080px,calc(100% - 32px));justify-content:space-between}
}
@media(min-width:761px) and (prefers-reduced-motion:no-preference){
  :root:not([data-motion]) .nav-shell .nav{transform-origin:50% 0;transition:transform 360ms var(--ease-word),box-shadow 200ms ease}
  :root:not([data-motion]) .nav-shell.scrolled .nav{transform:scale(.94)}
}
@media(min-width:1060px) and (prefers-reduced-motion:no-preference){
  :root:not([data-motion]) .nav-shell.scrolled .nav{transform:scale(.90)}
}
~~~

