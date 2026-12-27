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
  step("the language pill switches the menu");
  const pill = pg.getByRole("combobox", { name: /Language \/ Ngôn ngữ/ });
  for (const [id, takeOff] of [["vi", "Cất cánh"], ["ja", null], ["en", "Take off"]]) { await pill.selectOption(id); if (takeOff) assert.equal(await pg.locator("button.go").innerText(), takeOff); assert.equal(await pg.evaluate(() => document.documentElement.lang), id); }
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
  step("the site's support button stays clear of the game");
  for (const viewport of [{ width: 1440, height: 900 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const s = await page({ viewport });
    // Only the live site serves the shared script, so stand in for its button and its corner position.
    await s.evaluate(() => {
      if (document.querySelector(".support-floating-trigger")) return;
      const css = new CSSStyleSheet(); css.replaceSync(".support-floating-trigger { position: fixed; right: 24px; bottom: 24px; z-index: 900; min-height: 44px; }");
      document.adoptedStyleSheets.push(css);   // a style tag would be blocked by the page's own CSP
      document.body.insertAdjacentHTML("beforeend", '<button type="button" class="support-floating-trigger support-coffee" aria-controls="supportDialog"><svg viewBox="0 0 24 24"></svg></button>');
    });
    const support = s.locator(".support-floating-trigger");
    await support.click({ trial: true });
    for (const b of await s.locator(".title-tabs button, .difficulty button").all()) await b.click({ trial: true, timeout: 5000 });
    await s.click("button.go", { timeout: 5000 }); await s.waitForSelector(".game.phase-playing");
    assert.equal(await support.isVisible(), false, "hidden in flight");
    await s.context().close();
  }
  if (gpu) {
    step("a run ends and its kill replay plays through");
    const r = await page({ viewport: { width: 900, height: 560 } });
    await r.evaluate(() => localStorage.setItem("strait-difficulty", "ace")); await r.reload(); await r.waitForSelector("button.go");
    const replayButton = r.getByRole("button", { name: /Replay last kill/ });
    // Circling until the run ends (within 90 s). The game keeps only the last 480 frames, so a run whose last kill is older rightly offers no replay: fly again.
    for (let tries = 1; ; tries++) {
      await r.click("button.go"); await r.waitForSelector(".game.phase-playing"); await r.keyboard.down("d");
      await r.waitForSelector(".debrief", { timeout: 120000 }); await r.keyboard.up("d"); await r.waitForTimeout(300);
      if (await replayButton.count()) break;
      assert.ok(tries < 5, "a run with a recent kill within 5 tries");
      step("  no recent kill to replay, flying again");
      await r.evaluate(() => { localStorage.clear(); localStorage.setItem("strait-difficulty", "ace"); }); await r.reload();   // back to mission 1: circling never sinks the ships of mission 2
      await r.waitForSelector("button.go");
    }
    await replayButton.click(); await r.waitForSelector(".replay-badge");
    await r.waitForSelector(".replay-badge", { state: "detached", timeout: 20000 });
  }
  assert.deepEqual(errors, [], "no page errors");
  console.log("smoke ok");
} finally { await browser.close(); }
