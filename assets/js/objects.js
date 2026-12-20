/* GRI v02 — Equipment viewer: photoreal textured models built from the field photographs,
   with a Tech vector mode (flat paper + edge lines) in the brand line language. */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = $("#equipment");
if (root) init();

function init() {
  const OBJ = [...$$("#eqTabs [data-o]")].map((b) => ({
    key: b.dataset.o, file: `assets/models/${b.dataset.o}.glb`, photo: b.dataset.photo,
    code: b.dataset.code, name: b.dataset.name, zh: b.dataset.zh, desc: b.dataset.desc,
  }));
  const wrap = $("#eqCanvas");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  wrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(3, 5, 4); scene.add(key);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 14 });
  const fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(-4, 2.5, -2); scene.add(fill);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.16 }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = 0.001; catcher.receiveShadow = true; scene.add(catcher);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8dadd, 0.4));
  const grid = new THREE.GridHelper(8, 32, 0xc4c6ca, 0xd6d8db); grid.position.y = 0; scene.add(grid);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.MeshBasicMaterial({ color: 0x11171e, transparent: true, opacity: 0.07, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; scene.add(shadow);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  camera.position.set(2.6, 1.6, 3.2);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.5, 0);
  controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 0.8;
  controls.minDistance = 1.2; controls.maxDistance = 9; controls.maxPolarAngle = Math.PI * 0.49;
  controls.enablePan = false;
  renderer.domElement.addEventListener("pointerdown", () => { controls.autoRotate = false; });

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const paper = new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  /* tech vector = flat paper body + ink silhouette (inverted hull); scanned meshes are too dense for clean edge lines */
  const hullMat = new THREE.MeshBasicMaterial({ color: 0x11171e, side: THREE.BackSide });
  hullMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * 0.008;"); };
  const cache = {};
  let cur = null, mode = "photo";

  function load(o) {
    if (cache[o.key]) return cache[o.key];
    cache[o.key] = new Promise((res) => loader.load(o.file, (g) => {
      const m = g.scene; const box = new THREE.Box3().setFromObject(m); const sz = box.getSize(new THREE.Vector3());
      const s = 2 / Math.max(sz.x, sz.y, sz.z); m.scale.setScalar(s); m.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(m); const c = b2.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -b2.min.y, -c.z);
      const real = [], edges = [];
      m.traverse((n) => { if (n.isMesh) { real.push([n, n.material]); n.castShadow = true; n.receiveShadow = true; } });
      for (const [n] of real) {
        const e = new THREE.Mesh(n.geometry, hullMat); e.raycast = () => {};
        e.visible = false; n.add(e); edges.push(e);
      }
      const h = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).y;
      res({ m, real, edges, h });
    }, undefined, () => res(null)));
    return cache[o.key];
  }
  function applyMode() {
    if (!cur) return;
    const tech = mode === "tech";
    for (const [n, mat] of cur.real) n.material = tech ? paper : mat;
    for (const e of cur.edges) e.visible = tech;
    $$("#equipment .mode button").forEach((b) => { const on = b.dataset.m === mode; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
    $("#eqMode").textContent = tech ? "Tech vector / paper body, ink silhouette" : "Photoreal textured model, built from the field photograph";
  }
  async function show(i) {
    const o = OBJ[i];
    $$("#eqTabs [data-o]").forEach((b, k) => { const on = k === i; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    $("#eqCode").textContent = o.code; $("#eqName").textContent = o.name; $("#eqZh").textContent = o.zh; $("#eqDesc").textContent = o.desc;
    const ph = $("#eqPhoto"); ph.src = `assets/img/${o.photo}.jpg`; ph.alt = `${o.name}, field photograph`;
    $("#eqIdx").textContent = `${String(i + 1).padStart(2, "0")} / ${String(OBJ.length).padStart(2, "0")}`;
    wrap.classList.add("loading");
    const r = await load(o);
    if (OBJ[i] !== o || !r) { wrap.classList.remove("loading"); return; }
    if (cur) scene.remove(cur.m);
    cur = r; scene.add(r.m); applyMode();
    camera.position.set(2.6, 1.2 + r.h * 0.35, 3.2); controls.target.set(0, r.h * 0.45, 0); controls.update();
    wrap.classList.remove("loading");
  }
  $$("#eqTabs [data-o]").forEach((b, i) => {
    b.addEventListener("click", () => show(i));
    b.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const n = (i + (e.key === "ArrowRight" ? 1 : -1) + OBJ.length) % OBJ.length; $$("#eqTabs [data-o]")[n].focus(); show(n);
    });
  });
  $$("#equipment .mode button").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.m; applyMode(); }));

  function size() { const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(wrap); size();
  let vis = false;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !cur) show(0); }, { rootMargin: "200px" }).observe(wrap);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) controls.autoRotate = false;
  renderer.setAnimationLoop(() => { if (!vis) return; controls.update(); renderer.render(scene, camera); });
}
