// Local UI smoke test (not CI): builds must exist in dist/client and a preview server must run on :4173.
//   npm run build && npx vite preview --port 4173 --outDir dist/client &  then  npm run smoke
// Uses Playwright and a local Chrome; set PLAYWRIGHT_MODULE / CHROME to override their paths.
import assert from "node:assert/strict";
const playwright = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const { chromium, devices } = playwright.default ?? playwright; // a path to the CommonJS entry only has the default export
const url = process.env.SMOKE_URL || "http://localhost:4173/";
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
async function page(ctxOpts) {
  const pg = await (await browser.newContext(ctxOpts)).newPage();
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
  await pg.getByRole("button", { name: /Campaigns/ }).click();
  assert.ok(await pg.locator(".mission").count() >= 5, "mission route shown");
  step("settings has graphics and FPS toggle");
  assert.ok(await pg.getByText(/FPS counter/).count(), "FPS counter setting");
  step("a run starts and the HUD shows");
  await pg.click("button.go"); await pg.waitForTimeout(4000);
  assert.ok(await pg.locator(".game.phase-playing").count(), "playing phase");
  // Two games at once starve each other under software rendering, so end the first one.
  await pg.context().close();
  const m = await page({ ...devices["Pixel 7"] });
  step("mobile run starts with touch controls");
  await m.tap("button.go"); await m.waitForTimeout(4000);
  assert.ok(await m.locator(".touch-controls button").count() >= 3, "touch buttons");
  assert.deepEqual(errors, [], "no page errors");
  console.log("smoke ok");
} finally { await browser.close(); }
