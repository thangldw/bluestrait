import * as THREE from "three";
import { CFG } from "./config.js";
import { AIRCRAFT, fullOutline } from "./aircraft.js";
import { buildAircraftGroup, buildMissileMesh, shapeOf } from "./airframe.js";
import { MAX_THREATS } from "./combat.js";
import { QUALITY } from "./quality.js";
import { MAX_BULLETS, MAX_MISSILES } from "./model.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);

import { hash2, LONDON, terrainHeight, TERRAIN_PEAK, theatre as currentTheatre, thamesZ } from "./terrain.js";
export { terrainHeight, TERRAIN_PEAK, buildAircraftGroup };

// ---------- ships ----------
const slab = (pts, th, bevel) => new THREE.ExtrudeGeometry(shapeOf(pts), { depth: th, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, th / 2, 0);
// One tree of a kind. Crowns are clumps with ball-like normals, so they shade softly, and are darker underneath (vertex colours).
function treeGeometry(kind) {
  const pos = [], nor = [], col = [], push = (p, n, c) => { pos.push(...p); nor.push(...n); col.push(c, c, c); };
  const lump = (geo, cx, cy, cz, lo, hi) => { const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), l = Math.hypot(x, y, z) || 1; push([x + cx, y + cy, z + cz], [x / l, y / l * 0.8 + 0.25, z / l], 0.5 + 0.75 * clamp((y + cy - lo) / (hi - lo), 0, 1)); } };
  if (kind === "palm") {
    for (let k = 0; k < 9; k++) {   // fronds: two quads that arch out and droop, folded along the middle
      const a = k * 0.698 + (k % 2) * 0.2, c = Math.cos(a), s = Math.sin(a), len = 4.6 + (k % 3) * 0.7, at = (r, y, w) => [c * r - s * w, 9 + y, s * r + c * w], up = [c * 0.35, 0.94, s * 0.35];
      const ring = [[0.2, 0.1, 0.25], [len * 0.55, 1.1 - (k % 3) * 0.35, 0.95], [len, -1.1 - (k % 3) * 0.6, 0.12]];
      for (let j = 0; j < 2; j++) for (const w of [-1, 1]) { const [r0, y0, w0] = ring[j], [r1, y1, w1] = ring[j + 1], m0 = at(r0, y0, 0), m1 = at(r1, y1, 0), e0 = at(r0, y0 - 0.3, w0 * w), e1 = at(r1, y1 - 0.3, w1 * w), b = 0.75 + j * 0.45; for (const q of [m0, e0, m1, m1, e0, e1]) push(q, up, b); }
    }
  } else if (kind === "broad") {
    const ico = (r, sy) => new THREE.IcosahedronGeometry(r, 0).rotateY(r).scale(1, sy, 1);
    lump(ico(3.7, 0.85), 0, 6.2, 0, 3, 10.5); lump(ico(2.7, 0.9), 2.3, 5.3, 1, 3, 10.5); lump(ico(2.6, 0.9), -1.9, 5.5, -1.6, 3, 10.5); lump(ico(2.3, 0.9), -0.5, 8.4, 0.8, 3, 10.5);
  } else for (let k = 0; k < 3; k++) lump(new THREE.ConeGeometry(3.5 - k * 0.9, 5.4 - k * 0.6, 7, 1, true).rotateY(k), 0, 4.6 + k * 2.9, 0, 2, 13);   // three tiers
  const crown = new THREE.BufferGeometry(); crown.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); crown.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); crown.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const h = kind === "palm" ? 9.2 : 5; return { crown, trunk: new THREE.CylinderGeometry(kind === "palm" ? 0.18 : 0.3, 0.42, h, 5, 1, true).translate(0, h / 2, 0) };
}
// Let a built group cast and receive shadow-map shadows (opaque meshes only).
const shadowy = (g) => { g.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material.blending !== THREE.AdditiveBlending) o.castShadow = o.receiveShadow = true; }); return g; };
// A low-poly hostile patrol ship, bow toward -z, waterline at y = 0.
export function buildShipGroup() {
  const g = new THREE.Group(); g.name = "ship";
  const hull = new THREE.MeshPhongMaterial({ color: lin(0.13, 0.12, 0.13), specular: lin(0.2, 0.2, 0.22), shininess: 30 });
  const deck = new THREE.MeshPhongMaterial({ color: lin(0.24, 0.22, 0.22), shininess: 12 });
  const red = new THREE.MeshBasicMaterial({ color: lin(1.9, 0.25, 0.3), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  add(slab(fullOutline([[0, -10], [1.3, -7], [2.2, -2], [2.2, 6], [1.7, 9], [0, 9]]), 2.4, 0.2), hull).position.y = 0.4;
  add(new THREE.BoxGeometry(2.6, 2.2, 5), deck).position.set(0, 2.6, 1.5);
  add(new THREE.BoxGeometry(1.6, 1.8, 2.2), deck).position.set(0, 4.5, 2.2);
  add(new THREE.CylinderGeometry(0.15, 0.15, 4, 6), deck).position.set(0, 6.4, 2.6);
  const turret = add(new THREE.CylinderGeometry(0.9, 1, 0.8, 10), deck); turret.position.set(0, 2, -5);
  add(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 6).rotateX(Math.PI / 2), deck).position.set(0, 2.2, -6.4);
  add(new THREE.PlaneGeometry(5, 21).rotateX(-Math.PI / 2), red).position.y = 0.3;
  g.rotation.order = "YXZ"; g.scale.setScalar(1.6);
  return shadowy(g);
}

// An aircraft carrier, bow toward -z: a long hull, a flight deck and a small island. `hostile` adds the red waterline glow.
export function buildCarrierGroup({ hostile = true } = {}) {
  const g = new THREE.Group(); g.name = hostile ? "carrier" : "carrier-friendly";
  const hull = new THREE.MeshPhongMaterial({ color: hostile ? lin(0.12, 0.12, 0.13) : lin(0.15, 0.17, 0.2), specular: lin(0.2, 0.2, 0.22), shininess: 30 });
  const deck = new THREE.MeshPhongMaterial({ color: hostile ? lin(0.36, 0.25, 0.14) : lin(0.3, 0.29, 0.26), shininess: 8 });
  const line = new THREE.MeshBasicMaterial({ color: lin(0.85, 0.82, 0.78) });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  add(slab(fullOutline([[0, -26], [2, -22], [4.2, -14], [4.6, 0], [4.4, 16], [3.4, 24], [0, 25]]), 3.6, 0.2), hull).position.y = 0.2;
  add(new THREE.BoxGeometry(8.4, 0.35, 50), deck).position.set(0, 4.3, -0.5);
  add(new THREE.BoxGeometry(0.25, 0.05, 44), line).position.set(0, 4.5, -0.5);
  if (hostile) add(new THREE.CircleGeometry(1.6, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin(1.2, 0.05, 0.05) })).position.set(0, 4.52, -19);
  add(new THREE.BoxGeometry(1.4, 3.2, 4), hull).position.set(hostile ? -4.8 : 4.8, 6.2, -4);
  add(new THREE.CylinderGeometry(0.5, 0.6, 2.2, 8), hull).position.set(hostile ? -5.4 : 5.4, 8.4, -2);
  if (hostile) add(new THREE.PlaneGeometry(11, 55).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin(1.9, 0.25, 0.3), transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })).position.y = 0.3;
  g.rotation.order = "YXZ"; g.scale.setScalar(1.6);
  return shadowy(g);
}
// A small freighter for the Channel convoy.
function buildMerchantGroup() {
  const g = new THREE.Group(), hull = new THREE.MeshPhongMaterial({ color: lin(0.1, 0.1, 0.1), shininess: 20 }), up = new THREE.MeshPhongMaterial({ color: lin(0.45, 0.4, 0.33), shininess: 10 });
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  add(slab(fullOutline([[0, -9], [1.6, -6], [2.2, -1], [2.2, 6], [1.6, 8], [0, 8]]), 2.2, 0.15), hull).position.y = 0.3;
  add(new THREE.BoxGeometry(3, 2.2, 3), up).position.set(0, 3.2, 3.5);
  add(new THREE.CylinderGeometry(0.45, 0.5, 2.4, 8), hull).position.set(0, 5, 3.5);
  add(new THREE.CylinderGeometry(0.1, 0.1, 6, 5), up).position.set(0, 5, -4);
  g.rotation.order = "YXZ"; g.scale.setScalar(1.6);
  return shadowy(g);
}

function pose(mesh, o, bank) { mesh.position.set(o.x, o.y, o.z); mesh.rotation.set(Math.asin(clamp(o.fy, -1, 1)), -Math.atan2(o.fx, -o.fz), -bank); }

// ---------- shaders ----------
// Built-in materials (aircraft, ships, buildings, trees) fade into the same haze as the land and sea, which have their own shaders.
THREE.ShaderChunk.fog_fragment = "#ifdef USE_FOG\n gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-vFogDepth*fogDensity));\n#endif";
const NOISE = `
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
  uniform float uTime, uNight, uAurora; uniform vec3 SUN, HAZE, uZenith, uSunCol, uAmb;
  vec3 hazed(vec3 c,float d){ return mix(c,HAZE,1.-exp(-d*.00013)); }
  // sky colour in a direction: shared by the sky dome, the sea's reflections and the aircraft's environment map
  vec3 skyCol(vec3 d){ float h=d.y,m=dot(d,SUN);
    vec3 c=mix(HAZE,uZenith,pow(clamp(h,0.,1.),.42))+uSunCol*(pow(max(m,0.),10.)*.13+pow(max(m,0.),2.)*.035);
    return h<0.?mix(HAZE,HAZE*.3,smoothstep(0.,-.35,h)):c; }
  // height fog: thicker low down, warmer toward the sun
  vec3 fogged(vec3 c,vec3 wp){ vec3 r=wp-cameraPosition; float d=length(r), hm=max(0.,(cameraPosition.y+wp.y)*.5);
    float f=1.-exp(-d*.00014*(.3+.7*exp(-hm*.004)));
    return mix(c,HAZE+uSunCol*pow(max(dot(r/max(d,1.),SUN),0.),8.)*.17,f); }`;
const QUAD_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
// terrain grid: about 14 world units between samples (27 before the historical theatres); the shaders add finer detail
const MAP_HALF = 4600, MAP_RES = 640;
// Land and sea colours per theatre (linear RGB). field: patchwork cell size (0 = none); woods: patchy woods instead of
// woods by height; snow: snow on flat ground (0-1); snowLine: height where peaks turn white.
const C = (r, g, b) => new THREE.Vector3(r, g, b);
const BASE_STYLE = { sand: C(0.5, 0.45, 0.33), grass: C(0.13, 0.24, 0.1), forest: C(0.045, 0.12, 0.065), rock: C(0.3, 0.29, 0.27), hedge: C(0.06, 0.12, 0.05),
  field: 0, woods: 0, snow: 0, snowLine: 999, shallow: C(0.04, 0.27, 0.3), deep: C(0.008, 0.05, 0.115) };
// Times of day: light direction, colours (linear), and how bright the aircraft lights and the final image are.
const TIMES = {
  day: { sun: [-0.4472, 0.4969, -0.7354], haze: [0.36, 0.52, 0.76], zenith: [0.05, 0.17, 0.46], sunCol: [1.35, 1.28, 1.16], amb: [0.82, 0.9, 1.12], hemiSky: [0.6, 0.76, 1], hemiGround: [0.1, 0.22, 0.32], hemi: 1, light: 2.2, shadow: 1, exposure: 1 },
  dawn: { sun: [0.85, 0.16, -0.5], haze: [0.62, 0.52, 0.55], zenith: [0.12, 0.2, 0.42], sunCol: [1.5, 0.95, 0.55], amb: [0.7, 0.72, 0.95], hemiSky: [0.55, 0.55, 0.75], hemiGround: [0.12, 0.12, 0.18], hemi: 0.8, light: 2, shadow: 0.7, exposure: 1 },
  dusk: { sun: [-0.85, 0.12, 0.5], haze: [0.5, 0.32, 0.27], zenith: [0.07, 0.08, 0.24], sunCol: [1.45, 0.7, 0.35], amb: [0.5, 0.48, 0.72], hemiSky: [0.5, 0.4, 0.55], hemiGround: [0.1, 0.08, 0.12], hemi: 0.7, light: 1.8, shadow: 0.6, exposure: 1 },
  night: { sun: [0.3, 0.55, -0.6], haze: [0.012, 0.018, 0.04], zenith: [0.002, 0.004, 0.016], sunCol: [0.13, 0.17, 0.27], amb: [0.05, 0.068, 0.13], hemiSky: [0.09, 0.12, 0.22], hemiGround: [0.015, 0.02, 0.04], hemi: 1, light: 1, shadow: 0.15, exposure: 1, night: true },
};
const THEATRE_STYLE = {
  strait: {},
  pacific: { sand: C(0.82, 0.77, 0.62), grass: C(0.38, 0.44, 0.2), forest: C(0.3, 0.38, 0.16), rock: C(0.6, 0.58, 0.5), shallow: C(0.05, 0.42, 0.42) },
  channel: { sand: C(0.45, 0.42, 0.22), grass: C(0.2, 0.3, 0.11), forest: C(0.045, 0.1, 0.045), rock: C(0.86, 0.86, 0.8), field: 34, woods: 1, shallow: C(0.09, 0.22, 0.2), deep: C(0.02, 0.07, 0.09) },
  oahu: { sand: C(0.78, 0.7, 0.52), grass: C(0.22, 0.36, 0.1), forest: C(0.05, 0.16, 0.05), rock: C(0.32, 0.24, 0.2), shallow: C(0.04, 0.36, 0.4) },
  seto: { sand: C(0.55, 0.5, 0.4), grass: C(0.16, 0.26, 0.1), forest: C(0.04, 0.1, 0.05), rock: C(0.35, 0.33, 0.3), shallow: C(0.05, 0.24, 0.26) },
  lowlands: { sand: C(0.4, 0.38, 0.32), grass: C(0.3, 0.32, 0.2), forest: C(0.05, 0.08, 0.06), rock: C(0.4, 0.4, 0.4), field: 40, woods: 1, snow: 0.75, hedge: C(0.1, 0.11, 0.1), shallow: C(0.05, 0.12, 0.12), deep: C(0.02, 0.05, 0.06) },
  yalu: { sand: C(0.45, 0.4, 0.3), grass: C(0.3, 0.27, 0.16), forest: C(0.1, 0.13, 0.08), rock: C(0.34, 0.32, 0.3), snowLine: 42, shallow: C(0.06, 0.18, 0.2) },
  delta: { sand: C(0.38, 0.33, 0.22), grass: C(0.2, 0.36, 0.1), forest: C(0.06, 0.16, 0.06), rock: C(0.42, 0.42, 0.38), field: 22, hedge: C(0.3, 0.27, 0.18), shallow: C(0.18, 0.2, 0.12), deep: C(0.04, 0.08, 0.08) },
  arctic: { sand: C(0.7, 0.76, 0.84), grass: C(0.78, 0.84, 0.92), forest: C(0.62, 0.72, 0.85), rock: C(0.45, 0.6, 0.75), snow: 1, shallow: C(0.02, 0.06, 0.1), deep: C(0.005, 0.02, 0.05) },
  megacity: { sand: C(0.08, 0.08, 0.1), grass: C(0.1, 0.1, 0.13), forest: C(0.12, 0.1, 0.16), rock: C(0.1, 0.1, 0.12), field: 30, hedge: C(0.3, 1.6, 2.2), shallow: C(0.02, 0.15, 0.22), deep: C(0.01, 0.03, 0.08) },
};

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let quality = QUALITY.high;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // the final pass does its own tone map and gamma
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.6, 16000);
  camera.rotation.order = "YXZ";
  scene.fog = new THREE.FogExp2(0xffffff, 0.00012);
  const addToScene = scene.add.bind(scene);   // glows add light, so haze must not brighten them
  scene.add = (...objects) => { for (const root of objects) root.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.blending === THREE.AdditiveBlending) m.fog = false; }); return addToScene(...objects); };
  const U = { uTime: { value: 0 }, uDepth: { value: null } };
  for (const [k, v] of Object.entries(BASE_STYLE)) U[`u${k[0].toUpperCase()}${k.slice(1)}`] = { value: v instanceof THREE.Vector3 ? v.clone() : v };
  const applyStyle = (id) => { for (const [k, v] of Object.entries({ ...BASE_STYLE, ...THEATRE_STYLE[id] })) { const u = U[`u${k[0].toUpperCase()}${k.slice(1)}`]; if (v instanceof THREE.Vector3) u.value.copy(v); else u.value = v; } };
  let smokeMat = null;
  const hemi = new THREE.HemisphereLight(lin(0.6, 0.76, 1), lin(0.1, 0.22, 0.32), 1.0); scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(lin(1, 0.95, 0.85), 2.2); scene.add(sunLight); scene.add(sunLight.target);
  // shadow maps (High and Ultra): a box around the camera, following it
  Object.assign(sunLight.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 10, far: 1600 }); sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.6;
  const sunDir = new THREE.Vector3(); let shadowK = 1, builtTime = null, refreshEnv = () => {};
  for (const k of ["SUN", "HAZE", "uZenith", "uSunCol", "uAmb"]) U[k] = { value: new THREE.Vector3() };
  U.uNight = { value: 0 }; U.uAurora = { value: 0 };
  function setTime(id) {
    const t = TIMES[id] || TIMES.day; builtTime = id;
    sunDir.set(...t.sun).normalize(); U.SUN.value.copy(sunDir); U.HAZE.value.set(...t.haze); scene.fog.color.copy(lin(...t.haze)); U.uZenith.value.set(...t.zenith); U.uSunCol.value.set(...t.sunCol); U.uAmb.value.set(...t.amb);
    U.uNight.value = t.night ? 1 : 0; shadowK = t.shadow;
    hemi.color.copy(lin(...t.hemiSky)); hemi.groundColor.copy(lin(...t.hemiGround)); hemi.intensity = t.hemi;
    sunLight.color.copy(lin(...t.sunCol.map((v) => v / Math.max(...t.sunCol)))); sunLight.intensity = t.light;
    finalExposure = t.exposure; refreshEnv(); showNight();
  }
  let finalExposure = 1;
  // city lights and searchlights come on at dusk and at night
  const showNight = () => { const on = builtTime === "night" || builtTime === "dusk"; uLit.value = builtTime === "night" ? 1 : on ? 0.75 : builtTime === "dawn" ? 0.3 : 0; for (const g of Object.values(landmarks)) g.traverse((o) => { if (o.userData.night) o.visible = on; }); };

  const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: "varying vec3 vD;void main(){vD=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}",
    fragmentShader: NOISE + `varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float h=d.y, m=dot(d,SUN);
        vec3 c=skyCol(d)+uSunCol*(2.2*smoothstep(.9993,.9998,m)+.6*pow(max(m,0.),400.))*(1.-.7*uNight);
        // night: stars, and over the polar ice an aurora
        vec2 sc=floor(d.xz/(abs(d.y)+.35)*260.); c+=vec3(.9,.95,1.)*step(.9975,h21(sc))*uNight*smoothstep(.0,.25,h)*(.5+.5*sin(uTime*2.+h21(sc+3.)*40.));
        float ab=sin(d.x*6.+fbm(d.xz*3.+uTime*.03)*5.)*.5+.5; c+=vec3(.15,1.,.55)*uAurora*uNight*smoothstep(.12,.35,h)*smoothstep(.75,.2,h)*pow(ab,6.)*fbm(vec2(d.x*20.,uTime*.1))*1.6;
        #ifndef LITE
        vec2 cp=d.xz/(max(h,0.)+.16)*1.1; float ci=fbm(cp*1.4+vec2(uTime*.004,0.))+.4*fbm(cp*4.);
        c=mix(c,vec3(.9,.92,.96),smoothstep(.66,1.05,ci)*.3*smoothstep(.02,.3,h));
        #endif
        if(h<0.) c=skyCol(d);
        gl_FragColor=vec4(c,1.); }` }));
  sky.renderOrder = 10;   // after everything solid, at the far plane: only the pixels still empty are shaded
  sky.frustumCulled = false; scene.add(sky);
  // environment map for the PBR aircraft: the same sky, prefiltered for rough and glossy reflections
  try {
    const envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), sky.material); envScene.add(envSky);
    const pmrem = new THREE.PMREMGenerator(renderer);
    // re-captured whenever the time of day changes, so reflections match the sky
    refreshEnv = () => { const old = scene.environment; scene.environment = pmrem.fromScene(envScene, 0, 0.1, 200).texture; scene.environmentIntensity = 0.6; old?.dispose(); };
  } catch { /* no WebGL (tests): aircraft fall back to direct light */ }

  // heights sampled per theatre: they displace the land mesh and tell the water how deep it is
  const heights = new Float32Array(MAP_RES * MAP_RES);
  const depthTex = new THREE.DataTexture(heights, MAP_RES, MAP_RES, THREE.RedFormat, THREE.FloatType);
  depthTex.minFilter = depthTex.magFilter = THREE.LinearFilter; U.uDepth.value = depthTex;
  const landPos = new THREE.BufferAttribute(new Float32Array(MAP_RES * MAP_RES * 3), 3), landNormal = new THREE.BufferAttribute(new Float32Array(MAP_RES * MAP_RES * 3), 3), cellSize = MAP_HALF * 2 / (MAP_RES - 1);
  for (let j = 0; j < MAP_RES; j++) for (let i = 0; i < MAP_RES; i++) landPos.setXYZ(j * MAP_RES + i, i * cellSize - MAP_HALF, 0, j * cellSize - MAP_HALF);
  let builtTheatre = null;
  const landmarks = {};   // theatre id -> group of buildings, masts and friendly ships
  function buildTheatre(id) {
    builtTheatre = id; applyStyle(id); U.uAurora.value = id === "arctic" ? 1 : 0;
    if (!landmarks[id]) buildLandmarks(id);
    for (let j = 0; j < MAP_RES; j++) for (let i = 0; i < MAP_RES; i++) heights[j * MAP_RES + i] = terrainHeight((i / (MAP_RES - 1) * 2 - 1) * MAP_HALF, (j / (MAP_RES - 1) * 2 - 1) * MAP_HALF);
    depthTex.needsUpdate = true;
    const H = (i, j) => Math.max(-8, heights[Math.min(MAP_RES - 1, Math.max(0, j)) * MAP_RES + Math.min(MAP_RES - 1, Math.max(0, i))]);
    for (let j = 0; j < MAP_RES; j++) for (let i = 0; i < MAP_RES; i++) {
      const k = j * MAP_RES + i, nx = H(i - 1, j) - H(i + 1, j), nz = H(i, j - 1) - H(i, j + 1), l = Math.hypot(nx, 2 * cellSize, nz);
      landPos.array[k * 3 + 1] = H(i, j); landNormal.array[k * 3] = nx / l; landNormal.array[k * 3 + 1] = 2 * cellSize / l; landNormal.array[k * 3 + 2] = nz / l;
    }
    landPos.needsUpdate = landNormal.needsUpdate = true; fitTiles();
    for (const [key, grp] of Object.entries(landmarks)) grp.visible = key === id;
  }
  const landMat = new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: "varying vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
    fragmentShader: NOISE + `uniform vec3 uSand,uGrass,uForest,uRock,uHedge; uniform float uField,uWoods,uSnow,uSnowLine; varying vec3 vW,vN;
      float bumpH(vec2 p){ return vn(p*.21)+.45*vn(p*.63)+.2*vn(p*1.9); }
      void main(){ vec3 n=normalize(vN); float h=vW.y, tex=vn(vW.xz*.13)*.5+vn(vW.xz*.4)*.5, fine=vn(vW.xz*1.7)*.5+vn(vW.xz*4.1)*.5, slope=1.-n.y;
        // finer relief than the mesh: bump the normal with small-scale noise, fading out with distance
        float dist=length(cameraPosition-vW), bl=smoothstep(1800.,150.,dist)*(.5+smoothstep(1.,8.,h)), b0=bumpH(vW.xz);
        #ifdef LITE
        vec3 ln=n;
        #else
        vec3 ln=normalize(n+vec3(b0-bumpH(vW.xz+vec2(.8,0.)),0.,b0-bumpH(vW.xz+vec2(0.,.8)))*.9*bl);
        #endif
        // one shading model for every theatre, driven by THEATRE_STYLE: shore -> grass or fields -> woods -> rock, then snow
        // broad patches of drier and lusher ground keep large areas from looking like one lawn
        float macro=vn(vW.xz*.0042)*.6+vn(vW.xz*.015+4.)*.4, dry=smoothstep(.45,.8,macro), wet=smoothstep(1.6,.3,h);
        vec3 grass=mix(uGrass*mix(.62,1.,smoothstep(.15,.5,macro)),mix(uGrass,uSand,.42)*.9,dry*(1.-uSnow));
        vec3 c=mix(uSand*(1.-.45*wet),grass,smoothstep(1.2,4.,h+tex*2.));
        if(uField>0.){
          vec2 q=vW.xz/uField+vec2(vn(vW.xz*.013)*.7,vn(vW.xz*.013+9.)*.7), cell=floor(q), f=fract(q);
          float k=h21(cell); vec3 field=mix(grass,uSand,smoothstep(.45,.9,k))*(.72+.45*h21(cell+7.))*(.88+.24*fine);
          float hedge=smoothstep(.035,0.,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
          c=mix(c,mix(field,uHedge,hedge*.8),smoothstep(.4,2.,h));
        }
        float woods=uWoods>0.?smoothstep(.7,.8,vn(vW.xz*.009)+tex*.12)*uWoods:max(smoothstep(6.,14.,h+tex*5.)*.85*smoothstep(.2,.5,macro+.12),smoothstep(.52,.68,vn(vW.xz*.011+2.)+tex*.12)*smoothstep(3.,6.,h)*.7*(1.-uSnow));
        c=mix(c,uForest*(.8+.4*fine),woods);
        c=mix(c,uRock*(.85+.2*fine),max(smoothstep(30.,44.,h+tex*6.),smoothstep(.3,.55,slope)*smoothstep(3.,9.,h)));
        c*=.9+.2*fine;
        c=mix(c,vec3(.9,.93,.97)*(.92+.1*fine),max(uSnow*smoothstep(.6,.3,slope),smoothstep(uSnowLine,uSnowLine+8.,h+tex*6.)));
        #ifdef LITE
        float cloud=0.;
        #else
        float cloud=smoothstep(.56,.74,fbm(vW.xz*.0011+vec2(uTime*.006,uTime*.002)));   // drifting cloud shadows
        #endif
        float sun=max(dot(ln,SUN),0.)*(1.-.55*cloud), ao=.78+.22*smoothstep(-.3,.3,b0-1.);
        c*=((.3+.1*ln.y)*uAmb+sun*uSunCol)*ao*(.88+.24*tex)*1.05;
        gl_FragColor=vec4(fogged(c,vW),1.); }` });
  // The land is cut into tiles that share one set of vertices: tiles out of view, or wholly under the sea, are not drawn.
  const TILES = 12, landTiles = [], edge = (t) => Math.min(MAP_RES - 1, Math.round(t * (MAP_RES - 1) / TILES / 4) * 4);
  for (let k = 0; k < TILES * TILES; k++) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", landPos); geo.setAttribute("normal", landNormal); geo.boundingSphere = new THREE.Sphere();
    const m = new THREE.Mesh(geo, landMat), i0 = edge(k % TILES), j0 = edge(Math.floor(k / TILES));
    m.userData = { i0, j0, i1: k % TILES === TILES - 1 ? MAP_RES - 1 : edge(k % TILES + 1), j1: k >= TILES * (TILES - 1) ? MAP_RES - 1 : edge(Math.floor(k / TILES) + 1) }; landTiles.push(m); scene.add(m);
  }
  let landStep = 0;
  function meshTiles(step) {   // draw every `step`-th sample
    if (step === landStep) return; landStep = step;
    const stops = (a, b) => { const out = []; for (let i = a; i < b; i += step) out.push(i); out.push(b); return out; };
    for (const m of landTiles) {
      const { i0, j0, i1, j1 } = m.userData, xs = stops(i0, i1), zs = stops(j0, j1), idx = [];
      for (let b = 1; b < zs.length; b++) for (let a = 1; a < xs.length; a++) { const p = zs[b - 1] * MAP_RES + xs[a - 1], q = zs[b - 1] * MAP_RES + xs[a], r = zs[b] * MAP_RES + xs[a - 1], s = zs[b] * MAP_RES + xs[a]; idx.push(p, r, q, r, s, q); }
      if (m.geometry.index) { m.geometry.dispose(); } m.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    }
  }
  function fitTiles() {
    for (const m of landTiles) {
      const { i0, j0, i1, j1 } = m.userData; let lo = Infinity, hi = -Infinity;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = landPos.array[(j * MAP_RES + i) * 3 + 1]; if (h < lo) lo = h; if (h > hi) hi = h; }
      const w = (i1 - i0) * cellSize / 2, d = (j1 - j0) * cellSize / 2;
      m.visible = hi > -3.5;   // the deepest wave trough is about 2 down
      m.geometry.boundingSphere.center.set(i0 * cellSize - MAP_HALF + w, (lo + hi) / 2, j0 * cellSize - MAP_HALF + d); m.geometry.boundingSphere.radius = Math.hypot(w, d, (hi - lo) / 2);
    }
  }
  meshTiles(quality.land);
  // The sea is a radial grid that follows the camera: fine rings close by (for a real rolling swell), coarse ones out to 13 km.
  const seaGeo = (() => {
    const RINGS = 90, SEG = 96, pos = [0, 0, 0], idx = [];
    for (let r = 1; r <= RINGS; r++) { const rad = r === RINGS ? 13000 : 6 * (Math.pow(1.085, r) - 1); for (let k = 0; k < SEG; k++) { const a = (k / SEG) * Math.PI * 2; pos.push(Math.cos(a) * rad, 0, Math.sin(a) * rad); } }
    for (let k = 0; k < SEG; k++) idx.push(0, 1 + ((k + 1) % SEG), 1 + k);
    for (let r = 1; r < RINGS; r++) for (let k = 0; k < SEG; k++) { const a = 1 + (r - 1) * SEG + k, b = 1 + (r - 1) * SEG + ((k + 1) % SEG), c = a + SEG, d = b + SEG; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  })();
  const sea = new THREE.Mesh(seaGeo, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `uniform float uTime; uniform sampler2D uDepth; varying vec3 vW;
      void main(){ vec3 w=(modelMatrix*vec4(position,1.)).xyz; vec2 uv=w.xz/${(MAP_HALF * 2).toFixed(1)}+.5;
        float bed=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?-60.:texture2D(uDepth,uv).r;
        // two long swells and a chop, calmer in shallow water and flattened far away
        float amp=smoothstep(-1.,-14.,bed)*smoothstep(2600.,300.,length(w.xz-cameraPosition.xz));
        w.y+=amp*(1.1*sin(dot(w.xz,vec2(.012,.007))+uTime*.9)+.7*sin(dot(w.xz,vec2(-.006,.017))+uTime*1.3)+.25*sin(dot(w.xz,vec2(.05,.04))+uTime*2.2));
        vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: NOISE + `uniform sampler2D uDepth; uniform vec3 uShallow,uDeep; varying vec3 vW;
      void main(){ float dist=length(cameraPosition-vW), lod=smoothstep(4200.,500.,dist), t=uTime; vec2 uv=vW.xz/${(MAP_HALF * 2).toFixed(1)}+.5;
        float bed=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?-60.:texture2D(uDepth,uv).r, depth=clamp(-bed/18.,0.,1.);
        vec3 V=normalize(cameraPosition-vW); vec2 q=vW.xz*.035;
        #ifdef LITE
        // two noise lookups instead of eight
        float a=vn(q+vec2(t*.6,t*.3))*1.5, b=vn(q*1.7+vec2(5.2-t*.4,1.3+t*.5))*1.5, r1=.5, r3=.5;
        vec3 wn=normalize(vec3((a-.75)*.2*lod,1.,(b-.75)*.2*lod));
        #else
        float a=vn(q+vec2(t*.6,t*.3))+.5*vn(q*2.3-vec2(t*.5,t*.8)), b=vn(q+vec2(5.2-t*.4,1.3+t*.5))+.5*vn(q*2.3+vec2(t*.7,3.1));
        // finer ripples close by break the sun into glitter instead of blobs
        float near=smoothstep(1500.,80.,dist), r1=vn(q*7.+vec2(t*1.1,-t*.7)), r2=vn(q*7.+vec2(9.-t*.9,4.+t)), r3=vn(q*19.+t*1.6), r4=vn(q*19.+vec2(3.1,8.)-t*1.4);
        vec3 wn=normalize(vec3((a-.75)*.2*lod+((r1-.5)*.34+(r3-.5)*.3)*near,1.,(b-.75)*.2*lod+((r2-.5)*.34+(r4-.5)*.3)*near));
        #endif
        vec3 L=(uSunCol*.7+uAmb*.4)/1.31;   // 1 by day, dim at dusk and night
        float wind=vn(vW.xz*.0011+t*.01)*.65+vn(vW.xz*.0037)*.35;   // slicks and gusts seen from above
        vec3 c=mix(uShallow,uDeep,pow(depth,.5))*(.9+.15*a)*(.72+.56*wind)*L;
        c=mix(c,skyCol(reflect(-V,wn))*.85,(.02+.98*pow(1.-max(dot(wn,V),0.),5.))*.65);
        c=mix(c,vec3(.85,.9,.92)*L,smoothstep(1.42,1.6,a+.2*r1+.16*r3)*lod*(.08+.26*smoothstep(.4,.75,wind))*depth);   // whitecaps, more of them in the gusts, on open water
        #ifdef LITE
        c+=uSunCol*pow(max(dot(reflect(-V,wn),SUN),0.),60.)*.28;   // a soft sheen: glitter needs the fine ripples
        #else
        c+=uSunCol*2.*(pow(max(dot(reflect(-V,wn),SUN),0.),380.)*.5+pow(max(dot(reflect(-V,wn),SUN),0.),40.)*.09);
        #endif
        float surf=bed<-4.5?0.:smoothstep(4.5,0.,-bed)*(.5+.5*sin(bed*1.6-t*2.5+vn(vW.xz*.06)*6.));
        c=mix(c,vec3(.7,.8,.82)*L,clamp(surf,0.,1.)*.75);
        gl_FragColor=vec4(fogged(c,vW),1.); }` }));
  sea.frustumCulled = false; scene.add(sea);

  // ---------- landmarks: what each theatre's missions defend or attack, built the first time the theatre is shown ----------
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  // a house: walls up to two thirds of the height, then a pitched roof
  const house = (() => {
    const e = 0.66, v = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5], [-0.5, e, -0.5], [0.5, e, -0.5], [0.5, e, 0.5], [-0.5, e, 0.5], [0, 1, -0.5], [0, 1, 0.5]];
    const f = [[0, 4, 5], [0, 5, 1], [1, 5, 6], [1, 6, 2], [2, 6, 7], [2, 7, 3], [3, 7, 4], [3, 4, 0], [4, 8, 5], [6, 9, 7], [5, 8, 9], [5, 9, 6], [4, 7, 9], [4, 9, 8]];
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(f.flat().flatMap((i) => v[i]), 3)); geo.computeVertexNormals(); return geo;
  })();
  const instanced = (items, mat, geo = box) => {   // items: [x, z, w, d, h, r, g, b, yaw]
    const m = new THREE.InstancedMesh(geo, mat, items.length), o = new THREE.Object3D(), col = new THREE.Color();
    items.forEach(([x, z, w, d, h, r, g, b, yaw = 0], i) => { o.position.set(x, Math.max(0, terrainHeight(x, z)) - 0.5, z); o.rotation.set(0, yaw, 0); o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.setRGB(r, g, b, THREE.LinearSRGBColorSpace)); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
  };
  // Walls with rows of windows sized in world units: dark glass by day, some of them lit after dark. The pattern fades out before it can shimmer.
  const uLit = { value: 0 };
  const walls = (city) => { const m = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: city ? 40 : 6 });
    m.onBeforeCompile = (sh) => { sh.uniforms.uLit = uLit;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLp,vLn;varying float vId;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vLp=position*sc; vLn=normal; vId=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);
        #endif`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vLp,vLn; varying float vId; uniform float uLit;
        float wh(vec2 p){p=fract(p*vec2(123.34,456.21)+vId);p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        if(vLn.y>.3) diffuseColor.rgb*=${city ? "vec3(.8)" : "vec3(.62,.5,.46)"};
        else if(vLn.y>-.3){ vec2 q=vec2(abs(vLn.x)>.5?vLp.z:vLp.x,vLp.y)/${city ? "vec2(1.5,1.9)" : "vec2(1.7,2.1)"}, id=floor(q), f=fract(q);
          float px=max(fwidth(q.x),fwidth(q.y)), keep=smoothstep(.55,.18,px), win=${city ? "step(.12,f.x)*step(f.x,.88)*step(.2,f.y)*step(f.y,.8)" : "step(.3,f.x)*step(f.x,.7)*step(.3,f.y)*step(f.y,.75)"};
          win=mix(${city ? ".45" : ".18"},win,keep); float on=mix(.35,step(${city ? ".52" : ".6"},wh(id)),keep), tint=wh(id+17.);
          diffuseColor.rgb=mix(diffuseColor.rgb,${city ? "vec3(.05,.08,.12)" : "diffuseColor.rgb*.3"},win*.8);
          totalEmissiveRadiance+=win*on*uLit*${city ? "mix(vec3(.25,.7,1.1),mix(vec3(1.3,.75,.35),vec3(1.1,.3,.9),step(.8,tint)),step(.55,tint))*.95" : "vec3(1.5,.85,.32)*(.5+tint)"}; }`); };
    m.customProgramCacheKey = () => `walls-${city}`; return m; };
  const stone = walls(false), glassWalls = walls(true);
  const flat = (x, z, w, d, yaw, col) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: lin(...col) })); m.position.set(x, Math.max(0, terrainHeight(x, z)) + 0.35, z); m.rotation.y = yaw; return m; };
  function buildLandmarks(id) {
    const g = new THREE.Group(); g.name = `landmarks-${id}`; let seed = 1; const rnd = () => hash2(seed++, 77);
    if (id === "channel") {
      // London: dense terraces and warehouses on both banks of the Thames, thinning out to the suburbs
      const houses = [];
      for (let x = LONDON.x - 520; x <= LONDON.x + 420; x += 13) for (let z = LONDON.z - 330; z <= LONDON.z + 330; z += 13) {
        const jx = x + (rnd() - 0.5) * 6, jz = z + (rnd() - 0.5) * 6, d = Math.hypot((jx - LONDON.x) / 520, (jz - LONDON.z) / 330), river = Math.abs(jz - thamesZ(jx));
        if (terrainHeight(jx, jz) < 0.8 || river < 16 || rnd() > 1.15 - d) continue;
        const dock = river < 60 && jx > LONDON.x - 80, t = rnd(), shade = 0.5 + rnd() * 0.5;
        houses.push(dock ? [jx, jz, 9 + rnd() * 8, 6 + rnd() * 6, 4 + rnd() * 4, 0.2 * shade, 0.17 * shade, 0.14 * shade, 0]
          : [jx, jz, 5 + rnd() * 5, 5 + rnd() * 5, 2.5 + rnd() * (d < 0.3 ? 12 : 5), (t < 0.6 ? 0.36 : 0.42) * shade, (t < 0.6 ? 0.2 : 0.38) * shade, (t < 0.6 ? 0.14 : 0.33) * shade, (rnd() - 0.5) * 0.3]);
      }
      g.add(instanced(houses, stone, house));
      // Chain Home: three tall transmitter masts on the cliffs
      g.add(instanced([0, 1, 2].map((k) => [-540 + k * 40, -330 + k * 6, 1.4, 1.4, 70, 0.5, 0.5, 0.52]).concat([[-500, -300, 10, 6, 4, 0.4, 0.4, 0.36]]), stone));
      // a grass fighter airfield: a pale strip, hangars and dispersal huts
      g.add(flat(600, 500, 26, 240, 0.4, [0.3, 0.38, 0.18]));
      g.add(instanced([[640, 430, 22, 14, 7, 0.32, 0.3, 0.27, 0.4], [665, 452, 22, 14, 7, 0.32, 0.3, 0.27, 0.4], [690, 474, 22, 14, 7, 0.32, 0.3, 0.27, 0.4], [560, 600, 6, 4, 3, 0.3, 0.25, 0.2, 0.4]], stone));
      // the coastal convoy, steaming west
      for (let k = 0; k < 5; k++) { const m = buildMerchantGroup(); m.position.set(300 + (k % 2) * 60 - 120 + k * 50, 0, -1100 + (k % 2 ? 40 : -40)); m.rotation.set(0, Math.PI / 2, 0); g.add(m); }
    } else if (id === "pacific") {
      // Midway: runways on Eastern Island, hangars and fuel tanks on Sand Island; Yorktown with Task Force 17 to the north-east
      g.add(flat(105, 225, 10, 100, 0.5, [0.55, 0.53, 0.48]), flat(105, 225, 10, 90, -0.6, [0.55, 0.53, 0.48]), flat(-80, 255, 9, 120, 1.2, [0.55, 0.53, 0.48]));
      g.add(instanced([[-110, 240, 18, 12, 6, 0.4, 0.4, 0.36], [-60, 270, 14, 10, 5, 0.42, 0.4, 0.36], [-40, 240, 5, 5, 4, 0.6, 0.6, 0.58], [-30, 250, 5, 5, 4, 0.6, 0.6, 0.58], [95, 210, 12, 8, 4, 0.4, 0.4, 0.36]], stone));
      const yorktown = buildCarrierGroup({ hostile: false }); yorktown.position.set(200, 0, 700); yorktown.rotation.set(0, -0.6, 0); g.add(yorktown);
    }
    // generic helpers for the other theatres: a town of boxes, an airfield, ships at anchor
    const town = (cx, cz, rx, rz, step, maxH, tint) => {
      const items = [];
      for (let x = cx - rx; x <= cx + rx; x += step) for (let z = cz - rz; z <= cz + rz; z += step) {
        const jx = x + (rnd() - 0.5) * step * 0.4, jz = z + (rnd() - 0.5) * step * 0.4, d = Math.hypot((jx - cx) / rx, (jz - cz) / rz);
        if (terrainHeight(jx, jz) < 0.8 || rnd() > 1.1 - d) continue;
        const k = 0.5 + rnd() * 0.5, [r, gg, b] = tint(rnd());
        items.push([jx, jz, step * (0.35 + rnd() * 0.35), step * (0.35 + rnd() * 0.35), 2.5 + rnd() * maxH * (1.1 - d), r * k, gg * k, b * k, (rnd() - 0.5) * 0.4]);
      }
      return instanced(items, stone, house);
    };
    const airfield = (x, z, yaw, col = [0.42, 0.42, 0.4]) => { g.add(flat(x, z, 18, 260, yaw, col));
      // runway centre-line dashes and threshold bars
      const dash = []; for (let d = -110; d <= 110; d += 22) dash.push([x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, 1, 9, 0.12, 0.9, 0.9, 0.86, yaw]);
      for (const end of [-124, 124]) for (let w = -6; w <= 6; w += 3) dash.push([x + Math.sin(yaw) * end + Math.cos(yaw) * w, z + Math.cos(yaw) * end - Math.sin(yaw) * w, 1.4, 6, 0.12, 0.9, 0.9, 0.86, yaw]);
      const marks = instanced(dash, new THREE.MeshBasicMaterial({ color: 0xffffff })); marks.castShadow = false; marks.position.y = 0.45; g.add(marks); g.add(instanced([0, 1, 2].map((k) => [x + Math.cos(yaw) * 40 + k * Math.sin(yaw) * 26, z - Math.sin(yaw) * 40 + k * Math.cos(yaw) * 26, 20, 14, 7, 0.34, 0.32, 0.3, yaw]), stone)); };
    const ships = (x, z, n, yaw, gap = 45) => { for (let k = 0; k < n; k++) { const m = buildMerchantGroup(); m.scale.setScalar(2.2); m.position.set(x + Math.cos(yaw) * k * gap, 0, z - Math.sin(yaw) * k * gap); m.rotation.set(0, yaw, 0); g.add(m); } };
    const timber = (t) => (t < 0.5 ? [0.5, 0.42, 0.32] : [0.6, 0.58, 0.54]);
    if (id === "oahu") {
      ships(-60, 620, 7, 0.45, 32);   // Battleship Row along Ford Island
      airfield(300, 900, 0.3); airfield(-100, 100, 1.2, [0.36, 0.4, 0.3]); airfield(-300, -880, 0.2, [0.4, 0.42, 0.32]);
      g.add(town(250, 980, 160, 80, 16, 6, timber));
    } else if (id === "seto") {
      ships(120, 690, 5, 0.2, 50);
      g.add(town(200, 840, 260, 90, 14, 7, (t) => (t < 0.6 ? [0.3, 0.3, 0.32] : [0.5, 0.46, 0.4])));
    } else if (id === "lowlands") {
      airfield(100, 600, 0.6, [0.72, 0.74, 0.76]); airfield(-700, 900, -0.3, [0.72, 0.74, 0.76]);
      g.add(town(-450, 300, 130, 110, 14, 6, (t) => (t < 0.6 ? [0.45, 0.25, 0.18] : [0.6, 0.6, 0.6])), town(500, 1000, 110, 90, 14, 6, () => [0.45, 0.28, 0.2]));
    } else if (id === "yalu") {
      g.add(town(-900, -380, 180, 90, 13, 5, (t) => (t < 0.5 ? [0.4, 0.36, 0.3] : [0.3, 0.3, 0.3])));
      g.add(instanced([0, 1].map((k) => [-640 + k * 22, -560 + 140 * Math.sin(-640 / 520), 6, 260, 4, 0.25, 0.25, 0.25, 0.1]), stone));   // the Yalu bridges
    } else if (id === "delta") {
      g.add(town(-60, 730, 300, 240, 13, 8, (t) => (t < 0.4 ? [0.6, 0.55, 0.42] : t < 0.7 ? [0.55, 0.3, 0.22] : [0.65, 0.65, 0.6])));
      g.add(instanced(Array.from({ length: 14 }, (_, k) => [-300 + (k % 7) * 14 - 40, 450 + Math.floor(k / 7) * 30, 10, 60, 3, 0.25, 0.22, 0.2, 0]), stone));   // Yen Vien rail yard
      airfield(400, 300, 0.2, [0.4, 0.4, 0.36]);
    } else if (id === "arctic") {
      g.add(instanced([[0, 700, 40, 40, 10, 0.5, 0.55, 0.6], [0, 700, 4, 4, 90, 0.7, 0.72, 0.75], [30, 690, 18, 18, 18, 0.4, 0.45, 0.5], [-30, 720, 14, 14, 6, 0.4, 0.45, 0.5]], stone));
      g.add(instanced([[0, 700, 6, 6, 2, 0.4, 2.4, 3]], new THREE.MeshBasicMaterial({ color: 0xffffff })).translateY(90));
    } else if (id === "megacity") {
      const towers = [], neon = [];
      for (let x = -900; x <= 900; x += 30) for (let z = -200; z <= 1600; z += 30) {
        const d = Math.hypot(x, z - 700); if (d > 950 || rnd() > 1.15 - d / 950) continue;
        const h = 8 + rnd() ** 1.6 * 95 * (1.15 - d / 950) + (d < 160 ? 60 : 0), w = 12 + rnd() * 11, hue = rnd();
        if (h > 45) { towers.push([x, z, w * 0.6, w * 0.6, h * 1.28, 0.06, 0.07, 0.09, 0]); neon.push([x, z, w * 0.6 + 0.6, w * 0.6 + 0.6, 0.8, 2.4, 0.5, 0.4, 0]); }   // a slimmer upper section
        towers.push([x, z, w, w, h, 0.06, 0.07, 0.09, 0]);
        neon.push([x, z, w + 0.6, w + 0.6, 0.8, ...(hue < 0.4 ? [0.3, 1.8, 2.6] : hue < 0.7 ? [2.6, 0.4, 1.8] : [2.4, 1.6, 0.3]), 0]);
      }
      g.add(instanced(towers, glassWalls));
      const caps = instanced(neon.map((n, i) => { const t = towers[i]; return [n[0], n[1], n[2], n[3], 0.8, n[5], n[6], n[7], 0]; }), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      // lift each neon band to the top of its tower
      const o = new THREE.Object3D(), mtx = new THREE.Matrix4();
      towers.forEach((t, i) => { caps.getMatrixAt(i, mtx); o.position.setFromMatrixPosition(mtx); o.position.y += t[4] - 1; o.scale.set(t[2] + 0.6, 0.8, t[3] + 0.6); o.rotation.set(0, 0, 0); o.updateMatrix(); caps.setMatrixAt(i, o.matrix); });
      caps.instanceMatrix.needsUpdate = true; g.add(caps);
    }
    // window lights for every building, shown at dusk and at night
    const lightPos = [], lightCol = [], mtx = new THREE.Matrix4(), pp = new THREE.Vector3(), sc = new THREE.Vector3(), q = new THREE.Quaternion();
    g.traverse((o) => {
      if (!o.isInstancedMesh || o.userData.noLights) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, mtx); mtx.decompose(pp, q, sc); if (sc.y < 2.5 || rnd() < 0.35) continue;
        for (let k = 0; k < 2; k++) { const side = rnd() < 0.5 ? -0.5 : 0.5; lightPos.push(pp.x + side * sc.x * (rnd() < 0.5 ? 1 : 0) + (rnd() - 0.5) * sc.x * 0.8, pp.y + sc.y * (0.2 + rnd() * 0.7), pp.z + side * sc.z * 0.9); const w = id === "megacity" ? [0.6, 1.6, 2.4] : [2.6, 1.7, 0.7]; lightCol.push(...w.map((v) => v * (0.5 + rnd()))); }
      }
    });
    if (lightPos.length) {
      const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lightPos, 3)); lg.setAttribute("color", new THREE.Float32BufferAttribute(lightCol, 3));
      const pts = new THREE.Points(lg, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      pts.userData.night = true; pts.frustumCulled = false; g.add(pts);
    }
    // searchlights sweeping the sky over the cities the bombers went for
    const beams = { delta: [[-60, 730], [200, 600], [-300, 480], [120, 860]], channel: [[-700, 1000], [-500, 1150], [-900, 900]] }[id] || [];
    g.userData.beams = beams.map(([x, z], k) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(26, 900, 20, 1, true).translate(0, -450, 0).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: lin(0.5, 0.55, 0.6), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.position.set(x, Math.max(0, terrainHeight(x, z)) + 2, z); m.userData.night = true; m.userData.phase = k * 1.7; g.add(m); return m;
    });
    // trees: conifers, broadleaf or palms by theatre, scattered over wooded land (hidden on Low)
    const kind = { strait: "broad", pacific: "palm", channel: "broad", oahu: "palm", seto: "conifer", lowlands: "snowy", yalu: "conifer", delta: "palm" }[id];
    if (kind) {
      const spots = [];
      for (let n = 0; spots.length < 3500 && n < 60000; n++) {
        const x = (hash2(n, 901) - 0.5) * 3800, z = (hash2(n, 902) - 0.5) * 3800 + 300, h = terrainHeight(x, z);
        if (h < 2.2 || h > 46 || Math.abs(terrainHeight(x + 6, z) - h) > 4 || hash2(Math.floor(x / 90), Math.floor(z / 90)) < (kind === "palm" ? 0.55 : 0.4)) continue;
        spots.push([x, h, z, 0.7 + hash2(n, 903) * 0.7]);
      }
      const { trunk: trunkGeo, crown } = treeGeometry(kind), wood = new THREE.MeshLambertMaterial({ color: kind === "palm" ? lin(0.3, 0.24, 0.16) : lin(0.16, 0.11, 0.07) }), leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: kind === "palm" ? THREE.DoubleSide : THREE.FrontSide });
      const col = { palm: [0.24, 0.42, 0.1], broad: [0.075, 0.17, 0.045], conifer: [0.04, 0.105, 0.05], snowy: [0.5, 0.55, 0.58] }[kind];
      const tg = new THREE.Group(), trunk = new THREE.InstancedMesh(trunkGeo, wood, spots.length), top = new THREE.InstancedMesh(crown, leaf, spots.length), o3 = new THREE.Object3D(), tint = new THREE.Color();
      spots.forEach(([x, h, z, k], i) => { const a = hash2(i, 905), b = hash2(i, 906); o3.position.set(x, h - 0.3, z); o3.scale.set(k * (0.9 + a * 0.3), k * (0.85 + b * 0.4), k * (0.9 + a * 0.3)); o3.rotation.set((a - 0.5) * 0.16, a * 6.28, (b - 0.5) * 0.16); o3.updateMatrix(); trunk.setMatrixAt(i, o3.matrix); top.setMatrixAt(i, o3.matrix);
        const l = 0.7 + b * 0.65; top.setColorAt(i, tint.setRGB(col[0] * l * (0.85 + a * 0.6), col[1] * l, col[2] * l, THREE.LinearSRGBColorSpace)); });   // from blue-green to yellow-green
      for (const m of [trunk, top]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.noLights = true; tg.add(m); }
      tg.visible = quality.trees; g.userData.trees = tg; g.add(tg);
    }
    landmarks[id] = g; scene.add(g); showNight();
  }

  // cumulus to fly around and through
  // cumulus: 70 clouds, each a cluster of up to 12 puffs (a flat dark base, a rounded top), lit from the sun's side.
  // Puffs are stored puff-major, so drawing fewer instances drops the outer puffs of every cloud (Low 4, Medium/High 7, Ultra 12).
  const NC = 70, PUFFS = 12, cloudGeo = new THREE.InstancedBufferGeometry(), cloudCenters = [];
  cloudGeo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); cloudGeo.instanceCount = NC * 7;
  { const cp = new Float32Array(NC * PUFFS * 4);
    for (let i = 0; i < NC; i++) {
      const a = hash2(i, 1) * 6.283, r = 300 + hash2(i, 2) * 3200, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 240 + hash2(i, 3) * 300 + (Math.hypot(x, z - 520) < 900 ? 240 : 0) /* a clear sky where every run starts */, size = 110 + hash2(i, 4) * 150;
      cloudCenters.push({ x, y: y + size * 0.15, z, r: size * 0.85 });
      for (let k = 0; k < PUFFS; k++) {
        const u = hash2(i, 20 + k) * 6.283, d = k ? size * (0.35 + 0.5 * hash2(i, 40 + k)) * (k >= 7 ? 0.7 : 1) : 0, lift = k ? size * (k >= 7 ? 0.45 : 0.25) * hash2(i, 60 + k) : 0;
        cp.set([x + Math.cos(u) * d * 1.3, y + lift, z + Math.sin(u) * d, size * (k ? (k >= 7 ? 0.4 : 0.55) + 0.3 * hash2(i, 80 + k) : 0.9)], (k * NC + i) * 4);
      }
    }
    cloudGeo.setAttribute("cP", new THREE.InstancedBufferAttribute(cp, 4)); }
  // flying through a cloud whites out the view for a moment
  const insideCloud = (p) => cloudCenters.some((c) => (p.x - c.x) ** 2 + ((p.y - c.y) * 1.6) ** 2 + (p.z - c.z) ** 2 < c.r * c.r);
  const uInCloud = { value: 0 };
  const clouds = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `uniform vec3 SUN;attribute vec4 cP;varying vec2 vU;varying vec3 vSun,vUp;varying float vD,vS;
      void main(){vec4 mv=viewMatrix*vec4(cP.xyz,1.);mv.xy+=position.xy*cP.w*vec2(1.25,1.);vU=position.xy;vD=-mv.z;vS=cP.w;
        vSun=(viewMatrix*vec4(SUN,0.)).xyz;vUp=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: NOISE + `varying vec2 vU; varying vec3 vSun,vUp; varying float vD,vS;
      float puffy(vec2 p){
        #ifdef LITE
        return vn(p)+.5*vn(p*2.3+3.);
        #else
        float k=smoothstep(2600.,500.,vD); return (vn(p)+.5*vn(p*2.3+3.)+(.28*vn(p*5.1+7.)-.14)*mix(.35,1.,k)+(.15*vn(p*11.+1.)-.075)*k)*.9+.09;   // the finest billows would only shimmer far away
        #endif
      }
      void main(){ vec2 q=vU*2.2+vS; float n=puffy(q), r=length(vU);
        float a=smoothstep(1.,.35,r+(.75-n)*.75)*smoothstep(-.95,-.5,vU.y+(n-.75)*.3)*smoothstep(1.,.75,max(abs(vU.x),abs(vU.y)));
        if(a<.004) discard;
        // each puff is lit as a lumpy ball: the noise bends its normal, so billows get a sunny and a shaded side
        #ifdef LITE
        vec2 g=vec2(0.);
        #else
        vec2 g=vec2(n-puffy(q+vec2(.12,0.)),n-puffy(q+vec2(0.,.12)))*3.2;
        #endif
        vec3 N=normalize(vec3(vU*.85+g,sqrt(max(.05,1.-min(r*r,.95)))));
        float sun=clamp(dot(N,vSun)*.5+.5,0.,1.), up=clamp(dot(N,vUp)*.5+.5,0.,1.);
        vec3 shade=HAZE*.62+uAmb*.13, bright=uSunCol*.72+HAZE*.3;
        vec3 c=mix(shade*mix(.72,1.,up),bright,smoothstep(.28,.9,sun*.75+up*.25+(n-.75)*.25));
        c+=uSunCol*pow(max(-vSun.z,0.),6.)*smoothstep(.75,.2,a)*.35;   // thin edges glow when the sun is behind
        gl_FragColor=vec4(hazed(c,vD),a*.86*smoothstep(vS*.35,vS*2.2,vD)*exp(-vD*.00016)); }` }));
  clouds.frustumCulled = false; clouds.renderOrder = 3; scene.add(clouds);

  const glow = (() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const c2 = cv.getContext("2d"), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "#fff"); gr.addColorStop(0.3, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
  })();
  const additive = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
  // the player's aircraft, each built the first time it is shown
  const playerMeshes = []; let livery = null;
  const playerMesh = (id) => { let m = playerMeshes[id]; if (!m) { m = playerMeshes[id] = buildAircraftGroup(AIRCRAFT[id], { glow }); m.visible = false; scene.add(m); paint(m); } return m; };
  // null colours restore the aircraft's own
  function paint(m) {
    const { skin, skin2, base, look, camoK, bellyK } = m.userData.paint, own = !livery?.hull;
    look.uCamoK.value = own ? camoK : 0; look.uBellyK.value = own ? bellyK : 0;
    if (own) { skin.color.copy(lin(base[0], base[1], base[2])); skin2.color.copy(lin(base[0] * 0.78, base[1] * 0.78, base[2] * 0.8)); return; }
    // livery colours are authored in sRGB, like their CSS swatches
    skin.color.setRGB(livery.hull[0], livery.hull[1], livery.hull[2], THREE.SRGBColorSpace); skin2.color.setRGB(livery.trim[0], livery.trim[1], livery.trim[2], THREE.SRGBColorSpace);
  }
  // Pip flies the same type as the player; built the first time that type is flown
  const allyMeshes = {}; let allyShown = null;
  const allyMesh = (type) => { let m = allyMeshes[type]; if (!m) { m = allyMeshes[type] = buildAircraftGroup(AIRCRAFT[type], { glow }); m.visible = false; scene.add(m); m.userData.paint.skin2.color.copy(lin(0.9, 0.55, 0.06)); } return m; };
  const makeTrail = (n, col) => {
    const pos = new Float32Array(n * 3), c = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const k = Math.pow(1 - i / (n - 1), 2); c.set([col[0] * k, col[1] * k, col[2] * k], i * 3); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true, ...additive })); line.frustumCulled = false; line.visible = false; scene.add(line);
    return { line, live: false, reset(o) { for (let i = 0; i < n; i++) pos.set([o.x, o.y, o.z], i * 3); }, push(o) { pos.copyWithin(3, 0, (n - 1) * 3); pos[0] = o.x; pos[1] = o.y; pos[2] = o.z; geo.attributes.position.needsUpdate = true; } };
  };
  // one mesh per enemy slot and aircraft type, made the first time that type flies in that slot
  const enemyPool = Array.from({ length: CFG.maxEnemies }, () => ({})), enemyShown = new Array(CFG.maxEnemies).fill(null);
  const enemyMesh = (i, type) => { let m = enemyPool[i][type]; if (!m) { m = enemyPool[i][type] = buildAircraftGroup(AIRCRAFT[type], { hostile: true, glow }); m.visible = false; scene.add(m); } return m; };
  const enemyTrails = enemyPool.map(() => makeTrail(30, [2.6, 2.7, 3]));
  // soft contact shadows under every aircraft, fading out with height above the ground or sea
  const shadowTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c2 = cv.getContext("2d"), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(0,0,0,.85)"); gr.addColorStop(0.55, "rgba(0,0,0,.4)"); gr.addColorStop(1, "rgba(0,0,0,0)"); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const makeShadow = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 })); m.renderOrder = 1; m.visible = false; scene.add(m); return m; };
  const shadows = [makeShadow(), ...enemyPool.map(makeShadow)];
  // wrecks: a shot-down aircraft spins and falls, burning, until it hits the ground or sea
  const wreckPool = Array.from({ length: 8 }, () => ({ live: false, meshes: {}, m: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, spin: 0, t: 0, scale: 1.5 }));
  let wreckNext = 0;
  const startWreck = (e) => {
    if (!Number.isInteger(e.aircraft) || e.ground) return;
    const w = wreckPool[wreckNext]; wreckNext = (wreckNext + 1) % wreckPool.length;
    if (w.m) w.m.visible = false;
    let m = w.meshes[e.aircraft]; if (!m) { m = w.meshes[e.aircraft] = buildAircraftGroup(AIRCRAFT[e.aircraft], { hostile: true, glow }); m.visible = false; scene.add(m); m.traverse((o) => { if (o.material?.blending === THREE.AdditiveBlending || o.isSprite) o.visible = false; }); }
    const sp = (e.speed || 60) * 0.7, fx = e.fx ?? 0, fy = e.fy ?? 0, fz = e.fz ?? -1;
    Object.assign(w, { live: true, m, x: e.x, y: e.y, z: e.z, vx: fx * sp, vy: fy * sp + 6, vz: fz * sp, yaw: Math.atan2(-fx, -fz), pitch: 0, roll: 0, spin: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3), t: 0, scale: e.boss ? 3.1 : e.ace ? 1.9 : 1.5 });
    m.visible = true; m.scale.setScalar(w.scale);
  };
  const stepWrecks = (dt) => {
    for (const w of wreckPool) {
      if (!w.live) continue;
      w.t += dt; w.vy -= 38 * dt; w.vx *= 1 - 0.25 * dt; w.vz *= 1 - 0.25 * dt; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt;
      w.roll += w.spin * dt; w.pitch = Math.max(-1.3, w.pitch - dt * 0.6); w.yaw += w.spin * 0.15 * dt;
      w.m.rotation.set(w.pitch, w.yaw, w.roll); w.m.position.set(w.x, w.y, w.z);
      if (emit(40, dt)) puff(w.x + jit(1), w.y + jit(1), w.z + jit(1), jit(2), 2, jit(2), 2.6, 2, 4, 0.6, [0.05, 0.045, 0.04]);
      if (emit(30, dt)) puff(w.x, w.y, w.z, jit(2), 1, jit(2), 0.35, 1.4, 2.5, 0.9, [3.2, 1.3, 0.35]);
      const ground = Math.max(CFG.shipY - 2, terrainHeight(w.x, w.z));
      if (w.y <= ground + 1 || w.t > 12) {
        w.live = false; w.m.visible = false; crashed.push({ x: w.x, y: ground + 1, z: w.z });
        if (ground <= 0.5) for (let k = 0; k < 24; k++) puff(w.x + jit(5), 1, w.z + jit(5), jit(6), 18 + Math.random() * 22, jit(6), 2, 2.5, 6, 0.7, [0.88, 0.92, 0.95]);
        else blast({ x: w.x, y: ground + 2, z: w.z }, 60);
      }
    }
  };
  const crashed = [];
  const placeShadow = (sh, o, size) => {
    const ground = Math.max(0, terrainHeight(o.x, o.z)), alt = o.y - ground, k = 1 - alt / 260;
    sh.visible = k > 0; if (!sh.visible) return;
    // cast away from the sun (or moon); fainter when the light is low
    sh.position.set(o.x - sunDir.x / sunDir.y * alt, ground + 0.6, o.z - sunDir.z / sunDir.y * alt);
    sh.scale.set(size * (1 + alt / 200), 1, size * (1 + alt / 200)); sh.material.opacity = 0.55 * k * k * shadowK;
  };
  // wingtip vortices: thin white trails off the player's wingtips in hard turns and at full boost
  const tipTrails = [makeTrail(26, [1.4, 1.5, 1.6]), makeTrail(26, [1.4, 1.5, 1.6])], tipV = new THREE.Vector3();
  const bombMeshes = Array.from({ length: MAX_MISSILES }, () => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.6, 3, 8).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: lin(0.08, 0.09, 0.08) })); m.visible = false; m.rotation.order = "YXZ"; scene.add(m); return m; });
  const missileTrails = Array.from({ length: MAX_MISSILES }, () => makeTrail(18, [2.6, 1.8, 0.8]));
  const missileGlows = missileTrails.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(4, 2.4, 0.8), ...additive })); s.scale.setScalar(5); s.visible = false; scene.add(s); return s; });

  // hostile missiles: a real body, a hot motor and a long smoke trail
  const threatMeshes = Array.from({ length: MAX_THREATS }, () => { const m = buildMissileMesh([0.5, 0.16, 0.12]); m.scale.setScalar(2.4); m.rotation.order = "YXZ"; m.visible = false; scene.add(m); return m; });
  const threatGlows = threatMeshes.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(6, 1.6, 0.6), ...additive })); s.scale.setScalar(9); s.visible = false; scene.add(s); return s; });
  const threatTrails = threatMeshes.map(() => makeTrail(26, [3, 0.9, 0.5]));
  // burning flares falling behind the player
  const flareSprites = Array.from({ length: 12 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(7, 5, 2.4), ...additive })); s.visible = false; s.userData = { t: 9, v: new THREE.Vector3() }; scene.add(s); return s; });
  let flareNext = 0;
  const popFlares = (p) => { const rl = Math.hypot(p.fz, p.fx) || 1; for (let k = 0; k < 6; k++) { const s = flareSprites[flareNext]; flareNext = (flareNext + 1) % flareSprites.length; const side = (k % 2 ? 1 : -1) * (10 + k * 5);
    s.position.set(p.x - p.fx * 5, p.y - 2, p.z - p.fz * 5); s.userData.t = -k * 0.09; s.userData.v.set(p.fx * p.speed * 0.86 + (-p.fz / rl) * side, -6 - k * 2, p.fz * p.speed * 0.86 + (p.fx / rl) * side); } };
  const stepFlares = (dt) => { for (const s of flareSprites) { const u = s.userData; if (u.t > 2.2) { s.visible = false; continue; } u.t += dt; s.position.addScaledVector(u.v, dt); if (u.t < 0) continue; s.visible = true; u.v.y -= 16 * dt; u.v.multiplyScalar(1 - 0.5 * dt);
    const k = 1 - u.t / 2.2; s.scale.setScalar(Math.min((3.4 + Math.random() * 2.6) * k + 0.6, s.position.distanceTo(camera.position) * 0.09)); if (emit(50, dt)) puff(s.position.x, s.position.y, s.position.z, jit(2), 1, jit(2), 1.8, 1, 2.6, 0.5, [0.8, 0.8, 0.82]); } };
  // muzzle flash at the nose
  const muzzle = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(3.4, 2.2, 0.9), ...additive })); muzzle.visible = false; scene.add(muzzle); let muzzleT = 0;

  const bPos = new Float32Array(MAX_BULLETS * 6), bCol = new Float32Array(MAX_BULLETS * 6), bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3)); bGeo.setAttribute("color", new THREE.BufferAttribute(bCol, 3));
  const tracerHeads = new THREE.PointsMaterial({ map: glow, vertexColors: true, size: 7, ...additive });
  tracerHeads.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <logdepthbuf_vertex>", "gl_PointSize = min(gl_PointSize, scale * .055);\n#include <logdepthbuf_vertex>"); };   // rounds leaving the guns pass close to the camera
  for (const obj of [new THREE.LineSegments(bGeo, new THREE.LineBasicMaterial({ vertexColors: true, ...additive })), new THREE.Points(bGeo, tracerHeads)]) { obj.frustumCulled = false; scene.add(obj); }

  const MAXP = 900, pP = new Float32Array(MAXP * 3), pV = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP), pMax = new Float32Array(MAXP), pBase = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pP, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  { const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: glow, vertexColors: true, size: 5, ...additive })); pts.frustumCulled = false; scene.add(pts); }
  let pNext = 0;
  const burst = (o, n, speed, life, col) => { for (let k = 0; k < n; k++) { const i = pNext; pNext = (pNext + 1) % MAXP; const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), s = speed * (0.25 + Math.random());
    pP.set([o.x, o.y, o.z], i * 3); pV.set([Math.cos(a) * r * s, z * s, Math.sin(a) * r * s], i * 3); pLife[i] = pMax[i] = life * (0.5 + Math.random()); pBase.set(col, i * 3); } };
  const flashes = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(0, 0, 0), ...additive })); s.visible = false; s.userData.t = 9; scene.add(s); return s; });
  let fNext = 0;
  // shockwave rings: a flat additive ring that races outward from each big explosion
  const ringTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c2 = cv.getContext("2d"), gr = c2.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [k, a] of [[0, 0], [0.7, 0], [0.86, 0.12], [0.95, 0.85], [1, 0]]) gr.addColorStop(k, `rgba(255,255,255,${a})`); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  const rings = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ringTex, color: lin(2.4, 1.6, 0.9), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return { m, t: 0, size: 1 }; });
  let ringNext = 0;
  // fireballs: camera-facing quads whose noise burns away from yellow to soot
  const ballGeo = new THREE.PlaneGeometry(2, 2), balls = Array.from({ length: 18 }, () => { const m = new THREE.Mesh(ballGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 1 }, uSeed: { value: 0 } },
    vertexShader: "varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float uT,uSeed;varying vec2 vU;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
      void main(){vec2 p=vU*2.2+uSeed;float f=n(p+vec2(0.,-uT*1.5))*.55+n(p*2.3-uT)*.3+n(p*5.)*.15,r=length(vU);
        float d=smoothstep(1.,.15,r+(.5-f)*.9);d*=smoothstep(uT*1.05-.25,uT*1.05+.2,f+.25*(1.-r));
        float heat=clamp(d*1.3-uT*1.5+f*.6,0.,1.);vec3 c=mix(vec3(.05,.045,.04),vec3(2.6,.55,.08),smoothstep(.05,.45,heat));c=mix(c,vec3(7.,4.2,1.7),smoothstep(.45,1.,heat));
        gl_FragColor=vec4(c,d*smoothstep(1.,.7,uT)*smoothstep(1.,.8,r));}` })); m.visible = false; m.renderOrder = 5; m.userData = { t: 9, size: 1, life: 1, roll: 0, vy: 0 }; scene.add(m); return m; });
  let ballNext = 0;
  const fireball = (o, size) => { for (let k = 0; k < 4; k++) { const b = balls[ballNext]; ballNext = (ballNext + 1) % balls.length; const s = size * (k ? 0.12 : 0.2); b.position.set(o.x + (Math.random() - 0.5) * s * 1.6, o.y + (Math.random() - 0.5) * s, o.z + (Math.random() - 0.5) * s * 1.6);
    Object.assign(b.userData, { t: -k * 0.07, size: s, life: 0.9 + Math.random() * 0.5, roll: Math.random() * 6.28, vy: 5 }); b.material.uniforms.uSeed.value = Math.random() * 50; } };
  const stepBalls = (dt) => { for (const b of balls) { const u = b.userData; if (u.t >= u.life) { b.visible = false; continue; } u.t += dt; if (u.t < 0) continue; const k = Math.min(1, u.t / u.life); b.visible = true; b.position.y += u.vy * dt; b.scale.setScalar(u.size * (0.55 + 1.1 * Math.sqrt(k))); b.quaternion.copy(camera.quaternion); b.rotateZ(u.roll + k * 0.5); b.material.uniforms.uT.value = k; } };
  const stepRings = (dt) => { for (const r of rings) { if (!r.m.visible) continue; r.t += dt; const k = r.t / 0.7; if (k >= 1) { r.m.visible = false; continue; } r.m.scale.setScalar(2 + r.size * 0.9 * k); r.m.material.opacity = (1 - k) * (1 - k) * 0.75; r.m.lookAt(camera.position); } };
  const blast = (o, size) => { fireball(o, size); const rg = rings[ringNext]; ringNext = (ringNext + 1) % rings.length; rg.m.position.set(o.x, o.y, o.z); rg.t = 0; rg.size = size; rg.m.visible = true; const f = flashes[fNext]; fNext = (fNext + 1) % flashes.length; f.position.set(o.x, o.y, o.z); f.userData.t = 0; f.userData.size = size; f.visible = true; burst(o, 70, 95, 1.1, [5, 2.2, 0.6]); burst(o, 40, 40, 1.6, [3, 0.9, 0.3]); };

  // ---------- smoke, wakes and vapour: normal-blended soft points that grow and fade ----------
  const MAXS = 1400, sP = new Float32Array(MAXS * 3), sV = new Float32Array(MAXS * 3), sLife = new Float32Array(MAXS), sMax = new Float32Array(MAXS), sSize0 = new Float32Array(MAXS), sGrow = new Float32Array(MAXS);
  const sSize = new Float32Array(MAXS), sAlpha = new Float32Array(MAXS), sCol = new Float32Array(MAXS * 3), sA0 = new Float32Array(MAXS), sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sP, 3)); sGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1)); sGeo.setAttribute("aAlpha", new THREE.BufferAttribute(sAlpha, 1)); sGeo.setAttribute("aCol", new THREE.BufferAttribute(sCol, 3));
  { const pts = new THREE.Points(sGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 400 } },
      vertexShader: "uniform float uScale;attribute float aSize,aAlpha;attribute vec3 aCol;varying float vA;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vA=aAlpha;vC=aCol;gl_PointSize=aSize*uScale/max(1.,-mv.z);gl_Position=projectionMatrix*mv;}",
      fragmentShader: "varying float vA;varying vec3 vC;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d)*4.;if(r>1.)discard;gl_FragColor=vec4(vC,vA*(1.-r)*(1.-r));}" }));
    pts.frustumCulled = false; pts.renderOrder = 2; scene.add(pts); smokeMat = pts.material; }
  let sNext = 0;
  // one puff: position, velocity, life, start size, growth per second, alpha, colour
  const puff = (x, y, z, vx, vy, vz, life, size, grow, alpha, col) => { const i = sNext; sNext = (sNext + 1) % MAXS;
    sP.set([x, y, z], i * 3); sV.set([vx, vy, vz], i * 3); sLife[i] = sMax[i] = life; sSize0[i] = size; sGrow[i] = grow; sA0[i] = alpha; sCol.set(col, i * 3); };
  const emit = (rate, dt) => Math.random() < rate * dt * quality.fx;
  const jit = (k) => (Math.random() - 0.5) * k;
  // damage smoke: d 0..1 runs from thin pale wisps to a thick, dark, long-lived plume
  const dmgSmoke = (x, y, z, d, dt) => {
    if (d <= 0 || !emit(8 + 40 * d, dt)) return;
    const g = 0.55 - 0.5 * d, s = 0.8 + 2.4 * d;
    puff(x + jit(1.5), y + jit(1.5), z + jit(1.5), jit(3), 1.5 + 2 * d, jit(3), 0.8 + 2.2 * d, s, 1.5 + 3.5 * d, 0.25 + 0.5 * d, [g, g * 0.97, g * 0.94]);
  };

  // ---------- post: HDR scene, dual-filter bloom, tone map ----------
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null), quadScene = new THREE.Scene(), quadCam = new THREE.Camera(); quad.frustumCulled = false; quadScene.add(quad);
  const downMat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } }, vertexShader: QUAD_VS,
    fragmentShader: "uniform sampler2D t;uniform vec2 px;uniform float thr;varying vec2 vUv;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}void main(){vec3 c=(s(0.,0.)*4.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/8.;if(thr>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(thr,thr+.7,l);c=min(c,vec3(14.));}gl_FragColor=vec4(c,1.);}" });
  const upMat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, add: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: QUAD_VS,
    fragmentShader: "uniform sampler2D t,add;uniform vec2 px;varying vec2 vUv;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}void main(){vec3 c=(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.)+2.*(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.)))/12.;gl_FragColor=vec4(c+texture2D(add,vUv).rgb,1.);}" });
  const finalMat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, b: { value: null }, uRaysT: { value: null }, uHull: { value: 1 }, uHit: { value: 0 }, uExp: { value: 1 }, uTime: U.uTime, uCloud: uInCloud, uHaze: U.HAZE, uSunCol: U.uSunCol, uBoost: { value: 0 }, uFocus: { value: 0 }, uSunS: { value: new THREE.Vector3() }, uGrade: { value: 0 }, uAspect: { value: 1 } }, vertexShader: QUAD_VS,
    fragmentShader: `uniform sampler2D t,b,uRaysT;uniform float uHull,uHit,uTime,uExp,uCloud,uBoost,uGrade,uAspect,uFocus;uniform vec3 uHaze,uSunCol,uSunS;varying vec2 vUv;
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=vUv-.5;vec3 c=texture2D(t,vUv).rgb;
        #ifndef LITE
        // speed blur: at full boost the edges of the view smear toward the centre
        if(uBoost>.01){ float k=uBoost*.035*dot(d,d)*4.; for(int i=1;i<6;i++) c+=texture2D(t,vUv-d*k*float(i)).rgb; c/=6.; }
        #endif
        #ifndef NOBLOOM
        c+=texture2D(b,vUv).rgb*.16;
        #endif
        c*=uExp;
        #ifndef LITE
        #ifdef RAYS
        // sun shafts: the bright parts of the picture smeared away from the sun; clouds, hills and aircraft cut into them
        if(uSunS.z>0.){ vec2 st=(uSunS.xy-vUv)*.055, sp=vUv+st*h21(vUv*613.); vec3 ray=vec3(0.); float w=1.;
          for(int i=0;i<16;i++){ ray+=min(texture2D(uRaysT,sp).rgb,vec3(3.))*w; sp+=st; w*=.92; }
          c+=ray*uSunCol*.019*uSunS.z; }
        #endif
        // lens flare: a soft halo and a row of ghosts on the line from the sun through the centre
        if(uSunS.z>0.){ vec2 sd=(uSunS.xy-vUv)*vec2(uAspect,1.); float fl=uSunS.z;
          c+=uSunCol*fl*(.12*exp(-dot(sd,sd)*40.)+.05*smoothstep(.04,0.,abs(length(sd)-.18)));
          for(int i=1;i<5;i++){ vec2 g=(mix(uSunS.xy,vec2(1.)-uSunS.xy,float(i)*.28)-vUv)*vec2(uAspect,1.); c+=uSunCol*fl*vec3(.5,.7,1.)*.05*smoothstep(.05+.02*float(i),0.,length(g)); } }
        #endif
        c=mix(c,(uHaze*.6+uSunCol*.35)*(1.05-length(d)*.3),uCloud*.42);   // inside a cloud
        float R=mix(.62,1.3,uHull);c*=mix(.1,1.,smoothstep(R,R-.6,length(d)*1.25))*1.1;c+=vec3(.8,.05,.12)*uHit*smoothstep(.12,.75,dot(d,d))*mix(.45,1.,uExp);   // red at the edges, the target stays readable
        c=aces(c);float g=dot(c,vec3(.3,.59,.11));c=clamp(mix(vec3(g),c,1.12),0.,1.);
        // era grading: 1940s warm film, 1950s-70s cool steel, the future saturated neon
        if(uGrade>.5&&uGrade<1.5){ c=mix(c,vec3(g*1.08,g*.98,g*.82),.35); c=c*.94+.03; }
        else if(uGrade>1.5&&uGrade<2.5){ c=mix(c,c*vec3(.94,1.,1.07),.8); }
        else if(uGrade>2.5){ c=clamp(mix(vec3(g),c,1.3)*vec3(1.02,.98,1.06),0.,1.); }
        // Focus: colour drains to a cold blue-grey and the edges close in
        if(uFocus>.01){ float fg=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(fg)*vec3(.72,.95,1.18),c,.35),uFocus)*(1.-uFocus*dot(d,d)*1.1); }
        gl_FragColor=vec4(pow(c,vec3(1./2.2))+(h21(vUv*917.+fract(uTime)*31.)-.5)*.014,1.);}` });
  let rtScene = null, down = [], up = [], cssW = 1, cssH = 1;
  let bloomLevels = 5; const pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };
  function buildTargets(w, h) {
    for (const r of [rtScene, ...down, ...up]) if (r) r.dispose(); down = []; up = [];
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    rtScene = new THREE.WebGLRenderTarget(w, h, { ...opt, samples: quality.samples, depthBuffer: true });
    for (let i = 0; i < bloomLevels; i++) { const ww = Math.max(2, w >> (i + 1)), hh = Math.max(2, h >> (i + 1)); down.push(new THREE.WebGLRenderTarget(ww, hh, { ...opt, depthBuffer: false })); up.push(new THREE.WebGLRenderTarget(ww, hh, { ...opt, depthBuffer: false })); }
  }

  // pickups: a spinning crystal inside a soft glow, coloured by kind
  const PICKUP_COL = { repair: [0.3, 2.2, 0.9], missiles: [2.6, 1.9, 0.4], overdrive: [0.4, 1.8, 3] };
  const pickupMeshes = Array.from({ length: CFG.maxPickups }, () => {
    const g = new THREE.Group(), core = new THREE.Mesh(new THREE.OctahedronGeometry(3.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, ...additive })); halo.scale.setScalar(22);
    g.add(core, halo); g.visible = false; scene.add(g); return { g, core, halo };
  });
  const shipMeshes = Array.from({ length: CFG.maxEnemies }, () => { const m = buildShipGroup(); m.visible = false; scene.add(m); return m; });
  const carrierMeshes = new Array(CFG.maxEnemies).fill(null);
  const carrierMesh = (i) => { if (!carrierMeshes[i]) { carrierMeshes[i] = buildCarrierGroup(); scene.add(carrierMeshes[i]); } return carrierMeshes[i]; };
  const spin = (m, dt) => { for (const h of m.userData.props || []) h.rotation.z += dt * 55; };
  setTime("day");
  buildTheatre(currentTheatre());

  const camPos = new THREE.Vector3(0, 215, 540), v = new THREE.Vector3(), cs = new THREE.Vector3();
  let titleShift = 0, shiftNow = 0, titleLift = 0, liftNow = 0, titleZoom = 1;
  let reduced = false, shake = 0, hit = 0, shownAircraft = -1;
  // render resolution: up to the level's cap on sharp screens, times the governor's scale (quality.js)
  let deviceDpr = 1, resScale = 1;
  function setQuality(id) {
    quality = QUALITY[id] || QUALITY.high;
    const on = quality.shadow > 0;
    if (renderer.shadowMap.enabled !== on) { renderer.shadowMap.enabled = on; scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); }
    sunLight.castShadow = on;
    if (on && sunLight.shadow.mapSize.x !== quality.shadow) { sunLight.shadow.mapSize.set(quality.shadow, quality.shadow); sunLight.shadow.map?.dispose(); sunLight.shadow.map = null; }
    cloudGeo.instanceCount = NC * quality.puffs; for (const g of Object.values(landmarks)) if (g.userData.trees) g.userData.trees.visible = quality.trees;
    meshTiles(quality.land); bloomLevels = quality.bloom;
    for (const m of [sky.material, landMat, sea.material, clouds.material, finalMat]) { const d = {}; if (quality.rays) d.RAYS = ""; if (quality.lite) d.LITE = ""; if (!quality.bloom) d.NOBLOOM = ""; if (JSON.stringify(d) !== JSON.stringify(m.defines || {})) { m.defines = d; m.needsUpdate = true; } }
    applySize();
  }
  function applySize() {
    const pr = Math.max(0.4, Math.min(deviceDpr, quality.dpr) * resScale);
    if (smokeMat) smokeMat.uniforms.uScale.value = cssH * pr / (2 * Math.tan((camera.fov * Math.PI) / 360));
    renderer.setPixelRatio(pr); renderer.setSize(cssW, cssH, false); camera.aspect = cssW / cssH; camera.updateProjectionMatrix();
    buildTargets(Math.floor(cssW * pr), Math.floor(cssH * pr));
  }
  const toScreen = (vec) => { cs.copy(vec).applyMatrix4(camera.matrixWorldInverse); const cx = cs.x, cy = cs.y, cz = cs.z; vec.project(camera);
    return { x: (vec.x * 0.5 + 0.5) * cssW, y: (-vec.y * 0.5 + 0.5) * cssH, on: cz < -1 && Math.abs(vec.x) < 0.96 && Math.abs(vec.y) < 0.94, cx, cy }; };

  return {
    resize(width, height, dpr) {
      cssW = Math.max(1, width); cssH = Math.max(1, height); deviceDpr = dpr || 1; applySize();
    },
    setReducedMotion(flag) { reduced = Boolean(flag); },
    // slide the title showcase sideways (fraction of the width) so a menu panel does not cover the aircraft
    setTitleShift(f, lift = 0, zoom = 1) { titleShift = Number(f) || 0; titleLift = Number(lift) || 0; titleZoom = Number(zoom) || 1; },
    setQuality(id) { setQuality(id); },
    setScale(k) { if (k !== resScale) { resScale = k; applySize(); } },
    // repaint the player's aircraft; null colours restore each aircraft's own
    setLivery(next) { livery = next; for (const m of playerMeshes) if (m) paint(m); },
    // Screen position of a world point, in CSS pixels; `on` is false when it is behind the camera or off the edge.
    project(x, y, z) { return toScreen(v.set(x, y, z)); },
    // Screen position of a direction from the eye, for horizon-relative symbology.
    projectDir(dx, dy, dz) { return toScreen(v.set(dx, dy, dz).multiplyScalar(900).add(camera.position)); },
    // Wrecks that hit the ground or sea since the last call (for crash sounds).
    takeCrashes() { return crashed.splice(0); },
    // A PNG of the 3D view without the HUD; taken right after the frame is drawn.
    snapshot() { return renderer.domElement.toDataURL("image/png"); },
    render(state, events, view, dt) {
      const p = state.player, playing = state.phase === "playing";
      U.uTime.value = state.t; stepWrecks(dt); stepRings(dt); stepBalls(dt); stepFlares(dt);
      for (const b of landmarks[builtTheatre]?.userData.beams || []) if (b.visible) b.rotation.set(0.5 + 0.25 * Math.sin(state.t * 0.31 + b.userData.phase), state.t * 0.2 + b.userData.phase, 0.3 * Math.sin(state.t * 0.23 + b.userData.phase * 2), "YXZ"); sea.position.set(camera.position.x, 0, camera.position.z);
      uInCloud.value += ((insideCloud(camera.position) ? 1 : 0) - uInCloud.value) * Math.min(1, dt * 4);
      if (sunLight.castShadow) { sunLight.target.position.copy(camera.position); sunLight.position.copy(camera.position).addScaledVector(sunDir, 700); }
      if (state.theatre && state.theatre !== builtTheatre) buildTheatre(state.theatre);
      if ((state.timeOfDay || "day") !== builtTime) setTime(state.timeOfDay || "day");
      for (const e of events) {
        if (e.type === "hit") burst(e, 5, 30, 0.4, [4, 3, 1.5]);
        else if (e.type === "pickup") burst(e, 40, 45, 0.8, [0.7, 2.2, 2.6]);
        else if (e.type === "kill") {
          blast(e, e.boss ? 160 : e.ace ? 90 : 70); shake = Math.max(shake, e.boss ? 1 : 0.5); startWreck(e);
          // debris: dark fragments thrown out with the fireball
          for (let k = 0; k < 14; k++) puff(e.x, e.y, e.z, jit(60), jit(40) + 10, jit(60), 1.2 + Math.random(), 0.6, 0.4, 0.95, [0.03, 0.03, 0.03]);
          for (let k = 0; k < (e.boss ? 40 : 18); k++) puff(e.x + jit(6), e.y + jit(6), e.z + jit(6), jit(30), jit(20) + 4, jit(30), 3 + Math.random() * 2, 6, 7, 0.55, [0.06, 0.055, 0.05]);
          if (e.carrier) for (let k = 0; k < 50; k++) puff(e.x + jit(40), 6, e.z + jit(40), jit(8), 12 + Math.random() * 14, jit(8), 7, 6, 10, 0.7, [0.06, 0.055, 0.05]);
          if (e.ground) for (let k = 0; k < 24; k++) puff(e.x + jit(10), 1, e.z + jit(10), jit(14), 18 + Math.random() * 22, jit(14), 1.6, 4, 9, 0.7, [0.85, 0.9, 0.95]);
        }
        else if (e.type === "flare") popFlares(p);
        else if (e.type === "gun") muzzleT = 0.05;
        else if (e.type === "dodge") burst(e, 46, 80, 0.7, [0.5, 2, 3]);
        else if (e.type === "rage") { blast(e, 80); shake = Math.max(shake, 0.6); }
        else if (e.type === "missileEnd") burst(e, 14, 40, 0.5, [4, 2, 0.6]);
        else if (e.type === "bombEnd") { if (e.hit) blast(e, 120); for (let k = 0; k < 30; k++) puff(e.x + jit(6), 1, e.z + jit(6), jit(8), 26 + Math.random() * 30, jit(8), 2, 3, 8, 0.75, [0.88, 0.92, 0.95]); }
        else if (e.type === "leak") { const y = Math.max(1, terrainHeight(e.x, e.z)); blast({ x: e.x, y, z: e.z }, 140); for (let k = 0; k < 40; k++) puff(e.x + jit(30), y + 2, e.z + jit(30), jit(6), 10 + Math.random() * 12, jit(6), 6, 6, 9, 0.65, [0.07, 0.065, 0.06]); }
        else if (e.type === "hurt") { hit = 1; shake = Math.max(shake, 0.6); }
        else if (e.type === "over") blast(e, 110);
      }
      if (shownAircraft !== state.aircraftId) { shownAircraft = state.aircraftId; playerMeshes.forEach((m, i) => { if (i !== shownAircraft) m.visible = false; }); }
      const title = state.phase === "title";
      const own = playerMesh(state.aircraftId); own.visible = (view.chase && playing) || title; if (own.visible) {
        // a barrel roll: one full turn, eased at both ends
        const rk = p.rollT > 0 ? 1 - p.rollT / CFG.rollTime : 0, turn = p.rollT > 0 ? (rk - Math.sin(rk * Math.PI * 2) / (Math.PI * 2)) * Math.PI * 2 * p.rollDir : 0;
        pose(own, p, p.bank + turn); spin(own, dt);
        const thr = own.userData.throttle, wantThr = playing && view.boost ? 1 : 0.22; thr.value += (wantThr - thr.value) * Math.min(1, dt * 6);
        for (const f of own.userData.glows) f.scale.setScalar(0.8 + thr.value * 1.5);
        own.userData.stores.forEach((s, i) => { s.visible = title || i < p.missiles; });
      }
      { const a = state.ally, m = a && (playing || state.phase === "won") ? allyMesh(state.aircraftId) : null; if (allyShown && allyShown !== m) allyShown.visible = false; allyShown = m;
        if (m) { m.visible = true; pose(m, a, a.bank); spin(m, dt); m.userData.throttle.value = a.speed > state.tune.speed * 1.2 ? 0.9 : 0.25; } }
      muzzleT -= dt; muzzle.visible = muzzleT > 0 && playing; if (muzzle.visible) { muzzle.position.set(p.x + p.fx * 8, p.y + p.fy * 8, p.z + p.fz * 8); muzzle.scale.setScalar(5 + Math.random() * 4); }
      (state.threats || []).forEach((m, i) => { const mesh = threatMeshes[i], tr = threatTrails[i], gl = threatGlows[i]; mesh.visible = tr.line.visible = gl.visible = m.alive; if (!m.alive) { tr.live = false; return; }
        pose(mesh, m, 0); v.set(m.x - m.fx * 2.6, m.y - m.fy * 2.6, m.z - m.fz * 2.6); gl.position.copy(v); if (!tr.live) { tr.live = true; tr.reset(v); } tr.push(v);
        if (emit(70, dt)) puff(v.x + jit(0.6), v.y + jit(0.6), v.z + jit(0.6), jit(2), 0.6, jit(2), 2.6, 1.3, 2.8, 0.55, [0.82, 0.8, 0.8]); });
      if (!state.threats?.length) for (let i = 0; i < threatMeshes.length; i++) threatMeshes[i].visible = threatTrails[i].line.visible = threatGlows[i].visible = false;
      { // ailerons follow roll rate
        const rate = dt > 0 ? (p.bank - (own.userData.lastBank ?? p.bank)) / dt : 0; own.userData.lastBank = p.bank;
        own.userData.ail = (own.userData.ail || 0) + (Math.max(-1, Math.min(1, rate * 0.6)) - (own.userData.ail || 0)) * Math.min(1, dt * 8);
        for (const f of own.userData.flaps) f.hinge.rotation.x = own.userData.ail * 0.45 * f.side; }
      for (const m of playerMeshes) if (m && m !== own) m.visible = false;
      if (playing) placeShadow(shadows[0], p, 14); else shadows[0].visible = false;
      // vortices show while pulling hard (bank) or boosting; positions come from the posed mesh's wingtips
      const pull = playing && view.chase && (Math.abs(p.bank) > 0.55 || p.speed > state.tune.speed * 1.25);
      tipTrails.forEach((tr, k) => {
        tr.line.visible = pull || tr.live; if (!pull) { tr.live = false; tr.line.visible = false; return; }
        const span = Math.max(...AIRCRAFT[state.aircraftId].wing.map((q) => q[0])) * 1.5;
        tipV.set(k ? -span : span, 0.1, 1.2).applyMatrix4(own.matrixWorld); if (!tr.live) { tr.live = true; tr.reset(tipV); } tr.push(tipV);
      });
      state.enemies.forEach((e, i) => {
        const want = e.alive && !e.ground ? enemyMesh(i, e.type) : null, tr = enemyTrails[i];
        if (enemyShown[i] && enemyShown[i] !== want) enemyShown[i].visible = false;
        enemyShown[i] = want; const m = want || { visible: false, scale: { setScalar() {} } }; m.visible = tr.line.visible = Boolean(want);
        const ship = shipMeshes[i]; ship.visible = e.alive && e.ground && !e.carrier;
        if (carrierMeshes[i] || (e.alive && e.carrier)) carrierMesh(i).visible = e.alive && e.carrier;
        shadows[i + 1].visible = false;
        if (!e.alive) { tr.live = false; return; }
        const hurt = 1 - e.hp / e.max;
        if (e.ground) {
          tr.line.visible = false; tr.live = false; pose(e.carrier ? carrierMesh(i) : ship, e, 0);
          // a white wake behind the stern
          if (emit(e.carrier ? 30 : 18, dt)) { const back = e.carrier ? 40 : 15; puff(e.x - e.fx * back + jit(2), 0.6, e.z - e.fz * back + jit(2), jit(1), 0.4, jit(1), e.carrier ? 5 : 3, 4, 7, 0.55, [0.85, 0.9, 0.92]); }
          // bow wave and wake on the water, smoke once it is damaged
          if (emit(14, dt)) puff(e.x - e.fx * 14 + jit(3), 0.6, e.z - e.fz * 14 + jit(3), -e.fx * 3 + jit(2), 0.2, -e.fz * 3 + jit(2), 4, 3, 2.4, 0.5, [0.8, 0.88, 0.92]);
          if (hurt > 0.4 && emit(10 * hurt, dt)) puff(e.x + jit(3), 8, e.z + jit(3), jit(3), 9, jit(3), 4, 4, 5, 0.6, [0.05, 0.05, 0.05]);
          return;
        }
        m.scale.setScalar(e.boss ? 3.1 : e.ace ? 1.9 : 1.5); pose(m, e, e.bank); spin(m, dt); placeShadow(shadows[i + 1], e, e.boss ? 30 : 14);
        if (hurt > 0.75 && emit(30, dt)) puff(e.x - e.fx * 3, e.y - e.fy * 3, e.z - e.fz * 3, jit(2), 1, jit(2), 0.3, 1.4, 2.5, 0.9, [3.2, 1.3, 0.35]);
        dmgSmoke(e.x - e.fx * 4, e.y - e.fy * 4, e.z - e.fz * 4, (hurt - 0.2) / 0.8, dt);
        v.set(e.x - e.fx * 2.6, e.y - e.fy * 2.6, e.z - e.fz * 2.6); if (!tr.live) { tr.live = true; tr.reset(v); } tr.push(v);
      });
      state.missiles.forEach((m, i) => { const tr = missileTrails[i], bm = bombMeshes[i]; bm.visible = m.alive && m.bomb;
        if (bm.visible) { tr.line.visible = missileGlows[i].visible = false; tr.live = false; pose(bm, m, 0); return; }
        tr.line.visible = missileGlows[i].visible = m.alive; if (!m.alive) { tr.live = false; return; } if (!tr.live) { tr.live = true; tr.reset(m); } tr.push(m); missileGlows[i].position.set(m.x, m.y, m.z);
        if (emit(45, dt)) puff(m.x - m.fx * 2 + jit(0.6), m.y - m.fy * 2 + jit(0.6), m.z - m.fz * 2 + jit(0.6), jit(2), 0.6, jit(2), 1.8, 1.1, 2.2, 0.45, [0.78, 0.8, 0.84]); });
      state.bullets.forEach((b, i) => {
        if (!b.alive) { bPos.fill(0, i * 6, i * 6 + 6); return; }
        const k = 0.045 * (U.uNight.value ? 1.8 : 1), n = U.uNight.value ? 2.2 : 1, c = b.hostile ? [6 * n, 0.9 * n, 1.2 * n] : b.ally ? [5 * n, 3.4 * n, 0.8 * n] : [1.2 * n, 4.5 * n, 6 * n];   // longer, hotter tracers at night
        bPos.set([b.x, b.y, b.z, b.x - b.vx * k, b.y - b.vy * k, b.z - b.vz * k], i * 6); bCol.set([c[0], c[1], c[2], c[0] * 0.15, c[1] * 0.15, c[2] * 0.15], i * 6);
      });
      bGeo.attributes.position.needsUpdate = true; bGeo.attributes.color.needsUpdate = true;
      for (let i = 0; i < MAXP; i++) {
        const j = i * 3; if (pLife[i] <= 0) { pCol[j] = pCol[j + 1] = pCol[j + 2] = 0; continue; }
        pLife[i] -= dt; const k = Math.max(0, pLife[i] / pMax[i]), dr = Math.exp(-dt * 1.6);
        pV[j] *= dr; pV[j + 1] = pV[j + 1] * dr - 12 * dt; pV[j + 2] *= dr;
        pP[j] += pV[j] * dt; pP[j + 1] += pV[j + 1] * dt; pP[j + 2] += pV[j + 2] * dt;
        pCol[j] = pBase[j] * k * k; pCol[j + 1] = pBase[j + 1] * k * k; pCol[j + 2] = pBase[j + 2] * k * k;
      }
      pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
      if (playing && view.chase) {
        const rl = Math.hypot(p.fz, p.fx) || 1, sx = -p.fz / rl, sz = p.fx / rl, hullK = p.hull / state.tune.hull;
        if (view.boost && emit(40, dt)) for (const side of [1, -1]) puff(p.x - p.fx * 3 + sx * 5.2 * side, p.y - p.fy * 3, p.z - p.fz * 3 + sz * 5.2 * side, 0, 0, 0, 0.7, 0.5, 1.6, 0.35, [0.9, 0.93, 0.97]);
        if (hullK < 0.25 && emit(35, dt)) puff(p.x - p.fx * 5 + jit(0.6), p.y - p.fy * 5, p.z - p.fz * 5 + jit(0.6), jit(2), 1, jit(2), 0.35, 1.2, 2.5, 0.9, [3.2, 1.3, 0.35]);   // flames
        dmgSmoke(p.x - p.fx * 6, p.y - p.fy * 6, p.z - p.fz * 6, (0.75 - hullK) / 0.75, dt);
      }
      state.pickups.forEach((k, i) => {
        const m = pickupMeshes[i]; m.g.visible = k.alive; if (!k.alive) return;
        const c = PICKUP_COL[k.kind], blink = k.life < 3 ? 0.5 + 0.5 * Math.sin(k.life * 18) : 1;
        m.g.position.set(k.x, k.y + Math.sin(state.t * 2 + i) * 1.5, k.z); m.core.rotation.y += dt * 2.2; m.core.rotation.x += dt * 0.9;
        m.core.material.color.setRGB(c[0], c[1], c[2]); m.halo.material.color.setRGB(c[0] * blink, c[1] * blink, c[2] * blink);
      });
      for (let i = 0; i < MAXS; i++) {
        if (sLife[i] <= 0) { sAlpha[i] = sSize[i] = 0; continue; }   // no size either: an invisible puff still costs its pixels
        sLife[i] -= dt; const k = Math.max(0, sLife[i] / sMax[i]), j = i * 3, dr = Math.exp(-dt * 0.8);
        sV[j] *= dr; sV[j + 1] *= dr; sV[j + 2] *= dr; sP[j] += sV[j] * dt; sP[j + 1] += sV[j + 1] * dt; sP[j + 2] += sV[j + 2] * dt;
        sSize[i] = sSize0[i] + sGrow[i] * (sMax[i] - sLife[i]); sAlpha[i] = sA0[i] * Math.min(1, (1 - k) * 8) * k;
      }
      sGeo.attributes.position.needsUpdate = sGeo.attributes.aSize.needsUpdate = sGeo.attributes.aAlpha.needsUpdate = sGeo.attributes.aCol.needsUpdate = true;
      for (const f of flashes) { if (!f.visible) continue; f.userData.t += dt; const k = f.userData.t / 0.55; if (k >= 1) { f.visible = false; continue; } f.scale.setScalar(f.userData.size * (0.4 + k * 1.4)); const b = Math.pow(1 - k, 2) * 5; f.material.color.setRGB(b, b * 0.6, b * 0.25, THREE.LinearSRGBColorSpace); }

      // camera: behind the aircraft, or the pilot's head rolling with it
      shake *= Math.exp(-dt * 5); hit *= Math.exp(-dt * 4);
      const boostK = clamp((p.speed - state.tune.speed) / (state.tune.boost - state.tune.speed), 0, 1);
      { const want = title ? titleShift : 0; shiftNow += (want - shiftNow) * Math.min(1, dt * 4); if (Math.abs(shiftNow - want) < 0.001) shiftNow = want;
        const up = title ? titleLift : 0; liftNow += (up - liftNow) * Math.min(1, dt * 4); if (Math.abs(liftNow - up) < 0.001) liftNow = up;
        if (shiftNow || liftNow) camera.setViewOffset(cssW, cssH, -shiftNow * cssW, liftNow * cssH, cssW, cssH); else if (camera.view?.enabled) camera.clearViewOffset(); }
      if (title && !reduced) { const a = state.t * 0.18; const R = 23 * titleZoom; camPos.set(p.x + Math.cos(a) * R, p.y + R * (0.24 + Math.sin(a * 0.7) * 0.16), p.z + Math.sin(a) * R); }   // slow showcase orbit
      else if (view.chase && state.phase !== "over") camPos.lerp(v.set(p.x - p.fx * 25, p.y - p.fy * 25 + 6.5, p.z - p.fz * 25), Math.min(1, dt * 9));
      else camPos.set(p.x + p.fx * 1.4, p.y + p.fy * 1.4 + 0.8, p.z + p.fz * 1.4);
      const sh = reduced ? 0 : shake * 0.8;
      camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + (Math.random() - 0.5) * sh, camPos.z + (Math.random() - 0.5) * sh);
      if (title && !reduced) camera.lookAt(p.x, p.y + 1, p.z);
      else camera.rotation.set(p.pitch - (view.chase ? 0.1 : 0), -p.yaw, -p.bank * (reduced ? 0.12 : view.chase ? 0.25 : 0.4));
      const fov = 74 + boostK * 10; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld(); sky.position.copy(camera.position); sea.position.set(camera.position.x, 0, camera.position.z);

      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      let src = rtScene;
      for (let i = 0; i < bloomLevels; i++) { downMat.uniforms.t.value = src.texture; downMat.uniforms.px.value.set(1 / src.width, 1 / src.height); downMat.uniforms.thr.value = i === 0 ? 1 : 0; pass(downMat, down[i]); src = down[i]; }
      let acc = down[bloomLevels - 1];
      for (let i = bloomLevels - 2; i >= 0; i--) { upMat.uniforms.t.value = acc.texture; upMat.uniforms.add.value = down[i].texture; upMat.uniforms.px.value.set(1 / acc.width, 1 / acc.height); pass(upMat, up[i]); acc = up[i]; }
      finalMat.uniforms.t.value = rtScene.texture; finalMat.uniforms.b.value = acc?.texture ?? null; finalMat.uniforms.uRaysT.value = down[1]?.texture ?? null;
      finalMat.uniforms.uHull.value = playing ? 0.45 + 0.55 * p.hull / state.tune.hull : 1; finalMat.uniforms.uHit.value = hit; finalMat.uniforms.uExp.value = finalExposure;
      { const fu = finalMat.uniforms, era = state.tune?.era; fu.uGrade.value = era === "ww2" ? 1 : era === "korea" || era === "cold" ? 2 : era === "future" ? 3 : 0;
        fu.uFocus.value += ((playing && p.focusT > 0 ? 1 : 0) - fu.uFocus.value) * 0.12;
        fu.uBoost.value = reduced ? 0 : boostK; fu.uAspect.value = cssW / cssH;
        const sp = v.copy(sunDir).multiplyScalar(4000).add(camera.position).project(camera), facing = camera.getWorldDirection(cs).dot(sunDir);
        const on = facing > 0 && Math.abs(sp.x) < 1.2 && Math.abs(sp.y) < 1.2 && U.uNight.value === 0 && uInCloud.value < 0.5 ? (1 - Math.max(Math.abs(sp.x), Math.abs(sp.y)) / 1.2) : 0;
        fu.uSunS.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, on); }
      pass(finalMat, null);
    },
    dispose() {
      for (const r of [rtScene, ...down, ...up]) if (r) r.dispose();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      depthTex.dispose(); renderer.dispose();
    },
  };
}
