import { AIRCRAFT } from "../game/aircraft.js";
import { t, tc } from "../i18n.js";
import { CFG } from "../game/config.js";
import { MISSIONS } from "../game/missions.js";
import { Icon } from "./Icon.jsx";
import { Pip } from "./Pip.jsx";
import { MODIFIERS } from "../game/daily.js";

// Hold-to-act buttons for touch screens; pointer capture keeps a slid-off thumb from leaving the action stuck on.
function HoldButton({ className, label, children, onHold }) {
  const on = (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); onHold(true); };
  const off = () => onHold(false);
  return <button type="button" className={className} aria-label={label} onPointerDown={on} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off}>{children}</button>;
}
const TapButton = ({ className, label, children, onTap, off = false }) => <button type="button" className={`${className}${off ? " spent" : ""}`} aria-label={label} onPointerDown={(e) => { e.preventDefault(); onTap(); }}>{children}</button>;

function TouchControls({ touch, chase, onToggleView, arms, hud }) {
  return (
    <div className="touch-controls">
      <button type="button" className="touch-view" aria-label={chase ? t("COCKPIT") : t("CHASE")} onClick={onToggleView}><Icon name="view" /></button>
      {hud.ally && <TapButton className="touch-order" label={t("Pip's orders")} onTap={touch.order}>{t(hud.ally === "cover" ? "COVER" : "HUNT")}</TapButton>}
      {hud.focus >= 1 && <TapButton className="touch-focus" label={t("Focus")} onTap={touch.focus}><Icon name="focus" /><small>{t("Focus")}</small></TapButton>}
      <TapButton className="touch-roll" label={t("Roll")} off={!hud.rollReady} onTap={touch.roll}><Icon name="roll" size={24} /></TapButton>
      {hud.flaresMax > 0 && <TapButton className="touch-flare" label={t("Flares")} off={!hud.flares} onTap={touch.flare}><Icon name="flare" size={24} /><small>{hud.flares}</small></TapButton>}
      <HoldButton className="touch-boost" label={arms === "MISSILES" ? t("BURNER") : t("BOOST")} onHold={touch.boost}><Icon name="boost" size={26} /></HoldButton>
      {arms && <TapButton className="touch-missile" label={t(arms)} off={!hud.missiles} onTap={touch.missile}><Icon name={arms === "BOMBS" ? "bomb" : "missile"} size={26} /><small>{hud.missiles}</small></TapButton>}
      <HoldButton className="touch-fire" label={t("GUNS")} onHold={touch.fire}><Icon name="guns" size={34} /></HoldButton>
    </div>
  );
}

// Flight School: what each lesson asks for. {k} is the control, which depends on how the game is being played.
const LESSON_TEXT = {
  steer: ["Steer", "Fly with {k}. Turn all the way round.", "the mouse", "your left thumb"],
  boost: ["Afterburner", "Hold {k} and feel it push.", "Shift", "the double arrow"],
  roll: ["Barrel roll", "Press {k}. Shots pass straight through a rolling aircraft.", "Q", "the round arrow"],
  guns: ["Guns", "Put the drone under the cross. Guns fire on their own; {k} fires them by hand.", "Space", "the big button"],
  missile: ["Missiles", "Hold the drone near your nose until the diamond closes, then press {k}.", "E", "the missile button"],
  flares: ["Flares", "A missile is coming from behind. Press {k} to lure it away.", "C", "the flare button"],
  focus: ["Focus", "Kills and late dodges fill the meter. Press {k} to slow the world.", "X", "Focus"],
};
function Lesson({ lesson, touch }) {
  const text = LESSON_TEXT[lesson.id]; if (!text) return null;
  const [before, after] = t(text[1]).split("{k}");
  return (
    <section className="lesson" role="status" key={lesson.id}>
      <small>{t("Flight School")} · {lesson.step + 1}/{lesson.of}</small>
      <b>{t(text[0])}</b>
      <p>{before}<kbd>{t(text[touch ? 3 : 2])}</kbd>{after}</p>
      <div className="track"><i style={{ width: `${lesson.progress * 100}%` }} /></div>
    </section>
  );
}

const Pips = ({ have, of }) => <span className="pips">{Array.from({ length: of }, (_, k) => <i key={k} className={k < have ? "on" : ""} />)}</span>;

export function GameHud({ hud, toast, callout, medalToast, radio, rival, chase, touch, onToggleView, onPause }) {
  // results of a finished run (a copied link, a saved photo, a new medal) still need their message
  const note = medalToast?.text && <div className="medal-toast" key={`m${medalToast.at}`} role="status">{medalToast.text}</div>;
  if (hud.phase !== "playing") return hud.phase === "title" ? null : <div className="toast-layer">{note}</div>;
  const cleared = hud.waveSize ? (1 - hud.hostile / hud.waveSize) * 100 : 0;
  const low = hud.hull < hud.hullMax * 0.35;
  const mission = MISSIONS[hud.mission], goal = hud.goal, mod = hud.mod && MODIFIERS.find((m) => m.id === hud.mod);
  // missiles, bombs (Dauntless) or guns only (other piston aircraft and early jets)
  const armsMax = hud.armsMax ?? CFG.missiles, arms = hud.bombs ? "BOMBS" : armsMax ? "MISSILES" : null;
  return (
    <div className={`game-hud ${hud.focusOn ? "focus-on" : ""}`}>
      <section className="chip hud-score" aria-label="Score">
        <span>{t("SCORE")}</span>
        <strong>{hud.score.toLocaleString("en-US")}</strong>
        {rival > 0 && <span className={`hud-rival ${hud.score > rival ? "ahead" : ""}`}>{t("TO BEAT")} {rival.toLocaleString("en-US")}</span>}
      </section>

      {hud.lesson ? <Lesson lesson={hud.lesson} touch={touch} /> : (
        <section className="chip hud-wave" aria-label="Wave">
          {mission && <div className="mission-name">{mission.name.toUpperCase()}</div>}
          {!mission && mod && <div className="mission-name">{(tc("mods", mod.id)?.[0] || mod.name).toUpperCase()}</div>}
          <div className="row"><span>{t("WAVE")} {Math.max(1, hud.wave)}{mission && goal?.type !== "timer" ? `/${hud.missionWaves}` : ""}</span><span>{hud.hostile} {t("HOSTILE")}{hud.ships ? ` · ${t("{n} SHIPS", { n: hud.ships })}` : ""}</span></div>
          <div className="track"><i style={{ width: `${cleared}%` }} /></div>
          {goal && (
            <div className={`goal ${goal.type === "target" && goal.done >= goal.of - 1 ? "danger" : ""}`} role="status">
              {goal.type === "timer" ? <span>{t(goal.label)} · {goal.done}s / {goal.of}s</span> : <span>{t(goal.label)} · {t("{n} THROUGH · {of} LOSES", { n: goal.done, of: goal.of })}</span>}
              {goal.type === "timer" && <div className="track"><i style={{ width: `${(goal.done / goal.of) * 100}%` }} /></div>}
            </div>
          )}
          {hud.overdrive > 0 && <div className="overdrive" role="status">{t("OVERDRIVE")} · {hud.overdrive}s</div>}
          {hud.boss >= 0 && (
            <div className="boss" role="progressbar" aria-label="Flagship" aria-valuemin="0" aria-valuemax="100" aria-valuenow={hud.boss}>
              <span>{t("FLAGSHIP")}</span><div className="track"><i style={{ width: `${hud.boss}%` }} /></div>
            </div>
          )}
        </section>
      )}

      <section className="chip hud-kills" aria-label="Kills">
        <span>{t("KILLS")}</span>
        <strong>{hud.kills}</strong>
      </section>

      {toast.text && <div className="event-toast" key={toast.at} role="status">{toast.text}</div>}
      {callout?.text && <div className="streak-callout" key={`c${callout.at}`} aria-hidden="true">{t(callout.text)}</div>}
      {radio?.text && !hud.lesson && (
        <div className="radio" key={`r${radio.at}`} role="status" aria-label="Wingman radio">
          <Pip mood={low ? "worried" : "happy"} />
          <p><b>PIP</b>{radio.text}</p>
        </div>
      )}
      {note}

      <section className={`chip hud-hull ${low ? "low" : ""}`} aria-label="Aircraft and hull">
        <div className="row"><strong>{AIRCRAFT[hud.aircraftId].name}</strong><span>{t("HULL")} {hud.hull}</span></div>
        <div className="track" role="progressbar" aria-label="Hull" aria-valuemin="0" aria-valuemax={hud.hullMax} aria-valuenow={hud.hull}>
          <i style={{ width: `${(hud.hull / hud.hullMax) * 100}%` }} />
        </div>
        <div className={`focus-meter ${hud.focus >= 1 ? "full" : ""}`} role="progressbar" aria-label={t("Focus")} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(hud.focus * 100)}>
          <span>{t("Focus")}</span><div className="track"><i style={{ width: `${hud.focus * 100}%` }} /></div>{!touch && <kbd>X</kbd>}
        </div>
      </section>

      {!touch && (
        <section className="chip hud-arms" aria-label={arms ? `${arms.toLowerCase()} ${hud.missiles} of ${armsMax}` : "Guns only"}>
          {arms ? <div className="arm"><span>{t(arms)}</span><Pips have={hud.missiles} of={armsMax} /><kbd>E</kbd></div> : <span>{t("GUNS ONLY")}</span>}
          {hud.flaresMax > 0 && <div className="arm"><span>{t("FLARES")}</span><Pips have={hud.flares} of={hud.flaresMax} /><kbd>C</kbd></div>}
          <div className={`arm ${hud.rollReady ? "" : "spent"}`}><span>{t("ROLL")}</span><kbd>Q</kbd></div>
          {hud.ally && <div className="arm"><span>PIP · {t(hud.ally === "cover" ? "COVER" : "HUNT")}</span><kbd>G</kbd></div>}
        </section>
      )}
      {touch && <button type="button" className="touch-pause" aria-label={t("pause")} onClick={onPause}><Icon name="pause" size={22} /></button>}
      {touch && <TouchControls touch={touch} chase={chase} onToggleView={onToggleView} arms={arms} hud={hud} />}
    </div>
  );
}
