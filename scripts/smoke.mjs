// Local UI smoke test (not CI): builds must exist in dist/client and a preview server must run on :4173.
//   npm run build && npx vite preview --port 4173 --outDir dist/client &  then  npm run smoke
// Uses Playwright and a local Chrome; set PLAYWRIGHT_MODULE / CHROME to override their paths.
import assert from "node:assert/strict";
const playwright = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const { chromium, devices } = playwright.default ?? playwright; // a path to the CommonJS entry only has the default export
const url = process.env.SMOKE_URL || "http://localhost:4173/";
const gpu = Boolean(process.env.SMOKE_GPU);   // also play a whole run and its replay: needs a real graphics card to finish in reasonable time
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: gpu ? ["--enable-gpu", "--ignore-gpu-blocklist"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
// No offline worker here: the preview server answers its request for the portfolio's script with a web page. tests/offline.test.mjs covers it.
async function page(ctxOpts) {
  const pg = await (await browser.newContext({ ...ctxOpts, serviceWorkers: "block" })).newPage();
  pg.on("pageerror", (e) => errors.push(e.message));
  await pg.addInitScript(() => { localStorage.setItem("strait-story", "false"); localStorage.setItem("strait-quality", "low"); });
  await pg.goto(url); await pg.waitForSelector("button.go");
  return pg;
}
const step = (name) => console.log(`- ${name}`);
try {
  const pg = await page({ viewport: { width: 1440, height: 860 } });
  step("title tabs switch sections");
  await pg.getByRole("button", { name: /Hangar/ }).click();
  assert.ok(await pg.locator(".sheet.tab-hangar").count(), "hangar tab active");
  await pg.getByRole("button", { name: /Profile/ }).click();
  assert.ok(await pg.locator(".sheet.tab-pilot").count(), "profile tab active");
  step("settings has graphics and FPS toggle");
  await pg.getByRole("button", { name: /Settings/ }).click();
  assert.ok(await pg.getByText(/FPS counter/).count(), "FPS counter setting");
  await pg.getByRole("button", { name: /Campaigns/ }).click();
  assert.ok(await pg.locator(".mission").count() >= 5, "mission route shown");
  step("a run starts and the HUD shows");
  await pg.click("button.go"); await pg.waitForTimeout(4000);
  assert.ok(await pg.locator(".game.phase-playing").count(), "playing phase");
  step("Flight School starts from the menu");
  await pg.keyboard.press("Escape"); await pg.getByRole("button", { name: /Quit to title/ }).click();
  await pg.getByRole("button", { name: /Flight School/ }).click(); await pg.waitForSelector(".lesson");
  // Two games at once starve each other under software rendering, so end the first one.
  await pg.context().close();
  const m = await page({ ...devices["Pixel 7"] });
  step("mobile run starts with touch controls");
  await m.tap("button.go"); await m.waitForTimeout(4000);
  assert.ok(await m.locator(".touch-controls button").count() >= 3, "touch buttons");
  await m.context().close();
  if (gpu) {
    step("a run ends and its kill replay plays through");
    const r = await page({ viewport: { width: 900, height: 560 } });
    await r.evaluate(() => localStorage.setItem("strait-difficulty", "ace")); await r.reload(); await r.waitForSelector("button.go");
    await r.click("button.go"); await r.waitForSelector(".game.phase-playing"); await r.keyboard.down("d");   // circling: in simulation always over within 90 s, with a kill
    await r.waitForSelector(".debrief", { timeout: 120000 });
    await r.getByRole("button", { name: /Replay last kill/ }).click(); await r.waitForSelector(".replay-badge");
    await r.waitForSelector(".replay-badge", { state: "detached", timeout: 20000 });
  }
  assert.deepEqual(errors, [], "no page errors");
  console.log("smoke ok");
} finally { await browser.close(); }
