import { useState } from "react";
import { AIRCRAFT, silhouettePath } from "../game/aircraft.js";
import { t, tc } from "../i18n.js";
import { SaveTransfer } from "./SaveTransfer.jsx";
import { CAMPAIGNS, MISSIONS, campaignOf, missionsOf } from "../game/missions.js";
import { PilotPanel } from "./PilotPanel.jsx";
import { LIVERIES, liveryUnlocked } from "../game/liveries.js";
import { RANKS, rankFor } from "../game/progress.js";
import { Pip } from "./Pip.jsx";
import { DailyCard } from "./DailyCard.jsx";
import { ContractsCard } from "./ContractsCard.jsx";
import { CountUp } from "./CountUp.jsx";
import { Workshop } from "./Workshop.jsx";
import { modifierFor } from "../game/daily.js";

const STATS = [["AGILITY", (s) => s.agility / 1.28], ["GUNS", (s) => s.guns / 1.25], ["ARMOUR", (s) => s.hull / 130]];

// `roster` is the campaign's aircraft; `locked` means the mission needs the selected one (bombs for carriers).
function Hangar({ selected, onSelect, roster, locked }) {
  return (
    <div className={`hangar n${roster.length}`} role="group" aria-label={t("Choose your aircraft")}>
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
            <span className={`swatch swatch-${l.id}`} aria-hidden="true">{!open && <span className="swatch-lock">🔒</span>}</span>
            <small>{l.name}</small>
            {!open && <em className="livery-req">{t("Rank: {name}", { name: tc("ranks", l.rank) || RANKS[l.rank].name })}</em>}
            {!open && <span className="visually-hidden">Locked until rank {RANKS[l.rank].name}</span>}
          </button>
        );
      })}
    </div>
  );
}

export const EMBLEM = { strait: "🏝️", midway: "⚓", britain: "🛡️", pearl: "🌺", kure: "🌸", bodenplatte: "❄️", korea: "⛰️", hanoi: "⭐", aurora: "🌌", neon: "🌃", duels: "⚔️" };

function Campaigns({ campaign, onChange }) {
  return (
    <div className="campaigns" role="tablist" aria-label={t("Campaign")}>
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
    <div className="missions" role="group" aria-label={t("Choose a mission")}>
      {missionsOf(campaign).map((m, k) => {
        const open = isUnlocked(m.index);
        return (
          <button key={m.id} type="button" className={`mission${(stars?.[m.index] ?? 0) > 0 ? " cleared" : ""}`} aria-pressed={mission === m.index} disabled={!open} onClick={() => onChange(m.index)}>
            <small>{open ? t("MISSION {n}", { n: k + 1 }) : t("LOCKED")}</small><b>{m.name}</b>
            {open && <span className="stars" aria-label={`${stars?.[m.index] ?? 0} of 3 stars`}>{[0, 1, 2].map((j) => <i key={j} className={j < (stars?.[m.index] ?? 0) ? "on" : ""}>★</i>)}</span>}
          </button>
        );
      })}
      {campaign === "strait" && (
        <button type="button" className="mission survival" aria-pressed={mission === -1} onClick={() => onChange(-1)}>
          <small>{t("ENDLESS")}</small><b>{t("Survival")}</b>
        </button>
      )}
    </div>
  );
}

const REASONS = { target: (name) => t("Too many bombers reached {name}", { name }) };

function Settings({ showFps, onShowFpsChange, quality, onQualityChange, narration, onNarrationChange, lang, onLangChange, langs, soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, storyEnabled, onStoryChange }) {
  return (
    <div className="settings">
      <label><input type="checkbox" checked={soundEnabled} onChange={(e) => onSoundChange(e.target.checked)} /> {t("Sound")}</label>
      {onStoryChange && <label><input type="checkbox" checked={storyEnabled} onChange={(e) => onStoryChange(e.target.checked)} /> {t("Story films")}</label>}
      {onNarrationChange && <label><input type="checkbox" checked={narration} onChange={(e) => onNarrationChange(e.target.checked)} /> {t("Narration")}</label>}
      {onQualityChange && <label className="lang-pick">{t("Graphics")} <select value={quality} onChange={(e) => onQualityChange(e.target.value)}>{["low", "medium", "high", "ultra"].map((q) => <option key={q} value={q}>{t(q[0].toUpperCase() + q.slice(1))}</option>)}</select></label>}
      {langs && <label className="lang-pick">{t("Language")} <select value={lang} onChange={(e) => onLangChange(e.target.value)}>{langs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>}
      {onShowFpsChange && <label><input type="checkbox" checked={showFps} onChange={(e) => onShowFpsChange(e.target.checked)} /> {t("FPS counter")}</label>}
      <label><input type="checkbox" checked={reducedMotion} onChange={(e) => onReducedMotionChange(e.target.checked)} /> {t("Reduced motion")}</label>
      <SaveTransfer />
    </div>
  );
}

export function GameOverlays({ onTabChange, showFps, onShowFpsChange, quality, onQualityChange, narration, onNarrationChange, onReplay, workshop, onBuyPart, lang, onLangChange, langs, contracts, logCount, onOpenLogbook, hud, best, newBest, campaign, onCampaignChange, mission, onMissionChange, isUnlocked, roster, aircraftLocked, hasFilm, stars, profile, lastRun, livery, onLiveryChange, touchUi, aircraftId, onAircraftChange, soundEnabled, onSoundChange, reducedMotion, onReducedMotionChange, storyEnabled, onStoryChange, onWatchStory, daily, onFlyDaily, onStart }) {
  const [tab, setTab] = useState("fly");
  if (hud.phase === "playing") return null;
  const over = hud.phase === "over", won = hud.phase === "won", ended = over || won;
  const camp = CAMPAIGNS.find((c) => c.id === campaign) || CAMPAIGNS[0];
  const brief = (MISSIONS[mission] && (tc("briefs", MISSIONS[mission].id) || MISSIONS[mission].brief)) ?? t("Waves keep coming and get harder. How long can you hold the strait?");
  const list = won ? missionsOf(campaignOf(hud.mission).id) : [], finale = won && list[list.length - 1]?.index === hud.mission;
  const FINALE = { strait: "The strait is yours", midway: "The tide turns in the Pacific", britain: "The few held the sky", pearl: "Oahu fought back",
    kure: "The 343rd held the sky", bodenplatte: "The last great raid is broken", korea: "MiG Alley is yours", hanoi: "The sky over Hanoi held",
    aurora: "The ice is quiet again", neon: "New Kaigan shines on", duels: "Ace of aces" };
  const goalName = MISSIONS[hud.mission]?.goal?.target?.name;
  return (
    <div className="overlay">
      <div className={`sheet tab-${ended ? "all" : tab}`}>
        {ended ? (
          <>
            <div className="eyebrow">{won ? `${t("MISSION COMPLETE")} · ${MISSIONS[hud.mission].name.toUpperCase()}` : daily?.result ? `${t("DAILY SORTIE")} · ${(tc("mods", modifierFor(daily.result.day).id)?.[0] || modifierFor(daily.result.day).name).toUpperCase()}` : hud.reason === "target" ? t("MISSION FAILED") : t("SHOT DOWN")}{daily?.result?.newBest ? ` · ${t("TODAY'S BEST")}` : newBest ? ` · ${t("NEW BEST")}` : ""}</div>
            {daily?.result && <p className="daily-result">🔥 {daily.result.streak}-day streak · today's best {daily.result.best.toLocaleString("en-US")}</p>}
            {won && <div className="stars big" aria-label={`${hud.stars} of 3 stars`}>{[0, 1, 2].map((k) => <i key={k} className={k < hud.stars ? "on" : ""}>★</i>)}</div>}
            <h2>{finale ? tc("finales", campaignOf(hud.mission).id) || FINALE[campaignOf(hud.mission).id] : over && hud.reason === "target" ? REASONS.target(goalName) : t(hud.kills === 1 ? "{n} target down" : "{n} targets down", { n: hud.kills })}</h2>
            <div className="results">
              <div><small>{t("SCORE")}</small><b><CountUp value={hud.score} reduced={reducedMotion} /></b></div>
              <div><small>{t("KILLS")}</small><b><CountUp value={hud.kills} ms={600} reduced={reducedMotion} /></b></div>
              <div><small>{t("WAVE")}</small><b>{hud.wave}</b></div>
              <div><small>{t("BEST")}</small><b>{best.toLocaleString("en-US")}</b></div>
            </div>
          </>
        ) : (
          <>
            <Pip className="title-pip" />
            <div className="eyebrow">{campaign === "strait" ? t("AIR COMBAT OVER THE STRAIT") : `${camp.name.toUpperCase()} · ${camp.year}`}</div>
            <h1 aria-label="BLUE STRAIT">BLUE <em>STRAIT</em></h1>
            <p>{campaign === "strait" ? t("Hostile fighters are over the islands. Point your nose at one and the guns open up by themselves; when the diamond locks, send a missile.") : `${tc("blurbs", camp.id) || camp.blurb} ${t("Each mission opens with a short film of what really happened, then you fly it.")}`}</p>
          </>
        )}
        {!ended && (
          <nav className="title-tabs" aria-label={t("Menu")}>
            {[["fly", "✈️", t("Campaigns")], ["hangar", "🛠️", t("Hangar")], ["pilot", "🎖️", t("Profile")]].map(([id, icon, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => { setTab(id); onTabChange?.(id); }}><span aria-hidden="true">{icon}</span> {label}</button>
            ))}
          </nav>
        )}
        {(ended || tab === "pilot") && daily && onFlyDaily && <DailyCard day={daily.day} view={daily.view} onFly={onFlyDaily} />}
        {(ended || tab === "pilot") && profile && <PilotPanel profile={profile} lastRun={ended ? lastRun : null} />}
        {(ended || tab === "pilot") && contracts && daily && <ContractsCard day={daily.day} record={contracts} logCount={logCount} logTotal={AIRCRAFT.length} onOpenLogbook={onOpenLogbook} />}
        {(ended || tab === "fly") && <Campaigns campaign={campaign} onChange={onCampaignChange} />}
        {(ended || tab === "fly") && <Missions campaign={campaign} mission={mission} onChange={onMissionChange} isUnlocked={isUnlocked} stars={stars} />}
        {(ended || tab === "fly") && <p className="brief">{brief}{hasFilm && onWatchStory && <> <button type="button" className="link-btn" onClick={onWatchStory}>{t("Watch the story ›")}</button></>}</p>}
        {(ended || tab === "hangar") && workshop && onBuyPart && <Workshop shop={workshop} onBuy={onBuyPart} />}
        {(ended || tab !== "pilot") && <Hangar selected={aircraftId} onSelect={onAircraftChange} roster={roster} locked={aircraftLocked} />}
        {(ended || tab === "hangar") && profile && onLiveryChange && <Liveries selected={livery} onSelect={onLiveryChange} xp={profile.xp} />}
        {(ended || tab === "pilot") && (touchUi ? (
          <div className="keys">
            <span><kbd>{t("Left thumb")}</kbd>{t("drag to steer")}</span>
            <span><kbd>{t("Guns")}</kbd>{t("fire on their own on target")}</span>
            <span><kbd>MSL</kbd>{t("missile on lock")}</span>
            <span><kbd>{t("Burner")}</kbd>{t("hold for speed")}</span>
          </div>
        ) : (
        <div className="keys">
          <span><kbd>{t("Mouse")}</kbd>{t("the nose follows the cursor")}</span>
          <span><kbd>Click / Space</kbd>{t("guns")}</span>
          <span><kbd>Right-click / E</kbd>{t("missile")}</span>
          <span><kbd>Shift</kbd>{t("afterburner")}</span>
          <span><kbd>V</kbd>{t("cockpit / chase view")}</span>
          <span><kbd>Esc</kbd>{t("pause")}</span>
          <span><kbd>{t("Gamepad")}</kbd>{t("stick · A/RT guns · B/RB missile · LT burner · Start pause")}</span>
        </div>
        ))}
        <div className="foot">
          <Settings showFps={showFps} onShowFpsChange={onShowFpsChange} quality={quality} onQualityChange={onQualityChange} narration={narration} onNarrationChange={onNarrationChange} lang={lang} onLangChange={onLangChange} langs={langs} soundEnabled={soundEnabled} onSoundChange={onSoundChange} reducedMotion={reducedMotion} onReducedMotionChange={onReducedMotionChange} storyEnabled={storyEnabled} onStoryChange={onStoryChange} />
          {ended && onReplay && <button type="button" className="ghost replay-btn" onClick={onReplay}>🎬 {t("Replay last kill")}</button>}
          <button type="button" className="go" onClick={onStart}>{won && mission !== hud.mission ? t("Next mission") : over || won ? t("Fly again") : t("Take off")}</button>
        </div>
      </div>
    </div>
  );
}
