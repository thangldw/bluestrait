// Procedural aircraft: lofted fuselages, wings with a real aerofoil section, weathered paint, exhausts with flames, and stores.
// Built from the plan views in aircraft.js. Needs no DOM, so the tests build every type in Node.
import * as THREE from "three";
import { fullOutline, mirrorOutline } from "./aircraft.js";

const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
export const shapeOf = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));

// Lowest and highest z of an outline at a given x: the leading and trailing edge of a wing there.
function edgesAt(outline, x) {
  let lo = Infinity, hi = -Infinity;
  outline.forEach(([xa, za], i) => {
    const [xb, zb] = outline[(i + 1) % outline.length];
    if ((x - xa) * (x - xb) > 0 || xa === xb) return;
    const z = za + ((zb - za) * (x - xa)) / (xb - xa); lo = Math.min(lo, z); hi = Math.max(hi, z);
  });
  return lo <= hi ? [lo, hi] : [0, 0];
}

// Half the thickness of a wing panel at x, before the chordwise profile.
const thicknessAt = (k, root) => root * (1 - 0.72 * k);

// A wing panel: a rounded nose, thickest a third of the way back, sharp trailing edge, thinning to the tip.
export function wingPanel(outline, root = 0.16, mirror = false) {
  const xs = outline.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), N = 12, M = 12, pos = [], idx = [], s = mirror ? -1 : 1;
  for (const up of [1, -0.7]) for (let i = 0; i <= N; i++) {
    const k = i / N, x = x0 + (x1 - x0) * Math.min(0.999, Math.max(0.001, k)), [le, te] = edgesAt(outline, x), t = i === N ? 0.012 : thicknessAt(k, root);
    for (let j = 0; j <= M; j++) { const u = (1 - Math.cos((j / M) * Math.PI)) / 2; pos.push(x * s, (up * t * Math.sqrt(u) * (1 - u)) / 0.385, le + (te - le) * u); }
  }
  const W = M + 1, half = (N + 1) * W;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    const top = [a, b, c, b, d, c], under = [a, c, b, b, c, d].map((v) => v + half);
    for (const tri of [top, under]) for (let q = 0; q < 6; q += 3) idx.push(tri[q], ...(mirror ? [tri[q + 2], tri[q + 1]] : [tri[q + 1], tri[q + 2]]));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const widthAt = (outline, z) => {
  let w = 0;
  for (let i = 0; i < outline.length - 1; i++) { const [xa, za] = outline[i], [xb, zb] = outline[i + 1]; if ((z - za) * (z - zb) <= 0 && za !== zb) w = Math.max(w, xa + ((xb - xa) * (z - za)) / (zb - za)); }
  return w;
};

// How tall the fuselage is above and below its centre line at z. Jets are flat with a spine behind the canopy; piston aircraft are round.
function bodyShape(aircraft) {
  const piston = aircraft.era === "ww2", [, humpH, humpL] = aircraft.hump || [0.5, 0.5, 2], cz = piston ? -0.6 : -2.5;
  const spine = (z) => { const k = (z - cz - humpL * 0.32) / (humpL * 0.75); return humpH * 0.55 * Math.exp(-k * k * 2.2); };
  return { cz, piston,
    top: (z, w) => (piston ? w * 1.02 : Math.min(w * 0.72, 0.56)) + spine(z) * Math.min(1, w * 1.6),
    under: (z, w) => (piston ? w * 0.95 : Math.min(w * 0.62, 0.52)) };
}

function loftBody(aircraft, rings, sides) {
  const outline = aircraft.body, zs = outline.map((p) => p[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), sh = bodyShape(aircraft), pos = [], idx = [];
  const px = sh.piston ? 1 : 0.8, py = sh.piston ? 1 : 1.2;   // jets get chined sides, piston aircraft a round section
  for (let r = 0; r <= rings; r++) {
    const z = z0 + (z1 - z0) * (0.5 - 0.5 * Math.cos((r / rings) * Math.PI)), w = Math.max(0.02, widthAt(outline, z)), up = sh.top(z, w), dn = sh.under(z, w);
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      pos.push(Math.sign(c) * Math.abs(c) ** px * w, 0.1 + Math.sign(sn) * Math.abs(sn) ** py * (sn > 0 ? up : dn), z);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) { const a = r * sides + s, b = r * sides + ((s + 1) % sides), c = a + sides, d = b + sides; idx.push(a, b, c, b, d, c); }
  const tail = pos.length / 3; pos.push(0, 0.1, z1);   // close the tail
  for (let s = 0; s < sides; s++) idx.push(tail, rings * sides + s, rings * sides + ((s + 1) % sides));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- paint ----------
const HOSTILE_HULL = [[0.17, 0.1, 0.1], [0.15, 0.13, 0.1], [0.2, 0.08, 0.09], [0.13, 0.12, 0.15]];
// second camouflage colour (linear) and the paler underside, for aircraft that wore them
const CAMO_OF = { 4: [0.2, 0.27, 0.36], 5: [0.18, 0.25, 0.34], 8: [0.2, 0.13, 0.07], 9: [0.18, 0.12, 0.06], 10: [0.2, 0.23, 0.22], 11: [0.17, 0.21, 0.15], 12: [0.18, 0.22, 0.18], 13: [0.18, 0.21, 0.15],
  15: [0.16, 0.2, 0.09], 16: [0.3, 0.33, 0.26], 19: [0.18, 0.24, 0.14], 22: [0.2, 0.22, 0.11], 23: [0.2, 0.26, 0.14], 25: [0.2, 0.23, 0.22], 30: [0.22, 0.25, 0.17] };
const BELLY_OF = (a) => (a.era === "ww2" ? [0.5, 0.56, 0.6] : a.id === 15 || a.id === 30 ? [0.55, 0.56, 0.54] : null);

// Standard PBR paint plus, in object space: panel lines, slight tint per panel, streaks along the airflow, soot at the tail,
// two-tone camouflage and a pale belly. `look` holds the uniforms so a paint scheme can switch the camouflage off.
function paintMaterial(color, { metalness, roughness }, look) {
  const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, look);
    sh.vertexShader = `varying vec3 vObj,vObjN;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj=position;vObjN=normal;");
    sh.fragmentShader = `varying vec3 vObj,vObjN; uniform vec3 uCamo,uBelly; uniform float uCamoK,uBellyK,uTail;
      float ph(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1.,0.)),f.x),mix(ph(i+vec2(0.,1.)),ph(i+vec2(1.,1.)),f.x),f.y);}
      float seam(float v){float w=max(fwidth(v)*.8,.007),d=abs(fract(v)-.5);return smoothstep(w,0.,.5-d)*smoothstep(.45,.12,w);}\n${sh.fragmentShader}`
      .replace("#include <color_fragment>", `#include <color_fragment>
        float side=smoothstep(.25,.75,abs(vObjN.x)); vec2 pq=vec2(mix(vObj.x,vObj.y,side)*1.15,vObj.z*.82);
        float sm=max(seam(pq.x+.5),seam(pq.y+.21*floor(pq.x+.5))), streak=pn(vec2(pq.x*7.,vObj.z*.55)), pt=ph(floor(pq+.5)+3.);
        float cam=smoothstep(.47,.53,pn(vec2(vObj.x*.55+vObj.y*.4+7.,vObj.z*.5+3.))+.18*(pn(vObj.xz*1.7)-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,uCamo,cam*uCamoK);
        diffuseColor.rgb=mix(diffuseColor.rgb,uBelly,uBellyK*smoothstep(.05,-.25,vObjN.y));
        float soot=smoothstep(uTail-1.6,uTail+.4,vObj.z)*smoothstep(1.9,.4,abs(vObj.x));
        diffuseColor.rgb*=(.93+.14*pt)*(.88+.2*streak)*(1.-.3*sm)*(1.-.5*soot);`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(streak-.5)*.22+(pt-.5)*.12+sm*.2+soot*.2,.12,1.);");
  };
  m.customProgramCacheKey = () => "strait-paint";
  return m;
}

// ---------- national markings, on top of and under each wing. Simplified: no swastikas or unit codes ----------
const MARKING_OF = { 0: "usa", 1: "redstar", 2: "redstar", 3: "rok", 4: "usa", 5: "usa", 6: "japan", 7: "japan", 8: "raf", 9: "raf", 10: "cross", 11: "cross", 12: "cross", 13: "cross",
  14: "vpaf", 15: "usa", 16: "usa", 17: "usa", 18: "redstar", 19: "japan", 20: "usa", 21: "usa", 22: "usa", 23: "japan", 24: "usa", 25: "cross", 30: "cross" };
const disc = (r) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI * 2, false); return sh; };
const star = (r) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return sh; };
const cross = (r, w) => { const sh = new THREE.Shape(); const q = [[-w, -r], [w, -r], [w, -w], [r, -w], [r, w], [w, w], [w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w]]; sh.moveTo(...q[0]); q.slice(1).forEach((p) => sh.lineTo(...p)); return sh; };
// layers drawn bottom to top: [shape, linear colour]
function markingLayers(kind, r) {
  const W = [0.85, 0.85, 0.82], R = [0.6, 0.03, 0.03], B = [0.03, 0.06, 0.3], Y = [0.95, 0.75, 0.05], K = [0.02, 0.02, 0.02];
  switch (kind) {
    case "usa": return [[disc(r), B], [star(r * 0.95), W]];
    case "raf": return [[disc(r), B], [disc(r * 0.66), W], [disc(r * 0.34), R]];
    case "japan": return [[disc(r), W], [disc(r * 0.86), R]];
    case "cross": return [[cross(r, r * 0.42), W], [cross(r * 0.82, r * 0.24), K]];
    case "redstar": return [[star(r * 1.05), W], [star(r * 0.9), R]];
    case "vpaf": return [[disc(r), Y], [disc(r * 0.82), R], [star(r * 0.72), Y]];
    case "rok": return [[disc(r), W], [disc(r * 0.7), B], [new THREE.Shape().absarc(0, 0, r * 0.7, 0, Math.PI, false), R]];
    default: return [];
  }
}
function addMarkings(g, aircraft, root) {
  const layers = markingLayers(MARKING_OF[aircraft.id], 1), wing = aircraft.wing; if (!layers.length) return;
  const xs = wing.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), x = x0 + (x1 - x0) * 0.58, [le, te] = edgesAt(wing, x);
  const r = Math.min(0.62, (te - le) * 0.36, x1 * 0.18) * (aircraft.era ? 1 : 0.72), y = thicknessAt(0.5, root) + 0.012;
  for (const side of [1, -1]) for (const up of [1, -1]) layers.forEach(([shape, col], k) => {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape, 16).rotateX(up > 0 ? -Math.PI / 2 : Math.PI / 2).scale(r, 1, r), new THREE.MeshStandardMaterial({ color: lin(...col), roughness: 0.65, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1 - k }));
    m.position.set(x * side, up * (y + k * 0.004) * (up > 0 ? 1 : 0.8), (le + te) / 2 - 0.05); g.add(m);
  });
}

// ---------- engines and stores ----------
// An exhaust flame: a cone whose length follows `throttle` (0 idle, 1 full burner), with shock diamonds in the core.
function flameMaterial(throttle, hot) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uThr: throttle, uCol: { value: hot ? new THREE.Vector3(3.2, 1.0, 0.35) : new THREE.Vector3(1.0, 1.5, 3.4) } },
    vertexShader: "uniform float uThr;varying float vV,vF;void main(){vV=position.z;vec3 p=position;p.z*=.7+3.4*uThr;p.xy*=1.+.12*uThr;vec4 mv=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*vec3(position.xy,.25));vF=abs(dot(n,normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}",
    fragmentShader: "uniform float uThr;uniform vec3 uCol;varying float vV,vF;void main(){float k=clamp(1.-vV,0.,1.),d=.75+.45*sin(vV*24.)*uThr;vec3 c=mix(uCol,vec3(3.,2.7,2.4),k*k*.6);gl_FragColor=vec4(c*k*k*d*pow(max(vF,0.),1.4)*(.12+.95*uThr),1.);}" });
}
const flameGeo = new THREE.ConeGeometry(1, 1, 20, 8, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);

export function buildMissileMesh(color = [0.78, 0.78, 0.76]) {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: lin(...color), roughness: 0.45, metalness: 0.2 }), dark = new THREE.MeshStandardMaterial({ color: lin(0.08, 0.08, 0.09), roughness: 0.6 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.7, 10).rotateX(Math.PI / 2), body), new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.3, 10).rotateX(-Math.PI / 2).translate(0, 0, -1), dark));
  for (const a of [0.785, 2.356]) for (const [z, s] of [[0.7, 0.5], [-0.45, 0.36]]) g.add(new THREE.Mesh(new THREE.BoxGeometry(s, 0.02, 0.24).rotateZ(a).translate(0, 0, z), dark));
  return g;
}

// Nose points down -z. `glow` is an optional texture for engine light; without it (tests, no DOM) the airframe is still complete.
export function buildAircraftGroup(aircraft, { hostile = false, glow = null } = {}) {
  const g = new THREE.Group(); g.name = `aircraft-${aircraft.id}`;
  const piston = aircraft.era === "ww2", future = aircraft.era === "future", root = piston ? 0.2 : 0.13;
  // modern hostiles are painted dark; 1940s aircraft keep their own colours and are told apart by the HUD and a red rim
  const c = hostile && !aircraft.era ? HOSTILE_HULL[aircraft.id % 4] : aircraft.color.map((v) => v * (CAMO_OF[aircraft.id] ? 0.55 : 1)), camo = CAMO_OF[aircraft.id], belly = BELLY_OF(aircraft);
  const tail = Math.max(...aircraft.body.map((p) => p[1]));
  const look = { uCamo: { value: new THREE.Vector3(...(camo || [0, 0, 0])) }, uCamoK: { value: camo ? 1 : 0 }, uBelly: { value: new THREE.Vector3(...(belly || [0, 0, 0])) }, uBellyK: { value: belly ? 1 : 0 }, uTail: { value: piston ? tail + 9 : tail } };
  const skin = paintMaterial(lin(c[0], c[1], c[2]), { metalness: piston ? 0.2 : 0.5, roughness: piston ? 0.6 : 0.42 }, look);
  const skin2 = paintMaterial(lin(c[0] * 0.8, c[1] * 0.8, c[2] * 0.82), { metalness: piston ? 0.2 : 0.42, roughness: piston ? 0.62 : 0.48 }, look);
  const glass = new THREE.MeshStandardMaterial({ color: piston ? lin(0.06, 0.09, 0.1) : lin(0.24, 0.15, 0.04), metalness: 0.95, roughness: 0.06 });
  const dark = new THREE.MeshStandardMaterial({ color: lin(0.03, 0.03, 0.035), metalness: 0.4, roughness: 0.6 });
  const metal = new THREE.MeshStandardMaterial({ color: lin(0.22, 0.2, 0.18), metalness: 0.9, roughness: 0.38, side: THREE.DoubleSide });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

  add(loftBody(aircraft, 44, 30), skin);
  for (const s of [1, -1]) {
    add(wingPanel(aircraft.wing, root, s < 0), skin2);
    add(wingPanel(aircraft.stab, root * 0.6, s < 0), skin2);
    if (s < 0 && !aircraft.finX) continue;   // one fin on the centre line, or a pair
    const fin = wingPanel(aircraft.fin.map(([z, y]) => [y, z]), root * 0.7).rotateZ(Math.PI / 2);
    add(fin.rotateZ(-aircraft.cant * s).translate(aircraft.finX * s, 0.15, 0), skin);
  }
  const sh = bodyShape(aircraft), cz = sh.cz, cy = 0.1 + sh.top(cz, widthAt(aircraft.body, cz)) - (piston ? 0.12 : 0.24);
  // canopy: a glossy bubble with a dark frame; piston aircraft get a framed greenhouse
  if (!hostile || !future) {
    add(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(piston ? 0.36 : 0.42, piston ? 0.5 : 0.48, piston ? 1 : 1.35).translate(0, cy, cz), glass);
    for (const [dz, k] of piston ? [[-0.55, 0.84], [-0.1, 1], [0.35, 0.94]] : [[-0.45, 0.94]]) add(new THREE.TorusGeometry((piston ? 0.36 : 0.42) * k, 0.028, 6, 20, Math.PI).scale(1, piston ? 1.39 : 1.14, 1).translate(0, cy, cz + dz), dark);
  } else add(new THREE.SphereGeometry(0.34, 16, 12).translate(0, 0.12, Math.min(...aircraft.body.map((p) => p[1])) + 0.7), new THREE.MeshBasicMaterial({ color: lin(3, 0.3, 0.2) }));   // a drone's eye

  // jet exhausts: petals, a hot throat and a flame
  const throttle = { value: 0.25 }; g.userData.throttle = throttle; g.userData.glows = [];
  for (const [x, z, r] of aircraft.nozzles) {
    add(new THREE.CylinderGeometry(r * 1.08, r * 0.86, 0.75, 20, 1, true).rotateX(-Math.PI / 2).translate(x, 0.1, z + 0.2), metal);
    const throat = add(new THREE.CircleGeometry(r * 0.9, 20).translate(x, 0.1, z + 0.02), new THREE.MeshBasicMaterial({ color: hostile ? lin(1.9, 0.5, 0.15) : lin(0.9, 0.42, 0.2) })); throat.castShadow = false;
    const flame = new THREE.Mesh(flameGeo, flameMaterial(throttle, hostile)); flame.scale.set(r * 0.78, r * 0.78, 1); flame.position.set(x, 0.1, z + 0.35); flame.renderOrder = 4; g.add(flame);
    if (glow) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: hostile ? lin(1.6, 0.45, 0.2) : lin(0.35, 0.45, 0.9), blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set(x, 0.1, z + 0.6); f.scale.setScalar(0.9); g.add(f); g.userData.glows.push(f); }
  }
  // side intakes on the wide-bodied jets
  const shoulder = aircraft.body.find(([x], i) => i > 1 && x >= 1.1);
  if (!piston && shoulder && !hostile) for (const s of [1, -1]) add(new THREE.BoxGeometry(0.36, 0.46, 0.5).rotateY(-0.25 * s).translate((shoulder[0] - 0.2) * s, 0.06, shoulder[1] - 0.02), dark);

  // ailerons: a hinged strip on each wing's trailing edge, swung by roll rate in the render loop
  g.userData.flaps = [];
  for (const s of [1, -1]) {
    const w = aircraft.wing, xs = w.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), len = (x1 - x0) * 0.42, xm = x0 + (x1 - x0) * 0.64;
    const a = edgesAt(w, xm - len / 2)[1], b = edgesAt(w, xm + len / 2)[1], hinge = new THREE.Group(); hinge.position.set(s * xm, 0.01, (a + b) / 2 - 0.12); hinge.rotation.order = "YXZ"; hinge.rotation.y = -Math.atan2(b - a, len) * s;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.32).translate(0, 0, 0.16), skin2); m.castShadow = true; hinge.add(m);
    g.add(hinge); g.userData.flaps.push({ hinge, side: s });
  }
  // propellers: a spinner and three blades that spin, plus a faint disc for the blur
  g.userData.props = [];
  const tipMat = new THREE.MeshBasicMaterial({ color: lin(0.75, 0.5, 0.04) });
  for (const [x, z, r] of aircraft.props || []) {
    add(new THREE.SphereGeometry(0.3, 16, 10).scale(1, 1, 1.7).translate(x, 0.1, z + 0.05), skin2);
    if (aircraft.props.length > 1) add(new THREE.CapsuleGeometry(0.42, 1.9, 6, 14).rotateX(Math.PI / 2).translate(x, 0.05, z + 1.45), skin);   // engine nacelles
    const hub = new THREE.Group(); hub.position.set(x, 0.1, z - 0.15);
    for (let k = 0; k < 3; k++) { const a = (k * Math.PI * 2) / 3; hub.add(new THREE.Mesh(new THREE.BoxGeometry(0.17, r, 0.04).translate(0, r / 2, 0).rotateY(0.35).rotateZ(a), dark), new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.045).translate(0, r - 0.06, 0).rotateY(0.35).rotateZ(a), tipMat)); }
    hub.add(new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: lin(0.12, 0.12, 0.12), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })));
    g.add(hub); g.userData.props.push(hub);
  }
  if (piston) {
    // exhaust stubs along the cowling, gun barrels in the wings, and fixed undercarriage where the type had it
    if (aircraft.props.length === 1) for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const z = -3.6 + k * 0.34; add(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 6).rotateX(1.1).translate((widthAt(aircraft.body, z) + 0.01) * s, 0.28, z), dark); }
    for (const s of [1, -1]) for (const k of [0.32, 0.4]) { const xs = aircraft.wing.map((q) => q[0]), x = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * k; add(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 6).rotateX(Math.PI / 2).translate(x * s, 0, edgesAt(aircraft.wing, x)[0] - 0.15), dark); }
    if (aircraft.id === 7 || aircraft.id === 11) for (const s of [1, -1]) { add(new THREE.BoxGeometry(0.16, 0.9, 0.5).translate(1.7 * s, -0.5, -0.6), skin2); add(new THREE.SphereGeometry(0.32, 12, 8).scale(0.6, 0.9, 1.5).translate(1.7 * s, -1, -0.6), skin); }
  }
  // stores: missiles on the wing pylons, or a bomb on the centre line; the renderer hides the ones already used
  g.userData.stores = [];
  if (!hostile) {
    const xs = aircraft.wing.map((q) => q[0]), x0 = Math.min(...xs), span = Math.max(...xs) - x0;
    if (aircraft.bombs) { const b = add(new THREE.CapsuleGeometry(0.24, 1.1, 6, 12).rotateX(Math.PI / 2).translate(0, -0.95, -0.4), new THREE.MeshStandardMaterial({ color: lin(0.09, 0.1, 0.07), roughness: 0.6 })); g.userData.stores.push(b); }
    else if (!piston && aircraft.era !== "korea") for (let k = 0; k < (aircraft.missiles ?? 4); k++) {
      const s = k % 2 ? -1 : 1, x = x0 + span * (k < 2 ? 0.66 : 0.34), m = buildMissileMesh(); m.position.set(x * s, -0.24, edgesAt(aircraft.wing, x)[0] + 0.55); g.add(m); g.userData.stores.push(m);
    }
  }
  // navigation lights: red to port, green to starboard
  if (glow && !hostile) for (const s of [1, -1]) { const x = Math.max(...aircraft.wing.map((q) => q[0])), f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: s > 0 ? lin(0.1, 1.4, 0.4) : lin(2, 0.12, 0.1), blending: THREE.AdditiveBlending, depthWrite: false })); f.scale.setScalar(0.32); f.position.set(x * s, 0.03, edgesAt(aircraft.wing, x - 0.02)[0] + 0.2); g.add(f); }
  // a red rim light under hostiles so they read against sea and sky
  if (hostile) {
    const rim = new THREE.Mesh(new THREE.ShapeGeometry([shapeOf(fullOutline(aircraft.body)), shapeOf(aircraft.wing), shapeOf(mirrorOutline(aircraft.wing))]).rotateX(Math.PI / 2).scale(1.1, 1, 1.05),
      new THREE.MeshBasicMaterial({ color: lin(1.7, 0.2, 0.2), transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    rim.position.y = -0.45; g.add(rim);
  }
  addMarkings(g, aircraft, root);
  g.userData.paint = { skin, skin2, base: c, look, camoK: camo ? 1 : 0, bellyK: belly ? 1 : 0 };
  g.rotation.order = "YXZ"; g.scale.setScalar(1.5);
  return g;
}
