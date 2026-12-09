import { useEffect, useRef, useState } from "react";
import { useGame } from "./game/useGame.js";
import { AIRCRAFT } from "./game/aircraft.js";
import { MISSIONS } from "./game/missions.js";
import { GameHud } from "./ui/GameHud.jsx";
import { GameOverlays } from "./ui/GameOverlays.jsx";
import { PauseMenu } from "./ui/PauseMenu.jsx";
import { readStore, writeStore } from "./storage.js";
import { shouldIgnoreKey } from "./input.js";

const storedAircraft = () => { const id = Number(readStore("strait-aircraft", 0)); return Number.isInteger(id) && id >= 0 && id < AIRCRAFT.length ? id : 0; };

const storedUnlocked = () => { const n = Number(readStore("strait-campaign", 1)); return Number.isInteger(n) ? Math.min(MISSIONS.length, Math.max(1, n)) : 1; };
// best star rating per mission, 0 = not yet won
const storedStars = () => {
  try { const v = JSON.parse(readStore("strait-stars", "[]")); return MISSIONS.map((_, i) => (Number.isInteger(v?.[i]) ? Math.min(3, Math.max(0, v[i])) : 0)); } catch { return MISSIONS.map(() => 0); }
};
const coarsePointer = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;

export function App() {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => readStore("strait-reduced-motion", "false") === "true");
  const [soundEnabled, setSoundEnabled] = useState(() => readStore("strait-sound", "true") !== "false");
  const [best, setBest] = useState(() => Number(readStore("strait-best", 0)) || 0);
  const [aircraftId, setAircraftId] = useState(storedAircraft);
  const [unlocked, setUnlocked] = useState(storedUnlocked);
  const [mission, setMission] = useState(() => storedUnlocked() - 1);   // -1 is survival
  const [touchUi] = useState(coarsePointer);
  const [stars, setStars] = useState(storedStars);
  // gamepad buttons that act outside the flight model: Start takes off, pauses or resumes; Y toggles the view
  const padRef = useRef(null);
  const onPad = (command) => padRef.current?.(command);
  const { hud, toast, start, chase, toggleView, touch, paused, setPaused, quit } = useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled, onPad });
  padRef.current = (command) => {
    if (command === "view") toggleView();
    else if (command === "start") { if (hud.phase === "playing") setPaused(!paused); else start(aircraftId, mission); }
  };

  const runStartBestRef = useRef(best);
  useEffect(() => { if (hud.phase === "playing") runStartBestRef.current = best; }, [hud.phase, best]);
  useEffect(() => { writeStore("strait-sound", soundEnabled); }, [soundEnabled]);
  useEffect(() => { writeStore("strait-reduced-motion", reducedMotion); }, [reducedMotion]);
  useEffect(() => { writeStore("strait-aircraft", aircraftId); }, [aircraftId]);
  useEffect(() => {
    if (hud.phase !== "won" || hud.mission < 0) return;
    const next = Math.min(MISSIONS.length, hud.mission + 2);
    setUnlocked((current) => { const value = Math.max(current, next); writeStore("strait-campaign", value); return value; });
    setMission(Math.min(MISSIONS.length - 1, hud.mission + 1));
    setStars((current) => {
      if ((current[hud.mission] ?? 0) >= hud.stars) return current;
      const next = current.slice(); next[hud.mission] = hud.stars; writeStore("strait-stars", JSON.stringify(next)); return next;
    });
  }, [hud.phase, hud.mission, hud.stars]);
  useEffect(() => {
    if (hud.phase !== "over" && hud.phase !== "won") return;
    setBest((current) => { const next = Math.max(current, hud.score); writeStore("strait-best", next); return next; });
  }, [hud.phase, hud.score]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat || document.querySelector("dialog[open]") || shouldIgnoreKey(event)) return;
      const key = event.key.toLowerCase();
      if ((key === "escape" || key === "p") && hud.phase === "playing") { event.preventDefault(); setPaused(!paused); return; }
      if (paused) return;
      if (key === "v") toggleView();
      if (key === "m") setSoundEnabled((value) => !value);
      if (key === "enter" && hud.phase !== "playing") start(aircraftId, mission);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleView, start, aircraftId, mission, hud.phase, paused, setPaused]);

  return (
    <main className={`game phase-${hud.phase} ${paused ? "is-paused" : ""} ${reducedMotion ? "reduced-motion" : ""} ${touchUi ? "touch" : ""}`} aria-label="Blue Strait">
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
      <canvas ref={overlayRef} className="overlay-canvas" aria-hidden="true" />
      <PauseMenu open={paused} missionName={MISSIONS[hud.mission]?.name} onResume={() => setPaused(false)} onRestart={() => start(aircraftId, hud.mission)} onQuit={quit} />
      <GameHud hud={hud} toast={toast} chase={chase} touch={touchUi ? touch : null} onToggleView={toggleView} />
      <GameOverlays
        hud={hud}
        best={best}
        newBest={(hud.phase === "over" || hud.phase === "won") && hud.score > runStartBestRef.current}
        mission={mission}
        onMissionChange={setMission}
        unlocked={unlocked}
        stars={stars}
        touchUi={touchUi}
        aircraftId={aircraftId}
        onAircraftChange={setAircraftId}
        soundEnabled={soundEnabled}
        onSoundChange={setSoundEnabled}
        reducedMotion={reducedMotion}
        onReducedMotionChange={setReducedMotion}
        onStart={() => start(aircraftId, mission)}
      />
    </main>
  );
}
