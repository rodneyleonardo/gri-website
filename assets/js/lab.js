// GRI / 基因研究所 / Building B2 interactive walkthrough (lab.html).
// Procedural building + scanned equipment GLBs (assets/models). three.js r160 via import map.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const PI = Math.PI;
const $ = (id) => document.getElementById(id);
const INK = "#11171E", PAPER = "#FAFAFA", STEEL = "#6B7078", HAZARD = "#F2C230", LINE = "#C9CBCF";
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
const ZH = '"Hiragino Sans GB", "Noto Sans SC", "PingFang SC", sans-serif';
const H = 3.6, HG = 5.0, DOOR = 2.6, EYE = 1.65;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = matchMedia("(pointer: coarse)").matches;
const pad2 = (n) => String(n).padStart(2, "0");
const yawTo = (fx, fz, tx, tz) => Math.atan2(-(tx - fx), -(tz - fz));

/* ------------------------------------------------------------------ data */
const ROOMS = [
  { id: "L", letter: "L", zh: "大厅", en: "Lobby", code: "GRI / B2-00 / LEVEL 1", rect: [-34, -22, -8, 8], spawn: [-29.5, 6.2, yawTo(-29.5, 6.2, -28, -8)], img: "campus-pylon-sm.jpg",
    desc: "Glass entry on the campus axis. The 基 lightwall, reception and the visitor pylon. Every pass is issued here." },
  { id: "A", letter: "A", zh: "基因测序", en: "Gene Sequencing", code: "GRI / A01 / LEVEL 1", rect: [-22, -10, -12, -1.6], spawn: [-16, -2.8, 0], img: "lab-reagents-sm.jpg",
    desc: "Twelve sequencers read 4,000 genomes a day. Every sleeve begins as a file: 3.1 billion base pairs, checked twice." },
  { id: "B", letter: "B", zh: "细胞培养", en: "Cell Culture", code: "GRI / B01 / LEVEL 1", rect: [-10, 2, -12, -1.6], spawn: [-4, -2.8, 0], img: "incubator-sm.jpg",
    desc: "Amber incubators hold stem-cell lines at 37°C and 5% CO₂. Biosafety cabinets keep the air sterile, laminar and quiet." },
  { id: "C", letter: "C", zh: "生物样本库", en: "Biobank", code: "GRI / C01 / LEVEL 1", rect: [2, 16, -12, -1.6], spawn: [9, -2.8, 0], img: "biobank-pods-sm.jpg",
    desc: "Cryo pods C-01 to C-04 hold the master cell banks in nitrogen vapour at -196°C. The mist is normal." },
  { id: "D", letter: "D", zh: "基因编辑", en: "Gene Editing", code: "GRI / D01 / LEVEL 1", rect: [-22, -8, 1.6, 12], spawn: [-15, 2.8, PI], img: "pipette-sample-sm.jpg",
    desc: "Guide design, robotic plate handling and verification microscopy. The edit is planned in silico and executed by machine." },
  { id: "E", letter: "E", zh: "生物安全三级实验室", en: "BSL-3 Containment", code: "GRI / E01 / LEVEL 1", rect: [-8, 4, 1.6, 12], spawn: [-2, 5.4, PI], img: "containment-suits-sm.jpg", hz: true,
    desc: "Biosafety level 3. Negative pressure cascade, double airlock, yellow suits and the two-person rule. Escorted access only." },
  { id: "F", letter: "F", zh: "数据中心", en: "Data Centre", code: "GRI / F01 / LEVEL 1", rect: [4, 16, 1.6, 12], spawn: [10, 2.8, PI], img: "biobank-building-night-sm.jpg",
    desc: "Forty racks model every edit before it is made. 18 petabytes of genomes, mirrored nightly to the campus vault." },
  { id: "G", letter: "G", zh: "义体展厅", en: "Sleeve Gallery", code: "GRI / G01 / LEVEL 1", rect: [16, 28, -8, 8], spawn: [17.6, 0, -PI / 2], img: "sleeve-store-sm.jpg",
    desc: "Five base subjects in frosted bags, lit from behind. Finished sleeves rest here before dispatch. 生命，按需定制。" },
];
const CORRIDOR = { id: "COR", letter: "—", zh: "走廊", en: "Corridor", code: "GRI / B2-COR / LEVEL 1", rect: [-22, 16, -1.6, 1.6] };
const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));

const HOTSPOTS = [
  { room: "L", p: [-28, 2.15, -7.45], t: "Stack Lightwall", zh: "基 标识灯墙", img: "sleeve-store-sm.jpg",
    x: "Seven metres of diffused LED behind frosted acrylic, with the 基 Stack mark in solid ink. 基 means base, foundation, gene. Every GRI building opens on it.",
    s: [["Size", "7.0 × 2.8 m"], ["Colour temp.", "4,800 K"], ["Mark", "基 Stack, ink #11171E"]] },
  { room: "L", p: [-28, 1.4, -4.5], t: "Reception", zh: "接待处", img: "ad-life-made-to-order-sm.jpg",
    x: "Visitors are scanned, briefed and issued a pass with zone clearance. Escorts for zone E are assigned here.",
    s: [["Open", "07:00 to 22:00"], ["Pass", "Visitor / L A B C D F G"], ["Escort", "Required for E"]] },
  { room: "L", p: [-32.75, 1.9, 3.0], t: "Campus Pylon", zh: "园区标识塔", img: "v2/campus-pylon-sm.jpg",
    x: "The same white pylon stands at every campus gate. 基因研究所, vertical, in Hiragino Sans GB. Lit from within at dusk.",
    s: [["Height", "2.7 m"], ["Finish", "Back-lit solid surface"], ["Since", "GRI / EST. 2024"]] },
  { room: "A", p: [-16, 1.75, -7.5], t: "Sequencer NX-9", zh: "NX-9 测序仪", img: "gri-ui-tablet-biobank.jpg",
    x: "The flagship long-read sequencer. A full human genome in 38 minutes at 30× coverage. Base calls stream straight to the data centre.",
    s: [["Throughput", "4,000 genomes / day"], ["Read length", "Up to 2 Mb"], ["Accuracy", "Q30, 99.9%"]] },
  { room: "A", p: [-20, 1.9, -11.35], t: "Reagent Wall", zh: "试剂墙", img: "v2/lab-reagents-sm.jpg",
    x: "Barcoded reagents, picked by hand and tracked by lot. Amber glass for anything light-sensitive.",
    s: [["Stock", "1,140 SKUs"], ["Storage", "4°C to 22°C"], ["Tracking", "GRI-LOT barcode"]] },
  { room: "A", p: [-16, 3.0, -11.7], t: "Base-call Display", zh: "碱基识别显示", img: "gri-ui-phone-sampletracker.jpg",
    x: "Live chromatograms from the run in progress. Four traces, one per base. When a trace goes flat, someone is paged.",
    s: [["Run", "0217 / live"], ["Panel", "3.2 m, 8K"], ["Alerting", "Q-score under 30"]] },
  { room: "B", p: [-4.25, 2.45, -10.9], t: "CO₂ Incubators", zh: "二氧化碳培养箱", img: "v2/incubator-sm.jpg",
    x: "Six double-chamber incubators hold induced stem-cell lines. The amber light is the chamber lamp, kept warm and dim for the cells.",
    s: [["Temperature", "37.0°C ±0.1"], ["Atmosphere", "5% CO₂, 95% RH"], ["Chambers", "12"]] },
  { room: "B", p: [-9.15, 1.95, -7.1], t: "Biosafety Cabinet", zh: "生物安全柜", img: "researcher-cleanroom-sm.jpg",
    x: "Class II cabinets with HEPA laminar flow. Every open-vessel step happens behind this glass sash.",
    s: [["Class", "II, type A2"], ["Airflow", "0.45 m/s downflow"], ["Filter", "HEPA H14"]] },
  { room: "B", p: [-4, 1.2, -7.1], t: "Culture Plates", zh: "培养皿", img: "v2/petri-cell-culture-sm.jpg",
    x: "Each dish is a colony from one edited cell. The good ones go up to flasks, the rest go to the autoclave.",
    s: [["Medium", "Stem-cell medium"], ["Passage", "P3 to P12"], ["Imaging", "Every 6 h"]] },
  { room: "C", p: [3.85, 1.7, -9.35], t: "Cryo Pod C-01", zh: "生物样本库 C-01", img: "v2/biobank-pods-sm.jpg",
    x: "Walk-in vapour-phase nitrogen pods. The glowing frame means the door is sealed and the interior is at temperature.",
    s: [["Temperature", "-196°C vapour"], ["Capacity", "48,000 vials"], ["Access", "Two-key, logged"]] },
  { room: "C", p: [2.95, 1.75, -6.7], t: "-80°C Freezers", zh: "超低温冰箱", img: "v2/biobank-cryo-unit-sm.jpg",
    x: "Working stock lives here, one step from the bench. Each door logs who opened it and for how long.",
    s: [["Set point", "-80°C"], ["Units", "4"], ["Backup", "LN₂ + generator"]] },
  { room: "C", p: [12.6, 1.4, -3.3], t: "Sample Terminal", zh: "样本终端", img: "tablet-biobank-sm.jpg",
    x: "Scan a vial, see its whole life: donor, edits, passages, every thaw. The biobank never forgets.",
    s: [["System", "GRI Biobank OS"], ["Records", "2.4 M vials"], ["Audit", "Full chain"]] },
  { room: "D", p: [-15.3, 2.35, 8], t: "Plate Robot", zh: "移液机器人", img: "v2/pipette-sample-sm.jpg",
    x: "A six-axis arm moves plates between the liquid handler, sealer and imager. It never gets tired and never sneezes.",
    s: [["Axes", "6"], ["Repeatability", "±0.02 mm"], ["Plates / h", "180"]] },
  { room: "D", p: [-19, 1.45, 11.0], t: "Verification Microscopes", zh: "验证显微镜", img: "w01-researcher.jpg",
    x: "Confocal imaging checks every edit at the cell level before a line is approved for culture.",
    s: [["Mode", "Confocal, live cell"], ["Objective", "63× oil"], ["Sign-off", "Two researchers"]] },
  { room: "D", p: [-11.5, 2.95, 11.7], t: "Guide Design Wall", zh: "向导设计墙", img: "v2/cell-culture-building-sm.jpg",
    x: "The edit plan, base by base. Guide sequence, cut site and off-target score, reviewed on the wall before anything is touched.",
    s: [["Tool", "Cas-class nuclease"], ["Off-target", "Score under 0.2"], ["Review", "Daily, 09:00"]] },
  { room: "E", p: [-2, 2.3, 1.25], t: "Airlock E-01", zh: "气闸 E-01", img: "researcher-hazard-yellow-sm.jpg", hz: true,
    x: "Two interlocked doors: only one opens at a time. The room behind runs at negative pressure so air only ever flows in.",
    s: [["Pressure", "-50 Pa cascade"], ["Doors", "Interlocked pair"], ["Entry", "Suit + escort"]] },
  { room: "E", p: [-7.35, 1.6, 7.2], t: "Containment Suits", zh: "防护服", img: "v2/containment-suits-sm.jpg", hz: true,
    x: "Hazard-yellow positive-pressure suits, one per officer, checked before every shift. Yellow means you are seen.",
    s: [["Rating", "BSL-3 / PAPR"], ["Colour", "Hazard #F2C230"], ["Check", "Every shift"]] },
  { room: "E", p: [-2, 1.75, 10.6], t: "Class III Glovebox", zh: "三级手套箱", img: "v2/bsl3-sample-case-sm.jpg", hz: true,
    x: "Fully sealed cabinet. Hands go in through the gloves, nothing else does. Materials leave through the autoclave only.",
    s: [["Class", "III, gas-tight"], ["Ports", "4 glove ports"], ["Exit", "Pass-through autoclave"]] },
  { room: "E", p: [1.6, 1.25, 7.5], t: "Biohazard Case", zh: "生物危害样本箱", img: "v2/biohazard-case-sm.jpg", hz: true,
    x: "Sealed transport case for samples leaving containment. Tamper tape, barcode and a do-not-open label in two languages.",
    s: [["Code", "GRI-E117"], ["Seal", "Tamper-evident"], ["Label", "请勿打开 / Do not open"]] },
  { room: "F", p: [8.5, 1.7, 6.6], t: "Compute Racks", zh: "计算机柜", img: "biobank-building-night-sm.jpg",
    x: "Forty racks simulate every edit across the whole genome before a single cell is touched. White lights are healthy.",
    s: [["Racks", "40"], ["Storage", "18 PB"], ["Cooling", "Cold aisle, 18°C"]] },
  { room: "F", p: [10, 1.6, 10.9], t: "Operations Console", zh: "运维控制台", img: "app-sample-tracker-sm.jpg",
    x: "The floor's nervous system. Sequencer runs, freezer temperatures and airlock states, on one screen.",
    s: [["Uptime", "99.998%"], ["Shift", "24 / 7"], ["Mirror", "Campus vault"]] },
  { room: "G", p: [27.2, 1.85, 0], t: "Base Subject 03", zh: "基础个体 03", img: "sleeve-hero-sm.jpg", link: ["store.html", "Visit the sleeve store"],
    x: "A finished base sleeve in its frosted transport bag, lit from behind. Grown, checked, packaged. Ready to be made yours.",
    s: [["Series", "GRI-BASE"], ["Status", "Ready for dispatch"], ["Bag", "Frosted PE, sealed"]] },
  { room: "G", p: [21.5, 1.3, 0], t: "Starter Kit Plinth", zh: "入门套装", img: "sleeve-close-sm.jpg", link: ["store.html", "Open the store"],
    x: "Every sleeve ships with a folded base garment, a care card and a sealed sample pouch.",
    s: [["Contents", "Garment, card, pouch"], ["Packaging", "Clear PE + label"], ["Ships", "With the sleeve"]] },
  { room: "G", p: [19, 2.4, 7.6], t: "Dispatch", zh: "配送", img: "van-luminous-box-sm.jpg", link: ["fleet.html", "See the fleet"],
    x: "Sleeves leave B2 by the cold-chain fleet: luminous box trucks, cryo bikes and couriers.",
    s: [["Chain", "4°C, monitored"], ["Fleet", "Truck, bike, motorbike"], ["Range", "Campus + city"]] },
];

window.GRI_LAB_DATA = { ROOMS, HOTSPOTS }; // shared with the photoreal panorama tour (pano.js)
// guided tour path; points with `stop` dwell and caption
const TOUR = [
  { x: -29.5, z: 6.2, stop: "L", look: [-28, -8] },
  { x: -24.5, z: 0.2 }, { x: -16, z: 0 },
  { x: -16, z: -3.6, stop: "A", look: [-16, -9] }, { x: -16, z: 0 },
  { x: -15, z: 0 }, { x: -15, z: 4.2, stop: "D", look: [-15.3, 8] }, { x: -15, z: 0 },
  { x: -4, z: 0 }, { x: -4, z: -3.8, stop: "B", look: [-4.2, -11.5] }, { x: -4, z: 0 },
  { x: -2, z: 0 }, { x: -2, z: 2.8 }, { x: -2, z: 5.6, stop: "E", look: [-2, 11.5] }, { x: -2, z: 2.8 }, { x: -2, z: 0 },
  { x: 9, z: 0 }, { x: 9, z: -3.8, stop: "C", look: [9, -10.5] }, { x: 9, z: 0 },
  { x: 10, z: 0 }, { x: 10, z: 3.6, stop: "F", look: [10, 11] }, { x: 10, z: 0 },
  { x: 16.5, z: 0 }, { x: 19.2, z: 0, stop: "G", look: [28, 0] },
];
const TOUR_STOPS = TOUR.filter((p) => p.stop).length;

/* ------------------------------------------------------------------ DOM */
const viewer = $("labViewer");
const ui = {
  loading: $("labLoading"), loadBar: $("labLoadBar"), room: $("labRoom"), roomLetter: $("labRoomLetter"), roomZh: $("labRoomZh"), roomEn: $("labRoomEn"), roomCode: $("labRoomCode"),
  mapSvg: $("labMapSvg"), prompt: $("labPrompt"), promptName: $("labPromptName"), tip: $("labTip"),
  caption: $("labCaption"), capStep: $("labCapStep"), capCode: $("labCapCode"), capTitle: $("labCapTitle"), capText: $("labCapText"), capBar: $("labCapBar"),
  card: $("labCard"), cardX: $("labCardX"), cardImg: $("labCardImg"), cardCode: $("labCardCode"), cardTitle: $("labCardTitle"), cardZh: $("labCardZh"), cardText: $("labCardText"), cardSpec: $("labCardSpec"), cardLink: $("labCardLink"),
  start: $("labStart"), go: $("labGo"), goTour: $("labGoTour"), joy: $("labJoy"), knob: $("labJoyKnob"),
  btTour: $("btTour"), btHouse: $("btHouse"), btLock: $("btLock"), btFull: $("btFull"),
};
if (isTouch) viewer.classList.add("touch");
const setProgress = (p) => { ui.loadBar.style.width = Math.round(p * 100) + "%"; };
const tick = () => new Promise((r) => setTimeout(r, 0));

/* ------------------------------------------------------------------ page: zones index list */
let pendingStart = null;
let state; // defined below
function buildRoomList() {
  const wrap = $("labRooms");
  wrap.innerHTML = "";
  ROOMS.forEach((r, i) => {
    const el = document.createElement("div");
    el.className = "row" + (r.hz ? " hz" : "");
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.innerHTML = `<span class="n"></span><span class="lt"><i></i></span><div class="nm"><span class="zh"></span><b></b><span class="label"></span></div><p class="ds"></p><figure class="ph" style="margin:0"><img loading="lazy" alt=""></figure><span class="go link arrow">Go to</span>`;
    el.querySelector(".n").textContent = pad2(i + 1);
    el.querySelector(".lt i").textContent = r.letter;
    el.querySelector(".nm .zh").textContent = r.zh;
    el.querySelector(".nm b").textContent = r.en;
    el.querySelector(".nm .label").textContent = r.code;
    el.querySelector(".ds").textContent = r.desc;
    const img = el.querySelector("img"); img.src = "assets/img/" + r.img; img.alt = `${r.en}, ${r.zh}`;
    const go = () => {
      viewer.scrollIntoView({ behavior: "smooth", block: "center" });
      const run = () => { teleportTo(r); viewer.focus({ preventScroll: true }); };
      if (state && state.ready) setTimeout(run, 350); else pendingStart = run;
    };
    el.addEventListener("click", go);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    wrap.appendChild(el);
  });
  const hc = $("labHsCount");
  if (hc) hc.textContent = `${pad2(HOTSPOTS.length)} / Inspectable`;
}
buildRoomList();

/* ------------------------------------------------------------------ renderer */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
} catch (err) {
  ui.loading.innerHTML = "<span>3D view needs WebGL / 需要 WebGL</span>";
  throw err;
}
let dpr = Math.min(window.devicePixelRatio || 1, 2);
renderer.setPixelRatio(dpr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
viewer.prepend(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
const BG = new THREE.Color("#E6E7E9");
scene.background = BG;
scene.fog = new THREE.Fog(BG, 24, 70);
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 220);
camera.rotation.order = "YXZ";

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd2d6, 0.32);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(4, 32, 9);
sun.target.position.set(-3, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 22, bottom: -22, near: 5, far: 70 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

/* v03 photoreal pass: ground-truth ambient occlusion (contact shadows in corners, under benches and kit) */
const post = { on: true };
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
post.ao = new GTAOPass(scene, camera, 800, 500);
post.ao.output = (new URLSearchParams(location.search).has("aoview")) ? GTAOPass.OUTPUT.AO : GTAOPass.OUTPUT.Default;
post.ao.updateGtaoMaterial({ radius: 1.1, distanceExponent: 1.4, thickness: 2.0, scale: 1.7, samples: 16 });
post.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
composer.addPass(post.ao);
// sprites (hotspots, room labels) stay out of the AO normal/depth pass, otherwise they print as black cards
{ const aoRender = post.ao.render.bind(post.ao); post.ao.render = (...args) => {
  const hid = []; scene.traverse((o) => { if (o.isSprite && o.visible) { o.visible = false; hid.push(o); } });
  aoRender(...args); hid.forEach((o) => { o.visible = true; });
}; }
if (new URLSearchParams(location.search).has("noao")) post.ao.enabled = false;
if (new URLSearchParams(location.search).has("nopost")) post.on = false;
composer.addPass(new OutputPass());


function resize() {
  const w = viewer.clientWidth, h = viewer.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr); composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewer);

/* ------------------------------------------------------------------ canvas textures */
const GR = [[356, 149, 63, 451], [716, 149, 63, 451], [215, 227, 706, 63], [400, 342, 335, 64], [400, 458, 335, 64], [150, 573, 835, 64], [536, 677, 63, 273], [317, 767, 501, 63], [202, 921, 732, 63]];
const GP = [[[297, 708], [414, 637], [457, 680], [336, 765]], [[679, 680], [721, 637], [837, 708], [797, 765]]];

function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function drawGlyph(g, x, y, size, color) {
  const s = size / 1135;
  g.fillStyle = color;
  for (const [a, b, w, h] of GR) { rr(g, x + a * s, y + b * s, w * s, h * s, 13 * s); g.fill(); }
  for (const poly of GP) { g.beginPath(); poly.forEach(([a, b], i) => (i ? g.lineTo(x + a * s, y + b * s) : g.moveTo(x + a * s, y + b * s))); g.closePath(); g.fill(); }
}
function drawMark(g, x, y, size, bg = INK, fg = PAPER) {
  g.fillStyle = bg; rr(g, x, y, size, size, size * 0.22); g.fill();
  drawGlyph(g, x, y, size, fg);
}
function fitFont(g, text, maxW, size, weight, family) {
  let s = size;
  do { g.font = `${weight} ${s}px ${family}`; s -= 2; } while (g.measureText(text).width > maxW && s > 8);
}
function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData.ctx = g;
  return t;
}
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

const T = {};
function buildTextures() {
  T.grid = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(17,23,30,.07)"; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h);
  }, { repeat: true });
  T.tiles = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(17,23,30,.2)"; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = "rgba(17,23,30,.1)";
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(48 + i * 32, 48 + j * 32, 3, 0, 7); g.fill(); }
  }, { repeat: true });
  T.hazard = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = HAZARD; g.fillRect(0, 0, w, h);
    g.fillStyle = INK;
    for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 32 + h, 0); g.lineTo(i * 64 + h, 0); g.closePath(); g.fill(); }
  }, { repeat: true });
  T.rackFace = canvasTex(128, 512, (g, w, h) => {
    g.fillStyle = "#151B22"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#222A33";
    for (let y = 18; y < h - 18; y += 7) for (let x = 12; x < w - 12; x += 7) g.fillRect(x, y, 4, 4);
    g.strokeStyle = "#2D3640"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
  T.incWin = canvasTex(256, 200, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#FFE3B0"); gr.addColorStop(1, "#E9A55A");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(120,70,20,.35)"; g.fillRect(0, h * 0.48, w, 5);
    g.fillStyle = "rgba(255,250,240,.7)";
    for (let i = 0; i < 5; i++) { g.fillRect(22 + i * 46, h * 0.48 - 46, 30, 46); g.fillRect(22 + i * 46, h - 50, 30, 46); }
  });
  T.podWin = canvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#FFF1D6"); gr.addColorStop(1, "#F0B46A");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(40, 30, w - 80, 8);
    for (let s = 0; s < 4; s++) {
      const y = 120 + s * 92;
      g.fillStyle = "rgba(150,95,40,.35)"; g.fillRect(24, y, w * 0.62, 6);
      g.fillStyle = "rgba(255,252,246,.95)";
      for (let i = 0; i < 4; i++) g.fillRect(30 + i * 36, y - 30, 26, 30);
    }
    g.fillStyle = "rgba(170,170,175,.55)"; g.fillRect(w * 0.7, 120, w * 0.26, h - 150);
  });
  T.freezer = canvasTex(256, 128, (g, w) => {
    g.fillStyle = "#0E1319"; g.fillRect(0, 0, w, 128);
    g.fillStyle = PAPER; g.font = `500 54px ${MONO}`; g.fillText("-80°C", 20, 72);
    g.fillStyle = "#9AA0A8"; g.font = `400 16px ${MONO}`; g.fillText("ULT / DOOR OK / GRI-C", 22, 104);
  });
  T.seqScreen = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = "#0E1319"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#9AA0A8"; g.font = `500 15px ${MONO}`; g.fillText("NX-9 / RUN 0217", 14, 24);
    g.fillStyle = PAPER; g.font = `500 32px ${MONO}`; g.fillText("74%", 14, 70);
    g.fillStyle = "#2A323C"; g.fillRect(14, 90, w - 28, 4);
    g.fillStyle = PAPER; g.fillRect(14, 90, (w - 28) * 0.74, 4);
  });
  T.tablet = canvasTex(384, 256, (g, w) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, 256);
    drawMark(g, 18, 16, 34);
    g.fillStyle = INK; g.font = `500 18px ${MONO}`; g.fillText("BIOBANK / C", 64, 40);
    g.font = `400 13px ${MONO}`; g.fillStyle = STEEL; g.fillText("SCAN VIAL TO OPEN RECORD", 18, 84);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = "rgba(17,23,30,.15)"; g.fillRect(18, 124 + i * 28, w - 36, 1);
      g.fillStyle = INK; g.fillText(`GRI-C0${i + 1}-${4821 + i * 37}`, 18, 117 + i * 28);
      g.fillStyle = STEEL; g.fillText("-196°C", w - 80, 117 + i * 28);
    }
  });
  T.crispr = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#0E1319"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#9AA0A8"; g.font = `500 20px ${MONO}`; g.fillText("D / GUIDE DESIGN / 向导设计", 36, 48);
    g.fillText("TARGET  GRI-HBB-07", w - 300, 48);
    g.fillStyle = "#2A323C"; g.fillRect(36, 70, w - 72, 1);
    const seq = "ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCC";
    g.font = `500 30px ${MONO}`;
    for (let i = 0; i < 26; i++) {
      const on = i >= 9 && i < 19;
      if (on) { g.fillStyle = "rgba(250,250,250,.1)"; g.fillRect(36 + i * 36, 120, 34, 46); }
      g.fillStyle = on ? PAPER : "#6B7078"; g.fillText(seq[i], 44 + i * 36, 156);
      g.fillStyle = on ? "#C9CBCF" : "#3A424C"; g.fillText({ A: "T", T: "A", G: "C", C: "G" }[seq[i]], 44 + i * 36, 214);
    }
    g.fillStyle = PAPER; g.fillRect(36 + 16 * 36, 104, 2, 128);
    g.fillStyle = "#9AA0A8"; g.font = `400 16px ${MONO}`; g.fillText("CUT SITE / 切割位点", 36 + 16 * 36 + 10, 100);
    g.fillText("GUIDE / 20 NT", 36 + 9 * 36, 260);
    const rows = [["ON-TARGET", "0.94"], ["OFF-TARGET", "0.07"], ["GC CONTENT", "55%"], ["STATUS", "APPROVED"]];
    rows.forEach(([k, v], i) => {
      g.fillStyle = "#2A323C"; g.fillRect(36, 340 + i * 38, 400, 1);
      g.fillStyle = "#6B7078"; g.font = `400 18px ${MONO}`; g.fillText(k, 36, 330 + i * 38);
      g.fillStyle = PAPER; g.font = `500 18px ${MONO}`; g.fillText(v, 260, 330 + i * 38);
    });
    for (let i = 0; i < 40; i++) {
      const v = Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
      g.fillStyle = i === 23 ? PAPER : "#3A424C"; g.fillRect(520 + i * 11, 470 - v * 160, 6, v * 160 + 2);
    }
    g.fillStyle = "#6B7078"; g.font = `400 14px ${MONO}`; g.fillText("OFF-TARGET SCAN / GENOME-WIDE", 520, 494);
  });
  T.np = canvasTex(400, 520, (g, w) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, 520);
    g.fillStyle = HAZARD; g.fillRect(0, 0, w, 150);
    g.fillStyle = INK; g.beginPath(); g.moveTo(w / 2, 22); g.lineTo(w / 2 + 62, 128); g.lineTo(w / 2 - 62, 128); g.closePath(); g.fill();
    g.fillStyle = HAZARD; g.font = `600 64px ${MONO}`; g.textAlign = "center"; g.fillText("!", w / 2, 116); g.textAlign = "left";
    g.fillStyle = INK; g.font = `600 52px ${ZH}`; g.fillText("负压区", 28, 222);
    fitFont(g, "NEGATIVE PRESSURE", w - 56, 30, 500, MONO); g.fillText("NEGATIVE PRESSURE", 28, 266);
    g.fillRect(28, 290, w - 56, 2);
    g.font = `400 84px ${MONO}`; g.fillText("-50", 28, 384); g.font = `400 30px ${MONO}`; g.fillText("Pa", 210, 384);
    g.fillStyle = STEEL; g.font = `400 19px ${MONO}`; g.fillText("AUTHORISED PERSONNEL ONLY", 28, 430); g.font = `400 19px ${ZH}`; g.fillText("非授权人员禁止入内", 28, 462);
    g.font = `400 19px ${MONO}`; g.fillText("GRI / E01 / BSL-3", 28, 498);
  });
  T.directory = canvasTex(512, 720, (g, w) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, 720);
    drawMark(g, 32, 32, 64);
    g.fillStyle = INK; g.font = `500 26px ${MONO}`; g.fillText("BUILDING B2", 116, 62); g.fillStyle = STEEL; g.font = `400 18px ${ZH}`; g.fillText("实验楼 / 楼层导览", 116, 90);
    g.fillStyle = INK; g.fillRect(32, 124, w - 64, 2);
    ROOMS.filter((r) => r.id !== "L").forEach((r, i) => {
      const y = 170 + i * 74;
      if (r.hz) { g.fillStyle = HAZARD; g.fillRect(32, y - 34, 52, 52); }
      g.fillStyle = INK; g.font = `400 40px ${MONO}`; g.fillText(r.letter, 44, y + 8);
      fitFont(g, r.zh, 300, 22, 600, ZH); g.fillText(r.zh, 104, y - 8);
      g.fillStyle = STEEL; fitFont(g, r.en.toUpperCase(), 300, 16, 400, MONO); g.fillText(r.en.toUpperCase(), 104, y + 16);
      g.fillStyle = INK; g.font = `400 22px ${MONO}`; g.fillText("→", w - 64, y + 2);
      g.fillStyle = "rgba(17,23,30,.15)"; g.fillRect(32, y + 30, w - 64, 1);
    });
  });
  T.wordmark = canvasTex(1536, 512, (g, w) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, 512);
    drawMark(g, 70, 70, 200);
    g.fillStyle = INK; g.font = `400 200px ${MONO}`; g.fillText("GRI", 320, 250);
    g.font = `600 92px ${ZH}`; g.fillText("基因研究所", 760, 240);
    g.fillRect(70, 310, w - 140, 2);
    g.font = `500 36px ${MONO}`; g.fillText("GENETIC RESEARCH INSTITUTE", 70, 372);
    g.fillStyle = STEEL; g.font = `400 30px ${MONO}`; g.fillText("LIFE, MADE TO ORDER.", 70, 430); g.font = `400 30px ${ZH}`; g.fillText("生命，按需定制。", 480, 430);
    g.font = `400 24px ${MONO}`; g.fillText("CAMPUS 01 / BUILDING B2", w - 420, 430);
  });
  T.desk = canvasTex(1024, 256, (g, w) => {
    g.fillStyle = "#F4F4F2"; g.fillRect(0, 0, w, 256);
    drawMark(g, 60, 70, 110);
    g.fillStyle = INK; g.font = `400 64px ${MONO}`; g.fillText("RECEPTION", 200, 132);
    g.font = `600 44px ${ZH}`; g.fillText("接待处", 200, 196);
    g.fillStyle = STEEL; g.font = `400 22px ${MONO}`; g.fillText("VISITOR PASS / 访客通行证", w - 360, 196);
  });
  T.pylon = canvasTex(256, 720, (g, w) => {
    g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, w, 720);
    drawMark(g, w / 2 - 54, 56, 108);
    g.fillStyle = INK; g.font = `600 64px ${ZH}`; g.textAlign = "center";
    "基因研究所".split("").forEach((c, i) => g.fillText(c, w / 2, 250 + i * 78));
    g.fillRect(36, 630, w - 72, 2);
    g.font = `500 20px ${MONO}`; g.fillText("GRI / EST. 2024", w / 2, 670); g.textAlign = "left";
  });
  T.floorMark = canvasTex(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(17,23,30,.45)"; g.lineWidth = 5; rr(g, 8, 8, w - 16, h - 16, 110); g.stroke();
    drawGlyph(g, 0, 0, w, "rgba(17,23,30,.5)");
  });
  T.gallery = canvasTex(1536, 512, (g, w) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, 512);
    g.fillStyle = INK; g.font = `400 120px ${MONO}`; g.fillText("G", 60, 170);
    g.font = `600 84px ${ZH}`; g.fillText("义体展厅", 190, 150);
    g.font = `500 44px ${MONO}`; g.fillText("SLEEVE GALLERY", 190, 220);
    g.fillRect(60, 270, w - 120, 2);
    g.fillStyle = STEEL; g.font = `400 30px ${MONO}`;
    g.fillText("BASE SUBJECTS 01 — 05 / READY FOR DISPATCH", 60, 330);
    g.fillText("LIFE, MADE TO ORDER.", 60, 380); g.font = `400 30px ${ZH}`; g.fillText("生命，按需定制。", 470, 380);
    g.fillStyle = INK; g.font = `400 30px ${MONO}`; g.fillText("SLEEVE STORE →", w - 340, 450);
    drawMark(g, w - 200, 50, 140);
  });
  T.mark = canvasTex(256, 256, (g, w) => drawMark(g, 0, 0, w));
  const hsDraw = (hz) => (g, w) => {
    const c = w / 2;
    g.clearRect(0, 0, w, w);
    g.fillStyle = hz ? "rgba(242,194,48,.28)" : "rgba(250,250,250,.55)"; g.beginPath(); g.arc(c, c, 52, 0, 7); g.fill();
    g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.arc(c, c, 40, 0, 7); g.stroke();
    g.fillStyle = hz ? HAZARD : INK; g.beginPath(); g.arc(c, c, 16, 0, 7); g.fill();
    if (hz) { g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.arc(c, c, 16, 0, 7); g.stroke(); }
  };
  T.hs = canvasTex(128, 128, hsDraw(false));
  T.hsHz = canvasTex(128, 128, hsDraw(true));
  T.mist = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  T.data = canvasTex(512, 256, (g, w, h) => drawData(g, w, h, 0));
  T.ops = canvasTex(512, 256, (g, w, h) => drawOps(g, w, h, 0));
}

function drawData(g, w, h, t) {
  g.fillStyle = "#0E1319"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#9AA0A8"; g.font = `500 14px ${MONO}`;
  g.fillText("GRI-SEQ / RUN 0217 / 碱基识别", 16, 24);
  g.fillText("READS " + (12804411 + Math.floor(t * 731)).toLocaleString("en-US"), w - 196, 24);
  g.fillStyle = "#2A323C"; g.fillRect(16, 34, w - 32, 1);
  const cols = ["#FAFAFA", "#C9CBCF", "#7D838C", "#FFB760"];
  const off = t * 70;
  for (let k = 0; k < 4; k++) {
    g.strokeStyle = cols[k]; g.lineWidth = 1.5; g.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const u = (x + off) / 10 + k * 1.57;
      const p = Math.pow(Math.max(0, Math.sin(u)), 6) * (0.45 + 0.55 * hash(Math.floor(u / PI) * 4 + k));
      const y = 168 - p * 120;
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }
  g.font = `500 15px ${MONO}`;
  const shift = off / 31.4;
  for (let i = -1; i < 18; i++) {
    const idx = Math.floor(shift) + i;
    g.fillStyle = i === 8 ? PAPER : "#6B7078";
    g.fillText("ACGT"[Math.floor(hash(idx) * 4)], i * 31.4 - (shift % 1) * 31.4 + 10, 200);
  }
  g.fillStyle = "#2A323C"; g.fillRect(16, 224, w - 32, 2);
  g.fillStyle = PAPER; g.fillRect(16, 224, (w - 32) * ((t * 0.01) % 1), 2);
  g.fillStyle = "#9AA0A8"; g.font = `400 12px ${MONO}`; g.fillText("Q30 96.4% / LIVE", 16, 246);
}
function drawOps(g, w, h, t) {
  g.fillStyle = "#0E1319"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#9AA0A8"; g.font = `500 14px ${MONO}`; g.fillText("F / OPERATIONS / 运维", 16, 24);
  const rows = [["SEQ A", "RUNNING", 0], ["INC B", "37.0°C", 0], ["POD C-01", "-196°C", 0], ["ROBOT D", "CYCLE", 0], ["AIRLOCK E", "-50 Pa", 1], ["RACKS F", "40/40", 0]];
  rows.forEach(([k, v, hz], i) => {
    const y = 56 + i * 30;
    g.fillStyle = "#6B7078"; g.font = `400 14px ${MONO}`; g.fillText(k, 16, y);
    g.fillStyle = hz ? HAZARD : PAPER; g.font = `500 14px ${MONO}`; g.fillText(v, 150, y);
    g.fillStyle = "#2A323C"; g.fillRect(260, y - 6, 230, 2);
    g.fillStyle = hz ? HAZARD : "#C9CBCF"; g.fillRect(260, y - 6, 230 * (0.35 + 0.6 * Math.abs(Math.sin(t * 0.6 + i * 1.3))), 2);
  });
}

/* ------------------------------------------------------------------ materials */
const std = (color, roughness = 0.6, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
let M = {};
function noiseTex(size, k, streak) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"), d = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    let v = 0.5 + (Math.random() - 0.5) * k;
    if (streak) v += Math.sin(y * 0.9 + Math.sin(x * 0.02) * 3) * 0.04 + (Math.random() - 0.5) * 0.08;
    const lo = Math.sin(x * 0.045) * Math.cos(y * 0.037) * 0.06;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.max(0, Math.min(255, (v + lo) * 255)); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function detail(m, tex, rep, bump) {
  const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rep, rep);
  m.roughnessMap = t; m.bumpMap = t; m.bumpScale = bump; m.needsUpdate = true;
}
function buildMaterials() {
  M = {
    wall: std("#EFEFED", 0.85),
    paper: std("#F7F7F5", 0.8),
    white: std("#F5F5F3", 0.45),
    gloss: std("#FAFAFA", 0.22),
    ink: std(INK, 0.45),
    inkGloss: std("#151B22", 0.18, 0.2),
    steel: std("#A4AAB2", 0.28, 0.85),
    steelDark: std("#4C535C", 0.35, 0.6),
    skirt: std("#5A616A", 0.6),
    ceiling: std("#F3F3F2", 0.95),
    hazard: std(HAZARD, 0.5),
    hazardStripe: std("#ffffff", 0.55, 0, { map: T.hazard }),
    suit: std(HAZARD, 0.72),
    rubber: std("#1C2229", 0.85),
    skin: std("#EBE3DC", 0.7),
    glass: new THREE.MeshStandardMaterial({ color: "#D6E2E7", roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
    darkGlass: std("#1A222B", 0.08, 0.3),
    frost: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.9, transparent: true, opacity: 0.62, depthWrite: false }),
    bag: new THREE.MeshStandardMaterial({ color: "#F6F6F6", roughness: 0.55, transparent: true, opacity: 0.55, depthWrite: false }),
    petri: new THREE.MeshStandardMaterial({ color: "#F1B3A6", roughness: 0.15, transparent: true, opacity: 0.75 }),
    bottle: std("#ffffff", 0.2),
    lightPanel: glow("#FFFFFF", 1.25),
    lightStrip: glow("#F4F8FF", 1.5),
    whiteGlow: glow("#FFFFFF", 1.0),
    nicheGlow: glow("#FFFFFF", 1.5),
    amber: glow("#FFB45C", 2.6),
    amberSoft: glow("#FFC98A", 1.5),
    beacon: glow(HAZARD, 2.0),
    floor: std("#DCDDDF", 0.3, 0, { map: T.grid }),
    floorLobby: std("#E7E7E4", 0.22, 0, { map: T.grid }),
    floorTiles: std("#C4C7CB", 0.45, 0, { map: T.tiles }),
    floorE: std("#E6E3D9", 0.35, 0, { map: T.grid }),
    floorG: std("#E9E9E7", 0.2),
    ground: std("#D9DADC", 0.9),
  };
  // v03: micro surface detail so painted panels, epoxy floor and brushed steel read as real materials
  const NZ = noiseTex(256, 0.35, false), BR = noiseTex(256, 0.2, true);
  for (const k of ["wall", "paper", "ceiling"]) if (M[k]) detail(M[k], NZ, 3, 0.6);
  for (const k of ["white", "gloss"]) if (M[k]) detail(M[k], NZ, 6, 0.25);
  for (const k of ["steel", "steelDark"]) if (M[k]) detail(M[k], BR, 4, 0.35);
}

/* ------------------------------------------------------------------ static batching + colliders */
const buckets = new Map();
const cols = [];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
function clean(g) {
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.morphAttributes = {};
  g.clearGroups();
  return g;
}
function put(geo, mat, x, y, z, o = {}) {
  _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(o.sx || 1, o.sy || 1, o.sz || 1);
  _m.compose(_p, _q, _s);
  const g = clean(geo.index ? geo.toNonIndexed() : geo.clone());
  g.applyMatrix4(_m);
  const cast = o.cast !== false && !mat.transparent && !mat.isMeshBasicMaterial;
  const key = mat.uuid + (cast ? "|c" : "|n");
  let b = buckets.get(key);
  if (!b) { b = { mat, cast, geos: [] }; buckets.set(key, b); }
  b.geos.push(g);
}
function col(x0, x1, z0, z1) { cols.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]); }
function colBox(x, z, w, d, ry = 0, padding = 0) {
  const sw = Math.abs(Math.sin(ry)) > 0.5;
  const hw = (sw ? d : w) / 2 + padding, hd = (sw ? w : d) / 2 + padding;
  col(x - hw, x + hw, z - hd, z + hd);
}
const BOX = new THREE.BoxGeometry(1, 1, 1);
function box(w, h, d, mat, x, y, z, o = {}) {
  put(BOX, mat, x, y, z, { ...o, sx: w, sy: h, sz: d });
  if (o.col) colBox(x, z, w, d, o.ry || 0);
}
function rbox(w, h, d, r, mat, x, y, z, o = {}) {
  put(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z, o);
  if (o.col) colBox(x, z, w, d, o.ry || 0);
}
function cyl(r, h, mat, x, y, z, o = {}) {
  put(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 24), mat, x, y, z, o);
  if (o.col) colBox(x, z, r * 2, r * 2);
}
function sph(r, mat, x, y, z, o = {}) { put(new THREE.SphereGeometry(r, 20, 14), mat, x, y, z, o); }
// capsule between two points in local XY (used for figures)
function limb(ax, ay, bx, by, r, z, out) {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  const geo = new THREE.CapsuleGeometry(r, len, 4, 10);
  geo.rotateZ(Math.atan2(-dx, dy));
  geo.translate((ax + bx) / 2, (ay + by) / 2, z);
  out.push(geo);
}
const mergeParts = (parts) => mergeGeometries(parts.map((p) => clean(p.index ? p.toNonIndexed() : p)));
function flushStatic() {
  const out = new THREE.Group();
  for (const b of buckets.values()) {
    let geo = null;
    try { geo = mergeGeometries(b.geos, false); } catch (_) { geo = null; }
    if (!geo) { b.geos.forEach((g) => { const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = true; out.add(m); }); continue; }
    const mesh = new THREE.Mesh(geo, b.mat);
    mesh.castShadow = b.cast; mesh.receiveShadow = !b.mat.isMeshBasicMaterial;
    mesh.matrixAutoUpdate = false;
    if (b.mat.transparent) mesh.renderOrder = 2;
    out.add(mesh);
    b.geos.forEach((g) => g.dispose());
  }
  buckets.clear();
  return out;
}

// instancing for repeated items
const instLists = new Map();
function inst(key, geo, mat, x, y, z, o = {}) {
  let L = instLists.get(key);
  if (!L) { L = { geo, mat, items: [], cast: o.cast !== false }; instLists.set(key, L); }
  L.items.push({ x, y, z, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0, sx: o.sx || 1, sy: o.sy || 1, sz: o.sz || 1, c: o.c });
}
function flushInstances(parentFor) {
  const made = {};
  for (const [key, L] of instLists) {
    const im = new THREE.InstancedMesh(L.geo, L.mat, L.items.length);
    L.items.forEach((it, i) => {
      _e.set(it.rx, it.ry, it.rz); _q.setFromEuler(_e); _p.set(it.x, it.y, it.z); _s.set(it.sx, it.sy, it.sz);
      _m.compose(_p, _q, _s); im.setMatrixAt(i, _m);
      if (it.c) im.setColorAt(i, it.c);
    });
    im.castShadow = L.cast && !L.mat.transparent && !L.mat.isMeshBasicMaterial; im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    (parentFor(key) || scene).add(im);
    made[key] = im;
  }
  instLists.clear();
  return made;
}

// textured planes (signs, screens)
const signs = new THREE.Group();
scene.add(signs);
function sign(tex, w, h, x, y, z, ry = 0, o = {}) {
  const mat = o.glow
    ? new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(o.glow) })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.55, transparent: !!o.transparent, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  if (o.rx) m.rotation.x = o.rx;
  m.receiveShadow = !o.glow;
  m.matrixAutoUpdate = false; m.updateMatrix();
  signs.add(m);
  return m;
}
function onWall(face, along, y, w, h, tex, o = {}) {
  const off = 0.012;
  if (face.axis === "z") return sign(tex, w, h, along, y, face.at + face.dir * off, face.dir > 0 ? 0 : PI, o);
  return sign(tex, w, h, face.at + face.dir * off, y, along, face.dir > 0 ? PI / 2 : -PI / 2, o);
}

/* ------------------------------------------------------------------ walls */
function wall(x1, z1, x2, z2, o = {}) {
  const y0 = 0, top = o.top ?? H, t = 0.2, mat = o.mat || M.wall;
  const horiz = Math.abs(z1 - z2) < 1e-6;
  const a0 = horiz ? Math.min(x1, x2) : Math.min(z1, z2), a1 = horiz ? Math.max(x1, x2) : Math.max(z1, z2);
  const fixed = horiz ? z1 : x1;
  const P = (along, y, len, h, d, m, opts = {}) => (horiz ? box(len, h, d, m, along, y, fixed, opts) : box(d, h, len, m, fixed, y, along, opts));
  const C = (a, b) => (horiz ? col(a, b, fixed - t / 2, fixed + t / 2) : col(fixed - t / 2, fixed + t / 2, a, b));
  const piece = (a, b, ya, yb) => {
    if (b - a < 0.01) return;
    P((a + b) / 2, (ya + yb) / 2, b - a, yb - ya, t, mat);
    if (ya < 1.5) C(a, b);
    if (ya === 0) P((a + b) / 2, 0.05, b - a, 0.1, t + 0.014, M.skirt, { cast: false });
  };
  const gaps = (o.gaps || []).map((g) => ({ a: g.c - g.w / 2, b: g.c + g.w / 2, h: g.h ?? DOOR })).sort((p, q) => p.a - q.a);
  const segs = [];
  let cur = a0;
  for (const g of gaps) {
    if (g.a > cur) segs.push([cur, g.a]);
    if (top > g.h) piece(g.a, g.b, g.h, top);
    cur = g.b;
  }
  if (cur < a1) segs.push([cur, a1]);
  for (const [p, q] of segs) {
    if (!o.glass) { piece(p, q, y0, top); continue; }
    let pp = p, qq = q;
    const pier = o.pier ?? 0.6;
    if (pier && gaps.some((g) => Math.abs(g.b - p) < 1e-6)) { piece(p, p + pier, y0, top); pp = p + pier; }
    if (pier && gaps.some((g) => Math.abs(g.a - q) < 1e-6)) { piece(q - pier, q, y0, top); qq = q - pier; }
    if (qq - pp < 0.05) continue;
    const len = qq - pp, mid = (pp + qq) / 2, gTop = o.glassTop ?? DOOR;
    P(mid, 0.07, len, 0.14, 0.17, M.white);
    if (top > gTop) P(mid, (gTop + top) / 2, len, top - gTop, t, mat);
    P(mid, (0.14 + gTop) / 2, len, gTop - 0.14, 0.03, M.glass, { cast: false });
    if (!o.noFrost) P(mid, 1.2, len, 0.36, 0.036, M.frost, { cast: false });
    const n = Math.max(1, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) P(pp + (i * len) / n, (0.14 + gTop) / 2, 0.05, gTop - 0.14, 0.07, M.steelDark);
    P(mid, gTop - 0.02, len, 0.05, 0.08, M.steelDark);
    C(pp, qq);
  }
}

/* ------------------------------------------------------------------ the 3D 基 */
function glyphGroup(size, depth, mat) {
  const g = new THREE.Group();
  const s = size / 1135;
  for (const [a, b, w, h] of GR) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w * s, h * s, depth, 2, Math.min(13 * s, depth / 2.2)), mat);
    m.position.set((a + w / 2 - 567.5) * s, (567.5 - (b + h / 2)) * s, 0);
    g.add(m);
  }
  for (const poly of GP) {
    const sh = new THREE.Shape(poly.map(([a, b]) => new THREE.Vector2((a - 567.5) * s, (567.5 - b) * s)));
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);
    g.add(new THREE.Mesh(geo, mat));
  }
  g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; } });
  return g;
}

/* ------------------------------------------------------------------ build */
const ceilingGroup = new THREE.Group();
const houseOnly = new THREE.Group();
houseOnly.visible = false;
scene.add(ceilingGroup, houseOnly);
const anim = { robot: null, doors: [], beacon: null, leds: null, ledColors: [], mist: null, hotspots: null, marker: null };

function floorPlane(x0, x1, z0, z1, mat, tile = 1.2, y = 0) {
  const w = x1 - x0, d = z1 - z0;
  const geo = new THREE.PlaneGeometry(w, d);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
  scene.add(m);
  return m;
}
function ceiling(x0, x1, z0, z1, y = H, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat || M.ceiling);
  m.rotation.x = PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.matrixAutoUpdate = false; m.updateMatrix();
  ceilingGroup.add(m);
}
function lightGrid(x0, x1, z0, z1, sx = 2.4, sz = 2.4, w = 1.2, d = 0.6) {
  const nx = Math.max(1, Math.floor((x1 - x0) / sx)), nz = Math.max(1, Math.floor((z1 - z0) / sz));
  const ox = (x1 - x0 - (nx - 1) * sx) / 2, oz = (z1 - z0 - (nz - 1) * sz) / 2;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) inst("lights", BOX, M.lightPanel, x0 + ox + i * sx, H - 0.02, z0 + oz + j * sz, { sx: w, sy: 0.03, sz: d, cast: false });
}
// department door plate: letter / 中文 / English / code (guideline style)
function plate(r, x, y, z, ry) {
  const tex = canvasTex(512, 664, (g, w, h) => {
    g.fillStyle = r.hz ? HAZARD : PAPER; g.fillRect(0, 0, w, h);
    g.fillStyle = INK; g.font = `400 230px ${MONO}`; g.fillText(r.letter, 30, 220);
    drawMark(g, w - 34 - 92, 40, 92, INK, r.hz ? HAZARD : PAPER);
    fitFont(g, r.zh, w - 68, 60, 600, ZH); g.fillText(r.zh, 36, 330);
    fitFont(g, r.en.toUpperCase(), w - 68, 32, 500, MONO); g.fillText(r.en.toUpperCase(), 36, 384);
    g.fillRect(36, 420, w - 72, 2);
    const parts = r.code.split(" / ");
    g.font = `400 26px ${MONO}`; g.fillStyle = r.hz ? INK : STEEL;
    g.fillText(parts.slice(0, 2).join(" / "), 36, 478); g.fillText(parts[2] || "", 36, 516);
    g.fillStyle = INK; [64, 44, 80].forEach((bw, i) => { rr(g, 36, 568 + i * 22, bw, 12, 3); g.fill(); });
  });
  const nx = Math.sin(ry), nz = Math.cos(ry);
  box(0.46, 0.6, 0.024, M.ink, x, y, z, { ry, cast: false });
  return sign(tex, 0.44, 0.574, x + nx * 0.015, y, z + nz * 0.015, ry);
}
function roomLabel(r, x, y, z) {
  const tex = canvasTex(640, 200, (g, w, h) => {
    g.fillStyle = PAPER; rr(g, 0, 0, w, h, 20); g.fill();
    g.fillStyle = r.hz ? HAZARD : INK; rr(g, 16, 16, 168, 168, 14); g.fill();
    g.fillStyle = r.hz ? INK : PAPER; g.font = `400 130px ${MONO}`; g.textAlign = "center"; g.fillText(r.letter, 100, 146); g.textAlign = "left";
    g.fillStyle = INK; fitFont(g, r.zh, w - 230, 52, 600, ZH); g.fillText(r.zh, 210, 92);
    fitFont(g, r.en.toUpperCase(), w - 230, 30, 500, MONO); g.fillText(r.en.toUpperCase(), 210, 146);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.scale.set(4.8, 1.5, 1); sp.position.set(x, y, z); sp.renderOrder = 10;
  houseOnly.add(sp);
}

function buildShell() {
  floorPlane(-60, 54, -40, 40, M.ground, 4, -0.03);
  floorPlane(-34, 28, -12, 12, M.floor, 1.2);
  floorPlane(-33.9, -22.1, -7.9, 7.9, M.floorLobby, 1.5, 0.003);
  floorPlane(4.1, 15.9, 1.7, 11.9, M.floorTiles, 0.6, 0.003);
  floorPlane(-7.9, 3.9, 4.1, 11.9, M.floorE, 1.2, 0.003);
  floorPlane(16.1, 27.9, -7.9, 7.9, M.floorG, 1, 0.003);
  const hzBand = (x, z, w, d) => floorPlane(x - w / 2, x + w / 2, z - d / 2, z + d / 2, M.hazardStripe, 0.5, 0.006);
  hzBand(-2, 1.12, 2.6, 0.5); hzBand(-2, 4.35, 1.8, 0.4);
  hzBand(-2, 11.75, 11.6, 0.2); hzBand(-7.75, 8, 0.2, 7.6); hzBand(3.75, 8, 0.2, 7.6);
  // corridor wayfinding hairlines
  box(38, 0.004, 0.05, M.ink, -3, 0.006, -1.05, { cast: false });
  box(38, 0.004, 0.05, M.ink, -3, 0.006, 1.05, { cast: false });

  // lobby
  wall(-34, -8, -34, 8, { glass: true, noFrost: true, glassTop: 3.3, pier: 0 });
  wall(-34, -8, -22, -8);
  wall(-34, 8, -22, 8);
  wall(-22, -12, -22, -1.6);
  wall(-22, 1.6, -22, 12);
  box(0.2, 0.6, 3.2, M.wall, -22, 3.3, 0);
  // north rooms
  wall(-22, -12, 16, -12);
  wall(-10, -12, -10, -1.6);
  wall(2, -12, 2, -1.6);
  wall(16, -12, 16, -1.6);
  wall(-22, -1.6, 2, -1.6, { glass: true, gaps: [{ c: -16, w: 2 }, { c: -4, w: 2 }] });
  wall(2, -1.6, 16, -1.6, { gaps: [{ c: 9, w: 2 }] });
  // south rooms
  wall(-22, 1.6, -8, 1.6, { glass: true, gaps: [{ c: -15, w: 2 }] });
  wall(-8, 1.6, 4, 1.6, { gaps: [{ c: -2, w: 1.6 }] });
  wall(4, 1.6, 16, 1.6, { glass: true, gaps: [{ c: 10, w: 2 }] });
  wall(-22, 12, 16, 12);
  wall(-8, 1.6, -8, 12);
  wall(4, 1.6, 4, 12);
  wall(16, 1.6, 16, 12);
  // E airlock vestibule
  wall(-3, 1.6, -3, 4);
  wall(-1, 1.6, -1, 4);
  wall(-8, 4, 4, 4, { gaps: [{ c: -2, w: 1.6 }] });
  // gallery
  wall(16, -8, 28, -8, { top: HG, glass: true, glassTop: 4.4, noFrost: true, pier: 0 });
  wall(16, 8, 28, 8, { top: HG });
  wall(28, -8, 28, 8, { top: HG, mat: M.paper });
  box(0.2, HG - H, 16, M.paper, 16, (H + HG) / 2, 0);
  box(0.2, H - 3.0, 3.2, M.paper, 16, 3.3, 0);
  // daylight behind the west facade and the gallery window
  box(0.05, 3.6, 16.2, M.whiteGlow, -34.6, 1.8, 0, { cast: false });
  box(12.2, 4.6, 0.05, M.whiteGlow, 22, 2.3, -8.6, { cast: false });

  // ceilings + light panels
  ceiling(-34, -22, -8, 8);
  ceiling(-22, 16, -1.6, 1.6);
  ceiling(-22, -10, -12, -1.6); ceiling(-10, 2, -12, -1.6); ceiling(2, 16, -12, -1.6);
  ceiling(-22, -8, 1.6, 12); ceiling(-8, 4, 1.6, 12); ceiling(4, 16, 1.6, 12);
  ceiling(16, 28, -8, 8, HG, glow("#FFFFFF", 1.04));
  lightGrid(-33, -23, -7, 7, 2.6, 2.6, 1.4, 1.4);
  for (let x = -20.5; x < 15; x += 2.6) inst("lights", BOX, M.lightPanel, x, H - 0.02, 0, { sx: 1.8, sy: 0.03, sz: 0.28, cast: false });
  lightGrid(-21.5, -10.5, -11.5, -2.1); lightGrid(-9.5, 1.5, -11.5, -2.1); lightGrid(2.5, 15.5, -11.5, -2.1);
  lightGrid(-21.5, -8.5, 2.1, 11.5); lightGrid(-7.5, 3.5, 4.5, 11.5);
  for (let z = 3.2; z < 11.5; z += 1.6) inst("lights", BOX, M.lightStrip, 10, H - 0.02, z, { sx: 1.4, sy: 0.03, sz: 0.12, cast: false });
  for (const x of [6.7, 13.3]) for (let z = 3.2; z < 11.5; z += 1.6) inst("lights", BOX, M.lightPanel, x, H - 0.02, z, { sx: 0.5, sy: 0.03, sz: 0.5, cast: false });

  // door plates on the corridor side
  const N = (x, r) => plate(r, x, 1.6, -1.5 + 0.012, 0);
  const S = (x, r) => plate(r, x, 1.6, 1.5 - 0.012, PI);
  N(-14.7, roomById.A); N(-2.7, roomById.B); N(10.3, roomById.C);
  S(-13.7, roomById.D); S(-3.6, roomById.E); S(11.3, roomById.F);
  const head = (r, sub) => canvasTex(900, 240, (g, w, h) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, w, h);
    g.fillStyle = INK; g.font = `400 150px ${MONO}`; g.fillText(r.letter, 34, 180);
    fitFont(g, r.zh, 520, 64, 600, ZH); g.fillText(r.zh, 190, 112);
    fitFont(g, r.en.toUpperCase(), 520, 36, 500, MONO); g.fillText(r.en.toUpperCase(), 190, 166);
    drawMark(g, w - 140, 60, 110);
    g.fillStyle = STEEL; g.font = `400 22px ${MONO}`; g.fillText(sub, 190, 212);
  });
  onWall({ axis: "x", at: 15.9, dir: -1 }, 0, 3.3, 2.2, 0.586, head(roomById.G, "GRI / G01 / LEVEL 1  →"));
  onWall({ axis: "x", at: -22.1, dir: -1 }, 0, 3.3, 2.2, 0.586, head({ letter: "→", zh: "实验室 A—F", en: "Laboratories A—F" }, "GRI / B2-COR / LEVEL 1"));
  onWall({ axis: "x", at: 16.1, dir: 1 }, 0, 3.3, 2.2, 0.586, head({ letter: "←", zh: "实验室 A—F", en: "Laboratories A—F" }, "GRI / B2-COR / LEVEL 1"));
}

function buildLobby() {
  // backlit lightwall + 3D 基
  box(7.4, 3.0, 0.12, M.ink, -28, 1.95, -7.84, { cast: false });
  box(7.0, 2.7, 0.06, M.whiteGlow, -28, 1.95, -7.76, { cast: false });
  const gl = glyphGroup(2.5, 0.14, M.ink);
  gl.position.set(-28, 1.95, -7.62);
  scene.add(gl);
  // reception desk
  box(4.6, 1.02, 0.95, M.white, -28, 0.51, -5.2, { col: true });
  box(4.8, 0.05, 1.05, M.inkGloss, -28, 1.045, -5.2);
  sign(T.desk, 3.6, 0.9, -28, 0.56, -5.2 + 0.478);
  for (const x of [-29.2, -26.8]) { box(0.55, 0.36, 0.04, M.ink, x, 1.33, -5.45, { rx: -0.12 }); box(0.06, 0.16, 0.06, M.steel, x, 1.12, -5.48); }
  // pylon
  box(0.5, 2.7, 1.0, M.white, -33.3, 1.35, 3.0, { col: true });
  sign(T.pylon, 0.96, 2.66, -33.3 + 0.252, 1.35, 3.0, PI / 2, { glow: 1.05 });
  // seating
  rbox(2.6, 0.44, 0.62, 0.08, M.white, -25.4, 0.22, 5.8, { col: true });
  rbox(0.62, 0.44, 2.2, 0.08, M.white, -31.4, 0.22, -2.6, { col: true });
  // floor inlay of the mark
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshStandardMaterial({ map: T.floorMark, color: "#5c5f63", transparent: true, roughness: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  fm.rotation.x = -PI / 2; fm.position.set(-28, 0.008, 1.2); fm.receiveShadow = true; scene.add(fm);
  onWall({ axis: "z", at: 7.9, dir: -1 }, -28, 2.1, 6.0, 2.0, T.wordmark);
  onWall({ axis: "x", at: -22.1, dir: -1 }, 4.8, 1.55, 1.1, 1.55, T.directory);
  cyl(0.45, 0.9, M.white, -23.2, 0.45, -6.8, { col: true, seg: 32 });
  sph(0.55, std("#9AA0A8", 0.9), -23.2, 1.2, -6.8, { sy: 0.75 });
}

function bench(x, z, len, along = "z") {
  const w = along === "z" ? 0.9 : len, d = along === "z" ? len : 0.9;
  box(w - 0.06, 0.82, d - 0.06, M.white, x, 0.47, z, { col: true });
  box(w, 0.04, d, M.gloss, x, 0.9, z);
  box(w - 0.14, 0.08, d - 0.14, M.skirt, x, 0.04, z, { cast: false });
  const n = Math.max(1, Math.round(len / 0.9));
  for (let i = 1; i < n; i++) {
    const t = -len / 2 + (i * len) / n;
    if (along === "z") box(w - 0.02, 0.72, 0.012, M.steel, x, 0.48, z + t, { cast: false });
    else box(0.012, 0.72, d - 0.02, M.steel, x + t, 0.48, z, { cast: false });
  }
}
function microscope(x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const L = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  box(0.3, 0.05, 0.36, M.ink, x, 0.945, z, { ry });
  let [px, pz] = L(0, -0.12); box(0.08, 0.45, 0.08, M.white, px, 1.17, pz, { ry });
  [px, pz] = L(0, 0.0); box(0.12, 0.12, 0.24, M.white, px, 1.36, pz, { ry });
  [px, pz] = L(0, 0.08); cyl(0.025, 0.12, M.ink, px, 1.25, pz, { seg: 10 });
  [px, pz] = L(0, -0.05); box(0.18, 0.02, 0.18, M.steelDark, px, 1.12, pz, { ry });
  [px, pz] = L(0, -0.03); cyl(0.022, 0.16, M.ink, px, 1.47, pz, { seg: 10, ry, rx: -0.6 });
}

function buildA() {
  bench(-19.8, -7.1, 6.2, "z");
  bench(-12.2, -7.1, 6.2, "z");
  for (const [bx, face] of [[-19.8, 1], [-12.2, -1]]) {
    for (const z of [-9.3, -7.1, -4.9]) {
      rbox(0.62, 0.5, 0.7, 0.06, M.white, bx, 1.17, z);
      box(0.02, 0.3, 0.5, M.darkGlass, bx + face * 0.31, 1.2, z, { cast: false });
      sign(T.seqScreen, 0.3, 0.15, bx + face * 0.322, 1.32, z, face > 0 ? PI / 2 : -PI / 2, { glow: 1.2 });
      box(0.012, 0.02, 0.55, M.amber, bx + face * 0.318, 0.97, z, { cast: false });
    }
    box(0.3, 0.06, 0.4, M.ink, bx - face * 0.15, 0.95, -8.2);
    for (let i = 0; i < 5; i++) cyl(0.012, 0.32, M.steel, bx - face * 0.15, 1.12, -8.36 + i * 0.08, { seg: 8 });
  }
  // flagship sequencer island
  rbox(1.6, 1.3, 1.0, 0.12, M.white, -16, 0.65, -7.5, { col: true });
  box(1.62, 0.12, 1.02, M.ink, -16, 0.06, -7.5, { cast: false });
  box(1.3, 0.5, 0.02, M.darkGlass, -16, 0.92, -6.995, { cast: false });
  box(1.2, 0.02, 0.02, M.amber, -16, 0.6, -6.99, { cast: false });
  sign(T.data, 0.7, 0.35, -16, 1.04, -6.97, 0, { glow: 1.0 });
  box(0.25, 0.02, 0.25, M.whiteGlow, -16, 1.31, -7.5, { cast: false });
  // reagent wall
  box(3.4, 0.86, 0.5, M.white, -20, 0.43, -11.65, { col: true });
  box(3.4, 0.04, 0.55, M.gloss, -20, 0.88, -11.65);
  const bottleCols = ["#FFFFFF", "#B8742E", "#11171E", "#E7EEF2", "#C9CBCF"].map((c) => new THREE.Color(c));
  const bottle = new THREE.CylinderGeometry(0.035, 0.04, 0.16, 10);
  [1.25, 1.65, 2.05, 2.45].forEach((y, k) => {
    box(3.4, 0.025, 0.36, M.steel, -20, y, -11.72, { cast: false });
    for (let i = 0; i < 30; i++) inst("bottles", bottle, M.bottle, -21.6 + i * 0.11, y + 0.093, -11.72 + (hash(i + k * 40) - 0.5) * 0.15, { c: bottleCols[Math.floor(hash(i * 3 + k) * 5)] });
  });
  box(0.04, 1.5, 0.36, M.steel, -21.68, 1.85, -11.72); box(0.04, 1.5, 0.36, M.steel, -18.32, 1.85, -11.72);
  // data wall
  box(3.4, 1.8, 0.08, M.ink, -16, 2.05, -11.86, { cast: false });
  sign(T.data, 3.2, 1.6, -16, 2.05, -11.81, 0, { glow: 1.0 });
  // glass-door storage
  for (const x of [-12.9, -11.1]) {
    box(1.7, 2.3, 0.6, M.white, x, 1.15, -11.6, { col: true });
    box(1.5, 2.0, 0.02, M.glass, x, 1.2, -11.29, { cast: false });
    for (const y of [0.6, 1.1, 1.6, 2.0]) {
      box(1.5, 0.02, 0.5, M.steel, x, y, -11.6, { cast: false });
      for (let i = 0; i < 6; i++) box(0.16, 0.12, 0.22, i % 3 ? M.paper : M.ink, x - 0.6 + i * 0.24, y + 0.07, -11.55);
    }
  }
}

function buildB() {
  for (let i = 0; i < 6; i++) {
    const x = -7.5 + i * 1.3, z = -11.45;
    rbox(1.2, 2.1, 0.85, 0.05, M.white, x, 1.05, z, { col: true });
    box(1.16, 0.05, 0.02, M.ink, x, 1.05, z + 0.43, { cast: false });
    for (const y of [0.55, 1.55]) {
      box(0.74, 0.56, 0.012, M.inkGloss, x - 0.1, y, z + 0.426, { cast: false });
      sign(T.incWin, 0.68, 0.5, x - 0.1, y, z + 0.434, 0, { glow: 2.2 });
      box(0.03, 0.4, 0.05, M.steel, x + 0.44, y, z + 0.45);
    }
    box(0.18, 0.1, 0.01, M.amberSoft, x + 0.4, 1.95, z + 0.43, { cast: false });
  }
  const amb = new THREE.PointLight(0xffb15e, 5, 7, 2); amb.position.set(-4.2, 1.4, -9.8); scene.add(amb);
  // biosafety cabinets
  for (const z of [-8.6, -5.6]) {
    const x = -9.45;
    for (const dz of [-0.8, 0.8]) for (const dx of [-0.35, 0.35]) box(0.05, 0.75, 0.05, M.steel, x + dx, 0.375, z + dz);
    box(0.9, 0.08, 1.8, M.steel, x, 0.78, z);
    colBox(x, z, 0.9, 1.8);
    box(0.9, 0.08, 1.8, M.white, x, 0.84, z);
    box(0.06, 1.15, 1.8, M.white, x - 0.42, 1.45, z);
    box(0.9, 1.15, 0.06, M.white, x, 1.45, z - 0.87); box(0.9, 1.15, 0.06, M.white, x, 1.45, z + 0.87);
    box(0.02, 1.0, 1.66, M.whiteGlow, x - 0.38, 1.4, z, { cast: false });
    box(0.9, 0.45, 1.8, M.white, x, 2.25, z);
    box(0.02, 0.2, 1.2, M.ink, x + 0.452, 2.3, z, { cast: false });
    box(0.03, 0.8, 1.7, M.glass, x + 0.4, 1.6, z, { rz: -0.18, cast: false });
    box(0.04, 0.04, 1.7, M.steelDark, x + 0.47, 1.22, z);
  }
  bench(-4, -7.1, 3.2, "x");
  bench(1.45, -7.2, 6.4, "z");
  const dish = new THREE.CylinderGeometry(0.05, 0.05, 0.014, 20);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) inst("petri", dish, M.petri, -5.2 + i * 0.12 + (j % 2) * 0.05, 0.93 + (hash(i + j * 9) > 0.7 ? 0.014 : 0), -7.3 + j * 0.13, { cast: false });
  for (let i = 0; i < 10; i++) inst("petri", dish, M.petri, 1.35 + (i % 2) * 0.12, 0.93, -9.6 + Math.floor(i / 2) * 0.13, { cast: false });
  for (const z of [-6.0, -4.6]) microscope(1.4, z, -PI / 2);
  cyl(0.22, 0.26, M.white, -2.9, 1.05, -7.1, { seg: 28 });
  cyl(0.16, 0.02, M.inkGloss, -2.9, 1.19, -7.1, { seg: 28 });
}

function rrShape(sh, w, h, rad) {
  sh.moveTo(-w / 2 + rad, -h / 2); sh.lineTo(w / 2 - rad, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rad);
  sh.lineTo(w / 2, h / 2 - rad); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rad, h / 2); sh.lineTo(-w / 2 + rad, h / 2);
  sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rad); sh.lineTo(-w / 2, -h / 2 + rad); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rad, -h / 2);
}
function buildC() {
  const podWinMat = new THREE.MeshBasicMaterial({ map: T.podWin, color: new THREE.Color(1.7, 1.7, 1.7) });
  for (let i = 0; i < 4; i++) {
    const x = 4.2 + i * 3.2, z = -10.7;
    rbox(2.6, 2.8, 2.2, 0.45, M.gloss, x, 1.48, z, { col: true });
    box(2.4, 0.08, 2.0, M.ink, x, 0.04, z, { cast: false });
    const dx = x - 0.35, fz = z + 1.1 + 0.004, ih = 2.25, iw = 1.25, r = 0.3;
    const outer = new THREE.Shape(); rrShape(outer, iw + 0.12, ih + 0.12, r + 0.06);
    const hole = new THREE.Path(); rrShape(hole, iw, ih, r); outer.holes.push(hole);
    put(new THREE.ShapeGeometry(outer, 6), M.amber, dx, 1.5, fz + 0.002, { cast: false });
    const inner = new THREE.Shape(); rrShape(inner, iw - 0.08, ih - 0.08, r - 0.04);
    const ig = new THREE.ShapeGeometry(inner, 6);
    const uv = ig.attributes.uv, pos = ig.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / (iw - 0.08) + 0.5, pos.getY(k) / (ih - 0.08) + 0.5);
    const win = new THREE.Mesh(ig, podWinMat);
    win.position.set(dx, 1.5, fz); scene.add(win);
    box(0.04, 0.5, 0.06, M.steel, dx + 0.5, 1.45, fz + 0.04);
    const pt = canvasTex(256, 360, (g, w, h) => {
      g.fillStyle = "#F4F4F2"; rr(g, 0, 0, w, h, 18); g.fill();
      drawMark(g, w / 2 - 50, 34, 100);
      g.fillStyle = INK; g.font = `600 36px ${ZH}`; g.textAlign = "center"; g.fillText("生物样本库", w / 2, 192);
      g.font = `400 52px ${MONO}`; g.fillText(`C-0${i + 1}`, w / 2, 290); g.textAlign = "left";
    });
    sign(pt, 0.5, 0.7, x + 0.82, 1.6, fz + 0.006);
  }
  for (let i = 0; i < 4; i++) {
    const z = -8.4 + i * 1.05, x = 2.55;
    rbox(0.86, 2.0, 0.98, 0.04, M.white, x, 1.0, z, { col: true });
    sign(T.freezer, 0.36, 0.18, x + 0.436, 1.62, z, PI / 2, { glow: 1.1 });
    box(0.04, 0.6, 0.04, M.steel, x + 0.47, 1.1, z + 0.36);
  }
  for (let i = 0; i < 3; i++) {
    const z = -6.6 + i * 1.0;
    cyl(0.36, 1.15, M.steel, 15.3, 0.575, z, { col: true, seg: 28 });
    cyl(0.3, 0.1, M.ink, 15.3, 1.2, z, { seg: 28 });
    cyl(0.04, 0.3, M.steelDark, 15.3, 1.38, z, { seg: 10 });
  }
  box(0.46, 1.05, 0.36, M.white, 12.6, 0.525, -3.4, { col: true });
  box(0.56, 0.36, 0.04, M.ink, 12.6, 1.18, -3.28, { rx: -0.5 });
  sign(T.tablet, 0.5, 0.33, 12.6, 1.19, -3.255, 0, { glow: 1.0, rx: -0.5 });
  // cold mist
  const n = 260, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = 2.8 + hash(i) * 12.6; pos[i * 3 + 1] = hash(i + 99) * 0.7; pos[i * 3 + 2] = -9.5 + hash(i + 7) * 3.6; seed[i] = hash(i + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mist = new THREE.Points(geo, new THREE.PointsMaterial({ map: T.mist, size: 1.3, transparent: true, opacity: 0.16, depthWrite: false }));
  mist.frustumCulled = false; scene.add(mist);
  anim.mist = { pts: mist, seed };
  for (const x of [5.8, 12.2]) { const l = new THREE.PointLight(0xffb15e, 7, 8, 2); l.position.set(x, 1.4, -8.6); scene.add(l); }
}

function robotArm(x, y, z) {
  const root = new THREE.Group(); root.position.set(x, y, z);
  const mk = (geo, mat, px, py, pz, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.receiveShadow = true; parent.add(m); return m; };
  mk(new THREE.CylinderGeometry(0.3, 0.34, 0.14, 32), M.ink, 0, 0.07, 0, root);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.012, 8, 48), M.whiteGlow); ring.rotation.x = PI / 2; ring.position.y = 0.15; root.add(ring);
  const turret = new THREE.Group(); turret.position.y = 0.14; root.add(turret);
  mk(new THREE.CylinderGeometry(0.22, 0.25, 0.32, 32), M.gloss, 0, 0.16, 0, turret);
  const shoulder = new THREE.Group(); shoulder.position.y = 0.4; turret.add(shoulder);
  mk(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 28), M.ink, 0, 0, 0, shoulder).rotation.x = PI / 2;
  mk(new RoundedBoxGeometry(0.2, 0.95, 0.24, 3, 0.07), M.gloss, 0, 0.46, 0, shoulder);
  const elbow = new THREE.Group(); elbow.position.y = 0.92; shoulder.add(elbow);
  mk(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 24), M.ink, 0, 0, 0, elbow).rotation.x = PI / 2;
  mk(new RoundedBoxGeometry(0.15, 0.78, 0.18, 3, 0.06), M.gloss, 0, 0.38, 0, elbow);
  const wrist = new THREE.Group(); wrist.position.y = 0.76; elbow.add(wrist);
  mk(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 20), M.ink, 0, 0, 0, wrist).rotation.x = PI / 2;
  mk(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 20), M.gloss, 0, 0.1, 0, wrist);
  mk(new THREE.BoxGeometry(0.2, 0.04, 0.1), M.ink, 0, 0.2, 0, wrist);
  const f1 = mk(new THREE.BoxGeometry(0.025, 0.12, 0.08), M.steelDark, -0.05, 0.28, 0, wrist);
  const f2 = mk(new THREE.BoxGeometry(0.025, 0.12, 0.08), M.steelDark, 0.05, 0.28, 0, wrist);
  scene.add(root);
  return { turret, shoulder, elbow, wrist, f1, f2 };
}

function buildD() {
  box(2.4, 0.82, 1.7, M.white, -15, 0.41, 8, { col: true });
  box(2.44, 0.04, 1.74, M.inkGloss, -15, 0.84, 8);
  box(2.2, 0.06, 1.5, M.skirt, -15, 0.03, 8, { cast: false });
  const plateG = new THREE.BoxGeometry(0.128, 0.03, 0.086);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) inst("plates", plateG, M.paper, -14.3 + i * 0.2, 0.875 + (j % 2 ? 0.032 : 0), 7.5 + j * 0.28);
  box(0.5, 0.3, 0.4, M.ink, -14.1, 1.0, 8.6);
  box(0.36, 0.02, 0.24, M.amber, -14.1, 1.16, 8.6, { cast: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.92, 1.945, 96), new THREE.MeshBasicMaterial({ color: INK }));
  ring.rotation.x = -PI / 2; ring.position.set(-15, 0.007, 8); scene.add(ring);
  anim.robot = robotArm(-15.5, 0.86, 8);
  bench(-19, 11.45, 5, "x");
  microscope(-20.2, 11.4, PI); microscope(-18.2, 11.4, PI);
  for (const x of [-19.2, -17.1]) { box(0.6, 0.38, 0.04, M.ink, x, 1.32, 11.75); box(0.05, 0.25, 0.05, M.steel, x, 1.04, 11.78); }
  box(3.8, 1.95, 0.08, M.ink, -11.5, 2.05, 11.86, { cast: false });
  sign(T.crispr, 3.6, 1.8, -11.5, 2.05, 11.81, PI, { glow: 1.0 });
  bench(-11.5, 11.45, 3.6, "x");
  for (const x of [-12.4, -10.6]) box(0.5, 0.3, 0.04, M.ink, x, 1.15, 11.5, { rx: 0.2 });
  for (const z of [4.6, 6.2]) { box(0.6, 2.3, 1.5, M.white, -21.6, 1.15, z, { col: true }); box(0.01, 2.2, 0.01, M.steelDark, -21.29, 1.15, z, { cast: false }); }
  bench(-8.6, 8, 3.2, "z");
  rbox(0.6, 0.45, 0.55, 0.05, M.white, -8.6, 1.15, 7.2); box(0.01, 0.1, 0.3, M.amber, -8.91, 1.15, 7.2, { cast: false });
  rbox(0.55, 0.35, 0.5, 0.05, M.ink, -8.6, 1.1, 8.6);
}

function suit(x, z) {
  // hanging hazard-yellow suit, built facing +Z then turned to face +X
  const parts = [];
  const S = (r, px, py, pz, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 18, 12); g.scale(sx, sy, sz); g.translate(px, py, pz); parts.push(g); };
  S(0.17, 0, 1.9, 0, 1, 1.08, 1);
  const torso = new THREE.CapsuleGeometry(0.22, 0.5, 4, 14); torso.scale(1, 1, 0.72); torso.translate(0, 1.36, 0); parts.push(torso);
  limb(-0.24, 1.62, -0.3, 1.0, 0.07, 0, parts); limb(0.24, 1.62, 0.3, 1.0, 0.07, 0, parts);
  limb(-0.11, 1.08, -0.13, 0.42, 0.095, 0, parts); limb(0.11, 1.08, 0.13, 0.42, 0.095, 0, parts);
  put(mergeParts(parts), M.suit, x, 0, z, { ry: PI / 2 });
  // local (lx, lz) -> world, for ry = PI/2: world x = x + lz, world z = z - lx
  const W = (lx, ly, lz) => [x + lz, ly, z - lx];
  let p = W(0, 1.89, 0.1); sph(0.12, M.darkGlass, p[0], p[1], p[2], { sx: 1.15, sy: 0.7, sz: 0.5, ry: PI / 2 });
  p = W(-0.3, 0.95, 0); sph(0.06, M.rubber, ...p); p = W(0.3, 0.95, 0); sph(0.06, M.rubber, ...p);
  p = W(-0.13, 0.36, 0.03); box(0.1, 0.12, 0.18, M.rubber, ...p); p = W(0.13, 0.36, 0.03); box(0.1, 0.12, 0.18, M.rubber, ...p);
  sign(T.mark, 0.13, 0.13, x + 0.168, 1.5, z, PI / 2);
}

function buildE() {
  // hazard frames around both airlock doors (corridor-facing sides)
  for (const zf of [1.5, 3.9]) {
    const z = zf - 0.012;
    for (const x of [-2.9, -1.1]) { const t = T.hazard.clone(); t.repeat.set(0.6, 4); t.needsUpdate = true; sign(t, 0.2, 2.6, x, 1.3, z, PI); }
    const t = T.hazard.clone(); t.repeat.set(5, 0.5); t.needsUpdate = true; sign(t, 2.0, 0.2, -2, 2.7, z, PI);
  }
  // sliding hazard-yellow doors
  for (const zf of [1.5 - 0.06, 3.9 - 0.06]) {
    const g = new THREE.Group(); g.position.set(-2, 0, zf);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.58, 0.06), M.hazard); leaf.position.y = 1.29; g.add(leaf);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.07), M.darkGlass); win.position.set(0.25, 1.65, 0); g.add(win);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.08), M.ink); bar.position.set(-0.6, 1.1, -0.04); g.add(bar);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.47), new THREE.MeshStandardMaterial({ map: T.np, roughness: 0.6 })); lbl.position.set(0.25, 0.95, -0.036); lbl.rotation.y = PI; g.add(lbl);
    g.traverse((m) => { if (m.isMesh) m.receiveShadow = true; });
    scene.add(g);
    anim.doors.push({ g, open: 0, cx: -2, cz: zf });
  }
  // beacon over the outer door
  cyl(0.09, 0.05, M.ink, -2, 2.85, 1.42, { seg: 16, rx: PI / 2 });
  const bmat = glow(HAZARD, 2.2);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), bmat); beacon.position.set(-2, 2.85, 1.36); scene.add(beacon);
  anim.beacon = { mat: bmat, base: new THREE.Color(HAZARD) };
  onWall({ axis: "z", at: 1.5, dir: -1 }, -0.2, 1.55, 0.62, 0.8, T.np);
  onWall({ axis: "z", at: 4.1, dir: 1 }, 0.4, 1.6, 0.5, 0.65, T.np);
  // suits on the west wall
  box(0.06, 0.06, 3.6, M.steelDark, -7.8, 2.18, 7.2);
  for (const z of [6.0, 7.2, 8.4]) { box(0.2, 0.04, 0.04, M.steel, -7.74, 2.14, z); suit(-7.55, z); }
  col(-8, -7.2, 5.6, 8.9);
  // class III glovebox
  const gx = -2, gz = 11.2;
  for (const dx of [-1.4, 1.4]) for (const dz of [-0.3, 0.3]) box(0.06, 0.85, 0.06, M.steel, gx + dx, 0.425, gz + dz);
  box(3.1, 0.1, 0.9, M.steel, gx, 0.9, gz);
  colBox(gx, gz, 3.1, 0.9);
  box(3.1, 0.9, 0.9, M.white, gx, 1.4, gz + 0.02);
  box(2.9, 0.62, 0.02, M.glass, gx, 1.45, gz - 0.45, { rx: 0.2, cast: false });
  box(2.8, 0.5, 0.02, M.whiteGlow, gx, 1.45, gz + 0.4, { cast: false });
  for (let i = 0; i < 4; i++) {
    const x = gx - 1.05 + i * 0.7;
    cyl(0.1, 0.04, M.ink, x, 1.3, gz - 0.47, { rx: PI / 2 + 0.2, seg: 20 });
    put(new THREE.CapsuleGeometry(0.06, 0.22, 4, 10), M.rubber, x, 1.27, gz - 0.33, { rx: PI / 2 + 0.2 });
  }
  box(3.1, 0.14, 0.02, M.hazardStripe, gx, 1.88, gz - 0.46, { cast: false });
  box(3.1, 0.45, 0.9, M.white, gx, 2.1, gz + 0.02);
  // stainless table + biohazard case
  box(1.6, 0.04, 0.8, M.steel, 1.6, 0.86, 7.5);
  for (const dx of [-0.75, 0.75]) for (const dz of [-0.35, 0.35]) box(0.04, 0.84, 0.04, M.steel, 1.6 + dx, 0.42, 7.5 + dz);
  colBox(1.6, 7.5, 1.6, 0.8);
  rbox(0.5, 0.22, 0.34, 0.04, M.frost, 1.4, 0.99, 7.55);
  rbox(0.6, 0.3, 0.42, 0.05, M.ink, 1.95, 1.03, 7.35, { ry: 0.3 });
  box(0.62, 0.06, 0.44, M.hazard, 1.95, 1.03, 7.35, { ry: 0.3 });
  // pass-through autoclave
  box(0.5, 1.7, 1.1, M.steel, 3.65, 0.85, 9.2, { col: true });
  box(0.02, 1.5, 0.9, M.steelDark, 3.39, 0.9, 9.2, { cast: false });
  box(0.02, 0.3, 0.3, M.darkGlass, 3.38, 1.3, 9.2, { cast: false });
  box(0.02, 0.06, 0.2, M.beacon, 3.38, 1.7, 9.2, { cast: false });
  box(0.4, 0.45, 1.4, M.white, -2.6, 0.225, 2.8, { col: true });
}

function buildF() {
  const face = new THREE.PlaneGeometry(1, 1);
  const faceMat = new THREE.MeshStandardMaterial({ map: T.rackFace, roughness: 0.5, metalness: 0.2 });
  const led = new THREE.BoxGeometry(0.012, 0.012, 0.03);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const rx of [5.6, 7.9, 12.1, 14.4]) {
    for (let i = 0; i < 10; i++) {
      const z = 4.5 + i * 0.62;
      inst("racks", BOX, M.inkGloss, rx, 1.1, z, { sx: 1.0, sy: 2.2, sz: 0.6 });
      for (const side of [-1, 1]) {
        inst("rackFaces", face, faceMat, rx + side * 0.502, 1.1, z, { sx: 0.56, sy: 2.1, ry: side > 0 ? PI / 2 : -PI / 2, cast: false });
        for (let k = 0; k < 14; k++) {
          const c = hash(rx * 31 + i * 7 + k + side);
          const lc = c > 0.95 ? new THREE.Color(2.2, 1.4, 0.4) : c > 0.75 ? new THREE.Color(0.5, 1.9, 0.9) : new THREE.Color(2, 2, 2);
          inst("leds", led, ledMat, rx + side * 0.507, 0.4 + k * 0.12, z - 0.2 + (k % 3) * 0.05, { c: lc, cast: false });
          anim.ledColors.push(lc);
        }
      }
    }
    col(rx - 0.5, rx + 0.5, 4.2, 10.4);
    box(0.5, 0.05, 6.6, M.steel, rx, 2.75, 7.3);
  }
  box(3.2, 0.06, 0.05, M.lightStrip, 10, 2.4, 4.17, { cast: false });
  box(3.2, 0.04, 0.9, M.gloss, 10, 0.78, 11.3);
  box(3.0, 0.74, 0.8, M.white, 10, 0.39, 11.35, { col: true });
  for (const [x, ry] of [[8.95, 0.25], [10, 0], [11.05, -0.25]]) {
    box(0.9, 0.52, 0.04, M.ink, x, 1.25, 11.52, { ry });
    sign(T.ops, 0.84, 0.44, x + Math.sin(ry) * -0.025, 1.25, 11.52 - Math.cos(ry) * 0.025, PI + ry, { glow: 1.0 });
  }
}

function figure() {
  // curled base subject, profile in local XY, facing +Z
  const parts = [];
  const S = (r, px, py, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 18, 12); g.scale(sx, sy, sz); g.translate(px, py, 0); parts.push(g); };
  S(0.115, 0.0, 0.36, 1, 1.08, 1);
  limb(0.18, 0.22, 0.22, -0.12, 0.14, 0, parts);
  S(0.15, 0.2, -0.2, 1, 0.9, 1.05);
  limb(0.16, -0.18, -0.2, -0.02, 0.085, 0.06, parts);
  limb(0.16, -0.18, -0.2, -0.02, 0.085, -0.06, parts);
  limb(-0.21, -0.05, 0.02, -0.36, 0.065, 0.06, parts);
  limb(-0.21, -0.05, 0.02, -0.36, 0.065, -0.06, parts);
  limb(0.1, 0.2, -0.12, 0.0, 0.05, 0.12, parts);
  limb(-0.12, 0.0, -0.24, 0.05, 0.045, 0.12, parts);
  S(0.06, 0.07, -0.38, 1.6, 0.6, 1);
  return mergeParts(parts);
}

function buildG() {
  const fig = figure();
  for (let i = 0; i < 5; i++) {
    const z = -5.6 + i * 2.8;
    box(0.45, 0.08, 1.8, M.paper, 27.67, 0.55, z);
    box(0.45, 0.08, 1.8, M.paper, 27.67, 2.89, z);
    box(0.45, 2.42, 0.08, M.paper, 27.67, 1.72, z - 0.86);
    box(0.45, 2.42, 0.08, M.paper, 27.67, 1.72, z + 0.86);
    box(0.02, 2.26, 1.64, M.nicheGlow, 27.88, 1.72, z, { cast: false });
    box(0.03, 0.03, 1.64, M.lightPanel, 27.5, 2.83, z, { cast: false });
    put(fig, M.skin, 27.66, 1.62, z, { ry: -PI / 2, sx: 1.55, sy: 1.55, sz: 1.55 });
    rbox(0.3, 1.82, 1.36, 0.12, M.bag, 27.64, 1.68, z);
    const lt = canvasTex(256, 160, (g, w, h) => {
      g.fillStyle = "rgba(250,250,250,.94)"; g.fillRect(0, 0, w, h);
      drawMark(g, 12, 12, 34);
      g.fillStyle = INK; g.font = `500 15px ${MONO}`; g.fillText("基因研究所 GRI", 54, 26); g.fillText(`BASE SUBJECT 0${i + 1}`, 54, 44);
      g.font = `400 12px ${MONO}`; g.fillStyle = STEEL; g.fillText(`GRI-BASE-0${i + 1} / 2026`, 12, 82);
      g.fillStyle = INK; for (let k = 0; k < 40; k++) g.fillRect(12 + k * 5.6, 92, hash(k + i * 50) > 0.5 ? 3 : 1.5, 44);
    });
    sign(lt, 0.34, 0.21, 27.47, 1.05, z + 0.25, -PI / 2, { rough: 0.5 });
  }
  col(27.4, 28, -8, 8);
  const gl = glyphGroup(1.5, 0.12, M.ink);
  gl.position.set(27.84, 3.95, 0); gl.rotation.y = -PI / 2;
  scene.add(gl);
  box(1.1, 0.95, 2.3, M.paper, 21.5, 0.475, 0, { col: true });
  box(1.12, 0.06, 2.32, M.skirt, 21.5, 0.03, 0, { cast: false });
  rbox(0.5, 0.06, 0.38, 0.02, M.paper, 21.45, 0.98, -0.6);
  rbox(0.52, 0.07, 0.4, 0.02, M.bag, 21.45, 0.985, -0.6);
  rbox(0.52, 0.09, 0.42, 0.02, M.white, 21.5, 0.995, 0.2);
  rbox(0.54, 0.1, 0.44, 0.02, M.bag, 21.5, 1.0, 0.2);
  cyl(0.06, 0.12, M.white, 21.5, 1.01, 0.85, { seg: 16 });
  sign(T.mark, 0.12, 0.12, 21.5, 1.06, 0.2, 0, { rx: -PI / 2 });
  onWall({ axis: "z", at: 7.9, dir: -1 }, 21.5, 2.4, 6.0, 2.0, T.gallery);
  rbox(3.0, 0.44, 0.6, 0.08, M.white, 19, 0.22, -5.8, { col: true });
  for (let i = 0; i < 5; i++) cyl(0.05, 0.16, M.ink, 25.6, HG - 0.25, -5.6 + i * 2.8, { rz: -0.6, seg: 12 });
  box(0.05, 0.05, 14, M.ink, 25.7, HG - 0.12, 0);
}

function buildLabels() {
  for (const r of ROOMS) {
    const [x0, x1, z0, z1] = r.rect;
    roomLabel(r, (x0 + x1) / 2, r.id === "G" ? 6.4 : 5.0, (z0 + z1) / 2);
  }
  const mk = new THREE.Group();
  const flat = (geo, color, opacity = 1) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity })); m.rotation.x = -PI / 2; m.renderOrder = 11; mk.add(m); return m; };
  flat(new THREE.CircleGeometry(0.55, 40), INK);
  const arrow = flat(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0.42), new THREE.Vector2(0.28, -0.24), new THREE.Vector2(0, -0.12), new THREE.Vector2(-0.28, -0.24)])), PAPER);
  arrow.position.y = 0.01;
  const pulse = flat(new THREE.RingGeometry(0.62, 0.68, 48), INK, 0.5);
  houseOnly.add(mk);
  anim.marker = { g: mk, pulse };
}

function buildHotspots() {
  const g = new THREE.Group();
  for (const h of HOTSPOTS) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: h.hz ? T.hsHz : T.hs, transparent: true, depthWrite: false, toneMapped: false }));
    sp.position.set(...h.p); sp.scale.setScalar(0.26); sp.renderOrder = 5;
    sp.userData.hs = h; h.sprite = sp; h.phase = hash(h.p[0] * 3 + h.p[2]) * 6;
    g.add(sp);
  }
  scene.add(g);
  anim.hotspots = g;
}

/* ------------------------------------------------------------------ player */
state = {
  mode: "walk", // walk | tour | house | trans
  started: false, ready: false,
  pos: new THREE.Vector3(ROOMS[0].spawn[0], 0, ROOMS[0].spawn[1]),
  yaw: ROOMS[0].spawn[2], pitch: -0.04,
  vel: new THREE.Vector2(), bob: 0, bobAmp: 0, room: null,
  keys: {}, joy: { x: 0, y: 0, id: null },
  locked: false, over: false,
};
const R = 0.3;
function blocked(x, z) {
  for (const c of cols) if (x > c[0] - R && x < c[1] + R && z > c[2] - R && z < c[3] + R) return true;
  return false;
}
function inside(r, x, z) { const [x0, x1, z0, z1] = r.rect; return x >= x0 && x <= x1 && z >= z0 && z <= z1; }
function zoneAt(x, z) { return ROOMS.find((r) => inside(r, x, z)) || (inside(CORRIDOR, x, z) ? CORRIDOR : null); }

/* ------------------------------------------------------------------ HUD */
let roomSwapT = 0;
function setRoom(r) {
  if (!r || state.room === r) return;
  state.room = r;
  ui.room.classList.add("swap");
  clearTimeout(roomSwapT);
  roomSwapT = setTimeout(() => {
    ui.roomLetter.textContent = r.letter;
    ui.roomZh.textContent = r.zh;
    ui.roomEn.textContent = r.en;
    ui.roomCode.textContent = r.code;
    ui.room.classList.toggle("hz", !!r.hz);
    ui.room.classList.remove("swap");
  }, 220);
  mapRects.forEach((el, id) => el.classList.toggle("on", id === r.id));
}

const SVGNS = "http://www.w3.org/2000/svg";
const mapRects = new Map();
let meEl = null;
function buildMinimap() {
  const svg = ui.mapSvg;
  svg.setAttribute("viewBox", "-34.6 -12.6 63.2 25.2");
  const mk = (tag, attrs, parent = svg) => { const el = document.createElementNS(SVGNS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); parent.appendChild(el); return el; };
  const cr = CORRIDOR.rect;
  mapRects.set("COR", mk("rect", { x: cr[0], y: cr[2], width: cr[1] - cr[0], height: cr[3] - cr[2], class: "rm cor" }));
  for (const r of ROOMS) {
    const [x0, x1, z0, z1] = r.rect;
    const el = mk("rect", { x: x0, y: z0, width: x1 - x0, height: z1 - z0, class: "rm" + (r.hz ? " hz" : "") });
    mk("title", {}, el).textContent = `${r.letter} / ${r.zh} / ${r.en}`;
    mapRects.set(r.id, el);
    mk("text", { x: x0 + 0.8, y: z0 + 3 }).textContent = r.letter;
  }
  for (const h of HOTSPOTS) mk("circle", { cx: h.p[0], cy: h.p[2], r: 0.28, class: "hs" });
  meEl = mk("g", { class: "me" });
  mk("path", { d: "M0 0 L-4.2 -9 A10 10 0 0 1 4.2 -9 Z", class: "fov" }, meEl);
  mk("circle", { cx: 0, cy: 0, r: 0.9 }, meEl);
  mk("path", { d: "M0 -1.8 L0.85 -0.2 L-0.85 -0.2 Z" }, meEl);
  svg.addEventListener("click", (e) => {
    if (!state.ready) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const r = ROOMS.find((q) => inside(q, p.x, p.y));
    if (r) teleportTo(r);
    else if (inside(CORRIDOR, p.x, p.y)) { hideStart(); teleport(Math.max(-21.5, Math.min(15.5, p.x)), 0, -PI / 2); }
  });
}
let lastMap = "";
function updateMinimap() {
  const k = `${state.pos.x.toFixed(2)},${state.pos.z.toFixed(2)},${state.yaw.toFixed(3)}`;
  if (k === lastMap || !meEl) return;
  lastMap = k;
  meEl.setAttribute("transform", `translate(${state.pos.x.toFixed(2)} ${state.pos.z.toFixed(2)}) rotate(${(-state.yaw * 180 / PI).toFixed(1)})`);
}

let cardOpen = null;
function openCard(h) {
  cardOpen = h;
  const r = roomById[h.room];
  ui.cardImg.src = "assets/img/" + h.img;
  ui.cardImg.alt = h.t;
  ui.cardCode.textContent = `${pad2(HOTSPOTS.indexOf(h) + 1)} / ${r.letter} / ${r.en}`;
  ui.cardTitle.textContent = h.t;
  ui.cardZh.textContent = h.zh;
  ui.cardText.textContent = h.x;
  ui.cardSpec.innerHTML = "";
  for (const [k, v] of h.s) { const tr = document.createElement("tr"); const a = document.createElement("td"); const b = document.createElement("td"); a.textContent = k; b.textContent = v; tr.append(a, b); ui.cardSpec.appendChild(tr); }
  if (h.link) { ui.cardLink.hidden = false; ui.cardLink.href = h.link[0]; ui.cardLink.textContent = h.link[1] + " "; }
  else ui.cardLink.hidden = true;
  ui.card.classList.toggle("hz", !!h.hz);
  ui.card.classList.add("open");
  ui.card.setAttribute("aria-hidden", "false");
  if (document.pointerLockElement) document.exitPointerLock();
}
function closeCard() {
  cardOpen = null;
  ui.card.classList.remove("open");
  ui.card.setAttribute("aria-hidden", "true");
}
ui.cardX.addEventListener("click", () => { closeCard(); viewer.focus({ preventScroll: true }); });

/* ------------------------------------------------------------------ teleport, tour, dollhouse */
const fade = document.createElement("div");
fade.style.cssText = "position:absolute;inset:0;background:#FAFAFA;opacity:0;pointer-events:none;z-index:4;transition:opacity .2s";
viewer.appendChild(fade);
function blink(fn) { fade.style.opacity = "1"; setTimeout(() => { fn(); fade.style.opacity = "0"; }, 200); }

function teleport(x, z, yaw) {
  if (state.mode === "tour") stopTour();
  if (state.mode === "trans") return;
  const go = () => { state.pos.set(x, 0, z); state.yaw = yaw; state.pitch = -0.04; state.vel.set(0, 0); };
  if (state.mode === "house") { go(); exitHouse(); return; }
  blink(go);
}
function teleportTo(r) { hideStart(); teleport(r.spawn[0], r.spawn[1], r.spawn[2]); }

const tour = { i: 0, phase: "dwell", t: 0, DW: 5.2, SPEED: 2.1, stopN: 0 };
function startTour() {
  if (!state.ready || state.mode === "trans") return;
  hideStart(); closeCard();
  if (state.mode === "house") exitHouse(true);
  if (document.pointerLockElement) document.exitPointerLock();
  state.mode = "tour";
  viewer.classList.add("touring");
  ui.btTour.classList.add("on"); ui.btTour.textContent = "Stop tour";
  const p0 = TOUR[0];
  blink(() => { state.pos.set(p0.x, 0, p0.z); state.yaw = yawTo(p0.x, p0.z, p0.look[0], p0.look[1]); state.pitch = -0.03; });
  tour.i = 0; tour.phase = "dwell"; tour.t = 0; tour.stopN = 1;
  showCaption(p0);
}
function stopTour() {
  if (state.mode !== "tour") return;
  state.mode = "walk";
  viewer.classList.remove("touring");
  ui.btTour.classList.remove("on"); ui.btTour.textContent = "Auto tour";
  ui.caption.classList.remove("show");
}
function showCaption(p) {
  const r = roomById[p.stop];
  ui.capStep.textContent = `${pad2(tour.stopN)} / ${pad2(TOUR_STOPS)}`;
  ui.capCode.textContent = r.code;
  ui.capTitle.textContent = `${r.letter} / ${r.zh} / ${r.en}`;
  ui.capText.textContent = r.desc;
  ui.capBar.style.width = "0%";
  ui.caption.classList.toggle("hz", !!r.hz);
  ui.caption.classList.add("show");
}
function lerpAngle(a, b, t) { const d = ((((b - a + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI; return a + d * t; }
function updateTour(dt) {
  if (tour.phase === "dwell") {
    const p = TOUR[tour.i];
    tour.t += dt;
    state.yaw = lerpAngle(state.yaw, yawTo(state.pos.x, state.pos.z, p.look[0], p.look[1]), 1 - Math.exp(-2.4 * dt));
    state.pitch += (-0.03 - state.pitch) * (1 - Math.exp(-2 * dt));
    ui.capBar.style.width = Math.min(100, (tour.t / tour.DW) * 100) + "%";
    if (tour.t > tour.DW) {
      if (tour.i >= TOUR.length - 1) { stopTour(); return 0; }
      tour.phase = "move"; ui.caption.classList.remove("show");
    }
    return 0;
  }
  const next = TOUR[tour.i + 1];
  const dx = next.x - state.pos.x, dz = next.z - state.pos.z, d = Math.hypot(dx, dz);
  const step = tour.SPEED * dt;
  if (d > 0.01) state.yaw = lerpAngle(state.yaw, yawTo(0, 0, dx, dz), 1 - Math.exp(-4 * dt));
  state.pitch += (-0.02 - state.pitch) * (1 - Math.exp(-2 * dt));
  if (d <= step) {
    state.pos.x = next.x; state.pos.z = next.z; tour.i++;
    if (next.stop) { tour.phase = "dwell"; tour.t = 0; tour.stopN++; showCaption(next); }
  } else { state.pos.x += (dx / d) * step; state.pos.z += (dz / d) * step; }
  return tour.SPEED;
}

let controls = null;
let lightsMesh = null;
const trans = { t: 0, dur: 1.2, fromP: new THREE.Vector3(), fromQ: new THREE.Quaternion(), toP: new THREE.Vector3(), toQ: new THREE.Quaternion(), done: null, restore: false };
const HOUSE_TARGET = new THREE.Vector3(-3, 0, 0);
function startTrans(toP, toQ, done) {
  trans.t = 0; trans.fromP.copy(camera.position); trans.fromQ.copy(camera.quaternion);
  trans.toP.copy(toP); trans.toQ.copy(toQ); trans.done = done;
  state.mode = "trans";
}
function setHouseVisuals(on) {
  ceilingGroup.visible = !on;
  houseOnly.visible = on;
  anim.hotspots.visible = !on;
  scene.fog.near = on ? 200 : 24; scene.fog.far = on ? 400 : 70;
  viewer.classList.toggle("house", on);
  ui.btHouse.classList.toggle("on", on); ui.btHouse.textContent = on ? "Walk" : "Dollhouse";
}
function enterHouse() {
  if (!state.ready || state.mode === "house" || state.mode === "trans") return;
  hideStart(); closeCard();
  if (state.mode === "tour") stopTour();
  if (document.pointerLockElement) document.exitPointerLock();
  if (!controls) {
    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 8; controls.maxDistance = 90; controls.maxPolarAngle = 1.38;
  }
  controls.enabled = false;
  controls.target.copy(HOUSE_TARGET);
  setHouseVisuals(true);
  const toP = new THREE.Vector3(-3, 27, 25);
  const tmp = new THREE.PerspectiveCamera(); tmp.position.copy(toP); tmp.lookAt(HOUSE_TARGET);
  startTrans(toP, tmp.quaternion, () => { state.mode = "house"; controls.enabled = true; controls.update(); });
}
function exitHouse(instant) {
  if (state.mode !== "house") return;
  controls.enabled = false;
  if (instant) { setHouseVisuals(false); state.mode = "walk"; return; }
  const toP = new THREE.Vector3(state.pos.x, EYE, state.pos.z);
  const toQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(state.pitch, state.yaw, 0, "YXZ"));
  trans.restore = true;
  startTrans(toP, toQ, () => { setHouseVisuals(false); state.mode = "walk"; });
}

/* ------------------------------------------------------------------ input */
const MOVE_KEYS = { KeyW: "f", ArrowUp: "f", KeyS: "b", ArrowDown: "b", KeyA: "l", ArrowLeft: "l", KeyD: "r", ArrowRight: "r" };
let nearHs = null;
function active() { return state.started && (viewer.contains(document.activeElement) || state.locked || state.over); }
window.addEventListener("keydown", (e) => {
  if (!state.ready || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (!active()) return;
  const k = MOVE_KEYS[e.code];
  if (k) {
    e.preventDefault();
    if (state.mode === "tour") stopTour();
    if (state.mode !== "walk") return;
    state.keys[k] = true;
  } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") state.keys.run = true;
  else if (e.code === "KeyE") { if (nearHs) { e.preventDefault(); openCard(nearHs); } }
  else if (e.code === "Escape") { if (cardOpen) closeCard(); else if (state.mode === "tour") stopTour(); else if (state.mode === "house") exitHouse(); }
  else if (e.code === "KeyT") { if (state.mode === "tour") stopTour(); else startTour(); }
  else if (e.code === "KeyM") { if (state.mode === "house") exitHouse(); else enterHouse(); }
  else if (e.code === "Space") e.preventDefault();
});
window.addEventListener("keyup", (e) => {
  const k = MOVE_KEYS[e.code];
  if (k) state.keys[k] = false;
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") state.keys.run = false;
});
window.addEventListener("blur", () => { state.keys = {}; });
viewer.addEventListener("pointerenter", () => (state.over = true));
viewer.addEventListener("pointerleave", () => { state.over = false; ui.tip.classList.remove("show"); });

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function setNdc(cx, cy) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
}
function pickHotspot(cx, cy) {
  if (!anim.hotspots || !anim.hotspots.visible) return null;
  if (state.locked) ndc.set(0, 0); else setNdc(cx, cy);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(anim.hotspots.children, false).find((x) => x.distance < 16);
  return hit ? hit.object.userData.hs : null;
}
const drag = { on: false, id: null, x: 0, y: 0, sx: 0, sy: 0, moved: 0 };
canvas.addEventListener("pointerdown", (e) => {
  if (!state.ready) return;
  viewer.focus({ preventScroll: true });
  if (!state.started) hideStart();
  if (drag.on) return;
  drag.on = true; drag.id = e.pointerId; drag.x = drag.sx = e.clientX; drag.y = drag.sy = e.clientY; drag.moved = 0;
  if (state.mode !== "house") { try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } viewer.classList.add("dragging"); }
});
canvas.addEventListener("pointermove", (e) => {
  if (state.locked) return;
  if (drag.on && e.pointerId === drag.id) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
    if (state.mode === "tour" && drag.moved > 8) stopTour();
    if (state.mode === "walk") {
      const k = e.pointerType === "touch" ? 0.0065 : 0.0042;
      state.yaw -= dx * k; state.pitch = Math.max(-1.25, Math.min(1.25, state.pitch - dy * k));
    }
    return;
  }
  if (e.pointerType === "mouse" && state.mode === "walk") {
    const h = pickHotspot(e.clientX, e.clientY);
    if (h) {
      const r = viewer.getBoundingClientRect();
      ui.tip.textContent = `${h.t} · ${h.zh}`;
      ui.tip.style.left = e.clientX - r.left + "px"; ui.tip.style.top = e.clientY - r.top + "px";
      ui.tip.classList.add("show"); canvas.style.cursor = "pointer";
    } else { ui.tip.classList.remove("show"); canvas.style.cursor = ""; }
  }
});
function endDrag(e) {
  if (!drag.on || e.pointerId !== drag.id) return;
  drag.on = false; viewer.classList.remove("dragging");
  if (drag.moved < 6) handleClick(e.clientX, e.clientY);
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", (e) => { if (e.pointerId === drag.id) { drag.on = false; viewer.classList.remove("dragging"); } });
canvas.addEventListener("dblclick", () => { if (!isTouch && state.mode === "walk" && canvas.requestPointerLock) canvas.requestPointerLock(); });
function handleClick(cx, cy) {
  if (state.mode === "house") {
    setNdc(cx, cy);
    ray.setFromCamera(ndc, camera);
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) {
      const z = zoneAt(p.x, p.z);
      if (z && !blocked(p.x, p.z)) { state.pos.set(p.x, 0, p.z); exitHouse(); }
      else if (z && z.spawn) { state.pos.set(z.spawn[0], 0, z.spawn[1]); state.yaw = z.spawn[2]; exitHouse(); }
    }
    return;
  }
  const h = pickHotspot(cx, cy);
  if (h) openCard(h);
}
document.addEventListener("pointerlockchange", () => {
  state.locked = document.pointerLockElement === canvas;
  viewer.classList.toggle("locked", state.locked);
  ui.btLock.classList.toggle("on", state.locked);
});
document.addEventListener("mousemove", (e) => {
  if (!state.locked || state.mode !== "walk") return;
  state.yaw -= e.movementX * 0.0022;
  state.pitch = Math.max(-1.25, Math.min(1.25, state.pitch - e.movementY * 0.0022));
});

// touch joystick
ui.joy.addEventListener("pointerdown", (e) => {
  e.preventDefault(); e.stopPropagation();
  if (!state.ready) return;
  if (!state.started) hideStart();
  if (state.mode === "tour") stopTour();
  state.joy.id = e.pointerId; ui.joy.setPointerCapture(e.pointerId); joyMove(e);
});
ui.joy.addEventListener("pointermove", (e) => { if (e.pointerId === state.joy.id) joyMove(e); });
const joyEnd = (e) => { if (e.pointerId !== state.joy.id) return; state.joy.id = null; state.joy.x = state.joy.y = 0; ui.knob.style.transform = ""; };
ui.joy.addEventListener("pointerup", joyEnd); ui.joy.addEventListener("pointercancel", joyEnd);
function joyMove(e) {
  const r = ui.joy.getBoundingClientRect();
  let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  state.joy.x = x; state.joy.y = y;
  ui.knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
}

// tool buttons
ui.btTour.addEventListener("click", () => (state.mode === "tour" ? stopTour() : startTour()));
ui.btHouse.addEventListener("click", () => (state.mode === "house" ? exitHouse() : enterHouse()));
ui.btLock.addEventListener("click", () => {
  if (!state.ready) return;
  hideStart();
  if (state.mode === "house") exitHouse(true);
  if (state.mode === "tour") stopTour();
  if (canvas.requestPointerLock) canvas.requestPointerLock();
});
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
if (!(viewer.requestFullscreen || viewer.webkitRequestFullscreen)) ui.btFull.style.display = "none";
ui.btFull.addEventListener("click", () => {
  if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  else (viewer.requestFullscreen || viewer.webkitRequestFullscreen).call(viewer);
});
const onFs = () => { ui.btFull.classList.toggle("on", !!fsEl()); ui.btFull.textContent = fsEl() ? "Exit full" : "Fullscreen"; };
document.addEventListener("fullscreenchange", onFs);
document.addEventListener("webkitfullscreenchange", onFs);
ui.prompt.addEventListener("click", () => { if (nearHs) openCard(nearHs); });

function hideStart() {
  if (!state.ready) return;
  state.started = true;
  ui.start.classList.add("hide");
}
ui.go.addEventListener("click", () => { hideStart(); viewer.focus({ preventScroll: true }); });
ui.goTour.addEventListener("click", () => { startTour(); viewer.focus({ preventScroll: true }); });
document.querySelectorAll("[data-start]").forEach((a) => a.addEventListener("click", (e) => {
  e.preventDefault();
  viewer.scrollIntoView({ behavior: "smooth", block: "center" });
  const go = () => { if (a.dataset.start === "tour") startTour(); else hideStart(); viewer.focus({ preventScroll: true }); };
  if (state.ready) setTimeout(go, 400); else pendingStart = go;
}));

/* ------------------------------------------------------------------ loop */
const clock = new THREE.Clock();
let running = false, rafId = null, visible = true, elapsed = 0, dataT = 0, ledT = 0;
const probe = { n: 0, sum: 0, t: 0, done: false };
const fwd = new THREE.Vector3();
const tmpC = new THREE.Color();

function updateWalk(dt) {
  const k = state.keys;
  let ix = (k.r ? 1 : 0) - (k.l ? 1 : 0) + state.joy.x;
  let iy = (k.f ? 1 : 0) - (k.b ? 1 : 0) - state.joy.y;
  const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
  if (cardOpen && il > 0.1) closeCard();
  const sp = (k.run ? 4.4 : 2.3) * (state.joy.id !== null && il > 0.92 ? 1.35 : 1);
  const s = Math.sin(state.yaw), c = Math.cos(state.yaw);
  const tx = (-s * iy + c * ix) * sp, tz = (-c * iy - s * ix) * sp;
  const a = 1 - Math.exp(-9 * dt);
  state.vel.x += (tx - state.vel.x) * a; state.vel.y += (tz - state.vel.y) * a;
  const dx = state.vel.x * dt, dz = state.vel.y * dt;
  if (!blocked(state.pos.x + dx, state.pos.z)) state.pos.x += dx; else state.vel.x *= 0.2;
  if (!blocked(state.pos.x, state.pos.z + dz)) state.pos.z += dz; else state.vel.y *= 0.2;
  return Math.hypot(state.vel.x, state.vel.y);
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  let speed = 0;
  if (state.mode === "walk") speed = updateWalk(dt);
  else if (state.mode === "tour") speed = updateTour(dt);

  if (state.mode === "walk" || state.mode === "tour") {
    // walking animation: head bob + lateral footstep sway + slight roll
    state.bobAmp += (Math.min(1, speed / 2.3) - state.bobAmp) * (1 - Math.exp(-6 * dt));
    state.bob += dt * (5.6 + speed * 1.6);
    const amp = reduceMotion ? 0 : state.bobAmp;
    const bobY = Math.abs(Math.sin(state.bob)) * 0.045 * amp - 0.02 * amp;
    const sway = Math.sin(state.bob) * 0.022 * amp;
    camera.position.set(state.pos.x + Math.cos(state.yaw) * sway, EYE + bobY, state.pos.z - Math.sin(state.yaw) * sway);
    camera.rotation.set(state.pitch + Math.sin(state.bob * 2) * 0.004 * amp, state.yaw, Math.sin(state.bob) * 0.006 * amp);
  } else if (state.mode === "trans") {
    trans.t += dt / trans.dur;
    const e = trans.t >= 1 ? 1 : 1 - Math.pow(1 - trans.t, 3);
    if (trans.restore && trans.t > 0.7) { trans.restore = false; ceilingGroup.visible = true; houseOnly.visible = false; }
    camera.position.lerpVectors(trans.fromP, trans.toP, e);
    camera.quaternion.slerpQuaternions(trans.fromQ, trans.toQ, e);
    if (trans.t >= 1) { const d = trans.done; trans.done = null; if (d) d(); camera.rotation.order = "YXZ"; }
  } else if (state.mode === "house") {
    controls.update();
  }

  setRoom(zoneAt(state.pos.x, state.pos.z));
  updateMinimap();

  let best = null, bd = 2.8;
  if (state.mode === "walk") {
    camera.getWorldDirection(fwd);
    for (const h of HOTSPOTS) {
      const dx = h.p[0] - state.pos.x, dz = h.p[2] - state.pos.z, d = Math.hypot(dx, dz);
      if (d < bd && (dx * fwd.x + dz * fwd.z) / (d || 1) > 0.35) { bd = d; best = h; }
    }
  }
  if (best !== nearHs) {
    nearHs = best;
    if (best) { ui.promptName.textContent = `${best.t} · ${best.zh}`; ui.prompt.classList.add("show"); }
    else ui.prompt.classList.remove("show");
  }

  for (const h of HOTSPOTS) h.sprite.scale.setScalar(0.24 + Math.sin(elapsed * 2.2 + h.phase) * 0.025 + (h === nearHs ? 0.07 : 0));
  const rb = anim.robot;
  if (rb) {
    const t = elapsed;
    rb.turret.rotation.y = Math.sin(t * 0.42) * 1.1;
    rb.shoulder.rotation.z = 0.5 + Math.sin(t * 0.84) * 0.28;
    rb.elbow.rotation.z = 1.15 + Math.sin(t * 0.84 + 0.9) * 0.32;
    rb.wrist.rotation.z = 0.9 + Math.sin(t * 0.84 + 1.6) * 0.35;
    rb.wrist.rotation.y = Math.sin(t * 0.6) * 0.8;
    const grip = 0.035 + 0.02 * Math.max(-1, Math.min(1, Math.sin(t * 1.68) * 3));
    rb.f1.position.x = -grip; rb.f2.position.x = grip;
  }
  for (const d of anim.doors) {
    const dist = Math.hypot(state.pos.x - d.cx, state.pos.z - d.cz);
    const target = state.mode === "house" ? 0.5 : dist < 2.4 ? 1 : 0;
    d.open += (target - d.open) * (1 - Math.exp(-5 * dt));
    d.g.position.x = d.cx - d.open * 1.55;
  }
  if (anim.beacon) anim.beacon.mat.color.copy(anim.beacon.base).multiplyScalar(0.8 + 2.0 * Math.max(0, Math.sin(elapsed * 5)));
  if (anim.mist) {
    const a = anim.mist.pts.geometry.attributes.position, s = anim.mist.seed;
    for (let i = 0; i < s.length; i++) {
      let y = a.getY(i) + dt * (0.04 + s[i] * 0.05);
      if (y > 0.9) y = 0;
      a.setXY(i, a.getX(i) + Math.sin(elapsed * 0.3 + s[i] * 9) * dt * 0.08, y);
    }
    a.needsUpdate = true;
  }
  dataT += dt;
  if (dataT > 0.16) {
    dataT = 0;
    drawData(T.data.userData.ctx, 512, 256, elapsed); T.data.needsUpdate = true;
    drawOps(T.ops.userData.ctx, 512, 256, elapsed); T.ops.needsUpdate = true;
  }
  ledT += dt;
  if (anim.leds && ledT > 0.09) {
    ledT = 0;
    const L = anim.leds;
    for (let i = 0; i < 30; i++) {
      const j = Math.floor(Math.random() * L.count);
      L.getColorAt(j, tmpC);
      if (tmpC.r + tmpC.g + tmpC.b > 0.5) tmpC.setRGB(0.05, 0.06, 0.07); else tmpC.copy(anim.ledColors[j]);
      L.setColorAt(j, tmpC);
    }
    L.instanceColor.needsUpdate = true;
  }
  if (anim.marker && houseOnly.visible) {
    anim.marker.g.position.set(state.pos.x, 0.08, state.pos.z);
    anim.marker.g.rotation.y = state.yaw;
    const f = (elapsed * 0.8) % 1;
    anim.marker.pulse.scale.setScalar(1 + f * 1.2); anim.marker.pulse.material.opacity = 0.5 * (1 - f);
  }

  if (post.on) composer.render(); else renderer.render(scene, camera);

  // adaptive quality: one check a few seconds after the visitor starts
  if (!probe.done && state.started) {
    probe.t += dt; probe.n++; probe.sum += dt;
    if (probe.t > 3) {
      probe.done = true;
      if (probe.sum / probe.n > 1 / 38 && dpr > 1.25) { dpr = 1.25; renderer.setPixelRatio(dpr); resize(); }
      if (probe.sum / probe.n > 1 / 30) { post.ao.enabled = false; }
      if (probe.sum / probe.n > 1 / 22) { post.on = false; }
    }
  }
}

function loop() {
  if (!running) { rafId = null; return; }
  rafId = requestAnimationFrame(loop);
  frame();
}
function updateRunning() {
  const v = visible && !document.hidden && state.ready;
  if (v === running) return;
  running = v;
  if (running && !rafId) { clock.getDelta(); rafId = requestAnimationFrame(loop); }
}
new IntersectionObserver((es) => { visible = es[0].isIntersecting; updateRunning(); }, { threshold: 0.01 }).observe(viewer);
document.addEventListener("visibilitychange", updateRunning);

/* ------------------------------------------------------------------ boot */
async function boot() {
  setProgress(0.05);
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load(`400 40px "IBM Plex Mono"`), document.fonts.load(`500 40px "IBM Plex Mono"`),
        document.fonts.load(`600 40px "Noto Sans SC"`, "基因研究所生物样本库"),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch (_) { /* fonts are optional */ }
  setProgress(0.2); await tick();
  buildTextures(); buildMaterials();
  setProgress(0.32); await tick();
  buildShell(); setProgress(0.45); await tick();
  buildLobby(); buildA(); buildB(); setProgress(0.6); await tick();
  buildC(); buildD(); setProgress(0.72); await tick();
  buildE(); buildF(); buildG(); setProgress(0.84); await tick();
  buildLabels(); buildHotspots();
  scene.add(flushStatic());
  const made = flushInstances((key) => (key === "lights" ? ceilingGroup : null));
  lightsMesh = made.lights || null;
  anim.leds = made.leds || null;
  buildMinimap();
  setProgress(0.95); await tick();
  resize();
  camera.position.set(state.pos.x, EYE, state.pos.z);
  camera.rotation.set(state.pitch, state.yaw, 0);
  renderer.shadowMap.needsUpdate = true;
  try { renderer.compile(scene, camera); } catch (_) { /* compile lazily */ }
  setProgress(1);
  state.ready = true;
  setRoom(zoneAt(state.pos.x, state.pos.z));
  ui.go.disabled = false; ui.goTour.disabled = false;
  setTimeout(() => (ui.loading.style.display = "none"), 250);
  loadProps();
  updateRunning();
  if (pendingStart) { const p = pendingStart; pendingStart = null; setTimeout(p, 300); }
  window.__griLab = { state, scene, renderer, cols, M, camera }; // debug handle
}
boot().catch((err) => {
  console.error(err);
  ui.loading.innerHTML = "<span>3D view unavailable on this device / 无法加载三维视图</span>";
});

/* v03: photographed equipment (scanned GLB, same files as the equipment viewer) placed in the rooms */
function loadProps() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const PROPS = [
    { url: "assets/models/incubator.glb", x: 0.2, z: -11.2, ry: 0, h: 1.3 },
    { url: "assets/models/cryo.glb", x: 12.6, z: -7.3, ry: -0.25, h: 0.85 },
  ];
  const cache = {};
  PROPS.forEach((p) => {
    cache[p.url] = cache[p.url] || new Promise((res, rej) => loader.load(p.url, (g) => res(g.scene), undefined, rej));
    cache[p.url].then((src) => {
      const m = src.clone(true);
      const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3());
      const k = p.h / sz.y; m.scale.setScalar(k);
      const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -b2.min.y, -c.z);
      const g = new THREE.Group(); g.add(m); g.position.set(p.x, 0, p.z); g.rotation.y = p.ry;
      m.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
      scene.add(g);
      const w = sz.x * k, d = sz.z * k;
      colBox(p.x, p.z, Math.abs(p.ry) > 0.1 ? d : w, Math.abs(p.ry) > 0.1 ? w : d);
      renderer.shadowMap.needsUpdate = true;
    }).catch(() => { /* props are optional */ });
  });
}
