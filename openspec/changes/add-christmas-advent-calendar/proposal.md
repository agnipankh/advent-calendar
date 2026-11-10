## Why

diwali.snapnana.com is an interactive countdown calendar for Diwali. Christmas is next, and the family wants the same kind of page: one small discovery per day from 1 December. This change creates that site locally, and uses the fresh start to close gaps observed in the Diwali build (progress lost on reload, no way to preview locked days, silent locked taps, lamps unreachable by keyboard).

## What Changes

- New static site (no build step, no runtime dependencies) showing a night-time Christmas tree with 24 ornaments and a star, one per day for 1–25 December.
- Each day unlocks at local midnight on its date. Opening a day shows a story card: a tradition from somewhere in the world plus a small "try this today" activity.
- The calendar is perennial: the season year is derived from the visitor's date, so the site needs no yearly edit.
- Opened days are remembered on the device, per season.
- A preview override in the URL (`?date=YYYY-MM-DD`, `?preview=all`) lets the author check any day before December.
- Locked taps explain themselves ("Opens 12 Dec, 3 sleeps to go").
- Ornaments are real buttons: keyboard, screen reader and 44px touch support.
- The scene responds to progress (tree lights, village windows, star glow) and shows the real moon phase for the date.

## Capabilities

### New Capabilities
- `day-unlocking`: which days are open on a given date, the season year, countdown figures, and the preview override.
- `progress-persistence`: remembering opened days per season on the device.
- `calendar-experience`: the tree, ornaments, story cards, locked feedback, guide, ambient scene, and accessibility.

### Modified Capabilities

None. This is a new repository.

## Impact

- New files only: `index.html`, `style.css`, `src/`, `assets/`, `tests/`, `package.json`, `README.md`.
- No dependencies. Tests run on Node's built-in test runner. Fonts load from Google Fonts with system fallbacks.
- Not in scope: deployment to a snapnana.com subdomain, video payloads, mini-games, commissioned artwork. The data model leaves room for `cardImage` per day.
