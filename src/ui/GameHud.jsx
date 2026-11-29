import { AIRCRAFT } from "../game/aircraft.js";
import { CFG } from "../game/config.js";

export function GameHud({ hud, toast, chase }) {
  if (hud.phase !== "playing") return null;
  const cleared = hud.waveSize ? (1 - hud.hostile / hud.waveSize) * 100 : 0;
  const low = hud.hull < hud.hullMax * 0.35;
  return (
    <div className="game-hud">
      <section className="chip hud-score" aria-label="Score">
        <span>SCORE</span>
        <strong>{hud.score.toLocaleString("en-US")}</strong>
      </section>

      <section className="chip hud-wave" aria-label="Wave">
        <div className="row"><span>WAVE {Math.max(1, hud.wave)}</span><span>{hud.hostile} HOSTILE</span></div>
        <div className="track"><i style={{ width: `${cleared}%` }} /></div>
      </section>

      <section className="chip hud-kills" aria-label="Kills">
        <span>KILLS</span>
        <strong>{hud.kills}</strong>
      </section>

      {toast.text && <div className="event-toast" key={toast.at} role="status">{toast.text}</div>}

      <section className={`chip hud-hull ${low ? "low" : ""}`} aria-label="Aircraft and hull">
        <div className="row"><strong>{AIRCRAFT[hud.aircraftId].name}</strong><span>HULL {hud.hull}</span></div>
        <div className="track" role="progressbar" aria-label="Hull" aria-valuemin="0" aria-valuemax={hud.hullMax} aria-valuenow={hud.hull}>
          <i style={{ width: `${(hud.hull / hud.hullMax) * 100}%` }} />
        </div>
      </section>

      <section className="chip hud-arms" aria-label={`Missiles ${hud.missiles} of ${CFG.missiles}`}>
        <span>MISSILES</span>
        <div className="pips">{Array.from({ length: CFG.missiles }, (_, k) => <i key={k} className={k < hud.missiles ? "on" : ""} />)}</div>
        <span className="view-hint">V · {chase ? "COCKPIT" : "CHASE"}</span>
      </section>
    </div>
  );
}
