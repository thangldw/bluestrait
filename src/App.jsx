import { useEffect, useRef, useState } from "react";
import { useGame } from "./game/useGame.js";
import { AIRCRAFT } from "./game/aircraft.js";
import { MISSIONS } from "./game/missions.js";
import { GameHud } from "./ui/GameHud.jsx";
import { GameOverlays } from "./ui/GameOverlays.jsx";
import { readStore, writeStore } from "./storage.js";
import { shouldIgnoreKey } from "./input.js";

const storedAircraft = () => { const id = Number(readStore("strait-aircraft", 0)); return Number.isInteger(id) && id >= 0 && id < AIRCRAFT.length ? id : 0; };

const storedUnlocked = () => { const n = Number(readStore("strait-campaign", 1)); return Number.isInteger(n) ? Math.min(MISSIONS.length, Math.max(1, n)) : 1; };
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
  const { hud, toast, start, chase, toggleView, touch } = useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled });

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
  }, [hud.phase, hud.mission]);
  useEffect(() => {
    if (hud.phase !== "over" && hud.phase !== "won") return;
    setBest((current) => { const next = Math.max(current, hud.score); writeStore("strait-best", next); return next; });
  }, [hud.phase, hud.score]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat || document.querySelector("dialog[open]") || shouldIgnoreKey(event)) return;
      const key = event.key.toLowerCase();
      if (key === "v") toggleView();
      if (key === "m") setSoundEnabled((value) => !value);
      if (key === "enter" && hud.phase !== "playing") start(aircraftId, mission);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleView, start, aircraftId, mission, hud.phase]);

  return (
    <main className={`game phase-${hud.phase} ${reducedMotion ? "reduced-motion" : ""} ${touchUi ? "touch" : ""}`} aria-label="Blue Strait">
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
      <canvas ref={overlayRef} className="overlay-canvas" aria-hidden="true" />
      <GameHud hud={hud} toast={toast} chase={chase} touch={touchUi ? touch : null} onToggleView={toggleView} />
      <GameOverlays
        hud={hud}
        best={best}
        newBest={(hud.phase === "over" || hud.phase === "won") && hud.score > runStartBestRef.current}
        mission={mission}
        onMissionChange={setMission}
        unlocked={unlocked}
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
