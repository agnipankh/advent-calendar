"use strict";
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/calendar-core.js");

const on = (year, month, day) => ({ year, month, day });
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const unlockedDays = (today, previewAll = false) =>
  range(1, 25).filter((day) => core.isUnlocked({ day, today, previewAll }));

describe("season year", () => {
  test("November belongs to the coming season", () => {
    assert.equal(core.seasonYearFor(on(2026, 11, 10)), 2026);
    assert.equal(core.seasonYearFor(on(2026, 11, 1)), 2026);
  });
  test("January to October look back at the last season", () => {
    assert.equal(core.seasonYearFor(on(2027, 1, 3)), 2026);
    assert.equal(core.seasonYearFor(on(2027, 10, 31)), 2026);
  });
  test("December is its own season", () => {
    assert.equal(core.seasonYearFor(on(2026, 12, 25)), 2026);
  });
});

describe("unlocking", () => {
  test("nothing is open before December", () => {
    assert.deepEqual(unlockedDays(on(2026, 11, 30)), []);
  });
  test("day 1 opens on 1 December", () => {
    assert.deepEqual(unlockedDays(on(2026, 12, 1)), [1]);
  });
  test("mid season opens every day up to today", () => {
    assert.deepEqual(unlockedDays(on(2026, 12, 12)), range(1, 12));
  });
  test("everything stays open after Christmas and into the new year", () => {
    assert.deepEqual(unlockedDays(on(2026, 12, 31)), range(1, 25));
    assert.deepEqual(unlockedDays(on(2027, 1, 3)), range(1, 25));
  });
  test("the next November locks everything again", () => {
    assert.deepEqual(unlockedDays(on(2027, 11, 1)), []);
  });
  test("preview all opens every day regardless of date", () => {
    assert.deepEqual(unlockedDays(on(2026, 11, 10), true), range(1, 25));
  });
});

describe("day status", () => {
  const today = on(2026, 12, 5);
  test("a future day is locked", () => {
    assert.equal(core.dayStatus({ day: 6, today, previewAll: false, opened: [] }), "locked");
  });
  test("an unlocked unopened day is available", () => {
    assert.equal(core.dayStatus({ day: 5, today, previewAll: false, opened: [1] }), "available");
  });
  test("an opened day is opened", () => {
    assert.equal(core.dayStatus({ day: 1, today, previewAll: false, opened: [1] }), "opened");
  });
  test("a stored day that is locked again reads as locked", () => {
    assert.equal(core.dayStatus({ day: 9, today, previewAll: false, opened: [9] }), "locked");
  });
});

describe("countdown figures", () => {
  test("before the season", () => {
    assert.deepEqual(core.seasonState(on(2026, 11, 10)), {
      seasonYear: 2026,
      phase: "before",
      daysUntilStart: 21,
      daysUntilChristmas: 45
    });
  });
  test("during the season", () => {
    const state = core.seasonState(on(2026, 12, 9));
    assert.equal(state.phase, "during");
    assert.equal(state.daysUntilStart, 0);
    assert.equal(state.daysUntilChristmas, 16);
  });
  test("Christmas Day", () => {
    const state = core.seasonState(on(2026, 12, 25));
    assert.equal(state.phase, "christmas");
    assert.equal(state.daysUntilChristmas, 0);
  });
  test("after Christmas", () => {
    assert.equal(core.seasonState(on(2026, 12, 26)).phase, "after");
    assert.equal(core.seasonState(on(2027, 2, 1)).phase, "after");
  });
  test("sleeps until a locked day", () => {
    assert.equal(core.sleepsUntilDay({ day: 12, today: on(2026, 12, 9) }), 3);
    assert.equal(core.sleepsUntilDay({ day: 1, today: on(2026, 11, 30) }), 1);
    assert.equal(core.sleepsUntilDay({ day: 5, today: on(2026, 12, 9) }), 0);
  });
  test("day differences ignore daylight-saving shifts", () => {
    assert.equal(core.daysBetween(on(2026, 10, 24), on(2026, 10, 26)), 2);
    assert.equal(core.daysBetween(on(2026, 3, 7), on(2026, 3, 9)), 2);
  });
});

describe("clock and preview override", () => {
  const now = new Date(2026, 10, 10, 9, 30);
  test("uses the device date by default", () => {
    assert.deepEqual(core.resolveClock({ search: "", now }), {
      today: on(2026, 11, 10),
      previewAll: false,
      isPreview: false
    });
  });
  test("reads the local date just before midnight", () => {
    const late = new Date(2026, 11, 4, 23, 59, 59);
    assert.deepEqual(core.resolveClock({ search: "", now: late }).today, on(2026, 12, 4));
  });
  test("date override replaces today", () => {
    assert.deepEqual(core.resolveClock({ search: "?date=2026-12-05", now }), {
      today: on(2026, 12, 5),
      previewAll: false,
      isPreview: true
    });
  });
  test("an impossible date is ignored", () => {
    ["?date=2026-13-45", "?date=2026-02-30", "?date=tomorrow", "?date="].forEach((search) => {
      assert.deepEqual(core.resolveClock({ search, now }), {
        today: on(2026, 11, 10),
        previewAll: false,
        isPreview: false
      });
    });
  });
  test("preview all is flagged", () => {
    const clock = core.resolveClock({ search: "?preview=all", now });
    assert.equal(clock.previewAll, true);
    assert.equal(clock.isPreview, true);
    assert.deepEqual(clock.today, on(2026, 11, 10));
  });
  test("other preview values do nothing", () => {
    assert.equal(core.resolveClock({ search: "?preview=1", now }).isPreview, false);
  });
});

describe("progress", () => {
  test("the storage key is per season", () => {
    assert.notEqual(core.storageKey(2026), core.storageKey(2027));
    assert.match(core.storageKey(2026), /2026/);
  });
  test("valid stored progress is restored in order", () => {
    assert.deepEqual(core.parseProgress("[3,1]"), [1, 3]);
  });
  test("unreadable data is empty", () => {
    [null, undefined, "", "not json", "{\"a\":1}", "42", "null"].forEach((raw) => {
      assert.deepEqual(core.parseProgress(raw), []);
    });
  });
  test("bad values and duplicates are dropped", () => {
    assert.deepEqual(core.parseProgress('[3, 3, 99, "x", 1, 0, 2.5, -1, 25]'), [1, 3, 25]);
  });
  test("adding a day returns a new sorted list", () => {
    const before = [1, 5];
    const after = core.addOpened(before, 3);
    assert.deepEqual(after, [1, 3, 5]);
    assert.deepEqual(before, [1, 5]);
  });
  test("adding an opened day changes nothing", () => {
    assert.deepEqual(core.addOpened([1, 3], 3), [1, 3]);
  });
  test("progress survives a round trip", () => {
    const opened = core.addOpened(core.addOpened([], 7), 2);
    assert.deepEqual(core.parseProgress(JSON.stringify(opened)), [2, 7]);
  });
});

describe("tree layout", () => {
  const layout = core.treeLayout({ seed: 2512 });
  const ASPECT = 1.5;
  const ornamentsOf = (slots) => slots.filter((slot) => slot.kind === "ornament");
  /* Half the width of the tree in the painting at a height down the stage. */
  const boughHalfWidth = (y) => 0.095 + (y - 0.3) * 0.7;
  /* Points spread over the tree in the painting, and how far each is from
     the nearest ornament, as fractions of the stage width. */
  const treePoints = range(0, 54)
    .flatMap((row) => range(0, 90).map((column) => ({ x: 0.05 + column * 0.01, y: 0.3 + row * 0.01 })))
    .filter((point) => Math.abs(point.x - 0.5) <= boughHalfWidth(point.y) - 0.03);
  const reachTo = (slots) =>
    treePoints.map((point) =>
      Math.min(...ornamentsOf(slots).map((slot) => Math.hypot(point.x - slot.x, (point.y - slot.y) * ASPECT)))
    );
  const typical = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const crowded = (slots) =>
    slots.flatMap((a, i) =>
      slots
        .slice(i + 1)
        .filter((b) => Math.hypot(a.x - b.x, (a.y - b.y) * ASPECT) < 44 / 320)
        .map((b) => `days ${a.day} and ${b.day}`)
    );
  test("places every day exactly once", () => {
    assert.deepEqual(layout.map((slot) => slot.day).sort((a, b) => a - b), range(1, 25));
  });
  test("day 25 is the star at the top, the rest are ornaments", () => {
    const star = layout.find((slot) => slot.day === 25);
    assert.equal(star.kind, "star");
    assert.ok(layout.every((slot) => slot.day === 25 || slot.kind === "ornament"));
    assert.ok(layout.every((slot) => slot.day === 25 || slot.y > star.y));
    assert.equal(star.x, 0.5);
  });
  test("is stable for the same seed", () => {
    assert.deepEqual(core.treeLayout({ seed: 2512 }), layout);
  });
  test("a different seed rearranges the days", () => {
    const other = core.treeLayout({ seed: 7 });
    assert.notDeepEqual(other.map((slot) => slot.day), layout.map((slot) => slot.day));
  });
  test("days are not simply in reading order", () => {
    const ornaments = layout.filter((slot) => slot.kind === "ornament").map((slot) => slot.day);
    assert.notDeepEqual(ornaments, range(1, 24));
  });
  test("everything stays inside the stage with room for a 44px target on a 320px screen", () => {
    const margin = 22 / 320;
    layout.forEach((slot) => {
      assert.ok(slot.x >= margin && slot.x <= 1 - margin, `day ${slot.day} x=${slot.x}`);
      assert.ok(slot.y >= 0.2 && slot.y <= 0.95, `day ${slot.day} y=${slot.y}`);
    });
  });
  test("44px tap targets never overlap, even on a 320px screen", () => {
    assert.deepEqual(crowded(layout), []);
  });
  test("any seed keeps the tap targets apart, on the stage and on the tree's boughs", () => {
    range(1, 100).forEach((seed) => {
      const seeded = core.treeLayout({ seed });
      assert.deepEqual(crowded(seeded), [], `seed ${seed}`);
      ornamentsOf(seeded).forEach((slot) => {
        assert.ok(slot.x >= 22 / 320 && slot.x <= 1 - 22 / 320, `seed ${seed} day ${slot.day} x=${slot.x}`);
        assert.ok(Math.abs(slot.x - 0.5) <= boughHalfWidth(slot.y), `seed ${seed} day ${slot.day} is off the tree`);
        assert.ok(slot.y >= 0.29 && slot.y <= 0.84, `seed ${seed} day ${slot.day} y=${slot.y}`);
      });
    });
  });
  test("ornaments are spread evenly, leaving no bare patch on the tree", () => {
    const reach = reachTo(layout);
    assert.ok(Math.max(...reach) <= 0.106, `a bare patch is ${Math.max(...reach).toFixed(4)} from any ornament`);
    assert.ok(typical(reach) <= 0.055, `the tree is typically ${typical(reach).toFixed(4)} from an ornament`);
  });
  test("any seed spreads the ornaments evenly", () => {
    range(1, 40).forEach((seed) => {
      const reach = reachTo(core.treeLayout({ seed }));
      assert.ok(typical(reach) <= 0.056, `seed ${seed}: the tree is typically ${typical(reach).toFixed(4)} from an ornament`);
    });
  });
  test("ornaments do not hang in level rows", () => {
    const heights = ornamentsOf(layout).map((slot) => slot.y);
    const mostAtOneLevel = Math.max(...heights.map((y) => heights.filter((other) => Math.abs(other - y) <= 0.004).length));
    assert.ok(mostAtOneLevel <= 3, `${mostAtOneLevel} ornaments hang level with each other`);
  });
  test("the left of the tree is not a mirror of the right", () => {
    const ornaments = ornamentsOf(layout);
    const mirrorMiss = ornaments.map((slot) =>
      Math.min(...ornaments.map((other) => Math.hypot(1 - slot.x - other.x, (slot.y - other.y) * ASPECT)))
    );
    const typicalMiss = mirrorMiss.reduce((sum, miss) => sum + miss, 0) / mirrorMiss.length;
    assert.ok(typicalMiss >= 0.02, `mirror images are only ${typicalMiss.toFixed(4)} apart`);
  });
  test("ornaments shrink by a tenth from the foot of the tree to the top", () => {
    const byHeight = ornamentsOf(layout).slice().sort((a, b) => a.y - b.y);
    const highest = byHeight[0];
    const lowest = byHeight[byHeight.length - 1];
    assert.ok(lowest.scale > 0.99 && lowest.scale <= 1, `lowest is ${lowest.scale}`);
    assert.ok(highest.scale >= 0.9 && highest.scale < 0.91, `highest is ${highest.scale}`);
  });
  test("an ornament is never larger than one hanging below it", () => {
    const byHeight = ornamentsOf(layout).slice().sort((a, b) => a.y - b.y);
    byHeight.slice(1).forEach((lower, index) => {
      assert.ok(byHeight[index].scale <= lower.scale, `day ${byHeight[index].day} outsizes day ${lower.day}`);
    });
  });
  test("each ornament's size follows its scale, and the star keeps its own", () => {
    ornamentsOf(layout).forEach((slot) => {
      assert.ok(Math.abs(slot.size - core.ORNAMENT_SIZE * slot.scale) < 0.0001, `day ${slot.day} size ${slot.size}`);
    });
    const star = layout.find((slot) => slot.kind === "star");
    assert.equal(star.scale, 1);
    assert.equal(star.size, core.STAR_SIZE);
  });
});

describe("moon phase", () => {
  test("full moon on Christmas Eve 2026", () => {
    const moon = core.moonPhase(on(2026, 12, 24));
    assert.ok(moon.illumination > 0.95, `illumination ${moon.illumination}`);
  });
  test("new moon on 9 December 2026", () => {
    assert.ok(core.moonPhase(on(2026, 12, 9)).illumination < 0.05);
  });
  test("waxing half moon about a week before the full moon", () => {
    const moon = core.moonPhase(on(2026, 12, 17));
    assert.equal(moon.waxing, true);
    assert.ok(moon.illumination > 0.35 && moon.illumination < 0.7, `illumination ${moon.illumination}`);
  });
  test("waning after the full moon", () => {
    assert.equal(core.moonPhase(on(2026, 12, 28)).waxing, false);
  });
  /* The last quarter fell at 06:08 UTC on 1 December 2026 (US Naval
     Observatory), so by that evening the moon was a waning crescent. */
  test("a waning crescent, just under half lit, on the evening of 1 December 2026", () => {
    const moon = core.moonPhase(on(2026, 12, 1));
    assert.equal(moon.waxing, false);
    assert.ok(moon.illumination > 0.38 && moon.illumination < 0.48, `illumination ${moon.illumination}`);
  });
  test("a thin waning crescent four days before the new moon", () => {
    const moon = core.moonPhase(on(2026, 12, 5));
    assert.equal(moon.waxing, false);
    assert.ok(moon.illumination > 0.05 && moon.illumination < 0.13, `illumination ${moon.illumination}`);
  });
  test("each phase falls within the hour of its published time", () => {
    const at = (day, hour, minute) => core.moonPhase(day, { hour: hour + minute / 60 });
    const hour = 1 / 24 / 29.53;
    assert.ok(Math.abs(at(on(2026, 12, 1), 6, 8).phase - 0.75) < hour, "last quarter, 1 December 06:08 UTC");
    assert.ok(Math.min(at(on(2026, 12, 9), 0, 52).phase, 1 - at(on(2026, 12, 9), 0, 52).phase) < hour, "new moon, 9 December 00:52 UTC");
    assert.ok(Math.abs(at(on(2026, 12, 17), 5, 42).phase - 0.25) < hour, "first quarter, 17 December 05:42 UTC");
    assert.ok(Math.abs(at(on(2026, 12, 24), 1, 28).phase - 0.5) < hour, "full moon, 24 December 01:28 UTC");
  });
  /* Nine in the evening of 1 December comes 21 hours earlier in Auckland
     (08:00 UTC) than in Los Angeles (05:00 UTC on the 2nd), and the waning
     moon loses about a tenth of its light in that time. */
  test("the moon is shown as it is in the viewer's own evening", () => {
    const auckland = core.moonPhase(on(2026, 12, 1), { utcOffsetMinutes: 13 * 60 });
    const losAngeles = core.moonPhase(on(2026, 12, 1), { utcOffsetMinutes: -8 * 60 });
    assert.ok(auckland.illumination > 0.47 && auckland.illumination < 0.5, `Auckland ${auckland.illumination}`);
    assert.ok(losAngeles.illumination > 0.37 && losAngeles.illumination < 0.42, `Los Angeles ${losAngeles.illumination}`);
  });
  test("the lit share matches the shape that the phase draws", () => {
    range(1, 31).forEach((day) => {
      const moon = core.moonPhase(on(2026, 12, day));
      const drawn = (1 - Math.cos(2 * Math.PI * moon.phase)) / 2;
      assert.ok(Math.abs(drawn - moon.illumination) < 1e-9, `day ${day}`);
      assert.equal(moon.waxing, moon.phase < 0.5);
    });
  });
});

describe("messages", () => {
  test("plaque before the season counts sleeps to the first ornament", () => {
    assert.deepEqual(core.plaqueText(core.seasonState(on(2026, 11, 10))), {
      headline: "21 sleeps",
      detail: "until the first ornament"
    });
  });
  test("plaque uses the singular for one sleep", () => {
    assert.equal(core.plaqueText(core.seasonState(on(2026, 11, 30))).headline, "1 sleep");
    assert.equal(core.plaqueText(core.seasonState(on(2026, 12, 24))).headline, "1 sleep");
  });
  test("plaque during the season counts sleeps to Christmas", () => {
    assert.deepEqual(core.plaqueText(core.seasonState(on(2026, 12, 9))), {
      headline: "16 sleeps",
      detail: "until Christmas"
    });
  });
  test("plaque greets on and after Christmas Day", () => {
    assert.equal(core.plaqueText(core.seasonState(on(2026, 12, 25))).headline, "Merry Christmas");
    assert.equal(core.plaqueText(core.seasonState(on(2027, 1, 2))).headline, "Merry Christmas");
  });
  test("locked message gives the date and the wait", () => {
    assert.equal(
      core.lockedMessage({ day: 12, today: on(2026, 12, 9) }),
      "Opens on December 12, 3 sleeps to go"
    );
    assert.equal(
      core.lockedMessage({ day: 10, today: on(2026, 12, 9) }),
      "Opens on December 10, 1 sleep to go"
    );
  });
  test("card kicker counts down to Christmas", () => {
    assert.equal(core.cardKicker(1), "24 days to Christmas");
    assert.equal(core.cardKicker(23), "2 days to Christmas");
    assert.equal(core.cardKicker(24), "Christmas Eve");
    assert.equal(core.cardKicker(25), "Christmas Day");
  });
  test("accessible label states the day and what will happen", () => {
    const today = on(2026, 12, 9);
    assert.equal(core.dayLabel({ day: 12, status: "locked", today }), "December 12, locked. Opens in 3 sleeps");
    assert.equal(core.dayLabel({ day: 9, status: "available", today }), "December 9, ready to open");
    assert.equal(core.dayLabel({ day: 2, status: "opened", today }), "December 2, opened. Show again");
  });
  test("the preview notice gives the date in US order", () => {
    assert.equal(core.previewNotice({ previewAll: false, today: on(2026, 12, 9) }), "Preview: December 9, 2026");
    assert.equal(core.previewNotice({ previewAll: true, today: on(2026, 12, 9) }), "Preview: every day open");
  });
  test("an activity that needs a grown-up says so in its heading", () => {
    assert.equal(core.tryLabel({ adultHelp: true }), "Try this with a grown-up");
    assert.equal(core.tryLabel({ adultHelp: false }), "Try this today");
  });
});

describe("first-screen paintings", () => {
  const background = "assets/images/background.jpg";
  const ribbon = "assets/images/ui/banner.png";
  const scenery = [background, ribbon];
  const settleAll = (awaited, items) => items.reduce(core.artSettled, awaited);

  test("the scenery and every ornament are each awaited", () => {
    assert.deepEqual(core.awaitArt({ scenery, days: [1, 2, 25] }), [
      background,
      ribbon,
      core.ornamentArt(1),
      core.ornamentArt(2),
      core.ornamentArt(25)
    ]);
  });
  test("the scene stays veiled while the background is still loading", () => {
    const awaited = settleAll(core.awaitArt({ scenery, days: [1, 2] }), [ribbon, core.ornamentArt(1), core.ornamentArt(2)]);
    assert.deepEqual(awaited, [background]);
    assert.equal(core.sceneRevealed({ awaited, timedOut: false }), false);
  });
  test("ornaments that share one painting are still awaited one by one", () => {
    const awaited = settleAll(core.awaitArt({ scenery, days: [1, 2, 3] }), [background, ribbon, core.ornamentArt(1)]);
    assert.deepEqual(awaited, [core.ornamentArt(2), core.ornamentArt(3)]);
    assert.equal(core.sceneRevealed({ awaited, timedOut: false }), false);
  });
  test("the scene is revealed once every painting has loaded or failed", () => {
    const awaited = settleAll(core.awaitArt({ scenery, days: [1, 2] }), [background, ribbon, core.ornamentArt(1), core.ornamentArt(2)]);
    assert.deepEqual(awaited, []);
    assert.equal(core.sceneRevealed({ awaited, timedOut: false }), true);
  });
  test("the scene is revealed at the wait limit even if paintings are still loading", () => {
    assert.equal(core.sceneRevealed({ awaited: [background], timedOut: true }), true);
  });
  test("a painting nobody is waiting for changes nothing", () => {
    assert.deepEqual(core.artSettled([background], core.ornamentArt(4)), [background]);
  });
  test("settling a painting leaves the earlier list untouched", () => {
    const awaited = core.awaitArt({ scenery, days: [] });
    core.artSettled(awaited, background);
    assert.deepEqual(awaited, [background, ribbon]);
  });
  test("the wait limit is long enough for a slow connection and short enough not to look broken", () => {
    assert.ok(core.ART_WAIT_MS >= 2000 && core.ART_WAIT_MS <= 8000, `limit is ${core.ART_WAIT_MS}ms`);
  });
});

describe("chimney smoke", () => {
  const heights = range(0, 20).map((step) => step / 20);
  const moments = range(0, 60).map((step) => step * 0.37);
  const crestAt = (seconds) =>
    heights
      .filter((rise) => rise >= 0.4)
      .reduce((best, rise) =>
        core.smokeSway({ rise, seconds, phase: 0 }) > core.smokeSway({ rise: best, seconds, phase: 0 }) ? rise : best
      );

  test("smoke stays attached where it leaves the chimney", () => {
    assert.equal(core.smokeFreedom(0), 0);
    moments.forEach((seconds) => assert.equal(Math.abs(core.smokeSway({ rise: 0, seconds, phase: 0.3 })), 0));
  });
  test("smoke moves more freely the higher it has risen", () => {
    heights.slice(1).forEach((rise, index) => {
      assert.ok(core.smokeFreedom(rise) >= core.smokeFreedom(heights[index]), `freedom falls at ${rise}`);
    });
    assert.equal(core.smokeFreedom(1), 1);
  });
  test("sway never exceeds its full reach", () => {
    heights.forEach((rise) =>
      moments.forEach((seconds) => {
        assert.ok(Math.abs(core.smokeSway({ rise, seconds, phase: 0 })) <= 1);
      })
    );
  });
  test("ripples travel up the plume", () => {
    const start = moments.find((seconds) => crestAt(seconds) >= 0.5 && crestAt(seconds) <= 0.7);
    assert.ok(crestAt(start + 0.5) > crestAt(start), `crest went from ${crestAt(start)} to ${crestAt(start + 0.5)}`);
  });
  test("two chimneys do not sway in step", () => {
    assert.notEqual(
      core.smokeSway({ rise: 0.8, seconds: 3, phase: 0 }),
      core.smokeSway({ rise: 0.8, seconds: 3, phase: 0.37 })
    );
  });
  test("the two rising layers always add up to one whole plume", () => {
    moments.forEach((seconds) => {
      const layers = core.smokeLayers({ seconds, phase: 0.37 });
      assert.equal(layers.length, 2);
      assert.ok(Math.abs(layers[0].weight + layers[1].weight - 1) < 1e-9, `weights at ${seconds}s`);
      layers.forEach((layer) => assert.ok(layer.shift >= 0 && layer.shift < 1 && layer.weight >= 0));
    });
  });
  test("a layer cannot be seen at the moment it starts again from the chimney", () => {
    range(0, 400).forEach((step) => {
      core.smokeLayers({ seconds: step * 0.05, phase: 0 }).forEach((layer) => {
        if (layer.shift < 0.02 || layer.shift > 0.98) assert.ok(layer.weight < 0.05, `weight ${layer.weight}`);
      });
    });
  });
  test("smoke only ever rises", () => {
    range(0, 400).forEach((step) => {
      const now = core.smokeLayers({ seconds: step * 0.05, phase: 0 });
      const soon = core.smokeLayers({ seconds: step * 0.05 + 0.05, phase: 0 });
      now.forEach((layer, index) => {
        const restarted = soon[index].shift < layer.shift;
        assert.ok(soon[index].shift > layer.shift || (restarted && layer.shift > 0.9), `layer ${index} fell at step ${step}`);
      });
    });
  });
});

describe("sounds", () => {
  test("opening a day for the first time chimes", () => {
    assert.equal(core.pressSound("available"), "chime");
  });
  test("looking at an opened day again chimes too", () => {
    assert.equal(core.pressSound("opened"), "chime");
  });
  test("a locked day answers with the locked tone", () => {
    assert.equal(core.pressSound("locked"), "locked");
  });
  test("a running audio output is played through as it is", () => {
    assert.equal(core.audioStep({ state: "running", hiddenSinceMade: false }), "play");
  });
  test("a sleeping or interrupted audio output is woken before a sound is played", () => {
    assert.equal(core.audioStep({ state: "suspended", hiddenSinceMade: false }), "wake");
    assert.equal(core.audioStep({ state: "interrupted", hiddenSinceMade: false }), "wake");
  });
  test("an audio output is replaced once the page has been hidden, whatever state it reports", () => {
    ["running", "suspended", "interrupted", "closed"].forEach((state) => {
      assert.equal(core.audioStep({ state, hiddenSinceMade: true }), "renew", state);
    });
  });
  test("a closed audio output is replaced", () => {
    assert.equal(core.audioStep({ state: "closed", hiddenSinceMade: false }), "renew");
  });
  test("an audio output is kept while its last sound may still be ringing", () => {
    assert.equal(core.audioStep({ state: "running", hiddenSinceMade: false, idleSeconds: 0 }), "play");
    assert.equal(core.audioStep({ state: "running", hiddenSinceMade: false, idleSeconds: 1.6 }), "play");
    assert.equal(core.audioStep({ state: "suspended", hiddenSinceMade: false, idleSeconds: 1.6 }), "wake");
  });
  test("an audio output left idle is replaced, as a reload would replace it", () => {
    ["running", "suspended", "interrupted"].forEach((state) => {
      assert.equal(core.audioStep({ state, hiddenSinceMade: false, idleSeconds: 5 }), "renew", state);
    });
  });
});

describe("audio readout", () => {
  test("the readout is shown only when the address asks for it", () => {
    assert.equal(core.audioReadoutWanted("?audio=show"), true);
    assert.equal(core.audioReadoutWanted("?date=2026-12-09&audio=show"), true);
    assert.equal(core.audioReadoutWanted(""), false);
    assert.equal(core.audioReadoutWanted("?audio=hide"), false);
    assert.equal(core.audioReadoutWanted("?preview=all"), false);
  });
  test("before any press the readout says so", () => {
    const lines = core.audioReadout({ scripts: "core v13 app v17", soundOn: true, made: 0, press: null, now: null });
    assert.deepEqual(lines, ["scripts core v13 app v17", "sound on, outputs made 0", "no press yet", "output: none"]);
  });
  test("the first press reports that there was no output to reuse", () => {
    const lines = core.audioReadout({
      scripts: "core v13 app v17",
      soundOn: true,
      made: 1,
      press: { step: "renew", state: null, hiddenSinceMade: false, idleSeconds: null },
      now: { state: "running", clockSeconds: 0.58, wallSeconds: 0.6 }
    });
    assert.equal(lines[2], "last press: renew (no output before)");
    assert.equal(lines[3], "output: running, clock moved 0.58s in 0.60s");
  });
  test("a later press reports what it found and what it did", () => {
    const lines = core.audioReadout({
      scripts: "core v13 app v17",
      soundOn: false,
      made: 3,
      press: { step: "renew", state: "running", hiddenSinceMade: true, idleSeconds: 12.34 },
      now: { state: "running", clockSeconds: 0, wallSeconds: 0.61 }
    });
    assert.equal(lines[1], "sound off, outputs made 3");
    assert.equal(lines[2], "last press: renew (found running, hidden yes, idle 12.3s)");
    assert.equal(lines[3], "output: running, clock moved 0.00s in 0.61s");
  });
});

describe("lamp light", () => {
  const overAMinute = range(0, 1800).map((frame) => frame / 30);
  const glowAt = (seconds, phase = 0) => core.lampGlow({ seconds, phase });

  test("the glow stays between its dimmest and its brightest", () => {
    overAMinute.forEach((seconds) => {
      const glow = glowAt(seconds);
      assert.ok(glow >= 0 && glow <= 1, `glow ${glow} at ${seconds}s`);
    });
  });
  test("the flame uses most of its range within a minute", () => {
    const glows = overAMinute.map((seconds) => glowAt(seconds));
    assert.ok(Math.max(...glows) > 0.85, `brightest ${Math.max(...glows)}`);
    assert.ok(Math.min(...glows) < 0.15, `dimmest ${Math.min(...glows)}`);
  });
  test("the flame is never still for as long as two seconds", () => {
    range(0, 58).forEach((start) => {
      const glows = range(0, 60).map((frame) => glowAt(start + frame / 30));
      assert.ok(Math.max(...glows) - Math.min(...glows) > 0.1, `still from ${start}s`);
    });
  });
  test("the light wavers gently and never flashes", () => {
    overAMinute.slice(1).forEach((seconds, index) => {
      const step = Math.abs(glowAt(seconds) - glowAt(overAMinute[index]));
      assert.ok(step < 0.08, `jumped ${step} at ${seconds}s`);
    });
  });
  test("two lamps do not waver in step", () => {
    const together = overAMinute.filter((seconds) => Math.abs(glowAt(seconds, 0) - glowAt(seconds, 0.41)) < 0.02);
    assert.ok(together.length < overAMinute.length / 4, `${together.length} of ${overAMinute.length} moments match`);
  });
});
