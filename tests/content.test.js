"use strict";
const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/calendar-core.js");
const content = require("../assets/advent-days-data.js");

const fs = require("node:fs");
const path = require("node:path");

const words = (text) => text.trim().split(/\s+/).length;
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
