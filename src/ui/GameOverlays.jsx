import { AIRCRAFT, silhouettePath } from "../game/aircraft.js";

const STATS = [["AGILITY", (s) => s.agility / 1.28], ["GUNS", (s) => s.guns / 1.25], ["ARMOUR", (s) => s.hull / 130]];

function Hangar({ selected, onSelect }) {
  return (
    <div className="hangar" role="group" aria-label="Choose your aircraft">
      {AIRCRAFT.map((aircraft) => (
        <button key={aircraft.id} type="button" className="jet" aria-pressed={aircraft.id === selected} onClick={() => onSelect(aircraft.id)}>
          <svg viewBox="-5 -6.4 10 12.8" aria-hidden="true"><path d={silhouettePath(aircraft)} /></svg>
          <b>{aircraft.name}</b>
          <small>{aircraft.role}</small>
          <dl>
            {STATS.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd><i style={{ width: `${Math.round(Math.min(1, value(aircraft.stats)) * 100)}%` }} /></dd></div>
            ))}
          </dl>
        </button>
      ))}
    </div>
  );
}

function Settings({ soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange }) {
  return (
    <div className="settings">
      <label><input type="checkbox" checked={soundEnabled} onChange={(e) => onSoundChange(e.target.checked)} /> Sound</label>
      <label><input type="checkbox" checked={reducedMotion} onChange={(e) => onReducedMotionChange(e.target.checked)} /> Reduced motion</label>
    </div>
  );
}

export function GameOverlays({ hud, best, newBest, aircraftId, onAircraftChange, soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, onStart }) {
  if (hud.phase === "playing") return null;
  const over = hud.phase === "over";
  return (
    <div className="overlay">
      <div className="sheet">
        {over ? (
          <>
            <div className="eyebrow">SHOT DOWN{newBest ? " · NEW BEST" : ""}</div>
            <h2>{hud.kills} {hud.kills === 1 ? "bandit" : "bandits"} down</h2>
            <div className="results">
              <div><small>SCORE</small><b>{hud.score.toLocaleString("en-US")}</b></div>
              <div><small>KILLS</small><b>{hud.kills}</b></div>
              <div><small>WAVE</small><b>{hud.wave}</b></div>
              <div><small>BEST</small><b>{best.toLocaleString("en-US")}</b></div>
            </div>
          </>
        ) : (
          <>
            <div className="eyebrow">AIR COMBAT OVER THE STRAIT</div>
            <h1 aria-label="BLUE STRAIT">BLUE <em>STRAIT</em></h1>
            <p>Hostile fighters are over the islands. Point your nose at one and the guns open up by themselves; when the diamond locks, send a missile.</p>
          </>
        )}
        <Hangar selected={aircraftId} onSelect={onAircraftChange} />
        <div className="keys">
          <span><kbd>Mouse</kbd>the nose follows the cursor</span>
          <span><kbd>Click / Space</kbd>guns</span>
          <span><kbd>Right-click / E</kbd>missile</span>
          <span><kbd>Shift</kbd>afterburner</span>
          <span><kbd>V</kbd>cockpit / chase view</span>
        </div>
        <div className="foot">
          <Settings soundEnabled={soundEnabled} onSoundChange={onSoundChange} reducedMotion={reducedMotion} onReducedMotionChange={onReducedMotionChange} />
          <button type="button" className="go" onClick={onStart}>{over ? "Fly again" : "Take off"}</button>
        </div>
      </div>
    </div>
  );
}
