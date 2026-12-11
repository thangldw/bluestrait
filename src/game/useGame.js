import { useCallback, useEffect, useRef, useState } from "react";
import { createGameState, startRun, stepGame, hostileCount, abortRun } from "./model.js";
import { createFlightAudio } from "./audio.js";
import { createWorld } from "./world.js";
import { drawOverlay } from "./overlay.js";
import { shouldPublish, snapshot } from "./publish.js";
import { shouldIgnoreKey, steerFromPointer } from "../input.js";
import { foldEvents, newRun } from "./progress.js";
import { setTheatre } from "./terrain.js";
import { t } from "../i18n.js";
import { wingmanLine } from "./wingman.js";

const STICK_RADIUS = 70;
function drawStick(g, dp, st, r) {
  const dx = st.x - st.ox, dy = st.y - st.oy, l = Math.hypot(dx, dy), k = l > r ? r / l : 1;
  g.save(); g.lineWidth = 2 * dp; g.strokeStyle = "rgba(242,246,250,.35)"; g.fillStyle = "rgba(242,246,250,.08)";
  g.beginPath(); g.arc(st.ox * dp, st.oy * dp, r * dp, 0, 6.3); g.fill(); g.stroke();
  g.fillStyle = "rgba(56,225,255,.55)"; g.beginPath(); g.arc((st.ox + dx * k) * dp, (st.oy + dy * k) * dp, 26 * dp, 0, 6.3); g.fill(); g.restore();
}

// Standard-mapping gamepad: left stick steers; A/RT guns; B/RB missile; LT/LB burner; Y view; Start pause or take off.
const PAD = { fire: [0, 7], missile: [1, 5], boost: [4, 6], view: [3], start: [9] };
export function readPad(pad, prev) {
  const down = (list) => list.some((i) => pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.4);
  const now = { fire: down(PAD.fire), missile: down(PAD.missile), boost: down(PAD.boost), view: down(PAD.view), start: down(PAD.start) };
  const edge = (k) => now[k] && !prev[k];
  return { ix: pad.axes[0] ?? 0, iy: pad.axes[1] ?? 0, now, missile: edge("missile"), view: edge("view"), start: edge("start") };
}

// Floating "+250" score numbers and pickup labels that rise from where they happened, drawn over the HUD.
function drawPopups(g, size, popups, proj, dt) {
  const dp = size.dpr;
  g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(0,12,10,.9)"; g.shadowBlur = 6 * dp;
  for (let i = popups.length - 1; i >= 0; i--) {
    const q = popups[i]; q.t += dt;
    if (q.t > 1.3) { popups.splice(i, 1); continue; }
    const s = proj.point(q.x, q.y + q.t * 18, q.z); if (!s.on) continue;
    const a = Math.min(1, (1.3 - q.t) * 3), grow = 1 + Math.max(0, 0.25 - q.t) * 2;
    g.globalAlpha = a; g.fillStyle = q.color; g.font = `800 ${Math.round((q.big ? 30 : 19) * grow * dp)}px "Barlow Condensed", system-ui, sans-serif`;
    g.fillText(q.text, s.x * dp, s.y * dp - 22 * dp);
  }
  g.restore();
}

const FLIGHT_KEYS = ["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s", " ", "shift", "e", "f"];

export function useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled, onPad, livery }) {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = createGameState((Math.random() * 0xffffffff) >>> 0);
  const [hud, setHud] = useState(() => snapshot(stateRef.current));
  const [toast, setToast] = useState({ text: "", at: 0 });
  const [callout, setCallout] = useState({ text: "", at: 0 });
  const [radio, setRadio] = useState({ text: "", at: 0 });
  const runRef = useRef(newRun());
  const reducedRef = useRef(reducedMotion);
  useEffect(() => { reducedRef.current = reducedMotion; }, [reducedMotion]);
  const [chase, setChase] = useState(true);
  const chaseRef = useRef(chase);
  useEffect(() => { chaseRef.current = chase; }, [chase]);
  const worldRef = useRef(null);
  const audioRef = useRef(null);
  const [paused, setPausedState] = useState(false);
  const pausedRef = useRef(false);
  const shotRef = useRef(null);   // a pending photo request: called with a PNG data URL after the next frame
  const setPaused = useCallback((value) => {
    const next = Boolean(value) && stateRef.current.phase === "playing";
    pausedRef.current = next; setPausedState(next);
    if (next) { Object.assign(input.current, { fire: false, touchFire: false, touchBoost: false, stick: null }); input.current.keys.clear(); }
  }, []);
  const onPadRef = useRef(onPad);
  useEffect(() => { onPadRef.current = onPad; }, [onPad]);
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

    let frame = 0, previous = performance.now(), published = null, lastPublish = 0, intensity = 0, slowUntil = 0, radioAt = -1e9, wasLow = false;
    const popups = [];
    const tick = (now) => {
      // a short slow-motion beat after the flagship falls or a mission is won
      const dt = Math.min(0.05, (now - previous) / 1000) * (now < slowUntil ? 0.3 : 1); previous = now;
      const state = stateRef.current, io = input.current, keys = io.keys;
      const pad = typeof navigator !== "undefined" && navigator.getGamepads ? Array.from(navigator.getGamepads()).find((q) => q && q.connected) : null;
      const padIn = pad ? readPad(pad, io.padPrev || {}) : null;
      if (padIn) { io.padPrev = padIn.now; if (padIn.start) onPadRef.current?.("start"); if (padIn.view) onPadRef.current?.("view"); }
      if (pausedRef.current) {
        audio.setEngine({ on: false });
        // a photo taken from the pause menu: draw the paused frame once more, then read it back
        if (shotRef.current) { const cb = shotRef.current; shotRef.current = null; world.render(stateRef.current, [], { chase: chaseRef.current, boost: false }, 0); cb(world.snapshot()); }
        frame = requestAnimationFrame(tick); return;
      }
      const kx = (keys.has("arrowright") || keys.has("d") ? 1 : 0) - (keys.has("arrowleft") || keys.has("a") ? 1 : 0);
      const ky = (keys.has("arrowdown") || keys.has("s") ? 1 : 0) - (keys.has("arrowup") || keys.has("w") ? 1 : 0);
      const st = io.stick, stickR = STICK_RADIUS;
      const padSteer = padIn && Math.hypot(padIn.ix, padIn.iy) > 0.12;
      const steer = kx || ky ? { ix: kx, iy: ky } : padSteer ? { ix: padIn.ix, iy: padIn.iy } : st ? { ix: Math.max(-1, Math.min(1, (st.x - st.ox) / stickR)), iy: Math.max(-1, Math.min(1, (st.y - st.oy) / stickR)) }
        : io.seen ? steerFromPointer(io.x, io.y, size.width, size.height) : { ix: 0, iy: 0 };
      const boost = keys.has("shift") || io.touchBoost || Boolean(padIn?.now.boost);
      const { events } = stepGame(state, { ix: steer.ix, iy: steer.iy, fire: io.fire || io.touchFire || keys.has(" ") || Boolean(padIn?.now.fire), boost, missile: io.missile || Boolean(padIn?.missile) }, dt);
      io.missile = false;
      const streakCall = foldEvents(runRef.current, events);
      if (streakCall) setCallout({ text: streakCall, at: now });
      if (events.length) {
        const hullFrac = state.player.hull / state.tune.hull;
        const line = wingmanLine(events, { hullFrac, streak: runRef.current.streak, wasLow });
        if (hullFrac < 0.35 && events.some((e) => e.type === "hurt")) wasLow = true; else if (hullFrac > 0.5) wasLow = false;
        const final = events.some((e) => e.type === "won" || e.type === "over");
        if (line && (final || now - radioAt > 3500)) { radioAt = now; setRadio({ text: line, at: now }); }
      }
      for (const e of events) {
        if (e.type === "kill") {
          popups.push({ x: e.x, y: e.y, z: e.z, t: 0, text: `+${e.score ?? 100}`, big: e.boss, color: e.boss ? "#ffd166" : e.ace ? "#ff9ab0" : "#f2f6fa" });
          if ((e.boss || state.phase === "won") && !reducedRef.current) slowUntil = now + 1100;
        } else if (e.type === "pickup") popups.push({ x: e.x, y: e.y, z: e.z, t: 0, text: e.kind === "repair" ? "+HULL" : e.kind === "missiles" ? (stateRef.current.tune.bombs ? "+BOMBS" : "+2 MSL") : "OVERDRIVE", color: e.kind === "repair" ? "#6ef0a0" : e.kind === "missiles" ? "#ffd166" : "#38e1ff" });
        audio.play(e.type, { streak: state.streak, hit: e.hit, big: e.boss || e.carrier });
        if (e.type === "wave") setToast({ text: t(e.boss ? "FLAGSHIP INBOUND" : e.carriers ? "CARRIERS SIGHTED" : e.bombers ? "BOMBERS INBOUND" : e.ships ? "SHIPS SIGHTED" : e.wave === 1 ? "BANDITS INBOUND" : "WAVE {n}", { n: e.wave }), at: now });
        else if (e.type === "leak") setToast({ text: t("BOMBER THROUGH TO {name}", { name: e.name }), at: now });
        else if (e.type === "bombEnd") popups.push({ x: e.x, y: e.y + 10, z: e.z, t: 0, text: e.hit ? "DIRECT HIT" : "MISS", color: e.hit ? "#ffd166" : "#9fb3c8" });
        else if (e.type === "clear") setToast({ text: t("SKY CLEAR"), at: now });
        else if (e.type === "won") setToast({ text: t("MISSION COMPLETE"), at: now });
      }
      const playing = state.phase === "playing";
      intensity += ((playing ? Math.min(1, 0.3 + hostileCount(state) * 0.09 + state.streak * 0.1) : 0) - intensity) * Math.min(1, dt * 1.2);
      audio.setIntensity(intensity);
      audio.setEngine({ on: playing, kind: state.tune.era, speed: (state.player.speed - state.tune.speed * 0.8) / Math.max(1, state.tune.boost - state.tune.speed * 0.8) });
      const view = { chase: chaseRef.current, boost };
      world.render(state, events, view, dt);
      for (let k = world.takeCrashes().length; k > 0; k--) audio.play("crash");
      if (shotRef.current) { const cb = shotRef.current; shotRef.current = null; cb(world.snapshot()); }
      drawOverlay(g, size, state, view, proj, io.seen ? io : null);
      if (popups.length) drawPopups(g, size, popups, proj, dt);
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
    // leaving the tab or window mid-run pauses it instead of letting the AI keep shooting
    const onHidden = () => { if (document.hidden && playing()) setPaused(true); };
    const onBlur = () => { release(); if (playing()) setPaused(true); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerdown", onDown); window.addEventListener("pointerup", onUp); window.addEventListener("pointercancel", onUp);
    window.addEventListener("contextmenu", onMenu); window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp); window.addEventListener("blur", onBlur); document.addEventListener("visibilitychange", onHidden);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("contextmenu", onMenu); window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp); window.removeEventListener("blur", onBlur); document.removeEventListener("visibilitychange", onHidden);
      world.dispose(); audio.dispose(); worldRef.current = null; audioRef.current = null;
    };
  }, [canvasRef, overlayRef, setPaused]);

  useEffect(() => { worldRef.current?.setReducedMotion(reducedMotion); }, [reducedMotion]);
  useEffect(() => { worldRef.current?.setLivery(livery); }, [livery]);
  useEffect(() => { audioRef.current?.setEnabled(soundEnabled); }, [soundEnabled]);

  const start = useCallback((aircraftId, mission = -1, daily = null) => {
    audioRef.current?.unlock();
    input.current.keys.clear(); Object.assign(input.current, { fire: false, missile: false, touchFire: false, touchBoost: false, stick: null });
    pausedRef.current = false; setPausedState(false);
    // a Daily Sortie re-seeds the simulation so every player meets the same opening that day
    if (daily) stateRef.current.seed = daily.seed;
    startRun(stateRef.current, aircraftId, mission, daily ? daily.mod : null);
    runRef.current = newRun(stateRef.current.mission); setCallout({ text: "", at: 0 });
    setHud(snapshot(stateRef.current));
  }, []);
  const quit = useCallback(() => {
    pausedRef.current = false; setPausedState(false);
    abortRun(stateRef.current); setHud(snapshot(stateRef.current));
  }, []);
  const toggleView = useCallback(() => setChase((value) => !value), []);
  // show a theatre behind the title or a film; the renderer rebuilds the terrain when it sees the change
  // and fly that campaign's fighters in the title flyover
  const preview = useCallback((id, fighter = null, time = "day", aircraftId = null) => {
    const st = stateRef.current; if (st.phase === "playing") return;
    st.theatre = setTheatre(id); st.timeOfDay = time;
    if (st.phase === "title" && aircraftId != null) st.aircraftId = aircraftId;
    if (st.phase === "title") st.enemies.forEach((e, i) => { e.type = fighter ?? i % 4; });
  }, []);
  const touch = useRef({
    fire: (on) => { input.current.touchFire = on; },
    boost: (on) => { input.current.touchBoost = on; },
    missile: () => { input.current.missile = true; },
  }).current;
  const takePhoto = useCallback((cb) => { shotRef.current = cb; }, []);
  return { hud, toast, callout, radio, runRef, start, chase, toggleView, touch, paused, setPaused, quit, preview, takePhoto };
}
