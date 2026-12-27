// All sound is synthesised: a step sequencer whose layers come in with `intensity`, plus one-shot effects for game events.
// One score per era: tempo, bass notes, chords and the lead's wave shape.
const MINOR = [0, 3, 7, 10], MAJOR = [0, 4, 7, 11], SIXTH = [0, 4, 7, 9];
const SCORES = {
  jet: { bpm: 112, roots: [45, 41, 48, 43], chords: [MINOR, MAJOR, SIXTH, SIXTH], lead: "triangle", swing: 0 },
  ww2: { bpm: 96, roots: [43, 46, 39, 41], chords: [MINOR, SIXTH, SIXTH, SIXTH], lead: "triangle", swing: 0.16 },
  korea: { bpm: 104, roots: [40, 43, 45, 47], chords: [MINOR, SIXTH, MINOR, MINOR], lead: "square", swing: 0.08 },
  cold: { bpm: 108, roots: [38, 41, 36, 45], chords: [MINOR, MAJOR, MAJOR, MINOR], lead: "square", swing: 0 },
  future: { bpm: 126, roots: [42, 38, 45, 40], chords: [MINOR, MAJOR, SIXTH, SIXTH], lead: "sawtooth", swing: 0 },
};
const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export function createFlightAudio() {
  let ctx = null, master = null, send = null, noise = null, timer = 0, step = 0, nextAt = 0, enabled = true, intensity = 0, gunCount = 0, stab = false;
  let engine = null, era = "jet";   // continuous engine voice, see setEngine
  let notes = [], score = SCORES.jet, warnAt = 0, focusOn = false, tape = null;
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
    const bar = Math.floor(s / 16) % 4, i = s % 16, root = score.roots[bar], chord = score.chords[bar], I = intensity, STEP = 60 / score.bpm / 4;
    if (I > 0.02 && i === 0) { for (const n of [0, chord[2], chord[1] + 12]) tone("sawtooth", freq(root + 12 + n), t, 0.5, STEP * 16, 0.024, 380 + I * 2200, false); tone("sine", freq(root - 12), t, 0.3, STEP * 15, 0.1, 400, false); }
    if (I > 0.12 && i % 4 === 0) kick(t, 0.5);
    if (I > 0.28 && (i % 4 === 2 || (I > 0.55 && i % 8 === 7))) tone("sawtooth", freq(root), t, 0.005, 0.17, 0.18, 500 + I * 900, false);
    if (I > 0.42 && i % 2 === 1) hiss(t, 0.04, 0.06, "highpass", 7500);
    if (I > 0.6) tone(score.lead, freq(root + 24 + chord[(i * 3) % 4] + (i % 8 < 4 ? 0 : 12)), t, 0.003, 0.11, score.lead === "triangle" ? 0.035 : 0.014, 2600, true);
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
    roll() { const t = ctx.currentTime; hiss(t, 0.45, 0.16, "bandpass", 650); hiss(t + 0.1, 0.3, 0.1, "bandpass", 1300); },
    flare() { const t = ctx.currentTime; for (let k = 0; k < 4; k++) hiss(t + k * 0.07, 0.22, 0.2, "bandpass", 1500 + k * 300); },
    decoy() { const t = ctx.currentTime; tone("sine", 700, t, 0.003, 0.12, 0.1, 5000, true); tone("sine", 1050, t + 0.07, 0.003, 0.16, 0.1, 5000, true); },
    dodge() { const t = ctx.currentTime; hiss(t, 0.5, 0.25, "highpass", 1800); for (const [k, f] of [[0, 784], [0.06, 1175], [0.12, 1568]]) tone("triangle", f, t + k, 0.003, 0.3, 0.1, 6000, true); },
    focus() { const t = ctx.currentTime; tone("sine", 320, t, 0.02, 0.9, 0.3, 1200, true).frequency.exponentialRampToValueAtTime(60, t + 0.8); },
    inbound() { const t = ctx.currentTime; hiss(t, 0.6, 0.12, "bandpass", 700); },
    rage() { const t = ctx.currentTime; boom(t, 1.2); tone("sawtooth", 82, t, 0.02, 1.1, 0.3, 700, true); },
    order() { const t = ctx.currentTime; tone("square", 880, t, 0.002, 0.05, 0.05, 3000, false); tone("square", 1175, t + 0.08, 0.002, 0.06, 0.05, 3000, false); },
    lesson() { stab = true; notes.push(0, 1, 2, 4); },
    pickup() { const t = ctx.currentTime; tone("sine", 880, t, 0.002, 0.12, 0.12, 6000, true); tone("sine", 1320, t + 0.08, 0.002, 0.16, 0.12, 6000, true); },
    over() { const t = ctx.currentTime; hiss(t, 1.2, 0.55, "lowpass", 600); tone("sine", 80, t, 0.005, 0.9, 0.5, 260, false).frequency.exponentialRampToValueAtTime(24, t + 0.8); },
  };
  return {
    unlock() {
      if (!AudioCtor) return;
      if (!ctx) {
        ctx = new AudioCtor(); const comp = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.gain.value = enabled ? 0.9 : 0; send = ctx.createGain(); send.gain.value = 0.35;
        const delay = ctx.createDelay(1), feedback = ctx.createGain(); delay.delayTime.value = 60 / score.bpm / 4 * 3; feedback.gain.value = 0.42;
        send.connect(delay); delay.connect(feedback).connect(delay); delay.connect(master); tape = ctx.createBiquadFilter(); tape.type = "lowpass"; tape.frequency.value = 20000; master.connect(tape).connect(comp).connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        step = 0; nextAt = ctx.currentTime + 0.08; engine = buildEngine();
        timer = setInterval(() => { if (ctx.state !== "running") { nextAt = ctx.currentTime + 0.05; return; } while (nextAt < ctx.currentTime + 0.14) { const s16 = 60 / score.bpm / 4; playStep(step, nextAt + (step % 2 ? s16 * score.swing : 0)); nextAt += s16; step++; } }, 25);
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
    setEra(id) { score = SCORES[id] || SCORES.jet; },
    // the missile warning: beeps that come faster as it closes; 0 means nothing is after you
    setWarning(dist, now) {
      if (!dist || !live() || now < warnAt) return;
      warnAt = now + Math.min(420, Math.max(90, dist * 0.9)); tone("square", 1240, ctx.currentTime, 0.002, 0.055, 0.075, 5000, false);
    },
    // Focus muffles the whole mix, like being under water
    setFocus(on) { if (!tape || on === focusOn) return; focusOn = on; tape.frequency.setTargetAtTime(on ? 620 : 20000, ctx.currentTime, on ? 0.08 : 0.2); },
    setIntensity(value) { intensity = Math.min(1, Math.max(0, Number(value) || 0)); },
    play(type, detail) { if (live() && Object.hasOwn(effects, type)) effects[type](detail); },
    dispose() { clearInterval(timer); if (ctx) ctx.close().catch(() => {}); ctx = null; },
  };
}
