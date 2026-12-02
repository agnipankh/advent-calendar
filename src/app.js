/* Wires the calendar rules (calendar-core.js) to the page. No rules live
   here: this file reads the clock and storage, renders, and handles input. */
(function (root) {
  "use strict";

  const core = root.AdventCore;
  const content = root.ADVENT_DAYS_DATA;

  const LAYOUT_SEED = 2512;
  const TONES = ["red", "green", "cream"];
  const ART_PATH = "assets/images/ornaments";
  const BACKGROUND_SRC = "assets/images/background.jpg";
  const RIBBON_SRC = "assets/images/ui/banner.png";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const SOUND_KEY = "advent-calendar:sound";
  const OPEN_DELAY_MS = 450;
  const TOAST_MS = 3600;
  const CLOCK_CHECK_MS = 20000;

  const byId = (id) => document.getElementById(id);
  const reducedMotion = root.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toneFor = (day) => TONES[day % TONES.length];

  const storage = {
    read: (key) => {
      try {
        return root.localStorage.getItem(key);
      } catch (error) {
        return null;
      }
    },
    write: (key, value) => {
      try {
        root.localStorage.setItem(key, value);
      } catch (error) {
        /* Private mode or blocked storage: progress lasts for this visit only. */
      }
    }
  };

  const readClock = () => core.resolveClock({ search: root.location.search, now: new Date() });
  const loadOpened = (clock) =>
    core.parseProgress(storage.read(core.storageKey(core.seasonYearFor(clock.today))));

  const firstClock = readClock();
  const app = {
    clock: firstClock,
    opened: loadOpened(firstClock),
    soundOn: storage.read(SOUND_KEY) !== "off",
    lastOpener: null,
    toastTimer: 0,
    cardTimer: 0,
    audio: null,
    audioHidden: false,
    audioUsedAt: 0,
    audioMade: 0
  };

  const elements = {
    stage: byId("stage"),
    tree: byId("tree"),
    plaqueHeadline: byId("plaque-headline"),
    plaqueDetail: byId("plaque-detail"),
    toast: byId("toast"),
    previewNotice: byId("preview-notice"),
    previewText: byId("preview-text"),
    soundButton: byId("sound-button"),
    guideButton: byId("guide-button"),
    guide: byId("guide"),
    card: byId("card"),
    cardHero: byId("card-hero"),
    cardEmoji: byId("card-emoji"),
    cardImage: byId("card-image"),
    cardKicker: byId("card-kicker"),
    cardTitle: byId("card-title"),
    cardPlace: byId("card-place"),
    cardStory: byId("card-story"),
    cardTry: byId("card-try")
  };

  const layout = core.treeLayout({ seed: LAYOUT_SEED });

  /* ---------- First-screen veil ---------- */

  /* The page starts veiled (index.html). The veil lifts once the background,
     the ribbon and every ornament have each loaded or failed, or at the wait
     limit, whichever comes first. The limit is set before anything else runs
     so that the page is always revealed. */
  const veil = {
    awaited: core.awaitArt({ scenery: [BACKGROUND_SRC, RIBBON_SRC], days: layout.map((slot) => slot.day) })
  };

  const liftVeilIf = (timedOut) => {
    if (core.sceneRevealed({ awaited: veil.awaited, timedOut })) elements.stage.classList.remove("is-loading");
  };

  const settleArt = (source) => {
    veil.awaited = core.artSettled(veil.awaited, source);
    liftVeilIf(false);
  };

  setTimeout(() => liftVeilIf(true), core.ART_WAIT_MS);

  const scene = root.AdventScene.create({
    canvas: byId("scene"),
    frontCanvas: byId("snow-front"),
    tree: core.TREE,
    perches: layout.map((slot) => ({
      day: slot.day,
      kind: slot.kind,
      x: slot.x,
      y: slot.y,
      radius: slot.size / 2
    })),
    reducedMotion,
    backgroundSrc: BACKGROUND_SRC,
    onBackgroundSettled: () => settleArt(BACKGROUND_SRC)
  });

  /* ---------- Sound: two small synthesised tones, no audio files ---------- */

  const CHIME_NOTES = [
    { frequency: 1046.5, duration: 1.6, volume: 0.16, type: "sine" },
    { frequency: 1568, duration: 1.1, volume: 0.08, type: "sine" },
    { frequency: 2093, duration: 0.7, volume: 0.04, type: "sine" }
  ];
  const LOCKED_NOTES = [{ frequency: 190, duration: 0.18, volume: 0.12, type: "triangle" }];

  const renewAudio = (Context) => {
    if (app.audio && app.audio.state !== "closed") app.audio.close().catch(() => {});
    app.audio = new Context();
    app.audioHidden = false;
    app.audioMade += 1;
  };

  /* Every sound is played from inside a press, the only time a browser
     allows audio to be started or woken. Notes queued while it wakes play
     as soon as it does. */
  const readyAudio = () => {
    const Context = root.AudioContext || root.webkitAudioContext;
    if (!app.soundOn || !Context) return null;
    const found = app.audio
      ? { state: app.audio.state, hiddenSinceMade: app.audioHidden, idleSeconds: (Date.now() - app.audioUsedAt) / 1000 }
      : { state: null, hiddenSinceMade: false, idleSeconds: null };
    const step = app.audio ? core.audioStep(found) : "renew";
    if (step === "renew") renewAudio(Context);
    if (core.audioStep({ state: app.audio.state, hiddenSinceMade: false }) === "wake") app.audio.resume().catch(() => {});
    app.audioUsedAt = Date.now();
    reportPress({ step, ...found });
    return app.audio;
  };

  const playTone = (context, { frequency, duration, volume, type }) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  };

  const playNotes = (notes) => {
    const context = readyAudio();
    if (context) notes.forEach((note) => playTone(context, note));
  };

  const playChime = () => playNotes(CHIME_NOTES);
  const playLocked = () => playNotes(LOCKED_NOTES);

  const SOUNDS = { chime: playChime, locked: playLocked };

  /* ---------- Audio readout, shown with ?audio=show, for finding faults on a phone ---------- */

  const READOUT_SETTLE_MS = 600;

  const readout = core.audioReadoutWanted(root.location.search)
    ? { panel: document.body.appendChild(document.createElement("pre")), press: null, mark: null }
    : null;

  const scriptVersions = () =>
    Array.from(document.scripts)
      .map((script) => script.src.split("/").pop())
      .filter((name) => name.includes("?v="))
      .join(" ");

  const outputNow = () =>
    app.audio && readout.mark
      ? {
          state: app.audio.state,
          clockSeconds: app.audio.currentTime - readout.mark.clock,
          wallSeconds: (Date.now() - readout.mark.wall) / 1000
        }
      : null;

  const renderReadout = () => {
    if (!readout) return;
    readout.panel.textContent = core
      .audioReadout({ scripts: scriptVersions(), soundOn: app.soundOn, made: app.audioMade, press: readout.press, now: outputNow() })
      .join("\n");
  };

  const reportPress = (press) => {
    if (!readout) return;
    readout.press = press;
    readout.mark = { clock: app.audio.currentTime, wall: Date.now() };
    renderReadout();
    setTimeout(renderReadout, READOUT_SETTLE_MS);
  };

  if (readout) {
    readout.panel.className = "audio-readout";
    renderReadout();
  }

  /* ---------- Rendering ---------- */

  const statusOf = (day) =>
    core.dayStatus({ day, today: app.clock.today, previewAll: app.clock.previewAll, opened: app.opened });

  const isToday = (day) => app.clock.today.month === 12 && app.clock.today.day === day;

  /* The painted sprite replaces the CSS-drawn ornament once it has loaded.
     If it never loads, the CSS ornament stays. */
  const createArt = (button) => {
    const art = document.createElement("img");
    art.className = "bauble-art";
    art.alt = "";
    art.draggable = false;
    art.addEventListener("load", () => {
      button.classList.add("has-art");
      settleArt(core.ornamentArt(Number(button.dataset.day)));
    });
    art.addEventListener("error", () => {
      button.classList.remove("has-art");
      settleArt(core.ornamentArt(Number(button.dataset.day)));
    });
    return art;
  };

  /* Unlit days are clear glass; lit days take their colour. */
  const artFor = ({ day, kind, status }) => {
    if (kind === "star") return status === "locked" ? "star-glass" : "star-gold";
    return status === "locked" ? "glass" : toneFor(day);
  };

  const showArt = (button, name) => {
    if (button.dataset.art === name) return;
    button.dataset.art = name;
    button.querySelector(".bauble-art").src = `${ART_PATH}/${name}.png`;
  };

  const createDayButton = (slot) => {
    const button = document.createElement("button");
    const bauble = document.createElement("span");
    const number = document.createElement("span");
    const badge = document.createElement("span");
    button.type = "button";
    button.className = "day";
    button.dataset.day = String(slot.day);
    button.dataset.kind = slot.kind;
    button.dataset.tone = toneFor(slot.day);
    button.style.setProperty("--x", slot.x);
    button.style.setProperty("--y", slot.y);
    button.style.setProperty("--scale", slot.scale);
    bauble.className = "bauble";
    bauble.append(createArt(button));
    number.className = "day-number";
    number.textContent = String(slot.day);
    badge.className = "day-badge";
    badge.textContent = "✦";
    badge.setAttribute("aria-hidden", "true");
    bauble.append(number, badge);
    button.append(bauble);
    button.addEventListener("click", () => activateDay(slot.day, button));
    return button;
  };

  const dayButtons = layout
    .slice()
    .sort((a, b) => a.day - b.day)
    .map(createDayButton);

  /* The script font has old-style numerals: 6 and 8 stand tall, 4, 7 and 9
     hang below the line. CSS centres a number's text box, not its visible
     shape, so each number is measured and nudged until its ink sits on the
     centre of its ornament. Nudges are in ems, so they hold at any size. */
  const MEASURE_PX = 200;

  const inkNudge = (context, text) => {
    const metrics = context.measureText(text);
    const lineHeight = metrics.fontBoundingBoxAscent + metrics.fontBoundingBoxDescent;
    const baseline = (MEASURE_PX - lineHeight) / 2 + metrics.fontBoundingBoxAscent;
    const inkMiddle = baseline + (metrics.actualBoundingBoxDescent - metrics.actualBoundingBoxAscent) / 2;
    const inkCentre = (metrics.actualBoundingBoxRight - metrics.actualBoundingBoxLeft) / 2;
    return {
      x: (metrics.width / 2 - inkCentre) / MEASURE_PX,
      y: (MEASURE_PX / 2 - inkMiddle) / MEASURE_PX
    };
  };

  const centreNumbers = () => {
    const context = document.createElement("canvas").getContext("2d");
    dayButtons
      .map((button) => button.querySelector(".day-number"))
      .forEach((number) => {
        const style = root.getComputedStyle(number);
        context.font = `${style.fontWeight} ${MEASURE_PX}px ${style.fontFamily}`;
        const nudge = inkNudge(context, number.textContent);
        number.style.setProperty("--nudge-x", nudge.x.toFixed(3));
        number.style.setProperty("--nudge-y", nudge.y.toFixed(3));
      });
  };

  const renderDays = () => {
    dayButtons.forEach((button) => {
      const day = Number(button.dataset.day);
      const status = statusOf(day);
      button.dataset.status = status;
      showArt(button, artFor({ day, kind: button.dataset.kind, status }));
      button.dataset.today = String(isToday(day));
      button.setAttribute("aria-disabled", String(status === "locked"));
      button.setAttribute("aria-label", core.dayLabel({ day, status, today: app.clock.today }));
    });
  };

  const renderPlaque = () => {
    const text = core.plaqueText(core.seasonState(app.clock.today));
    elements.plaqueHeadline.textContent = text.headline;
    elements.plaqueHeadline.dataset.long = String(text.headline.length > 10);
    elements.plaqueDetail.textContent = text.detail;
  };

  const renderPreviewNotice = () => {
    const { today, previewAll, isPreview } = app.clock;
    elements.previewNotice.hidden = !isPreview;
    elements.previewText.textContent = previewAll
      ? "Preview: every day open"
      : `Preview: ${today.day} ${MONTHS[today.month - 1]} ${today.year}`;
  };

  /* How far this device's clock is ahead of UTC on the evening of a day. */
  const eveningOffset = ({ year, month, day }) => -new Date(year, month - 1, day, 21).getTimezoneOffset();

  const renderScene = () => {
    const openedNow = dayButtons.filter((button) => button.dataset.status === "opened").length;
    scene.setState({
      progress: openedNow / core.TOTAL_DAYS,
      moon: core.moonPhase(app.clock.today, { utcOffsetMinutes: eveningOffset(app.clock.today) }),
      starLit: statusOf(core.TOTAL_DAYS) === "opened"
    });
  };

  const renderSound = () => elements.soundButton.setAttribute("aria-pressed", String(app.soundOn));

  const render = () => {
    renderDays();
    renderPlaque();
    renderPreviewNotice();
    renderScene();
    renderSound();
  };

  /* ---------- Interaction ---------- */

  const showToast = (message) => {
    clearTimeout(app.toastTimer);
    elements.toast.textContent = "";
    requestAnimationFrame(() => {
      elements.toast.textContent = message;
      elements.toast.classList.add("is-visible");
    });
    app.toastTimer = setTimeout(() => elements.toast.classList.remove("is-visible"), TOAST_MS);
  };

  const replayAnimation = (element, className) => {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    element.addEventListener("animationend", () => element.classList.remove(className), { once: true });
  };

  const showCard = (day, opener) => {
    const entry = content.days.find((candidate) => candidate.day === day);
    if (!entry) return;
    app.lastOpener = opener;
    elements.cardHero.classList.remove("has-image");
    elements.cardImage.removeAttribute("src");
    if (entry.cardImage) elements.cardImage.src = entry.cardImage;
    elements.cardEmoji.textContent = entry.emoji;
    elements.cardKicker.textContent = core.cardKicker(day);
    elements.cardTitle.textContent = entry.title;
    elements.cardPlace.textContent = entry.place;
    elements.cardStory.textContent = entry.story;
    elements.cardTry.textContent = entry.tryThis;
    if (!elements.card.open) elements.card.showModal();
  };

  const rememberOpened = (day) => {
    app.opened = core.addOpened(app.opened, day);
    if (app.clock.isPreview) return;
    storage.write(core.storageKey(core.seasonYearFor(app.clock.today)), JSON.stringify(app.opened));
  };

  const activateDay = (day, button) => {
    refreshClock();
    const status = statusOf(day);
    scene.shake(day);
    SOUNDS[core.pressSound(status)]();
    if (status === "locked") {
      replayAnimation(button, "is-refused");
      showToast(core.lockedMessage({ day, today: app.clock.today }));
      return;
    }
    clearTimeout(app.cardTimer);
    if (status === "opened") {
      showCard(day, button);
      return;
    }
    rememberOpened(day);
    render();
    replayAnimation(button, "is-opening");
    app.cardTimer = setTimeout(() => showCard(day, button), reducedMotion ? 0 : OPEN_DELAY_MS);
  };

  const wireDialog = (dialog, closers) => {
    closers.forEach((id) => byId(id).addEventListener("click", () => dialog.close()));
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("close", () => {
      if (app.lastOpener) app.lastOpener.focus();
    });
  };

  const refreshClock = () => {
    const next = readClock();
    if (core.daysBetween(app.clock.today, next.today) === 0) return;
    const seasonChanged = core.seasonYearFor(next.today) !== core.seasonYearFor(app.clock.today);
    app.clock = next;
    app.opened = seasonChanged ? loadOpened(next) : app.opened;
    render();
  };

  elements.cardImage.addEventListener("load", () => elements.cardHero.classList.add("has-image"));
  elements.cardImage.addEventListener("error", () => elements.cardHero.classList.remove("has-image"));

  /* The painted velvet ribbon replaces the CSS-drawn one once it has loaded. */
  const ribbon = new Image();
  ribbon.addEventListener("load", () => {
    byId("banner").classList.add("has-art");
    settleArt(RIBBON_SRC);
  });
  ribbon.addEventListener("error", () => settleArt(RIBBON_SRC));
  ribbon.src = RIBBON_SRC;

  elements.tree.append(...dayButtons);
  wireDialog(elements.card, ["card-close", "card-continue"]);
  wireDialog(elements.guide, ["guide-close", "guide-continue"]);

  elements.guideButton.addEventListener("click", () => {
    app.lastOpener = elements.guideButton;
    elements.guide.showModal();
  });

  elements.soundButton.addEventListener("click", () => {
    app.soundOn = !app.soundOn;
    storage.write(SOUND_KEY, app.soundOn ? "on" : "off");
    renderSound();
    if (app.soundOn) playChime();
    renderReadout();
  });

  setInterval(refreshClock, CLOCK_CHECK_MS);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) app.audioHidden = true;
    else refreshClock();
    renderReadout();
  });

  render();
  centreNumbers();
  if (document.fonts) {
    document.fonts.load('1em "Berkshire Swash"', "0123456789").then(centreNumbers, () => {});
    document.fonts.ready.then(centreNumbers, () => {});
  }
})(window);
