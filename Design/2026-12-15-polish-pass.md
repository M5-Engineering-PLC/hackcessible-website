# Polish pass, 15 December 2026

## Goal

Polish the local `feat/cohort-27-launch` branch so it keeps everything people liked on the live site (`da5b210`, the M5 `master` merge) and adds the Cohort 2027 apply journey. This is a polish, not a redesign. The keyword for every interaction is **smooth**. Nothing is pushed or deployed. All work stays local.

The reference for "what it used to feel like" is commit `da5b210`. The previous overhaul (`c50cb37..b574602`) deleted most of its motion. Use `git diff da5b210 b574602 -- site.js enhancements.js enhancements.css styles.css` to see exactly what was removed.

## What the owner said, mapped to work

### 1. Motion that was removed and must come back

| Item | Where it lived at `da5b210` | Target |
| --- | --- | --- |
| Word-by-word pop-in of `h1`, `h2`, `.lead` (`.rw`, `.rw-in`, 38 ms stagger) | `site.js` `initWordReveal` | Restore. Words rise in small and soft. Reserve layout so nothing shifts (the split must not change line breaks). |
| `.reveal` fade-up on scroll | `site.js` observer | Restore. |
| Navbar condenses on scroll (`.nav-shell.scrolled` past 36 px) | `site.js` + CSS | Restore the condense. It must animate with `transform`/`padding` in a way that does not resize layout around it (no CLS). The earlier "navbar changes width during unrelated scrolls" bug came from animating width. Animate a scale or inner padding instead, with the shell width fixed. |
| Cohorts TimeKeeper/Sawa pill with sliding indicator (`#caseSwitchIndicator`) | `site.js` `initCohortToggle` | Restore the sliding indicator and the smooth panel change. Fix the spill bug from the earlier round (the pill must never overflow at 320 to 1440 px). |
| Contact toggle cross-fade (`.is-switching`) | `site.js` `initContactToggle` | Contact changes (see 5), so the toggle goes. Keep the cross-fade style for anything that stays. |
| People carousel motion | `site.js` `initPeopleCarousel` / `enhancements.js` | Restore to the `da5b210` feel. |
| Button micro-interactions (hover lift, press) | CSS at `da5b210` | Restore any that were dropped. |
| Page transitions (route veil with page title) | `site.js` `navigate` (fetch and swap) | **Do not restore the fetch-and-swap router.** It caused the Back/Forward bugs. Rebuild the same look with cross-document View Transitions (see Architecture). |

### 2. Page transitions and the "whole other website" feeling

Root cause: the current build does a plain full page load with no transition, so Apply and every page feel like a different site, and the nav repaints.

Architecture (decided):

- Opt every page into cross-document view transitions: `@view-transition { navigation: auto; }`.
- Give the nav shell `view-transition-name: site-nav` so it stays put across pages, and the footer its own name.
- Animate `::view-transition-old(root)` / `::view-transition-new(root)` as the old veil did: a short overdrop that shows the destination title, or a soft rise. Keep it under 350 ms total. Honour `prefers-reduced-motion` (no animation).
- Add Speculation Rules so the next page is prerendered on hover or pointerdown (`eagerness: moderate`). Serve the rules as an external JSON via the `Speculation-Rules` response header in `vercel.json` (and mirror it in the local preview server) so the CSP needs no new inline hash. If the header route is impractical, use a `<script type="speculationrules">` and add its hash to `vercel.json` (there is a test that checks every inline script hash).
- Browsers without cross-document view transitions (Firefox) get a normal load. That is acceptable.
- Word pop-in and reveals run on `pageshow`/`pagereveal`, so a prerendered page animates when it is shown, not while hidden.

### 3. Cohorts page jump

Owner report: every time you open Cohorts, the page jumps, then continues smoothly. Reproduce it first (navigate Home to Cohorts at 390 and 1440 px, cold and warm cache, with fonts delayed, and from Back/Forward). Likely suspects: the pinned/sticky case header and pill measuring before fonts load, `syncCi` running before layout, scroll restoration, or the word split changing line breaks. Fix the cause, not the symptom. Record the trace.

### 4. Navbar (the owner calls it "the number")

The owner has said three times that the navbar wastes space. Either shorten the bar so it hugs its content, or enlarge the link type, or both. Targets:

- Link type visibly larger (around 16 to 17 px desktop, weight 500 to 600).
- The bar is no wider than its content plus comfortable padding. No large empty gaps between brand, links and Apply.
- The Apply stamp stays the most distinct element. It must change colour between light and dark themes, chosen by colour theory against each background (contrast at least 4.5:1 for its label).
- Condenses on scroll (see 1).

### 5. Content changes

- **Home**: remove the "Student places / Teams / Weeks / In-person days" stats row. Move that information to the Apply page. Home explains Hackcessible and invites people to apply for Cohort 2027. Nothing else about the application lives on Home.
- **Home hero**: the photo must fill the whole hero edge to edge (`object-fit: cover`). The side bars come from `object-fit: contain` in `enhancements.css` lines 27 to 32. Use the 2560 source for large screens so it stays sharp. Keep the original layout from `da5b210` with the "Apply for Cohort 2027" button in place of "Meet Cohort 2026". The mobile hero keeps its own layout.
- **Home typography**: the size jump from the huge "Assistive technology" heading to the small body copy is too wide. Build a deliberate scale with intermediate sizes. Highlight key words (for example "assistive technology", "people with disabilities", "Nairobi") with slight colour variations of the brand palette, not drastic ones. A display face may be used for highlights and for Apply. Add a little more substance from the internal Hackcessible material (programme model, who takes part) but **no helper text**. If a block needs helper text to make sense, change its layout instead.
- **Contact**: remove the student interest panel and the toggle. Keep only "Sponsor a cohort", with a "Get in conversation" action, and a small "Students: apply now" link to Apply. The headings are too big; reduce them.
- **People**: no change to Sheffield. Restore smooth carousel.

### 6. Apply page

- The page must open as part of the same site (view transition, prerender) with no jump. Measure CLS on load and after every step.
- **Desktop uses horizontal space.** Two columns from about 1024 px: a left rail (sticky) with the cohort summary (dates, the four figures moved from Home, eligibility) and the step list or progress, and the form on the right. Inside the form, pair short fields side by side (first and last name, email and phone, and so on). Back and Continue sit together on the right of the form footer, not as stacked full-width buttons. Mobile stays single column and vertical.
- **Email**: once the person types `@`, show an inline suggestion (`gmail.com` first, then `yahoo.com`, `outlook.com`, `icloud.com`, and Kenyan university domains such as `students.ku.ac.ke`). Tab or Right Arrow accepts. The suggestion is announced to screen readers and never blocks typing.
- **Phone**: `+254` fixed prefix. Remove the example placeholder. Auto-space digits as the person types (`712 345 678`). Accept pasted `07...`, `7...`, `+254...`, `254...`. Keep the caret stable while spacing.
- **Gender**: only `Male` and `Female`.
- **Institution**: a combobox that autocompletes Kenyan universities as you type (typing `Kenya` offers Kenyatta University first). Free text is still allowed. Follow the ARIA combobox pattern.
- **Course or discipline and year of study**: keep.
- **Draft**: replace the "Draft options" block with silent autosave plus one small status line ("Saved on this device" with a "Clear" link). No extra helper text.
- **Review step**: check that every answer shows, edits jump back to the right step, and nothing reflows on submit.
- Keep all existing validation, the `/api/apply` contract, the CSP test, and the failed-submit retry.

### 7. Theme toggle

- Restore the warm cream `#f7f1e8` light theme (already done) and the toggle.
- Icon: clicking dark turns the moon into the sun by rotating, and back. A smooth morph, not a swap.
- Page change: the new theme spreads out from the button and down the page, like a quick snap. Use `document.startViewTransition` with an expanding `clip-path: circle()` centred on the button, about 450 to 550 ms, ease-out. Theme only. It must not leak into page navigation transitions (that leak caused the earlier lag).
- Reduced motion: instant swap.

### 8. Typography and fonts

A separate research note (`Design/2026-12-15-type-direction.md`) picks the display face and the scale. Constraints: free licence for the web, self-hosted WOFF2, Latin subset, at most two families and at most three files preloaded, `font-display: swap` with a metric-matched fallback (`size-adjust`, `ascent-override`) so swapping causes no layout shift.

### 9. Performance

Slowness is a design problem. Check and fix:

- Largest image on Home is correctly sized per viewport with `srcset`/`sizes` and AVIF where available.
- No render-blocking scripts in `<head>` beyond the tiny theme script.
- CSS files: consider merging `styles.css`, `experience-updates.css`, `enhancements.css`, `repairs.css` into fewer requests if it removes a round trip on 3G.
- `cdn.vercel-insights.com` script stays deferred.
- Report LCP, CLS and INP-like interaction times before and after on throttled 3G.

## Verification

- `node --test` must pass. Update tests that encode removed behaviour (stats on Home, student interest on Contact, gender options).
- Playwright at 360, 390, 768, 1024, 1280 and 1440 px with touch emulation below 1024 px and throttled 3G with the cache disabled.
- Layout-shift audit after load and after each interaction (`D:/T3Code/tmp/hackcessible-cohort27/shift-audit.cjs` is a starting point).
- Before and after screenshot for every fix, saved under `D:/T3Code/tmp/hackcessible-polish/`.
- axe with zero findings on all pages in both themes.
