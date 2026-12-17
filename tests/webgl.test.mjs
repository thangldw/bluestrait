import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { isWebglError, webglSupported } from "../src/webgl.js";
import { setLang, getLang, t } from "../src/i18n.js";

test("webglSupported probes webgl2, then webgl, and frees the probe context", () => {
  let lost = 0;
  const gl = { getExtension: (n) => (n === "WEBGL_lose_context" ? { loseContext: () => { lost++; } } : null) };
  assert.equal(webglSupported(() => ({ getContext: (k) => (k === "webgl" ? gl : null) })), true);
  assert.equal(lost, 1);
  assert.equal(webglSupported(() => ({ getContext: () => null })), false);
  assert.equal(webglSupported(() => { throw new Error("no canvas"); }), false);
});

test("three.js context errors are told apart from other crashes", () => {
  assert.equal(isWebglError(new Error("Error creating WebGL context.")), true);
  assert.equal(isWebglError(new TypeError("x is undefined")), false);
  assert.equal(isWebglError(undefined), false);
});

test("the app falls back to a readable page instead of a blank one, in every language", async () => {
  const main = await readFile(new URL("../src/main.jsx", import.meta.url), "utf8");
  assert.match(main, /webglSupported\(\) \? <ErrorBoundary><Suspense fallback=\{null\}><App \/><\/Suspense><\/ErrorBoundary> : <Fallback reason="webgl" \/>/);
  // The game and three.js load only on the WebGL path; a failed chunk load lands in the ErrorBoundary.
  assert.match(main, /const App = lazy\(\(\) => import\("\.\/App\.jsx"\)/);
  assert.doesNotMatch(main, /^import \{ App \}/m);
  const before = getLang();
  setLang("vi"); assert.equal(t("Your browser can't run WebGL yet"), "Trình duyệt của bạn chưa hỗ trợ WebGL");
  setLang("ja"); assert.notEqual(t("Something went wrong"), "Something went wrong");
  setLang(before);
});
