import assert from "node:assert/strict";
import test from "node:test";
import { getLang, setLang, t } from "../src/i18n.js";

test("t translates into Vietnamese and Japanese, fills placeholders and falls back to English", () => {
  const before = getLang();
  setLang("vi"); assert.equal(t("Take off"), "Cất cánh"); assert.equal(t("WAVE {n}", { n: 3 }), "ĐỢT 3");
  setLang("ja"); assert.equal(t("Take off"), "離陸"); assert.equal(t("Protect {name}", { name: "HANOI" }), "HANOIを守れ");
  assert.equal(t("No such text"), "No such text");
  setLang("xx"); assert.equal(getLang(), "en"); assert.equal(t("Take off"), "Take off");
  setLang(before);
});

test("Vietnamese and Japanese cover every brief, film scene, disclaimer, twist, rank and medal", async () => {
  const { MISSIONS, CAMPAIGNS } = await import("../src/game/missions.js");
  const { STORY, STORY_DISCLAIMERS } = await import("../src/game/story.js");
  const { MODIFIERS } = await import("../src/game/daily.js");
  const { RANKS, MEDALS } = await import("../src/game/progress.js");
  for (const lang of ["vi", "ja"]) {
    const c = (await import(`../src/content/${lang}.js`)).default;
    for (const m of MISSIONS) assert.ok(c.briefs[m.id], `${lang} brief ${m.id}`);
    for (const k of CAMPAIGNS) assert.ok(c.blurbs[k.id] && c.finales[k.id], `${lang} campaign ${k.id}`);
    for (const k of Object.keys(STORY_DISCLAIMERS)) assert.equal(c.disclaimers[k]?.length, 2, `${lang} disclaimer ${k}`);
    for (const ch of STORY) ch.scenes.forEach((_, i) => assert.equal(c.scenes[`${ch.mission}#${i}`]?.length, 2, `${lang} scene ${ch.mission}#${i}`));
    for (const m of MODIFIERS) assert.ok(c.mods[m.id], `${lang} twist ${m.id}`);
    assert.equal(c.ranks.length, RANKS.length);
    for (const m of MEDALS) assert.ok(c.medals[m.id], `${lang} medal ${m.id}`);
  }
});
