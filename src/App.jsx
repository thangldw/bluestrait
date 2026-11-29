import { useEffect, useRef, useState } from "react";
import { useGame } from "./game/useGame.js";
import { AIRCRAFT } from "./game/aircraft.js";
import { GameHud } from "./ui/GameHud.jsx";
import { GameOverlays } from "./ui/GameOverlays.jsx";
import { readStore, writeStore } from "./storage.js";
import { shouldIgnoreKey } from "./input.js";

const storedAircraft = () => { const id = Number(readStore("strait-aircraft", 0)); return Number.isInteger(id) && id >= 0 && id < AIRCRAFT.length ? id : 0; };

export function App() {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const [reducedMotion, setReducedMotion] = useState(() => readStore("strait-reduced-motion", "false") === "true");
  const [soundEnabled, setSoundEnabled] = useState(() => readStore("strait-sound", "true") !== "false");
  const [best, setBest] = useState(() => Number(readStore("strait-best", 0)) || 0);
  const [aircraftId, setAircraftId] = useState(storedAircraft);
  const { hud, toast, start, chase, toggleView } = useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled });

  const runStartBestRef = useRef(best);
  useEffect(() => { if (hud.phase === "playing") runStartBestRef.current = best; }, [hud.phase, best]);
  useEffect(() => { writeStore("strait-sound", soundEnabled); }, [soundEnabled]);
  useEffect(() => { writeStore("strait-reduced-motion", reducedMotion); }, [reducedMotion]);
  useEffect(() => { writeStore("strait-aircraft", aircraftId); }, [aircraftId]);
  useEffect(() => {
    if (hud.phase !== "over") return;
    setBest((current) => { const next = Math.max(current, hud.score); writeStore("strait-best", next); return next; });
  }, [hud.phase, hud.score]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.repeat || document.querySelector("dialog[open]") || shouldIgnoreKey(event)) return;
      const key = event.key.toLowerCase();
      if (key === "v") toggleView();
      if (key === "m") setSoundEnabled((value) => !value);
      if (key === "enter" && hud.phase !== "playing") start(aircraftId);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleView, start, aircraftId, hud.phase]);

  return (
    <main className={`game phase-${hud.phase} ${reducedMotion ? "reduced-motion" : ""}`} aria-label="Blue Strait">
      <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
      <canvas ref={overlayRef} className="overlay-canvas" aria-hidden="true" />
      <GameHud hud={hud} toast={toast} chase={chase} />
      <GameOverlays
        hud={hud}
        best={best}
        newBest={hud.phase === "over" && hud.score > runStartBestRef.current}
        aircraftId={aircraftId}
        onAircraftChange={setAircraftId}
        soundEnabled={soundEnabled}
        onSoundChange={setSoundEnabled}
        reducedMotion={reducedMotion}
        onReducedMotionChange={setReducedMotion}
        onStart={() => start(aircraftId)}
      />
    </main>
  );
}
