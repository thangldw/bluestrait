import { LEVELS } from "../game/quality.js";
import { t } from "../i18n.js";
import { SaveTransfer } from "./SaveTransfer.jsx";

const Toggle = ({ label, on, onChange }) => <label className="set-row"><span>{label}</span><input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} /></label>;
const Pick = ({ label, value, onChange, options }) => <label className="set-row"><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value)}>{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>;

const LEVEL_NAMES = { min: "Very low", low: "Low", medium: "Medium", high: "High", ultra: "Ultra" };
const KEYS = [["Mouse", "the nose follows the cursor"], ["Click / Space", "guns"], ["Right-click / E", "missile"], ["Shift", "afterburner"], ["Q / A A / D D", "barrel roll"], ["C", "flares"], ["X", "Focus: slow time"], ["G", "Pip's orders"], ["V", "cockpit / chase view"], ["Esc", "pause"]];
const TOUCH = [["Left thumb", "drag to steer"], ["Guns", "fire on their own on target"], ["Missile", "missile on lock"], ["Roll", "dodge shots and close missiles"], ["Flares", "lure missiles away"], ["Focus", "slow time when the meter is full"]];

export function Settings({ s, touchUi }) {
  return (
    <div className="settings-grid">
      <section className="panel"><h3>{t("Game")}</h3>
        <Pick label={t("Language")} value={s.lang} onChange={s.onLangChange} options={s.langs.map((l) => [l.id, l.name])} />
        <Toggle label={t("Story films")} on={s.storyEnabled} onChange={s.onStoryChange} />
        <Toggle label={t("Narration")} on={s.narration} onChange={s.onNarrationChange} />
        <Toggle label={t("Sound")} on={s.soundEnabled} onChange={s.onSoundChange} />
      </section>
      <section className="panel"><h3>{t("Display")}</h3>
        <Pick label={t("Graphics")} value={s.graphics} onChange={s.onGraphicsChange} options={[["auto", `${t("Automatic")} (${t(LEVEL_NAMES[s.autoLevel])})`], ...LEVELS.map((q) => [q, t(LEVEL_NAMES[q])])]} />
        <Toggle label={t("Save power (30 FPS)")} on={s.saver} onChange={s.onSaverChange} />
        <Toggle label={t("Reduced motion")} on={s.reducedMotion} onChange={s.onReducedMotionChange} />
        <Toggle label={t("FPS counter")} on={s.showFps} onChange={s.onShowFpsChange} />
      </section>
      <section className="panel controls"><h3>{t("Controls")}</h3>
        <dl>{(touchUi ? TOUCH : KEYS).map(([k, what]) => <div key={k}><dt><kbd>{t(k)}</kbd></dt><dd>{t(what)}</dd></div>)}</dl>
        <p className="fine"><b>{t("Gamepad")}</b> {t("stick · A/RT guns · B/RB missile · X roll · LT burner · D-pad flares, Focus and orders · Start pause")}</p>
      </section>
      <section className="panel"><h3>{t("Saved progress")}</h3><p className="fine">{t("Progress lives in this browser. Export it to move to another device.")}</p><SaveTransfer /></section>
    </div>
  );
}
