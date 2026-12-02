# Christmas Advent Calendar

An interactive advent calendar: a Christmas tree with one ornament for each day from 1 to 24 December and a star for Christmas Day. Each day opens a story card with a tradition from somewhere in the world and something small to try. It is the Christmas sibling of diwali.snapnana.com.

The site is static. It has no build step and no runtime dependencies.

## Run it

```sh
npm start        # serves http://localhost:8025
npm test         # runs the rule and content tests (Node 20 or later)
```

You can also open `index.html` directly from disk.

## Preview days before December

Days are locked until their date, so in November every ornament is locked. Add a parameter to the URL to preview:

| URL | Effect |
|---|---|
| `?date=2026-12-09` | Behave as if today were 9 December 2026. |
| `?preview=all` | Open every day. |
| `?audio=show` | Show the audio readout (see Sound below). Not a preview; progress is saved as usual. |

A gold notice at the top shows when a preview is active. Days opened during a preview are not saved.

## How it works

| File | Role |
|---|---|
| `src/calendar-core.js` | All rules as pure functions: season year, unlocking, countdowns, saved progress, ornament layout, moon phase, first-screen reveal, smoke motion, lamp flicker, sounds, messages. Tested in `tests/`. |
| `src/app.js` | Reads the clock and storage, renders the ornaments and cards, handles input. Holds no rules. |
| `src/scene.js` | Draws the background painting, then the moon, chimney smoke, lamp light, tree lights and snowfall over it. If the painting fails to load it draws a simpler scene in code. |
| `assets/images/background.jpg` | The oil-style background painting. `docs/background-art-prompt.md` holds the prompt that generated it and `docs/art-source/` the full-size original. |
| `assets/advent-days-data.js` | The 25 story cards. |
| `openspec/` | The requirements this site was built against. |

- **Unlocking.** Day N opens at local midnight on N December. Earlier days stay open.
- **Season year.** The calendar needs no yearly edit. From 1 November it shows the coming December, locked. From January to October it shows last December, fully open. To change the reset month, edit `SEASON_RESET_MONTH` in `src/calendar-core.js`.
- **Saved progress.** Opened days are stored in the browser's `localStorage` under `advent-calendar:<year>:opened`. Progress is per device and per address, so `file://` and `http://localhost` keep separate progress.
- **Moon.** The moon shows the real phase for nine in the evening of the date, in the viewer's own time zone. In 2026 it is at last quarter on 1 December, new on 9 December and full on 24 December.
- **Scene.** Each opened day lights more bulbs on the tree and brightens the star.
- **Sound.** A chime and a locked tone are synthesised in the browser; there are no audio files. A press starts a new audio output if the last one has been idle for more than 2 seconds or the page has been hidden since it was made (phone locked, another app or tab opened). This is a precaution: on an iPhone the calendar sometimes went silent until the page was reloaded, and the cause is not confirmed. `audioStep` in `src/calendar-core.js` holds the rule. To find a sound fault on a phone, add `?audio=show` to the address: a panel in the top-left corner shows which scripts are loaded, what the last press found and did, and whether the audio output's clock is moving.
- **Chimney smoke.** The two painted plumes ripple and drift upward. The scene moves the painting's own pixels, so the brushwork is unchanged. `PAINTED_SMOKE` in `src/scene.js` traces each plume and must be redrawn if you replace the painting; `SMOKE` in `src/calendar-core.js` sets the speeds. Reduced-motion mode leaves the smoke still.
- **Street lamps.** The two painted lamps waver like gas flames. The scene adds the painted lantern's own light back onto it and a soft warm glow around it, so the brushwork shows through. `PAINTED_LAMPS` in `src/scene.js` places each lamp and `LAMP_REACH` sets how bright it gets; `LAMP_WAVES` in `src/calendar-core.js` sets the flicker. Reduced-motion mode leaves the lamps as painted.
- **First screen.** The scene stays hidden behind its frame until the background, the ribbon and every ornament painting has loaded or failed, then fades in. This stops the code-drawn stand-ins from showing first and being replaced. If the paintings take longer than `ART_WAIT_MS` in `src/calendar-core.js` (4 seconds), the scene is shown with the stand-ins and each painting replaces its stand-in when it arrives.
- **Layout.** Ornament positions are fitted to the tree in the painting. If you replace the painting, adjust `TREE` in `src/calendar-core.js` to match the new tree.
  - Ornaments are placed as blue noise: scattered at random over the tree's boughs (`TREE.boughs`), then spread until each sits in the middle of its own patch of tree (Lloyd's method, as used for stippling). The result is irregular but has no clumps or bare patches.
  - A scatter that happens to settle into level, mirrored rows is passed over for the next one. Every 44px tap target stays clear of the others on a 320px screen.
  - Ornaments get smaller towards the top of the tree, by `TREE.topShrink` (10%) at the highest row. Tap targets stay full size.

The date lock runs in the browser only. Anyone can bypass it by changing the device clock or adding `?preview=all`.

## Edit the content

Each entry in `assets/advent-days-data.js` has these fields:

| Field | Meaning |
|---|---|
| `day` | 1 to 25. |
| `title` | Card heading, up to 32 characters. |
| `emoji` | One emoji, shown in the card header. |
| `place` | Country or region. |
| `story` | 35 to 65 words, with no sentence longer than 18 words. |
| `tryThis` | One activity, 8 to 22 words. |
| `adultHelp` | `true` when the activity needs a grown-up: a flame, a blade, hot water or wheels. The activity must then say "grown-up", and the card heads it "Try this with a grown-up". |
| `cardImage` | Path to the painting at the top of the card. Without one, or if it fails to load, the card shows the emoji. |
| `imageAlt` | What the painting shows, in 5 to 25 words, for people who cannot see it. |

The text is written in US English for a child of about 7 to 9 to read alone. Dates are written month first ("December 5").

The card paintings were generated from the prompts in `docs/card-art-prompts.md`. The full-size originals are large and are not kept in git; `tools/prepare_cards.py` makes the web-sized copies in `assets/images/cards/`.

Run `npm test` after editing. The content test checks every entry against these limits, and fails if an activity mentions a hazard without `adultHelp`, or mentions the sun without a warning not to look at it. Then raise the number after `advent-days-data.js?v=` in `index.html`, so browsers fetch the new text.

To rearrange the days on the tree, change `LAYOUT_SEED` in `src/app.js`.
