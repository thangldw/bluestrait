import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const hud = await readFile(new URL("../src/ui/GameHud.jsx", import.meta.url), "utf8");
const overlays = await readFile(new URL("../src/ui/GameOverlays.jsx", import.meta.url), "utf8");

test("HUD exposes score, wave, kills, hull and missile semantics", () => {
  assert.match(hud, /aria-label="Score"/);
  assert.match(hud, /aria-label="Wave"/);
  assert.match(hud, /aria-label="Kills"/);
  assert.match(hud, /role="progressbar"/);
  assert.match(hud, /aria-valuenow=\{hud\.hull\}/);
  assert.match(hud, /\$\{arms\.toLowerCase\(\)\} \$\{hud\.missiles\} of \$\{armsMax\}/); assert.match(hud, /GUNS ONLY/); assert.match(hud, /BOMBS/);
  assert.match(hud, /role="status"/); assert.match(hud, /THROUGH · \{of\} LOSES/);
});

const debrief = await readFile(new URL("../src/ui/Debrief.jsx", import.meta.url), "utf8"), settings = await readFile(new URL("../src/ui/Settings.jsx", import.meta.url), "utf8");
test("title sheet has the name, the hangar built from aircraft data, settings and a start button", () => {
  assert.match(overlays, /BLUE STRAIT/);
  assert.match(overlays, /roster\.map\(\(id\) => AIRCRAFT\[id\]\)/);
  assert.match(overlays, /silhouettePath\(aircraft\)/);
  assert.match(overlays, /aria-pressed=/);
  assert.match(overlays, /Take off/);
  assert.match(debrief, /Fly again/);
  assert.match(settings, /Reduced motion/);
  assert.match(settings, /Sound/);
});

test("title sheet offers the campaign missions, survival and touch help; the HUD has touch controls and a flagship bar", () => {
  assert.match(overlays, /role="tablist"/); assert.match(overlays, /role="tab"/); assert.match(overlays, /aria-selected=\{campaign === c\.id\}/);
  assert.match(overlays, /missionsOf\(campaign\)\.map/); assert.match(debrief, /MISSION FAILED/);
  assert.match(overlays, /Survival/);
  assert.match(debrief, /Next mission/);
  assert.match(settings, /Left thumb/);
  assert.match(hud, /TouchControls/);
  assert.match(hud, /aria-label="Flagship"/);
});

const pause = await readFile(new URL("../src/ui/PauseMenu.jsx", import.meta.url), "utf8");
test("pause menu is a labelled modal with resume, restart and quit; title shows stars and gamepad help", () => {
  assert.match(pause, /role="dialog"/); assert.match(pause, /aria-modal="true"/);
  for (const label of ["Resume", "Restart", "Quit to title"]) assert.match(pause, new RegExp(label));
  assert.match(overlays, /of 3 stars/); assert.match(settings, /Gamepad/);
  assert.match(hud, /OVERDRIVE/);
});

const pilot = await readFile(new URL("../src/ui/PilotPanel.jsx", import.meta.url), "utf8");
test("pilot panel exposes rank progress and medals accessibly; HUD has streak callouts and medal toasts", () => {
  assert.match(pilot, /aria-label="Experience to next rank"/); assert.match(pilot, /Locked: /);
  assert.match(hud, /streak-callout/); assert.match(hud, /medal-toast/);
  assert.match(overlays, /<PilotPanel/); assert.match(debrief, /<PilotPanel/);
});

test("wingman radio and livery picker are accessible", () => {
  assert.match(hud, /aria-label="Wingman radio"/);
  assert.match(overlays, /aria-label="Paint scheme"/); assert.match(overlays, /Locked until rank/);
});
