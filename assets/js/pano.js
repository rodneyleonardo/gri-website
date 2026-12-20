// GRI / Building B2 photoreal tour: path-traced (Blender Cycles) 360° panoramas, one per zone.
// Rendered offline from the same B2 model as the real-time walk; this viewer only maps them on a sphere.
import * as THREE from "three";

const D = window.GRI_LAB_DATA;
const root = document.getElementById("panoViewer");
if (D && root) init();

function init() {
  const { ROOMS, HOTSPOTS } = D;
  // camera positions used for the renders (x, z), eye height 1.6 m
  const NODES = { L: [-28.5, 3.2], A: [-16, -5.6], B: [-4, -5.8], C: [9, -6.2], D: [-15, 6.2], E: [-2, 6.8], F: [10, 6.4], G: [20.5, 0] };
  const EYE = 1.6;
  const order = ROOMS.map((r) => r.id).filter((id) => NODES[id]);
  const $ = (s) => root.querySelector(s);
  const ui = { strip: $(".pano-strip"), hs: $(".pano-hs"), card: $(".lab-card"), load: $(".pano-load"), letter: $(".lab-room-letter"), zh: $(".pano-zh"), en: $(".pano-en"), code: $(".pano-code"), desc: $(".pano-desc") };

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  root.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.1, 200);
  camera.rotation.order = "YXZ";
  const geo = new THREE.SphereGeometry(50, 96, 64); geo.scale(-1, 1, 1);
  const mkSphere = () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false })); m.rotation.y = -Math.PI / 2; scene.add(m); return m; };
  const A = mkSphere(), B = mkSphere(); B.material.opacity = 0; B.renderOrder = 1;
  let front = A, back = B;

  const loader = new THREE.TextureLoader();
  const cache = {};
  const tex = (id) => cache[id] || (cache[id] = new Promise((res, rej) => loader.load(`assets/img/pano/${id}.jpg?v=v04`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.generateMipmaps = true; res(t); }, undefined, rej)));

  let yaw = 0, pitch = 0, fov = 72, cur = null, fade = null, idle = 0;
  const v = new THREE.Vector3();

  // room strip
  ui.strip.innerHTML = order.map((id) => { const r = ROOMS.find((x) => x.id === id); return `<button type="button" data-id="${id}" class="${r.hz ? "hz" : ""}"><b>${r.letter}</b><span>${r.en}</span></button>`; }).join("");
  ui.strip.addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) go(b.dataset.id); });

  async function go(id, first) {
    if (cur === id) return;
    const r = ROOMS.find((x) => x.id === id);
    ui.load.classList.add("on");
    let t; try { t = await tex(id); } catch (_) { ui.load.textContent = "Panorama unavailable"; return; }
    ui.load.classList.remove("on");
    cur = id;
    back.material.map = t; back.material.needsUpdate = true;
    fade = { t: first ? 1 : 0 };
    // face the zone's main feature (same look direction as the guided tour)
    const [nx, nz] = NODES[id];
    const look = (r.spawn && r.spawn.length > 2) ? null : null;
    const hs = HOTSPOTS.filter((h) => h.room === id);
    if (hs[0]) yaw = Math.atan2(-(hs[0].p[0] - nx), -(hs[0].p[2] - nz)); pitch = 0;
    ui.letter.textContent = r.letter; ui.zh.textContent = r.zh; ui.en.textContent = r.en; ui.code.textContent = r.code; ui.desc.textContent = r.desc;
    root.classList.toggle("hz", !!r.hz);
    [...ui.strip.children].forEach((b) => b.classList.toggle("on", b.dataset.id === id));
    buildHotspots(id);
    closeCard();
    // warm the neighbours
    const i = order.indexOf(id); [order[i + 1], order[i - 1]].forEach((n) => n && tex(n).catch(() => {}));
  }

  let marks = [];
  function buildHotspots(id) {
    const [nx, nz] = NODES[id];
    ui.hs.innerHTML = "";
    marks = HOTSPOTS.filter((h) => h.room === id).map((h, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "pano-dot" + (h.hz ? " hz" : "");
      el.innerHTML = `<i></i><span>${h.t}</span>`;
      el.addEventListener("click", () => openCard(h));
      ui.hs.appendChild(el);
      return { el, dir: new THREE.Vector3(h.p[0] - nx, h.p[1] - EYE, h.p[2] - nz).normalize() };
    });
  }

  const C = (s) => ui.card.querySelector(s);
  function openCard(h) {
    const r = ROOMS.find((x) => x.id === h.room);
    C(".pc-img").src = "assets/img/" + h.img; C(".pc-img").alt = h.t;
    C(".pc-code").textContent = `${r.letter} / ${r.en}`;
    C("h3").textContent = h.t; C(".lab-card-zh").textContent = h.zh; C("p").textContent = h.x;
    C(".spec").innerHTML = h.s.map(([k, val]) => `<tr><td>${k}</td><td>${val}</td></tr>`).join("");
    const a = C(".lab-card-link"); if (h.link) { a.hidden = false; a.href = h.link[0]; a.textContent = h.link[1] + " "; } else a.hidden = true;
    ui.card.classList.toggle("hz", !!h.hz); ui.card.classList.add("open"); ui.card.setAttribute("aria-hidden", "false");
  }
  function closeCard() { ui.card.classList.remove("open"); ui.card.setAttribute("aria-hidden", "true"); }
  C(".lab-card-x").addEventListener("click", closeCard);

  // look controls
  let drag = null;
  const cv = renderer.domElement;
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; cv.setPointerCapture(e.pointerId); idle = 0; root.classList.add("grab"); });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const k = (fov / 72) * 0.0042;
    yaw = drag.yaw + (e.clientX - drag.x) * k; pitch = Math.max(-1.35, Math.min(1.35, drag.pitch + (e.clientY - drag.y) * k)); idle = 0;
  });
  const end = () => { drag = null; root.classList.remove("grab"); };
  cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  cv.addEventListener("wheel", (e) => { e.preventDefault(); fov = Math.max(35, Math.min(95, fov + e.deltaY * 0.04)); idle = 0; }, { passive: false });
  root.addEventListener("keydown", (e) => {
    const i = order.indexOf(cur);
    if (e.key === "ArrowRight") yaw -= 0.12; else if (e.key === "ArrowLeft") yaw += 0.12;
    else if (e.key === "ArrowUp") pitch = Math.min(1.35, pitch + 0.1); else if (e.key === "ArrowDown") pitch = Math.max(-1.35, pitch - 0.1);
    else if (e.key === "]" || e.key === "n") go(order[(i + 1) % order.length]);
    else if (e.key === "[" || e.key === "p") go(order[(i - 1 + order.length) % order.length]);
    else if (e.key === "Escape") closeCard();
    else return;
    idle = 0; e.preventDefault();
  });
  root.querySelector("[data-pano=next]").addEventListener("click", () => { const i = order.indexOf(cur); go(order[(i + 1) % order.length]); });
  root.querySelector("[data-pano=prev]").addEventListener("click", () => { const i = order.indexOf(cur); go(order[(i - 1 + order.length) % order.length]); });
  root.querySelector("[data-pano=full]").addEventListener("click", () => { document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen && root.requestFullscreen(); });

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(root); resize();

  let visible = true, last = performance.now();
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(root);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!visible) return;
    idle += dt;
    if (!drag && idle > 4 && !reduce && !ui.card.classList.contains("open")) yaw -= dt * 0.035;
    if (fade) {
      fade.t = Math.min(1, fade.t + dt * 1.8);
      back.material.opacity = fade.t;
      if (fade.t >= 1) { front.material.opacity = 0; [front, back] = [back, front]; front.renderOrder = 0; back.renderOrder = 1; back.material.opacity = 0; fade = null; }
    }
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix();
    camera.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
    // project hotspots
    const w = root.clientWidth, h = root.clientHeight;
    for (const m of marks) {
      v.copy(m.dir).multiplyScalar(10).applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -0.5) { m.el.style.display = "none"; continue; }
      v.applyMatrix4(camera.projectionMatrix);
      if (Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { m.el.style.display = "none"; continue; }
      m.el.style.display = "";
      m.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
    }
  }
  requestAnimationFrame(frame);
  go(order[0], true);
  window.__griPano = { go, get yaw() { return yaw; }, set yaw(x) { yaw = x; }, get pitch() { return pitch; }, set pitch(x) { pitch = x; } };
}
