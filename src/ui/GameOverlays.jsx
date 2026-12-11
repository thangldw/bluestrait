import { AIRCRAFT, silhouettePath } from "../game/aircraft.js";
import { CAMPAIGNS, MISSIONS, campaignOf, missionsOf } from "../game/missions.js";
import { PilotPanel } from "./PilotPanel.jsx";
import { LIVERIES, liveryUnlocked } from "../game/liveries.js";
import { RANKS, rankFor } from "../game/progress.js";
import { Pip } from "./Pip.jsx";
import { DailyCard } from "./DailyCard.jsx";
import { ContractsCard } from "./ContractsCard.jsx";
import { CountUp } from "./CountUp.jsx";
import { modifierFor } from "../game/daily.js";

const STATS = [["AGILITY", (s) => s.agility / 1.28], ["GUNS", (s) => s.guns / 1.25], ["ARMOUR", (s) => s.hull / 130]];

// `roster` is the campaign's aircraft; `locked` means the mission needs the selected one (bombs for carriers).
function Hangar({ selected, onSelect, roster, locked }) {
  return (
    <div className={`hangar n${roster.length}`} role="group" aria-label="Choose your aircraft">
      {roster.map((id) => AIRCRAFT[id]).map((aircraft) => (
        <button key={aircraft.id} type="button" className="jet" aria-pressed={aircraft.id === selected} disabled={locked && aircraft.id !== selected} onClick={() => onSelect(aircraft.id)}>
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

export const EMBLEM = { strait: "🏝️", midway: "⚓", britain: "🛡️", pearl: "🌺", kure: "🌸", bodenplatte: "❄️", korea: "⛰️", hanoi: "⭐", aurora: "🌌", neon: "🌃" };

function Campaigns({ campaign, onChange }) {
  return (
    <div className="campaigns" role="tablist" aria-label="Campaign">
      {CAMPAIGNS.map((c) => (
        <button key={c.id} type="button" role="tab" className={`campaign campaign-${c.id}`} aria-selected={campaign === c.id} onClick={() => onChange(c.id)}>
          <span className="campaign-emblem" aria-hidden="true">{EMBLEM[c.id]}</span><small>{c.year}</small><b>{c.name}</b>
        </button>
      ))}
    </div>
  );
}

function Missions({ campaign, mission, onChange, isUnlocked, stars }) {
  return (
    <div className="missions" role="group" aria-label="Choose a mission">
      {missionsOf(campaign).map((m, k) => {
        const open = isUnlocked(m.index);
        return (
          <button key={m.id} type="button" className="mission" aria-pressed={mission === m.index} disabled={!open} onClick={() => onChange(m.index)}>
            <small>{open ? `MISSION ${k + 1}` : "LOCKED"}</small><b>{m.name}</b>
            {open && <span className="stars" aria-label={`${stars?.[m.index] ?? 0} of 3 stars`}>{[0, 1, 2].map((j) => <i key={j} className={j < (stars?.[m.index] ?? 0) ? "on" : ""}>★</i>)}</span>}
          </button>
        );
      })}
      {campaign === "strait" && (
        <button type="button" className="mission survival" aria-pressed={mission === -1} onClick={() => onChange(-1)}>
          <small>ENDLESS</small><b>Survival</b>
        </button>
      )}
    </div>
  );
}

const REASONS = { target: (name) => `Too many bombers reached ${name}`, shot: () => "Shot down" };

function Settings({ soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, storyEnabled, onStoryChange }) {
  return (
    <div className="settings">
      <label><input type="checkbox" checked={soundEnabled} onChange={(e) => onSoundChange(e.target.checked)} /> Sound</label>
      {onStoryChange && <label><input type="checkbox" checked={storyEnabled} onChange={(e) => onStoryChange(e.target.checked)} /> Story films</label>}
      <label><input type="checkbox" checked={reducedMotion} onChange={(e) => onReducedMotionChange(e.target.checked)} /> Reduced motion</label>
    </div>
  );
}

export function GameOverlays({ contracts, logCount, onOpenLogbook, hud, best, newBest, campaign, onCampaignChange, mission, onMissionChange, isUnlocked, roster, aircraftLocked, hasFilm, stars, profile, lastRun, livery, onLiveryChange, touchUi, aircraftId, onAircraftChange, soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, storyEnabled, onStoryChange, onWatchStory, daily, onFlyDaily, onStart }) {
  if (hud.phase === "playing") return null;
  const over = hud.phase === "over", won = hud.phase === "won", ended = over || won;
  const camp = CAMPAIGNS.find((c) => c.id === campaign) || CAMPAIGNS[0];
  const brief = MISSIONS[mission]?.brief ?? "Waves keep coming and get harder. How long can you hold the strait?";
  const list = won ? missionsOf(campaignOf(hud.mission).id) : [], finale = won && list[list.length - 1]?.index === hud.mission;
  const FINALE = { strait: "The strait is yours", midway: "The tide turns in the Pacific", britain: "The few held the sky", pearl: "Oahu fought back",
    kure: "The 343rd held the sky", bodenplatte: "The last great raid is broken", korea: "MiG Alley is yours", hanoi: "The sky over Hanoi held",
    aurora: "The ice is quiet again", neon: "New Kaigan shines on" };
  const goalName = MISSIONS[hud.mission]?.goal?.target?.name;
  return (
    <div className="overlay">
      <div className="sheet">
        {ended ? (
          <>
            <div className="eyebrow">{won ? `MISSION COMPLETE · ${MISSIONS[hud.mission].name.toUpperCase()}` : daily?.result ? `DAILY SORTIE · ${modifierFor(daily.result.day).name.toUpperCase()}` : hud.reason === "target" ? "MISSION FAILED" : "SHOT DOWN"}{daily?.result?.newBest ? " · TODAY'S BEST" : newBest ? " · NEW BEST" : ""}</div>
            {daily?.result && <p className="daily-result">🔥 {daily.result.streak}-day streak · today's best {daily.result.best.toLocaleString("en-US")}</p>}
            {won && <div className="stars big" aria-label={`${hud.stars} of 3 stars`}>{[0, 1, 2].map((k) => <i key={k} className={k < hud.stars ? "on" : ""}>★</i>)}</div>}
            <h2>{finale ? FINALE[campaignOf(hud.mission).id] : over && hud.reason === "target" ? REASONS.target(goalName) : `${hud.kills} ${hud.kills === 1 ? "target" : "targets"} down`}</h2>
            <div className="results">
              <div><small>SCORE</small><b><CountUp value={hud.score} reduced={reducedMotion} /></b></div>
              <div><small>KILLS</small><b><CountUp value={hud.kills} ms={600} reduced={reducedMotion} /></b></div>
              <div><small>WAVE</small><b>{hud.wave}</b></div>
              <div><small>BEST</small><b>{best.toLocaleString("en-US")}</b></div>
            </div>
          </>
        ) : (
          <>
            <Pip className="title-pip" />
            <div className="eyebrow">{campaign === "strait" ? "AIR COMBAT OVER THE STRAIT" : `${camp.name.toUpperCase()} · ${camp.year}`}</div>
            <h1 aria-label="BLUE STRAIT">BLUE <em>STRAIT</em></h1>
            <p>{campaign === "strait" ? "Hostile fighters are over the islands. Point your nose at one and the guns open up by themselves; when the diamond locks, send a missile." : `${camp.blurb} Each mission opens with a short film of what really happened, then you fly it.`}</p>
          </>
        )}
        {daily && onFlyDaily && <DailyCard day={daily.day} view={daily.view} onFly={onFlyDaily} />}
        {profile && <PilotPanel profile={profile} lastRun={ended ? lastRun : null} />}
        {contracts && daily && <ContractsCard day={daily.day} record={contracts} logCount={logCount} logTotal={AIRCRAFT.length} onOpenLogbook={onOpenLogbook} />}
        <Campaigns campaign={campaign} onChange={onCampaignChange} />
        <Missions campaign={campaign} mission={mission} onChange={onMissionChange} isUnlocked={isUnlocked} stars={stars} />
        <p className="brief">{brief}{hasFilm && onWatchStory && <> <button type="button" className="link-btn" onClick={onWatchStory}>Watch the story ›</button></>}</p>
        <Hangar selected={aircraftId} onSelect={onAircraftChange} roster={roster} locked={aircraftLocked} />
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
