# Hackcessible — Cohort 2026 website

A multi-page public showcase for **Hackcessible**, a clinical-engineering programme hosted by the **Centre for Innovation in Medical Education (CIME)** at **Aga Khan University (AKU)**, Nairobi. Built from the Hackcessible design system: cool paper, ink, brand blue with coral and yellow accents, and ultra-heavy Plus Jakarta Sans. See [`design-system/hackcessible-website/MASTER.md`](design-system/hackcessible-website/MASTER.md) for tokens and the accessibility and performance contract.

## Pages
| File | Purpose |
|---|---|
| `index.html` | **Home** — decluttered and visual. One big statement, the three headline numbers, and a grid of tiles that act as doors into the detail pages. |
| `model.html` | **The model** — how Hackcessible works, the host/partner cards, and the four cross-cohort lessons. |
| `groups.html` | **Groups** — TimeKeeper and Sawa hero cards plus an interactive case-study switcher (one layout, two datasets). |
| `people.html` | **People** — the rotating participant carousel and a consent-gated credit grid. |
| `contact.html` | **Contact** — one inbox, two routes: **Sponsor** and **Apply**, toggled in place. Caters for both audiences. |

## Shared chrome
- `styles.css` — design tokens (light **and** dark themes), the liquid-glass pill nav, and every component style.
- `site.js` — injects the nav + footer on every page and wires the toggles.
- `fonts/` — self-hosted Plus Jakarta Sans variable, served as a Latin-subset WOFF2 with the TTF as fallback. No third-party font requests.
- Cache busting: CSS/JS links carry `?v=YYYYMMDD`. Bump it in every HTML page whenever you change those files.

## Repository workflow
The codebase stays compact, while design notes and implementation summaries live in `Design/`.
- Keep feature work on a topic branch that matches the change stream, such as `transitions` or `adjustments+images`.
- Keep code commits and documentation commits separate when practical.
- Use `README.md` for the stable public overview and `Design/` for dated plans, session summaries, and workflow notes.
- Open pull requests from the feature branch into the branch that owns the work stream, then merge only after preview and verification.
- Prefer small commits that describe a single behavior change, then capture the outcome in a short design note.

## The "liquid glass" nav
A floating, Apple-style pill fixed to the top of every page:
- **Translucent glass** — `backdrop-filter: blur + saturate`, a top specular sheen, and a hairline highlight.
- **Follows the device theme** — light or dark comes from `prefers-color-scheme` until a reader chooses a theme with the navbar toggle.
- **Changes on scroll** — past the top, the pill tightens, gains opacity and lifts.
- **Mobile** — collapses to a menu button; the links drop down as a second glass pill.

## Interactability & Transitions
Pages use standard browser navigation with a short cross-document view transition in supporting browsers. The route and scroll position are managed by the browser. Reduced-motion preferences turn off the transition.

See the [Cohort 2027 launch notes](Design/2026-12-14-cohort-27-launch.md) for mailbox setup and launch checks. See the [Apps Script setup](google-apps-script/README.md) for application storage.

## Run
No build step. Open `index.html` in a browser, or serve the folder:
```
python3 -m http.server 8000
```
then visit http://localhost:8000

## Accessibility
Skip link, semantic landmarks, visible focus, keyboard-operable toggles, `prefers-reduced-motion` honoured (marquee + carousel stop), WCAG 2.1 AA contrast targets. Participant photos stay consent-gated — initials placeholders ship until written consent and crops are ready.
