import * as THREE from "three";
import { CFG } from "./config.js";
import { AIRCRAFT, fullOutline, mirrorOutline } from "./aircraft.js";
import { MAX_BULLETS, MAX_MISSILES } from "./model.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);

import { hash2, terrainHeight, TERRAIN_PEAK } from "./terrain.js";
export { terrainHeight, TERRAIN_PEAK };

// ---------- aircraft meshes ----------
const shapeOf = (pts) => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
const slab = (pts, th, bevel) => new THREE.ExtrudeGeometry(shapeOf(pts), { depth: th, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, th / 2, 0);
const HOSTILE_HULL = [[0.17, 0.1, 0.1], [0.15, 0.13, 0.1], [0.2, 0.08, 0.09], [0.13, 0.12, 0.15]];
// Nose points down -z. `glow` is an optional texture for engine light; without it (tests, no DOM) the airframe is still complete.
export function buildAircraftGroup(aircraft, { hostile = false, glow = null } = {}) {
  const g = new THREE.Group(); g.name = `aircraft-${aircraft.id}`;
  const c = hostile ? HOSTILE_HULL[aircraft.id % 4] : aircraft.color;
  const skin = new THREE.MeshPhongMaterial({ color: lin(c[0], c[1], c[2]), specular: lin(0.3, 0.32, 0.35), shininess: 55 });
  const skin2 = new THREE.MeshPhongMaterial({ color: lin(c[0] * 0.78, c[1] * 0.78, c[2] * 0.8), specular: lin(0.25, 0.25, 0.28), shininess: 40 });
  const canopy = new THREE.MeshPhongMaterial({ color: lin(0.22, 0.15, 0.04), specular: lin(1, 0.9, 0.6), shininess: 140 });
  const dark = new THREE.MeshPhongMaterial({ color: lin(0.05, 0.05, 0.06), shininess: 10 });
  const add = (geo, mat) => g.add(new THREE.Mesh(geo, mat));
  add(slab(fullOutline(aircraft.body), 0.42, 0.14), skin);
  for (const s of [1, -1]) {
    add(slab(s > 0 ? aircraft.wing : mirrorOutline(aircraft.wing), 0.13, 0.04), skin2);
    add(slab(s > 0 ? aircraft.stab : mirrorOutline(aircraft.stab), 0.1, 0.03), skin2);
    add(new THREE.ExtrudeGeometry(shapeOf(aircraft.fin), { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045).rotateY(-Math.PI / 2).rotateZ(-aircraft.cant * s).translate(aircraft.finX * s, 0.2, 0), skin);
  }
  add(new THREE.SphereGeometry(1, 16, 10).scale(...aircraft.hump).translate(0, 0.3, -0.5), skin);
  add(new THREE.SphereGeometry(1, 12, 8).scale(0.4, 0.36, 1.05).translate(0, 0.72, -2.5), canopy);
  for (const [x, z, r] of aircraft.nozzles) {
    add(new THREE.CylinderGeometry(r, r * 0.85, 0.7, 12).rotateX(Math.PI / 2).translate(x, 0.12, z), dark);
    if (glow) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: hostile ? lin(2.6, 0.7, 0.3) : lin(0.9, 1.5, 2.6), blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set(x, 0.1, z + 0.5); f.scale.setScalar(1.1); g.add(f); }
  }
  // flat coloured underglow so friend and foe read at a glance
  const rim = new THREE.Mesh(new THREE.ShapeGeometry([shapeOf(fullOutline(aircraft.body)), shapeOf(aircraft.wing), shapeOf(mirrorOutline(aircraft.wing)), shapeOf(aircraft.stab), shapeOf(mirrorOutline(aircraft.stab))]).rotateX(Math.PI / 2).scale(1.16, 1, 1.1),
    new THREE.MeshBasicMaterial({ color: hostile ? lin(1.9, 0.25, 0.3) : lin(0.2, 1.3, 1.8), transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  rim.position.y = -0.5; g.add(rim);
  g.userData.paint = { skin, skin2, base: c };
  g.rotation.order = "YXZ"; g.scale.setScalar(1.5);
  return g;
}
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
  return g;
}

function pose(mesh, o, bank) { mesh.position.set(o.x, o.y, o.z); mesh.rotation.set(Math.asin(clamp(o.fy, -1, 1)), -Math.atan2(o.fx, -o.fz), -bank); }

// ---------- shaders ----------
const NOISE = `
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
  uniform float uTime; const vec3 SUN=vec3(-.4472,.4969,-.7354), HAZE=vec3(.36,.52,.76);
  vec3 hazed(vec3 c,float d){ return mix(c,HAZE,1.-exp(-d*.00013)); }`;
const QUAD_VS = "varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
const MAP_HALF = 5120, MAP_RES = 384;

export function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;   // the final pass does its own tone map and gamma
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.6, 16000);
  camera.rotation.order = "YXZ";
  const U = { uTime: { value: 0 }, uDepth: { value: null } };
  let smokeMat = null;
  scene.add(new THREE.HemisphereLight(lin(0.6, 0.76, 1), lin(0.1, 0.22, 0.32), 1.0));
  { const sun = new THREE.DirectionalLight(lin(1, 0.95, 0.85), 2.2); sun.position.set(-45, 50, -74); scene.add(sun); }

  const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: "varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: NOISE + `varying vec3 vD;
      void main(){ vec3 d=normalize(vD); float h=d.y, m=dot(d,SUN);
        vec3 c=mix(HAZE,vec3(.05,.17,.46),pow(clamp(h,0.,1.),.42));
        c+=vec3(1.,.8,.55)*pow(max(m,0.),10.)*.3+vec3(5.,4.4,3.2)*smoothstep(.9993,.9998,m);
        vec2 cp=d.xz/(max(h,0.)+.16)*1.1; float ci=fbm(cp*1.4+vec2(uTime*.004,0.))+.4*fbm(cp*4.);
        c=mix(c,vec3(.9,.92,.96),smoothstep(.66,1.05,ci)*.3*smoothstep(.02,.3,h));
        if(h<0.) c=HAZE;
        gl_FragColor=vec4(c,1.); }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // heights sampled once: they displace the island mesh and tell the water how deep it is
  const heights = new Float32Array(MAP_RES * MAP_RES);
  for (let j = 0; j < MAP_RES; j++) for (let i = 0; i < MAP_RES; i++) heights[j * MAP_RES + i] = terrainHeight((i / (MAP_RES - 1) * 2 - 1) * MAP_HALF, (j / (MAP_RES - 1) * 2 - 1) * MAP_HALF);
  const depthTex = new THREE.DataTexture(heights, MAP_RES, MAP_RES, THREE.RedFormat, THREE.FloatType);
  depthTex.minFilter = depthTex.magFilter = THREE.LinearFilter; depthTex.needsUpdate = true; U.uDepth.value = depthTex;
  const landGeo = new THREE.PlaneGeometry(MAP_HALF * 2, MAP_HALF * 2, MAP_RES - 1, MAP_RES - 1).rotateX(-Math.PI / 2);
  { const pos = landGeo.attributes.position; for (let k = 0; k < pos.count; k++) pos.setY(k, Math.max(-8, heights[k])); landGeo.computeVertexNormals(); }
  const land = new THREE.Mesh(landGeo, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: "varying vec3 vW,vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
    fragmentShader: NOISE + `varying vec3 vW,vN;
      void main(){ vec3 n=normalize(vN); float h=vW.y, tex=vn(vW.xz*.13)*.5+vn(vW.xz*.4)*.5, slope=1.-n.y;
        vec3 c=mix(vec3(.5,.45,.33),vec3(.13,.24,.1),smoothstep(1.2,4.,h+tex*2.));
        c=mix(c,vec3(.045,.12,.065),smoothstep(6.,14.,h+tex*5.)*.85);
        c=mix(c,vec3(.3,.29,.27),max(smoothstep(30.,44.,h+tex*6.),smoothstep(.25,.5,slope)));
        float sun=max(dot(n,SUN),0.); c*=(.4+1.25*sun)*(.86+.28*tex); c=mix(c,c*vec3(.75,.85,1.1),.35*(1.-sun));
        gl_FragColor=vec4(hazed(c,length(cameraPosition-vW)),1.); }` }));
  land.frustumCulled = false; scene.add(land);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(26000, 26000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: "varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}",
    fragmentShader: NOISE + `uniform sampler2D uDepth; varying vec3 vW;
      void main(){ float dist=length(cameraPosition-vW), lod=smoothstep(4200.,500.,dist), t=uTime; vec2 uv=vW.xz/${(MAP_HALF * 2).toFixed(1)}+.5;
        float bed=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?-60.:texture2D(uDepth,uv).r, depth=clamp(-bed/18.,0.,1.);
        vec3 V=normalize(cameraPosition-vW); vec2 q=vW.xz*.035;
        float a=vn(q+vec2(t*.6,t*.3))+.5*vn(q*2.3-vec2(t*.5,t*.8)), b=vn(q+vec2(5.2-t*.4,1.3+t*.5))+.5*vn(q*2.3+vec2(t*.7,3.1));
        vec3 wn=normalize(vec3((a-.75)*.35*lod,1.,(b-.75)*.35*lod));
        vec3 c=mix(vec3(.04,.27,.3),vec3(.008,.05,.115),pow(depth,.5))*(.9+.15*a);
        c=mix(c,vec3(.34,.5,.72),(.02+.98*pow(1.-max(dot(wn,V),0.),5.))*.7);
        c+=vec3(3.,2.7,2.)*pow(max(dot(reflect(-V,wn),SUN),0.),260.)*.8;
        float surf=smoothstep(4.5,0.,-bed)*(.5+.5*sin(bed*1.6-t*2.5+vn(vW.xz*.06)*6.));
        c=mix(c,vec3(.7,.8,.82),clamp(surf,0.,1.)*.75);
        gl_FragColor=vec4(hazed(c,dist),1.); }` }));
  scene.add(sea);

  // cumulus to fly around and through
  const NC = 70, cloudGeo = new THREE.InstancedBufferGeometry();
  cloudGeo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); cloudGeo.instanceCount = NC;
  { const cp = new Float32Array(NC * 4); for (let i = 0; i < NC; i++) { const a = hash2(i, 1) * 6.283, r = 300 + hash2(i, 2) * 3200; cp.set([Math.cos(a) * r, 240 + hash2(i, 3) * 300, Math.sin(a) * r, 130 + hash2(i, 4) * 190], i * 4); }
    cloudGeo.setAttribute("cP", new THREE.InstancedBufferAttribute(cp, 4)); }
  const clouds = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
    vertexShader: "attribute vec4 cP;varying vec2 vU;varying float vD,vS;void main(){vec4 mv=viewMatrix*vec4(cP.xyz,1.);mv.xy+=position.xy*cP.w*vec2(1.5,1.);vU=position.xy;vD=-mv.z;vS=cP.w;gl_Position=projectionMatrix*mv;}",
    fragmentShader: NOISE + `varying vec2 vU; varying float vD,vS;
      void main(){ float n=vn(vU*2.2+vS)+.5*vn(vU*5.+vS*2.); float a=smoothstep(1.,.25,length(vU)+(.75-n)*.45)*smoothstep(1.,.72,max(abs(vU.x),abs(vU.y)));
        vec3 c=mix(vec3(.5,.57,.7),vec3(.94,.95,.96),clamp(.5+vU.y*.5+(n-.75)*.5,0.,1.));
        gl_FragColor=vec4(hazed(c,vD),a*.62*smoothstep(20.,vS*1.4,vD)*exp(-vD*.00022)); }` }));
  clouds.frustumCulled = false; clouds.renderOrder = 3; scene.add(clouds);

  const glow = (() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 64;
    const c2 = cv.getContext("2d"), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "#fff"); gr.addColorStop(0.3, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv);
  })();
  const additive = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false };
  const playerMeshes = AIRCRAFT.map((a) => { const m = buildAircraftGroup(a, { glow }); m.visible = false; scene.add(m); return m; });
  const makeTrail = (n, col) => {
    const pos = new Float32Array(n * 3), c = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { const k = Math.pow(1 - i / (n - 1), 2); c.set([col[0] * k, col[1] * k, col[2] * k], i * 3); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ vertexColors: true, ...additive })); line.frustumCulled = false; line.visible = false; scene.add(line);
    return { line, live: false, reset(o) { for (let i = 0; i < n; i++) pos.set([o.x, o.y, o.z], i * 3); }, push(o) { pos.copyWithin(3, 0, (n - 1) * 3); pos[0] = o.x; pos[1] = o.y; pos[2] = o.z; geo.attributes.position.needsUpdate = true; } };
  };
  const enemyMeshes = Array.from({ length: CFG.maxEnemies }, (_, i) => { const m = buildAircraftGroup(AIRCRAFT[i % 4], { hostile: true, glow }); m.visible = false; scene.add(m); return m; });
  const enemyTrails = enemyMeshes.map(() => makeTrail(30, [2.6, 2.7, 3]));
  const missileTrails = Array.from({ length: MAX_MISSILES }, () => makeTrail(18, [2.6, 1.8, 0.8]));
  const missileGlows = missileTrails.map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(4, 2.4, 0.8), ...additive })); s.scale.setScalar(5); s.visible = false; scene.add(s); return s; });

  const bPos = new Float32Array(MAX_BULLETS * 6), bCol = new Float32Array(MAX_BULLETS * 6), bGeo = new THREE.BufferGeometry();
  bGeo.setAttribute("position", new THREE.BufferAttribute(bPos, 3)); bGeo.setAttribute("color", new THREE.BufferAttribute(bCol, 3));
  for (const obj of [new THREE.LineSegments(bGeo, new THREE.LineBasicMaterial({ vertexColors: true, ...additive })), new THREE.Points(bGeo, new THREE.PointsMaterial({ map: glow, vertexColors: true, size: 7, ...additive }))]) { obj.frustumCulled = false; scene.add(obj); }

  const MAXP = 900, pP = new Float32Array(MAXP * 3), pV = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP), pMax = new Float32Array(MAXP), pBase = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pP, 3)); pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
  { const pts = new THREE.Points(pGeo, new THREE.PointsMaterial({ map: glow, vertexColors: true, size: 5, ...additive })); pts.frustumCulled = false; scene.add(pts); }
  let pNext = 0;
  const burst = (o, n, speed, life, col) => { for (let k = 0; k < n; k++) { const i = pNext; pNext = (pNext + 1) % MAXP; const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), s = speed * (0.25 + Math.random());
    pP.set([o.x, o.y, o.z], i * 3); pV.set([Math.cos(a) * r * s, z * s, Math.sin(a) * r * s], i * 3); pLife[i] = pMax[i] = life * (0.5 + Math.random()); pBase.set(col, i * 3); } };
  const flashes = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: lin(0, 0, 0), ...additive })); s.visible = false; s.userData.t = 9; scene.add(s); return s; });
  let fNext = 0;
  const blast = (o, size) => { const f = flashes[fNext]; fNext = (fNext + 1) % flashes.length; f.position.set(o.x, o.y, o.z); f.userData.t = 0; f.userData.size = size; f.visible = true; burst(o, 70, 95, 1.1, [5, 2.2, 0.6]); burst(o, 40, 40, 1.6, [2.5, 0.5, 1.6]); };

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
  const emit = (rate, dt) => Math.random() < rate * dt;
  const jit = (k) => (Math.random() - 0.5) * k;

  // ---------- post: HDR scene, dual-filter bloom, tone map ----------
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null), quadScene = new THREE.Scene(), quadCam = new THREE.Camera(); quad.frustumCulled = false; quadScene.add(quad);
  const downMat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } }, vertexShader: QUAD_VS,
    fragmentShader: "uniform sampler2D t;uniform vec2 px;uniform float thr;varying vec2 vUv;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}void main(){vec3 c=(s(0.,0.)*4.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.))/8.;if(thr>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(thr,thr+.7,l);c=min(c,vec3(14.));}gl_FragColor=vec4(c,1.);}" });
  const upMat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, add: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: QUAD_VS,
    fragmentShader: "uniform sampler2D t,add;uniform vec2 px;varying vec2 vUv;vec3 s(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}void main(){vec3 c=(s(-2.,0.)+s(2.,0.)+s(0.,-2.)+s(0.,2.)+2.*(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.)))/12.;gl_FragColor=vec4(c+texture2D(add,vUv).rgb,1.);}" });
  const finalMat = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, b: { value: null }, uHull: { value: 1 }, uHit: { value: 0 }, uTime: U.uTime }, vertexShader: QUAD_VS,
    fragmentShader: `uniform sampler2D t,b;uniform float uHull,uHit,uTime;varying vec2 vUv;
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 d=vUv-.5;vec3 c=texture2D(t,vUv).rgb+texture2D(b,vUv).rgb*.16;
        float R=mix(.62,1.3,uHull);c*=mix(.1,1.,smoothstep(R,R-.6,length(d)*1.25))*1.1;c+=vec3(1.,.08,.3)*uHit*(.1+dot(d,d)*2.2);
        c=aces(c);float g=dot(c,vec3(.3,.59,.11));c=clamp(mix(vec3(g),c,1.12),0.,1.);
        gl_FragColor=vec4(pow(c,vec3(1./2.2))+(h21(vUv*917.+fract(uTime)*31.)-.5)*.014,1.);}` });
  let rtScene = null, down = [], up = [], cssW = 1, cssH = 1;
  const LEVELS = 5, pass = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };
  function buildTargets(w, h) {
    for (const r of [rtScene, ...down, ...up]) if (r) r.dispose(); down = []; up = [];
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    rtScene = new THREE.WebGLRenderTarget(w, h, { ...opt, samples: 4, depthBuffer: true });
    for (let i = 0; i < LEVELS; i++) { const ww = Math.max(2, w >> (i + 1)), hh = Math.max(2, h >> (i + 1)); down.push(new THREE.WebGLRenderTarget(ww, hh, { ...opt, depthBuffer: false })); up.push(new THREE.WebGLRenderTarget(ww, hh, { ...opt, depthBuffer: false })); }
  }

  // pickups: a spinning crystal inside a soft glow, coloured by kind
  const PICKUP_COL = { repair: [0.3, 2.2, 0.9], missiles: [2.6, 1.9, 0.4], overdrive: [0.4, 1.8, 3] };
  const pickupMeshes = Array.from({ length: CFG.maxPickups }, () => {
    const g = new THREE.Group(), core = new THREE.Mesh(new THREE.OctahedronGeometry(3.2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, ...additive })); halo.scale.setScalar(22);
    g.add(core, halo); g.visible = false; scene.add(g); return { g, core, halo };
  });
  const shipMeshes = Array.from({ length: CFG.maxEnemies }, () => { const m = buildShipGroup(); m.visible = false; scene.add(m); return m; });

  const camPos = new THREE.Vector3(0, 215, 540), v = new THREE.Vector3(), cs = new THREE.Vector3();
  let reduced = false, shake = 0, hit = 0, shownAircraft = -1;
  const toScreen = (vec) => { cs.copy(vec).applyMatrix4(camera.matrixWorldInverse); const cx = cs.x, cy = cs.y, cz = cs.z; vec.project(camera);
    return { x: (vec.x * 0.5 + 0.5) * cssW, y: (-vec.y * 0.5 + 0.5) * cssH, on: cz < -1 && Math.abs(vec.x) < 0.96 && Math.abs(vec.y) < 0.94, cx, cy }; };

  return {
    resize(width, height, dpr) {
      cssW = Math.max(1, width); cssH = Math.max(1, height); const pr = Math.min(dpr || 1, 1.5);
      if (smokeMat) smokeMat.uniforms.uScale.value = cssH * pr / (2 * Math.tan((camera.fov * Math.PI) / 360));
      renderer.setPixelRatio(pr); renderer.setSize(cssW, cssH, false); camera.aspect = cssW / cssH; camera.updateProjectionMatrix();
      buildTargets(Math.floor(cssW * pr), Math.floor(cssH * pr));
    },
    setReducedMotion(flag) { reduced = Boolean(flag); },
    // repaint the player's aircraft; null colours restore each aircraft's own
    setLivery(livery) {
      for (const m of playerMeshes) {
        const { skin, skin2, base } = m.userData.paint;
        if (!livery?.hull) { skin.color.copy(lin(base[0], base[1], base[2])); skin2.color.copy(lin(base[0] * 0.78, base[1] * 0.78, base[2] * 0.8)); continue; }
        // livery colours are authored in sRGB, like their CSS swatches
        skin.color.setRGB(livery.hull[0], livery.hull[1], livery.hull[2], THREE.SRGBColorSpace); skin2.color.setRGB(livery.trim[0], livery.trim[1], livery.trim[2], THREE.SRGBColorSpace);
      }
    },
    // Screen position of a world point, in CSS pixels; `on` is false when it is behind the camera or off the edge.
    project(x, y, z) { return toScreen(v.set(x, y, z)); },
    // Screen position of a direction from the eye, for horizon-relative symbology.
    projectDir(dx, dy, dz) { return toScreen(v.set(dx, dy, dz).multiplyScalar(900).add(camera.position)); },
    render(state, events, view, dt) {
      const p = state.player, playing = state.phase === "playing";
      U.uTime.value = state.t;
      for (const e of events) {
        if (e.type === "hit") burst(e, 5, 30, 0.4, [4, 3, 1.5]);
        else if (e.type === "pickup") burst(e, 40, 45, 0.8, [0.7, 2.2, 2.6]);
        else if (e.type === "kill") {
          blast(e, e.boss ? 160 : e.ace ? 90 : 70); shake = Math.max(shake, e.boss ? 1 : 0.5);
          for (let k = 0; k < (e.boss ? 40 : 18); k++) puff(e.x + jit(6), e.y + jit(6), e.z + jit(6), jit(30), jit(20) + 4, jit(30), 3 + Math.random() * 2, 6, 7, 0.55, [0.06, 0.055, 0.05]);
          if (e.ground) for (let k = 0; k < 24; k++) puff(e.x + jit(10), 1, e.z + jit(10), jit(14), 18 + Math.random() * 22, jit(14), 1.6, 4, 9, 0.7, [0.85, 0.9, 0.95]);
        }
        else if (e.type === "missileEnd") burst(e, 14, 40, 0.5, [4, 2, 0.6]);
        else if (e.type === "hurt") { hit = 1; shake = Math.max(shake, 0.6); }
        else if (e.type === "over") blast(e, 110);
      }
      if (shownAircraft !== state.aircraftId) { shownAircraft = state.aircraftId; playerMeshes.forEach((m, i) => { if (i !== shownAircraft) m.visible = false; }); }
      const own = playerMeshes[state.aircraftId]; own.visible = view.chase && playing; if (own.visible) pose(own, p, p.bank);
      state.enemies.forEach((e, i) => {
        const m = enemyMeshes[i], tr = enemyTrails[i]; m.visible = tr.line.visible = e.alive;
        const ship = shipMeshes[i]; ship.visible = e.alive && e.ground;
        if (!e.alive) { tr.live = false; return; }
        const hurt = 1 - e.hp / e.max;
        if (e.ground) {
          m.visible = tr.line.visible = false; tr.live = false; pose(ship, e, 0);
          // bow wave and wake on the water, smoke once it is damaged
          if (emit(14, dt)) puff(e.x - e.fx * 14 + jit(3), 0.6, e.z - e.fz * 14 + jit(3), -e.fx * 3 + jit(2), 0.2, -e.fz * 3 + jit(2), 4, 3, 2.4, 0.5, [0.8, 0.88, 0.92]);
          if (hurt > 0.4 && emit(10 * hurt, dt)) puff(e.x + jit(3), 8, e.z + jit(3), jit(3), 9, jit(3), 4, 4, 5, 0.6, [0.05, 0.05, 0.05]);
          return;
        }
        m.scale.setScalar(e.boss ? 3.1 : e.ace ? 1.9 : 1.5); pose(m, e, e.bank);
        if (hurt > 0.45 && emit(26 * hurt, dt)) puff(e.x - e.fx * 4 + jit(1.5), e.y - e.fy * 4 + jit(1.5), e.z - e.fz * 4 + jit(1.5), jit(3), 2, jit(3), 1.6, 1.6, 3.2, 0.55 * hurt, hurt > 0.75 ? [0.04, 0.035, 0.03] : [0.3, 0.3, 0.32]);
        v.set(e.x - e.fx * 2.6, e.y - e.fy * 2.6, e.z - e.fz * 2.6); if (!tr.live) { tr.live = true; tr.reset(v); } tr.push(v);
      });
      state.missiles.forEach((m, i) => { const tr = missileTrails[i]; tr.line.visible = missileGlows[i].visible = m.alive; if (!m.alive) { tr.live = false; return; } if (!tr.live) { tr.live = true; tr.reset(m); } tr.push(m); missileGlows[i].position.set(m.x, m.y, m.z);
        if (emit(45, dt)) puff(m.x - m.fx * 2 + jit(0.6), m.y - m.fy * 2 + jit(0.6), m.z - m.fz * 2 + jit(0.6), jit(2), 0.6, jit(2), 1.8, 1.1, 2.2, 0.45, [0.78, 0.8, 0.84]); });
      state.bullets.forEach((b, i) => {
        if (!b.alive) { bPos.fill(0, i * 6, i * 6 + 6); return; }
        const k = 0.045, c = b.hostile ? [6, 0.9, 2.4] : [1.2, 4.5, 6];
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
        if (hullK < 0.4 && emit(30 * (1 - hullK), dt)) puff(p.x - p.fx * 6 + jit(1), p.y - p.fy * 6 + jit(1), p.z - p.fz * 6 + jit(1), jit(3), 2, jit(3), 1.4, 1.4, 3, 0.5, [0.08, 0.075, 0.07]);
      }
      state.pickups.forEach((k, i) => {
        const m = pickupMeshes[i]; m.g.visible = k.alive; if (!k.alive) return;
        const c = PICKUP_COL[k.kind], blink = k.life < 3 ? 0.5 + 0.5 * Math.sin(k.life * 18) : 1;
        m.g.position.set(k.x, k.y + Math.sin(state.t * 2 + i) * 1.5, k.z); m.core.rotation.y += dt * 2.2; m.core.rotation.x += dt * 0.9;
        m.core.material.color.setRGB(c[0], c[1], c[2]); m.halo.material.color.setRGB(c[0] * blink, c[1] * blink, c[2] * blink);
      });
      for (let i = 0; i < MAXS; i++) {
        if (sLife[i] <= 0) { sAlpha[i] = 0; continue; }
        sLife[i] -= dt; const k = Math.max(0, sLife[i] / sMax[i]), j = i * 3, dr = Math.exp(-dt * 0.8);
        sV[j] *= dr; sV[j + 1] *= dr; sV[j + 2] *= dr; sP[j] += sV[j] * dt; sP[j + 1] += sV[j + 1] * dt; sP[j + 2] += sV[j + 2] * dt;
        sSize[i] = sSize0[i] + sGrow[i] * (sMax[i] - sLife[i]); sAlpha[i] = sA0[i] * Math.min(1, (1 - k) * 8) * k;
      }
      sGeo.attributes.position.needsUpdate = sGeo.attributes.aSize.needsUpdate = sGeo.attributes.aAlpha.needsUpdate = sGeo.attributes.aCol.needsUpdate = true;
      for (const f of flashes) { if (!f.visible) continue; f.userData.t += dt; const k = f.userData.t / 0.55; if (k >= 1) { f.visible = false; continue; } f.scale.setScalar(f.userData.size * (0.4 + k * 1.4)); const b = Math.pow(1 - k, 2) * 5; f.material.color.setRGB(b, b * 0.6, b * 0.25, THREE.LinearSRGBColorSpace); }

      // camera: behind the aircraft, or the pilot's head rolling with it
      shake *= Math.exp(-dt * 5); hit *= Math.exp(-dt * 4);
      const boostK = clamp((p.speed - state.tune.speed) / (state.tune.boost - state.tune.speed), 0, 1);
      if (view.chase && state.phase !== "over") camPos.lerp(v.set(p.x - p.fx * 25, p.y - p.fy * 25 + 6.5, p.z - p.fz * 25), Math.min(1, dt * 9));
      else camPos.set(p.x + p.fx * 1.4, p.y + p.fy * 1.4 + 0.8, p.z + p.fz * 1.4);
      const sh = reduced ? 0 : shake * 0.8;
      camera.position.set(camPos.x + (Math.random() - 0.5) * sh, camPos.y + (Math.random() - 0.5) * sh, camPos.z + (Math.random() - 0.5) * sh);
      camera.rotation.set(p.pitch - (view.chase ? 0.1 : 0), -p.yaw, -p.bank * (reduced ? 0.12 : view.chase ? 0.25 : 0.4));
      const fov = 74 + boostK * 10; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
      camera.updateMatrixWorld(); sky.position.copy(camera.position); sea.position.set(camera.position.x, 0, camera.position.z);

      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      let src = rtScene;
      for (let i = 0; i < LEVELS; i++) { downMat.uniforms.t.value = src.texture; downMat.uniforms.px.value.set(1 / src.width, 1 / src.height); downMat.uniforms.thr.value = i === 0 ? 1 : 0; pass(downMat, down[i]); src = down[i]; }
      let acc = down[LEVELS - 1];
      for (let i = LEVELS - 2; i >= 0; i--) { upMat.uniforms.t.value = acc.texture; upMat.uniforms.add.value = down[i].texture; upMat.uniforms.px.value.set(1 / acc.width, 1 / acc.height); pass(upMat, up[i]); acc = up[i]; }
      finalMat.uniforms.t.value = rtScene.texture; finalMat.uniforms.b.value = acc.texture;
      finalMat.uniforms.uHull.value = playing ? 0.45 + 0.55 * p.hull / state.tune.hull : 1; finalMat.uniforms.uHit.value = hit;
      pass(finalMat, null);
    },
    dispose() {
      for (const r of [rtScene, ...down, ...up]) if (r) r.dispose();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      depthTex.dispose(); renderer.dispose();
    },
  };
}
