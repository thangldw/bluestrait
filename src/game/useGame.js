import { useCallback, useEffect, useRef, useState } from "react";
import { createGameState, startRun, stepGame, hostileCount } from "./model.js";
import { createFlightAudio } from "./audio.js";
import { createWorld } from "./world.js";
import { drawOverlay } from "./overlay.js";
import { shouldPublish, snapshot } from "./publish.js";
import { shouldIgnoreKey, steerFromPointer } from "../input.js";

const STICK_RADIUS = 70;
function drawStick(g, dp, st, r) {
  const dx = st.x - st.ox, dy = st.y - st.oy, l = Math.hypot(dx, dy), k = l > r ? r / l : 1;
  g.save(); g.lineWidth = 2 * dp; g.strokeStyle = "rgba(242,246,250,.35)"; g.fillStyle = "rgba(242,246,250,.08)";
  g.beginPath(); g.arc(st.ox * dp, st.oy * dp, r * dp, 0, 6.3); g.fill(); g.stroke();
  g.fillStyle = "rgba(56,225,255,.55)"; g.beginPath(); g.arc((st.ox + dx * k) * dp, (st.oy + dy * k) * dp, 26 * dp, 0, 6.3); g.fill(); g.restore();
}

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
  const input = useRef({ x: 0, y: 0, seen: false, fire: false, missile: false, keys: new Set(), touchBoost: false, touchFire: false, stick: null });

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
      const st = io.stick, stickR = STICK_RADIUS;
      const steer = kx || ky ? { ix: kx, iy: ky } : st ? { ix: Math.max(-1, Math.min(1, (st.x - st.ox) / stickR)), iy: Math.max(-1, Math.min(1, (st.y - st.oy) / stickR)) }
        : io.seen ? steerFromPointer(io.x, io.y, size.width, size.height) : { ix: 0, iy: 0 };
      const boost = keys.has("shift") || io.touchBoost;
      const { events } = stepGame(state, { ix: steer.ix, iy: steer.iy, fire: io.fire || io.touchFire || keys.has(" "), boost, missile: io.missile }, dt);
      io.missile = false;
      for (const e of events) {
        audio.play(e.type, { streak: state.streak });
        if (e.type === "wave") setToast({ text: e.boss ? "FLAGSHIP INBOUND" : e.ships ? "SHIPS SIGHTED" : e.wave === 1 ? "BANDITS INBOUND" : `WAVE ${e.wave}`, at: now });
        else if (e.type === "clear") setToast({ text: "SKY CLEAR", at: now });
        else if (e.type === "won") setToast({ text: "MISSION COMPLETE", at: now });
      }
      const playing = state.phase === "playing";
      intensity += ((playing ? Math.min(1, 0.3 + hostileCount(state) * 0.09 + state.streak * 0.1) : 0) - intensity) * Math.min(1, dt * 1.2);
      audio.setIntensity(intensity);
      const view = { chase: chaseRef.current, boost };
      world.render(state, events, view, dt);
      drawOverlay(g, size, state, view, proj, io.seen ? io : null);
      if (st && playing) drawStick(g, size.dpr, st, stickR);
      const next = snapshot(state);
      if (shouldPublish(published, next, events, now, lastPublish)) { published = next; lastPublish = now; setHud(next); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    const playing = () => stateRef.current.phase === "playing";
    // Touch: a floating stick wherever the left-hand thumb lands; fire, missile and burner are buttons on the right.
    const onMove = (e) => {
      const b = canvas.getBoundingClientRect(), io = input.current, x = e.clientX - b.left, y = e.clientY - b.top;
      if (e.pointerType === "touch") { io.seen = false; if (io.stick && io.stick.id === e.pointerId) { io.stick.x = x; io.stick.y = y; } return; }
      Object.assign(io, { x, y, seen: true });
    };
    const onDown = (e) => {
      if (!playing() || e.target.closest?.("button, a, input, label")) return;
      if (e.pointerType === "touch") {
        input.current.seen = false;
        const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
        if (!input.current.stick && x < b.width * 0.6) input.current.stick = { id: e.pointerId, ox: x, oy: y, x, y };
        return;
      }
      onMove(e); if (e.button === 2) input.current.missile = true; else input.current.fire = true;
    };
    const onUp = (e) => {
      if (e.pointerType === "touch") { if (input.current.stick?.id === e.pointerId) input.current.stick = null; return; }
      if (e.button !== 2) input.current.fire = false;
    };
    const onMenu = (e) => { if (playing()) e.preventDefault(); };
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (!playing() || !FLIGHT_KEYS.includes(k) || shouldIgnoreKey(e) || document.querySelector("dialog[open]")) return;
      e.preventDefault(); if (e.repeat) return;
      if (k === "e" || k === "f") input.current.missile = true; else input.current.keys.add(k);
    };
    const onKeyUp = (e) => input.current.keys.delete(e.key.toLowerCase());
    const release = () => { Object.assign(input.current, { fire: false, touchFire: false, touchBoost: false, stick: null }); input.current.keys.clear(); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerdown", onDown); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onUp);
    window.addEventListener("contextmenu", onMenu); window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", release);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("contextmenu", onMenu); window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", release);
      world.dispose(); audio.dispose(); worldRef.current = null; audioRef.current = null;
    };
  }, [canvasRef, overlayRef]);

  useEffect(() => { worldRef.current?.setReducedMotion(reducedMotion); }, [reducedMotion]);
  useEffect(() => { audioRef.current?.setEnabled(soundEnabled); }, [soundEnabled]);

  const start = useCallback((aircraftId, mission = -1) => {
    audioRef.current?.unlock();
    input.current.keys.clear(); Object.assign(input.current, { fire: false, missile: false, touchFire: false, touchBoost: false, stick: null });
    startRun(stateRef.current, aircraftId, mission);
    setHud(snapshot(stateRef.current));
  }, []);
  const toggleView = useCallback(() => setChase((value) => !value), []);
  const touch = useRef({
    fire: (on) => { input.current.touchFire = on; },
    boost: (on) => { input.current.touchBoost = on; },
    missile: () => { input.current.missile = true; },
  }).current;
  return { hud, toast, start, chase, toggleView, touch };
}
