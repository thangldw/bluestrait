import { CFG } from "./config.js";
import { AIRCRAFT } from "./aircraft.js";
import { MISSIONS } from "./missions.js";
import { terrainHeight } from "./terrain.js";
import { nearestThreat } from "./combat.js";
import { t as tr } from "../i18n.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const HUD = "90,255,170", FONT = '"Barlow Condensed", sans-serif';

// Helmet symbology, target markers, the radar scope and (in cockpit view) the canopy, drawn on a 2D canvas over the scene.
// `proj.point(x, y, z)` and `proj.dir(dx, dy, dz)` return CSS-pixel screen positions from the renderer.
const PICKUP_HUD = { repair: "110,240,160", missiles: "255,209,102", overdrive: "56,225,255" };
const PICKUP_LABEL = { repair: "REPAIR", missiles: "MISSILES", overdrive: "OVERDRIVE" };

export function drawOverlay(g, size, state, view, proj, pointer) {
  const dp = size.dpr, W = size.width * dp, H = size.height * dp, cx = W / 2, cy = H / 2;
  g.clearRect(0, 0, W, H);
  if (state.phase === "title") return;
  if (state.phase !== "playing") return;   // the results screen has the view to itself
  const p = state.player, playing = true, tall = H > W * 1.2, bare = tall || H < 520 * dp || state.training;   // no heading tape where the page needs the room
  // era styling: WW2 amber reflector sight and dial gauges, jets green, the future a cyan hologram
  const era = state.tune?.era, ww2 = era === "ww2", future = era === "future", HC = ww2 ? "255,196,120" : future ? "120,225,255" : HUD;
  const at = (s) => ({ x: s.x * dp, y: s.y * dp, on: s.on, cx: s.cx, cy: s.cy });
  const text = (px, weight = 600) => { g.font = `${weight} ${px * dp}px ${FONT}`; };
  g.lineWidth = 1.5 * dp; g.textAlign = "center"; g.textBaseline = "middle"; text(13);
  g.shadowColor = future && !size.lite ? "rgba(56,200,255,.8)" : "rgba(0,12,10,.85)"; g.shadowBlur = size.lite ? 0 : (future ? 9 : 4) * dp; g.shadowOffsetX = g.shadowOffsetY = size.lite ? 1.2 * dp : 0;   // dark edge so the symbology reads against bright sky
  if (playing) {
    // pickups: a coloured diamond and what it gives, only while on screen
    for (const k of state.pickups) {
      if (!k.alive) continue;
      const s = at(proj.point(k.x, k.y, k.z)); if (!s.on) continue;
      const col = PICKUP_HUD[k.kind], r = 9 * dp;
      g.strokeStyle = `rgba(${col},.95)`; g.fillStyle = `rgba(${col},.95)`;
      g.beginPath(); g.moveTo(s.x, s.y - r); g.lineTo(s.x + r, s.y); g.lineTo(s.x, s.y + r); g.lineTo(s.x - r, s.y); g.closePath(); g.stroke();
      text(11, 700); g.fillText(tr(PICKUP_LABEL[k.kind]), s.x, s.y + r + 9 * dp); text(13);
    }
    // pitch ladder: lines of constant elevation ahead of the nose, so they tilt and slide exactly as the horizon does
    g.strokeStyle = `rgba(${HC},.75)`; g.fillStyle = `rgba(${HC},.9)`;
    const dirAt = (yaw, el) => at(proj.dir(Math.sin(yaw) * Math.cos(el), Math.sin(el), -Math.cos(yaw) * Math.cos(el)));
    for (let a = -60; a <= 60 && !ww2; a += tall ? 90 : 10) {
      const el = a * Math.PI / 180, wide = a === 0 ? 0.2 : 0.075, gap = a === 0 ? 0.05 : 0.028;
      const p1 = dirAt(p.yaw - wide, el), p2 = dirAt(p.yaw - gap, el), p3 = dirAt(p.yaw + gap, el), p4 = dirAt(p.yaw + wide, el);
      if (!(p2.on || p3.on) || Math.hypot(p2.x - cx, p2.y - cy) > H * 0.34) continue;
      g.setLineDash(a < 0 ? [6 * dp, 5 * dp] : []); g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.moveTo(p3.x, p3.y); g.lineTo(p4.x, p4.y); g.stroke();
      if (a !== 0) g.fillText(String(Math.abs(a)), p1.x - (p2.x - p1.x) * 0.35, p1.y - (p2.y - p1.y) * 0.35);
    }
    g.setLineDash([]);
    const bs = view.chase ? at(proj.point(p.x + p.fx * 600, p.y + p.fy * 600, p.z + p.fz * 600)) : { x: cx, y: cy };   // where the guns point
    g.strokeStyle = `rgba(${HC},.95)`; g.beginPath(); g.arc(bs.x, bs.y, 3 * dp, 0, 6.3);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) { g.moveTo(bs.x + dx * 9 * dp, bs.y + dy * 9 * dp); g.lineTo(bs.x + dx * 22 * dp, bs.y + dy * 22 * dp); }
    g.stroke();
    if (ww2) {   // reflector gunsight: a ring with range dots around the gun line
      const R = 58 * dp; g.beginPath(); g.arc(bs.x, bs.y, R, 0, 6.3); g.moveTo(bs.x + R * 0.45, bs.y); g.arc(bs.x, bs.y, R * 0.45, 0, 6.3); g.stroke();
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.arc(bs.x + Math.cos(a) * R, bs.y + Math.sin(a) * R, 2 * dp, 0, 6.3); g.fill(); }
    }
    if (future) { g.strokeStyle = `rgba(${HC},.35)`; g.beginPath(); g.arc(bs.x, bs.y, 34 * dp, -0.6, 0.6); g.moveTo(bs.x - 34 * dp * Math.cos(0.6), bs.y - 34 * dp * Math.sin(0.6)); g.arc(bs.x, bs.y, 34 * dp, Math.PI - 0.6, Math.PI + 0.6); g.stroke(); g.strokeStyle = `rgba(${HC},.95)`; }
    // heading tape
    const hdg = ((p.yaw * 180 / Math.PI) % 360 + 360) % 360, ty = Math.max(H * 0.15, 122 * dp), ppd = 7 * dp;
    const plate = (x, y, w, h) => { g.save(); g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0; const shade = g.createLinearGradient(x, 0, x + w, 0), a = size.lite ? 0.6 : 0.5; for (const [k, v] of [[0, 0], [0.22, a], [0.78, a], [1, 0]]) shade.addColorStop(k, `rgba(5,13,24,${w > h * 4 ? v : a})`); g.fillStyle = shade; g.fillRect(x, y, w, h); g.restore(); };   // keeps the numbers readable over cloud and haze
    if (!bare) { plate(cx - 34 * ppd, ty - 21 * dp, 68 * ppd, 31 * dp); g.fillStyle = `rgba(${HC},.95)`; }
    if (!bare) for (let k = Math.ceil((hdg - 32) / 10) * 10; k <= hdg + 32; k += 10) { const x = cx + (k - hdg) * ppd; g.beginPath(); g.moveTo(x, ty); g.lineTo(x, ty + 7 * dp); g.stroke(); g.fillText(String(((k % 360) + 360) % 360).padStart(3, "0"), x, ty - 10 * dp); }
    if (!bare) { g.beginPath(); g.moveTo(cx, ty + 16 * dp); g.lineTo(cx - 5 * dp, ty + 24 * dp); g.lineTo(cx + 5 * dp, ty + 24 * dp); g.closePath(); g.stroke(); }
    // speed and height
    const dial = (x, label, value, frac, hot) => {   // WW2 needle gauge
      const r = 30 * dp; g.strokeStyle = g.fillStyle = `rgba(${hot ? "255,120,90" : HC},.92)`; g.beginPath(); g.arc(x, cy, r, 0, 6.3); g.stroke();
      for (let k = 0; k <= 10; k++) { const a = -Math.PI * 1.25 + k * Math.PI * 0.25; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82); g.lineTo(x + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
      const a = -Math.PI * 1.25 + clamp(frac, 0, 1) * Math.PI * 2.5; g.lineWidth = 2.4 * dp; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); g.stroke(); g.lineWidth = 1.5 * dp;
      text(11); g.fillText(label, x, cy - r - 10 * dp); text(14, 700); g.fillText(value, x, cy + r + 12 * dp); text(13);
    };
    const box = tall ? (x, label, value, hot) => { g.fillStyle = `rgba(${hot ? "255,209,102" : HC},.95)`; plate(x < cx ? 8 * dp : W - 62 * dp, H * 0.3 - 27 * dp, 54 * dp, 40 * dp); g.fillStyle = `rgba(${hot ? "255,209,102" : HC},.95)`; const ex = x < cx ? 14 * dp : W - 14 * dp; g.textAlign = x < cx ? "left" : "right"; text(18, 700); g.fillText(value, ex, H * 0.3); text(11); g.fillText(label, ex, H * 0.3 - 16 * dp); text(13); g.textAlign = "center"; }
      : ww2 ? (x, label, value, hot) => dial(x, label, value, label === "FT" ? Number(value) / 20000 : Number(value) / 500, hot) : (x, label, value, hot) => { plate(x - 38 * dp, cy - 14 * dp, 76 * dp, 28 * dp); g.strokeStyle = g.fillStyle = `rgba(${hot ? "255,209,102" : HC},.95)`; g.strokeRect(x - 38 * dp, cy - 14 * dp, 76 * dp, 28 * dp); text(17, 700); g.fillText(value, x, cy + dp); text(11); g.fillText(label, x, cy - 24 * dp); text(13); };
    box(cx - Math.min(W * (bare ? 0.21 : 0.3), 330 * dp), view.boost ? "KT · BURNER" : "KT", String(Math.round(p.speed * 4.6)), view.boost);
    box(cx + Math.min(W * (bare ? 0.21 : 0.3), 330 * dp), "FT", String(Math.round(p.y * 3.2) * 10), p.y < CFG.minAltitude + 30);
    // what the mission is defending: a blue square over the target, with how many bombers have got through
    const goal = MISSIONS[state.mission]?.goal;
    if (goal?.type === "target") {
      const t = goal.target, s = at(proj.point(t.x, Math.max(0, terrainHeight(t.x, t.z)) + 12, t.z)), danger = state.leaked >= goal.allowed;
      g.strokeStyle = g.fillStyle = danger ? "rgba(255,77,109,.95)" : "rgba(120,200,255,.95)";
      if (s.on) { const r = 11 * dp; g.strokeRect(s.x - r, s.y - r, 2 * r, 2 * r); text(12, 700); g.fillText(`${t.name} · ${state.leaked}/${goal.allowed + 1}`, s.x, s.y - r - 10 * dp); text(13); }
    }
    // dive bombing: where a bomb dropped now would land
    if (state.tune.bombs && p.missiles > 0) {
      const vx = p.fx * p.speed, vy = p.fy * p.speed, vz = p.fz * p.speed, G = CFG.bombGravity, t = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, p.y - CFG.shipY))) / G;
      const s = at(proj.point(p.x + vx * t, CFG.shipY, p.z + vz * t));
      if (s.on) { g.strokeStyle = g.fillStyle = "rgba(255,209,102,.95)"; g.beginPath(); g.arc(s.x, s.y, 10 * dp, 0, 6.3); g.moveTo(s.x - 16 * dp, s.y); g.lineTo(s.x + 16 * dp, s.y); g.moveTo(s.x, s.y - 16 * dp); g.lineTo(s.x, s.y + 16 * dp); g.stroke(); text(11, 700); g.fillText("BOMB", s.x, s.y + 24 * dp); text(13); }
    }
    // bandits
    let onTail = false;
    state.enemies.forEach((e, i) => {
      if (!e.alive) return;
      const s = at(proj.point(e.x, e.y, e.z)), dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, dist = Math.hypot(dx, dy, dz) || 1, hot = e.ground ? dist < CFG.flakRange : e.mode === "attack", col = e.decor ? "255,209,102" : e.bomber ? "255,120,200" : hot ? "255,77,109" : "255,150,90";
      if (hot && !e.ground && dist < 420 && (p.fx * dx + p.fy * dy + p.fz * dz) / dist < -0.2) onTail = true;
      if (s.on) {
        const b = clamp(2400 / dist, 12, 46) * dp; g.strokeStyle = `rgba(${col},.95)`; g.beginPath();
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(s.x + sx * b, s.y + sy * (b - 7 * dp)); g.lineTo(s.x + sx * b, s.y + sy * b); g.lineTo(s.x + sx * (b - 7 * dp), s.y + sy * b); }
        g.stroke(); g.fillStyle = `rgba(${col},.9)`; if (!e.decor) g.fillRect(s.x - b, s.y + b + 4 * dp, 2 * b * Math.max(0, e.hp / e.max), 2.5 * dp);
        g.fillText(`${e.carrier ? (e.decor ? "CARRIER · SHADOW" : "CARRIER") : e.ground ? "SHIP" : e.boss ? "FLAGSHIP" : e.name ? `${e.name} · ${AIRCRAFT[e.type].name}` : AIRCRAFT[e.type].name} · ${Math.round(dist * 3.2)}${e.ace ? " · ACE" : ""}${e.bomber ? " · BOMBER" : ""}`, s.x, s.y - b - 10 * dp);
        if (i === p.lock && state.tune.radar) {
          const k = p.lockT / CFG.lockTime, locked = k >= 1, d = (b + 9 * dp) * (locked ? 1 : 1.9 - k * 0.9);
          g.strokeStyle = locked ? "rgba(255,209,102,1)" : "rgba(255,209,102,.6)"; g.lineWidth = (locked ? 2.6 : 1.5) * dp;
          g.beginPath(); g.moveTo(s.x, s.y - d); g.lineTo(s.x + d, s.y); g.lineTo(s.x, s.y + d); g.lineTo(s.x - d, s.y); g.closePath(); g.stroke(); g.lineWidth = 1.5 * dp;
          if (locked) { g.fillStyle = "rgba(255,209,102,1)"; g.fillText(tr(p.missiles > 0 ? "LOCK · FIRE" : "NO MISSILE"), s.x, s.y + d + 14 * dp); }
        }
        if (i === p.lock && dist < CFG.gunRange && !e.decor) {
          { const t = dist / CFG.bulletSpeed, l = at(proj.point(e.x + e.fx * e.speed * t, e.y + e.fy * e.speed * t, e.z + e.fz * e.speed * t)); g.strokeStyle = `rgba(${HC},.95)`; g.beginPath(); g.arc(l.x, l.y, 6 * dp, 0, 6.3); g.moveTo(l.x, l.y); g.lineTo(s.x, s.y); g.stroke(); }
        }
      } else {   // arrow on the rim of the screen, pointing at a bandit you can't see
        const a = Math.atan2(-s.cy, s.cx), R = Math.min(W, H) * 0.4, x = cx + Math.cos(a) * R * (W / H > 1 ? 1.4 : 1), y = cy + Math.sin(a) * R;
        g.save(); g.translate(clamp(x, 40 * dp, W - 40 * dp), clamp(y, 70 * dp, H * 0.8)); g.rotate(a); g.fillStyle = `rgba(${col},${hot ? 1 : 0.75})`;
        g.beginPath(); g.moveTo(15 * dp, 0); g.lineTo(-9 * dp, 10 * dp); g.lineTo(-3 * dp, 0); g.lineTo(-9 * dp, -10 * dp); g.closePath(); g.fill(); g.restore();
      }
    });
    // Pip: a gold chevron, never a target box
    if (state.ally) { const a = state.ally, s = at(proj.point(a.x, a.y + 5, a.z)); if (s.on) { g.strokeStyle = g.fillStyle = "rgba(255,209,102,.95)"; g.beginPath(); g.moveTo(s.x - 6 * dp, s.y - 6 * dp); g.lineTo(s.x, s.y); g.lineTo(s.x + 6 * dp, s.y - 6 * dp); g.stroke(); text(11, 700); g.fillText("PIP", s.x, s.y - 14 * dp); text(13); } }
    // hostile missiles: a red triangle on each one in view, and a ring that closes round the nose as the nearest gets near
    for (const m of state.threats) {
      if (!m.alive || m.decoyed) continue; const s = at(proj.point(m.x, m.y, m.z)); if (!s.on) continue;
      const r = 11 * dp; g.strokeStyle = "rgba(255,60,80,1)"; g.lineWidth = 2.4 * dp; g.beginPath(); g.moveTo(s.x, s.y - r); g.lineTo(s.x + r, s.y + r * 0.8); g.lineTo(s.x - r, s.y + r * 0.8); g.closePath(); g.stroke(); g.lineWidth = 1.5 * dp;
    }
    const inbound = nearestThreat(state);
    if (inbound) {
      const near = clamp(1 - inbound.dist / 600, 0, 1), now = inbound.dist < CFG.dodgeRange, R = Math.min(W, H) * (0.34 - near * 0.1), a = inbound.angle - Math.PI / 2, half = 0.2 + near * 0.5;
      g.strokeStyle = `rgba(255,60,80,${0.55 + 0.45 * Math.abs(Math.sin(state.t * (8 + near * 20)))})`; g.lineWidth = (4 + near * 6) * dp; g.beginPath(); g.arc(cx, cy, R, a - half, a + half); g.stroke(); g.lineWidth = 1.5 * dp;
      text(now ? 30 : 20, 700); g.fillStyle = now ? "rgba(56,225,255,1)" : "rgba(255,60,80,1)"; g.fillText(tr(now ? "ROLL NOW" : "MISSILE"), cx, cy + H * 0.2);
    }
    // warnings
    text(20, 700);
    if (inbound) { /* the missile has the pilot's attention */ } else if (p.y < CFG.minAltitude + 30 && p.pitch < -0.05) { g.fillStyle = "rgba(255,77,109,1)"; g.fillText(tr("PULL UP"), cx, tall ? H * 0.37 : cy + H * 0.16); }
    else if (onTail && Math.floor(state.t * 4) % 2) { g.fillStyle = "rgba(255,77,109,1)"; g.fillText(tr("BANDIT ON YOUR SIX"), cx, tall ? H * 0.37 : cy + H * 0.16); }
    if (p.dmgT < 1) { g.strokeStyle = `rgba(255,77,109,${1 - p.dmgT})`; g.lineWidth = 6 * dp; g.beginPath(); g.arc(cx, cy, H * 0.3, p.dmgAngle - Math.PI / 2 - 0.35, p.dmgAngle - Math.PI / 2 + 0.35); g.stroke(); g.lineWidth = 1.5 * dp; }
    // where you are asking the nose to go
    if (pointer) { g.strokeStyle = "rgba(242,246,250,.5)"; g.beginPath(); g.arc(pointer.x * dp, pointer.y * dp, 9 * dp, 0, 6.3); g.moveTo(cx, cy); g.lineTo(pointer.x * dp, pointer.y * dp); g.stroke(); }
  }
  g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0;
  if (!view.chase) {   // canopy: bow frame overhead, glareshield below
    const gs = H * 0.845;
    g.strokeStyle = "rgba(6,10,16,.82)"; g.lineWidth = 16 * dp; g.beginPath(); g.moveTo(-10, H * 0.62); g.quadraticCurveTo(W * 0.1, H * 0.02, cx, -H * 0.02); g.quadraticCurveTo(W * 0.9, H * 0.02, W + 10, H * 0.62); g.stroke();
    const grad = g.createLinearGradient(0, gs - 20 * dp, 0, H); grad.addColorStop(0, "rgba(13,20,30,.96)"); grad.addColorStop(1, "rgba(4,7,11,1)");
    const shield = () => { g.moveTo(0, H * 0.93); g.quadraticCurveTo(W * 0.16, gs + 6 * dp, W * 0.33, gs); g.quadraticCurveTo(cx, gs - 26 * dp, W * 0.67, gs); g.quadraticCurveTo(W * 0.84, gs + 6 * dp, W, H * 0.93); };
    g.fillStyle = grad; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.93); shield(); g.lineTo(W, H); g.closePath(); g.fill();
    g.strokeStyle = "rgba(150,190,220,.3)"; g.lineWidth = 1.5 * dp; g.beginPath(); shield(); g.stroke();
  }
  // scope, nose up
  // portrait phones: the touch buttons own the bottom right, so the scope moves to the bottom left
  const portrait = H > W * 1.2, rr = portrait ? Math.min(W * 0.16, 62 * dp) : Math.min(H * 0.064, 62 * dp), rx = portrait ? rr + 18 * dp : cx, ry = H - rr - (portrait ? 92 : 10) * dp;
  g.lineWidth = 1.5 * dp; g.fillStyle = "rgba(4,16,22,.92)"; g.beginPath(); g.arc(rx, ry, rr + 6 * dp, 0, 6.3); g.fill();
  g.strokeStyle = "rgba(56,225,255,.55)"; g.beginPath(); g.arc(rx, ry, rr + 6 * dp, 0, 6.3); g.stroke();
  g.strokeStyle = "rgba(56,225,255,.22)"; g.beginPath(); g.arc(rx, ry, rr, 0, 6.3); g.moveTo(rx + rr * 0.5, ry); g.arc(rx, ry, rr * 0.5, 0, 6.3); g.moveTo(rx, ry - rr); g.lineTo(rx, ry + rr); g.moveTo(rx - rr, ry); g.lineTo(rx + rr, ry); g.stroke();
  g.fillStyle = "rgba(56,225,255,1)"; g.beginPath(); g.moveTo(rx, ry - 6 * dp); g.lineTo(rx + 4 * dp, ry + 4 * dp); g.lineTo(rx - 4 * dp, ry + 4 * dp); g.fill();
  const cyw = Math.cos(p.yaw), syw = Math.sin(p.yaw);
  const blip = (o, col, size) => { const dx = o.x - p.x, dz = o.z - p.z, lx = dx * cyw + dz * syw, lz = -dx * syw + dz * cyw, l = Math.hypot(lx, lz) || 1, k = Math.min(1, 1000 / l) / 1000 * rr; g.fillStyle = col; g.beginPath(); g.arc(rx + lx * k, ry + lz * k, size * dp, 0, 6.3); g.fill(); };
  if (state.ally) blip(state.ally, "rgba(255,209,102,1)", 2.6);
  if (Math.floor(state.t * 10) % 2) for (const m of state.threats) if (m.alive && !m.decoyed) blip(m, "rgba(255,255,255,1)", 2.6);
  for (const e of state.enemies) {
    if (!e.alive) continue;
    const dx = e.x - p.x, dz = e.z - p.z, lx = dx * cyw + dz * syw, lz = -dx * syw + dz * cyw, l = Math.hypot(lx, lz) || 1, k = Math.min(1, 1000 / l) / 1000 * rr;
    g.fillStyle = e.decor ? "rgba(255,209,102,1)" : e.bomber ? "rgba(255,120,200,1)" : e.ground ? "rgba(255,209,102,1)" : e.mode === "attack" ? "rgba(255,77,109,1)" : "rgba(255,150,90,1)"; g.beginPath(); if (e.ground) g.rect(rx + lx * k - 3 * dp, ry + lz * k - 3 * dp, 6 * dp, 6 * dp); else g.arc(rx + lx * k, ry + lz * k, (e.boss ? 5 : 3.2) * dp, 0, 6.3); g.fill();
  }
}
