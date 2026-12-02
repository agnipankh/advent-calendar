(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.AdventCore = api;
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const TOTAL_DAYS = 25;
  const CHRISTMAS_DAY = 25;
  const DECEMBER = 12;
  const MS_PER_DAY = 86400000;

  const toLocalDay = (date) => ({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate()
  });

  const utcMs = ({ year, month, day }) => Date.UTC(year, month - 1, day);

  const daysBetween = (from, to) => Math.round((utcMs(to) - utcMs(from)) / MS_PER_DAY);

  const parseDay = (text) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text || "");
    if (!match) return null;
    const candidate = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
    const roundTrip = new Date(utcMs(candidate));
    const isRealDate =
      roundTrip.getUTCFullYear() === candidate.year &&
      roundTrip.getUTCMonth() + 1 === candidate.month &&
      roundTrip.getUTCDate() === candidate.day;
    return isRealDate ? candidate : null;
  };

  /* Product choice: the date on which the calendar resets for a new season.
     From this month onward the page shows the coming December, locked.
     Before it, the page shows last December with every day open. */
  const SEASON_RESET_MONTH = 11;
  const seasonYearFor = (today) =>
    today.month >= SEASON_RESET_MONTH ? today.year : today.year - 1;

  const decemberDay = (today, day) => ({ year: seasonYearFor(today), month: DECEMBER, day });

  const resolveClock = ({ search, now }) => {
    const params = new URLSearchParams(search || "");
    const override = parseDay(params.get("date"));
    const previewAll = params.get("preview") === "all";
    return {
      today: override || toLocalDay(now),
      previewAll,
      isPreview: previewAll || override !== null
    };
  };

  const sleepsUntilDay = ({ day, today }) =>
    Math.max(0, daysBetween(today, decemberDay(today, day)));

  const isUnlocked = ({ day, today, previewAll }) =>
    previewAll === true || sleepsUntilDay({ day, today }) === 0;

  const dayStatus = ({ day, today, previewAll, opened }) => {
    if (!isUnlocked({ day, today, previewAll })) return "locked";
    return opened.includes(day) ? "opened" : "available";
  };

  const seasonState = (today) => {
    const untilStart = daysBetween(today, decemberDay(today, 1));
    const untilChristmas = daysBetween(today, decemberDay(today, CHRISTMAS_DAY));
    const phase =
      untilStart > 0 ? "before" : untilChristmas > 0 ? "during" : untilChristmas === 0 ? "christmas" : "after";
    return {
      seasonYear: seasonYearFor(today),
      phase,
      daysUntilStart: Math.max(0, untilStart),
      daysUntilChristmas: Math.max(0, untilChristmas)
    };
  };

  const storageKey = (seasonYear) => `advent-calendar:${seasonYear}:opened`;

  const isCalendarDay = (value) => Number.isInteger(value) && value >= 1 && value <= TOTAL_DAYS;

  const sortedUnique = (days) => [...new Set(days)].sort((a, b) => a - b);

  const parseProgress = (raw) => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? sortedUnique(parsed.filter(isCalendarDay)) : [];
    } catch (error) {
      return [];
    }
  };

  const addOpened = (opened, day) => sortedUnique([...opened, day]);

  const seededRandom = (seed) => {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    };
  };

  const shuffled = (items, random) =>
    items
      .map((item) => ({ item, order: random() }))
      .sort((a, b) => a.order - b.order)
      .map(({ item }) => item);

  /* Fractions of the 2:3 stage, fitted to the tree in the background
     painting (tip at 20% down, lowest boughs at 87%). The scene painter
     reads the same values for its lights and its fallback tree.

     Ornaments start on the rows, are each nudged by up to `stagger` so the
     tree does not look like a grid, and are then eased apart until every
     tap target is clear of the others. `edgeSlack` and `rowSlack` are how
     far a nudged ornament may sit beyond the ends of the rows. */
  const TREE = {
    star: { x: 0.5, y: 0.2 },
    rows: [
      { count: 2, halfWidth: 0.075 },
      { count: 3, halfWidth: 0.15 },
      { count: 4, halfWidth: 0.225 },
      { count: 5, halfWidth: 0.3 },
      { count: 5, halfWidth: 0.35 },
      { count: 5, halfWidth: 0.4 }
    ],
    firstRowY: 0.318,
    rowGap: 0.099,
    stagger: { x: 0.035, y: 0.022 },
    edgeSlack: 0.01,
    rowSlack: 0.015,
    /* Product choice: how much smaller the highest ornaments are than the
       lowest, as if the top of the tree were further away. */
    topShrink: 0.1
  };
  /* Painted ball diameter at the foot of the tree and star width, as
     fractions of the stage width. style.css sizes the sprites to match. */
  const ORNAMENT_SIZE = 0.102;
  const STAR_SIZE = 0.16;
  const STAGE_ASPECT = 1.5;
  /* A 44px tap target on the narrowest stage (320px), as fractions of the
     stage width. Ornament targets are this wide; the star's is STAR_SIZE. */
  const TAP_TARGET = 44 / 320;
  const CLEARANCE = 0.002;
  const SETTLE_PASSES = 400;

  const round4 = (value) => Math.round(value * 10000) / 10000;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  const lastRowY = TREE.firstRowY + (TREE.rows.length - 1) * TREE.rowGap;

  /* Half the width of the rows at a height down the stage. */
  const rowHalfWidthAt = (y) => {
    const along = clamp((y - TREE.firstRowY) / TREE.rowGap, 0, TREE.rows.length - 1);
    const above = Math.min(TREE.rows.length - 2, Math.floor(along));
    const from = TREE.rows[above].halfWidth;
    return from + (TREE.rows[above + 1].halfWidth - from) * (along - above);
  };

  const ontoTree = ({ x, y }) => {
    const height = clamp(y, TREE.firstRowY - TREE.rowSlack, lastRowY + TREE.rowSlack);
    const reach = Math.min(rowHalfWidthAt(height) + TREE.edgeSlack, 0.5 - TAP_TARGET / 2 - CLEARANCE);
    return { x: clamp(x, 0.5 - reach, 0.5 + reach), y: height };
  };

  const apart = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * STAGE_ASPECT);

  const isClear = (spots) =>
    spots.every(
      (spot, index) =>
        apart(spot, TREE.star) >= (TAP_TARGET + STAR_SIZE) / 2 &&
        spots.slice(index + 1).every((other) => apart(spot, other) >= TAP_TARGET)
    );

  /* Moves `spot` directly away from `from` until they are `gap` apart. */
  const pushedFrom = (spot, from, gap) => {
    const distance = apart(spot, from);
    if (distance >= gap || distance === 0) return spot;
    const step = (gap - distance) / distance;
    return { x: spot.x + (spot.x - from.x) * step, y: spot.y + (spot.y - from.y) * step };
  };

  /* One pass of easing apart: every spot steps away from each neighbour that
     is too close, and from the star, and is then held on the tree. Spots are
     updated in place, one after another, because each step depends on where
     the earlier ones have just moved to. */
  const easedApart = (spots) => {
    const eased = spots.map((spot) => ({ ...spot }));
    eased.forEach((spot, index) => {
      eased.forEach((other, otherIndex) => {
        if (otherIndex <= index) return;
        const gap = TAP_TARGET + CLEARANCE;
        const short = gap - apart(spot, other);
        if (short <= 0) return;
        const away = pushedFrom(spot, other, apart(spot, other) + short / 2);
        const back = pushedFrom(other, spot, apart(spot, other) + short / 2);
        Object.assign(spot, away);
        Object.assign(other, back);
      });
      Object.assign(spot, ontoTree(pushedFrom(spot, TREE.star, (TAP_TARGET + STAR_SIZE) / 2 + CLEARANCE)));
    });
    return eased;
  };

  /* Positions are published to four decimal places, so they are judged
     clear only once they are clear as published. */
  const published = (spots) => spots.map(({ x, y }) => ({ x: round4(x), y: round4(y) }));

  const settled = (spots, passes) =>
    passes === 0 || isClear(published(spots)) ? spots : settled(easedApart(spots), passes - 1);

  /* 1 at the lowest row, shrinking steadily to 1 - topShrink at the highest. */
  const ornamentScale = (y) =>
    1 - TREE.topShrink * clamp((lastRowY - y) / (lastRowY - TREE.firstRowY), 0, 1);

  const treeLayout = ({ seed }) => {
    const random = seededRandom(seed);
    const nudge = (amount) => (random() * 2 - 1) * amount;
    const onRows = TREE.rows.flatMap((row, rowIndex) =>
      Array.from({ length: row.count }, (_, column) => ({
        x: 0.5 - row.halfWidth + (2 * row.halfWidth * column) / (row.count - 1),
        y: TREE.firstRowY + rowIndex * TREE.rowGap
      }))
    );
    const nudged = onRows.map((spot) => ontoTree({ x: spot.x + nudge(TREE.stagger.x), y: spot.y + nudge(TREE.stagger.y) }));
    const staggered = published(settled(nudged, SETTLE_PASSES));
    const spots = isClear(staggered) ? staggered : published(onRows);
    const days = shuffled(Array.from({ length: spots.length }, (_, index) => index + 1), random);
    const ornaments = spots.map((spot, index) => {
      const scale = round4(ornamentScale(spot.y));
      return { day: days[index], kind: "ornament", ...spot, scale, size: round4(ORNAMENT_SIZE * scale) };
    });
    return [{ day: CHRISTMAS_DAY, kind: "star", ...TREE.star, scale: 1, size: STAR_SIZE }, ...ornaments];
  };

  const SYNODIC_MONTH_DAYS = 29.530588853;
  const REFERENCE_NEW_MOON_JD = 2451550.1;
  const UNIX_EPOCH_JD = 2440587.5;

  const moonPhase = (today) => {
    const noonJd = (utcMs(today) + MS_PER_DAY / 2) / MS_PER_DAY + UNIX_EPOCH_JD;
    const cycles = (noonJd - REFERENCE_NEW_MOON_JD) / SYNODIC_MONTH_DAYS;
    const phase = cycles - Math.floor(cycles);
    return {
      phase,
      illumination: (1 - Math.cos(2 * Math.PI * phase)) / 2,
      waxing: phase < 0.5
    };
  };

  /* Product choice: how long the first screen stays veiled waiting for its
     paintings. Past this it is shown with the code-drawn stand-ins, and a
     painting that arrives later replaces its stand-in in view. */
  const ART_WAIT_MS = 4000;

  /* Each ornament is awaited in its own right: several share one image
     file, but each shows its painting at its own moment. */
  const ornamentArt = (day) => `ornament ${day}`;

  const awaitArt = ({ scenery, days }) => [...scenery, ...days.map(ornamentArt)];

  const artSettled = (awaited, source) => awaited.filter((candidate) => candidate !== source);

  const sceneRevealed = ({ awaited, timedOut }) => timedOut === true || awaited.length === 0;

  /* Chimney smoke. The scene moves the painted smoke itself, so these rules
     only say how far each part of a plume is from where it was painted.
     `rise` runs from 0 where smoke leaves the chimney to 1 at the plume's
     top; `phase` (0 to 1) keeps one chimney out of step with another.

     Product choices: how long one ripple takes to pass a point, how many
     ripples a plume holds, how long a wisp takes to drift its full lift,
     and how far up the plume stays rooted to the chimney. */
  const SMOKE = { swaySeconds: 7, ripples: 1.25, liftSeconds: 6, rooted: 0.4 };
  const TURN = Math.PI * 2;

  const fraction = (value) => value - Math.floor(value);

  /* 0 at the chimney, easing up to 1 once the smoke is clear of it. */
  const smokeFreedom = (rise) => {
    const along = clamp(rise / SMOKE.rooted, 0, 1);
    return along * along * (3 - 2 * along);
  };

  /* Sideways sway, from -1 to 1 of its full reach. Ripples move upward. */
  const smokeSway = ({ rise, seconds, phase }) =>
    smokeFreedom(rise) * Math.sin(TURN * (rise * SMOKE.ripples - seconds / SMOKE.swaySeconds + phase));

  /* Rising is shown as two copies of the plume, half a cycle apart. Each
     drifts upward as `shift` goes from 0 to 1, is at full strength halfway,
     and has faded out by the time it starts again, so the restart is never
     seen and the smoke seems to rise without end. */
  const smokeLayers = ({ seconds, phase }) =>
    [0, 0.5].map((offset) => {
      const shift = fraction(seconds / SMOKE.liftSeconds + phase + offset);
      return { shift, weight: 1 - Math.abs(2 * shift - 1) };
    });

  const sleeps = (count) => `${count} ${count === 1 ? "sleep" : "sleeps"}`;

  const plaqueText = (state) => {
    if (state.phase === "before") {
      return { headline: sleeps(state.daysUntilStart), detail: "until the first ornament" };
    }
    if (state.phase === "during") {
      return { headline: sleeps(state.daysUntilChristmas), detail: "until Christmas" };
    }
    return { headline: "Merry Christmas", detail: "every ornament is open" };
  };

  const lockedMessage = ({ day, today }) =>
    `Opens on ${day} December, ${sleeps(sleepsUntilDay({ day, today }))} to go`;

  const cardKicker = (day) => {
    if (day === CHRISTMAS_DAY) return "Christmas Day";
    if (day === CHRISTMAS_DAY - 1) return "Christmas Eve";
    return `${CHRISTMAS_DAY - day} days to Christmas`;
  };

  const dayLabel = ({ day, status, today }) => {
    if (status === "locked") {
      return `${day} December, locked. Opens in ${sleeps(sleepsUntilDay({ day, today }))}`;
    }
    return status === "opened" ? `${day} December, opened. Show again` : `${day} December, ready to open`;
  };

  return {
    TOTAL_DAYS,
    TREE,
    ORNAMENT_SIZE,
    STAR_SIZE,
    seededRandom,
    shuffled,
    toLocalDay,
    parseDay,
    daysBetween,
    seasonYearFor,
    resolveClock,
    isUnlocked,
    seasonState,
    sleepsUntilDay,
    dayStatus,
    storageKey,
    parseProgress,
    addOpened,
    treeLayout,
    moonPhase,
    ART_WAIT_MS,
    ornamentArt,
    awaitArt,
    artSettled,
    sceneRevealed,
    smokeFreedom,
    smokeSway,
    smokeLayers,
    plaqueText,
    lockedMessage,
    cardKicker,
    dayLabel
  };
});
