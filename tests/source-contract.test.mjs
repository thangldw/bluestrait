import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const app = await read("src/App.jsx");
const styles = await read("src/styles.css");

test("app draws on one scene canvas and one symbology canvas", () => {
  assert.equal(app.match(/className="game-canvas"/g)?.length, 1);
  assert.equal(app.match(/className="overlay-canvas"/g)?.length, 1);
});

test("app handles the view, sound and start keys and the reduced-motion setting", () => {
  assert.match(app, /key === "v"/);
  assert.match(app, /key === "m"/);
  assert.match(app, /key === "enter"/);
  assert.match(app, /reducedMotion/);
});

test("styles define the palette and both reduced-motion paths, with self-hosted fonts only", () => {
  assert.match(styles, /--accent:\s*#38e1ff/);
  assert.match(styles, /--danger:\s*#ff4d6d/);
  assert.match(styles, /\.reduced-motion/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.doesNotMatch(styles, /https?:\/\//);
});

test("the simulation never imports three.js or touches the DOM", async () => {
  for (const file of ["model.js", "ai.js", "config.js", "aircraft.js"]) {
    const source = await read(`src/game/${file}`);
    assert.doesNotMatch(source, /from "three"|document\.|window\./, file);
  }
});

test("nothing from the lane runner is left in the sources", async () => {
  const files = [...(await readdir(new URL("../src/game/", import.meta.url))).map((f) => `src/game/${f}`), ...(await readdir(new URL("../src/ui/", import.meta.url))).map((f) => `src/ui/${f}`), "src/App.jsx", "src/styles.css"];
  for (const file of files) assert.doesNotMatch(await read(file), /neonWorld|useNeonGame|moveLane|boost-button|Neon Glider/, file);
});
