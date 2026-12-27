import { useState } from "react";
import { AIRCRAFT, silhouettePath } from "../game/aircraft.js";
import { DIFFICULTY_IDS } from "../game/combat.js";
import { CAMPAIGNS, MISSIONS, missionsOf } from "../game/missions.js";
import { LIVERIES, liveryUnlocked } from "../game/liveries.js";
import { RANKS, rankFor } from "../game/progress.js";
import { t, tc } from "../i18n.js";
import { ContractsCard } from "./ContractsCard.jsx";
import { DailyCard } from "./DailyCard.jsx";
import { Debrief } from "./Debrief.jsx";
import { Icon } from "./Icon.jsx";
import { PilotPanel } from "./PilotPanel.jsx";
import { Settings } from "./Settings.jsx";
import { Workshop } from "./Workshop.jsx";

const STATS = [["AGILITY", (s) => s.agility / 1.28], ["GUNS", (s) => s.guns / 1.25], ["ARMOUR", (s) => s.hull / 140]];
const DIFFICULTY_NAMES = { recruit: "Recruit", pilot: "Pilot", ace: "Ace" };

// `roster` is the campaign's aircraft; `locked` means the mission needs the selected one (bombs for carriers).
function Hangar({ selected, onSelect, roster, locked }) {
  return (
    <div className="hangar" role="group" aria-label={t("Choose your aircraft")}>
      {roster.map((id) => AIRCRAFT[id]).map((aircraft) => (
        <button key={aircraft.id} type="button" className="jet" aria-pressed={aircraft.id === selected} disabled={locked && aircraft.id !== selected} onClick={() => onSelect(aircraft.id)}>
          <svg viewBox="-5 -6.4 10 12.8" aria-hidden="true"><path d={silhouettePath(aircraft)} /></svg>
          <span className="jet-name"><b>{aircraft.name}</b><small>{t(aircraft.role)}</small></span>
          <dl>
            {STATS.map(([label, value]) => (
              <div key={label}><dt>{t(label)}</dt><dd><i style={{ width: `${Math.round(Math.min(1, value(aircraft.stats)) * 100)}%` }} /></dd></div>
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
    <section className="panel">
      <h3>{t("Paint")}</h3>
      <div className="liveries" role="group" aria-label="Paint scheme">
        {LIVERIES.map((l) => {
          const open = liveryUnlocked(l, rank);
          return (
            <button key={l.id} type="button" className="livery" aria-pressed={selected === l.id} disabled={!open} onClick={() => onSelect(l.id)} title={open ? l.name : `Unlocks at ${RANKS[l.rank].name}`}>
              <span className={`swatch swatch-${l.id}`} aria-hidden="true">{!open && <span className="swatch-lock"><Icon name="lock" size={12} /></span>}</span>
              <small>{l.name}</small>
              {!open && <em className="livery-req">{tc("ranks", l.rank) || RANKS[l.rank].name}</em>}
              {!open && <span className="visually-hidden">Locked until rank {RANKS[l.rank].name}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Campaigns({ campaign, onChange, stars }) {
  return (
    <div className="campaigns" role="tablist" aria-label={t("Campaign")}>
      {CAMPAIGNS.map((c) => {
        const list = missionsOf(c.id), got = list.reduce((n, m) => n + (stars?.[m.index] ?? 0), 0);
        return (
          <button key={c.id} type="button" role="tab" className="campaign" aria-selected={campaign === c.id} onClick={() => onChange(c.id)}>
            <Icon name={c.id} size={22} /><span><b>{c.name}</b><small>{c.year === "Fiction" ? t("Fiction") : c.year}</small></span>
            <em aria-label={`${got} of ${list.length * 3} stars`}>{got ? `★ ${got}/${list.length * 3}` : ""}</em>
          </button>
        );
      })}
    </div>
  );
}

function Missions({ campaign, mission, onChange, isUnlocked, stars }) {
  return (
    <div className="missions" role="group" aria-label={t("Choose a mission")}>
      {missionsOf(campaign).map((m, k) => {
        const open = isUnlocked(m.index), got = stars?.[m.index] ?? 0;
        return (
          <button key={m.id} type="button" className={`mission${got > 0 ? " cleared" : ""}`} aria-pressed={mission === m.index} disabled={!open} onClick={() => onChange(m.index)}>
            <small>{open ? t("MISSION {n}", { n: k + 1 }) : <><Icon name="lock" size={12} /> {t("LOCKED")}</>}</small><b>{m.name}</b>
            {open && <span className="stars" aria-label={`${got} of 3 stars`}>{[0, 1, 2].map((j) => <i key={j} className={j < got ? "on" : ""}>★</i>)}</span>}
          </button>
        );
      })}
    </div>
  );
}

const TABS = [["fly", "fly", "Campaigns"], ["hangar", "hangar", "Hangar"], ["pilot", "pilot", "Profile"], ["settings", "settings", "Settings"]];

export function GameOverlays(props) {
  const { hud, onTabChange, settings, touchUi, workshop, onBuyPart, contracts, logCount, onOpenLogbook, best, newBest, campaign, onCampaignChange, mission, onMissionChange, isUnlocked, roster, aircraftLocked, hasFilm, stars, profile, lastRun,
    livery, onLiveryChange, aircraftId, onAircraftChange, onWatchStory, daily, onFlyDaily, onStart, onRetry, onMenu, onReplay, onShare, difficulty, onDifficultyChange, allyOn, onAllyChange, trained, onTrain, rival, onAcceptRival } = props;
  const [tab, setTab] = useState("fly");
  if (hud.phase === "playing") return null;
  if (hud.phase !== "title") {
    return <div className="overlay"><Debrief hud={hud} best={best} newBest={newBest} daily={daily} rival={rival?.on ? rival : null} profile={profile} lastRun={lastRun} reducedMotion={settings.reducedMotion} hasNext={hud.phase === "won" && !hud.lesson && mission !== hud.mission && mission >= 0} onNext={onStart} onRetry={onRetry} onReplay={onReplay} onShare={onShare} onMenu={onMenu} /></div>;
  }
  const survival = mission === -1, camp = CAMPAIGNS.find((c) => c.id === campaign) || CAMPAIGNS[0], m = MISSIONS[mission], rank = rankFor(profile.xp);
  const brief = m ? tc("briefs", m.id) || m.brief : t("Waves keep coming and get harder. How long can you hold the strait?");
  const time = (m && (m.time || camp.time)) || "day";
  const show = (id) => { setTab(id); onTabChange?.(id); };
  return (
    <div className={`overlay menu tab-${tab}`}>
      <header className="menu-top">
        <h1 aria-label="BLUE STRAIT">BLUE <em>STRAIT</em></h1>
        <nav className="title-tabs" aria-label={t("Menu")}>
          {TABS.map(([id, icon, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => show(id)}><Icon name={icon} size={18} /><span>{t(label)}</span></button>)}
        </nav>
        <button type="button" className="menu-rank" onClick={() => show("pilot")}>
          <span><b>{tc("ranks", rank.index) || rank.name}</b><i className="track"><i style={{ width: `${rank.progress * 100}%` }} /></i></span><small><Icon name="credits" size={15} />{workshop.credits.toLocaleString("en-US")}</small>
        </button>
        <select className="menu-lang" value={settings.lang} onChange={(e) => settings.onLangChange(e.target.value)} aria-label="Language / Ngôn ngữ / 言語">
          {settings.langs.map((l) => <option key={l.id} value={l.id} lang={l.id} title={l.name}>{l.id.toUpperCase()}</option>)}
        </select>
      </header>

      <div className={`sheet tab-${tab}`} key={tab}>
        {tab === "fly" && (
          <>
            <aside className="menu-list">
              <div className="modes">
                <button type="button" className={`mode ${trained ? "" : "fresh"}`} onClick={onTrain}><Icon name="school" /><span><b>{t("Flight School")}</b><small>{trained ? t("Practise every move") : t("New here? Start with this")}</small></span></button>
                <button type="button" className="mode" onClick={onFlyDaily}><Icon name="daily" /><span><b>{t("Daily Sortie")}</b><small>{daily.view.played ? t("Best {n}", { n: daily.view.best.toLocaleString("en-US") }) : t("Not flown today")}</small></span></button>
                <button type="button" className="mode" aria-pressed={survival} onClick={() => onMissionChange(-1)}><Icon name="survival" /><span><b>{t("Survival")}</b><small>{t("ENDLESS")}</small></span></button>
              </div>
              <Campaigns campaign={survival ? null : campaign} onChange={onCampaignChange} stars={stars} />
            </aside>
            <section className="briefing">
              {rival && <button type="button" className="rival" onClick={onAcceptRival}><Icon name="duels" /><span><b>{t("You've been challenged: beat {n}", { n: rival.score.toLocaleString("en-US") })}</b><small>{MISSIONS[rival.mission]?.name ?? t("Survival")}</small></span><em>{t("Accept")}</em></button>}
              <div className="briefing-head">
                <small>{survival ? t("ENDLESS") : `${camp.name} · ${camp.year === "Fiction" ? t("Fiction") : camp.year}`} <Icon name={time} size={15} /></small>
                <h2>{m?.name ?? t("Survival")}</h2>
                <p className="brief">{brief}{hasFilm && onWatchStory && <> <button type="button" className="link-btn" onClick={onWatchStory}>{t("Watch the story ›")}</button></>}</p>
              </div>
              {!survival && <Missions campaign={campaign} mission={mission} onChange={onMissionChange} isUnlocked={isUnlocked} stars={stars} />}
            </section>
          </>
        )}
        {tab === "hangar" && (
          <div className="menu-panels">
            <Hangar selected={aircraftId} onSelect={onAircraftChange} roster={roster} locked={aircraftLocked} />
            <Workshop shop={workshop} onBuy={onBuyPart} />
            <Liveries selected={livery} onSelect={onLiveryChange} xp={profile.xp} />
            <section className="panel"><h3>{t("Wingman")}</h3><label className="set-row"><span>{t("Pip flies with you")}<small>{t("Covers you or hunts on your order. Not in duels or the Daily Sortie.")}</small></span><input type="checkbox" role="switch" checked={allyOn} onChange={(e) => onAllyChange(e.target.checked)} /></label></section>
          </div>
        )}
        {tab === "pilot" && (
          <div className="menu-panels wide">
            <PilotPanel profile={profile} lastRun={null} />
            <DailyCard day={daily.day} view={daily.view} onFly={onFlyDaily} />
            <ContractsCard day={daily.day} record={contracts} logCount={logCount} logTotal={AIRCRAFT.length} onOpenLogbook={onOpenLogbook} />
          </div>
        )}
        {tab === "settings" && <Settings s={settings} touchUi={touchUi} />}
      </div>

      <footer className="menu-go">
        <button type="button" className="go-jet" onClick={() => show("hangar")}><svg viewBox="-5 -6.4 10 12.8" aria-hidden="true"><path d={silhouettePath(AIRCRAFT[aircraftId])} /></svg><span><small>{t("Aircraft")}</small><b>{AIRCRAFT[aircraftId].name}</b></span></button>
        <div className="difficulty" role="group" aria-label={t("Difficulty")}>
          {DIFFICULTY_IDS.map((id) => <button key={id} type="button" aria-pressed={difficulty === id} onClick={() => onDifficultyChange(id)}>{t(DIFFICULTY_NAMES[id])}</button>)}
        </div>
        <button type="button" className="go" onClick={onStart}>{t("Take off")}</button>
      </footer>
    </div>
  );
}
