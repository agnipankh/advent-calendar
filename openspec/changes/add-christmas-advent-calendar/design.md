## Context

The reference is diwali.snapnana.com: a p5.js static site on GitHub Pages with a portrait painted scene, 21 date-locked lamps drawn on canvas, and DOM story cards. Its source was read for this change (observed behaviour, not approved intent). This repository is empty, so there is no existing code to preserve.

## Goals / Non-Goals

**Goals:** same feel as the Diwali page (portrait night scene, scroll-style title, date-locked daily reveals, story cards, moon, guide); runs locally with no install; fixes the gaps listed in the proposal.

**Non-Goals:** deployment, videos, mini-games, commissioned artwork, server-side date enforcement.

## Decisions

1. **No p5.js; Canvas 2D for the scene, DOM for everything interactive.** The Diwali page draws lamps on canvas and hit-tests clicks by hand, which leaves them unreachable by keyboard and screen reader. Ornaments here are `<button>` elements positioned by percentage inside a fixed 2:3 stage, so overlays need no JavaScript positioning. Alternative considered: reuse p5 and the Diwali engine. Rejected: about 1 MB of library for a scene that needs gradients and circles, and the accessibility gap would carry over.
2. **Procedural artwork.** No image files exist for Christmas, so the scene (sky, moon, hills, village, tree, snow) is drawn in code and card headers are CSS gradients with the day's emoji. Each day accepts an optional `cardImage` for later artwork.
3. **Pure core module, thin shell.** All rules (season year, unlocking, countdowns, progress parsing, layout, moon phase, messages) live in `src/calendar-core.js` as pure functions taking the date as an argument. `src/app.js` wires them to the DOM and `src/scene.js` paints. The core is loaded by a classic `<script>` in the browser and by `require` in tests, so the page still works from `file://` (ES modules do not load from disk).
4. **Dates are `{year, month, day}` values, never timestamps.** Day differences use `Date.UTC`, so daylight-saving shifts cannot produce off-by-one errors.
5. **Perennial season year** with rollover on 1 November. Rollover date is a product choice isolated in `seasonYearFor`.
6. **Progress in `localStorage`** under `advent-calendar:<seasonYear>:opened` as a JSON array, validated on read. Preview mode keeps progress in memory only.
7. **Native `<dialog>`** for the card and guide: focus trapping, Escape, and backdrop come from the browser.
8. **Real moon phase** from the synodic month and a reference new moon. In 2026 the full moon falls on 24 December.
9. **Tests on `node:test`.** No dependency needed. Core rules and the content file's contract are tested; DOM behaviour is verified in a browser.

## Risks / Trade-offs

- Client-side date lock is bypassable (device clock, `?preview=all`, reading the data file) → accepted for a family calendar; same as the Diwali site.
- Procedural art is plainer than the Diwali painting → `cardImage` hook and a single `scene.js` to replace with artwork later.
- `localStorage` is per device and per origin (file:// and http://localhost differ) → documented in the README.
- No automated DOM tests → browser verification recorded at hand-off; the DOM layer holds no rules.
