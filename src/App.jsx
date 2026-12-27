import { useEffect, useRef, useState } from "react";
import { useGame } from "./game/useGame.js";
import { AIRCRAFT } from "./game/aircraft.js";
import { CAMPAIGNS, MISSIONS, campaignOf, missionsOf } from "./game/missions.js";
import { filmFor } from "./game/story.js";
import { GameHud } from "./ui/GameHud.jsx";
import { GameOverlays } from "./ui/GameOverlays.jsx";
import { PauseMenu } from "./ui/PauseMenu.jsx";
import { UpdateToast } from "./ui/UpdateToast.jsx";
import { StoryFilm } from "./ui/StoryFilm.jsx";
import { dailyView, modifierFor, recordDaily, seedFor, tokyoDay } from "./game/daily.js";
import { LIVERIES, liveryById, liveryUnlocked } from "./game/liveries.js";
import { cleanProfile, earnedMedals, MEDALS, rankFor, xpForScore } from "./game/progress.js";
import { readStore, writeStore } from "./storage.js";
import { applyRun, cleanContracts } from "./game/contracts.js";
import { cleanLogbook, logRun } from "./game/logbook.js";
import { Logbook } from "./ui/Logbook.jsx";
import { MissionIntro } from "./ui/MissionIntro.jsx";
import { LANGS, getLang, setLang, t, tc } from "./i18n.js";
import { buy, cleanWorkshop, earn } from "./game/workshop.js";
import { DIFFICULTIES } from "./game/combat.js";
import { challengeHash, parseChallenge } from "./game/challenge.js";
import { guessLevel, isLevel, lowerLevel } from "./game/quality.js";
import { gpuName } from "./webgl.js";
import { shouldIgnoreKey } from "./input.js";

const storedAircraft = () => { const id = Number(readStore("strait-aircraft", 0)); return Number.isInteger(id) && id >= 0 && id < AIRCRAFT.length ? id : 0; };

// missions open per campaign: { strait: 3, midway: 1, ... } counts from the start of each campaign.
// Older saves kept one number for the five strait missions ("strait-campaign"); it carries over.
const storedUnlocked = () => {
  let v = null; try { v = JSON.parse(readStore("strait-unlocks", "null")); } catch { v = null; }
  const old = Number(readStore("strait-campaign", 1));
  return Object.fromEntries(CAMPAIGNS.map((c) => {
    const n = Number(v?.[c.id] ?? (c.id === "strait" && Number.isInteger(old) ? old : 1));
    return [c.id, Number.isInteger(n) ? Math.min(missionsOf(c.id).length, Math.max(1, n)) : 1];
  }));
};
const positionIn = (i) => missionsOf(MISSIONS[i].campaign).findIndex((m) => m.index === i);
const needsBombs = (i) => MISSIONS[i]?.waves.some((w) => w.carriers && !w.decor);
// best star rating per mission, 0 = not yet won
const storedStars = () => {
  try { const v = JSON.parse(readStore("strait-stars", "[]")); return MISSIONS.map((_, i) => (Number.isInteger(v?.[i]) ? Math.min(3, Math.max(0, v[i])) : 0)); } catch { return MISSIONS.map(() => 0); }
};
const storedProfile = () => { try { return cleanProfile(JSON.parse(readStore("strait-pilot", "{}"))); } catch { return cleanProfile(null); } };
const coarsePointer = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;

export function App() {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => readStore("strait-reduced-motion", "false") === "true");
  const [showFps, setShowFps] = useState(() => readStore("strait-fps", "false") === "true");
  useEffect(() => { writeStore("strait-fps", showFps); }, [showFps]);
  const fpsRef = useRef(null);
  useEffect(() => {   // frames counted over half a second, written straight to the badge
    if (!showFps) return undefined;
    let frame = 0, n = framesRef.current, t0 = performance.now();
    const tick = (now) => { if (now - t0 >= 500) { if (fpsRef.current) fpsRef.current.textContent = `${Math.round((framesRef.current - n) * 1000 / (now - t0))} FPS`; n = framesRef.current; t0 = now; } frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [showFps]);
  const [tab, setTab] = useState("fly");
  // graphics: "auto" or a level. Automatic starts from a guess, steps down when frames come slowly, and remembers where it ended up.
  // Before Automatic existed the default level was stored as if chosen, so a stored default without the "-set" mark counts as Automatic.
  const [graphics, setGraphicsState] = useState(() => { const q = readStore("strait-quality", ""); return isLevel(q) && (readStore("strait-quality-set", "") === "true" || q !== (coarsePointer() ? "medium" : "high")) ? q : "auto"; });
  const guess = () => guessLevel({ coarse: coarsePointer(), memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency, gpu: gpuName });
  const [autoLevel, setAutoLevel] = useState(() => { const q = readStore("strait-quality-auto", ""); return isLevel(q) ? q : guess(); });
  const quality = graphics === "auto" ? autoLevel : graphics;
  const setGraphics = (q) => { setGraphicsState(q); writeStore("strait-quality", q); writeStore("strait-quality-set", "true"); if (q === "auto") { setAutoLevel(guess()); writeStore("strait-quality-auto", ""); } };
  const onSlow = (at) => { const q = lowerLevel(at); if (q) { setAutoLevel(q); writeStore("strait-quality-auto", q); } };
  const [saver, setSaver] = useState(() => readStore("strait-saver", "false") === "true");
  useEffect(() => { writeStore("strait-saver", saver); }, [saver]);
  const [soundEnabled, setSoundEnabled] = useState(() => readStore("strait-sound", "true") !== "false");
  const [best, setBest] = useState(() => Number(readStore("strait-best", 0)) || 0);
  const [aircraftId, setAircraftId] = useState(storedAircraft);
  const [unlocked, setUnlocked] = useState(storedUnlocked);
  const [mission, setMission] = useState(() => storedUnlocked().strait - 1);   // -1 is survival
  const campaign = mission >= 0 ? campaignOf(mission).id : "strait", camp = CAMPAIGNS.find((c) => c.id === campaign);
  const isUnlocked = (i) => positionIn(i) < (unlocked[MISSIONS[i].campaign] ?? 1);
  // the newest open mission of a campaign when its tab is chosen
  const chooseCampaign = (id) => { const list = missionsOf(id); setMission(list[Math.min(list.length, unlocked[id] ?? 1) - 1].index); };
  // historical missions fly that campaign's aircraft: the player's pick, unless the mission needs the bomber
  const [picks, setPicks] = useState(() => { try { return JSON.parse(readStore("strait-picks", "{}")) || {}; } catch { return {}; } });
  const lockedTo = mission >= 0 && MISSIONS[mission].lockAircraft ? MISSIONS[mission].aircraft : null;
  const roster = lockedTo != null ? [lockedTo] : camp.aircraft, aircraftLocked = lockedTo != null || (mission >= 0 && needsBombs(mission));
  const flying = campaign === "strait" ? aircraftId : lockedTo != null ? lockedTo : aircraftLocked ? MISSIONS[mission].aircraft : roster.includes(picks[campaign]) ? picks[campaign] : MISSIONS[mission].aircraft;
  const pickAircraft = (id) => { if (campaign === "strait") setAircraftId(id); else setPicks((p) => { const next = { ...p, [campaign]: id }; writeStore("strait-picks", JSON.stringify(next)); return next; }); };
  const [touchUi] = useState(coarsePointer);
  const [stars, setStars] = useState(storedStars);
  // gamepad buttons that act outside the flight model: Start takes off, pauses or resumes; Y toggles the view
  const padRef = useRef(null);
  const onPad = (command) => padRef.current?.(command);
  const [profile, setProfile] = useState(storedProfile);
  const [lastRun, setLastRun] = useState(null);
  const [dailyRecord, setDailyRecord] = useState(() => { try { return JSON.parse(readStore("strait-daily", "null")); } catch { return null; } });
  const [dailyRun, setDailyRun] = useState(null);   // the day of the Daily Sortie being flown, else null
  const [dailyResult, setDailyResult] = useState(null);
  const today = tokyoDay();
  const [storyEnabled, setStoryEnabled] = useState(() => readStore("strait-story", "true") !== "false");
  const [narration, setNarration] = useState(() => readStore("strait-narration", "true") !== "false");
  useEffect(() => { writeStore("strait-narration", narration); }, [narration]);
  const [difficulty, setDifficulty] = useState(() => { const d = readStore("strait-difficulty", "pilot"); return Object.hasOwn(DIFFICULTIES, d) ? d : "pilot"; });
  useEffect(() => { writeStore("strait-difficulty", difficulty); }, [difficulty]);
  const [allyOn, setAllyOn] = useState(() => readStore("strait-ally", "true") !== "false");
  useEffect(() => { writeStore("strait-ally", allyOn); }, [allyOn]);
  const [trained, setTrained] = useState(() => readStore("strait-trained", "false") === "true");
  // a challenge from a link: { mission, score, difficulty }, and `on` while (and just after) it is being flown
  const [rival, setRival] = useState(() => (typeof location === "object" ? parseChallenge(location.hash) : null));
  const [film, setFilm] = useState(null);   // { mission, then: "play" | "back" } while a story film is showing
  // campaign missions open with their story film unless films are turned off
  useEffect(() => { writeStore("strait-story", storyEnabled); }, [storyEnabled]);
  const [liveryId, setLiveryId] = useState(() => liveryById(readStore("strait-livery", "factory")).id);
  // a stored livery above the current rank (e.g. after clearing progress) falls back to the factory paint
  const livery = liveryUnlocked(liveryById(liveryId), rankFor(profile.xp).index) ? liveryById(liveryId) : LIVERIES[0];
  useEffect(() => { writeStore("strait-livery", livery.id); }, [livery.id]);
  const [medalToast, setMedalToast] = useState({ text: "", at: 0 });
  const [workshop, setWorkshop] = useState(() => { try { return cleanWorkshop(JSON.parse(readStore("strait-workshop", "null"))); } catch { return cleanWorkshop(null); } });
  const saveWorkshop = (w) => { setWorkshop(w); writeStore("strait-workshop", JSON.stringify(w)); };
  const buyPart = (part) => saveWorkshop(buy(workshop, part));
  const [lang, setLangState] = useState(getLang);
  const changeLang = (id) => { setLang(id); setLangState(getLang()); };
  const [contracts, setContracts] = useState(() => { try { return cleanContracts(JSON.parse(readStore("strait-contracts", "null")), tokyoDay()); } catch { return cleanContracts(null, tokyoDay()); } });
  const [logbook, setLogbook] = useState(() => { try { return cleanLogbook(JSON.parse(readStore("strait-logbook", "[]"))); } catch { return []; } });
  const [logbookOpen, setLogbookOpen] = useState(false);
  const contractsToday = contracts.day === today ? contracts : cleanContracts(null, today);
  const { framesRef, uiSound, hud, toast, callout, radio, runRef, start, chase, toggleView, touch, paused, setPaused, quit, preview, takePhoto, replay, replaying, stopReplay, canReplay } = useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled, onPad, livery, quality, auto: graphics === "auto", saver, onSlow, titleView: tab });
  const flyDaily = () => { setDailyRun(today); setDailyResult(null); start(aircraftId, -1, { seed: seedFor(today), mod: modifierFor(today).id }); };   // no upgrades: the Daily Sortie is the same for everyone
  const opts = { difficulty, ally: allyOn };
  const clearRun = () => { setDailyRun(null); setDailyResult(null); setRival((r) => (r ? { ...r, on: false } : r)); };
  const begin = () => {
    clearRun(); if (mission >= 0 && storyEnabled && filmFor(mission).length) setFilm({ mission, then: "play" }); else start(flying, mission, null, workshop, opts); };
  const train = () => { clearRun(); start(0, -1, null, null, { training: true }); };
  // the same run again: school, today's sortie, the challenge, or the mission just flown
  const again = () => {
    if (hud.lesson) train(); else if (dailyRun || dailyResult) flyDaily(); else if (rival?.on) acceptRival();
    else { clearRun(); start(hud.aircraftId, hud.mission, null, workshop, opts); } };
  const acceptRival = () => {
    const m = MISSIONS[rival.mission]; setDailyRun(null); setDailyResult(null); setRival({ ...rival, on: true });
    start(m ? m.aircraft ?? aircraftId : aircraftId, rival.mission, null, workshop, { ...opts, difficulty: rival.difficulty }); };
  const share = async () => {
    const url = location.origin + location.pathname + challengeHash({ mission: hud.mission, score: hud.score, difficulty: hud.difficulty });
    const text = t("I scored {n} in Blue Strait ({name}). Beat that!", { n: hud.score.toLocaleString("en-US"), name: MISSIONS[hud.mission]?.name ?? t("Survival") });
    try {
      if (touchUi && navigator.share) await navigator.share({ text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setMedalToast({ text: t("CHALLENGE LINK COPIED"), at: performance.now() }); }
    } catch (error) { if (error?.name !== "AbortError") setMedalToast({ text: t("COULD NOT COPY THE LINK"), at: performance.now() }); }
  };
  const endFilm = () => {
    const f = film; setFilm(null);
    if (f?.then === "play") start(flying, f.mission, null, workshop, opts);
  };
  // the title and the films show the chosen campaign's theatre behind them
  const showTime = (mission >= 0 && MISSIONS[mission].time) || camp.time || "day";
  const showTheatre = (mission >= 0 && MISSIONS[mission].theatre) || camp.theatre, showFighter = (mission >= 0 ? MISSIONS[mission].fighter : undefined) ?? camp.fighter;
  useEffect(() => { if (hud.phase !== "playing") preview(showTheatre, showFighter, showTime, flying); }, [showTheatre, showFighter, showTime, flying, hud.phase, preview]);
  padRef.current = (command) => {
    if (film) { if (command === "start") endFilm(); return; }
    if (command === "view") toggleView();
    else if (command === "start") { if (hud.phase === "playing") setPaused(!paused); else if (hud.lesson) quit(); else begin(); }
  };

  // the title card shown as each run begins
  const [intro, setIntro] = useState(null);
  useEffect(() => {
    if (hud.phase !== "playing" || hud.score !== 0 || hud.wave > 1 || hud.lesson) return;
    const m = MISSIONS[hud.mission], c = m ? CAMPAIGNS.find((q) => q.id === m.campaign) : null;
    const g = m?.goal, goal = g?.type === "target" ? t("Protect {name}", { name: g.target.name }) : g?.type === "timer" ? `${t(g.label)} ${g.seconds}s` : m ? t("Clear every wave") : dailyRun ? tc("mods", modifierFor(dailyRun).id)?.[0] || modifierFor(dailyRun).name : t("Survive as long as you can");
    setIntro({ at: performance.now(), emblem: c?.id ?? (dailyRun ? "daily" : "survival"), eyebrow: c ? `${c.name.toUpperCase()} · ${c.year === "Fiction" ? t("Fiction") : c.year}` : dailyRun ? t("DAILY SORTIE") : t("Survival").toUpperCase(), name: m?.name ?? (dailyRun ? t("Daily Sortie") : t("Survival")), goal, time: (m && (m.time || c.time)) || "day" });
  }, [hud.phase === "playing" && hud.score === 0 && hud.wave <= 1]);   // eslint-disable-line react-hooks/exhaustive-deps -- once as each run starts
  // photo mode: the 3D view without the HUD, saved as a PNG
  const savePhoto = () => takePhoto((url) => {
    const a = document.createElement("a"); a.href = url; a.download = `bluestrait-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.png`;
    document.body.append(a); a.click(); a.remove(); setMedalToast({ text: t("PHOTO SAVED"), at: performance.now() });
  });
  const runStartBestRef = useRef(best);
  useEffect(() => { if (hud.phase === "playing") runStartBestRef.current = best; }, [hud.phase, best]);
  useEffect(() => { writeStore("strait-sound", soundEnabled); }, [soundEnabled]);
  useEffect(() => { writeStore("strait-reduced-motion", reducedMotion); }, [reducedMotion]);
  useEffect(() => { writeStore("strait-aircraft", aircraftId); }, [aircraftId]);
  useEffect(() => {
    if (hud.phase !== "won" || hud.mission < 0) return;
    const c = MISSIONS[hud.mission].campaign, list = missionsOf(c), pos = positionIn(hud.mission);
    setUnlocked((current) => { const value = { ...current, [c]: Math.min(list.length, Math.max(current[c] ?? 1, pos + 2)) }; writeStore("strait-unlocks", JSON.stringify(value)); return value; });
    setMission(list[Math.min(list.length - 1, pos + 1)].index);
    setStars((current) => {
      if ((current[hud.mission] ?? 0) >= hud.stars) return current;
      const next = current.slice(); next[hud.mission] = hud.stars; writeStore("strait-stars", JSON.stringify(next)); return next;
    });
  }, [hud.phase, hud.mission, hud.stars]);
  // Flight School earns nothing but the wings; the effects below that bank a run all skip it
  useEffect(() => { if (hud.phase === "won" && hud.lesson) { setTrained(true); writeStore("strait-trained", "true"); } }, [hud.phase, hud.lesson]);
  // medals unlock the moment they are earned; XP is banked when the run ends
  useEffect(() => {
    if (hud.lesson || (hud.phase !== "playing" && hud.phase !== "over" && hud.phase !== "won")) return;
    const run = { ...runRef.current, wave: Math.max(runRef.current.wave, hud.wave) };
    const fresh = earnedMedals(run, profile.medals);
    if (fresh.length === 0) return;
    const next = { ...profile, medals: [...profile.medals, ...fresh] };
    setProfile(next); writeStore("strait-pilot", JSON.stringify(next));
    setLastRun((current) => ({ xp: current?.xp ?? 0, rankUp: current?.rankUp ?? false, medals: [...(current?.medals ?? []), ...fresh] }));
    setMedalToast({ text: `${t("MEDAL")} · ${(tc("medals", fresh[0])?.[0] || MEDALS.find((m) => m.id === fresh[0]).name).toUpperCase()}`, at: performance.now() });
  }, [hud.phase, hud.kills, hud.wave, hud.stars, profile, runRef]);
  useEffect(() => {
    if (hud.phase === "playing" && hud.score === 0) setLastRun(null);
    if (hud.lesson || (hud.phase !== "over" && hud.phase !== "won")) return;
    // the run also fills today's contracts (bonus XP) and adds new aircraft to the logbook
    const run = runRef.current, c = applyRun(contracts, today, run), lb = logRun(logbook, run, hud.aircraftId);
    setContracts(c.record); writeStore("strait-contracts", JSON.stringify(c.record));
    if (lb.added.length) { setLogbook(lb.list); writeStore("strait-logbook", JSON.stringify(lb.list)); }
    if (c.completed.length || lb.added.length) setMedalToast({ text: c.bonus ? t("ALL CONTRACTS DONE · PIP'S GIFT") : c.completed.length ? `${t("CONTRACT")} · ${t(c.completed[0].text).toUpperCase()}` : `${t("NEW IN LOGBOOK")} · ${AIRCRAFT[lb.added[lb.added.length - 1]].name.toUpperCase()}`, at: performance.now() });
    const gain = xpForScore(hud.score) + c.xp, next = { ...profile, xp: profile.xp + gain };
    saveWorkshop(earn(workshop, gain));   // credits for the workshop come with the XP
    setProfile(next); writeStore("strait-pilot", JSON.stringify(next));
    setLastRun((r) => ({ medals: r?.medals ?? [], xp: gain, contractXp: c.xp, logged: lb.added, rankUp: rankFor(next.xp).index > rankFor(profile.xp).index }));
  }, [hud.phase]);   // eslint-disable-line react-hooks/exhaustive-deps -- bank once per run end, with that moment's score and profile
  // a finished Daily Sortie updates today's best and the day streak
  useEffect(() => {
    if (hud.phase !== "over" || !dailyRun) return;
    const next = recordDaily(dailyRecord, dailyRun, hud.score);
    setDailyRecord(next); writeStore("strait-daily", JSON.stringify(next)); setDailyResult(next); setDailyRun(null);
  }, [hud.phase]);   // eslint-disable-line react-hooks/exhaustive-deps -- once per run end
  useEffect(() => {
    if (hud.lesson || (hud.phase !== "over" && hud.phase !== "won")) return;
    setBest((current) => { const next = Math.max(current, hud.score); writeStore("strait-best", next); return next; });
  }, [hud.phase, hud.score, hud.lesson]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat || document.querySelector("dialog[open]") || shouldIgnoreKey(event)) return;
      const key = event.key.toLowerCase();
      if ((key === "escape" || key === "p") && hud.phase === "playing") { event.preventDefault(); setPaused(!paused); return; }
      if (paused) return;
      if (key === "v") toggleView();
      if (key === "m") setSoundEnabled((value) => !value);
      if (key === "enter" && hud.phase !== "playing" && !film) { if (hud.lesson) quit(); else begin(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleView, start, flying, mission, hud.phase, paused, setPaused, storyEnabled]);   // eslint-disable-line react-hooks/exhaustive-deps -- begin() reads these

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- delegated menu click sound only
    <main onClickCapture={(e) => { if (hud.phase !== "playing" && e.target.closest?.("button, [role=tab], select")) uiSound(); }} className={`game era-${hud.era || "jet"} phase-${hud.phase} ${paused ? "is-paused" : ""} ${film ? "film-on" : ""} ${reducedMotion ? "reduced-motion" : ""} ${replaying ? "replaying" : ""} ${touchUi ? "touch" : ""}`} aria-label="Blue Strait">
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
      <canvas ref={overlayRef} className="overlay-canvas" aria-hidden="true" />
      {showFps && <div className="fps-badge" ref={fpsRef} aria-hidden="true">– FPS</div>}
      {film && <StoryFilm mission={film.mission} onDone={endFilm} narrate={narration} />}
      <Logbook ids={logbook} open={logbookOpen} onClose={() => setLogbookOpen(false)} />
      <UpdateToast hidden={hud.phase === "playing"} />
      {hud.phase === "playing" && <MissionIntro intro={intro} />}
      {replaying && <div className="replay-badge" role="status"><span>● {t("REPLAY")}</span><button type="button" onClick={stopReplay}>{t("Skip")} ›</button></div>}
      <PauseMenu open={paused} missionName={hud.lesson ? t("Flight School") : MISSIONS[hud.mission]?.name} onResume={() => setPaused(false)} onRestart={again} onQuit={quit} onPhoto={savePhoto} />
      <GameHud hud={hud} toast={toast} callout={callout} medalToast={medalToast} radio={radio} rival={rival?.on ? rival.score : 0} chase={chase} touch={touchUi ? touch : null} onToggleView={toggleView} onPause={() => setPaused(true)} />
      <GameOverlays
        hud={hud}
        best={best}
        newBest={(hud.phase === "over" || hud.phase === "won") && hud.score > runStartBestRef.current}
        campaign={campaign}
        onCampaignChange={chooseCampaign}
        mission={mission}
        onMissionChange={setMission}
        isUnlocked={isUnlocked}
        roster={roster}
        aircraftLocked={aircraftLocked}
        hasFilm={mission >= 0 && filmFor(mission).length > 0}
        stars={stars}
        profile={profile}
        lastRun={lastRun}
        livery={livery.id}
        onLiveryChange={setLiveryId}
        touchUi={touchUi}
        aircraftId={flying}
        onAircraftChange={pickAircraft}
        settings={{ lang, onLangChange: changeLang, langs: LANGS, soundEnabled, onSoundChange: setSoundEnabled, reducedMotion, onReducedMotionChange: setReducedMotion, graphics, autoLevel, onGraphicsChange: setGraphics, saver, onSaverChange: setSaver,
          showFps, onShowFpsChange: setShowFps, narration, onNarrationChange: setNarration, storyEnabled, onStoryChange: setStoryEnabled }}
        onTabChange={setTab}
        daily={{ day: today, view: dailyView(dailyRecord, today), result: hud.phase === "over" ? dailyResult : null }}
        onReplay={(hud.phase === "over" || hud.phase === "won") && canReplay() ? replay : null}
        workshop={workshop}
        onBuyPart={buyPart}
        contracts={contractsToday}
        logCount={logbook.length}
        onOpenLogbook={() => setLogbookOpen(true)}
        onFlyDaily={flyDaily}
        onWatchStory={() => setFilm({ mission, then: "back" })}
        onStart={() => begin()}
        onRetry={again}
        onMenu={() => { setTab("fly"); quit(); }}
        onShare={hud.score > 0 && !hud.lesson && !dailyResult && hud.score < 1e7 ? share : null}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        allyOn={allyOn}
        onAllyChange={setAllyOn}
        trained={trained}
        onTrain={train}
        rival={rival}
        onAcceptRival={acceptRival}
      />
    </main>
  );
}
