import assert from "node:assert/strict";
import test from "node:test";
import { AIRCRAFT } from "../src/game/aircraft.js";
import { CFG } from "../src/game/config.js";
import { buildAircraftGroup, buildCarrierGroup, terrainHeight, TERRAIN_PEAK } from "../src/game/world.js";

test("terrain is deterministic, mostly sea, and never reaches the flight floor", () => {
  let sea = 0, land = 0, peak = -Infinity;
  for (let i = 0; i < 400; i++) {
    const x = ((i * 7919) % 9000) - 4500, z = ((i * 104729) % 9000) - 4500, h = terrainHeight(x, z);
    assert.equal(h, terrainHeight(x, z));
    if (h <= 0) sea++; else land++;
    peak = Math.max(peak, h);
  }
  assert.ok(sea >= 200, `only ${sea} of 400 samples are sea`);
  assert.ok(land >= 20, `only ${land} of 400 samples are land`);
  assert.ok(peak <= TERRAIN_PEAK && TERRAIN_PEAK < CFG.minAltitude - 10);
});

test("each aircraft builds a complete named airframe; modern hostiles are repainted, 1940s ones keep their colours and get spinning propellers", () => {
  for (const aircraft of AIRCRAFT) {
    const own = buildAircraftGroup(aircraft), foe = buildAircraftGroup(aircraft, { hostile: true });
    assert.equal(own.name, `aircraft-${aircraft.id}`);
    assert.equal(own.type, "Group");
    assert.ok(own.children.length >= 6 + aircraft.nozzles.length);
    if (aircraft.era === "ww2") { assert.equal(own.children[0].material.color.getHex(), foe.children[0].material.color.getHex()); assert.equal(own.userData.props.length, aircraft.props.length); assert.ok(aircraft.props.length > 0); }
    else if (!aircraft.era) assert.notEqual(own.children[0].material.color.getHex(), foe.children[0].material.color.getHex());
  }
});

test("carriers build as named groups, hostile ones with the red glow", () => {
  const foe = buildCarrierGroup(), friend = buildCarrierGroup({ hostile: false });
  assert.equal(foe.name, "carrier"); assert.equal(friend.name, "carrier-friendly"); assert.ok(foe.children.length > friend.children.length);
});
