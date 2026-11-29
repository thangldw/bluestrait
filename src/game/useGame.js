import { useCallback, useEffect, useRef, useState } from "react";
import { createGameState, startRun, stepGame, hostileCount } from "./model.js";
import { createFlightAudio } from "./audio.js";
import { createWorld } from "./world.js";
import { drawOverlay } from "./overlay.js";
import { shouldPublish, snapshot } from "./publish.js";
import { shouldIgnoreKey, steerFromPointer } from "../input.js";

const FLIGHT_KEYS = ["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s", " ", "shift", "e", "f"];

export function useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled }) {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = createGameState((Math.random() * 0xffffffff) >>> 0);
  const [hud, setHud] = useState(() => snapshot(stateRef.current));
  const [toast, setToast] = useState({ text: "", at: 0 });
  const [chase, setChase] = useState(true);
  const chaseRef = useRef(chase);
  useEffect(() => { chaseRef.current = chase; }, [chase]);
  const worldRef = useRef(null);
  const audioRef = useRef(null);
  const input = useRef({ x: 0, y: 0, seen: false, fire: false, missile: false, keys: new Set() });

  useEffect(() => {
    const canvas = canvasRef.current, overlay = overlayRef.current;
    if (!canvas || !overlay) return undefined;
    const world = createWorld(canvas), audio = createFlightAudio(), g = overlay.getContext("2d");
    worldRef.current = world; audioRef.current = audio;
    const size = { width: 1, height: 1, dpr: 1 };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      size.width = Math.max(1, bounds.width); size.height = Math.max(1, bounds.height); size.dpr = Math.min(window.devicePixelRatio || 1, 2);
      world.resize(size.width, size.height, window.devicePixelRatio);
      overlay.width = Math.floor(size.width * size.dpr); overlay.height = Math.floor(size.height * size.dpr);
    };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    const proj = { point: world.project, dir: world.projectDir };

    let frame = 0, previous = performance.now(), published = null, lastPublish = 0, intensity = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - previous) / 1000); previous = now;
      const state = stateRef.current, io = input.current, keys = io.keys;
      const kx = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
      const ky = (keys.has("arrowdown") || keys.has("s") ? 1 : 0) - (keys.has("arrowup") || keys.has("w") ? 1 : 0);
      const steer = kx || ky ? { ix: kx, iy: ky } : io.seen ? steerFromPointer(io.x, io.y, size.width, size.height) : { ix: 0, iy: 0 };
      const boost = keys.has("shift");
      const { events } = stepGame(state, { ix: steer.ix, iy: steer.iy, fire: io.fire || keys.has(" "), boost, missile: io.missile }, dt);
      io.missile = false;
      for (const e of events) {
        audio.play(e.type, { streak: state.streak });
        if (e.type === "wave") setToast({ text: e.wave === 1 ? "BANDITS INBOUND" : `WAVE ${e.wave}`, at: now });
        else if (e.type === "clear") setToast({ text: "SKY CLEAR", at: now });
      }
      const playing = state.phase === "playing";
      intensity += ((playing ? Math.min(1, 0.3 + hostileCount(state) * 0.09 + state.streak * 0.1) : 0) - intensity) * Math.min(1, dt * 1.2);
      audio.setIntensity(intensity);
      const view = { chase: chaseRef.current, boost };
      world.render(state, events, view, dt);
      drawOverlay(g, size, state, view, proj, io.seen ? io : null);
      const next = snapshot(state);
      if (shouldPublish(published, next, events, now, lastPublish)) { published = next; lastPublish = now; setHud(next); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const playing = () => stateRef.current.phase === "playing";
    const onMove = (e) => { const b = canvas.getBoundingClientRect(); Object.assign(input.current, { x: e.clientX - b.left, y: e.clientY - b.top, seen: true }); };
    const onDown = (e) => { onMove(e); if (!playing() || e.target.closest?.("button, a, input, label")) return; if (e.button === 2) input.current.missile = true; else input.current.fire = true; };
    const onUp = (e) => { if (e.button !== 2) input.current.fire = false; };
    const onMenu = (e) => { if (playing()) e.preventDefault(); };
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (!playing() || !FLIGHT_KEYS.includes(k) || shouldIgnoreKey(e) || document.querySelector("dialog[open]")) return;
      e.preventDefault(); if (e.repeat) return;
      if (k === "e" || k === "f") input.current.missile = true; else input.current.keys.add(k);
    };
    const onKeyUp = (e) => input.current.keys.delete(e.key.toLowerCase());
    const release = () => { input.current.keys.clear(); input.current.fire = false; };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerdown", onDown); window.addEventListener("pointerup", onUp);
    window.addEventListener("contextmenu", onMenu); window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp);
      window.removeEventListener("contextmenu", onMenu); window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", release);
      world.dispose(); audio.dispose(); worldRef.current = null; audioRef.current = null;
    };
  }, [canvasRef, overlayRef]);

  useEffect(() => { worldRef.current?.setReducedMotion(reducedMotion); }, [reducedMotion]);
  useEffect(() => { audioRef.current?.setEnabled(soundEnabled); }, [soundEnabled]);

  const start = useCallback((aircraftId) => {
    audioRef.current?.unlock();
    input.current.keys.clear(); input.current.fire = false; input.current.missile = false;
    startRun(stateRef.current, aircraftId);
    setHud(snapshot(stateRef.current));
  }, []);
  const toggleView = useCallback(() => setChase((value) => !value), []);
  return { hud, toast, start, chase, toggleView };
}
