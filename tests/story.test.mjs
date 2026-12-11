import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { MISSIONS } from "../src/game/missions.js";
import { filmFor, STORY, STORY_DISCLAIMERS } from "../src/game/story.js";

test("every campaign but the strait has a disclaimer saying whether it is true or fiction", () => {
  for (const id of new Set(MISSIONS.map((m) => m.campaign))) if (id !== "strait" && id !== "duels") assert.match(STORY_DISCLAIMERS[id].title, /true|fiction/, id);
});

test("every historical mission has exactly one story chapter with complete scenes; the fictional strait has none", () => {
  for (const [i, m] of MISSIONS.entries()) {
    const n = STORY.filter((c) => c.mission === m.id).length;
    assert.equal(n, m.campaign === "strait" || m.campaign === "duels" ? 0 : 1, m.id);
    if (n) assert.equal(STORY.find((c) => c.mission === m.id).campaign, m.campaign);
    if (m.campaign === "strait" || m.campaign === "duels") assert.deepEqual(filmFor(i), []);
  }
  for (const chapter of STORY) {
    assert.ok(chapter.scenes.length >= 1, chapter.name);
    for (const s of chapter.scenes) {
      for (const key of ["time", "place", "title", "body"]) assert.ok(typeof s[key] === "string" && s[key].length > 0, `${chapter.name}: ${key}`);
      assert.ok(["map", "sky", "sea"].includes(s.view));
    }
  }
});

test("each campaign's first film opens with its disclaimer; later ones start with their chapter", () => {
  for (const campaign of ["midway", "britain"]) {
    const idx = MISSIONS.map((m, i) => (m.campaign === campaign ? i : -1)).filter((i) => i >= 0);
    assert.equal(filmFor(idx[0])[0].title, STORY_DISCLAIMERS[campaign].title); assert.equal(filmFor(idx[0])[0].key, `disc:${campaign}`); assert.match(STORY_DISCLAIMERS[campaign].title, /true/);
    assert.equal(filmFor(idx[1])[0].chapter, "II");
  }
  assert.deepEqual(filmFor(-1), []); assert.deepEqual(filmFor(99), []);
});

test("the film is a labelled modal with back, progress and skip, and keyboard handling", async () => {
  const src = await readFile(new URL("../src/ui/StoryFilm.jsx", import.meta.url), "utf8");
  assert.match(src, /role="dialog"/); assert.match(src, /aria-modal="true"/); assert.match(src, /aria-labelledby="film-title"/);
  assert.match(src, /aria-label="Previous scene"/); assert.match(src, /Skip film/); assert.match(src, /"Escape"/);
});

