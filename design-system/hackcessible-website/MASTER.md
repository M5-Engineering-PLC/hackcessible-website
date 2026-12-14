# Hackcessible design system (as built)

> This file describes the system the live site actually ships. It replaces a
> generated template (Space Mono, brown/cream, "Climate Tech") that never matched
> the code. When code and this file disagree, fix one of them in the same PR.

Last audited: 2026-12-10.

## Principles

1. **Accessible first.** Hackcessible is an accessibility programme; the site is
   its proof. WCAG 2.2 AA is the floor, not the goal.
2. **Editorial and confident.** Ultra-heavy display type, generous space, real
   photographs of real people.
3. **Motion is optional.** Every animation must have a `prefers-reduced-motion`
   off switch and must never hide content from keyboard or screen-reader users.

## Colour tokens

Defined in `styles.css` `:root` and `[data-theme=dark]`; `enhancements.css`
currently re-declares the light neutrals (see "Known debt").

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#f2f3f7` (effective) | `#0b0f19` | Page background |
| `--ink` | `#10131a` | `#f4f6fc` | Body text, primary fills |
| `--muted` | `#5f6673` (effective) | `#9ba5c0` | Secondary text (≥ 4.5:1 on paper) |
| `--line` | `#c9ced8` (effective) | `rgba(255,255,255,.14)` | Hairlines, card borders |
| `--panel` | `#e9edf3` (effective) | `#141b2d` | Cards |
| `--blue` | `#3155e7` | `#3a62ff` | Brand surface (case stage, sponsor card) |
| `--coral` | `#ff6047` | `#ff6c54` | Accent, focus halo — **never text on paper (2.8:1)** |
| `--yellow` | `#f4d33f` | `#f7da54` | Accent surface; always with `#10131a` text |

Contrast rules that are easy to break:

- White text on `--blue`: 5.9:1 light, 4.8:1 dark. Do **not** add `opacity` to it
  (0.9 drops dark mode to 4.2:1 and fails).
- `--blue` as text on dark paper is 4.0:1: large text (≥ 24px, or ≥ 18.66px bold) only.
- `--coral` fails as text on paper; use it for fills, borders and halos.

## Typography

- Family: **Plus Jakarta Sans** variable (wght 200–800), self-hosted as a
  Latin-subset WOFF2 (`fonts/PlusJakartaSans-VariableFont_wght.woff2`, about 49 KB),
  preloaded on every page, `font-display: swap`.
- Fallback: `"Jakarta Fallback"`, which is Arial with `size-adjust`, ascent and descent
  overrides matched to Jakarta so the font swap does not reflow the page.
- If the font file ever changes, **rename it** because fonts are served `immutable`.
- Display headings: weight 800, `letter-spacing` between `-.055em` and `-.085em`,
  `line-height` .82–1.
- Kicker: 12px, uppercase, `.16em` tracking, weight 800.
- **Minimum text size: 12px.** Nothing user-visible goes below it.

## Shape, depth, layers

- Radii in use: 999px (pills), 28px (hero, project cards), 24px (doors, cards),
  22px (person cards), 18px (mobile hero), 14px (marks). Prefer these; do not add new ones.
- Z-index ladder: content 0–9 · nav 50 · progress 60 · cursor 80 · page wipe 90 ·
  intro 100 · lightbox 120 · quick jump 130 · toast 140.

## Interaction and accessibility contract

- **Focus:** global two-tone ring, `outline: 3px solid var(--ink)` at a 3px offset
  plus a 6px `--coral` halo. It reads at 3:1 or better on every surface. Do not
  override it per component.
- **Hidden overlays** (lightbox, quick jump, back-to-top) must use
  `visibility:hidden` when closed, so they leave the tab order.
- **SPA-lite navigation** moves focus to the new `h1` and announces the new page
  title through a polite live region (`.sr-only[aria-live]`).
- Touch targets are at least 44×44px.
- Scrollable regions (mobile hero strip) need `tabindex="0"` and a role and label.
- `.reveal` content is forced visible when it, or something inside it, has focus.

## Performance contract

- Script-injected chrome (nav, people strips) must have its space reserved in CSS
  (`#site-nav{min-height:84px}` and similar). Target CLS 0.
- Every content image: `width`/`height`, AVIF + WebP sources, a ~900w variant and
  correct `sizes`. Below-the-fold images use `loading="lazy" decoding="async"`, and the LCP image uses
  `fetchpriority="high"` and is **never** lazy.
- Logos: WebP at ≤ 2× display size (≈ 600px wide).
- CSS/JS links carry `?v=YYYYMMDD`. **Bump it whenever those files change**:
  they are cached for an hour (see `vercel.json`).

## Known debt (next pass)

- Tokens are declared in two files (`styles.css`, `enhancements.css`). Merge them
  into one `:root` block and update the `theme-color` meta tags to the effective
  paper colour (`#f2f3f7`).
- About 48 raw hex colours and 52 distinct `font-size` values live outside the tokens.
  Introduce a type scale (`--fs-*`) and spacing scale (`--space-*`) and migrate.
- Four stylesheets are render-blocking on each page. Fold `experience-updates.css`,
  `enhancements.css` and `repairs.css` into `styles.css` once they stabilise.
