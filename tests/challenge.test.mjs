import assert from "node:assert/strict";
import test from "node:test";
import { challengeHash, parseChallenge } from "../src/game/challenge.js";
import { MISSIONS } from "../src/game/missions.js";
import { DIFFICULTY_IDS } from "../src/game/combat.js";

test("a challenge link survives the round trip for every mission and difficulty", () => {
  for (let mission = -1; mission < MISSIONS.length; mission++) for (const difficulty of DIFFICULTY_IDS)
    assert.deepEqual(parseChallenge(challengeHash({ mission, score: 1234.4, difficulty })), { mission, score: 1234, difficulty });
});

test("broken or tampered links are ignored", () => {
  for (const bad of ["", null, "#", "#vs=", "#vs=nowhere.500.pilot", "#vs=survival.0.pilot", "#vs=survival.99999999.pilot", "#vs=survival.500.constructor", "#vs=survival.500.pilot<script>", "#vs=survival.-5.ace", "#other=survival.5.ace"]) assert.equal(parseChallenge(bad), null, String(bad));
});
