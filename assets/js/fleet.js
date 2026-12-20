// GRI Fleet page: one WebGL renderer, three procedural vehicles (scene swap), ops map + status board.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad = (n) => String(n).padStart(2, "0");
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Vehicle copy                                                         */
/* ------------------------------------------------------------------ */
const VEHICLES = {
  truck: {
    idx: "01 / 03", code: "GRI-T-0217", name: "Pod Hauler", zh: "冷链胶囊运输车", status: "38 units in service",
    desc: "The long-haul carrier for finished sleeves. An autonomous electric cab tows a pressurised, frosted envelope of nine pillowed cells. Inside, twenty-four sprung cradles hold each sleeve at +4.0 °C, cushioned against every pothole between Campus 01 and the Shenzhen store. When the pod is occupied, it glows.",
    spec: [["Drive", "Electric, tri-motor, 820 kWh"], ["Range", "640 km laden"], ["Payload", "24 sleeves in sprung cradles"], ["Cold chain", "+4.0 °C ±0.3 · −80 °C vault drawer"], ["Top speed", "105 km/h (limited)"], ["Charge", "10–80 % in 32 min"], ["Envelope", "9-cell frosted TPU, 0.12 bar"], ["Length", "18.2 m · 4.0 m high"], ["Autonomy", "Level 4 on campus, escorted in city"]],
    gallery: [["truck-hero", "GRI-T-0217 / Campus 01, winter dispatch"], ["truck-details", "Cab front / umbilical junction / tandem"], ["van-luminous-box", "GRI-V light van / luminous cargo box"], ["cryo-transport-case", "Cryo transport case / −196 °C"]],
    hud: { park: "Parked / Bay 03", drive: "En route / Gate G1 → Shenzhen", temp: "Pod +4.0 °C", top: 88 },
  },
  bike: {
    idx: "02 / 03", code: "GRI-B-0102", name: "Campus Courier", zh: "园区快递单车", status: "121 units in service",
    desc: "The last hundred metres. A pedal-assist courier bike built around a hubless front wheel and a single translucent mast that carries the battery and the 基 seal. Riders run vials, slides and small cryo packs between benches faster than any lift, and hand off by tapping the cockpit to the recipient's badge.",
    spec: [["Drive", "Mid-drive assist, 250 W, 720 Wh"], ["Range", "120 km assisted"], ["Payload", "18 kg rack + cryo backpack"], ["Cold chain", "+2 to +8 °C pack · −20 °C insert"], ["Top speed", "25 km/h assisted"], ["Frame", "Monocoque composite, hubless front"], ["Weight", "21.4 kg"], ["Hand-off", "NFC cockpit, biometric grip"]],
    gallery: [["bike-hero", "GRI-B / studio"], ["bike-details", "Cockpit / 基 mast / hubless front"], ["bike-ride-campus", "Courier run / Campus 01"], ["bike-courier-wall", "Bike wall / B2"], ["courier-backpack", "Courier backpack"], ["courier-cryo-backpack", "Cryo backpack / +4 °C"]],
    hud: { park: "Racked / Bike wall B2", drive: "Courier run / C1 → B2", temp: "Pack +4.2 °C", top: 25 },
  },
  moto: {
    idx: "03 / 03", code: "GRI-M-0311", name: "Bio-sample Courier", zh: "生物样本运输摩托", status: "55 units in service",
    desc: "A sealed, rolling cassette. The white body is not a fairing: it is a 60-litre three-zone cold box that lifts off as one piece at the bench. Built for city runs between hospitals, clinics and GRI, it is quick, quiet and scannable from across the street by its manifest QR.",
    spec: [["Drive", "Rear hub motor, 11 kW, 9.6 kWh"], ["Range", "180 km city"], ["Payload", "60 L sealed cassette · 25 kg"], ["Cold chain", "Three zones: −20 · +4 · +37 °C"], ["Top speed", "110 km/h"], ["Charge", "0–80 % in 40 min"], ["Weight", "168 kg"], ["Custody", "Seal + QR manifest, 1 Hz telemetry"]],
    gallery: [["motorbike-hero", "GRI-M / city edition"], ["van-luminous-box", "Luminous cargo box / 生物样本运输"], ["cryo-transport-case", "Cryo transport case"], ["courier-cryo-backpack", "Rider cryo backpack"]],
    hud: { park: "Docked / Clinic run standby", drive: "City run / Hospital 7 → V1", temp: "Zones −20 / +4 / +37 °C", top: 72 },
  },
};

/* ------------------------------------------------------------------ */
/* Canvas decals                                                        */
/* ------------------------------------------------------------------ */
const GLYPH_R = [[356, 149, 63, 451], [716, 149, 63, 451], [215, 227, 706, 63], [400, 342, 335, 64], [400, 458, 335, 64], [150, 573, 835, 64], [536, 677, 63, 273], [317, 767, 501, 63], [202, 921, 732, 63]];
const GLYPH_P = [[[297, 708], [414, 637], [457, 680], [336, 765]], [[679, 680], [721, 637], [837, 708], [797, 765]]];
const FONT_MONO = '"IBM Plex Mono", Menlo, monospace';
const FONT_ZH = '"Hiragino Sans GB", "Noto Sans SC", "PingFang SC", sans-serif';

function rr(c, x, y, w, h, r) {
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function drawGlyph(c, x, y, size, color) {
  const s = size / 1135;
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = color;
  for (const [a, b, w, h] of GLYPH_R) { c.beginPath(); rr(c, a, b, w, h, 13); c.fill(); }
  for (const p of GLYPH_P) { c.beginPath(); p.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill(); }
  c.restore();
}
function drawMark(c, x, y, size) {
  c.fillStyle = "#11171E"; c.beginPath(); rr(c, x, y, size, size, size * 0.2); c.fill();
  drawGlyph(c, x, y, size, "#FAFAFA");
}
function canvasTex(w, h, draw) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const c = cv.getContext("2d"); draw(c, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function decal(tex, w, h, opt = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: opt.rough ?? 0.45, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  if (opt.emissive) { m.emissive = new THREE.Color(opt.emissive); m.emissiveMap = tex; m.emissiveIntensity = opt.ei ?? 1; }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.userData.decal = true; mesh.renderOrder = 2;
  return mesh;
}
/** a decal on the +z side and a mirrored copy on the −z side */
function twoSided(group, makeTex, w, h, x, y, zAbs, opt) {
  const tex = makeTex();
  const a = decal(tex, w, h, opt); a.position.set(x, y, zAbs); group.add(a);
  const b = decal(tex, w, h, opt); b.position.set(x, y, -zAbs); b.rotation.y = Math.PI; group.add(b);
  return [a, b];
}
function qrTex(seed) {
  return canvasTex(256, 256, (c) => {
    const r = rng(seed), n = 25, s = 256 / (n + 4);
    c.fillStyle = "#FAFAFA"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#11171E";
    const finder = (fx, fy) => {
      c.fillRect((fx + 2) * s, (fy + 2) * s, 7 * s, 7 * s); c.fillStyle = "#FAFAFA";
      c.fillRect((fx + 3) * s, (fy + 3) * s, 5 * s, 5 * s); c.fillStyle = "#11171E";
      c.fillRect((fx + 4) * s, (fy + 4) * s, 3 * s, 3 * s);
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const inF = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
      if (!inF && r() > 0.52) c.fillRect((i + 2) * s, (j + 2) * s, s + 0.5, s + 0.5);
    }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
  });
}
function barcode(c, x, y, w, h, seed) {
  const r = rng(seed); let px = x;
  c.fillStyle = "#11171E";
  while (px < x + w) { const bw = 1 + Math.floor(r() * 4); if (r() > 0.4) c.fillRect(px, y, bw, h); px += bw + 1 + Math.floor(r() * 2); }
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                     */
/* ------------------------------------------------------------------ */
function makeMats() {
  return {
    white: new THREE.MeshPhysicalMaterial({ color: 0xf2f2f0, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.16 }),
    matte: new THREE.MeshStandardMaterial({ color: 0xebebe8, roughness: 0.62 }),
    ink: new THREE.MeshStandardMaterial({ color: 0x161b21, roughness: 0.55, metalness: 0.15 }),
    satin: new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.3, metalness: 0.55 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, side: THREE.DoubleSide }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1015, roughness: 0.04, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xb4b9c0, roughness: 0.25, metalness: 0.95 }),
    grey: new THREE.MeshPhysicalMaterial({ color: 0x4d535b, roughness: 0.35, metalness: 0.1, transmission: 0.25, thickness: 0.05, clearcoat: 0.6 }),
    hazard: new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.4, emissive: 0xf2c230, emissiveIntensity: 0.05 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1d6, emissiveIntensity: 1.6, roughness: 0.25 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b1015, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.2 }),
  };
}
function rbox(w, h, d, r, mat, x = 0, y = 0, z = 0, seg = 4) {
  const rad = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, Math.max(rad, 1e-3)), mat);
  m.position.set(x, y, z); return m;
}
/** rounded bar between two XY points */
function bar(ax, ay, bx, by, h, d, mat, z = 0, r = 0.012) {
  const len = Math.hypot(bx - ax, by - ay);
  const m = rbox(len, h, d, r, mat, (ax + bx) / 2, (ay + by) / 2, z, 3);
  m.rotation.z = Math.atan2(by - ay, bx - ax); return m;
}
function rod(a, b, rad, mat, seg = 12) {
  const d = new THREE.Vector3().subVectors(b, a); const len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, seg), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); return m;
}
function tyreGeo(r, width, tube, n = 3.2, seg = 72) {
  const pts = [], cx = r - tube / 2, a = tube / 2, b = width / 2, N = 40;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(new THREE.Vector2(cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)));
  }
  const g = new THREE.LatheGeometry(pts, seg); g.rotateX(Math.PI / 2); return g;
}
function treadTex(blocks, knobby) {
  const t = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = "#777"; c.fillRect(0, 0, w, h);
    const bw = w / blocks;
    for (let i = 0; i < blocks; i++) {
      c.fillStyle = "#fff";
      if (knobby) {
        const off = i % 2 ? 6 : 0;
        for (const y0 of [4 + off, h - 26 - off]) c.fillRect(i * bw + 3, y0, bw * 0.55, 18);
        c.fillRect(i * bw + bw * 0.3, i % 2 ? 30 : 38, bw * 0.4, 12); c.fillRect(i * bw + bw * 0.3, h - (i % 2 ? 42 : 50), bw * 0.4, 12);
      } else {
        c.fillRect(i * bw, 0, bw * 0.7, 22); c.fillRect(i * bw, h - 22, bw * 0.7, 22);
      }
    }
  });
  t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function makeWheel({ r, width, tube, m, tread, hub }) {
  const g = new THREE.Group(), spin = new THREE.Group(); g.add(spin);
  const mat = tread ? m.rubber.clone() : m.rubber;
  if (tread) { mat.bumpMap = tread; mat.bumpScale = 3; }
  spin.add(new THREE.Mesh(tyreGeo(r, width, tube), mat));
  if (hub === "aero") {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r - tube * 0.9, r - tube * 0.9, width * 0.72, 48), m.satin); disc.rotation.x = Math.PI / 2; spin.add(disc);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.24, width * 0.8, 32), m.ink); cap.rotation.x = Math.PI / 2; spin.add(cap);
    const boltGeo = new THREE.CylinderGeometry(0.018, 0.018, width * 0.78, 8);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const b = new THREE.Mesh(boltGeo, m.steel); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, 0); spin.add(b);
    }
    for (const z of [1, -1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.62, 0.012, 8, 64), m.ink); ring.position.z = z * width * 0.37; spin.add(ring); }
  }
  g.userData.spin = spin; g.userData.r = r;
  return g;
}
/** clone a wheel prototype (shares geometry) and keep the spin handle */
function cloneWheel(proto, r) {
  const ud = proto.userData; proto.userData = {};
  const w = proto.clone(); proto.userData = ud;
  w.userData = { spin: w.children[0], r }; return w;
}

/* ------------------------------------------------------------------ */
/* TRUCK · GRI-T                                                        */
/* ------------------------------------------------------------------ */
function buildTruck() {
  const m = makeMats();
  const root = new THREE.Group(), parts = {};
  const P = (k) => { const g = new THREE.Group(); g.userData.part = k; root.add(g); parts[k] = g; return g; };
  const cab = P("cab"), tractor = P("tractor"), pod = P("pod"), cradles = P("cradles"), trailer = P("trailer"), link = P("link");
  const wheels = [];
  const CX = 3.7; // cab back

  // cab body: extruded aero side profile
  const s = new THREE.Shape();
  s.moveTo(0, 0.78); s.lineTo(4.3, 0.78);
  s.quadraticCurveTo(4.62, 0.8, 4.6, 1.2);
  s.quadraticCurveTo(4.58, 1.78, 4.22, 1.98);
  s.lineTo(2.72, 3.52);
  s.quadraticCurveTo(2.46, 3.8, 2.0, 3.83);
  s.lineTo(0.18, 3.83); s.quadraticCurveTo(0, 3.83, 0, 3.66); s.lineTo(0, 0.78);
  const cabGeo = new THREE.ExtrudeGeometry(s, { depth: 2.3, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.12, bevelSegments: 6, curveSegments: 28 });
  cabGeo.translate(CX, 0, -1.15);
  cab.add(new THREE.Mesh(cabGeo, m.white));
  // windshield
  const p0 = new THREE.Vector2(4.22, 1.98), p1 = new THREE.Vector2(2.72, 3.52);
  const d = p1.clone().sub(p0), len = d.length(), n = new THREE.Vector2(d.y, -d.x).normalize();
  const ws = rbox(len * 0.86, 0.04, 2.36, 0.018, m.glass);
  const mid = p0.clone().addScaledVector(d, 0.5).addScaledVector(n, 0.12);
  ws.position.set(mid.x + CX, mid.y, 0); ws.rotation.z = Math.atan2(d.y, d.x); cab.add(ws);
  // side windows
  const wsh = new THREE.Shape();
  wsh.moveTo(1.95, 2.42); wsh.lineTo(3.62, 2.42); wsh.lineTo(2.62, 3.44); wsh.lineTo(2.05, 3.44); wsh.quadraticCurveTo(1.95, 3.44, 1.95, 3.34); wsh.lineTo(1.95, 2.42);
  const wg = new THREE.ExtrudeGeometry(wsh, { depth: 0.02, bevelEnabled: false }); wg.translate(CX, 0, 0);
  for (const z of [1.275, -1.295]) { const w = new THREE.Mesh(wg, m.glass); w.position.z = z; cab.add(w); }
  // door seams
  for (const z of [1.282, -1.282]) {
    cab.add(bar(CX + 1.85, 0.95, CX + 1.85, 3.42, 0.012, 0.006, m.ink, z, 0.002));
    cab.add(bar(CX + 0.15, 0.95, CX + 0.15, 3.6, 0.012, 0.006, m.ink, z, 0.002));
  }
  // lower skirt + bumper
  cab.add(rbox(4.2, 0.36, 2.5, 0.1, m.satin, CX + 2.2, 0.66, 0));
  cab.add(rbox(0.5, 0.42, 2.38, 0.14, m.satin, CX + 4.42, 0.74, 0));
  // headlight strip + lamps
  cab.add(rbox(0.06, 0.05, 2.0, 0.02, m.lamp, CX + 4.68, 1.55, 0));
  for (const z of [0.86, -0.86]) cab.add(rbox(0.1, 0.12, 0.34, 0.04, m.lamp, CX + 4.62, 1.36, z));
  // wheel arches
  for (const z of [1.29, -1.31]) {
    const arch = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40, 0, Math.PI), m.satin);
    arch.position.set(CX + 3.35, 0.62, z); if (z < 0) arch.rotation.y = Math.PI; cab.add(arch);
  }
  // sensor crown + mirror cameras
  cab.add(rbox(0.7, 0.12, 1.4, 0.05, m.satin, CX + 2.15, 3.98, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.glass); dome.position.set(CX + 2.15, 4.04, 0); cab.add(dome);
  for (const z of [1.42, -1.42]) { cab.add(rbox(0.32, 0.12, 0.08, 0.03, m.satin, CX + 3.25, 2.55, z)); cab.add(bar(CX + 3.05, 2.55, CX + 3.25, 2.55, 0.05, 0.05, m.satin, z * 0.94)); }
  // door fleet mark
  twoSided(cab, () => canvasTex(640, 300, (c) => {
    drawMark(c, 8, 20, 92);
    c.fillStyle = "#11171E"; c.font = `500 64px ${FONT_MONO}`; c.textBaseline = "middle"; c.fillText("GRI-0217", 124, 66);
    c.font = `600 86px ${FONT_ZH}`; c.fillText("基因研究所", 8, 200);
  }), 1.15, 0.54, CX + 0.95, 1.98, 1.284);
  // tractor chassis, fairing, fifth wheel, wheels
  tractor.add(rbox(5.0, 0.26, 0.9, 0.04, m.ink, CX + 0.8, 0.86, 0));
  tractor.add(rbox(2.6, 0.5, 2.46, 0.14, m.satin, CX - 1.2, 0.86, 0));
  const fifth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 32), m.steel); fifth.position.set(CX - 1.0, 1.18, 0); tractor.add(fifth);
  const proto = makeWheel({ r: 0.55, width: 0.38, tube: 0.2, m, hub: "aero" });
  const addWheel = (grp, x, z) => { const w = cloneWheel(proto, 0.55); w.position.set(x, 0.55, z); if (z < 0) w.rotation.y = Math.PI; grp.add(w); wheels.push(w); };
  for (const z of [1.02, -1.02]) addWheel(tractor, CX + 3.35, z);
  for (const x of [CX - 0.6, CX - 1.8]) for (const z of [1.0, -1.0]) addWheel(tractor, x, z);
  tractor.add(rod(V3(CX + 3.35, 0.55, -1), V3(CX + 3.35, 0.55, 1), 0.06, m.ink));

  // POD: pillowed superellipse envelope
  const PX = -2.5, PY = 2.65, L = 11.2, W = 1.3, H = 1.27, CELLS = 9, ER = 1.05;
  const podF = (x) => {
    let e = 1; const dx = Math.abs(x) - (L / 2 - ER);
    if (dx > 0) e = Math.sqrt(Math.max(0, 1 - (dx / ER) ** 2));
    const k = ((((x + L / 2) / (L / CELLS)) % 1) + 1) % 1;
    return e * (1 - 0.085 * Math.pow(1 - Math.sin(Math.PI * k), 2.4));
  };
  const podPt = (x, th) => {
    const f = podF(x), c = Math.cos(th), sn = Math.sin(th);
    return V3(x + PX, PY + H * f * Math.sign(sn) * Math.pow(Math.abs(sn), 0.5), W * f * Math.sign(c) * Math.pow(Math.abs(c), 0.5));
  };
  const podMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.42, transmission: 0.9, thickness: 0.8, ior: 1.32, attenuationColor: new THREE.Color(0xfff4e2), attenuationDistance: 4, emissive: 0xfff0d8, emissiveIntensity: 0.06, clearcoat: 0.6, clearcoatRoughness: 0.3, sheen: 0.4, sheenColor: new THREE.Color(0xffffff) });
  {
    const NU = 260, NV = 72, pos = [], idx = [];
    for (let i = 0; i <= NU; i++) {
      const x = -L / 2 + (0.5 - 0.5 * Math.cos((i / NU) * Math.PI)) * L; // denser at the domed ends
      for (let j = 0; j <= NV; j++) { const p = podPt(x, -Math.PI / 2 + (j / NV) * Math.PI * 2); pos.push(p.x, p.y, p.z); }
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    pod.add(new THREE.Mesh(g, podMat));
  }
  const cellX = (i) => PX - L / 2 + (i + 0.5) * (L / CELLS);
  // porthole with 基 seal
  twoSided(pod, () => canvasTex(512, 512, (c) => {
    c.fillStyle = "rgba(240,240,238,.55)"; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill();
    c.strokeStyle = "#11171E"; c.lineWidth = 8; c.beginPath(); c.arc(256, 256, 238, 0, 7); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.arc(256, 256, 214, 0, 7); c.stroke();
    drawGlyph(c, 106, 106, 300, "#11171E");
  }), 1.12, 1.12, cellX(4), PY + 0.02, W + 0.012, { rough: 0.3 });
  for (const z of [1, -1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.03, 10, 64), m.matte); ring.position.set(cellX(4), PY + 0.02, z * (W + 0.005)); pod.add(ring); }
  // oval windows
  const ovalTex = () => canvasTex(256, 384, (c) => {
    const g = c.createRadialGradient(128, 150, 10, 128, 192, 150); g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(200,204,208,.35)");
    c.fillStyle = g; c.beginPath(); c.ellipse(128, 192, 110, 176, 0, 0, 7); c.fill();
    c.strokeStyle = "rgba(17,23,30,.25)"; c.lineWidth = 4; c.stroke();
  });
  for (const i of [1, 6, 7]) twoSided(pod, ovalTex, 0.42, 0.64, cellX(i), PY + 0.42, podPt(cellX(i) - PX, 0.32).z + 0.02);
  // rear manifest label with barcode
  twoSided(pod, () => canvasTex(512, 220, (c) => {
    c.fillStyle = "rgba(250,250,250,.92)"; c.beginPath(); rr(c, 0, 0, 512, 220, 14); c.fill();
    drawMark(c, 18, 18, 64);
    c.fillStyle = "#11171E"; c.font = `600 44px ${FONT_ZH}`; c.textBaseline = "middle"; c.fillText("生物样本运输", 98, 52);
    c.font = `500 22px ${FONT_MONO}`; c.fillText("GRI-T-0217 / SLEEVE CARGO / +4.0 °C", 18, 112);
    barcode(c, 18, 136, 476, 62, 217);
  }), 0.92, 0.4, cellX(8) - 0.1, PY + 0.3, podPt(cellX(8) - 0.1 - PX, 0.24).z + 0.03);
  // underglow lamps along the lower flank
  const lampGeo = new THREE.SphereGeometry(0.06, 16, 10);
  for (let i = 0; i < CELLS; i++) for (const sgn of [1, -1]) {
    const p = podPt(cellX(i) - PX, -0.62); p.z = sgn * (Math.abs(p.z) + 0.01);
    const l = new THREE.Mesh(lampGeo, m.lamp); l.position.copy(p); l.scale.set(1.4, 0.6, 0.6); pod.add(l);
  }
  const podLights = [-6.6, -2.5, 1.6].map((x) => { const pl = new THREE.PointLight(0xfff1d6, 0, 7, 2); pl.position.set(x, PY + 0.2, 0); pod.add(pl); return pl; });

  // 24 sleeve cradles inside the pod
  cradles.add(rbox(9.4, 0.06, 2.0, 0.02, m.matte, PX, 1.62, 0));
  const capGeo = new THREE.CapsuleGeometry(0.25, 1.0, 6, 18); capGeo.rotateZ(Math.PI / 2);
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.5, emissive: 0xffe9cc, emissiveIntensity: 0.15 });
  const postGeo = new RoundedBoxGeometry(0.07, 0.66, 0.07, 2, 0.02);
  for (let i = 0; i < 6; i++) for (const z of [0.5, -0.5]) for (const y of [1.98, 2.66]) {
    const x = PX - 3.9 + i * 1.56;
    const cp = new THREE.Mesh(capGeo, capMat); cp.position.set(x, y, z); cradles.add(cp);
    for (const dx of [-0.72, 0.72]) { const post = new THREE.Mesh(postGeo, m.ink); post.position.set(x + dx, y - 0.05, z); cradles.add(post); }
  }

  // trailer frame, landing gear, flaps, tandem
  trailer.add(rbox(10.2, 0.28, 2.3, 0.08, m.ink, PX + 0.3, 1.24, 0));
  trailer.add(rbox(10.6, 0.22, 0.9, 0.05, m.satin, PX + 0.6, 0.98, 0));
  for (const z of [0.9, -0.9]) {
    trailer.add(rbox(0.12, 0.62, 0.12, 0.03, m.satin, 0.6, 0.62, z));
    trailer.add(rbox(0.34, 0.06, 0.3, 0.02, m.satin, 0.6, 0.31, z));
    trailer.add(rbox(0.06, 0.52, 0.5, 0.02, m.rubber, -7.6, 0.6, z));
  }
  trailer.add(rbox(2.6, 0.18, 2.2, 0.04, m.satin, -6.2, 0.9, 0));
  for (const x of [-5.6, -6.8]) {
    trailer.add(rod(V3(x, 0.55, -1.05), V3(x, 0.55, 1.05), 0.07, m.ink));
    for (const z of [1.0, -1.0]) addWheel(trailer, x, z);
  }
  // umbilical: power + coolant lines, one yellow manual disconnect
  for (const [z, mat, r] of [[0.32, m.ink, 0.045], [0.12, m.ink, 0.035], [-0.1, m.steel, 0.03], [-0.3, m.ink, 0.04]]) {
    const curve = new THREE.CatmullRomCurve3([V3(CX - 0.02, 1.7 + z * 0.3, z), V3(CX - 0.35, 1.25, z * 1.05), V3(CX - 0.7, 1.45, z), V3(PX + L / 2 - 0.12, 1.95 + z * 0.2, z * 0.9)]);
    link.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 8, false), mat));
  }
  link.add(rbox(0.16, 0.12, 0.12, 0.03, m.hazard, CX - 0.08, 1.8, 0.32));
  link.add(rbox(0.3, 0.6, 1.0, 0.04, m.satin, CX - 0.12, 1.55, 0));

  // warm pool of light under the pod (night)
  const glowTex = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,244,220,1)"); g.addColorStop(1, "rgba(255,244,220,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), glowMat); glow.rotation.x = -Math.PI / 2; glow.position.set(PX, 0.012, 0); root.add(glow);

  return {
    key: "truck", root, parts, wheels, extra: [], size: 16.8, footprint: [17.2, 3.4], speed: 11,
    cam: { pos: V3(11.5, 5.2, 17.5), target: V3(0, 1.9, 0) }, minD: 7, maxD: 42, focusD: 7.5, exCam: [1.15, 0.05],
    explode: { cab: V3(2.0, 0.7, 0), tractor: V3(1.2, 0, 0), pod: V3(-0.3, 2.6, 0), cradles: V3(0, 0.9, 0), link: V3(0.6, 1.1, 0), trailer: V3(-0.6, 0, 0) },
    glow: { mats: [[m.lamp, 1.6, 5], [podMat, 0.06, 0.75], [capMat, 0.15, 0.9]], lights: podLights.map((l) => [l, 0, 9]), planes: [[glowMat, 0, 0.75]] },
    hotspots: [
      ["cab", V3(CX + 1.0, 2.05, 1.3), "Autonomous cab", "自动驾驶驾驶室", "Level 4 electric tractor. The cab carries no cargo controls: dispatch seals, chills or reroutes the pod remotely. Door mark GRI-0217 identifies the custody unit."],
      ["cab", V3(CX + 2.15, 4.1, 0), "Sensor crown", "感知冠", "Roof lidar dome and four mirror cameras give 360° perception. On campus the hauler drives itself between docks; in the city it runs escorted."],
      ["pod", V3(-5.0, 3.75, 0.8), "Pillowed envelope", "充气舱体", "Nine frosted TPU cells pressurised to 0.12 bar. The air gap is the insulation and the suspension: a dropped kerb registers as 0.3 g inside."],
      ["pod", V3(cellX(4), PY + 0.02, W + 0.02), "Inspection porthole", "检视舷窗", "A clear window behind the 基 seal lets a custody officer count cradles without breaking the cold chain. Opening it logs an event."],
      ["cradles", V3(PX + 0.8, 2.1, 0.5), "Sleeve cradles", "躯体托架", "Twenty-four sprung cradles on two tiers, each with its own +4.0 °C micro-loop. Sleeves travel supine, biostatic and monitored at 1 Hz."],
      ["pod", podPt(cellX(2) - PX, -0.62).setZ(W * 0.95), "Status underglow", "状态灯带", "Warm-white lamps along the lower flank. Lit means occupied; pulsing means a hand-off is in progress. It is the only signage the pod needs."],
      ["link", V3(CX - 0.3, 1.5, 0.45), "Umbilical junction", "脐带接口", "Power, coolant and data lines between cab and pod. The yellow coupler is the manual cold-chain disconnect: the one place on the vehicle you are allowed to touch."],
      ["trailer", V3(-6.2, 0.6, 1.3), "Air-sprung tandem", "空气悬挂双轴", "Self-levelling tandem axle with active damping, tuned for cargo that must never feel the road."],
      ["pod", V3(cellX(8) - 0.1, PY + 0.3, 1.25), "Manifest label", "运单标签", "Barcode manifest, cargo class and target temperature. Scanned at every gate; a mismatch halts the vehicle."],
    ],
    tick(t, v) { if (v > 0.01) m.lamp.emissiveIntensity = m.lamp.userData.base * (0.85 + 0.15 * (0.5 + 0.5 * Math.sin(t * 2.2))); else m.lamp.emissiveIntensity = m.lamp.userData.base; },
  };
}

/* ------------------------------------------------------------------ */
/* BIKE · GRI-B                                                         */
/* ------------------------------------------------------------------ */
function buildBike() {
  const m = makeMats();
  const root = new THREE.Group(), parts = {};
  const P = (k) => { const g = new THREE.Group(); g.userData.part = k; root.add(g); parts[k] = g; return g; };
  const frame = P("frame"), front = P("front"), rear = P("rear"), drive = P("drive"), cockpit = P("cockpit"), saddle = P("saddle");
  const R = 0.36, TUBE = 0.075, TW = 0.075;
  const RA = [-0.6, R], FA = [0.62, R];
  const tread = treadTex(46, true);
  const wheels = [], extra = [];

  const accents = (spin) => {
    for (const a0 of [0.35, 2.45, 4.55]) for (const z of [TW / 2 + 0.003, -TW / 2 - 0.003]) {
      const arc = new THREE.Mesh(new THREE.RingGeometry(R - 0.058, R - 0.03, 16, 1, a0, 0.42), m.hazard);
      arc.position.z = z; if (z < 0) arc.rotation.y = Math.PI; spin.add(arc);
    }
  };
  // rear wheel (spoked)
  const rw = makeWheel({ r: R, width: TW, tube: TUBE, m, tread }); rw.position.set(...RA, 0); rear.add(rw);
  {
    const sp = rw.userData.spin; accents(sp);
    sp.add(new THREE.Mesh(new THREE.TorusGeometry(R - TUBE + 0.006, 0.012, 8, 72), m.ink));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 16), m.satin); hub.rotation.x = Math.PI / 2; sp.add(hub);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2, z = i % 2 ? 0.045 : -0.045, ar = R - TUBE;
      sp.add(rod(V3(Math.cos(a + 0.3) * 0.03, Math.sin(a + 0.3) * 0.03, z), V3(Math.cos(a) * ar, Math.sin(a) * ar, 0), 0.0018, m.steel, 4));
    }
    for (let i = 0; i < 7; i++) { const cog = new THREE.Mesh(new THREE.CylinderGeometry(0.03 + i * 0.008, 0.03 + i * 0.008, 0.003, 24), m.steel); cog.rotation.x = Math.PI / 2; cog.position.z = 0.06 - i * 0.005; sp.add(cog); }
  }
  wheels.push(rw);
  rear.add(rbox(0.05, 0.08, 0.03, 0.01, m.ink, RA[0] + 0.02, RA[1] - 0.12, 0.07)); // derailleur
  // front hubless wheel
  const fwh = makeWheel({ r: R, width: TW, tube: TUBE, m, tread }); fwh.position.set(...FA, 0); front.add(fwh);
  accents(fwh.userData.spin);
  fwh.userData.spin.add(new THREE.Mesh(new THREE.TorusGeometry(R - TUBE + 0.006, 0.016, 8, 72), m.ink));
  wheels.push(fwh);
  // black steering column + white blade + Y arms
  const H1 = [0.355, 1.08], BJ = [0.525, 0.54], BE = [0.66, 0.095];
  front.add(bar(...H1, ...BJ, 0.07, 0.06, m.ink, 0, 0.015));
  front.add(bar(...BJ, ...BE, 0.058, 0.04, m.white, 0, 0.015));
  const ar = R - TUBE - 0.01;
  for (const a of [168, 58].map((dg) => (dg * Math.PI) / 180)) front.add(bar(BJ[0] + 0.01, BJ[1] - 0.03, FA[0] + Math.cos(a) * ar, FA[1] + Math.sin(a) * ar, 0.018, 0.014, m.white, 0, 0.005));
  const hz = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.05, 16), m.hazard); hz.rotation.x = Math.PI / 2; hz.position.set(BE[0] - 0.01, BE[1] + 0.03, 0); front.add(hz);
  const arcB = new THREE.Mesh(new THREE.TorusGeometry(ar - 0.01, 0.012, 8, 32, 1.3), m.ink); arcB.position.set(...FA, 0); arcB.rotation.z = 3.95; front.add(arcB);

  // frame: white boxy tubes
  const BB = [-0.03, 0.33];
  frame.add(bar(-0.5, 0.47, 0.37, 1.02, 0.075, 0.055, m.white, 0, 0.018));
  frame.add(bar(0.4, 0.93, 0.09, 0.37, 0.08, 0.055, m.white, 0, 0.018));
  frame.add(bar(0.12, 0.36, RA[0] + 0.02, RA[1] + 0.02, 0.06, 0.05, m.white, 0.03, 0.016));
  frame.add(bar(0.12, 0.36, RA[0] + 0.02, RA[1] + 0.02, 0.05, 0.03, m.white, -0.035, 0.012));
  frame.add(bar(-0.5, 0.47, RA[0] + 0.01, RA[1] + 0.01, 0.06, 0.08, m.white, 0, 0.016));
  frame.add(bar(0.2, 0.62, 0.06, 0.4, 0.05, 0.064, m.ink, 0, 0.01)); // battery cover
  // translucent mast plate with 基
  const ms = new THREE.Shape(); ms.moveTo(-0.37, 1.1); ms.lineTo(-0.25, 1.1); ms.lineTo(0.06, 0.4); ms.lineTo(-0.1, 0.4); ms.lineTo(-0.37, 1.1);
  const mg = new THREE.ExtrudeGeometry(ms, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); mg.translate(0, 0, -0.015);
  frame.add(new THREE.Mesh(mg, m.grey));
  twoSided(frame, () => canvasTex(256, 256, (c) => drawGlyph(c, 0, 0, 256, "#11171E")), 0.11, 0.11, -0.1, 0.72, 0.023);
  const codeTex = () => canvasTex(512, 48, (c) => { c.fillStyle = "#11171E"; c.font = `500 34px ${FONT_MONO}`; c.textBaseline = "middle"; c.fillText("GRI-B-0102 / 基因研究所", 6, 26); });
  const [c1, c2] = twoSided(frame, codeTex, 0.34, 0.032, 0.02, 0.795, 0.029);
  c1.rotation.z = Math.atan2(0.55, 0.87); c2.rotation.z = -Math.atan2(0.55, 0.87);
  const strip = rbox(0.09, 0.012, 0.058, 0.004, m.hazard, 0.18, 0.92, 0); strip.rotation.z = 0.56; frame.add(strip);

  // drivetrain
  const crank = new THREE.Group(); crank.position.set(...BB, 0.05); drive.add(crank);
  crank.add(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 8, 48), m.satin));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; crank.add(bar(0, 0, Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.014, 0.006, m.satin, 0, 0.003)); }
  crank.add(bar(0, 0, 0, -0.17, 0.03, 0.016, m.ink, 0.02, 0.006));
  crank.add(bar(0, 0, 0, 0.17, 0.03, 0.016, m.ink, -0.13, 0.006));
  crank.add(rbox(0.1, 0.02, 0.07, 0.006, m.ink, 0, -0.17, 0.065)); crank.add(rbox(0.1, 0.02, 0.07, 0.006, m.ink, 0, 0.17, -0.175));
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 20), m.satin); axle.rotation.x = Math.PI / 2; axle.position.set(BB[0], BB[1], 0); drive.add(axle);
  extra.push([crank, 0.42]);
  for (const [y0, y1] of [[0.09, 0.045], [-0.09, -0.045]]) drive.add(bar(BB[0], BB[1] + y0, RA[0], RA[1] + y1, 0.008, 0.006, m.satin, 0.055, 0.003));

  // cockpit
  cockpit.add(bar(0.355, 1.08, 0.33, 1.15, 0.05, 0.05, m.ink, 0, 0.01));
  cockpit.add(rod(V3(0.33, 1.15, -0.38), V3(0.33, 1.15, 0.38), 0.012, m.ink));
  for (const z of [0.33, -0.33]) { cockpit.add(rod(V3(0.33, 1.15, z - 0.06), V3(0.33, 1.15, z + 0.06), 0.017, m.rubber)); cockpit.add(bar(0.335, 1.15, 0.43, 1.12, 0.008, 0.006, m.ink, z * 0.8, 0.002)); }
  const disp = rbox(0.05, 0.035, 0.09, 0.008, m.ink, 0.36, 1.18, 0); disp.rotation.z = 0.5; cockpit.add(disp);
  const scr = decal(canvasTex(128, 80, (c) => { c.fillStyle = "#0B1015"; c.fillRect(0, 0, 128, 80); c.fillStyle = "#FAFAFA"; c.font = `500 18px ${FONT_MONO}`; c.fillText("+4.2°C", 12, 32); c.fillStyle = "#8D9198"; c.fillRect(12, 50, 70, 4); }), 0.07, 0.04, { emissive: 0xffffff, ei: 0.8 });
  scr.position.set(0.35, 1.2, 0); scr.lookAt(-0.6, 1.9, 0); cockpit.add(scr);
  const ringHz = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 24), m.hazard); ringHz.position.set(0.355, 1.07, 0); ringHz.rotation.x = Math.PI / 2; cockpit.add(ringHz);
  // saddle
  saddle.add(bar(-0.31, 1.1, -0.34, 1.16, 0.022, 0.022, m.ink, 0, 0.008));
  const sd = rbox(0.27, 0.035, 0.1, 0.016, m.ink, -0.35, 1.175, 0); sd.rotation.z = 0.04; saddle.add(sd);

  return {
    key: "bike", root, parts, wheels, extra, size: 1.9, footprint: [1.9, 0.6], speed: 5,
    cam: { pos: V3(1.25, 1.05, 2.55), target: V3(0.02, 0.62, 0) }, minD: 0.9, maxD: 5.5, focusD: 1.15, exCam: [1.3, 0.05],
    explode: { front: V3(0.42, 0, 0), rear: V3(-0.42, 0, 0), cockpit: V3(0.06, 0.28, 0), saddle: V3(-0.05, 0.25, 0), drive: V3(0, -0.02, 0.32), frame: V3(0, 0.06, 0) },
    glow: { mats: [[m.screen, 0.6, 1.4], [m.hazard, 0.05, 0.45]], lights: [], planes: [] },
    hotspots: [
      ["front", V3(0.78, 0.5, 0.05), "Hubless front wheel", "无轮毂前轮", "The rim spins on a sealed bearing race; there is no axle to snag a lanyard or a glove. Clears clean-room thresholds without a ramp."],
      ["front", V3(0.56, 0.42, 0.04), "Y-blade fork", "Y形前叉", "One composite blade and two tension arms carry the rim. The black upper column houses steering, wiring and the front brake line."],
      ["frame", V3(-0.1, 0.74, 0.04), "基 mast", "基 立柱", "Smoked translucent mast holding the 720 Wh cell and the institute seal. It doubles as the rack mount for the cryo backpack."],
      ["cockpit", V3(0.37, 1.21, 0.02), "Hand-off cockpit", "交接控制台", "Status display plus NFC pad. Tap the recipient's badge to close custody; the grips read the rider's palm before the bike unlocks."],
      ["drive", V3(-0.03, 0.33, 0.1), "Mid-drive", "中置电机", "250 W assist with a sealed crank. Silent enough to ride through the biobank corridor at night."],
      ["rear", V3(-0.6, 0.36, 0.07), "Rear wheel", "后轮", "Conventional 28-spoke rear for serviceability, seven-speed cassette, puncture-sealed knobby tyre for snow."],
      ["rear", V3(-0.6 + Math.cos(0.56) * 0.32, 0.36 + Math.sin(0.56) * 0.32, 0.045), "Hazard accents", "警示色标", "Retro-reflective yellow arcs on every sidewall: the only colour on the bike, and the only thing drivers need to see."],
      ["saddle", V3(-0.35, 1.2, 0), "Saddle", "车座", "Narrow wipe-clean saddle on a fixed post. Couriers are fitted once; the bike remembers them."],
    ],
    tick() {},
  };
}

/* ------------------------------------------------------------------ */
/* MOTORBIKE · GRI-M                                                    */
/* ------------------------------------------------------------------ */
function buildMoto() {
  const m = makeMats();
  const root = new THREE.Group(), parts = {};
  const P = (k) => { const g = new THREE.Group(); g.userData.part = k; root.add(g); parts[k] = g; return g; };
  const box = P("box"), cassette = P("cassette"), fender = P("fender"), frame = P("frame"), rearP = P("rear"), frontP = P("front"), seat = P("seat"), bars = P("bars");
  const wheels = [];
  const FA = [0.6, 0.28], RA = [-0.74, 0.31];

  // front wheel (mostly hidden in the fender pod)
  const fw = makeWheel({ r: 0.28, width: 0.12, tube: 0.09, m, tread: treadTex(40, false) }); fw.position.set(...FA, 0); frontP.add(fw); wheels.push(fw);
  { const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.1, 32), m.satin); rim.rotation.x = Math.PI / 2; fw.userData.spin.add(rim); }
  frontP.add(rod(V3(FA[0], FA[1], -0.12), V3(FA[0], FA[1], 0.12), 0.03, m.ink));
  for (const z of [0.1, -0.1]) frontP.add(bar(FA[0], FA[1], 0.48, 0.6, 0.05, 0.04, m.ink, z, 0.01));

  // rear fat wheel + hub motor + wave disc
  const rw = makeWheel({ r: 0.32, width: 0.2, tube: 0.11, m, tread: treadTex(40, false) }); rw.position.set(...RA, 0); rearP.add(rw); wheels.push(rw);
  {
    const sp = rw.userData.spin;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.17, 40), m.satin); hub.rotation.x = Math.PI / 2; sp.add(hub);
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.19, 32), m.ink); motor.rotation.x = Math.PI / 2; sp.add(motor);
    const discTex = canvasTex(256, 256, (c) => {
      c.fillStyle = "#fff"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
      c.globalCompositeOperation = "destination-out";
      for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + ring * 0.13, r2 = 98 + ring * 14; c.beginPath(); c.arc(128 + Math.cos(a) * r2, 128 + Math.sin(a) * r2, 4, 0, 7); c.fill(); }
    });
    discTex.colorSpace = THREE.NoColorSpace;
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.17, 64), new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 0.9, roughness: 0.3, alphaMap: discTex, alphaTest: 0.5, side: THREE.DoubleSide }));
    disc.position.z = 0.115; sp.add(disc);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; sp.add(bar(Math.cos(a) * 0.06, Math.sin(a) * 0.06, Math.cos(a + 0.4) * 0.1, Math.sin(a + 0.4) * 0.1, 0.02, 0.01, m.steel, 0.115, 0.004)); }
  }
  rearP.add(rbox(0.07, 0.09, 0.05, 0.015, m.ink, RA[0] + 0.12, RA[1] + 0.12, 0.13)); // caliper
  for (const z of [0.13, -0.13]) rearP.add(bar(-0.2, 0.44, RA[0], RA[1], 0.075, 0.035, m.ink, z, 0.012)); // swingarm
  rearP.add(rod(V3(RA[0], RA[1], -0.15), V3(RA[0], RA[1], 0.15), 0.025, m.steel));

  // frame: finned battery spine + shock
  frame.add(rbox(0.42, 0.32, 0.26, 0.05, m.ink, -0.22, 0.56, 0));
  for (let i = 0; i < 6; i++) frame.add(rbox(0.3, 0.012, 0.28, 0.004, m.satin, -0.22, 0.44 + i * 0.045, 0));
  frame.add(bar(-0.05, 0.92, -0.62, 0.95, 0.06, 0.08, m.ink, 0, 0.012));
  frame.add(bar(-0.1, 0.72, -0.55, 0.92, 0.05, 0.06, m.ink, 0, 0.01));
  const shA = V3(-0.42, 0.92, 0.05), shB = V3(-0.5, 0.48, 0.05);
  frame.add(rod(shA, shB, 0.022, m.ink));
  {
    const dir = new THREE.Vector3().subVectors(shB, shA), len = dir.length();
    class Helix extends THREE.Curve { getPoint(t, out = new THREE.Vector3()) { const a = t * Math.PI * 2 * 9; return out.set(Math.cos(a) * 0.035, t * len * 0.7 + len * 0.15, Math.sin(a) * 0.035); } }
    const spring = new THREE.Mesh(new THREE.TubeGeometry(new Helix(), 300, 0.006, 6, false), m.steel);
    spring.position.copy(shA); spring.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.normalize()); frame.add(spring);
  }
  for (const z of [0.2, -0.2]) frame.add(rod(V3(-0.15, 0.32, z * 0.6), V3(-0.15, 0.32, z), 0.014, m.ink)); // pegs

  // cassette box shell
  box.add(rbox(0.74, 0.96, 0.62, 0.12, m.white, 0.28, 0.86, 0, 6));
  box.add(rbox(0.04, 0.04, 0.34, 0.015, m.lamp, 0.655, 1.18, 0)); // front lamp
  twoSided(box, () => canvasTex(160, 960, (c) => {
    drawMark(c, 8, 4, 144);
    c.fillStyle = "#11171E"; c.font = `600 112px ${FONT_ZH}`; c.textAlign = "center"; c.textBaseline = "top";
    [..."生物样本运输"].forEach((ch, i) => c.fillText(ch, 80, 172 + i * 118));
  }), 0.105, 0.63, 0.2, 0.98, 0.312);
  twoSided(box, () => canvasTex(320, 48, (c) => { c.fillStyle = "#11171E"; c.font = `500 32px ${FONT_MONO}`; c.textBaseline = "middle"; c.fillText("GRI-M-0311", 8, 26); }), 0.2, 0.03, 0.31, 0.75, 0.312).forEach((dc, i) => (dc.rotation.z = i ? Math.PI / 2 : -Math.PI / 2));
  // inner three-zone cassette (revealed in exploded view)
  for (const [lbl, y] of [["−20 °C", 0.66], ["+4 °C", 0.88], ["+37 °C", 1.1]]) {
    cassette.add(rbox(0.6, 0.19, 0.5, 0.03, m.matte, 0.28, y, 0));
    const tag = decal(canvasTex(256, 64, (c) => { c.fillStyle = "#11171E"; c.font = `500 34px ${FONT_MONO}`; c.textBaseline = "middle"; c.fillText(lbl, 10, 34); c.fillRect(190, 31, 50, 2); }), 0.2, 0.05);
    tag.position.set(0.3, y, 0.252); cassette.add(tag);
  }
  // fender pod over the front wheel + QR manifest
  fender.add(rbox(0.5, 0.42, 0.46, 0.17, m.white, 0.66, 0.46, 0, 6));
  twoSided(fender, () => qrTex(311), 0.13, 0.13, 0.66, 0.42, 0.232);
  // seat
  const st = rbox(0.62, 0.1, 0.27, 0.045, m.white, -0.44, 1.02, 0, 5); st.rotation.z = -0.1; seat.add(st);
  seat.add(rbox(0.06, 0.03, 0.18, 0.01, m.lamp, -0.77, 1.04, 0));
  // handlebars + round display
  for (const z of [0.09, -0.09]) bars.add(bar(0.14, 1.32, 0.1, 1.45, 0.04, 0.04, m.steel, z, 0.012));
  bars.add(rod(V3(0.1, 1.45, -0.38), V3(0.1, 1.45, 0.38), 0.014, m.ink));
  for (const z of [0.34, -0.34]) { bars.add(rod(V3(0.1, 1.45, z - 0.07), V3(0.1, 1.45, z + 0.07), 0.02, m.rubber)); bars.add(bar(0.11, 1.46, 0.22, 1.47, 0.01, 0.01, m.ink, z * 0.78, 0.003)); }
  const dsp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 32), m.screen); dsp.position.set(0.1, 1.49, 0); dsp.rotation.z = 0.35; bars.add(dsp);

  return {
    key: "moto", root, parts, wheels, extra: [], size: 1.9, footprint: [1.9, 0.75], speed: 7,
    cam: { pos: V3(1.9, 1.25, 2.4), target: V3(0, 0.72, 0) }, minD: 1.0, maxD: 6, focusD: 1.3, exCam: [1.5, 0.22],
    explode: { box: V3(0.05, 0.98, 0), cassette: V3(0, 0.12, 0), fender: V3(0.35, -0.02, 0), seat: V3(-0.12, 0.3, 0), bars: V3(0.05, 0.42, 0), rear: V3(-0.4, 0, 0), front: V3(0.15, 0, 0), frame: V3(-0.08, 0, 0) },
    glow: { mats: [[m.lamp, 1.6, 5], [m.screen, 0.6, 1.4], [m.hazard, 0.05, 0.45]], lights: [], planes: [] },
    hotspots: [
      ["box", V3(0.28, 1.2, 0.32), "Cassette shell", "样本箱外壳", "The white body is the cargo: a 60-litre insulated shell that lifts off as one piece at the bench and clicks back onto a fresh base."],
      ["cassette", V3(0.3, 0.88, 0.26), "Three-zone cassette", "三温区样本盒", "Independent −20, +4 and +37 °C drawers. Plasma, tissue and live cultures ride together without sharing air."],
      ["fender", V3(0.66, 0.42, 0.24), "Manifest QR", "运单二维码", "Scannable from four metres. Anyone can read where it is going; only GRI staff can read what is inside."],
      ["bars", V3(0.1, 1.5, 0), "Cockpit", "仪表", "One round status display: seal state, zone temperatures and the next hand-off. Nothing else."],
      ["seat", V3(-0.44, 1.08, 0), "Floating saddle", "悬浮座椅", "Short wipe-clean saddle cantilevered off the spine, leaving the underside open for airflow over the battery."],
      ["frame", V3(-0.22, 0.56, 0.14), "Battery spine", "电池与主梁", "A 9.6 kWh finned pack forms the structural spine. Swappable at any GRI bay in under two minutes."],
      ["frame", V3(-0.46, 0.7, 0.06), "Rear suspension", "后减震", "Mono-shock tuned soft: the suspension is set for the samples, not the rider."],
      ["rear", V3(-0.74, 0.31, 0.13), "Hub-motor drive", "轮毂电机", "11 kW sealed hub motor and a single wave disc. No chain, no oil, nothing to contaminate a cargo bay."],
    ],
    tick() {},
  };
}
const BUILDERS = { truck: buildTruck, bike: buildBike, moto: buildMoto };

/* ------------------------------------------------------------------ */
/* Viewer engine                                                        */
/* ------------------------------------------------------------------ */
const viewerEl = $("#viewer");
const loadingEl = $("#vLoading");
const tipEl = $("#tip");
const hsWrap = $("#hotspots");
const inspectEl = $("#inspect");
const state = { mode: "photo", key: "truck", drive: false, spin: !REDUCED, night: false, explode: false, driveT: 0, nightT: 0, explodeT: 0, visible: true, sel: -1 };
let renderer, camera, controls, envTex, clock, cur, fly = null;
const cache = {};
const BG_DAY = new THREE.Color(0xededee), BG_NIGHT = new THREE.Color(0x12171d);
const groundUniforms = { uOff: { value: 0 }, uScale: { value: 1 }, uFade: { value: 10 }, uCol: { value: new THREE.Color(0x11171e) }, uAlpha: { value: 0.2 } };

function initEngine() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewerEl.prepend(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");
  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 300);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.07; controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.495; controls.minPolarAngle = 0.15;
  controls.autoRotate = state.spin; controls.autoRotateSpeed = 0.55;
  controls.addEventListener("start", () => { fly = null; });
  const pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();
  clock = new THREE.Clock();
  new ResizeObserver(resize).observe(viewerEl); resize();
  new IntersectionObserver((es) => { state.visible = es[0].isIntersecting; loop(); }, { rootMargin: "100px" }).observe(viewerEl);
  document.addEventListener("visibilitychange", loop);
  bindPointer();
}
function resize() {
  const w = viewerEl.clientWidth, h = viewerEl.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w < 700 ? 40 : 30; camera.updateProjectionMatrix();
  if (cur) fitCam();
}
/** default camera: keep the authored direction, set distance so the whole vehicle fits the frame */
function fitCam() {
  const v = cur, dir = (v.camDir ||= v.cam.pos.clone().sub(v.cam.target).normalize());
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
  const dist = (v.radius * 0.92) / Math.sin(Math.min(vf, hf));
  v.cam.pos.copy(v.cam.target).addScaledVector(dir, clamp(dist, v.minD, v.maxD));
}
function loop() {
  const run = state.visible && !document.hidden;
  if (run) clock.getDelta();
  renderer.setAnimationLoop(run ? tick : null);
}

function makeScene(v) {
  const scene = new THREE.Scene();
  scene.environment = envTex; scene.background = BG_DAY;
  const S = v.size;
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd2d6, 0.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(S * 0.35, S * 1.1, S * 0.75); key.castShadow = true;
  const sc = key.shadow.camera, e = S * 0.75; sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 0.1; sc.far = S * 4;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = S * 0.002; key.shadow.radius = 5;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(0xfff4e6, 0.8); rim.position.set(-S, S * 0.6, -S * 0.8); scene.add(rim);
  // procedural hairline grid ground (scrolls when driving)
  const gMat = new THREE.ShaderMaterial({
    uniforms: groundUniforms, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uOff; uniform float uScale; uniform float uFade; uniform vec3 uCol; uniform float uAlpha; varying vec2 vW;
      float ln(float c, float w){ float d = abs(fract(c - 0.5) - 0.5) / max(fwidth(c), 1e-4); return 1.0 - min(d / w, 1.0); }
      void main(){
        vec2 p = vec2(vW.x + uOff, vW.y) / uScale;
        float g = max(ln(p.x, 1.0), ln(p.y, 1.0)) * 0.35;
        vec2 q = p / 5.0; float G = max(ln(q.x, 1.2), ln(q.y, 1.2));
        float dash = step(0.5, fract(p.x / 3.0));
        float lane = (1.0 - smoothstep(0.03, 0.07, abs(abs(vW.y) / uScale - 5.0))) * dash;
        float a = max(max(g, G * 0.7), lane * 0.9);
        a *= 1.0 - smoothstep(0.35, 1.0, length(vW) / uFade);
        gl_FragColor = vec4(uCol, a * uAlpha);
      }`,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(S * 5, S * 5), gMat); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.0005; scene.add(ground);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(S * 4, S * 4), new THREE.ShadowMaterial({ opacity: 0.14 }));
  shadow.rotation.x = -Math.PI / 2; shadow.receiveShadow = true; scene.add(shadow);
  const blobTex = canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(17,23,30,.5)"); g.addColorStop(0.55, "rgba(17,23,30,.16)"); g.addColorStop(1, "rgba(17,23,30,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(v.footprint[0] * 1.15, v.footprint[1] * 2.2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; scene.add(blob);

  scene.add(v.root);
  v.allMats = new Set();
  v.root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.userData.decal && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; }
    v.allMats.add(o.material);
  });
  for (const mt of v.allMats) mt.userData.env = mt.envMapIntensity ?? 1;
  for (const [mt] of v.glow.mats) mt.userData.base = mt.emissiveIntensity;
  v.scene = scene; v.lights = { hemi, key, rim }; v.blob = blob;
  const sph = new THREE.Box3().setFromObject(v.root).getBoundingSphere(new THREE.Sphere());
  v.center = sph.center; v.radius = sph.radius;
  v.hs = v.hotspots.map(([part, pos, name, zh, desc]) => ({ part, pos, name, zh, desc }));
  return scene;
}
/* v02: photoreal textured meshes (generated from the locked vehicle photographs) + tech vector mode */
const REAL = { truck: "assets/models/truck.glb", bike: "assets/models/bike.glb", moto: "assets/models/moto.glb" };
const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const edgeMat = new THREE.LineBasicMaterial({ color: 0x11171e, transparent: true, opacity: 0.5 });
function techEdges(v) {
  if (v.edged) return; v.edged = true;
  const meshes = [];
  v.root.traverse((o) => { if (o.isMesh && !o.userData.decal && o.geometry) meshes.push(o); });
  for (const o of meshes) {
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), edgeMat);
    e.raycast = () => {}; o.add(e);
  }
}
function loadReal(v, key) {
  if (v.realP) return v.realP;
  v.realP = new Promise((res) => gltfLoader.load(REAL[key], (g) => {
    const m = g.scene, sz = new THREE.Vector3(), c = new THREE.Vector3();
    let box = new THREE.Box3().setFromObject(m); box.getSize(sz);
    const want = new THREE.Box3().setFromObject(v.root).getSize(new THREE.Vector3());
    if ((sz.z > sz.x) !== (want.z > want.x)) { m.rotation.y = Math.PI / 2; m.updateMatrixWorld(true); }
    box = new THREE.Box3().setFromObject(m); box.getSize(sz);
    m.scale.multiplyScalar(Math.max(want.x, want.z) / Math.max(sz.x, sz.z)); m.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(m); box.getCenter(c);
    m.position.x -= c.x - v.center.x; m.position.z -= c.z - v.center.z; m.position.y -= box.min.y;
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      if (o.material) { o.material.envMapIntensity = 0.9; o.material.userData.env = 0.9; v.allMats.add(o.material); }
    });
    m.visible = false; v.real = m; v.scene.add(m); res(m);
  }, undefined, (err) => { console.warn("GRI fleet: photoreal model unavailable", err); res(null); }));
  return v.realP;
}
function applyMode() {
  if (!cur) return;
  const photo = state.mode === "photo" && !!cur.real;
  cur.root.visible = !photo; if (cur.real) cur.real.visible = photo;
  hsWrap.hidden = photo;
  viewerEl.classList.toggle("photo", photo);
  for (const t of ["drive", "explode"]) { const b = $(`#viewer .tools [data-t="${t}"]`); if (b) b.disabled = photo; }
  if (photo) {
    state.drive = false; state.explode = false; state.explodeT = 0; applyExplode();
    setPressed("drive", false); setPressed("explode", false); closeInspect();
  }
  $$("#viewer .mode button").forEach((b) => { const on = b.dataset.m === state.mode; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  const fm = $("#figMode");
  if (fm) fm.textContent = state.mode === "photo" ? (cur.real ? "Fig. 02 / Photoreal textured model, built from the field photograph" : "Fig. 02 / Loading photoreal model") : "Fig. 02 / Tech vector model, procedural, real time";
}
$$("#viewer .mode button").forEach((b) => b.addEventListener("click", () => { state.mode = b.dataset.m; applyMode(); }));

function getVehicle(key) {
  if (!cache[key]) { const v = BUILDERS[key](); makeScene(v); cache[key] = v; renderer.compile(v.scene, camera); }
  return cache[key];
}
function setVehicle(key) {
  state.key = key; state.explode = false; state.explodeT = 0;
  cur = getVehicle(key);
  techEdges(cur);
  const v = cur; loadReal(v, key).then(() => { if (cur === v) applyMode(); });
  Object.values(cur.parts).forEach((g) => g.position.set(0, 0, 0));
  controls.minDistance = cur.minD; controls.maxDistance = cur.maxD;
  camera.near = cur.size * 0.01; camera.far = cur.size * 20; camera.updateProjectionMatrix();
  fitCam(); camera.position.copy(cur.cam.pos); controls.target.copy(cur.cam.target); controls.update(); fly = null;
  groundUniforms.uScale.value = cur.size / 16; groundUniforms.uFade.value = cur.size * 1.6;
  applyNight();
  renderInfo(key);
  buildHotspots(); closeInspect();
  setPressed("explode", false);
  applyMode();
}
function applyNight() {
  const t = state.nightT, v = cur;
  if (!v) return;
  v.scene.background = t > 0.5 ? BG_NIGHT : BG_DAY;
  v.lights.hemi.intensity = 0.5 * (1 - t) + 0.08 * t;
  v.lights.key.intensity = 2.4 * (1 - t) + 0.35 * t;
  v.lights.rim.intensity = 0.8 * (1 - t) + 0.5 * t;
  for (const mt of v.allMats) if ("envMapIntensity" in mt) mt.envMapIntensity = mt.userData.env * (1 - 0.72 * t);
  for (const [mt, d, n] of v.glow.mats) { mt.emissiveIntensity = d + (n - d) * t; mt.userData.base = mt.emissiveIntensity; }
  for (const [l, d, n] of v.glow.lights) l.intensity = d + (n - d) * t;
  for (const [mt, d, n] of v.glow.planes) mt.opacity = d + (n - d) * t;
  groundUniforms.uCol.value.set(t > 0.5 ? 0xfafafa : 0x11171e);
  groundUniforms.uAlpha.value = 0.2 - 0.1 * t;
  v.blob.material.opacity = 1 - 0.5 * t;
  viewerEl.classList.toggle("dark", t > 0.5);
  edgeMat.color.set(t > 0.5 ? 0xfafafa : 0x11171e);
}

/** default framing, or pulled back + raised for the exploded view */
function viewFor(exploded) {
  if (!exploded) return [cur.cam.pos.clone(), cur.cam.target.clone()];
  const [k, up] = cur.exCam, tgt = cur.cam.target.clone().add(V3(0, cur.size * up, 0));
  return [cur.cam.pos.clone().sub(cur.cam.target).multiplyScalar(k).add(tgt), tgt];
}
function applyExplode() {
  const k = ease(clamp(state.explodeT, 0, 1));
  for (const [p, off] of Object.entries(cur.explode)) cur.parts[p].position.copy(off).multiplyScalar(k);
}
const _v = new THREE.Vector3(), _c = new THREE.Vector3();
function tick() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (!cur) return;
  // drive: spin wheels, scroll the ground grid
  state.driveT += ((state.drive ? 1 : 0) - state.driveT) * Math.min(1, dt * 1.6);
  const vel = state.driveT * cur.speed;
  if (vel > 0.0005) {
    for (const w of cur.wheels) w.userData.spin.rotation.z -= ((vel * dt) / w.userData.r) * (w.rotation.y ? -1 : 1);
    for (const [o, k] of cur.extra) o.rotation.z -= ((vel * dt) / 0.36) * k;
    groundUniforms.uOff.value = (groundUniforms.uOff.value + vel * dt) % (cur.size * 100);
    cur.root.position.y = Math.sin(t * 13) * cur.size * 0.0008 * state.driveT;
  }
  // night
  const nT = state.night ? 1 : 0;
  if (state.nightT !== nT) { state.nightT += (nT - state.nightT) * Math.min(1, dt * 4); if (Math.abs(state.nightT - nT) < 0.01) state.nightT = nT; applyNight(); }
  // exploded view
  const eT = state.explode ? 1 : 0;
  if (state.explodeT !== eT) {
    state.explodeT += (eT - state.explodeT) * Math.min(1, dt * 3.2);
    if (Math.abs(state.explodeT - eT) < 0.002) state.explodeT = eT;
    applyExplode();
  }
  cur.tick(t, state.driveT);
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / fly.dur); const k = ease(fly.t);
    camera.position.lerpVectors(fly.p0, fly.p1, k); controls.target.lerpVectors(fly.t0, fly.t1, k);
    if (fly.t >= 1) fly = null;
  }
  controls.autoRotate = state.spin && state.sel < 0 && !fly;
  controls.update();
  renderer.render(cur.scene, camera);
  placeHotspots();
  hud(t);
}

/* hotspots */
function buildHotspots() {
  hsWrap.innerHTML = "";
  const list = $("#vParts"); list.innerHTML = "";
  cur.hs.forEach((h, i) => {
    const b = document.createElement("button");
    b.className = "hs"; b.type = "button"; b.textContent = pad(i + 1);
    b.setAttribute("aria-label", `${pad(i + 1)} ${h.name}: show details`);
    b.addEventListener("pointerenter", () => showTip(`${pad(i + 1)} / ${h.name}`, h.x, h.y));
    b.addEventListener("pointerleave", hideTip);
    b.addEventListener("click", (e) => { e.stopPropagation(); select(i); });
    hsWrap.appendChild(b); h.el = b;
    const li = document.createElement("button"); li.type = "button"; li.className = "prow";
    li.innerHTML = `<span class="n">${pad(i + 1)}</span><span class="t">${h.name}</span><span class="z zh">${h.zh}</span>`;
    li.addEventListener("click", () => { select(i); if (viewerEl.getBoundingClientRect().top < 0) viewerEl.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" }); });
    list.appendChild(li); h.li = li;
  });
}
function hsWorld(h, out) { return cur.parts[h.part].localToWorld(out.copy(h.pos)); }
function placeHotspots() {
  const w = viewerEl.clientWidth, hh = viewerEl.clientHeight;
  const camD = camera.position.distanceTo(cur.center);
  for (const hs of cur.hs) {
    hsWorld(hs, _v);
    const d = camera.position.distanceTo(_v);
    _c.copy(_v).project(camera);
    const off = _c.z > 1 || Math.abs(_c.x) > 1.05 || Math.abs(_c.y) > 1.05;
    hs.el.classList.toggle("hide", off);
    hs.el.classList.toggle("back", d > camD + cur.radius * 0.12);
    hs.x = (_c.x * 0.5 + 0.5) * w; hs.y = (-_c.y * 0.5 + 0.5) * hh;
    hs.el.style.transform = `translate(${hs.x.toFixed(1)}px, ${hs.y.toFixed(1)}px)`;
  }
}
function showTip(text, x, y) { tipEl.textContent = text; tipEl.style.left = x + "px"; tipEl.style.top = y + "px"; tipEl.classList.add("show"); }
function hideTip() { tipEl.classList.remove("show"); }
function select(i) {
  const h = cur.hs[i]; state.sel = i;
  cur.hs.forEach((x, j) => { x.el.classList.toggle("on", j === i); x.li.classList.toggle("on", j === i); });
  $("#inspectIdx").textContent = `${pad(i + 1)} / ${pad(cur.hs.length)} · ${VEHICLES[state.key].code}`;
  $("#inspectName").textContent = h.name; $("#inspectZh").textContent = h.zh; $("#inspectDesc").textContent = h.desc;
  inspectEl.hidden = false;
  const tgt = hsWorld(h, new THREE.Vector3());
  const dir = camera.position.clone().sub(controls.target).normalize();
  dir.y = Math.max(dir.y, 0.12); dir.normalize();
  flyTo(tgt.clone().addScaledVector(dir, cur.focusD), tgt);
}
function closeInspect() {
  inspectEl.hidden = true; state.sel = -1;
  if (cur) cur.hs.forEach((x) => { x.el && x.el.classList.remove("on"); x.li && x.li.classList.remove("on"); });
}
function flyTo(pos, target, dur = 1.0) {
  fly = { p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, t: 0, dur: REDUCED ? 0.01 : dur };
}
$("#inspectX").addEventListener("click", () => { closeInspect(); if (cur) flyTo(cur.cam.pos.clone(), cur.cam.target.clone()); });

/* pointer: hover a part for its name, click it for details */
function bindPointer() {
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null, last = 0;
  const cv = renderer.domElement;
  const pick = (e) => {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(cur.root, true)[0];
    if (!hit) return null;
    let o = hit.object; while (o && !o.userData.part) o = o.parent;
    if (!o) return null;
    const i = cur.hs.findIndex((h) => h.part === o.userData.part);
    return i < 0 ? null : { i, x: e.clientX - r.left, y: e.clientY - r.top };
  };
  cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener("pointermove", (e) => {
    if (!cur || e.pointerType !== "mouse" || e.buttons) return;
    const now = performance.now(); if (now - last < 60) return; last = now;
    const p = pick(e);
    if (p) { showTip(`${pad(p.i + 1)} / ${cur.hs[p.i].name}`, p.x, p.y); cv.style.cursor = "pointer"; } else { hideTip(); cv.style.cursor = ""; }
  });
  cv.addEventListener("pointerleave", hideTip);
  cv.addEventListener("pointerup", (e) => {
    if (!cur || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const p = pick(e); if (p) select(p.i);
  });
}

/* hud */
let lastHud = -1;
function hud(t) {
  if (t - lastHud < 0.2) return; lastHud = t;
  const d = VEHICLES[state.key].hud;
  $("#hudSpeed").textContent = `${Math.round(state.driveT * d.top)} km/h`;
  $("#hudState").textContent = state.drive ? d.drive : d.park;
  if (state.key === "truck") $("#hudTemp").textContent = `Pod +${(4 + Math.sin(t * 0.7) * 0.08 + Math.sin(t * 2.3) * 0.03).toFixed(2)} °C`;
  else if (state.key === "bike") $("#hudTemp").textContent = `Pack +${(4.2 + Math.sin(t * 0.9) * 0.1).toFixed(2)} °C`;
  else $("#hudTemp").textContent = d.temp;
}

/* tools */
function setPressed(t, on) {
  const b = $(`#viewer .tools [data-t="${t}"]`); if (!b) return;
  b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
}
$$("#viewer .tools button").forEach((b) => b.addEventListener("click", () => {
  const t = b.dataset.t;
  if (!cur) return;
  if (t === "reset") {
    state.explode = false; state.drive = false; closeInspect();
    setPressed("explode", false); setPressed("drive", false);
    flyTo(cur.cam.pos.clone(), cur.cam.target.clone());
    return;
  }
  state[t] = !state[t]; setPressed(t, state[t]);
  if (t === "explode") { closeInspect(); const [p, q] = viewFor(state.explode); flyTo(p, q); }
}));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !inspectEl.hidden && !lb.classList.contains("open")) closeInspect(); });

/* ------------------------------------------------------------------ */
/* Info panel + gallery + lightbox                                      */
/* ------------------------------------------------------------------ */
let lbList = [], lbI = 0;
function renderInfo(key) {
  const d = VEHICLES[key];
  $("#vCode").textContent = d.code; $("#hudCode").textContent = d.code;
  $("#vStatus").textContent = d.status; $("#vName").textContent = d.name; $("#vZh").textContent = d.zh;
  $("#vDesc").textContent = d.desc; $("#vCount").textContent = d.idx;
  $("#vSpec").innerHTML = d.spec.map(([k, v], i) => `<tr><td>${pad(i + 1)} / ${k}</td><td>${v}</td></tr>`).join("");
  const gal = $("#vGallery"); gal.innerHTML = "";
  d.gallery.forEach(([img, cap], i) => {
    const f = document.createElement("figure");
    f.innerHTML = `<button type="button" aria-label="Open photo: ${cap}"><img src="assets/img/${img}-sm.jpg" alt="${cap}" loading="lazy"></button><figcaption>Fig. ${pad(i + 1)}</figcaption>`;
    f.querySelector("button").addEventListener("click", () => openLB(d.gallery, i));
    gal.appendChild(f);
  });
  renderSpot(d);
}
/* v02: field photography spotlight — whole frames at their native ratio */
let spD = null, spI = 0;
function renderSpot(d) {
  spD = d; spI = 0;
  const list = $("#spList"); if (!list) return;
  list.innerHTML = "";
  d.gallery.forEach(([img, cap], i) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "listitem"); b.className = "spot-th";
    b.innerHTML = `<img src="assets/img/${img}-sm.jpg" alt="" loading="lazy"><span><b>Fig. ${pad(i + 1)}</b>${cap}</span>`;
    b.addEventListener("click", () => showSpot(i));
    list.appendChild(b);
  });
  showSpot(0);
}
function showSpot(i) {
  spI = i; const [img, cap] = spD.gallery[i];
  const im = $("#spImg"); im.src = `assets/img/${img}.jpg`; im.alt = cap;
  $("#spCode").textContent = spD.code; $("#spCap").textContent = cap;
  $("#spIdx").textContent = `${pad(i + 1)} / ${pad(spD.gallery.length)}`;
  $$("#spList .spot-th").forEach((b, k) => { b.classList.toggle("on", k === i); b.setAttribute("aria-current", k === i ? "true" : "false"); });
}
$("#spOpen")?.addEventListener("click", () => spD && openLB(spD.gallery, spI));
const lb = $("#lightbox");
let lbReturn = null;
function openLB(list, i) { lbReturn = document.activeElement; lbList = list; lbI = i; showLB(); lb.classList.add("open"); lb.setAttribute("aria-hidden", "false"); $("#lbClose").focus(); }
function showLB() {
  const [img, cap] = lbList[lbI];
  $("#lbImg").src = `assets/img/${img}.jpg`; $("#lbImg").alt = cap;
  $("#lbCap").textContent = `Fig. ${pad(lbI + 1)} / ${pad(lbList.length)} · ${cap}`;
}
function closeLB() { lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true"); if (lbReturn) lbReturn.focus(); }
$("#lbClose").addEventListener("click", closeLB);
$("#lbPrev").addEventListener("click", () => { lbI = (lbI - 1 + lbList.length) % lbList.length; showLB(); });
$("#lbNext").addEventListener("click", () => { lbI = (lbI + 1) % lbList.length; showLB(); });
lb.addEventListener("click", (e) => { if (e.target === lb) closeLB(); });
document.addEventListener("keydown", (e) => {
  if (!lb.classList.contains("open")) return;
  if (e.key === "Escape") closeLB();
  if (e.key === "ArrowLeft") $("#lbPrev").click();
  if (e.key === "ArrowRight") $("#lbNext").click();
});

/* tabs */
const tabs = $$('#vehicles [role="tab"]');
function activateTab(key) {
  tabs.forEach((b) => { const on = b.dataset.v === key; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
  if (renderer) setVehicle(key); else renderInfo(key);
}
tabs.forEach((b, i) => {
  b.addEventListener("click", () => activateTab(b.dataset.v));
  b.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const nx = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length]; nx.focus(); nx.click();
  });
});

/* boot */
const Q = new URLSearchParams(location.search);
if (VEHICLES[Q.get("v")]) state.key = Q.get("v");
for (const k of ["night", "explode", "drive"]) if (Q.get(k) === "1") state[k] = true;
if (Q.get("mode") === "tech") state.mode = "tech";
async function boot() {
  if (state.key !== "truck") activateTab(state.key);
  renderInfo(state.key);
  const fontsReady = Promise.all([
    document.fonts.load(`500 40px "IBM Plex Mono"`),
    document.fonts.load(`600 40px "Noto Sans SC"`, "基因研究所生物样本运输"),
  ]).catch(() => {});
  await Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1800))]);
  try { initEngine(); } catch (err) {
    loadingEl.textContent = "3D needs WebGL. The photographs alongside show every vehicle.";
    console.warn("GRI fleet: WebGL unavailable", err); return;
  }
  const pre = { night: state.night, explode: state.explode, drive: state.drive };
  setVehicle(state.key);
  for (const k in pre) if (pre[k]) { state[k] = true; setPressed(k, true); }
  if (state.night) { state.nightT = 1; applyNight(); }
  if (state.explode) { state.explodeT = 1; applyExplode(); const [p, q] = viewFor(true); camera.position.copy(p); controls.target.copy(q); }
  loadingEl.remove();
  loop();
  // warm the other two scenes when idle so tab switches are instant
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 600));
  idle(() => { const b = getVehicle("bike"); techEdges(b); loadReal(b, "bike"); idle(() => { const m = getVehicle("moto"); techEdges(m); loadReal(m, "moto"); }); });
}
boot();

/* ------------------------------------------------------------------ */
/* OPS: animated campus map + live status board                         */
/* ------------------------------------------------------------------ */
const NS = "http://www.w3.org/2000/svg";
const BUILDINGS = [
  ["B2", "Biobank", "生物样本库", 150, 74, 122, 118],
  ["C1", "Cell Culture", "细胞培养", 322, 74, 176, 118],
  ["S3", "Sleeve Atelier", "躯体工坊", 542, 74, 158, 118],
  ["L0", "Fleet Depot", "车队站", 150, 242, 122, 206],
  ["R4", "Research", "研究中心", 322, 242, 176, 106],
  ["V1", "Cryo Vault", "低温库", 542, 242, 158, 206],
];
const ROUTES = [
  { id: "GRI-T-0217", kind: "t", pts: [[620, 220], [120, 220], [8, 220]], speed: 34 },
  { id: "GRI-T-0221", kind: "t", pts: [[720, 300], [720, 470], [120, 470], [120, 220], [8, 220]], speed: 30, phase: 0.55 },
  { id: "GRI-M-0311", kind: "m", pts: [[210, 200], [210, 220], [300, 220], [300, 50], [620, 50], [620, 70]], speed: 52 },
  { id: "GRI-M-0318", kind: "m", pts: [[520, 360], [520, 220], [120, 220], [120, 50], [8, 50]], speed: 48, phase: 0.3 },
  { id: "GRI-B-0102", kind: "b", pts: [[410, 240], [410, 220], [300, 220], [300, 140], [272, 140]], speed: 24 },
  { id: "GRI-B-0107", kind: "b", pts: [[272, 380], [300, 380], [300, 470], [520, 470], [520, 400], [542, 400]], speed: 22, phase: 0.6 },
  { id: "GRI-B-0115", kind: "b", pts: [[410, 192], [410, 220], [520, 220], [520, 140], [542, 140]], speed: 26, phase: 0.2 },
  { id: "GRI-T-0230", kind: "p", pts: [[700, 192], [720, 192], [720, 400], [700, 400]], speed: 18 },
];
function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function buildMap() {
  const svg = $("#map"); if (!svg) return;
  const defs = el("defs", {}, svg);
  const pat = el("pattern", { id: "mgrid", width: 20, height: 20, patternUnits: "userSpaceOnUse" }, defs);
  el("path", { d: "M20 0H0V20", fill: "none", stroke: "rgba(17,23,30,.06)", "stroke-width": 1 }, pat);
  el("rect", { width: 800, height: 520, fill: "url(#mgrid)" }, svg);
  const roads = "M120 50H720V470H120Z M120 220H720 M300 50V470 M520 220V470 M0 220H120 M0 50H120";
  el("path", { d: roads, fill: "none", stroke: "rgba(17,23,30,.15)", "stroke-width": 17, "stroke-linejoin": "round" }, svg);
  el("path", { d: roads, fill: "none", stroke: "#FAFAFA", "stroke-width": 15, "stroke-linejoin": "round" }, svg);
  const gt = el("g", { transform: "translate(14 236)" }, svg);
  el("text", { x: 0, y: 16, "font-size": 9, fill: "#6B7078", "letter-spacing": ".08em" }, gt).textContent = "G1 / GATE → CITY";
  el("text", { x: 0, y: 30, "font-size": 10, fill: "#6B7078", class: "zht" }, gt).textContent = "城市出口";
  BUILDINGS.forEach(([code, en, zh, x, y, w, h], i) => {
    const bg = el("g", {}, svg);
    el("rect", { x, y, width: w, height: h, rx: 6, fill: "#FAFAFA", stroke: "#11171E", "stroke-width": 1 }, bg);
    el("text", { x: x + 10, y: y + 16, "font-size": 8.5, fill: "#8D9198", "letter-spacing": ".08em" }, bg).textContent = `${pad(i + 1)}`;
    el("text", { x: x + 10, y: y + 40, "font-size": 20, fill: "#11171E", "letter-spacing": "-.02em" }, bg).textContent = code;
    el("text", { x: x + 10, y: y + 56, "font-size": 8.5, fill: "#6B7078", "letter-spacing": ".08em" }, bg).textContent = en.toUpperCase();
    el("text", { x: x + 10, y: y + 71, "font-size": 10, fill: "#11171E", class: "zht" }, bg).textContent = zh;
    if (code === "L0") for (let k = 0; k < 6; k++) el("rect", { x: x + 12 + k * 17, y: y + h - 50, width: 11, height: 36, rx: 2, fill: "none", stroke: "rgba(17,23,30,.2)" }, bg);
    if (code === "V1") for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) el("circle", { cx: x + 28 + b * 32, cy: y + 104 + a * 32, r: 9, fill: "none", stroke: "rgba(17,23,30,.2)" }, bg);
  });
  el("text", { x: 786, y: 508, "font-size": 9, fill: "#8D9198", "text-anchor": "end", "letter-spacing": ".08em" }, svg).textContent = "CAMPUS 01 / N ↑ / 1:4000";
  const movers = ROUTES.map((r) => {
    const d = "M" + r.pts.map((p) => p.join(" ")).join("L");
    const p = r.kind === "p";
    const path = el("path", { d, fill: "none", stroke: p ? "#F2C230" : "#11171E", "stroke-width": p ? 2.5 : 1, "stroke-dasharray": p ? "none" : "2 5", opacity: p ? 1 : 0.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
    return { r, path, len: path.getTotalLength() };
  });
  movers.forEach((mv) => {
    const gg = el("g", {}, svg), k = mv.r.kind;
    if (k === "t") el("rect", { x: -9, y: -5, width: 18, height: 10, rx: 3, fill: "#11171E" }, gg);
    else if (k === "m") el("circle", { r: 5, fill: "#FAFAFA", stroke: "#11171E", "stroke-width": 1.5 }, gg);
    else if (k === "b") el("circle", { r: 3.5, fill: "#6B7078" }, gg);
    else el("circle", { r: 6, fill: "#F2C230", stroke: "#11171E", "stroke-width": 1 }, gg);
    el("text", { x: 10, y: -8, "font-size": 8, fill: "#11171E", "letter-spacing": ".04em" }, gg).textContent = mv.r.id;
    mv.g = gg; mv.pos = (mv.r.phase || 0) * mv.len * 2;
  });
  let vis = false, last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const mv of movers) {
      mv.pos = (mv.pos + mv.r.speed * dt) % (mv.len * 2);
      const pt = mv.path.getPointAtLength(mv.pos < mv.len ? mv.pos : mv.len * 2 - mv.pos); // ping-pong
      mv.g.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    }
    if (vis && !REDUCED) requestAnimationFrame(step);
  };
  step(last);
  new IntersectionObserver((es) => { const was = vis; vis = es[0].isIntersecting; if (vis && !was) { last = performance.now(); requestAnimationFrame(step); } }).observe(svg);
}

const PAYLOADS = {
  t: [["24 sleeves", 4.0], ["18 sleeves", 4.0], ["Cradle return", 4.0]],
  m: [["Plasma ×24", -80], ["Tissue ×6", 4.0], ["Cell line ×3", 37.0], ["Plasma ×12", -20]],
  b: [["Vials ×18", 4.0], ["Slides ×40", 4.0], ["Embryo kit ×2", -196], ["Reagent ×6", 4.0]],
};
const PLACES = ["S3", "B2", "C1", "R4", "V1", "L0", "G1", "Shenzhen", "Hospital 7", "Clinic 12"];
function buildBoard() {
  const tbody = $("#board"); if (!tbody) return;
  const r = rng(20260217);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const units = ["GRI-T-0217", "GRI-T-0221", "GRI-T-0230", "GRI-M-0311", "GRI-M-0318", "GRI-M-0322", "GRI-B-0102", "GRI-B-0107", "GRI-B-0115", "GRI-B-0119", "GRI-B-0124", "GRI-M-0327"].map((id) => {
    const k = id[4].toLowerCase(); const [pl, temp] = pick(PAYLOADS[k]);
    const from = pick(PLACES.slice(0, 6)); let to = pick(PLACES); if (to === from) to = "G1";
    const st = r() < 0.6 ? "route" : r() < 0.5 ? "load" : "charge";
    const total = k === "t" ? 1800 : k === "m" ? 900 : 420;
    return { id, k, pl, temp, cur: temp + (r() - 0.5) * 0.3, from, to, st, total, eta: Math.floor(total * (0.2 + r() * 0.8)), batt: 30 + Math.floor(r() * 60), wait: 3, flash: false };
  });
  Object.assign(units[2], { st: "route", pl: "Priority / 1 sleeve", from: "S3", to: "V1", temp: 4.0, cur: 4.0 });
  const logEl = $("#log");
  const now = () => new Date().toTimeString().slice(0, 8);
  const log = (msg) => {
    const li = document.createElement("li"); li.innerHTML = `<time>${now()}</time><span>${msg}</span>`;
    logEl.prepend(li); while (logEl.children.length > 6) logEl.lastChild.remove();
  };
  const fmtT = (u) => (u.temp <= -100 ? u.cur.toFixed(1) : (u.cur > 0 ? "+" : "") + u.cur.toFixed(2)) + " °C";
  const fmtEta = (s) => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
  const LBL = { route: "En route", load: "Hand-off", charge: "Charging", hold: "Hold" };
  const render = () => {
    tbody.innerHTML = units.map((u, i) => {
      const prog = u.st === "route" ? 1 - u.eta / u.total : u.st === "charge" ? u.batt / 100 : 1;
      const eta = u.st === "route" ? fmtEta(Math.max(0, u.eta)) : u.st === "charge" ? `${u.batt}%` : u.st === "hold" ? "—" : "00:00";
      return `<tr class="${u.flash ? "flash" : ""}${u.st === "hold" ? " warn" : ""}"><td class="n">${pad(i + 1)}</td><td class="u">${u.id}</td><td>${u.from} → ${u.to}</td><td>${u.pl}</td><td>${fmtT(u)}</td><td>${eta}<span class="bar"><i style="width:${(clamp(prog, 0, 1) * 100).toFixed(0)}%"></i></span></td><td><span class="st ${u.st}">${LBL[u.st]}</span></td></tr>`;
    }).join("");
    units.forEach((u) => (u.flash = false));
    const c = (s) => units.filter((u) => u.st === s).length;
    $("#kRoute").textContent = pad(c("route")); $("#kLoad").textContent = pad(c("load")); $("#kCharge").textContent = pad(c("charge")); $("#kHold").textContent = pad(c("hold"));
  };
  const stepBoard = () => {
    for (const u of units) {
      u.cur += (u.temp - u.cur) * 0.3 + (r() - 0.5) * (u.temp <= -100 ? 0.4 : 0.06);
      if (u.st === "route") {
        u.eta -= u.k === "b" ? 9 : 14;
        if (r() < 0.004 && u.temp > -100) { u.st = "hold"; u.wait = 4; u.cur = u.temp + 0.6; u.flash = true; log(`${u.id} excursion +0.6 °C / rerouted to nearest bay`); }
        else if (u.eta <= 0) { u.st = "load"; u.wait = 3 + Math.floor(r() * 4); u.flash = true; log(`${u.id} arrived ${u.to} / custody closed / ${u.pl}`); }
      } else if (u.st === "load" || u.st === "hold") {
        if (--u.wait <= 0) {
          if (u.st === "hold") log(`${u.id} back in band ${fmtT(u)} / resumed`);
          u.from = PLACES.indexOf(u.to) > 5 ? "L0" : u.to; do { u.to = pick(PLACES); } while (u.to === u.from);
          [u.pl, u.temp] = pick(PAYLOADS[u.k]); u.eta = Math.floor(u.total * (0.5 + r() * 0.5));
          if (u.batt < 25) { u.st = "charge"; log(`${u.id} docked at L0 / charging from ${u.batt}%`); }
          else { u.st = "route"; log(`${u.id} sealed ${u.pl} at ${u.from} / departing for ${u.to}`); }
          u.flash = true;
        }
      } else if (u.st === "charge") {
        u.batt = Math.min(100, u.batt + 3 + Math.floor(r() * 3));
        if (u.batt >= 100) { u.st = "route"; u.flash = true; log(`${u.id} charged / released to dispatch`); }
      }
      if (u.st === "route" && r() < 0.3) u.batt = Math.max(5, u.batt - 1);
    }
    render();
  };
  log("GRI-T-0230 priority run S3 → V1 / escort assigned");
  log("GRI-B-0102 hand-off at B2 / 18 vials / signed");
  log("GRI-T-0217 sealed 24 sleeves at S3 / departing for Shenzhen");
  render();
  let timer = null;
  new IntersectionObserver((es) => {
    if (es[0].isIntersecting && !timer) timer = setInterval(stepBoard, 1500);
    else if (!es[0].isIntersecting && timer) { clearInterval(timer); timer = null; }
  }).observe(tbody.closest(".board-wrap"));
}
function buildTicker() {
  const t = $("#ticker"); if (!t) return;
  const items = ["Fleet / GRI-T-0217 en route Shanghai → Shenzhen / 24 sleeves / +4.0 °C", "GRI-M-0311 / plasma ×24 / −80 °C", "GRI-B-0102 / C1 → B2 / vials ×18", "Custody integrity / 99.998 %", "GRI-T-0230 / priority run / S3 → V1", "Snow protocol active / 30 km/h on campus", "Sleeves lost in transit / 0", "生命，按需定制。"];
  t.innerHTML = items.concat(items).map((s) => `<b>${s}</b>`).join("");
}
function clockTick() { const c = $("#clock"); if (c) c.textContent = new Date().toTimeString().slice(0, 8) + " CST"; }
buildMap(); buildBoard(); buildTicker(); clockTick(); setInterval(clockTick, 1000);
