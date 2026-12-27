import { useEffect, useRef } from "react";
import { MISSIONS, campaignOf, missionsOf } from "../game/missions.js";
import { modifierFor } from "../game/daily.js";
import { t, tc } from "../i18n.js";
import { CountUp } from "./CountUp.jsx";
import { Icon } from "./Icon.jsx";
import { PilotPanel } from "./PilotPanel.jsx";

const FINALE = { strait: "The strait is yours", midway: "The tide turns in the Pacific", britain: "The few held the sky", pearl: "Oahu fought back",
  kure: "The 343rd held the sky", bodenplatte: "The last great raid is broken", korea: "MiG Alley is yours", hanoi: "The sky over Hanoi held",
  aurora: "The ice is quiet again", neon: "New Kaigan shines on", duels: "Ace of aces" };

function headline(hud, won) {
  const mission = MISSIONS[hud.mission];
  if (hud.lesson) return t("You're ready to fly");
  if (won) { const c = campaignOf(hud.mission).id, list = missionsOf(c); if (list[list.length - 1].index === hud.mission) return tc("finales", c) || FINALE[c]; }
  if (!won && hud.reason === "target") return t("Too many bombers reached {name}", { name: mission.goal.target.name });
  return t(hud.kills === 1 ? "{n} target down" : "{n} targets down", { n: hud.kills });
}

// The screen after a run: how it went, what it earned, and one clear next step.
export function Debrief({ hud, best, newBest, daily, rival, profile, lastRun, reducedMotion, hasNext, onNext, onRetry, onReplay, onShare, onMenu }) {
  const won = hud.phase === "won", school = Boolean(hud.lesson), mission = MISSIONS[hud.mission], first = useRef(null), result = daily?.result;
  useEffect(() => { const timer = setTimeout(() => first.current?.focus({ preventScroll: true }), 700); return () => clearTimeout(timer); }, []);
  const name = school ? t("Flight School") : result ? `${t("DAILY SORTIE")} · ${tc("mods", modifierFor(result.day).id)?.[0] || modifierFor(result.day).name}` : mission?.name ?? t("Survival");
  const status = school ? t("WINGS EARNED") : won ? t("MISSION COMPLETE") : hud.reason === "target" ? t("MISSION FAILED") : t("SHOT DOWN");
  const stats = [[t("SCORE"), <CountUp value={hud.score} reduced={reducedMotion} />], [t("KILLS"), <CountUp value={hud.kills} ms={600} reduced={reducedMotion} />], [t("ACCURACY"), `${hud.accuracy}%`], [t("DODGES"), hud.dodges], [t("WAVE"), hud.wave], [t("BEST"), best.toLocaleString("en-US")]];
  return (
    <div className={`debrief ${won ? "won" : "lost"}`}>
      <div className="debrief-card">
        <div className="debrief-status"><b>{status}</b><span>{name}</span></div>
        {won && !school && <div className="stars big" aria-label={`${hud.stars} of 3 stars`}>{[0, 1, 2].map((k) => <i key={k} className={k < hud.stars ? "on" : ""}>★</i>)}</div>}
        <h2>{headline(hud, won)}</h2>
        {school ? <p>{t("Rolls beat missiles that are close. Flares beat the ones that are not. Save Focus for when it all goes wrong.")}</p> : (
          <>
            {(newBest || result) && <p className="debrief-note">{result ? `${result.newBest ? `${t("TODAY'S BEST")} · ` : ""}${t("{n}-day streak", { n: result.streak })}` : t("NEW BEST")}</p>}
            {rival && <p className={`debrief-note ${hud.score > rival.score ? "" : "behind"}`}>{hud.score > rival.score ? t("Challenge won: you beat {n}", { n: rival.score.toLocaleString("en-US") }) : t("{n} short of the challenge", { n: (rival.score - hud.score + 1).toLocaleString("en-US") })}</p>}
            <dl className="results">{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <PilotPanel profile={profile} lastRun={lastRun} compact />
          </>
        )}
        <div className="debrief-actions">
          <button ref={first} type="button" className="go" onClick={hasNext ? onNext : school ? onMenu : onRetry}>{school ? t("Choose a mission") : hasNext ? t("Next mission") : t("Fly again")}</button>
          {(hasNext || school) && <button type="button" className="ghost" onClick={onRetry}>{t("Fly again")}</button>}
          {!school && <button type="button" className="ghost" onClick={onMenu}><Icon name="home" size={17} />{t("Menu")}</button>}
          {onReplay && <button type="button" className="ghost" onClick={onReplay}><Icon name="replay" size={17} />{t("Replay last kill")}</button>}
          {onShare && <button type="button" className="ghost" onClick={onShare}><Icon name="share" size={17} />{t("Challenge a friend")}</button>}
        </div>
      </div>
    </div>
  );
}
