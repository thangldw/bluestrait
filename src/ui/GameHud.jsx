import { AIRCRAFT } from "../game/aircraft.js";
import { t } from "../i18n.js";
import { CFG } from "../game/config.js";
import { MISSIONS } from "../game/missions.js";
import { Pip } from "./Pip.jsx";
import { MODIFIERS } from "../game/daily.js";
const modifierFor = (_day, id) => MODIFIERS.find((m) => m.id === id) || MODIFIERS[0];

// Hold-to-act buttons for touch screens; pointer capture keeps a slid-off thumb from leaving the action stuck on.
function HoldButton({ className, label, onHold }) {
  const on = (e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); onHold(true); };
  const off = () => onHold(false);
  return <button type="button" className={className} onPointerDown={on} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off}>{label}</button>;
}

function TouchControls({ touch, chase, onToggleView, arms }) {
  return (
    <div className="touch-controls">
      <button type="button" className="touch-view" onClick={onToggleView}>{chase ? t("COCKPIT") : t("CHASE")}</button>
      <HoldButton className="touch-boost" label={arms === "MISSILES" ? t("BURNER") : t("BOOST")} onHold={touch.boost} />
      {arms && <button type="button" className="touch-missile" onPointerDown={(e) => { e.preventDefault(); touch.missile(); }}>{arms === "BOMBS" ? "BOMB" : "MSL"}</button>}
      <HoldButton className="touch-fire" label={t("GUNS")} onHold={touch.fire} />
    </div>
  );
}

export function GameHud({ hud, toast, callout, medalToast, radio, chase, touch, onToggleView }) {
  if (hud.phase !== "playing") return null;
  const cleared = hud.waveSize ? (1 - hud.hostile / hud.waveSize) * 100 : 0;
  const low = hud.hull < hud.hullMax * 0.35;
  const mission = MISSIONS[hud.mission], goal = hud.goal;
  // missiles, bombs (Dauntless) or guns only (other piston aircraft and early jets)
  const armsMax = hud.armsMax ?? CFG.missiles, arms = hud.bombs ? "BOMBS" : armsMax ? "MISSILES" : null;
  return (
    <div className="game-hud">
      <section className="chip hud-score" aria-label="Score">
        <span>{t("SCORE")}</span>
        <strong>{hud.score.toLocaleString("en-US")}</strong>
      </section>

      <section className="chip hud-wave" aria-label="Wave">
        {mission && <div className="mission-name">{mission.name.toUpperCase()}</div>}
        {!mission && hud.mod && <div className="mission-name">DAILY · {modifierFor(null, hud.mod).name.toUpperCase()}</div>}
        <div className="row"><span>{t("WAVE")} {Math.max(1, hud.wave)}{mission ? ` / ${hud.missionWaves}` : ""}</span><span>{hud.hostile} {t("HOSTILE")}{hud.ships ? ` · ${hud.ships} SHIP${hud.ships > 1 ? "S" : ""}` : ""}</span></div>
        <div className="track"><i style={{ width: `${cleared}%` }} /></div>
        {goal && (
          <div className={`goal ${goal.type === "target" && goal.done >= goal.of - 1 ? "danger" : ""}`} role="status">
            {goal.type === "timer" ? <span>{goal.label} · {goal.done}s / {goal.of}s</span> : <span>{goal.label} · {goal.done} OF {goal.of} BOMBERS THROUGH LOSES</span>}
            {goal.type === "timer" && <div className="track"><i style={{ width: `${(goal.done / goal.of) * 100}%` }} /></div>}
          </div>
        )}
        {hud.overdrive > 0 && <div className="overdrive" role="status">OVERDRIVE · {hud.overdrive}s</div>}
        {hud.boss >= 0 && (
          <div className="boss" role="progressbar" aria-label="Flagship" aria-valuemin="0" aria-valuemax="100" aria-valuenow={hud.boss}>
            <span>{t("FLAGSHIP")}</span><div className="track"><i style={{ width: `${hud.boss}%` }} /></div>
          </div>
        )}
      </section>

      <section className="chip hud-kills" aria-label="Kills">
        <span>{t("KILLS")}</span>
        <strong>{hud.kills}</strong>
      </section>

      {toast.text && <div className="event-toast" key={toast.at} role="status">{toast.text}</div>}
      {callout?.text && <div className="streak-callout" key={`c${callout.at}`} aria-hidden="true">{callout.text}</div>}
      {radio?.text && (
        <div className="radio" key={`r${radio.at}`} role="status" aria-label="Wingman radio">
          <Pip mood={hud.hull < hud.hullMax * 0.35 && hud.phase === "playing" ? "worried" : "happy"} />
          <p><b>PIP</b>{radio.text}</p>
        </div>
      )}
      {medalToast?.text && <div className="medal-toast" key={`m${medalToast.at}`} role="status">{medalToast.text}</div>}

      <section className={`chip hud-hull ${low ? "low" : ""}`} aria-label="Aircraft and hull">
        <div className="row"><strong>{AIRCRAFT[hud.aircraftId].name}</strong><span>HULL {hud.hull}</span></div>
        <div className="track" role="progressbar" aria-label="Hull" aria-valuemin="0" aria-valuemax={hud.hullMax} aria-valuenow={hud.hull}>
          <i style={{ width: `${(hud.hull / hud.hullMax) * 100}%` }} />
        </div>
      </section>

      <section className="chip hud-arms" aria-label={arms ? `${arms.toLowerCase()} ${hud.missiles} of ${armsMax}` : "Guns only"}>
        <span>{arms ? t(arms) : t("GUNS ONLY")}</span>
        {arms && <div className="pips">{Array.from({ length: armsMax }, (_, k) => <i key={k} className={k < hud.missiles ? "on" : ""} />)}</div>}
        {!touch && <span className="view-hint">V · {chase ? t("COCKPIT") : t("CHASE")}</span>}
      </section>
      {touch && <TouchControls touch={touch} chase={chase} onToggleView={onToggleView} arms={arms} />}
    </div>
  );
}
