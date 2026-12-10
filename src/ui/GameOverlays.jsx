import { AIRCRAFT, silhouettePath } from "../game/aircraft.js";
import { MISSIONS } from "../game/missions.js";
import { PilotPanel } from "./PilotPanel.jsx";
import { LIVERIES, liveryUnlocked } from "../game/liveries.js";
import { RANKS, rankFor } from "../game/progress.js";
import { Pip } from "./Pip.jsx";
import { DailyCard } from "./DailyCard.jsx";
import { modifierFor } from "../game/daily.js";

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

function Liveries({ selected, onSelect, xp }) {
  const rank = rankFor(xp).index;
  return (
    <div className="liveries" role="group" aria-label="Paint scheme">
      {LIVERIES.map((l) => {
        const open = liveryUnlocked(l, rank);
        return (
          <button key={l.id} type="button" className="livery" aria-pressed={selected === l.id} disabled={!open} onClick={() => onSelect(l.id)}
            title={open ? l.name : `Unlocks at ${RANKS[l.rank].name}`}>
            <span className={`swatch swatch-${l.id}`} aria-hidden="true" />
            <small>{open ? l.name : RANKS[l.rank].name}</small>
            {!open && <span className="visually-hidden">Locked until rank {RANKS[l.rank].name}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Missions({ mission, onChange, unlocked, stars }) {
  return (
    <div className="missions" role="group" aria-label="Choose a mission">
      {MISSIONS.map((m, i) => (
        <button key={m.id} type="button" className="mission" aria-pressed={mission === i} disabled={i >= unlocked} onClick={() => onChange(i)}>
          <small>{i < unlocked ? `MISSION ${i + 1}` : "LOCKED"}</small><b>{m.name}</b>
          {i < unlocked && <span className="stars" aria-label={`${stars?.[i] ?? 0} of 3 stars`}>{[0, 1, 2].map((k) => <i key={k} className={k < (stars?.[i] ?? 0) ? "on" : ""}>★</i>)}</span>}
        </button>
      ))}
      <button type="button" className="mission survival" aria-pressed={mission === -1} onClick={() => onChange(-1)}>
        <small>ENDLESS</small><b>Survival</b>
      </button>
    </div>
  );
}

function Settings({ soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, storyEnabled, onStoryChange }) {
  return (
    <div className="settings">
      <label><input type="checkbox" checked={soundEnabled} onChange={(e) => onSoundChange(e.target.checked)} /> Sound</label>
      {onStoryChange && <label><input type="checkbox" checked={storyEnabled} onChange={(e) => onStoryChange(e.target.checked)} /> Story films</label>}
      <label><input type="checkbox" checked={reducedMotion} onChange={(e) => onReducedMotionChange(e.target.checked)} /> Reduced motion</label>
    </div>
  );
}

export function GameOverlays({ hud, best, newBest, mission, onMissionChange, unlocked, stars, profile, lastRun, livery, onLiveryChange, touchUi, aircraftId, onAircraftChange, soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, storyEnabled, onStoryChange, onWatchStory, daily, onFlyDaily, onStart }) {
  if (hud.phase === "playing") return null;
  const over = hud.phase === "over", won = hud.phase === "won", ended = over || won;
  const brief = MISSIONS[mission]?.brief ?? "Waves keep coming and get harder. How long can you hold the strait?";
  const finale = won && hud.mission === MISSIONS.length - 1;
  return (
    <div className="overlay">
      <div className="sheet">
        {ended ? (
          <>
            <div className="eyebrow">{won ? `MISSION COMPLETE · ${MISSIONS[hud.mission].name.toUpperCase()}` : daily?.result ? `DAILY SORTIE · ${modifierFor(daily.result.day).name.toUpperCase()}` : "SHOT DOWN"}{daily?.result?.newBest ? " · TODAY'S BEST" : newBest ? " · NEW BEST" : ""}</div>
            {daily?.result && <p className="daily-result">🔥 {daily.result.streak}-day streak · today's best {daily.result.best.toLocaleString("en-US")}</p>}
            {won && <div className="stars big" aria-label={`${hud.stars} of 3 stars`}>{[0, 1, 2].map((k) => <i key={k} className={k < hud.stars ? "on" : ""}>★</i>)}</div>}
            <h2>{finale ? "The strait is yours" : `${hud.kills} ${hud.kills === 1 ? "target" : "targets"} down`}</h2>
            <div className="results">
              <div><small>SCORE</small><b>{hud.score.toLocaleString("en-US")}</b></div>
              <div><small>KILLS</small><b>{hud.kills}</b></div>
              <div><small>WAVE</small><b>{hud.wave}</b></div>
              <div><small>BEST</small><b>{best.toLocaleString("en-US")}</b></div>
            </div>
          </>
        ) : (
          <>
            <Pip className="title-pip" />
            <div className="eyebrow">AIR COMBAT OVER THE STRAIT</div>
            <h1 aria-label="BLUE STRAIT">BLUE <em>STRAIT</em></h1>
            <p>Hostile fighters are over the islands. Point your nose at one and the guns open up by themselves; when the diamond locks, send a missile.</p>
          </>
        )}
        {daily && onFlyDaily && <DailyCard day={daily.day} view={daily.view} onFly={onFlyDaily} />}
        {profile && <PilotPanel profile={profile} lastRun={ended ? lastRun : null} />}
        <Missions mission={mission} onChange={onMissionChange} unlocked={unlocked} stars={stars} />
        <p className="brief">{brief}{mission >= 0 && onWatchStory && <> <button type="button" className="link-btn" onClick={onWatchStory}>Watch the story ›</button></>}</p>
        <Hangar selected={aircraftId} onSelect={onAircraftChange} />
        {profile && onLiveryChange && <Liveries selected={livery} onSelect={onLiveryChange} xp={profile.xp} />}
        {touchUi ? (
          <div className="keys">
            <span><kbd>Left thumb</kbd>drag to steer</span>
            <span><kbd>Guns</kbd>fire on their own on target</span>
            <span><kbd>MSL</kbd>missile on lock</span>
            <span><kbd>Burner</kbd>hold for speed</span>
          </div>
        ) : (
        <div className="keys">
          <span><kbd>Mouse</kbd>the nose follows the cursor</span>
          <span><kbd>Click / Space</kbd>guns</span>
          <span><kbd>Right-click / E</kbd>missile</span>
          <span><kbd>Shift</kbd>afterburner</span>
          <span><kbd>V</kbd>cockpit / chase view</span>
          <span><kbd>Esc</kbd>pause</span>
          <span><kbd>Gamepad</kbd>stick · A/RT guns · B/RB missile · LT burner · Start pause</span>
        </div>
        )}
        <div className="foot">
          <Settings soundEnabled={soundEnabled} onSoundChange={onSoundChange} reducedMotion={reducedMotion} onReducedMotionChange={onReducedMotionChange} storyEnabled={storyEnabled} onStoryChange={onStoryChange} />
          <button type="button" className="go" onClick={onStart}>{won && mission !== hud.mission ? "Next mission" : over ? "Fly again" : won ? "Fly again" : "Take off"}</button>
        </div>
      </div>
    </div>
  );
}
