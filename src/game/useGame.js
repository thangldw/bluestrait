import { useCallback, useEffect, useRef, useState } from "react";
import { nearestThreat, timeScale } from "./combat.js";
import { createGameState, startRun, stepGame, hostileCount, abortRun } from "./model.js";
import { createFlightAudio } from "./audio.js";
import { createWorld } from "./world.js";
import { drawOverlay } from "./overlay.js";
import { shouldPublish, snapshot } from "./publish.js";
import { shouldIgnoreKey, steerFromPointer } from "../input.js";
import { foldEvents, newRun } from "./progress.js";
import { setTheatre } from "./terrain.js";
import { QUALITY, createGovernor } from "./quality.js";
import { t } from "../i18n.js";
import { wingmanLine } from "./wingman.js";

const STICK_RADIUS = 70;
function drawStick(g, dp, st, r) {
  const dx = st.x - st.ox, dy = st.y - st.oy, l = Math.hypot(dx, dy), k = l > r ? r / l : 1;
  g.save(); g.lineWidth = 2 * dp; g.strokeStyle = "rgba(242,246,250,.35)"; g.fillStyle = "rgba(242,246,250,.08)";
  g.beginPath(); g.arc(st.ox * dp, st.oy * dp, r * dp, 0, 6.3); g.fill(); g.stroke();
  g.fillStyle = "rgba(56,225,255,.55)"; g.beginPath(); g.arc((st.ox + dx * k) * dp, (st.oy + dy * k) * dp, 26 * dp, 0, 6.3); g.fill(); g.restore();
}

// Standard-mapping gamepad: left stick steers; A/RT guns; B/RB missile; LT/LB burner; X roll; D-pad down flares, up Focus,
// left Pip's orders; Y view; Start pause or take off.
const PAD = { fire: [0, 7], missile: [1, 5], boost: [4, 6], view: [3], start: [9], roll: [2], flare: [13, 11], focus: [12, 10], order: [14] };
export function readPad(pad, prev) {
  const down = (list) => list.some((i) => pad.buttons[i]?.pressed || (pad.buttons[i]?.value ?? 0) > 0.4);
  const now = { fire: down(PAD.fire), missile: down(PAD.missile), boost: down(PAD.boost), view: down(PAD.view), start: down(PAD.start), roll: down(PAD.roll), flare: down(PAD.flare), focus: down(PAD.focus), order: down(PAD.order) };
  const edge = (k) => now[k] && !prev[k];
  return { ix: pad.axes[0] ?? 0, iy: pad.axes[1] ?? 0, now, missile: edge("missile"), view: edge("view"), start: edge("start"), roll: edge("roll"), flare: edge("flare"), focus: edge("focus"), order: edge("order") };
}

// Floating "+250" score numbers and pickup labels that rise from where they happened, drawn over the HUD.
function drawPopups(g, size, popups, proj, dt) {
  const dp = size.dpr;
  g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(0,12,10,.9)"; g.shadowBlur = size.lite ? 0 : 6 * dp; g.shadowOffsetX = g.shadowOffsetY = size.lite ? 1.5 * dp : 0;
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

const NO_PRESS = { missile: false, roll: 0, flare: false, focus: false, order: false };
const FLIGHT_KEYS = ["arrowleft", "arrowright", "arrowup", "arrowdown", "a", "d", "w", "s", " ", "shift", "e", "f", "q", "c", "x", "g"];
// keys that do something once per press; Q rolls the way you are steering
const ONCE = { e: ["missile", true], f: ["missile", true], q: ["roll", "auto"], c: ["flare", true], x: ["focus", true], g: ["order", true] };
const DOUBLE_TAP_MS = 260;

export function useGame({ canvasRef, overlayRef, reducedMotion, soundEnabled, onPad, livery, quality = "high", auto = false, saver = false, onSlow, titleView = "fly" }) {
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
  const shotRef = useRef(null);
  const recRef = useRef({ frames: [], lastKill: -1 }), replayRef = useRef(null);
  const [replaying, setReplaying] = useState(false);
  const state0 = () => stateRef.current;   // a pending photo request: called with a PNG data URL after the next frame
  const setPaused = useCallback((value) => {
    const next = Boolean(value) && stateRef.current.phase === "playing";
    pausedRef.current = next; setPausedState(next);
    if (next) { Object.assign(input.current, { fire: false, touchFire: false, touchBoost: false, stick: null, ...NO_PRESS }); input.current.keys.clear(); }
  }, []);
  const framesRef = useRef(0);   // frames drawn, for the FPS counter
  const paceRef = useRef({}), governor = useRef(null); if (!governor.current) governor.current = createGovernor();
  useEffect(() => { paceRef.current = { auto, saver, onSlow }; });
  const onPadRef = useRef(onPad);
  useEffect(() => { onPadRef.current = onPad; }, [onPad]);
  const input = useRef({ x: 0, y: 0, seen: false, fire: false, ...NO_PRESS, tapKey: "", tapAt: 0, keys: new Set(), touchBoost: false, touchFire: false, stick: null });

  useEffect(() => {
    const canvas = canvasRef.current, overlay = overlayRef.current;
    if (!canvas || !overlay) return undefined;
    const world = createWorld(canvas), audio = createFlightAudio(), g = overlay.getContext("2d");
    worldRef.current = world; audioRef.current = audio; world.setQuality(qualityRef.current);
    const size = { width: 1, height: 1, dpr: 1 };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      size.width = Math.max(1, bounds.width); size.height = Math.max(1, bounds.height); const q = QUALITY[qualityRef.current]; size.dpr = Math.min(window.devicePixelRatio || 1, q.overlay); size.lite = q.lite;
      world.resize(size.width, size.height, window.devicePixelRatio);
      overlay.width = Math.floor(size.width * size.dpr); overlay.height = Math.floor(size.height * size.dpr);
    };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize(); resizeRef.current = resize;
    const proj = { point: world.project, dir: world.projectDir };

    let frame = 0, previous = performance.now(), published = null, lastPublish = 0, intensity = 0, slowUntil = 0, radioAt = -1e9, wasLow = false;
    const popups = [];
    // kill-cam: the last ~8 s of every run are kept (player, enemies, live bullets and the kill/hit events of each frame)
    const rec = recRef.current, deadBullets = state0().bullets.map(() => ({ alive: false })), deadMissiles = state0().missiles.map(() => ({ alive: false })), deadPickups = state0().pickups.map(() => ({ alive: false }));
    const capture = (state, events) => {
      const ev = events.filter((e) => e.type === "kill" || e.type === "hit" || e.type === "bombEnd");
      rec.frames.push({ t: state.t, p: { ...state.player }, a: state.ally && { ...state.ally }, e: state.enemies.map((e) => ({ ...e })), b: state.bullets.map((b, i) => (b.alive ? { ...b, i } : null)).filter(Boolean), ev });
      if (ev.some((e) => e.type === "kill" && !e.byAlly)) rec.lastKill = rec.frames.length - 1;
      if (rec.frames.length > 480) { rec.frames.shift(); rec.lastKill--; }
    };
    const replayFrame = (dt) => {
      const r = replayRef.current, f0 = Math.floor(r.i); r.i += dt * 60 * r.speed;
      const fi = Math.min(r.frames.length - 1, Math.floor(r.i)), f = r.frames[fi], evs = [];
      for (let k = f0 + 1; k <= fi; k++) evs.push(...r.frames[k].ev);
      const bullets = deadBullets.map(() => ({ alive: false })); for (const b of f.b) bullets[b.i] = b;
      const rs = { ...stateRef.current, phase: "playing", t: f.t, player: f.p, ally: f.a, enemies: f.e, bullets, missiles: deadMissiles, threats: [], pickups: deadPickups };
      for (const e of evs) audio.play(e.type, { hit: e.hit, big: e.boss });
      world.render(rs, evs, { chase: true, boost: false }, dt * r.speed);
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      if (fi >= r.frames.length - 1) { replayRef.current = null; setReplaying(false); }
    };
    const tick = (now) => {
      // frame rate cap: 30 to save power, 60 on fast screens at the lighter levels
      const pace = paceRef.current, cap = pace.saver ? 30 : QUALITY[qualityRef.current].fps;
      if (cap && now - previous < (cap === 30 ? 28 : 10)) { frame = requestAnimationFrame(tick); return; }
      framesRef.current++;
      if (!pausedRef.current && !document.hidden) {
        const act = governor.current.feed((now - previous) / 1000, pace.saver ? 30 : 60);
        if (act?.scale) world.setScale(act.scale);
        if (act?.lower && pace.auto) pace.onSlow?.(qualityRef.current);
      }
      // a short slow-motion beat after the flagship falls or a mission is won
      const elapsed = Math.min(0.1, (now - previous) / 1000), dt = elapsed * (now < slowUntil ? 0.3 : timeScale(stateRef.current)); previous = now;
      const state = stateRef.current, io = input.current, keys = io.keys;
      const pad = typeof navigator !== "undefined" && navigator.getGamepads ? Array.from(navigator.getGamepads()).find((q) => q && q.connected) : null;
      const padIn = pad ? readPad(pad, io.padPrev || {}) : null;
      if (padIn) { io.padPrev = padIn.now; if (padIn.start) onPadRef.current?.("start"); if (padIn.view) onPadRef.current?.("view"); }
      if (replayRef.current) { audio.setEngine({ on: false }); replayFrame(elapsed); frame = requestAnimationFrame(tick); return; }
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
      const { events } = stepGame(state, { ix: steer.ix, iy: steer.iy, fire: io.fire || io.touchFire || keys.has(" ") || Boolean(padIn?.now.fire), boost,
        missile: io.missile || Boolean(padIn?.missile), roll: io.roll || (padIn?.roll ? "auto" : 0), flare: io.flare || Boolean(padIn?.flare), focus: io.focus || Boolean(padIn?.focus), order: io.order || Boolean(padIn?.order) }, dt);
      Object.assign(io, NO_PRESS);
      if (state.phase === "playing" || events.some((e) => e.type === "won" || e.type === "over")) capture(state, events);
      const streakCall = foldEvents(runRef.current, events);
      if (streakCall) setCallout({ text: streakCall, at: now });
      if (events.length) {
        const hullFrac = state.player.hull / state.tune.hull;
        const line = wingmanLine(events, { hullFrac, streak: runRef.current.streak, wasLow });
        if (hullFrac < 0.35 && events.some((e) => e.type === "hurt")) wasLow = true; else if (hullFrac > 0.5) wasLow = false;
        const final = events.some((e) => ["won", "over", "order", "rage"].includes(e.type));
        if (line && !state.training && (final || now - radioAt > 3500)) { radioAt = now; setRadio({ text: line, at: now }); }
      }
      for (const e of events) {
        if (e.type === "kill") {
          popups.push({ x: e.x, y: e.y, z: e.z, t: 0, text: `${e.byAlly ? "PIP " : ""}+${e.score ?? 100}`, big: e.boss, color: e.byAlly ? "#ffd166" : e.boss ? "#ffd166" : e.ace ? "#ff9ab0" : "#f2f6fa" });
          if ((e.boss || state.phase === "won") && !reducedRef.current) slowUntil = now + 1100;
        } else if (e.type === "pickup") popups.push({ x: e.x, y: e.y, z: e.z, t: 0, text: e.kind === "repair" ? `+${t("HULL")}` : e.kind === "missiles" ? (stateRef.current.tune.bombs ? `+${t("BOMBS")}` : `+2 ${t("MISSILES")}`) : t("OVERDRIVE"), color: e.kind === "repair" ? "#6ef0a0" : e.kind === "missiles" ? "#ffd166" : "#38e1ff" });
        else if (e.type === "dodge") { popups.push({ x: e.x, y: e.y + 8, z: e.z, t: 0, text: `${t("PERFECT DODGE")} +${e.score}`, big: true, color: "#38e1ff" }); if (!reducedRef.current) slowUntil = now + 420; }
        else if (e.type === "decoy") popups.push({ x: e.x, y: e.y, z: e.z, t: 0, text: t("DECOYED"), color: "#ffd166" });
        if (e.type === "hit" && e.byAlly) continue;
        audio.play(e.type, { streak: state.streak, hit: e.hit, big: e.boss || e.carrier });
        if (!reducedRef.current && navigator.vibrate && (e.type === "hurt" || (e.type === "kill" && e.boss))) { try { navigator.vibrate(e.type === "hurt" ? 45 : [30, 40, 60]); } catch { /* not allowed */ } }
        if (e.type === "wave") setToast({ text: t(e.boss ? "FLAGSHIP INBOUND" : e.carriers ? "CARRIERS SIGHTED" : e.bombers ? "BOMBERS INBOUND" : e.ships ? "SHIPS SIGHTED" : e.wave === 1 ? "BANDITS INBOUND" : "WAVE {n}", { n: e.wave }), at: now });
        else if (e.type === "leak") setToast({ text: t("BOMBER THROUGH TO {name}", { name: e.name }), at: now });
        else if (e.type === "bombEnd") popups.push({ x: e.x, y: e.y + 10, z: e.z, t: 0, text: t(e.hit ? "DIRECT HIT" : "MISS"), color: e.hit ? "#ffd166" : "#9fb3c8" });
        else if (e.type === "rage") setToast({ text: t("FLAGSHIP ENRAGED"), at: now });
        else if (e.type === "lesson") setToast({ text: t("LESSON COMPLETE"), at: now });
        else if (e.type === "clear") setToast({ text: t("SKY CLEAR"), at: now });
        else if (e.type === "won") {
          setToast({ text: t(e.training ? "WINGS EARNED" : "MISSION COMPLETE"), at: now });
          // The portfolio's shared support dialog may ask after a win; it limits itself to once a day.
          if (!e.training) window.thangSupport?.prompt("mission_won", { delay: 2500 });
        }
      }
      const playing = state.phase === "playing";
      // the title keeps a quiet pad going (below the drums threshold) as menu music
      intensity += ((playing ? Math.min(1, 0.3 + hostileCount(state) * 0.09 + state.streak * 0.1) : state.phase === "title" ? 0.08 : 0) - intensity) * Math.min(1, dt * 1.2);
      audio.setIntensity(intensity); audio.setEra(state.tune.era);
      audio.setWarning(playing ? nearestThreat(state)?.dist ?? 0 : 0, now); audio.setFocus(playing && state.player.focusT > 0);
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
      const io = input.current;
      if (ONCE[k]) { io[ONCE[k][0]] = ONCE[k][1]; return; }
      // a double tap to one side rolls that way
      const side = k === "a" || k === "arrowleft" ? -1 : k === "d" || k === "arrowright" ? 1 : 0, at = performance.now();
      if (side && io.tapKey === k && at - io.tapAt < DOUBLE_TAP_MS) { io.roll = side; io.tapKey = ""; } else { io.tapKey = k; io.tapAt = at; }
      io.keys.add(k);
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
  const qualityRef = useRef(quality), resizeRef = useRef(null);
  useEffect(() => { qualityRef.current = quality; governor.current.reset(); worldRef.current?.setScale(1); worldRef.current?.setQuality(quality); resizeRef.current?.(); }, [quality]);
  useEffect(() => { worldRef.current?.setLivery(livery); }, [livery]);
  // keep the showcased aircraft in the part of the screen the menu leaves open: right of the panels, or above them on a phone
  useEffect(() => {
    const place = () => { const tall = innerHeight > innerWidth; worldRef.current?.setTitleShift(...(tall ? [0, titleView === "fly" ? 0.27 : 0.3, 1.5] : titleView === "fly" ? [0.13, 0.12, 1.05] : titleView === "hangar" ? [0.2, 0.04, 0.85] : [0, 0, 1.2])); };
    place(); window.addEventListener("resize", place); return () => window.removeEventListener("resize", place);
  }, [titleView]);
  useEffect(() => { audioRef.current?.setEnabled(soundEnabled); }, [soundEnabled]);

  const start = useCallback((aircraftId, mission = -1, daily = null, upgrades = null, opts = {}) => {
    audioRef.current?.unlock();
    input.current.keys.clear(); Object.assign(input.current, { fire: false, ...NO_PRESS, touchFire: false, touchBoost: false, stick: null, seen: false });   // the pointer still rests on the start button: fly level until it moves
    pausedRef.current = false; setPausedState(false);
    // a Daily Sortie re-seeds the simulation so every player meets the same opening that day
    if (daily) stateRef.current.seed = daily.seed;
    startRun(stateRef.current, aircraftId, mission, daily ? daily.mod : null, upgrades, opts);
    runRef.current = newRun(stateRef.current.mission); setCallout({ text: "", at: 0 });
    recRef.current.frames.length = 0; recRef.current.lastKill = -1; replayRef.current = null; setReplaying(false);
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
    roll: () => { input.current.roll = "auto"; },
    flare: () => { input.current.flare = true; },
    focus: () => { input.current.focus = true; },
    order: () => { input.current.order = true; },
  }).current;
  const takePhoto = useCallback((cb) => { shotRef.current = cb; }, []);
  // replay the last kill of the run at 0.6x: from about 4 s before it to 1.5 s after
  const canReplay = () => recRef.current.lastKill >= 0;
  const replay = useCallback(() => {
    const rec = recRef.current; if (rec.lastKill < 0) return;
    replayRef.current = { frames: rec.frames.slice(Math.max(0, rec.lastKill - 240), rec.lastKill + 90), i: 0, speed: 0.6 }; setReplaying(true);
  }, []);
  const stopReplay = useCallback(() => { replayRef.current = null; setReplaying(false); }, []);
  // a short blip for menu buttons; also wakes the audio context so the title pad can play
  const uiSound = useCallback(() => { audioRef.current?.unlock(); audioRef.current?.play("ui"); }, []);
  return { framesRef, uiSound, hud, toast, callout, radio, runRef, start, chase, toggleView, touch, paused, setPaused, quit, preview, takePhoto, replay, replaying, stopReplay, canReplay };
}
