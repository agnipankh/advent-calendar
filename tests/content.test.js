"use strict";
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/calendar-core.js");
const content = require("../assets/advent-days-data.js");

const fs = require("node:fs");
const path = require("node:path");

const words = (text) => text.trim().split(/\s+/).length;
const sentences = (text) => text.split(/(?<=[.!?])\s+/).filter(Boolean);
const longestSentence = (text) => Math.max(...sentences(text).map(words));

/* The cards are written for children of about 7 to 9 to read alone. */
const LONGEST_SENTENCE = 18;
/* Activities with a flame, a blade, hot water or wheels need a grown-up. */
const NEEDS_A_GROWN_UP = /\b(candles?|flames?|fire|match(es)?|carv\w*|cutting|knife|knives|oven|stove|bak(e|ing)|bath|shower|skat\w*|bike)\b/i;
const BRITISH = /\b(\w*colou?r\w*|neighbour\w*|favourite\w*|cosy|pyjamas|grey|centre|theatre|practise\w*|sweet-maker|mum|whilst|St)\b/;
const BRITISH_ONLY = (text) => (text.match(new RegExp(BRITISH, "g")) || []).filter((word) => !/^colors?$|^colorful$/.test(word));
const DAY_BEFORE_MONTH = /\b\d{1,2} (January|December)\b/;
const inRepository = (file) => path.join(__dirname, "..", file);

describe("calendar content", () => {
  test("has one entry for every day, in order", () => {
    assert.deepEqual(
      content.days.map((entry) => entry.day),
      Array.from({ length: core.TOTAL_DAYS }, (_, index) => index + 1)
    );
  });

  content.days.forEach((entry) => {
    test(`day ${entry.day} is complete and fits its card`, () => {
      assert.ok(entry.title.length >= 3 && entry.title.length <= 32, `title length ${entry.title.length}`);
      assert.ok(entry.place.length >= 3 && entry.place.length <= 28, `place length ${entry.place.length}`);
      assert.ok([...new Intl.Segmenter().segment(entry.emoji)].length === 1, "emoji is a single symbol");
      assert.ok(words(entry.story) >= 35 && words(entry.story) <= 65, `story has ${words(entry.story)} words`);
      assert.ok(words(entry.tryThis) >= 8 && words(entry.tryThis) <= 22, `activity has ${words(entry.tryThis)} words`);
      assert.doesNotMatch(entry.story + entry.tryThis, /[<>\n]/);
    });
  });

  content.days.forEach((entry) => {
    const shown = `${entry.title} ${entry.place} ${entry.story} ${entry.tryThis}`;
    test(`day ${entry.day} is easy for a young reader`, () => {
      assert.ok(longestSentence(entry.story) <= LONGEST_SENTENCE, `story sentence of ${longestSentence(entry.story)} words`);
      assert.ok(longestSentence(entry.tryThis) <= LONGEST_SENTENCE, `activity sentence of ${longestSentence(entry.tryThis)} words`);
    });
    test(`day ${entry.day} uses US spelling and date order`, () => {
      assert.deepEqual(BRITISH_ONLY(shown), []);
      assert.doesNotMatch(shown, DAY_BEFORE_MONTH);
    });
    test(`day ${entry.day} asks for a grown-up when its activity needs one`, () => {
      assert.equal(typeof entry.adultHelp, "boolean", "adultHelp is true or false");
      if (NEEDS_A_GROWN_UP.test(entry.tryThis)) assert.equal(entry.adultHelp, true, "activity has a hazard but adultHelp is false");
      if (entry.adultHelp) assert.match(entry.tryThis, /grown-up/, "adultHelp is true but the activity does not name a grown-up");
    });
    test(`day ${entry.day} describes its painting for people who cannot see it`, () => {
      assert.equal(typeof entry.imageAlt, "string", "imageAlt is missing");
      assert.ok(words(entry.imageAlt) >= 5 && words(entry.imageAlt) <= 25, `description has ${words(entry.imageAlt)} words`);
      assert.doesNotMatch(entry.imageAlt, /[<>\n]/);
    });
  });

  test("an activity that points at the sun warns not to look at it", () => {
    content.days
      .filter((entry) => /\bsun(set|rise)?\b/i.test(entry.tryThis))
      .forEach((entry) => assert.match(entry.tryThis, /never look/i, `day ${entry.day}`));
  });

  test("every card painting that a day names is present", () => {
    const missing = content.days
      .filter((entry) => entry.cardImage && !fs.existsSync(inRepository(entry.cardImage)))
      .map((entry) => entry.cardImage);
    assert.deepEqual(missing, []);
  });

  test("no emoji is used more than twice", () => {
    const counts = content.days.reduce(
      (tally, entry) => ({ ...tally, [entry.emoji]: (tally[entry.emoji] || 0) + 1 }),
      {}
    );
    assert.ok(Object.values(counts).every((count) => count <= 2));
  });
});

describe("page text", () => {
  const page = fs.readFileSync(inRepository("index.html"), "utf8");

  test("dates on the page are in US order", () => {
    assert.doesNotMatch(page, DAY_BEFORE_MONTH);
  });
  test("the card text file carries a version, so edited text is not served stale", () => {
    assert.match(page, /src="assets\/advent-days-data\.js\?v=\d+"/);
  });
});

describe("first screen", () => {
  const page = fs.readFileSync(inRepository("index.html"), "utf8");
  const attribute = (tag, name) => (new RegExp(`${name}="([^"]*)"`).exec(tag) || [])[1];
  const preloaded = (page.match(/<link\b[^>]*rel="preload"[^>]*>/g) || []).map((tag) => attribute(tag, "href"));

  test("the scene starts veiled in the markup, before any script runs", () => {
    const stage = /<main\b[^>]*id="stage"[^>]*>/.exec(page)[0];
    assert.ok(attribute(stage, "class").split(/\s+/).includes("is-loading"));
  });

  test("the background and ribbon paintings are preloaded and present", () => {
    assert.deepEqual(preloaded, ["assets/images/background.jpg", "assets/images/ui/banner.png"]);
    assert.deepEqual(preloaded.filter((file) => !fs.existsSync(inRepository(file))), []);
  });
});
