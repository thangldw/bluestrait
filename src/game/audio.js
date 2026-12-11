// All sound is synthesised: a step sequencer whose layers come in with `intensity`, plus one-shot effects for game events.
const BPM = 112, STEP = 60 / BPM / 4, ROOTS = [45, 41, 48, 43], CHORDS = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 9]];
const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export function createFlightAudio() {
  let ctx = null, master = null, send = null, noise = null, timer = 0, step = 0, nextAt = 0, enabled = true, intensity = 0, gunCount = 0, stab = false;
  let engine = null, era = "jet";   // continuous engine voice, see setEngine
  let notes = [];
  const AudioCtor = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;
  const live = () => ctx && enabled && ctx.state === "running";
  function tone(type, f, t, attack, decay, peak, cut, toSend) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f, t); lp.type = "lowpass"; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.3), t + attack + decay);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    o.connect(lp).connect(g); g.connect(master); if (toSend) g.connect(send); o.start(t); o.stop(t + attack + decay + 0.05); return o;
  }
  function hiss(t, decay, peak, type, f) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), bq = ctx.createBiquadFilter();
    s.buffer = noise; bq.type = type; bq.frequency.value = f; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    s.connect(bq).connect(g).connect(master); s.start(t); s.stop(t + decay + 0.02);
  }
  function kick(t, v) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g).connect(master); o.start(t); o.stop(t + 0.3);
  }
  function playStep(s, t) {
    const bar = Math.floor(s / 16) % 4, i = s % 16, root = ROOTS[bar], chord = CHORDS[bar], I = intensity;
    if (I > 0.02 && i === 0) { for (const n of [0, chord[2], chord[1] + 12]) tone("sawtooth", freq(root + 12 + n), t, 0.5, STEP * 16, 0.024, 380 + I * 2200, false); tone("sine", freq(root - 12), t, 0.3, STEP * 15, 0.1, 400, false); }
    if (I > 0.12 && i % 4 === 0) kick(t, 0.5);
    if (I > 0.28 && (i % 4 === 2 || (I > 0.55 && i % 8 === 7))) tone("sawtooth", freq(root), t, 0.005, 0.17, 0.18, 500 + I * 900, false);
    if (I > 0.42 && i % 2 === 1) hiss(t, 0.04, 0.06, "highpass", 7500);
    if (I > 0.6) tone("triangle", freq(root + 24 + chord[(i * 3) % 4] + (i % 8 < 4 ? 0 : 12)), t, 0.003, 0.11, 0.035, 2600, true);
    if (I > 0.8 && (i === 4 || i === 12)) hiss(t, 0.14, 0.18, "bandpass", 1700);
    for (const degree of notes.splice(0, 2)) { const n = root + 24 + chord[degree % 4] + 12 * (Math.floor(degree / 4) % 2); tone("triangle", freq(n), t, 0.004, 0.42, 0.15, 3600, true); tone("sawtooth", freq(n) * 1.004, t, 0.004, 0.25, 0.05, 2400, true); }
    notes.length = Math.min(notes.length, 6);
    if (stab) { stab = false; for (const c of chord) tone("sawtooth", freq(root + 24 + c), t, 0.006, 0.55, 0.05, 4200, true); }
  }
  // explosion: a low boom plus a short crackle of debris
  function boom(t, size) {
    hiss(t, 0.8 * size, 0.4 * size, "lowpass", 700); tone("sine", 95, t, 0.005, 0.6 * size, 0.4 * size, 300, false).frequency.exponentialRampToValueAtTime(28, t + 0.5 * size);
    for (let k = 0; k < 6; k++) hiss(t + 0.05 + Math.random() * 0.35 * size, 0.03, 0.08 * size, "highpass", 2500 + Math.random() * 3000);
  }
  // The engine: piston aircraft chug (a sawtooth whose loudness pulses with the propeller), jets roar (filtered noise) and whine.
  function buildEngine() {
    const out = ctx.createGain(); out.gain.value = 0; out.connect(master);
    const roar = ctx.createBufferSource(); roar.buffer = noise; roar.loop = true; const roarF = ctx.createBiquadFilter(); roarF.type = "bandpass"; roarF.Q.value = 0.7; const roarG = ctx.createGain();
    roar.connect(roarF).connect(roarG).connect(out); roar.start();
    const whine = ctx.createOscillator(); whine.type = "sine"; const whineG = ctx.createGain(); whine.connect(whineG).connect(out); whine.start();
    const prop = ctx.createOscillator(); prop.type = "sawtooth"; const propF = ctx.createBiquadFilter(); propF.type = "lowpass"; propF.frequency.value = 420; const propG = ctx.createGain();
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.type = "square"; lfoG.gain.value = 0.5; lfo.connect(lfoG).connect(propG.gain); lfo.start();
    prop.connect(propF).connect(propG).connect(out); prop.start();
    return { out, roarF, roarG, whine, whineG, prop, propG, lfo };
  }
  const effects = {
    ui() { const t = ctx.currentTime; tone("triangle", 1320, t, 0.002, 0.06, 0.05, 5000, false); tone("sine", 1980, t + 0.03, 0.002, 0.05, 0.03, 5000, false); },
    gun() {
      const t = ctx.currentTime;
      if (era === "ww2" || era === "korea") { hiss(t, 0.07, 0.11, "bandpass", 900); tone("square", 95, t, 0.002, 0.07, 0.06, 900, false); return; }   // heavy machine guns: every round, deeper
      if (++gunCount % 2) return; hiss(t, 0.05, 0.09, "bandpass", 1900); tone("square", 170, t, 0.002, 0.05, 0.045, 1400, false);
    },
    bomb() { const t = ctx.currentTime; tone("sine", 1500, t, 0.05, 1.6, 0.05, 6000, false).frequency.exponentialRampToValueAtTime(380, t + 1.6); },
    bombEnd(detail) { const t = ctx.currentTime; if (detail?.hit) boom(t, 1.4); else { hiss(t, 0.9, 0.25, "lowpass", 500); hiss(t, 0.5, 0.1, "highpass", 3000); } },
    leak() { const t = ctx.currentTime; for (let k = 0; k < 3; k++) { tone("square", 660, t + k * 0.3, 0.005, 0.12, 0.06, 3000, false); tone("square", 440, t + k * 0.3 + 0.15, 0.005, 0.12, 0.06, 3000, false); } boom(t, 1); },
    crash() { boom(ctx.currentTime, 0.7); },
    hit() { hiss(ctx.currentTime, 0.04, 0.1, "highpass", 5200); },
    kill(detail) { boom(ctx.currentTime, detail?.big ? 1.5 : 1); notes.push(detail?.streak ?? 0); },
    hurt() { const t = ctx.currentTime; hiss(t, 0.5, 0.45, "lowpass", 900); tone("sine", 110, t, 0.005, 0.5, 0.45, 300, false).frequency.exponentialRampToValueAtTime(30, t + 0.45); },
    lockTick() { tone("sine", 900, ctx.currentTime, 0.002, 0.07, 0.05, 8000, false); },
    locked() { tone("sine", 1500, ctx.currentTime, 0.002, 0.09, 0.13, 8000, false); },
    noLock() { tone("sine", 220, ctx.currentTime, 0.002, 0.09, 0.08, 2000, false); },
    missile() { hiss(ctx.currentTime, 0.7, 0.2, "bandpass", 800); },
    wave() { tone("sine", 600, ctx.currentTime, 0.002, 0.2, 0.1, 4000, true); },
    clear() { stab = true; },
    pickup() { const t = ctx.currentTime; tone("sine", 880, t, 0.002, 0.12, 0.12, 6000, true); tone("sine", 1320, t + 0.08, 0.002, 0.16, 0.12, 6000, true); },
    over() { const t = ctx.currentTime; hiss(t, 1.2, 0.55, "lowpass", 600); tone("sine", 80, t, 0.005, 0.9, 0.5, 260, false).frequency.exponentialRampToValueAtTime(24, t + 0.8); },
  };
  return {
    unlock() {
      if (!AudioCtor) return;
      if (!ctx) {
        ctx = new AudioCtor(); const comp = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0; send = ctx.createGain(); send.gain.value = 0.35;
        const delay = ctx.createDelay(1), feedback = ctx.createGain(); delay.delayTime.value = STEP * 3; feedback.gain.value = 0.42;
        send.connect(delay); delay.connect(feedback).connect(delay); delay.connect(master); master.connect(comp).connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        step = 0; nextAt = ctx.currentTime + 0.08; engine = buildEngine();
        timer = setInterval(() => { if (ctx.state !== "running") { nextAt = ctx.currentTime + 0.05; return; } while (nextAt < ctx.currentTime + 0.14) { playStep(step, nextAt); nextAt += STEP; step++; } }, 25);
      }
      ctx.resume().catch(() => {});
    },
    setEnabled(flag) { enabled = Boolean(flag); if (master) master.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.02); },
    // Engine voice each frame: `on` while flying, `speed` 0-1 between cruise and full boost.
    setEngine({ on = false, kind = "jet", speed = 0 } = {}) {
      era = kind;
      if (!engine || !live()) return;
      const t = ctx.currentTime, k = Math.min(1, Math.max(0, speed)), piston = kind === "ww2";
      engine.out.gain.setTargetAtTime(on ? (piston ? 0.11 : 0.08) : 0, t, 0.15);
      engine.roarF.frequency.setTargetAtTime(piston ? 300 + 300 * k : 500 + 1800 * k, t, 0.1); engine.roarG.gain.setTargetAtTime(piston ? 0.25 : 0.9, t, 0.1);
      engine.whine.frequency.setTargetAtTime(kind === "future" ? 1400 + 1200 * k : 900 + 900 * k, t, 0.1); engine.whineG.gain.setTargetAtTime(piston ? 0 : 0.05 + 0.05 * k, t, 0.1);
      engine.prop.frequency.setTargetAtTime(48 + 34 * k, t, 0.1); engine.propG.gain.setTargetAtTime(piston ? 0.5 : 0, t, 0.1); engine.lfo.frequency.setTargetAtTime(22 + 16 * k, t, 0.1);
    },
    setIntensity(value) { intensity = Math.min(1, Math.max(0, Number(value) || 0)); },
    play(type, detail) { if (live() && Object.hasOwn(effects, type)) effects[type](detail); },
    dispose() { clearInterval(timer); if (ctx) ctx.close().catch(() => {}); ctx = null; },
  };
}
