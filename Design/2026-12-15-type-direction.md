# Type and accent direction, 15 December 2026

Polish, not rebrand. Keep Plus Jakarta Sans for body and UI. Add one display face for the hero
wordmark, section headings, the Apply stamp and the Apply button. Reads with `2026-12-15-polish-pass.md` §4, §5, §8.

## 1. Display face: Bricolage Grotesque, ExtraBold (800)

- **Why:** a grotesque with ink traps and a slightly crooked, hand-made character. It sits beside
  Jakarta's geometric forms without fighting them: both are sans, so the pair stays one family
  in tone, and Bricolage gives the headings the voice that Jakarta at 800 lacks. It is warm on cream and
  reads as student-made, not corporate. A serif italic (Instrument Serif and similar) was rejected:
  it is the most common "AI landing page" display face of 2025–26.
- **Licence:** SIL OFL 1.1 (Google Fonts, `ofl/bricolagegrotesque`). You can self-host it and subset it.
  Ship `OFL-BricolageGrotesque.txt` with it.
- **Awwwards use:** Awwwards' own font filter, "Websites using Bricolage Grotesque font"
  (<https://www.awwwards.com/websites/Bricolage%20Grotesque/>), lists these sites:
  - Crazy Creative, Site of the Day 21 Feb 2025 — <https://www.awwwards.com/sites/crazy-creative>
  - Sergio Riquelme, Honorable Mention 27 May 2025 — <https://www.awwwards.com/sites/sergio-riquelme>
  - allO, Honorable Mention 6 May 2025 — <https://www.awwwards.com/sites/allo>
  These sites are confirmed from the filter listing only. I did not inspect their CSS, and none of them is confirmed to pair the face with Jakarta.

### Files (in `D:/T3Code/tmp/hackcessible-polish/fonts/`)

| File | What | Bytes |
|---|---|---|
| `bricolage-800-latin.woff2` | static instance wght 800, opsz 96, wdth 100, Latin + punctuation, kern/liga/calt/tnum | **18,864** |
| `jakarta-var-latin.woff2` | Jakarta variable 200–800, same Latin subset (today's file is 48,948) | **24,516** |
| `bricolage-var-wght-latin.woff2` | optional variable wght 200–800. Do not ship it unless a second weight is needed | 35,616 |

The variable file is 35.6 KB, which is over the 35 KB budget. Use the static 800 file: it is 18.9 KB.
Subset range: `U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2197,U+2212,U+2215,U+FEFF,U+FFFD`.
This range includes ↗ (U+2197), which "Apply for Cohort 2027 ↗" uses. Build: fontTools 4.69 `varLib.instancer` and then `pyftsubset --flavor=woff2 --no-hinting --desubroutinize`.

**Preload (2 files, budget is 3):** the Jakarta Latin subset plus the Bricolage 800 file, about 43 KB in total. Today the page preloads one file of 49 KB.
Do not preload the Jakarta italic.

```html
<link rel="preload" href="/fonts/jakarta-var-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/bricolage-800-latin.woff2" as="font" type="font/woff2" crossorigin>
```

## 2. @font-face with metric-matched fallbacks

Metrics were measured with fontTools against Windows Arial and Arial Bold. They use the average advance of a
home-page sample sentence. Bricolage: UPM 1000, ascent 930, descent 270, gap 0, avg 0.4274 em
(Arial Bold 0.4595). Jakarta 400: ascent 1038, descent 222, avg 0.4456 (Arial 0.4214).
Each override is the font's metric divided by `size-adjust`.

```css
@font-face{font-family:Jakarta;src:url("fonts/jakarta-var-latin.woff2") format("woff2");
  font-weight:200 800;font-style:normal;font-display:swap;
  unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2197,U+2212,U+2215,U+FEFF,U+FFFD}
/* Replaces the current 104 / 99.8 / 21.3 values (close, now measured). */
@font-face{font-family:"Jakarta Fallback";src:local("Arial"),local("ArialMT"),local("Helvetica"),local("Liberation Sans");
  size-adjust:105.7%;ascent-override:98.2%;descent-override:21%;line-gap-override:0%}

@font-face{font-family:Bricolage;src:url("fonts/bricolage-800-latin.woff2") format("woff2");
  font-weight:800;font-style:normal;font-display:swap}
@font-face{font-family:"Bricolage Fallback";src:local("Arial Bold"),local("Arial-BoldMT"),local("Helvetica Bold"),local("Liberation Sans Bold");
  font-weight:800;size-adjust:93%;ascent-override:100%;descent-override:29%;line-gap-override:0%}

:root{
  --font-body:Jakarta,"Jakarta Fallback",Arial,sans-serif;
  --font-display:Bricolage,"Bricolage Fallback","Arial Black",Arial,sans-serif;
}
```

Display text must use `font-weight:800`. Then the browser picks the bold fallback face, and no faux-bold
is added during the swap. Android has no Arial. There, the `local("Liberation Sans")`/Roboto fallback
gets no override. That is acceptable: the hero heading has a fixed height in the layout (see §3).

## 3. Type scale

The old ladder went from 180 to 32 to 16 px: two huge jumps. The new ladder has seven steps, and from h2 down each step is roughly 1.25× to 1.6× the one below.
Values are px at 375 → 1440 viewport.

| Token | Use | Mobile → desktop | Face / weight | Line-height / tracking |
|---|---|---|---|---|
| `--fs-hero` | hero "Hackcessible", page h1 | 56–66 → 160 | display 800 | .9 / -.045em |
| `--fs-h2` | section h2 ("Assistive technology…") | 36 → 72 | display 800 | 1.0 / -.03em |
| `--fs-h3` | card titles, contact h2s | 26 → 44 | display 800 | 1.08 / -.02em |
| `--fs-lead` | intro lead paragraph | 20 → 28 | body 500 | 1.4 / -.005em |
| `--fs-sub` | card text, rail summary, kicker | 18 → 22 | body 500 | 1.45 |
| `--fs-body` | running text, form fields | 16 → 18 | body 400 | 1.6 |
| `--fs-label` | eyebrows, small labels, field labels | 13 → 14 | body 650, +.06em, uppercase for eyebrows only | 1.3 |
| `--fs-nav` | nav links | 16 → 17 | body 600 | 1 |
| `--fs-btn` | buttons | 16 → 18 | body 700 | 1.1 |
| `--fs-stamp` | Apply nav stamp | 17 | display 800 | 1 / .01em |

```css
:root{
  --fs-hero:clamp(3.5rem,2rem + 9vw,10rem);
  --fs-h2:clamp(2.25rem,1.4rem + 3.6vw,4.5rem);
  --fs-h3:clamp(1.625rem,1.1rem + 2.1vw,2.75rem);
  --fs-lead:clamp(1.25rem,1.05rem + .9vw,1.75rem);
  --fs-sub:clamp(1.125rem,1rem + .4vw,1.375rem);
  --fs-body:clamp(1rem,.96rem + .2vw,1.125rem);
  --fs-label:clamp(.8125rem,.79rem + .1vw,.875rem);
  --fs-nav:clamp(1rem,.94rem + .2vw,1.0625rem);
  --fs-btn:clamp(1rem,.94rem + .3vw,1.125rem);
}
body{font-family:var(--font-body);font-size:var(--fs-body);line-height:1.6}
.hero-copy h1,.page-head h1{font-family:var(--font-display);font-weight:800;font-size:var(--fs-hero);line-height:.9;letter-spacing:-.045em}
@media (max-width:760px){.home-hero .hero-copy h1{font-size:clamp(3rem,14vw,4.125rem)}}
.intro-grid h2,.marks-section h2,.case-panel h2{font-family:var(--font-display);font-weight:800;font-size:var(--fs-h2);line-height:1;letter-spacing:-.03em}
.contact-card h2,.contact-card aside h2,.foot h2,dialog h2{font-family:var(--font-display);font-weight:800;font-size:var(--fs-h3);line-height:1.08;letter-spacing:-.02em}
.lead,.what-we-do .lead{font-size:var(--fs-lead);line-height:1.4;font-weight:500;max-width:46rem}
.nav-link{font-size:var(--fs-nav);font-weight:600;padding:0 14px}
.btn,.cohort-pill{font-size:var(--fs-btn);font-weight:700}
```

Notes for the implementer:
- Bricolage is wider and taller than Jakarta at 800. Do **not** keep the old `-.085em` tracking or the `.82`
  line-height: the letters collide and descenders clip. Use the values above.
- Contact headings move from h2 size (60–92 px) to `--fs-h3`, as the polish pass asks.
- On the nav, the 16→17 px links plus the narrower stamp padding let the bar hug its content (§4 of the polish pass).

## 4. Word highlighting on Home

Highlight three ideas, once each. Use colour plus weight. The display face appears only where the highlight is already in a display heading. Bricolage inside a body sentence looks pasted in. No underlines: on this site, underlined text reads as a link.

| Where | Words | Token |
|---|---|---|
| h2 | "Assistive technology" | `--hl-blue`, inherits display face |
| lead | "people with disabilities" | `--hl-coral`, Jakarta 650 |
| lead | "in Nairobi" | `--hl-ochre`, Jakarta 650 |
| Cohort 2027 card | "25 January to 2 April 2027" | ink, Jakarta 650, tabular |

Each colour is the brand hue moved a little: darker on cream, lighter on navy.

| Token | Light (on `#f7f1e8` / panel `#fffdf6`) | Dark (on `#0b0f19` / panel `#141b2d`) |
|---|---|---|
| `--hl-blue` | `#2a48d1` — 6.35 / 7.00 | `#9db2ff` — 9.34 / 8.37 |
| `--hl-coral` | `#b8402a` — 4.92 / 5.42 | `#ff8a78` — 8.35 / 7.48 |
| `--hl-ochre` | `#7a5c00` — 5.57 / 6.14 | `#f2d36b`¹ — 13.05 / 11.68 |

¹ `#f7da54` measures 13.78 on navy. It is softened to `#f2d36b` so it does not look the same as the Apply stamp.
Every highlight passes 4.5:1 as body text. None depends on colour alone, because each also changes weight.

```css
:root{--hl-blue:#2a48d1;--hl-coral:#b8402a;--hl-ochre:#7a5c00}
[data-theme=dark]{--hl-blue:#9db2ff;--hl-coral:#ff8a78;--hl-ochre:#f2d36b}
.hl{font-weight:650;color:var(--hl,inherit)}
h2 .hl{font-weight:inherit}
.hl--blue{--hl:var(--hl-blue)}.hl--coral{--hl:var(--hl-coral)}.hl--ochre{--hl:var(--hl-ochre)}
```

```html
<h2><span class="hl hl--blue">Assistive technology</span> that fits real lives.</h2>
<p class="lead">Students from every discipline work with <span class="hl hl--coral">people with disabilities</span>,
families and clinicians to design and test assistive technology <span class="hl hl--ochre">in Nairobi</span>.</p>
```

Use `<span>`, not `<em>`/`<mark>`. Some screen readers announce "highlight" for `<mark>`.

## 5. Apply button and Apply nav stamp

Colour theory: cream `#f7f1e8` is a pale, warm yellow-orange. Today's yellow stamp on it measures **1.31:1** as a shape, so it
blends into the page. The complement of warm cream is blue, so **light theme: a blue stamp with a white label.** The dark page
`#0b0f19` is a deep blue-navy, and its complement is warm yellow, so **dark theme: a yellow stamp with an ink label.** The stamp
changes colour between themes and is the complement of its background in both. All label ratios are ≥ 7:1.

| State | Light bg / label | Ratio | Dark bg / label | Ratio |
|---|---|---|---|---|
| rest | `#2a48d1` / `#fff` | 7.13 | `#f7da54` / `#10131a` | 13.37 |
| hover | `#2440c0` / `#fff` | 8.17 | `#ffe476` / `#10131a` | 14.70 |
| pressed | `#1d36a6` / `#fff` | 9.86 | `#e8c52e` / `#10131a` | 11.02 |
| stamp vs page | `#2a48d1` on cream | 6.35 | `#f7da54` on navy | 13.78 |
| focus ring | `#10131a` 2px, offset 3px | 16.55 | `#f4f6fc` 2px, offset 3px | 17.72 |

```css
:root{--apply-bg:#2a48d1;--apply-bg-hover:#2440c0;--apply-bg-active:#1d36a6;--apply-fg:#fff;--apply-ring:#10131a}
[data-theme=dark]{--apply-bg:#f7da54;--apply-bg-hover:#ffe476;--apply-bg-active:#e8c52e;--apply-fg:#10131a;--apply-ring:#f4f6fc}
.apply-cta{background:var(--apply-bg);color:var(--apply-fg);font-family:var(--font-display);font-weight:800;
  letter-spacing:.01em;border:1px solid transparent;transition:background-color .18s ease-out,transform .18s ease-out}
.apply-cta:hover{background:var(--apply-bg-hover)}
.apply-cta:active{background:var(--apply-bg-active);transform:translateY(1px)}
.apply-cta:focus-visible{outline:2px solid var(--apply-ring);outline-offset:3px}
.nav .apply-cta{width:auto;font-size:1.0625rem;padding-inline:1rem}
.nav .apply-cta[aria-current=page]{border-color:var(--apply-ring)}
.launch-home .hero-copy .apply-cta{font-size:clamp(1.125rem,1rem + .5vw,1.375rem)}
@media (prefers-reduced-motion:reduce){.apply-cta{transition:none}.apply-cta:active{transform:none}}
```

Remove the hard-coded `#ffe476` hover and `#10131a` border at `enhancements.css` ~328 and ~338. The blue Apply
stamp matches the blue highlight family, so the light page has a single accent. Yellow remains the brand colour in the logo and in dark mode.
Over the full-bleed hero photo, the blue/white stamp needs no scrim. Check it on the final photo crop.

## 6. Tabular numbers

Both subsets keep `tnum`. Use it wherever figures line up or change as the person types:

```css
time,.cohort-dates,.launch-stats,.apply-rail dl,.apply-figures,.step-count,.apply-progress,
input[type=tel],.phone-field,.foot small{font-variant-numeric:tabular-nums lining-nums}
.apply-figures dd,.launch-stats dd{font-family:var(--font-display);font-weight:800}
```

Places: the four figures in the Apply rail (30 / 5 / 10 / 3), cohort dates, "Step n of 5", the `+254 712 345 678`
phone field (stops the caret from jumping as spaces are added), cohort years on Cohorts, and the footer year.
Rename the selectors to match the final Apply markup.

## Check after applying

- CLS stays 0 on a cold load with throttled 3G and fonts blocked. Compare the hero and h2 boxes with the fallback and with the real font.
- Nav at 1024, 1280 and 1440 px: there is no empty gap between brand, links and stamp.
- Axe or contrast checker on Home and Apply in both themes.
