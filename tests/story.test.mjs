import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { MISSIONS } from "../src/game/missions.js";
import { filmFor, STORY, STORY_DISCLAIMER } from "../src/game/story.js";

test("every campaign mission has a story chapter with complete scenes", () => {
  assert.equal(STORY.length, MISSIONS.length);
  for (const chapter of STORY) {
    assert.ok(chapter.scenes.length >= 2, chapter.name);
    for (const s of chapter.scenes) {
      for (const key of ["time", "place", "title", "body"]) assert.ok(typeof s[key] === "string" && s[key].length > 0, `${chapter.name}: ${key}`);
      assert.ok(["map", "sky", "sea"].includes(s.view));
    }
  }
});

test("the first film opens by saying the history is real and the jets are not; others start with their chapter", () => {
  assert.equal(filmFor(0)[0], STORY_DISCLAIMER);
  assert.match(STORY_DISCLAIMER.title, /true/);
  assert.equal(filmFor(1)[0].chapter, STORY[1].chapter);
  assert.deepEqual(filmFor(-1), []); assert.deepEqual(filmFor(99), []);
});

test("the film is a labelled modal with back, progress and skip, and keyboard handling", async () => {
  const src = await readFile(new URL("../src/ui/StoryFilm.jsx", import.meta.url), "utf8");
  assert.match(src, /role="dialog"/); assert.match(src, /aria-modal="true"/); assert.match(src, /aria-labelledby="film-title"/);
  assert.match(src, /aria-label="Previous scene"/); assert.match(src, /Skip film/); assert.match(src, /"Escape"/);
});

import { QUIZ_XP, quizFor } from "../src/game/story.js";
test("every chapter ends with a two-question quick check with a valid answer and an explanation", async () => {
  for (let m = 0; m < STORY.length; m++) {
    const qs = quizFor(m);
    assert.equal(qs.length, 2);
    for (const q of qs) {
      assert.ok(q.q && q.why && q.options.length === 3);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
      assert.equal(new Set(q.options).size, q.options.length);
    }
  }
  assert.deepEqual(quizFor(9), []); assert.ok(QUIZ_XP > 0);
  const src = await readFile(new URL("../src/ui/StoryFilm.jsx", import.meta.url), "utf8");
  assert.match(src, /QUICK CHECK/); assert.match(src, /role="status"/); assert.match(src, /aria-label="Answers"/);
});
