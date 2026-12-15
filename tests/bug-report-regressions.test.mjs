import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('..', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('site-wide routes and contact address stay canonical', async () => {
  const files = await Promise.all(['index.html', 'cohorts.html', 'people.html', 'contact.html', 'apply.html', 'accessibility.html', 'site.js', 'enhancements.js'].map(read));
  const source = files.join('\n');
  assert.doesNotMatch(source, /mailto:[^"\s]*[?&]cc=/i);
  assert.doesNotMatch(source, /href="(?:index|groups)\.html"[^>]*>[^<]*Cohort/i);
  for (const match of source.matchAll(/mailto:([^?"'&]+)/g)) assert.equal(match[1], 'info@hackcessible.co.ke');
  assert.match(files[6], /const address = "info@hackcessible\.co\.ke"/);
  assert.match(files[6], /href="\/?cohorts\.html">Cohorts/);
});

test('search metadata and legacy redirects point to the canonical Hackcessible Kenya pages', async () => {
  const origin = 'https://www.hackcessible.co.ke/';
  const sitemap = await read('sitemap.xml');
  const routes = ['', 'apply', 'cohorts', 'people', 'contact', 'accessibility'];
  assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]),
    routes.map(route => origin + route));

  for (const route of routes) {
    const html = await read((route || 'index') + '.html');
    const url = origin + route;
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.match(title, /Hackcessible Kenya/, route);
    assert.match(html, /<meta name="description" content="[^"]+">/, route);
    assert.ok(html.includes('<link rel="canonical" href="' + url + '">'), route);
    assert.ok(html.includes('<meta property="og:url" content="' + url + '">'), route);
    assert.ok(html.includes('<meta property="og:title" content="' + title + '">'), route);
  }

  const { redirects } = JSON.parse(await read('vercel.json'));
  for (const [source, destination] of [['/groups', '/cohorts'], ['/model', '/']]) {
    assert.deepEqual(redirects.find(redirect => redirect.source === source), { source, destination, permanent: true });
    const legacyPage = await read(source.slice(1) + '.html');
    assert.ok(legacyPage.includes('<link rel="canonical" href="' + origin + destination.slice(1) + '">'), source);
  }
});

test('reported typography, light theme and footer hover fixes are present', async () => {
  const [home, styles] = await Promise.all([read('index.html'), read('styles.css')]);
  assert.match(home, /<div class="word-band"[^>]*><span>Listen<\/span><span>Co-design<\/span><span>Prototype<\/span><span>Learn<\/span>/);
  assert.match(styles, /:root\{--paper:#f7f1e8/);
  assert.match(styles, /\.what-we-do h2,\.page-head h1\{letter-spacing:-\.04em\}/);
  assert.match(styles, /\.foot a\{text-decoration:none\}/);
  assert.match(styles, /@media\(max-width:760px\)\{[\s\S]*?\.word-band\{grid-template-columns:1fr/);
  assert.match(styles, /\.door h3\{font-size:clamp\(32px,10vw,42px\)/);
});

test('lightbox controls sit within image bounds with stronger contrast', async () => {
  const [js, styles] = await Promise.all([read('enhancements.js'), read('styles.css')]);
  assert.match(js, /lightbox-stage"><div class="lightbox-media">/);
  assert.match(styles, /\.lightbox-close\{position:absolute;top:14px;right:14px\}/);
  assert.match(styles, /\.lightbox-nav\{[^}]*inset:50% 14px auto/);
  assert.match(styles, /background:rgba\(8,10,16,\.68\)/);
});

test('People keeps Sheffield as inspiration and names M5 Engineering', async () => {
  const people = await read('people.html');
  // The M5 plate used to hold a bare "M5" glyph with the name bolted underneath
  // as text. It now carries the real M5 Engineering lockup, which sets the name
  // itself, so the mark names the company the way the AKU and KU marks do.
  assert.match(people, /<img class="mark-m5" src="images\/site\/m5-engineering-light\.svg" alt="M5 Engineering"/);
  assert.doesNotMatch(people, /<strong>M5 Engineering<\/strong>/);
  assert.match(people, /Model inspiration[\s\S]*University of Sheffield/);
  assert.doesNotMatch(people, /not presented as an official programme partner/);
});

test('every form control has an explicit accessible name', async () => {
  const [contact, enhancements] = await Promise.all([read('contact.html'), read('enhancements.js')]);
  for (const match of contact.matchAll(/<(input|textarea)\b([^>]*)>/g)) {
    const id = match[2].match(/\bid="([^"]+)"/)?.[1];
    assert.ok(id, `${match[1]} is missing an id`);
    assert.match(contact, new RegExp(`<label[^>]*for="${id}"`));
  }
  assert.match(enhancements, /<input[^>]*aria-label="Quick jump"/);
});
