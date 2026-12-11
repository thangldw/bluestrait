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
