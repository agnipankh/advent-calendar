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
     reads the rows for its lights and its fallback tree.

     `boughs` is the outline of the tree where ornaments may hang, as
     half-widths at heights down the stage. An ornament's centre is kept
     `inset` inside it and between `highest` and `lowest`. */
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
    boughs: [
      { y: 0.275, half: 0.06 },
      { y: 0.3, half: 0.09 },
      { y: 0.4, half: 0.16 },
      { y: 0.5, half: 0.23 },
      { y: 0.6, half: 0.3 },
      { y: 0.7, half: 0.37 },
      { y: 0.8, half: 0.44 },
      { y: 0.865, half: 0.465 }
    ],
    hang: { highest: 0.3, lowest: 0.835, inset: 0.012 },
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
  const STAR_CLEARANCE = (TAP_TARGET + STAR_SIZE) / 2;
  const CLEARANCE = 0.002;
  const SETTLE_PASSES = 400;
  /* Ornaments are placed as blue noise: scattered at random over the tree,
     then spread until each sits in the middle of the patch of tree nearest
     to it (Lloyd's method, as used for stippling). That keeps the scatter
     irregular but leaves no clumps or bare patches. `SPREAD_PASSES` rounds
     of spreading are enough for the pattern to stop changing; `TREE_GRAIN`
     is the spacing of the points that stand for the tree's surface. */
  const SPREAD_PASSES = 40;
  const TREE_GRAIN = 0.016;
  /* An even scatter sometimes settles into level, mirrored rows, which
     looks arranged by hand. One counts as arranged if more than
     `levelLimit` ornaments hang within `level` of the same height, or if
     reflecting the tree left to right lands each ornament, on average,
     within `mirrorMiss` of another. Up to `tries` scatters are made to
     find one that is not. */
  const ARRANGED = { level: 0.004, levelLimit: 3, mirrorMiss: 0.02, tries: 8 };

  const round4 = (value) => Math.round(value * 10000) / 10000;
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  const steps = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);

  const lastRowY = TREE.firstRowY + (TREE.rows.length - 1) * TREE.rowGap;
  const boughsTop = TREE.boughs[0].y;
  const boughsFoot = TREE.boughs[TREE.boughs.length - 1].y;

  /* Half the width of the boughs at a height down the stage. */
  const boughHalfWidthAt = (y) => {
    const height = clamp(y, boughsTop, boughsFoot);
    const below = Math.max(1, TREE.boughs.findIndex((bough) => bough.y >= height));
    const from = TREE.boughs[below - 1];
    const to = TREE.boughs[below];
    return from.half + ((to.half - from.half) * (height - from.y)) / (to.y - from.y);
  };

  const apart = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * STAGE_ASPECT);

  /* Points that stand for the surface of the tree, clear of the star. */
  const treePoints = steps(boughsTop, boughsFoot, TREE_GRAIN / STAGE_ASPECT).flatMap((y) =>
    steps(0, 1, TREE_GRAIN)
      .map((x) => ({ x, y }))
      .filter((point) => Math.abs(point.x - 0.5) <= boughHalfWidthAt(y) && apart(point, TREE.star) >= STAR_CLEARANCE - TREE_GRAIN * 2)
  );

  const ontoTree = ({ x, y }) => {
    const height = clamp(y, TREE.hang.highest, TREE.hang.lowest);
    const reach = Math.min(boughHalfWidthAt(height) - TREE.hang.inset, 0.5 - TAP_TARGET / 2 - CLEARANCE);
    return { x: clamp(x, 0.5 - reach, 0.5 + reach), y: height };
  };

  /* One round of spreading: each spot moves to the middle of the tree
     points that are nearer to it than to any other spot. The tallies are
     filled in place while the points are counted. */
  const spreadOnce = (spots) => {
    const tallies = spots.map(() => ({ x: 0, y: 0, count: 0 }));
    treePoints.forEach((point) => {
      const nearest = spots.reduce(
        (best, spot, index) => {
          const across = point.x - spot.x;
          const down = (point.y - spot.y) * STAGE_ASPECT;
          const distance = across * across + down * down;
          return distance < best.distance ? { index, distance } : best;
        },
        { index: 0, distance: Infinity }
      );
      const tally = tallies[nearest.index];
      tally.x += point.x;
      tally.y += point.y;
      tally.count += 1;
    });
    return spots.map((spot, index) =>
      tallies[index].count === 0 ? spot : { x: tallies[index].x / tallies[index].count, y: tallies[index].y / tallies[index].count }
    );
  };

  const spread = (spots, passes) => (passes === 0 ? spots : spread(spreadOnce(spots), passes - 1));

  const isClear = (spots) =>
    spots.every(
      (spot, index) =>
        apart(spot, TREE.star) >= STAR_CLEARANCE &&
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
      Object.assign(spot, ontoTree(pushedFrom(spot, TREE.star, STAR_CLEARANCE + CLEARANCE)));
    });
    return eased;
  };

  /* Positions are published to four decimal places, so they are judged
     clear only once they are clear as published. */
  const published = (spots) => spots.map(({ x, y }) => ({ x: round4(x), y: round4(y) }));

  const settled = (spots, passes) =>
    passes === 0 || isClear(published(spots)) ? spots : settled(easedApart(spots), passes - 1);

  const mostAtOneLevel = (spots) =>
    Math.max(...spots.map((spot) => spots.filter((other) => Math.abs(other.y - spot.y) <= ARRANGED.level).length));

  const typicalMirrorMiss = (spots) =>
    spots
      .map((spot) => Math.min(...spots.map((other) => apart({ x: 1 - spot.x, y: spot.y }, other))))
      .reduce((sum, miss) => sum + miss, 0) / spots.length;

  const looksArranged = (spots) =>
    mostAtOneLevel(spots) > ARRANGED.levelLimit || typicalMirrorMiss(spots) < ARRANGED.mirrorMiss;

  /* The plain arrangement: level rows. It always keeps the tap targets
     clear, so it stands in if a scatter ever fails to. */
  const onRows = () =>
    TREE.rows.flatMap((row, rowIndex) =>
      Array.from({ length: row.count }, (_, column) => ({
        x: 0.5 - row.halfWidth + (2 * row.halfWidth * column) / (row.count - 1),
        y: TREE.firstRowY + rowIndex * TREE.rowGap
      }))
    );

  /* 1 at the lowest row, shrinking steadily to 1 - topShrink at the highest. */
  const ornamentScale = (y) =>
    1 - TREE.topShrink * clamp((lastRowY - y) / (lastRowY - TREE.firstRowY), 0, 1);

  const treeLayout = ({ seed }) => {
    const random = seededRandom(seed);
    const evenScatter = () => {
      const scattered = shuffled(treePoints, random).slice(0, TOTAL_DAYS - 1);
      return published(settled(spread(scattered, SPREAD_PASSES).map(ontoTree), SETTLE_PASSES));
    };
    const naturalScatter = (tries) => {
      const spots = evenScatter();
      const good = isClear(spots) && !looksArranged(spots);
      return good || tries <= 1 ? spots : naturalScatter(tries - 1);
    };
    const scatter = naturalScatter(ARRANGED.tries);
    const spots = isClear(scatter) ? scatter : published(onRows());
    const days = shuffled(Array.from({ length: spots.length }, (_, index) => index + 1), random);
    const ornaments = spots.map((spot, index) => {
      const scale = round4(ornamentScale(spot.y));
      return { day: days[index], kind: "ornament", ...spot, scale, size: round4(ORNAMENT_SIZE * scale) };
    });
    return [{ day: CHRISTMAS_DAY, kind: "star", ...TREE.star, scale: 1, size: STAR_SIZE }, ...ornaments];
  };

  /* The moon as it stands at `hour` on the given day, where the viewer's
     clock is `utcOffsetMinutes` ahead of UTC. `phase` runs from 0 at new
     moon through 0.5 at full and back to 1; `illumination` is the share of
     the disc that is lit.

     The angle between the moon and the sun comes from their mean motions
     plus the six largest corrections for the moon's uneven orbit (Meeus,
     Astronomical Algorithms, chapter 48). It places each phase within about
     half an hour of the published time. Counting average months from a
     known new moon, as this did before, can be more than half a day out,
     enough to draw a crescent as a bulging moon near the quarters.

     Product choice: the moon is shown as it is at nine in the evening. */
  const MOON_HOUR = 21;
  const UNIX_EPOCH_JD = 2440587.5;
  const J2000_JD = 2451545;
  const DAYS_PER_CENTURY = 36525;
  const DEGREES = Math.PI / 180;

  const sunMoonAngle = (julianDay) => {
    const centuries = (julianDay - J2000_JD) / DAYS_PER_CENTURY;
    const elongation = (297.8501921 + 445267.1114034 * centuries - 0.0018819 * centuries * centuries) * DEGREES;
    const sunAnomaly = (357.5291092 + 35999.0502909 * centuries - 0.0001536 * centuries * centuries) * DEGREES;
    const moonAnomaly = (134.9633964 + 477198.8675055 * centuries + 0.0087414 * centuries * centuries) * DEGREES;
    const corrections =
      6.289 * Math.sin(moonAnomaly) -
      2.1 * Math.sin(sunAnomaly) +
      1.274 * Math.sin(2 * elongation - moonAnomaly) +
      0.658 * Math.sin(2 * elongation) +
      0.214 * Math.sin(2 * moonAnomaly) +
      0.11 * Math.sin(elongation);
    return elongation + corrections * DEGREES;
  };

  const moonPhase = (today, { hour = MOON_HOUR, utcOffsetMinutes = 0 } = {}) => {
    const instant = utcMs(today) + hour * 3600000 - utcOffsetMinutes * 60000;
    const turns = sunMoonAngle(instant / MS_PER_DAY + UNIX_EPOCH_JD) / (2 * Math.PI);
    const phase = turns - Math.floor(turns);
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

  /* The sound a press on a day makes: a low tone if it is still locked, a
     chime if it opens, whether for the first time or again. */
  /* Street-lamp light, from 0 (as painted) to 1 (brightest). The flame is
     three slow waves of different lengths added together, which never
     quite repeat, so it wavers like a gas flame without flashing. `phase`
     (0 to 1) keeps one lamp out of step with another.

     Product choices: each wave's length in seconds and its share of the
     flame's range. The shares add up to 1. */
  const LAMP_WAVES = [
    { seconds: 5.3, share: 0.44, stagger: 1 },
    { seconds: 1.9, share: 0.32, stagger: 2.1 },
    { seconds: 0.83, share: 0.24, stagger: 3.3 }
  ];

  const lampGlow = ({ seconds, phase }) =>
    LAMP_WAVES.reduce(
      (glow, wave) => glow + (wave.share / 2) * Math.sin(TURN * (seconds / wave.seconds + phase * wave.stagger)),
      0.5
    );

  const pressSound = (status) => (status === "locked" ? "locked" : "chime");

  /* What to do with the page's audio output before playing a sound:
     "play" through it, "wake" it first, or "renew" it (replace it with a
     new one).

     - Browsers put audio to sleep ("suspended") until the page is touched,
       and iOS pauses it ("interrupted") during a call. Both can be woken.
     - On an iPhone the calendar went silent until Safari was restarted.
       The cause is not confirmed. The suspicion is that audio made before
       the page was hidden (phone locked, another app or tab opened) stays
       silent afterwards, so audio is renewed after the page has been
       hidden, whatever state it reports.
     - Reloading the page also cured the silence, and a reload does no
       more for sound than start new audio. So audio left idle for longer
       than AUDIO_REST_SECONDS is renewed too. The rest is longer than the
       chime rings, so a press never cuts off the sound before it. */
  const AUDIO_ASLEEP = ["suspended", "interrupted"];
  const AUDIO_REST_SECONDS = 2;

  const audioStep = ({ state, hiddenSinceMade, idleSeconds = 0 }) => {
    if (hiddenSinceMade || state === "closed" || idleSeconds > AUDIO_REST_SECONDS) return "renew";
    return AUDIO_ASLEEP.includes(state) ? "wake" : "play";
  };

  /* A readout of the audio output for finding faults on a phone, shown
     when the address ends in ?audio=show.

     - `press` is what the last press found and did: the step taken, the
       output's state before it, whether the page had been hidden and how
       long the output had been idle. state is null when there was no
       output yet.
     - `now` is the output a moment later: its state and how far its own
       clock moved in that stretch of real time. A clock that has not
       moved means no sound is coming out. */
  const audioReadoutWanted = (search) => new URLSearchParams(search).get("audio") === "show";

  const pressLine = (press) => {
    if (!press) return "no press yet";
    if (press.state === null) return `last press: ${press.step} (no output before)`;
    const hidden = press.hiddenSinceMade ? "yes" : "no";
    return `last press: ${press.step} (found ${press.state}, hidden ${hidden}, idle ${press.idleSeconds.toFixed(1)}s)`;
  };

  const outputLine = (now) =>
    now
      ? `output: ${now.state}, clock moved ${now.clockSeconds.toFixed(2)}s in ${now.wallSeconds.toFixed(2)}s`
      : "output: none";

  const audioReadout = ({ scripts, soundOn, made, press, now }) => [
    `scripts ${scripts}`,
    `sound ${soundOn ? "on" : "off"}, outputs made ${made}`,
    pressLine(press),
    outputLine(now)
  ];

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
    `Opens on December ${day}, ${sleeps(sleepsUntilDay({ day, today }))} to go`;

  const cardKicker = (day) => {
    if (day === CHRISTMAS_DAY) return "Christmas Day";
    if (day === CHRISTMAS_DAY - 1) return "Christmas Eve";
    return `${CHRISTMAS_DAY - day} days to Christmas`;
  };

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const previewNotice = ({ previewAll, today }) =>
    previewAll ? "Preview: every day open" : `Preview: ${MONTHS[today.month - 1]} ${today.day}, ${today.year}`;

  const tryLabel = ({ adultHelp }) => (adultHelp ? "Try this with a grown-up" : "Try this today");

  const dayLabel = ({ day, status, today }) => {
    if (status === "locked") {
      return `December ${day}, locked. Opens in ${sleeps(sleepsUntilDay({ day, today }))}`;
    }
    return status === "opened" ? `December ${day}, opened. Show again` : `December ${day}, ready to open`;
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
    lampGlow,
    pressSound,
    audioStep,
    audioReadoutWanted,
    audioReadout,
    plaqueText,
    lockedMessage,
    cardKicker,
    dayLabel,
    previewNotice,
    tryLabel
  };
});
