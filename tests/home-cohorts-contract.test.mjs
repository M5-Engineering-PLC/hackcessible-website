import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('..', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('home leads with the cohort photo and invitation, leaving figures on Apply', async () => {
  const home = await read('index.html');
  assert.match(home, /class="home-hero"[\s\S]*?cohort-2026-1920\.webp[\s\S]*?<h1>Hackcessible<\/h1>.*still welcome to apply.*href="\/apply">Apply late for Cohort 2027/);
  assert.doesNotMatch(home, /cohort-invite/);
  assert.doesNotMatch(home, /Student places|In-person days/);
  const apply = await read('apply.html');
  assert.deepEqual([...apply.matchAll(/<dd>(\d+)<\/dd>/g)].map(match => match[1]), ['30', '5', '10', '3']);
});

test('hero opens on the photo, then offers the application video muted and on demand', async () => {
  const [home, js, styles] = await Promise.all([read('index.html'), read('hero-video.js'), read('styles.css')]);
  // Hidden and not downloaded until the script decides to play it; muted and inline or phones refuse to start it.
  assert.match(home, /class="hero-video"[^>]* hidden>/);
  const video = home.match(/<video[^>]*>/)[0];
  assert.match(video, /preload="none" playsinline muted/);
  assert.doesNotMatch(video, /autoplay|loop/);
  await Promise.all([...video.matchAll(/(?:src|poster)="\/([^"]+)"/g)].map(match => read(match[1])));
  // Sound, pause and close are real buttons, and the way back in is on the hero.
  for (const name of ['sound', 'play', 'close']) assert.match(home, new RegExp(`<button type="button" data-video="${name}"`));
  assert.match(home, /class="hero-watch" type="button" hidden>/);
  assert.match(js, /HERO_MS = 3000/);
  assert.match(js, /reduceMotion\(\) \|\| lightConnection\(\) \|\| seenAlready\(\)/);
  assert.match(styles, /\.hero-video \{ position: fixed; z-index: 45; height: 100vh; height: 100dvh/);
});

test('homepage Explore uses three compact, distinctly coloured cards on one row', async () => {
  const [home, styles] = await Promise.all([read('index.html'), read('styles.css')]);

  // Headline spans the content area (no forced break).
  assert.doesNotMatch(home, /Assistive technology<br>that fits real lives\./);

  // Three equal cards on a single row.
  assert.match(styles, /\.door-grid\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(styles, /\.door-cohorts,\.door-people,\.door-interest\{grid-column:auto;min-height:0/);

  // Each card a distinct colour.
  assert.match(styles, /\.door-cohorts\{background:var\(--blue\)/);
  assert.match(styles, /\.door-people\{background:var\(--coral\)/);
  assert.match(styles, /\.door-interest\{background:var\(--yellow\)/);

  // Text carousel reduced to 38px.
  assert.match(styles, /\.word-band\{[^}]*font-size:38px/);
});

test('Cohort 2026 pins both the TimeKeeper/Sawa pill and the left case header while copy scrolls', async () => {
  const [cohorts, styles] = await Promise.all([read('cohorts.html'), read('styles.css')]);

  assert.match(cohorts, /id="caseSwitchIndicator"/);
  // Toggle stays sticky, with a defined colour and bolder label.
  assert.match(styles, /\.case-switch\{[^}]*position:sticky/);
  assert.match(styles, /\.case-switch button\{[^}]*font-weight:800/);
  // Left header now pinned too (only the right-hand copy scrolls).
  assert.match(styles, /\.case-panel aside\{position:sticky/);
  // Moments cards: fluid two-up capped at 581px each (1182px row), 4:3, rounded edges.
  assert.match(styles, /\.moments\{[^}]*repeat\(2,minmax\(0,1fr\)\)[^}]*max-width:1182px/);
  assert.match(styles, /\.moments figure\{[^}]*max-width:581px/);
  assert.match(styles, /\.moments img\{[^}]*border-radius:24px/);
  // A fixed pixel height would beat aspect-ratio and square off the crop as the
  // column shrinks — that was the "photos not centred" bug. Keep it height:auto.
  assert.match(styles, /\.moments img\{[^}]*height:auto[^}]*aspect-ratio:4\/3/);
  assert.doesNotMatch(styles, /\.moments img\{[^}]*height:435\.75px/);
  // Per-photo framing hook.
  assert.match(styles, /\.moments img\{[^}]*object-position:var\(--focus/);
});

test('Contact offers sponsorship and sends students to Apply', async () => {
  const contact = await read('contact.html');
  assert.doesNotMatch(contact, /interestForm|contact-switch|student interest/i);
  assert.match(contact, /<h1>Sponsor a cohort<\/h1>/);
  assert.match(contact, /href="mailto:info@hackcessible\.co\.ke[^ "<>]*">Get in conversation/);
  assert.match(contact, /href="\/apply">Students: you can still apply/);
});

test('People carousel reveals roles on hover and shows the Sheffield crest', async () => {
  const [people, js, styles] = await Promise.all([read('people.html'), read('site.js'), read('styles.css')]);

  // Hover-driven popover (no click-modal dialog). The carousel lives once, in
  // site.js — a second inline copy on the page drove the popover from its own
  // stale cast list and named the wrong person.
  assert.match(people, /id="personPop"/);
  assert.doesNotMatch(people, /var people=\[/);
  assert.match(js, /addEventListener\("pointerover"/);
  assert.doesNotMatch(people, /showModal\(\)/);
  // The popover follows the card actually under the pointer, not the last one
  // a pointer event reported: the track keeps sliding after it is paused.
  // The popover must name the card the pointer entered, not whoever has since
  // slid under a stationary cursor — re-reading the hit test each frame put every
  // card one place out of step with the label the reader sees.
  assert.doesNotMatch(js, /elementFromPoint/);
  assert.match(js, /requestAnimationFrame\(follow\)/);
  // Every person on the page has an entry.
  assert.match(js, /Jaki Mathaga/);
  // Crest asset used.
  assert.match(people, /images\/uos-crest\.svg/);
  assert.match(styles, /\.person-pop\.show\{opacity:1/);
});

test('motion leaves route history to the browser and honors reduced motion', async () => {
  const [home, js, styles] = await Promise.all([read('index.html'), read('site.js'), read('styles.css')]);
  assert.doesNotMatch(home, /id="intro"/);
  assert.doesNotMatch(js, /popstate|history\.pushState|addEventListener\("wheel"/);
  assert.match(js, /navShell\.classList\.toggle\("scrolled"/);
  assert.match(home, /class="brand" href="\/"/);
  assert.doesNotMatch(js, /hkRouteVeil|splitAndObserve|location\.assign|setTimeout/);
  assert.doesNotMatch(styles, /data-veil|word-in/);
  assert.doesNotMatch(styles, /@view-transition/);
  assert.match(styles, /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{\s*:root:not\(\[data-motion\]\) main:not\(\.launch-home\)\s*\{\s*animation: page-arrive 400ms ease-out/);
  assert.match(styles, /@keyframes page-arrive\s*\{\s*from\s*\{\s*opacity: \.18;?\s*\}\s*to\s*\{\s*opacity: 1;?\s*\}\s*\}/);
  assert.doesNotMatch(styles, /heading-in|data-entrance="heading"/);
  assert.match(home, /class="home-opening" hidden aria-hidden="true"/);
  assert.match(styles, /animation: brand-drop/);
  assert.match(styles, /@media \(prefers-reduced-motion: no-preference\)[^@]+theme-toggle svg/);
});

test('every rendered page ships the same working navigation with its own current link', async () => {
  const routes = { index: '/', cohorts: '/cohorts', people: '/people', contact: '/contact', apply: '/apply', accessibility: null, admin: null, 404: null };
  let shared;
  for (const [page, current] of Object.entries(routes)) {
    const html = await read(page + '.html');
    const nav = html.match(/<div id="site-nav">([\s\S]*?)<\/nav>/)?.[1];
    assert.ok(nav, page);
    assert.match(nav, /class="skip" href="#main"/);
    assert.match(html, /<main id="main"/);
    const links = [...nav.matchAll(/<a [^>]*href="([^"]+)"[^>]*>/g)];
    assert.deepEqual(links.map(m => m[1]), ['#main', '/', '/', '/cohorts', '/people', '/contact', '/apply']);
    assert.deepEqual(links.filter(m => m[0].includes('aria-current="page"')).map(m => m[1]), current ? [current] : [], page);
    const markup = nav.replace(' aria-current="page"', '');
    shared ??= markup;
    assert.equal(markup, shared, page);
  }
});
