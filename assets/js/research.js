// GRI / 基因研究所. Research page: 3D DNA, 3D cell, studies (ideogram + heatmap), facility maps.
// Everything is procedural and fictional. three.js is loaded on demand through the page's import map,
// so the studies and maps still work if the 3D library cannot load.

const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const pad2 = (n) => String(n).padStart(2, "0");
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* =====================================================================
   GENE CATALOGUE (shared by DNA, studies, ideogram, heatmap)
   Loci are approximate GRCh38 positions, used as set dressing only.
   ===================================================================== */
const GENES = {
  MSTN:    { chr: "2",  mb: 190.9, band: "2q32.2",   zh: "肌肉生长抑制素", role: "Myostatin, the brake on muscle growth" },
  ACTN3:   { chr: "11", mb: 66.5,  band: "11q13.2",  zh: "α-辅肌动蛋白3", role: "Fast-twitch muscle fibre protein" },
  DMD:     { chr: "X",  mb: 31.1,  band: "Xp21.2",   zh: "抗肌萎缩蛋白", role: "Dystrophin, muscle membrane anchor" },
  FOXO3:   { chr: "6",  mb: 108.6, band: "6q21",     zh: "叉头框蛋白O3", role: "Longevity-linked transcription factor" },
  SIRT6:   { chr: "19", mb: 4.2,   band: "19p13.3",  zh: "去乙酰化酶6", role: "DNA repair and ageing regulator" },
  TERT:    { chr: "5",  mb: 1.25,  band: "5p15.33",  zh: "端粒酶逆转录酶", role: "Telomerase, chromosome end maintenance" },
  CCR5:    { chr: "3",  mb: 46.4,  band: "3p21.31",  zh: "趋化因子受体5", role: "Immune co-receptor, pathogen entry point" },
  BHLHE41: { chr: "12", mb: 26.1,  band: "12p12.1",  zh: "生物钟转录因子", role: "Circadian repressor (DEC2), short-sleep trait" },
  EPAS1:   { chr: "2",  mb: 46.3,  band: "2p21",     zh: "内皮PAS蛋白1", role: "Oxygen sensing, high-altitude adaptation" },
  HBB:     { chr: "11", mb: 5.2,   band: "11p15.4",  zh: "β-珠蛋白", role: "Haemoglobin beta chain" },
  APOE:    { chr: "19", mb: 44.9,  band: "19q13.32", zh: "载脂蛋白E", role: "Lipid transport, neural risk marker" },
  PCSK9:   { chr: "1",  mb: 55.0,  band: "1p32.3",   zh: "前蛋白转化酶9", role: "LDL receptor turnover, cholesterol" },
  LCT:     { chr: "2",  mb: 135.8, band: "2q21.3",   zh: "乳糖酶", role: "Lactase persistence" },
  LMNA:    { chr: "1",  mb: 156.1, band: "1q22",     zh: "核纤层蛋白A", role: "Nuclear envelope scaffold" },
  FTO:     { chr: "16", mb: 53.7,  band: "16q12.2",  zh: "脂肪量相关蛋白", role: "Energy balance and fat mass" },
  MC1R:    { chr: "16", mb: 89.9,  band: "16q24.3",  zh: "黑皮质素受体1", role: "Pigment switch, UV response" },
  OCA2:    { chr: "15", mb: 27.8,  band: "15q13.1",  zh: "眼皮肤白化蛋白2", role: "Melanin production, eye colour" },
  TP53:    { chr: "17", mb: 7.7,   band: "17p13.1",  zh: "肿瘤蛋白p53", role: "Guardian of the genome" },
  BRCA1:   { chr: "17", mb: 43.1,  band: "17q21.31", zh: "乳腺癌易感基因1", role: "Homologous-recombination repair" },
  HTT:     { chr: "4",  mb: 3.1,   band: "4p16.3",   zh: "亨廷顿蛋白", role: "Huntingtin, neural development" },
  IFITM3:  { chr: "11", mb: 0.32,  band: "11p15.5",  zh: "干扰素诱导跨膜蛋白3", role: "Antiviral membrane restriction" },
};

const STUDIES = [
  { id: "GRI-ST-26-001", t: "Sleeve muscle density: MSTN knockout", zh: "肌肉密度增强", d: "D", n: 412, ph: 2, st: "Recruiting", g: ["MSTN", "ACTN3", "DMD"] },
  { id: "GRI-ST-26-002", t: "FOXO3 longevity variant in aged organoids", zh: "长寿基因变体", d: "B", n: 1280, ph: 0, st: "Active", g: ["FOXO3", "SIRT6", "TERT"] },
  { id: "GRI-ST-26-003", t: "CCR5-Δ32 pathogen resistance challenge", zh: "病原体抗性挑战", d: "E", n: 96, ph: 1, st: "Containment hold", g: ["CCR5"] },
  { id: "GRI-ST-26-004", t: "Short-sleep DEC2 P384R sleeve line", zh: "短睡眠品系", d: "D", n: 238, ph: 1, st: "Active", g: ["BHLHE41"] },
  { id: "GRI-ST-26-005", t: "High-altitude oxygen efficiency", zh: "高原氧利用效率", d: "D", n: 610, ph: 2, st: "Recruiting", g: ["EPAS1", "HBB"] },
  { id: "GRI-ST-26-006", t: "Whole-genome atlas of 30,000 donors", zh: "三万人全基因组图谱", d: "A", n: 30000, ph: -1, st: "Active", g: ["APOE", "PCSK9", "LCT"] },
  { id: "GRI-ST-26-007", t: "Cryo-recovery viability after ten years", zh: "十年冷冻复苏活性", d: "C", n: 18400, ph: -1, st: "Analysis", g: ["TERT", "LMNA"] },
  { id: "GRI-ST-26-008", t: "Cardiometabolic reset: PCSK9 base edit", zh: "心血管代谢重置", d: "D", n: 1040, ph: 3, st: "Active", g: ["PCSK9", "APOE", "FTO"] },
  { id: "GRI-ST-26-009", t: "Pigment and UV tolerance panel", zh: "色素与紫外耐受", d: "B", n: 322, ph: 0, st: "Analysis", g: ["MC1R", "OCA2"] },
  { id: "GRI-ST-26-010", t: "Digital-twin edit prediction benchmark", zh: "数字孪生编辑预测", d: "F", n: 31402, ph: -1, st: "Active", g: ["TP53", "BRCA1"] },
  { id: "GRI-ST-26-011", t: "Neural organoid HTT silencing", zh: "神经类器官沉默", d: "B", n: 148, ph: 0, st: "Paused", g: ["HTT"] },
  { id: "GRI-ST-26-012", t: "Airborne pathogen response, BSL-3 cohort", zh: "气溶胶病原体应答", d: "E", n: 64, ph: 1, st: "Containment hold", g: ["IFITM3", "CCR5"] },
];
const PHASE = { "-1": "Observational", 0: "Pre-clinical", 1: "Phase I", 2: "Phase II", 3: "Phase III" };

/* =====================================================================
   STUDIES TABLE
   ===================================================================== */
const studyBus = new EventTarget();
let currentStudy = null;
function selectStudy(s) { currentStudy = s; studyBus.dispatchEvent(new Event("change")); }

function initStudyTable() {
  const tb = $("#studyTable tbody");
  if (!tb) return;
  tb.innerHTML = STUDIES.map((s, i) => {
    const filled = s.ph < 0 ? 0 : s.ph + 1;
    const bar = s.ph < 0 ? "" : `<span class="phasebar">${[0, 1, 2, 3].map((k) => `<i class="${k < filled ? "f" : ""}"></i>`).join("")}</span>`;
    const chip = s.st === "Containment hold" ? `<span class="chip hz">${s.st}</span>`
      : s.st === "Recruiting" || s.st === "Active" ? `<span class="chip dot">${s.st}</span>` : `<span class="chip">${s.st}</span>`;
    return `<tr data-i="${i}" tabindex="0" aria-label="${esc(s.id)}">
      <td class="no">${pad2(i + 1)}</td>
      <td class="id">${s.id}</td>
      <td class="title">${esc(s.t)}<span class="zh">${s.zh}</span></td>
      <td>${s.d}</td>
      <td class="n">${s.n.toLocaleString("en-US")}</td>
      <td class="phase">${bar}${PHASE[s.ph]}</td>
      <td>${chip}</td>
      <td class="muted">${s.g.join(" · ")}</td></tr>`;
  }).join("");
  const pick = (tr) => { const s = STUDIES[+tr.dataset.i]; selectStudy(currentStudy === s ? null : s); };
  tb.addEventListener("click", (e) => { const tr = e.target.closest("tr"); if (tr) pick(tr); });
  tb.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { const tr = e.target.closest("tr"); if (tr) { e.preventDefault(); pick(tr); } } });
  studyBus.addEventListener("change", () => {
    $$("tr", tb).forEach((tr) => { const on = STUDIES[+tr.dataset.i] === currentStudy; tr.classList.toggle("on", on); tr.setAttribute("aria-selected", on); });
  });
}

/* =====================================================================
   CHROMOSOME IDEOGRAM (SVG)
   ===================================================================== */
const CHR = [
  ["1", 248.9, 123.4], ["2", 242.2, 93.9], ["3", 198.3, 90.9], ["4", 190.2, 50.0], ["5", 181.5, 48.8], ["6", 170.8, 59.8],
  ["7", 159.3, 60.1], ["8", 145.1, 45.2], ["9", 138.4, 43.0], ["10", 133.8, 39.8], ["11", 135.1, 53.4], ["12", 133.3, 35.5],
  ["13", 114.4, 17.7], ["14", 107.0, 17.2], ["15", 102.0, 19.0], ["16", 90.3, 36.8], ["17", 83.3, 25.1], ["18", 80.4, 18.5],
  ["19", 58.6, 26.2], ["20", 64.4, 28.1], ["21", 46.7, 12.0], ["22", 50.8, 15.0], ["X", 156.0, 60.6], ["Y", 57.2, 10.4],
];
function initIdeogram() {
  const host = $("#ideo");
  if (!host) return;
  const W = 720, COLW = 60, CW = 13, TOP = 8, SCALE = 0.76;
  const ROW2Y = TOP + 249 * SCALE + 46;
  const H = ROW2Y + 160 * SCALE + 30;
  const rnd = mulberry32(2026);
  const shades = ["#FAFAFA", "#E4E4E4", "#C9CBCF", "#9AA0A8", "#6B7078", "#11171E"];
  let defs = "", body = "";
  CHR.forEach(([name, len, cen], ci) => {
    const row = ci < 12 ? 0 : 1, col = ci % 12;
    const x = col * COLW + 8, y0 = row ? ROW2Y : TOP;
    const L = len * SCALE, C = cen * SCALE, r = CW / 2;
    defs += `<clipPath id="cc${ci}"><rect x="${x}" y="${y0}" width="${CW}" height="${C - 1.5}" rx="${r}"/><rect x="${x}" y="${y0 + C + 1.5}" width="${CW}" height="${L - C - 1.5}" rx="${r}"/></clipPath>`;
    let bands = "", pos = 0, k = 0;
    while (pos < len) {
      const bl = 2.5 + rnd() * 7.5;
      const sh = k % 2 === 0 ? shades[Math.floor(rnd() * 2)] : shades[2 + Math.floor(rnd() * 4)];
      bands += `<rect x="${x}" y="${(y0 + pos * SCALE).toFixed(1)}" width="${CW}" height="${(bl * SCALE + 0.4).toFixed(1)}" fill="${sh}"/>`;
      pos += bl; k++;
    }
    const loci = Object.entries(GENES).filter(([, g]) => g.chr === name).sort((a, b) => a[1].mb - b[1].mb);
    let lastY = -99, lociSvg = "";
    loci.forEach(([gname, g]) => {
      const ly = y0 + g.mb * SCALE, ty = Math.max(ly, lastY + 10);
      lastY = ty;
      lociSvg += `<g class="locus" data-g="${gname}">
        <rect x="${x - 2}" y="${ly - 1.5}" width="${CW + 4}" height="3" rx="1" fill="#F2C230" stroke="#11171E" stroke-width=".5"/>
        <path d="M${x + CW + 2} ${ly} L${x + CW + 6} ${ty} L${x + CW + 9} ${ty}" fill="none" stroke="#11171E" stroke-width=".6"/>
        <text x="${x + CW + 10}" y="${ty + 3}" style="font-family:var(--mono);font-size:8px;fill:#11171E">${gname}</text></g>`;
    });
    body += `<g class="chr" data-c="${name}" tabindex="0" role="button" aria-label="Chromosome ${name}">
      <rect x="${x - 6}" y="${y0 - 4}" width="${COLW - 4}" height="${L + 26}" fill="transparent"/>
      <g clip-path="url(#cc${ci})">${bands}</g>
      <rect class="outline" x="${x}" y="${y0}" width="${CW}" height="${C - 1.5}" rx="${r}" fill="none" stroke="#9AA0A8" stroke-width="1"/>
      <rect class="outline" x="${x}" y="${y0 + C + 1.5}" width="${CW}" height="${L - C - 1.5}" rx="${r}" fill="none" stroke="#9AA0A8" stroke-width="1"/>
      <text x="${x + CW / 2}" y="${y0 + L + 16}" text-anchor="middle">${name}</text>${lociSvg}</g>`;
  });
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Human chromosome ideogram with GRI target loci"><defs>${defs}</defs>${body}</svg>`;

  const detail = $("#ideoDetail"), title = $("#ideoTitle");
  let curChr = null;
  const studiesFor = (g) => STUDIES.filter((s) => s.g.includes(g)).map((s) => "ST-" + s.id.slice(-3));
  const geneLi = (n) => `<li><span><b style="font-weight:500">${n}</b> <span class="zh muted">${GENES[n].zh}</span><br><span class="muted">${GENES[n].role}</span></span><span style="text-align:right">${GENES[n].band}<br><span class="muted">${studiesFor(n).join(", ")}</span></span></li>`;
  function render() {
    const s = currentStudy;
    $$(".locus", host).forEach((el) => el.classList.toggle("dim", !!s && !s.g.includes(el.dataset.g)));
    $$(".chr", host).forEach((el) => el.classList.toggle("on", el.dataset.c === curChr));
    if (curChr) {
      const c = CHR.find((c) => c[0] === curChr);
      const gs = Object.keys(GENES).filter((n) => GENES[n].chr === curChr);
      title.textContent = `Chromosome ${curChr}`;
      detail.innerHTML = `<div class="c5"><table class="spec"><tr><td>Length</td><td>${c[1]} Mb</td></tr><tr><td>Centromere</td><td>${c[2]} Mb</td></tr><tr><td>Arm ratio p:q</td><td>${(c[2] / (c[1] - c[2])).toFixed(2)}</td></tr><tr><td>GRI targets</td><td>${pad2(gs.length)}</td></tr></table></div>
        <div class="c7"><ul>${gs.length ? gs.map(geneLi).join("") : `<li class="muted">No GRI target on this chromosome.</li>`}</ul></div>`;
    } else if (s) {
      title.textContent = `${s.id} · ${s.g.length} target${s.g.length > 1 ? "s" : ""}`;
      detail.innerHTML = `<div class="c5"><table class="spec"><tr><td>Study</td><td>${esc(s.t)}</td></tr><tr><td>Department</td><td>${s.d}</td></tr><tr><td>Phase</td><td>${PHASE[s.ph]}</td></tr><tr><td>Subjects</td><td>${s.n.toLocaleString("en-US")}</td></tr></table></div>
        <div class="c7"><ul>${s.g.map(geneLi).join("")}</ul></div>`;
    } else {
      title.textContent = "All target loci";
      detail.innerHTML = `<div class="c5"><table class="spec"><tr><td>Genes</td><td>${Object.keys(GENES).length} under study</td></tr><tr><td>Chromosomes</td><td>${new Set(Object.values(GENES).map((g) => g.chr)).size} of 24</td></tr><tr><td>Reference</td><td>GRI-REF-26 (concept)</td></tr></table></div>
        <div class="c7"><p class="rs-body" style="margin:0">Click a chromosome for its detail, or a study row above to filter the loci.</p></div>`;
    }
  }
  const toggle = (g) => { curChr = curChr === g.dataset.c ? null : g.dataset.c; render(); };
  host.addEventListener("click", (e) => { const g = e.target.closest(".chr"); if (g) toggle(g); });
  host.addEventListener("keydown", (e) => { const g = e.target.closest(".chr"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); toggle(g); } });
  $("#ideoAll").addEventListener("click", () => { curChr = null; selectStudy(null); });
  studyBus.addEventListener("change", () => { curChr = null; render(); });
  render();
}

/* =====================================================================
   EXPRESSION HEATMAP (canvas)
   ===================================================================== */
function initHeatmap() {
  const wrap = $("#heat");
  if (!wrap) return;
  const cv = $("canvas", wrap), tip = $("#heatTip"), ctx = cv.getContext("2d");
  const genes = ["MSTN", "ACTN3", "DMD", "FOXO3", "SIRT6", "TERT", "CCR5", "BHLHE41", "EPAS1", "HBB", "APOE", "PCSK9", "FTO", "MC1R", "HTT", "TP53"];
  const tissues = ["Muscle", "Liver", "Neural", "Dermal"];
  const rnd = mulberry32(31402);
  const affinity = {
    MSTN: [1, .2, .1, .2], ACTN3: [.95, .1, .15, .1], DMD: [.9, .2, .5, .2], FOXO3: [.5, .6, .6, .5], SIRT6: [.5, .55, .6, .5],
    TERT: [.15, .2, .3, .45], CCR5: [.2, .35, .25, .3], BHLHE41: [.4, .3, .9, .3], EPAS1: [.6, .5, .4, .4], HBB: [.25, .6, .2, .2],
    APOE: [.2, 1, .7, .2], PCSK9: [.1, .95, .1, .1], FTO: [.5, .6, .7, .4], MC1R: [.05, .1, .2, .95], HTT: [.3, .3, .9, .3], TP53: [.55, .6, .5, .6],
  };
  const edit = { MSTN: [0, -5.5], FOXO3: [-1, 2.4], PCSK9: [1, -6], BHLHE41: [2, -3], MC1R: [3, 2.8], HTT: [2, -4.2], EPAS1: [0, 2.2], CCR5: [-1, -3.4], TERT: [-1, 1.6] };
  const data = genes.map((g) => tissues.flatMap((_, ti) => Array.from({ length: 6 }, (_, si) => {
    let v = 1.2 + affinity[g][ti] * 8.5 + (rnd() - 0.5) * 1.4;
    const e = edit[g];
    if (e && si >= 3 && (e[0] === -1 || e[0] === ti)) v += e[1] * (0.8 + rnd() * 0.3);
    return clamp(v, 0, 12);
  })));
  const stops = [[0, [250, 250, 250]], [0.35, [201, 203, 207]], [0.7, [107, 112, 120]], [1, [17, 23, 30]]];
  const col = (v) => {
    const t = clamp(v / 12, 0, 1);
    let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const [t0, c0] = stops[i], [t1, c1] = stops[i + 1], k = (t - t0) / (t1 - t0);
    return `rgb(${c0.map((c, j) => Math.round(lerp(c, c1[j], k))).join(",")})`;
  };
  const ML = 66, MT = 38, MB = 4, F = "'IBM Plex Mono', ui-monospace, monospace";
  let geo = null, hover = null;
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); };
  function draw() {
    const w = wrap.clientWidth;
    if (!w) return;
    const cw = (w - ML) / 24, ch = clamp(cw * 0.9, 14, 22), h = MT + ch * genes.length + MB;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    geo = { cw, ch, w, h };
    const sel = currentStudy ? currentStudy.g : [];
    ctx.textBaseline = "middle";
    tissues.forEach((en, ti) => {
      const x = ML + ti * 6 * cw;
      ctx.fillStyle = "#11171E"; ctx.textAlign = "left"; ctx.font = `400 10px ${F}`;
      ctx.fillText(`${pad2(ti + 1)} ${en.toUpperCase()}`, x + 1, 8);
      ctx.fillRect(x + 1, 16, 6 * cw - 4, 1);
      ctx.fillStyle = "#8D9198"; ctx.font = `400 9px ${F}`;
      ctx.fillText("BASE", x + 1, 27); ctx.fillText("EDIT", x + 3 * cw + 1, 27);
    });
    genes.forEach((g, gi) => {
      const y = MT + gi * ch, on = sel.includes(g);
      ctx.fillStyle = on ? "#11171E" : "#6B7078"; ctx.font = `${on ? 500 : 400} 10px ${F}`; ctx.textAlign = "right";
      ctx.fillText(g, ML - 12, y + ch / 2);
      if (on) { ctx.fillStyle = "#F2C230"; ctx.fillRect(ML - 7, y + 3, 3, ch - 6); }
      data[gi].forEach((v, si) => { ctx.fillStyle = col(v); rr(ML + si * cw + 1, y + 1, cw - 2, ch - 2, 2); ctx.fill(); });
      if (on) { ctx.strokeStyle = "#F2C230"; ctx.lineWidth = 2; rr(ML, y, cw * 24, ch, 3); ctx.stroke(); }
    });
    if (hover) {
      const [gi, si] = hover;
      ctx.strokeStyle = "#11171E"; ctx.lineWidth = 1.5; rr(ML + si * cw + 0.5, MT + gi * ch + 0.5, cw - 1, ch - 1, 2); ctx.stroke();
    }
  }
  function move(e) {
    if (!geo) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const si = Math.floor((x - ML) / geo.cw), gi = Math.floor((y - MT) / geo.ch);
    if (si < 0 || si > 23 || gi < 0 || gi >= genes.length) { leave(); return; }
    hover = [gi, si];
    const ti = Math.floor(si / 6), g = genes[gi];
    tip.innerHTML = `${g} <span class="zh">${GENES[g].zh}</span><br>${tissues[ti]} ${tissues[ti][0]}${(si % 6) + 1} · ${si % 6 >= 3 ? "edited" : "baseline"} · ${data[gi][si].toFixed(2)} log₂ TPM`;
    tip.style.left = clamp(ML + si * geo.cw + geo.cw / 2, 100, geo.w - 100) + "px";
    tip.style.top = MT + gi * geo.ch + "px";
    tip.classList.add("show");
    draw();
  }
  function leave() { if (!hover) return; hover = null; tip.classList.remove("show"); draw(); }
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerdown", move);
  cv.addEventListener("pointerleave", leave);
  new ResizeObserver(draw).observe(wrap);
  studyBus.addEventListener("change", draw);
  if (document.fonts) document.fonts.ready.then(draw);
}

/* =====================================================================
   GLOBAL FACILITIES MAP (d3-geo + topojson, dot matrix)
   ===================================================================== */
const SITES = [
  { code: "SHA", name: "Shanghai HQ", zh: "上海总部", lat: 31.23, lon: 121.47, role: "Campus 01. All six departments; director's office in B2.", depts: "A–F", staff: 2140, bsl3: true, hq: true, since: 2018, lab: [9, -9, "start"] },
  { code: "PEK", name: "Beijing", zh: "北京", lat: 39.9, lon: 116.4, role: "Gene Editing Annex. Prime-editor design and in-silico screening.", depts: "D", staff: 310, since: 2021, lab: [-8, -6, "end"] },
  { code: "SZX", name: "Shenzhen", zh: "深圳", lat: 22.54, lon: 114.06, role: "Sequencing Foundry. 60 % of all GRI reads come from here.", depts: "A", staff: 380, since: 2019, lab: [8, 13, "start"] },
  { code: "CTU", name: "Chengdu", zh: "成都", lat: 30.57, lon: 104.07, role: "Biobank South. Seismic-isolated cryo vaults, 1.6 M aliquots.", depts: "C", staff: 120, since: 2022, lab: [-8, 4, "end"] },
  { code: "SIN", name: "Singapore", zh: "新加坡", lat: 1.35, lon: 103.82, role: "Tropical Pathogen Suite. Sleeve challenge against equatorial strains.", depts: "E", staff: 140, bsl3: true, since: 2023, lab: [-9, 14, "end"] },
  { code: "DXB", name: "Dubai", zh: "迪拜", lat: 25.2, lon: 55.27, role: "Desert Adaptation Station. Heat and hydration tolerance trials.", depts: "B", staff: 90, since: 2024, lab: [0, 18, "middle"] },
  { code: "BSL", name: "Basel", zh: "巴塞尔", lat: 47.56, lon: 7.59, role: "European Data Centre. Digital-twin replica, 3.1 PB.", depts: "F", staff: 160, since: 2022, lab: [6, 16, "start"] },
  { code: "KEF", name: "Reykjavík", zh: "雷克雅未克", lat: 64.15, lon: -21.94, role: "Arctic Cold Store. Geothermal-powered deep archive.", depts: "C", staff: 45, since: 2023, lab: [0, -10, "middle"] },
  { code: "BOS", name: "Boston", zh: "波士顿", lat: 42.36, lon: -71.06, role: "Cell Culture West with a BSL-3 annex. Organoid scale-up.", depts: "B · E", staff: 260, bsl3: true, since: 2021, lab: [-9, -9, "end"] },
  { code: "GRU", name: "São Paulo", zh: "圣保罗", lat: -23.55, lon: -46.63, role: "Biodiversity Sampling Station. Field sequencing, Atlantic forest.", depts: "A", staff: 70, since: 2024, lab: [9, 4, "start"] },
];
async function initWorldMap() {
  const host = $("#world");
  if (!host) return;
  const W = 1000, LATN = 78, LATS = -58, H = Math.round((W * (LATN - LATS)) / 360);
  const proj = (lon, lat) => [((lon + 180) / 360) * W, ((LATN - lat) / (LATN - LATS)) * H];
  const STEP = 6.5, R = 1.5;
  let land = null, failed = false;
  try {
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 12000));
    const [d3, topo, world] = await Promise.race([Promise.all([
      import("https://cdn.jsdelivr.net/npm/d3@7/+esm"),
      import("https://cdn.jsdelivr.net/npm/topojson-client@3/+esm"),
      fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    ]), timeout]);
    const feat = topo.feature(world, world.objects.land);
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const cx = c.getContext("2d", { willReadFrequently: true });
    const p = d3.geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, (H * LATN) / (LATN - LATS)]);
    cx.fillStyle = "#000"; cx.beginPath(); d3.geoPath(p, cx)(feat); cx.fill();
    land = cx.getImageData(0, 0, W, H).data;
  } catch (err) {
    failed = true;
  }
  let dots = "";
  if (land) for (let y = STEP / 2; y < H; y += STEP) for (let x = STEP / 2; x < W; x += STEP) {
    if (land[(Math.round(y) * W + Math.round(x)) * 4 + 3] > 120) dots += `M${(x - R).toFixed(1)} ${y.toFixed(1)}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0`;
  }
  let grid = "";
  if (failed) {
    for (let lon = -180; lon <= 180; lon += 30) { const [x] = proj(lon, 0); grid += `M${x} 0V${H}`; }
    for (let lat = -45; lat <= 75; lat += 15) { const [, y] = proj(0, lat); grid += `M0 ${y}H${W}`; }
  }
  const [hx, hy] = proj(SITES[0].lon, SITES[0].lat);
  const routes = SITES.slice(1).map((s) => {
    const [x, y] = proj(s.lon, s.lat), mx = (hx + x) / 2, my = (hy + y) / 2, d = Math.hypot(x - hx, y - hy);
    return `<path class="route" data-code="${s.code}" d="M${hx.toFixed(1)} ${hy.toFixed(1)} Q${mx.toFixed(1)} ${(my - d * 0.28).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}"/>`;
  }).join("");
  const sites = SITES.map((s) => {
    const [x, y] = proj(s.lon, s.lat);
    return `<g class="site ${s.hq ? "hq" : ""} ${s.bsl3 ? "b3" : ""}" data-code="${s.code}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" tabindex="0" role="button" aria-label="${s.name}">
      <circle r="16" fill="transparent"/>${s.bsl3 ? `<circle class="ring" r="9"/>` : ""}<circle class="core" r="${s.hq ? 5.5 : 4}"/>
      <text x="${s.lab[0]}" y="${s.lab[1]}" text-anchor="${s.lab[2]}">${s.code}${s.hq ? " / HQ" : ""}</text></g>`;
  }).join("");
  $(".loading", host).remove();
  host.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dot-matrix world map of GRI research sites">
    ${failed ? `<path d="${grid}" stroke="#C9CBCF" stroke-width=".6" fill="none"/>` : `<path class="dots" d="${dots}"/>`}${routes}${sites}</svg>`);
  if (failed) host.insertAdjacentHTML("beforeend", `<div class="note label">Map data offline · sites shown on a lat/long grid</div>`);

  const card = $("#siteCard"), svg = $("svg", host), list = $("#siteList");
  list.innerHTML = SITES.map((s, i) => `<button data-code="${s.code}"><i>${pad2(i + 1)}</i><span><b>${s.code} · ${s.name}</b><br><span class="zh">${s.zh}</span> · Dept ${s.depts}</span></button>`).join("");
  let pinned = null;
  function show(code) {
    const s = SITES.find((x) => x.code === code);
    $$(".site", svg).forEach((g) => g.classList.toggle("on", g.dataset.code === code));
    $$(".route", svg).forEach((p) => p.classList.toggle("hl", p.dataset.code === code));
    $$("button", list).forEach((b) => b.classList.toggle("on", b.dataset.code === code));
    if (!s) { card.classList.remove("show"); return; }
    const [x, y] = proj(s.lon, s.lat), k = svg.clientWidth / W;
    card.innerHTML = `<div class="label">${pad2(SITES.indexOf(s) + 1)} / GRI-${s.code}-${String(s.since).slice(2)}${s.bsl3 ? ` <span class="chip hz" style="margin-left:4px">BSL-3</span>` : ""}</div>
      <h4>${s.name}</h4><div class="zh">${s.zh}</div><p>${s.role}</p>
      <table class="spec"><tr><td>Depts</td><td>${s.depts}</td></tr><tr><td>Staff</td><td>${s.staff.toLocaleString("en-US")}</td></tr><tr><td>Lat / Long</td><td>${s.lat.toFixed(2)}, ${s.lon.toFixed(2)}</td></tr><tr><td>Opened</td><td>${s.since}</td></tr></table>`;
    const cw = 260, px = x * k, py = y * k;
    let left = px + 18;
    if (left + cw > host.clientWidth - 10) left = px - cw - 18;
    const top = clamp(py - 40, 10, Math.max(10, host.clientHeight - card.offsetHeight - 10));
    card.style.left = Math.max(10, left) + "px"; card.style.top = top + "px";
    card.classList.add("show");
  }
  const over = (e) => { const g = e.target.closest("[data-code]"); if (g && !pinned) show(g.dataset.code); };
  const out = (e) => { if (!pinned && !e.relatedTarget?.closest?.("[data-code]")) show(null); };
  [svg, list].forEach((n) => { n.addEventListener("pointerover", over); n.addEventListener("pointerout", out); });
  const click = (e) => {
    const g = e.target.closest("[data-code]");
    if (!g) { pinned = null; show(null); return; }
    pinned = pinned === g.dataset.code ? null : g.dataset.code;
    show(pinned || (e.pointerType === "mouse" ? g.dataset.code : null));
  };
  svg.addEventListener("click", click); list.addEventListener("click", click);
  svg.addEventListener("keydown", (e) => { if (e.key === "Enter") click(e); });
  window.addEventListener("resize", () => { if (pinned) show(pinned); });
}

/* =====================================================================
   CAMPUS SITE PLAN (SVG)
   ===================================================================== */
const BUILDINGS = {
  A: { name: "Gene Sequencing", zh: "基因测序", code: "GRI-A-0114", fn: "Long-read and short-read sequencing halls, sample prep, library QC.", floors: 4, area: "14,200 m²", staff: 420, access: "Level 2 · badge", img: "pipette-sample-sm.jpg" },
  B: { name: "Cell Culture", zh: "细胞培养", code: "GRI-B-0031", fn: "1,480 incubators, organoid suites and the director's office in B2.", floors: 3, area: "11,800 m²", staff: 360, access: "Level 2 · badge + gown", img: "cell-culture-building-sm.jpg" },
  C: { name: "Biobank", zh: "生物样本库", code: "GRI-C-0001", fn: "Cryo pods at −196 °C. Courier intake on the east face, freight dock to the south.", floors: 1, area: "6,400 m²", staff: 85, access: "Level 3 · biometric", img: "biobank-building-night-sm.jpg" },
  D: { name: "Gene Editing", zh: "基因编辑", code: "GRI-D-0217", fn: "Editor design, organoid validation and sleeve line writing.", floors: 5, area: "16,900 m²", staff: 510, access: "Level 3 · badge + PIN", img: "v2/researcher-cleanroom-sm.jpg" },
  E: { name: "BSL-3 Containment", zh: "生物安全三级实验室", code: "GRI-E-0003", fn: "Negative-pressure suites, airlock corridor, effluent decontamination. Yellow perimeter, no unescorted entry.", floors: 2, area: "3,900 m²", staff: 64, access: "Level 4 · 2-person rule", img: "researcher-hazard-yellow-sm.jpg", hz: true },
  F: { name: "Data Centre", zh: "数据中心", code: "GRI-F-0042", fn: "9.4 PB genome store and digital-twin compute. Liquid-cooled, 2N power.", floors: 2, area: "7,200 m²", staff: 95, access: "Level 3 · badge + PIN", img: "v2/tablet-biobank-sm.jpg" },
  dock: { name: "Truck Dock", zh: "冷链货运码头", code: "GRI-T-01", fn: "Two cryo-freight bays serving the Biobank and the BSL-3 waste stream. 24 h, escorted.", floors: "—", area: "2 bays", staff: 12, access: "Fleet only", img: "truck-hero-sm.jpg" },
  hub: { name: "Courier Hub", zh: "快递中心", code: "GRI-K-02", fn: "Bike and motorbike couriers. Cold bags are charged, logged and sealed here.", floors: 1, area: "900 m²", staff: 38, access: "Level 1", img: "bike-ride-campus-sm.jpg" },
  gate: { name: "Main Gate + Pylon", zh: "主入口", code: "GRI-G-01", fn: "Visitor screening and the illuminated campus pylon.", floors: "—", area: "—", staff: 8, access: "Public forecourt", img: "campus-pylon-sm.jpg" },
};
function initCampus() {
  const host = $("#campus");
  if (!host) return;
  const b = (k, x, y, w, h, rx = 8, small = false) => `<g class="bld" data-k="${k}" tabindex="0" role="button" aria-label="Building ${k}, ${BUILDINGS[k].name}">
    <rect class="b" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>
    <text class="L" x="${x + 14}" y="${y + 40}">${k}</text>
    ${small ? "" : `<text class="n" x="${x + 14}" y="${y + h - 28}">${BUILDINGS[k].name}</text><text class="z" x="${x + 14}" y="${y + h - 12}">${BUILDINGS[k].zh}</text>`}</g>`;
  const bikePath = "M130 470 L130 272 Q130 262 140 262 L475 262 Q485 262 485 252 L485 125 L485 470";
  const motoPath = "M110 470 L110 520 L30 520 L30 30";
  const truckPath = "M800 445 L734 445";
  host.innerHTML = `<svg viewBox="0 0 800 560" role="img" aria-label="GRI Campus 01 site plan">
    <defs><pattern id="hzp" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="#F2C230"/><rect x="6" width="6" height="12" fill="#11171E"/></pattern></defs>
    ${Array.from({ length: 11 }, (_, i) => `<line x1="${i * 80}" y1="0" x2="${i * 80}" y2="560" stroke="#11171E" stroke-opacity=".05"/>`).join("")}
    <rect x="20" y="20" width="760" height="520" rx="24" fill="none" stroke="#9AA0A8" stroke-dasharray="3 6"/>
    <path class="road" d="M30 470 H770 M100 470 V40 M470 470 V40 M770 445 H734"/>
    <path class="route-truck" d="${truckPath}"/>
    ${b("A", 150, 60, 190, 160)}
    ${b("B", 500, 50, 170, 150, 60)}
    ${b("D", 150, 300, 190, 130)}
    ${b("F", 30, 300, 55, 130, 6, true)}
    <g class="bld" data-k="E" tabindex="0" role="button" aria-label="Building E, BSL-3 Containment">
      <rect x="352" y="292" width="106" height="146" rx="12" fill="url(#hzp)"/>
      <rect class="b" x="360" y="300" width="90" height="130" rx="8"/>
      <text class="L" x="374" y="340">E</text><text class="n" x="374" y="398">BSL-3</text><text class="z" x="374" y="414">三级</text></g>
    <g class="bld" data-k="C" tabindex="0" role="button" aria-label="Building C, Biobank">
      <rect class="b" x="500" y="300" width="240" height="120" rx="10"/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${600 + i * 26}" y="318" width="20" height="40" rx="7" fill="#E4E4E4" stroke="#11171E" stroke-width=".6"/>`).join("")}
      <text class="L" x="514" y="340">C</text><text class="n" x="514" y="390">Biobank</text><text class="z" x="514" y="406">生物样本库</text></g>
    <g class="bld poi" data-k="dock" tabindex="0" role="button" aria-label="Truck dock"><rect class="b" x="660" y="432" width="70" height="26" rx="4"/><text class="n" x="670" y="449" style="fill:#11171E">DOCK</text></g>
    <g class="bld poi" data-k="hub" tabindex="0" role="button" aria-label="Courier hub"><rect class="b" x="118" y="486" width="64" height="34" rx="6"/><text class="n" x="132" y="507" style="fill:#11171E">HUB</text></g>
    <g class="poi" data-k="gate" tabindex="0" role="button" aria-label="Main gate and pylon"><circle cx="470" cy="520" r="8" fill="#11171E"/><rect x="467" y="492" width="6" height="20" rx="2" fill="#11171E"/><text class="lbl" x="484" y="524">Main gate · pylon</text></g>
    <text class="lbl" x="40" y="14">North gate · express</text>
    <text class="lbl" x="790" y="434" text-anchor="end">Freight in</text>
    <path class="route-bike" d="${bikePath}"/>
    <path class="route-moto" d="${motoPath}"/>
    ${REDUCED ? "" : `<circle r="4" fill="#11171E"><animateMotion dur="18s" repeatCount="indefinite" path="${bikePath}"/></circle>
    <circle r="4" fill="#6B7078"><animateMotion dur="8s" repeatCount="indefinite" path="${motoPath}"/></circle>
    <rect x="-9" y="-5" width="18" height="10" rx="2" fill="#11171E"><animateMotion dur="10s" repeatCount="indefinite" rotate="auto" path="${truckPath}"/></rect>`}
    <g transform="translate(748 64)"><circle r="15" fill="none" stroke="#11171E"/><path d="M0 -9 L4.5 6 L0 3 L-4.5 6 Z" fill="#11171E"/><text y="-21" text-anchor="middle" class="lbl" style="fill:#11171E">N</text></g>
  </svg>`;
  const panel = $("#campusPanel"), svg = $("svg", host);
  let pinned = null;
  function show(k) {
    $$("[data-k]", svg).forEach((g) => g.classList.toggle("on", g.dataset.k === k));
    const d = BUILDINGS[k];
    if (!d) { panel.innerHTML = `<div class="label">Building</div><p class="empty">Hover or tap a building, the truck dock or the courier hub.</p>`; return; }
    panel.innerHTML = `<div class="label">${d.code}${d.hz ? ` <span class="chip hz" style="margin-left:4px">BSL-3</span>` : ""}</div>
      <div class="photo"><img src="assets/img/${d.img}" alt=""></div>
      <h3>${k.length === 1 ? k + " / " : ""}${d.name}</h3><div class="zh-name">${d.zh}</div><p>${d.fn}</p>
      <table class="spec"><tr><td>Floors</td><td>${d.floors}</td></tr><tr><td>Area</td><td>${d.area}</td></tr><tr><td>Staff</td><td>${d.staff}</td></tr><tr><td>Access</td><td>${d.access}</td></tr></table>`;
  }
  svg.addEventListener("pointerover", (e) => { const g = e.target.closest("[data-k]"); if (g && !pinned) show(g.dataset.k); });
  svg.addEventListener("pointerleave", () => { if (!pinned) show(null); });
  svg.addEventListener("click", (e) => {
    const g = e.target.closest("[data-k]");
    pinned = g ? (pinned === g.dataset.k ? null : g.dataset.k) : null;
    show(pinned || (g && e.pointerType === "mouse" ? g.dataset.k : null));
  });
  svg.addEventListener("keydown", (e) => { const g = e.target.closest("[data-k]"); if (g && e.key === "Enter") { pinned = g.dataset.k; show(pinned); } });
  show(null);
}

/* =====================================================================
   THREE.JS STAGE HELPER
   ===================================================================== */
let THREE, OrbitControls, RoomEnvironment, RoundedBoxGeometry;

function makeStage(el, { fov = 35, exposure = 1 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.setClearColor(0x000000, 0);
  el.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
  controls.rotateSpeed = 0.8; controls.zoomSpeed = 0.8;

  const S = { el, renderer, scene, camera, controls, update: null, onResize: null, onHover: null, onClick: null, w: 1, h: 1, interacted: false };
  const tip = $(".tip", el);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let pointer = null, hoverDirty = false, down = null;
  const local = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r]; };
  const setNdc = (x, y, r) => ndc.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1);
  const cv = renderer.domElement;
  cv.addEventListener("pointermove", (e) => { const [x, y, r] = local(e); pointer = [x, y]; setNdc(x, y, r); hoverDirty = true; });
  cv.addEventListener("pointerleave", () => { pointer = null; hoverDirty = true; });
  cv.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  cv.addEventListener("pointerup", (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && S.onClick) {
      const [x, y, r] = local(e); setNdc(x, y, r); pointer = [x, y];
      ray.setFromCamera(ndc, camera);
      S.onClick(ray, pointer, e.pointerType);
    }
    down = null; hoverDirty = true;
  });
  controls.addEventListener("start", () => { S.interacted = true; });
  S.tip = (html, xy) => {
    if (!tip) return;
    if (!html || !xy) { tip.classList.remove("show"); return; }
    tip.innerHTML = html;
    tip.style.left = clamp(xy[0], 80, S.w - 80) + "px";
    tip.style.top = Math.max(xy[1], 46) + "px";
    tip.classList.add("show");
  };
  function resize() {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    S.w = w; S.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    S.onResize && S.onResize(w, h);
  }
  new ResizeObserver(resize).observe(el);

  let visible = false, running = false;
  const clock = new THREE.Clock();
  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    S.update && S.update(dt, clock.elapsedTime);
    if (hoverDirty && S.onHover) {
      hoverDirty = false;
      if (pointer && !down) { ray.setFromCamera(ndc, camera); S.onHover(ray, pointer); }
      else if (!pointer) S.onHover(null, null);
    }
    controls.update();
    renderer.render(scene, camera);
  }
  function kick() { if (visible && !document.hidden && !running) { running = true; clock.getDelta(); requestAnimationFrame(frame); } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { rootMargin: "120px" }).observe(el);
  document.addEventListener("visibilitychange", kick);
  S.ready = () => { resize(); const l = $(".loading", el); if (l) l.classList.add("gone"); };
  return S;
}

function setActBtn(el, act, on, label) {
  const b = $(`.tools [data-act="${act}"]`, el);
  if (!b) return;
  b.classList.toggle("on", !!on);
  b.setAttribute("aria-pressed", on ? "true" : "false");
  if (label) b.textContent = label;
}

/* =====================================================================
   3D DNA DOUBLE HELIX
   ===================================================================== */
function initDNA() {
  const el = $("#dnaViewer");
  if (!el) return;
  const S = makeStage(el, { fov: 30, exposure: 1.0 });
  const { scene, camera, controls } = S;
  controls.minDistance = 6; controls.maxDistance = 46;

  const N = 40, RISE = 0.34, TWIST = (2 * Math.PI) / 10, R = 1.0, PHI = Math.PI;
  const rnd = mulberry32(217);
  const COMP = { A: "T", T: "A", G: "C", C: "G" };
  const seq = Array.from({ length: N }, () => "ATGC"[Math.floor(rnd() * 4)]);
  const LOCI = [
    { g: "MSTN", from: 0, to: 9, start: 190055412, exon: "exon 2", target: 4, edit: "Knockout · frameshift" },
    { g: "FOXO3", from: 10, to: 19, start: 108559821, exon: "intron 2 enhancer", target: 15, edit: "rs2802292 G allele" },
    { g: "CCR5", from: 20, to: 29, start: 46370118, exon: "exon 3", target: 23, edit: "Δ32 deletion start" },
    { g: "BHLHE41", from: 30, to: 39, start: 26120544, exon: "exon 5", target: 36, edit: "P384R substitution" },
  ];
  LOCI.forEach((l) => { seq[l.target] = "G"; seq[l.target + 1] = "G"; }); // GG motif at each edit site
  const locusOf = (i) => LOCI.find((l) => i >= l.from && i <= l.to);

  const COL = { A: new THREE.Color(0x11171e), T: new THREE.Color(0xc9cbcf), G: new THREE.Color(0x6b7078), C: new THREE.Color(0xf4f4f4) };
  const HZ = new THREE.Color(0xf2c230), WHITE = new THREE.Color(0xffffff);

  const root = new THREE.Group(); scene.add(root);
  const spin = new THREE.Group(); root.add(spin);

  /* v03: HUD look, matched to the locked DNA loop video — soft dots with depth of field, hairline rungs, square nodes */
  const INK = new THREE.Color(0x2b3036), FAR = new THREE.Color(0xc4c7cb);
  const dotVS = `attribute float aSize; attribute vec3 aCol; attribute float aHi;
    uniform float uScale, uNear, uFar; varying float vD; varying vec3 vCol; varying float vHi;
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = clamp((-mv.z - uNear) / (uFar - uNear), 0.0, 1.0);
      vCol = aCol; vHi = aHi; gl_PointSize = aSize * uScale / -mv.z * (1.0 + vD * 0.7); gl_Position = projectionMatrix * mv; }`;
  const dotFS = `uniform vec3 uInk, uFarC, uHz; uniform float uSquare; varying float vD; varying vec3 vCol; varying float vHi;
    void main(){ vec2 p = gl_PointCoord - 0.5; float d = uSquare > 0.5 ? max(abs(p.x), abs(p.y)) * 2.0 : length(p) * 2.0;
      float soft = uSquare > 0.5 ? 0.12 : mix(0.18, 0.95, vD); float a = 1.0 - smoothstep(1.0 - soft, 1.0, d);
      if (a < 0.01) discard; vec3 c = uSquare > 0.5 ? vCol : mix(uInk, uFarC, vD);
      c = mix(c, uHz, step(1.5, vHi)); c = mix(c, mix(c, uHz, 0.55), step(0.5, vHi) * (1.0 - step(1.5, vHi)));
      gl_FragColor = vec4(c, a * (uSquare > 0.5 ? 0.9 : mix(1.0, 0.55, vD))); }`;
  const mkPts = (n, square) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(n).fill(square ? 0.055 : 0.24), 1));
    g.setAttribute("aCol", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aHi", new THREE.BufferAttribute(new Float32Array(n), 1));
    const m = new THREE.ShaderMaterial({ vertexShader: dotVS, fragmentShader: dotFS, transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 600 }, uNear: { value: 10 }, uFar: { value: 12 }, uInk: { value: INK }, uFarC: { value: FAR }, uHz: { value: new THREE.Color(0xf2c230) }, uSquare: { value: square ? 1 : 0 } } });
    const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
  };
  const dots = mkPts(N * 2, false); spin.add(dots);
  const nodes = mkPts(N, true); spin.add(nodes);
  const rungGeo = new THREE.BufferGeometry(); rungGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3));
  const rungs = new THREE.LineSegments(rungGeo, new THREE.LineBasicMaterial({ color: 0x8a8f96, transparent: true, opacity: 0.55 })); rungs.frustumCulled = false; spin.add(rungs);
  for (let i = 0; i < N; i++) { const c = COL[seq[i]]; nodes.geometry.attributes.aCol.setXYZ(i, c.r * 0.8, c.g * 0.8, c.b * 0.8); }
  const beads = [dots], bases = dots; // picking targets

  // letter labels
  const labelTex = {};
  "ATGC".split("").forEach((b) => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#11171E"; g.font = "400 56px 'IBM Plex Mono', Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(b, 64, 68);
    labelTex[b] = new THREE.CanvasTexture(c); labelTex[b].colorSpace = THREE.SRGBColorSpace;
  });
  const labels = new THREE.Group(); labels.visible = false; spin.add(labels);
  const labelSprites = [];
  for (let j = 0; j < N * 2; j++) {
    const i = j >> 1, b = j & 1 ? COMP[seq[i]] : seq[i];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTex[b], transparent: true, depthWrite: false, toneMapped: false }));
    s.scale.setScalar(0.34); labels.add(s); labelSprites.push(s);
  }

  // read head (drawn as a DOM reticle, see HUD) + selection ring
  const scan = new THREE.Object3D(), scan2 = new THREE.Object3D(); root.add(scan);
  const selRing = new THREE.Mesh(new THREE.TorusGeometry(R + 0.4, 0.012, 8, 120), new THREE.MeshBasicMaterial({ color: 0xf2c230 }));
  selRing.rotation.y = Math.PI / 2; selRing.visible = false; root.add(selRing);

  let playing = !REDUCED, unzipT = 0, unzipTarget = 0, scanX = 0, selected = -1, hovered = -1, readIdx = -1, fitDist = 20;
  const tmpV = new THREE.Vector3();
  const amount = (t) => ease(clamp((unzipT * (N * 0.75 + 10) - (N - 1 - t)) / 10, 0, 1));
  function bb(k, t, out) {
    const a = amount(t), x = (t - (N - 1) / 2) * RISE, th = t * TWIST + (k ? PHI : 0), r = R * (1 - 0.22 * a);
    return out.set(x, r * Math.cos(th) + a * 1.85 * (k ? -1 : 1), r * Math.sin(th));
  }
  const P0 = Array.from({ length: N }, () => new THREE.Vector3()), P1 = Array.from({ length: N }, () => new THREE.Vector3());
  function build() {
    const dp = dots.geometry.attributes.position, dh = dots.geometry.attributes.aHi, ds = dots.geometry.attributes.aSize;
    const np = nodes.geometry.attributes.position, rp = rungGeo.attributes.position;
    for (let i = 0; i < N; i++) {
      bb(0, i, P0[i]); bb(1, i, P1[i]);
      const pulse = playing ? Math.exp(-(((i - (N - 1) / 2) * RISE - scanX) ** 2) / 0.12) : 0;
      const hi = i === selected ? 2 : i === hovered ? 1 : 0;
      for (let k = 0; k < 2; k++) {
        const P = k ? P1[i] : P0[i], j = i * 2 + k;
        dp.setXYZ(j, P.x, P.y, P.z); dh.setX(j, hi); ds.setX(j, 0.24 * (1 + pulse * 0.18 + (hi ? 0.15 : 0)));
        labelSprites[j].position.copy(P).lerp(k ? P0[i] : P1[i], 0.28);
      }
      const a = amount(i), m = tmpV.addVectors(P0[i], P1[i]).multiplyScalar(0.5);
      np.setXYZ(i, m.x, m.y, m.z);
      const cut = a > 0.35 ? 0.5 : 0; // rungs break as the strands unzip
      rp.setXYZ(i * 2, P0[i].x, P0[i].y, P0[i].z);
      rp.setXYZ(i * 2 + 1, cut ? P0[i].x : P1[i].x, cut ? P0[i].y : P1[i].y, cut ? P0[i].z : P1[i].z);
    }
    nodes.visible = unzipT < 0.05;
    dp.needsUpdate = dh.needsUpdate = ds.needsUpdate = np.needsUpdate = rp.needsUpdate = true;
  }

  // HUD overlay (DOM), same grammar as the locked loop: crosshairs, dotted guides, readouts, codon ticker, reticle
  const gcAll = Math.round((seq.filter((x) => x === "G" || x === "C").length / N) * 100);
  const hud = document.createElement("div"); hud.className = "dna-hud"; hud.setAttribute("aria-hidden", "true");
  const cross = Array.from({ length: 11 }, () => `<i class="x" style="left:${(8 + rnd() * 84).toFixed(1)}%;top:${(14 + rnd() * 72).toFixed(1)}%"></i>`).join("");
  const codons = Array.from({ length: 48 }, () => "ATGC"[Math.floor(rnd() * 4)] + "ATGC"[Math.floor(rnd() * 4)] + "ATGC"[Math.floor(rnd() * 4)]).join("  ");
  hud.innerHTML = `${cross}<i class="guide g1"></i><i class="guide g2"></i><i class="brk tl"></i><i class="brk br"></i>
    <div class="read gc"><span>G-C content</span><b>${gcAll}%</b></div><div class="read at"><span>A-T content</span><b>${100 - gcAll}%</b></div>
    <div class="side l">Parametric data / F0217</div><div class="side r">Subject / 0217</div>
    <div class="ticker"><span>${codons}</span></div>
    <div class="reticle"><svg viewBox="-110 -110 220 220"><defs><pattern id="triGrid" width="16" height="27.7" patternUnits="userSpaceOnUse"><path d="M0 0 L16 0 M0 0 L8 13.85 L16 0 M8 13.85 L0 27.7 M8 13.85 L16 27.7 M0 13.85 L16 13.85" stroke="#11171E" stroke-width=".35" fill="none" opacity=".45"/></pattern><clipPath id="retClip"><circle r="78"/></clipPath></defs>
      <circle r="78" fill="url(#triGrid)" clip-path="url(#retClip)"/><circle r="78" fill="none" stroke="#11171E" stroke-width=".7"/>
      <circle r="84" fill="none" stroke="#11171E" stroke-width=".6" stroke-dasharray="1 3"/><path d="M-96 0 A96 96 0 0 1 60 -75" fill="none" stroke="#11171E" stroke-width="1" stroke-dasharray="1.2 2.4"/>
      <path d="M96 0 A96 96 0 0 1 -60 75" fill="none" stroke="#11171E" stroke-width="1" stroke-dasharray="1.2 2.4"/><line x1="0" y1="-78" x2="0" y2="78" stroke="#11171E" stroke-width=".6"/>
      <path d="M0 -102 l-4 -7 h8 z M0 102 l-4 7 h8 z" fill="#11171E"/></svg><span class="tag t1">CGA</span><span class="tag t2" id="dnaRetTag">bp --</span></div>`;
  el.appendChild(hud);
  const reticle = $(".reticle", hud), retTag = $("#dnaRetTag", hud);
  const projV = new THREE.Vector3(), projV2 = new THREE.Vector3();
  function placeReticle() {
    if (!playing && selected < 0) { reticle.classList.remove("on"); return; }
    const x = selected >= 0 ? (selected - (N - 1) / 2) * RISE : scanX;
    root.updateMatrixWorld(); projV.set(x, 0, 0); root.localToWorld(projV); projV2.set(x, R + 0.9, 0); root.localToWorld(projV2);
    projV.project(camera); projV2.project(camera);
    const px = (projV.x * 0.5 + 0.5) * S.w, py = (-projV.y * 0.5 + 0.5) * S.h;
    const rad = Math.hypot((projV2.x - projV.x) * 0.5 * S.w, (projV2.y - projV.y) * 0.5 * S.h);
    reticle.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    reticle.style.width = reticle.style.height = (rad * 2.1).toFixed(0) + "px";
    reticle.classList.add("on");
  }

  // sequence strip
  const seqEl = $("#dnaSeq");
  seqEl.innerHTML = LOCI.map((l, n) => `<div class="ln"><span>${pad2(n + 1)} ${l.g}</span><div>${seq.slice(l.from, l.to + 1).map((b, k) => `<b data-i="${l.from + k}" class="${l.from + k === l.target || l.from + k === l.target + 1 ? "t" : ""}">${b}</b>`).join("")}</div></div>`).join("");
  seqEl.addEventListener("click", (e) => { const b = e.target.closest("b[data-i]"); if (b) select(+b.dataset.i); });
  const seqCells = $$("b[data-i]", seqEl);

  const panel = $("#dnaPanel");
  function renderPanel() {
    if (selected < 0) {
      panel.innerHTML = `<div class="label">Selected base pair</div><p class="empty">Hover the helix to read a base pair. Click one to pin it here with its gene, locus and edit status. Yellow marks the pinned pair.</p>`;
      return;
    }
    const i = selected, b = seq[i], c = COMP[b], l = locusOf(i), gc = b === "G" || b === "C";
    const fg = (x) => (x === "A" || x === "G" ? "#FAFAFA" : "#11171E"), bg = (x) => "#" + COL[x].getHexString();
    const off = i - l.from, cs = l.from + Math.floor(off / 3) * 3, codon = seq.slice(cs, Math.min(cs + 3, l.to + 1)).join("").padEnd(3, "·");
    const isT = i === l.target || i === l.target + 1;
    const gcPct = Math.round((seq.slice(l.from, l.to + 1).filter((x) => x === "G" || x === "C").length / (l.to - l.from + 1)) * 100);
    panel.innerHTML = `<div class="label">bp ${pad2(i + 1)} / ${N} · ${GENES[l.g].band}</div>
      <div class="pairbig"><i style="background:${bg(b)};color:${fg(b)}">${b}</i><span class="dash">${(gc ? [1, 2, 3] : [1, 2]).map(() => "<span></span>").join("")}</span><i style="background:${bg(c)};color:${fg(c)}">${c}</i></div>
      <h3>${l.g}</h3><div class="zh-name">${GENES[l.g].zh}</div><p class="muted">${GENES[l.g].role}.</p>
      <table class="spec">
        <tr><td>Pair</td><td>${b}–${c} · ${gc ? 3 : 2} H-bonds</td></tr>
        <tr><td>Locus</td><td>chr${GENES[l.g].chr}:${(l.start + off).toLocaleString("en-US")}</td></tr>
        <tr><td>Region</td><td>${l.exon}</td></tr>
        <tr><td>Codon</td><td>${codon}</td></tr>
        <tr><td>Window GC</td><td>${gcPct} %</td></tr>
        <tr><td>Status</td><td>${isT ? `<span class="chip hz">Edit target</span><br>${l.edit}<br><span class="muted">GRI-D-0217</span>` : "Reference · unedited"}</td></tr>
      </table>`;
  }
  const selRingPos = () => { if (selected >= 0) selRing.position.x = (selected - (N - 1) / 2) * RISE; };
  function select(i) {
    selected = selected === i ? -1 : i;
    selRing.visible = selected >= 0; selRingPos();
    seqCells.forEach((c) => c.classList.toggle("on", +c.dataset.i === selected));
    renderPanel(); build();
  }

  function pick(ray) {
    ray.params.Points.threshold = 0.22;
    const hit = ray.intersectObject(dots, false)[0];
    return hit ? hit.index >> 1 : -1;
  }
  S.onHover = (ray, xy) => {
    const i = ray ? pick(ray) : -1;
    if (i !== hovered) { hovered = i; build(); }
    el.style.cursor = i >= 0 ? "pointer" : "grab";
    if (i >= 0) { const l = locusOf(i); S.tip(`${seq[i]}–${COMP[seq[i]]} · bp ${pad2(i + 1)} · ${l.g} <span class="zh">${GENES[l.g].zh}</span>`, xy); }
    else S.tip(null);
  };
  S.onClick = (ray) => { const i = pick(ray); if (i >= 0) select(i); else if (selected >= 0) select(selected); };

  const posEl = $("#dnaPos"), liveEl = $("#dnaLive");
  function fit() {
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), asp = camera.aspect, L = N * RISE + 1.2;
    const vertical = asp < 0.85;
    root.rotation.set(0, 0, vertical ? Math.PI / 2 : 0);
    fitDist = 0.97 * (vertical ? Math.max(L / 2 / tan, 3.6 / (tan * asp)) : Math.max(L / 2 / (tan * asp), 4.2 / tan));
  }
  function resetCam() { fit(); camera.position.set(0, fitDist * 0.03, fitDist); controls.target.set(0, 0, 0); controls.update(); }
  S.onResize = () => { const first = !S.sized; S.sized = true; if (first || !S.interacted) resetCam(); else fit(); };

  const setPlay = (on) => { playing = on; setActBtn(el, "play", on, on ? "Pause" : "Play"); liveEl.classList.toggle("paused", !on); liveEl.textContent = on ? "Sequencing · GRI-A-0114" : "Paused · GRI-A-0114"; };
  el.querySelector(".tools").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    const act = b.dataset.act;
    if (act === "play") { setPlay(!playing); build(); }
    if (act === "unzip") { unzipTarget = unzipTarget ? 0 : 1; setActBtn(el, "unzip", unzipTarget, unzipTarget ? "Zip" : "Unzip"); }
    if (act === "labels") { labels.visible = !labels.visible; setActBtn(el, "labels", labels.visible); }
    if (act === "reset") {
      unzipTarget = 0; setActBtn(el, "unzip", false, "Unzip");
      labels.visible = false; setActBtn(el, "labels", false);
      if (selected >= 0) select(selected);
      spin.rotation.x = 0; S.interacted = false; resetCam();
      if (!REDUCED) setPlay(true);
    }
  });
  setPlay(playing);

  const L2 = (N * RISE) / 2 + 0.6;
  S.update = (dt) => {
    let dirty = false;
    if (playing) {
      spin.rotation.x += dt * 0.3;
      scanX += dt * 1.1; if (scanX > L2) scanX = -L2;
      dirty = true;
      const ri = Math.round(scanX / RISE + (N - 1) / 2), idx = ri >= 0 && ri < N ? ri : -1;
      if (idx !== readIdx) {
        readIdx = idx;
        seqCells.forEach((c) => c.classList.toggle("r", +c.dataset.i === idx));
        posEl.textContent = idx >= 0 ? `Reading bp ${pad2(idx + 1)} · ${locusOf(idx).g}` : "40 bp · 4 loci";
      }
    }
    const dist = camera.position.distanceTo(controls.target), sc = S.h * S.renderer.getPixelRatio() * 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    for (const o of [dots, nodes]) { const u = o.material.uniforms; u.uScale.value = sc; u.uNear.value = dist - R * 1.1; u.uFar.value = dist + R * 1.1; }
    placeReticle();
    if (readIdx >= 0 || selected >= 0) retTag.textContent = `bp ${pad2((selected >= 0 ? selected : readIdx) + 1)} / ${locusOf(selected >= 0 ? selected : readIdx).g}`;
    if (Math.abs(unzipT - unzipTarget) > 0.0005) {
      unzipT = clamp(unzipT + (unzipTarget - unzipT) * Math.min(1, dt * 1.4) + Math.sign(unzipTarget - unzipT) * dt * 0.05, 0, 1);
      if (Math.abs(unzipT - unzipTarget) < 0.002) unzipT = unzipTarget;
      dirty = true;
    }
    if (dirty) build();
  };

  build(); renderPanel();
  S.ready();
}

/* =====================================================================
   3D CELL
   ===================================================================== */
const ORGANELLES = {
  membrane: { en: "Plasma membrane", zh: "细胞膜", fn: "A 7-nanometre lipid bilayer that decides what enters and what leaves. Every GRI sleeve cell carries a tagged surface protein, so any cell can be traced back to its line.", size: "≈ 20 µm across", count: "1" },
  nucleus: { en: "Nucleus", zh: "细胞核", fn: "Holds the genome: 3.1 billion base pairs folded into 46 chromosomes behind a double envelope. Edits from Department D are written here.", size: "≈ 6 µm", count: "1" },
  nucleolus: { en: "Nucleolus", zh: "核仁", fn: "The dense core of the nucleus, where ribosomal RNA is transcribed and ribosomes are assembled.", size: "≈ 1–2 µm", count: "1" },
  chromatin: { en: "Chromatin", zh: "染色质", fn: "DNA wound around histone spools. Loose chromatin is read; tight chromatin stays silent. Before division it condenses into chromosomes.", size: "2 m of DNA, folded", count: "46 molecules" },
  mito: { en: "Mitochondria", zh: "线粒体", fn: "The power plants. They turn sugar and oxygen into ATP and carry their own 16,569-letter genome, inherited only from the mother.", size: "0.5–1 × 2 µm", count: "≈ 1,000" },
  rer: { en: "Rough ER", zh: "粗面内质网", fn: "Rough endoplasmic reticulum: membrane sheets studded with ribosomes, folding new proteins and threading them for export.", size: "Joined to envelope", count: "1 network" },
  ser: { en: "Smooth ER", zh: "光面内质网", fn: "Smooth endoplasmic reticulum: a tubular network that makes lipids, stores calcium and clears toxins.", size: "Tubules ≈ 60 nm", count: "1 network" },
  golgi: { en: "Golgi apparatus", zh: "高尔基体", fn: "A stack of flattened cisternae that sorts, labels and ships proteins: the cell's dispatch office.", size: "≈ 1–3 µm", count: "1 stack" },
  ribo: { en: "Ribosomes", zh: "核糖体", fn: "Molecular machines that read messenger RNA three letters at a time and chain amino acids into proteins.", size: "≈ 25 nm", count: "≈ 10 million" },
  vesicle: { en: "Vesicles", zh: "运输囊泡", fn: "Membrane bubbles carrying cargo from the Golgi to the surface. Watch them travel outward and fuse.", size: "50–100 nm", count: "Thousands" },
  lyso: { en: "Lysosomes", zh: "溶酶体", fn: "Acidic recycling units that digest worn-out parts and debris at pH 4.5.", size: "0.1–1.2 µm", count: "50–1,000" },
  centro: { en: "Centrosome", zh: "中心体", fn: "Two barrel-shaped centrioles at right angles. In mitosis they split to opposite poles and pull the chromosomes apart.", size: "≈ 0.5 µm", count: "1 pair" },
  chromo: { en: "Chromosomes", zh: "染色体", fn: "Fully condensed DNA: two identical sister chromatids joined at the centromere, lined up and pulled apart during mitosis.", size: "1–10 µm", count: "46 (6 shown)" },
};
const ORG_ORDER = ["membrane", "nucleus", "nucleolus", "chromatin", "mito", "rer", "ser", "golgi", "ribo", "vesicle", "lyso", "centro"];

function initCell() {
  const el = $("#cellViewer");
  if (!el) return;
  const S = makeStage(el, { fov: 38, exposure: 1.1 });
  const { scene, camera, controls, renderer } = S;
  renderer.localClippingEnabled = true;
  controls.minDistance = 3.2; controls.maxDistance = 22;
  controls.addEventListener("start", () => { camReturn = false; });
  const rnd = mulberry32(31);

  const cell = new THREE.Group(); scene.add(cell);
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
  const reg = {};
  const R_ = (key) => (reg[key] ||= { roots: [], mats: [], pick: [] });
  function addOrg(key, obj) {
    const r = R_(key);
    r.roots.push(obj);
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.userData.key = key; r.pick.push(o);
      const m = o.material;
      if (m.emissive && !r.mats.includes(m)) { r.mats.push(m); m.userData.baseEm = m.emissive.clone(); m.userData.baseEi = m.emissiveIntensity; }
    });
    return obj;
  }
  const phys = (o) => new THREE.MeshPhysicalMaterial(Object.assign({ roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2, metalness: 0 }, o));

  // membrane: frosted transmissive shell + fresnel rim
  const memGeo = new THREE.SphereGeometry(1, 88, 64);
  const memBase = Float32Array.from(memGeo.attributes.position.array);
  for (let i = 0; i < memBase.length; i += 3) { memBase[i] *= 3.15; memBase[i + 1] *= 2.75; memBase[i + 2] *= 2.95; }
  const memMat = phys({ color: 0xffffff, transmission: 1, roughness: 0.2, thickness: 0.5, ior: 1.2, envMapIntensity: 0.35, specularIntensity: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3, attenuationColor: new THREE.Color(0xe8edf2), attenuationDistance: 20, side: THREE.DoubleSide, clippingPlanes: [cutPlane] });
  const membrane = new THREE.Mesh(memGeo, memMat);
  const rimMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xfff6e1) }, uPower: { value: 2.6 }, uStrength: { value: 0.85 } },
    vertexShader: `#include <common>
      #include <clipping_planes_pars_vertex>
      varying vec3 vN; varying vec3 vV;
      void main(){
        #include <begin_vertex>
        #include <project_vertex>
        #include <clipping_planes_vertex>
        vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz);
      }`,
    fragmentShader: `#include <common>
      #include <clipping_planes_pars_fragment>
      uniform vec3 uColor; uniform float uPower; uniform float uStrength;
      varying vec3 vN; varying vec3 vV;
      void main(){
        #include <clipping_planes_fragment>
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower) * uStrength;
        gl_FragColor = vec4(uColor * f, f);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, clipping: true, clippingPlanes: [cutPlane],
  });
  const rim = new THREE.Mesh(memGeo, rimMat); rim.scale.setScalar(1.004); rim.renderOrder = 3;
  cell.add(membrane, rim);
  addOrg("membrane", membrane); R_("membrane").roots.push(rim);

  // nucleus + envelope pores + nucleolus + chromatin
  const NUC = new THREE.Vector3(-0.35, 0.12, -0.1), NR = 1.15;
  const nucG = new THREE.Group(); nucG.position.copy(NUC); cell.add(nucG);
  const nucMat = phys({ color: 0xd4d7dc, roughness: 0.4, clearcoat: 1, side: THREE.DoubleSide, clippingPlanes: [cutPlane] });
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(NR, 64, 48), nucMat);
  const pores = new THREE.InstancedMesh(new THREE.TorusGeometry(0.055, 0.022, 8, 16), phys({ color: 0x6b7078, roughness: 0.3, clippingPlanes: [cutPlane] }), 90);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < 90; i++) { const y = 1 - (i / 89) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; v.set(Math.cos(th) * r, y, Math.sin(th) * r); q.setFromUnitVectors(z, v); m.compose(v.clone().multiplyScalar(NR + 0.005), q, one); pores.setMatrixAt(i, m); } }
  nucG.add(nucleus, pores);
  addOrg("nucleus", nucleus); addOrg("nucleus", pores);
  const nlGeo = new THREE.SphereGeometry(0.42, 48, 32);
  { const p = nlGeo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.12 * Math.sin(v.x * 11) * Math.sin(v.y * 9) * Math.sin(v.z * 10)); p.setXYZ(i, v.x, v.y, v.z); }
    nlGeo.computeVertexNormals(); }
  const nucleolus = new THREE.Mesh(nlGeo, phys({ color: 0x2a323c, roughness: 0.5, clearcoat: 0.6 }));
  nucleolus.position.set(0.25, 0.2, 0.1); nucG.add(nucleolus); addOrg("nucleolus", nucleolus);
  const chromG = new THREE.Group(); nucG.add(chromG);
  const chromMat = phys({ color: 0x9aa0a8, roughness: 0.45, clearcoat: 0.4 });
  for (let c = 0; c < 9; c++) {
    const pts = [], p = new THREE.Vector3((rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2, (rnd() - 0.5) * 1.2);
    for (let i = 0; i < 26; i++) {
      p.add(new THREE.Vector3((rnd() - 0.5) * 0.45, (rnd() - 0.5) * 0.45, (rnd() - 0.5) * 0.45));
      if (p.length() > NR * 0.86) p.multiplyScalar((NR * 0.8) / p.length());
      pts.push(p.clone());
    }
    chromG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.028, 6, false), chromMat));
  }
  addOrg("chromatin", chromG);

  const inCyto = (minR = 1.6, maxK = 0.8) => {
    for (let n = 0; n < 200; n++) {
      const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1);
      if (v.length() > 1) continue;
      v.set(v.x * 3.15 * maxK, v.y * 2.75 * maxK, v.z * 2.95 * maxK);
      if (v.distanceTo(NUC) < minR) continue;
      return v;
    }
    return new THREE.Vector3(2, 0, 0);
  };

  // mitochondria with cristae stripes
  const stripe = (() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 64;
    const g = c.getContext("2d"); g.fillStyle = "#e9eaec"; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = "#6b7078"; g.lineWidth = 5;
    for (let x = 12; x < 256; x += 22) { g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 9, 22, x - 9, 42, x, 64); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const mitoMat = phys({ color: 0xffffff, map: stripe, roughness: 0.35, clearcoat: 1 });
  const mitoG = new THREE.Group(); cell.add(mitoG);
  const mitoGeo = new THREE.CapsuleGeometry(0.17, 0.58, 10, 20);
  const placed = [];
  for (let i = 0; i < 11; i++) {
    let p; for (let n = 0; n < 40; n++) { p = inCyto(1.75, 0.78); if (placed.every((q) => q.distanceTo(p) > 0.75)) break; }
    placed.push(p);
    const m = new THREE.Mesh(mitoGeo, mitoMat);
    m.position.copy(p); m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); m.scale.setScalar(0.85 + rnd() * 0.4);
    m.userData.phase = rnd() * 6; mitoG.add(m);
  }
  addOrg("mito", mitoG);

  // rough ER ribbons around the nucleus, ribosomes on them
  const rerMat = phys({ color: 0xb4b8be, roughness: 0.4, clearcoat: 0.6, side: THREE.DoubleSide });
  const rerG = new THREE.Group(); rerG.position.copy(NUC); cell.add(rerG);
  const riboOnER = [];
  for (let s = 0; s < 7; s++) {
    const r = 1.38 + (s % 3) * 0.17, arc = 1.6 + rnd() * 1.4;
    const sheet = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 90, arc), rerMat);
    sheet.scale.set(1, 1, 3.2); sheet.rotation.set(rnd() * Math.PI, rnd() * Math.PI, rnd() * Math.PI);
    sheet.updateMatrix(); rerG.add(sheet);
    for (let k = 0; k < 26; k++) {
      const a = rnd() * arc, rr = r + 0.06 * (rnd() < 0.5 ? 1 : -1);
      riboOnER.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, ((rnd() - 0.5) * 0.24) / 3.2).applyMatrix4(sheet.matrix).add(NUC));
    }
  }
  addOrg("rer", rerG);

  // smooth ER tubules
  const serMat = phys({ color: 0xd9dbde, roughness: 0.35, clearcoat: 0.8 });
  const serG = new THREE.Group(); cell.add(serG);
  for (let k = 0; k < 5; k++) {
    const pts = [inCyto(1.9, 0.7)];
    for (let i = 0; i < 6; i++) { const q = pts[pts.length - 1].clone().add(new THREE.Vector3((rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9)); q.multiplyScalar(Math.min(1, 2.3 / q.length())); pts.push(q); }
    serG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.05, 8, false), serMat));
  }
  addOrg("ser", serG);

  // Golgi stack
  const GOL = new THREE.Vector3(1.45, -0.55, 0.85);
  const golMat = phys({ color: 0xf2f2f2, roughness: 0.25, clearcoat: 1, side: THREE.DoubleSide });
  const golG = new THREE.Group(); golG.position.copy(GOL); golG.rotation.set(0.3, -0.6, 0.9); cell.add(golG);
  for (let k = 0; k < 6; k++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.72 - k * 0.09, 0.05, 10, 64, 1.7 + k * 0.12), golMat);
    t.scale.set(1, 1, 3.4 - k * 0.25); t.rotation.z = -0.85 - k * 0.06; t.position.x = -k * 0.1; golG.add(t);
  }
  addOrg("golgi", golG);

  // ribosomes
  const riboFree = 240;
  const ribo = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), phys({ color: 0x3a424c, roughness: 0.5 }), riboFree + riboOnER.length);
  ribo.frustumCulled = false;
  const riboBase = [];
  { const m = new THREE.Matrix4();
    for (let i = 0; i < riboFree; i++) riboBase.push(inCyto(1.35, 0.92));
    riboOnER.forEach((p) => riboBase.push(p));
    riboBase.forEach((p, i) => { m.makeTranslation(p.x, p.y, p.z); ribo.setMatrixAt(i, m); }); }
  cell.add(ribo); addOrg("ribo", ribo);

  // vesicles from Golgi to membrane
  const VN = 22;
  const ves = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 18, 12), phys({ color: 0xffffff, roughness: 0.15, clearcoat: 1, emissive: 0xfff6e1, emissiveIntensity: 0.25 }), VN);
  ves.frustumCulled = false;
  const vesPaths = Array.from({ length: VN }, () => {
    const dir = new THREE.Vector3(rnd() * 2 - 0.6, rnd() * 2 - 1, rnd() * 2 - 0.4).normalize();
    return { a: GOL.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.4)), b: new THREE.Vector3(dir.x * 2.7, dir.y * 2.3, dir.z * 2.5), t: rnd(), sp: 0.05 + rnd() * 0.05, s: 0.6 + rnd() * 0.6 };
  });
  cell.add(ves); addOrg("vesicle", ves);

  // lysosomes
  const lysoMat = phys({ color: 0x6b7078, roughness: 0.5, clearcoat: 0.7 });
  const lysoG = new THREE.Group(); cell.add(lysoG);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16 + rnd() * 0.1, 24, 16), lysoMat); m.position.copy(inCyto(1.7, 0.75)); lysoG.add(m); }
  addOrg("lyso", lysoG);

  // centrosomes
  const cenMat = phys({ color: 0x8d9198, roughness: 0.3, clearcoat: 1 });
  const cylGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6);
  const makeCentrosome = () => {
    const g = new THREE.Group();
    const barrel = () => { const b = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, c = new THREE.Mesh(cylGeo, cenMat); c.position.set(Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08); b.add(c); } return b; };
    const b1 = barrel(), b2 = barrel(); b2.rotation.z = Math.PI / 2; b2.position.set(0.12, 0.12, 0); g.add(b1, b2); return g;
  };
  const CEN = new THREE.Vector3(0.95, 1.15, 0.55);
  const cen1 = makeCentrosome(), cen2 = makeCentrosome();
  cen1.position.copy(CEN); cen2.position.copy(CEN); cen2.visible = false;
  cell.add(cen1, cen2); addOrg("centro", cen1); addOrg("centro", cen2);

  // faint cytoskeleton
  { const pos = []; for (let i = 0; i < 70; i++) { const d = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize(); pos.push(CEN.x, CEN.y, CEN.z, d.x * 2.9, d.y * 2.55, d.z * 2.75); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xfff6e1, transparent: true, opacity: 0.07, depthWrite: false }));
    cell.add(lines); R_("cyto").roots.push(lines); }

  // mitosis assets
  const chromoMat = phys({ color: 0xf4f4f4, roughness: 0.3, clearcoat: 1, emissive: 0xfff6e1, emissiveIntensity: 0.12 });
  const chromoG = new THREE.Group(); chromoG.visible = false; cell.add(chromoG);
  const chromatids = [];
  const cGeo = new THREE.CapsuleGeometry(0.065, 0.5, 6, 12);
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2, len = 0.75 + rnd() * 0.5;
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(cGeo, chromoMat);
      m.rotation.x = a;
      m.userData = { y: Math.cos(a) * 0.75, z: Math.sin(a) * 0.75, side, len };
      chromoG.add(m); chromatids.push(m);
    }
  }
  addOrg("chromo", chromoG);
  const spPos = new Float32Array((chromatids.length + 20) * 6);
  const spindleGeo = new THREE.BufferGeometry(); spindleGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  const spindle = new THREE.LineSegments(spindleGeo, new THREE.LineBasicMaterial({ color: 0xfff6e1, transparent: true, opacity: 0, depthWrite: false }));
  spindle.frustumCulled = false; spindle.visible = false; cell.add(spindle);
  const astral = Array.from({ length: 20 }, () => new THREE.Vector3(rnd() - 0.2, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(0.6 + rnd() * 0.5));
  const daughters = [-1, 1].map((sx) => {
    const g = new THREE.Group();
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.78, 48, 32), nucMat);
    const nl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 20), nucleolus.material); nl.position.set(0.15, 0.1, 0.05);
    g.add(n, nl); g.visible = false; g.userData.sx = sx; cell.add(g); return g;
  });
  daughters.forEach((d) => { R_("nucleus").roots.push(d); d.children.forEach((m) => { m.userData.key = "nucleus"; R_("nucleus").pick.push(m); }); });

  /* v05: HUD look, matched to the Fig. 02 helix — soft ink dots with depth of field, hairline paths, square nodes.
     The original meshes stay in the scene for picking, mitosis and isolate, but no longer draw. */
  const C_INK = new THREE.Color(0x2b3036), C_FAR = new THREE.Color(0xc4c7cb), C_HZ = new THREE.Color(0xf2c230);
  const cVS = `attribute float aSize; attribute float aTone; uniform float uScale, uNear, uFar, uMul; uniform vec4 uCut;
    varying float vD; varying float vTone; varying float vCut;
    void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vCut = dot(uCut.xyz, wp.xyz) + uCut.w;
      vec4 mv = viewMatrix * wp; vD = clamp((-mv.z - uNear) / (uFar - uNear), 0.0, 1.0); vTone = aTone;
      gl_PointSize = aSize * uMul * clamp(length(modelMatrix[0].xyz), 0.0, 1.6) * uScale / -mv.z * (1.0 + vD * 0.8); gl_Position = projectionMatrix * mv; }`;
  const cFS = `uniform vec3 uInk, uFarC, uHz; uniform float uSquare, uHi, uAlpha; varying float vD; varying float vTone; varying float vCut;
    void main(){ if (vCut < 0.0) discard; vec2 p = gl_PointCoord - 0.5; float d = uSquare > 0.5 ? max(abs(p.x), abs(p.y)) * 2.0 : length(p) * 2.0;
      float soft = uSquare > 0.5 ? 0.12 : mix(0.2, 0.95, vD); float a = 1.0 - smoothstep(1.0 - soft, 1.0, d); if (a < 0.01) discard;
      vec3 c = mix(mix(uInk, uFarC, vTone), uFarC, vD * (1.0 - vTone * 0.3));
      c = mix(c, uHz, step(1.5, uHi)); c = mix(c, uInk, step(0.5, uHi) * (1.0 - step(1.5, uHi)) * 0.6);
      gl_FragColor = vec4(c, a * uAlpha * mix(1.0, 0.5, vD)); }`;
  const cutU = { value: new THREE.Vector4(0, 0, -1, 10) };
  const dotMats = {}, lineMats = {};
  const dotMat = (key, square = false, alpha = 1) => {
    const id = key + (square ? "#s" : "") + alpha;
    return (dotMats[id] ||= Object.assign(new THREE.ShaderMaterial({ vertexShader: cVS, fragmentShader: cFS, transparent: true, depthWrite: false,
      uniforms: { uScale: { value: 600 }, uNear: { value: 10 }, uFar: { value: 14 }, uMul: { value: 1 }, uCut: cutU, uInk: { value: C_INK }, uFarC: { value: C_FAR },
        uHz: { value: C_HZ }, uSquare: { value: square ? 1 : 0 }, uHi: { value: 0 }, uAlpha: { value: alpha } } }), { userData: { key } }));
  };
  const lineMat = (key, op = 0.5) => (lineMats[key + op] ||= Object.assign(new THREE.LineBasicMaterial({ color: 0x6b7078, transparent: true, opacity: op, depthWrite: false, clippingPlanes: [cutPlane] }), { userData: { key, op } }));
  const ptsGeo = (arr, size, tone) => {
    const n = arr.length / 3, g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr instanceof Float32Array ? arr : new Float32Array(arr), 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(n).fill(size), 1));
    g.setAttribute("aTone", new THREE.BufferAttribute(Float32Array.from({ length: n }, () => (typeof tone === "function" ? tone() : tone)), 1));
    return g;
  };
  const mkP = (g, m) => { const p = new THREE.Points(g, m); p.frustumCulled = false; p.raycast = () => {}; return p; };
  function sphereUnit(geo) { const a = geo.attributes.position.array, n = a.length / 3, out = new Float32Array(n); let m = 0;
    for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(a[i * 3 + 1])); for (let i = 0; i < n; i++) out[i] = a[i * 3 + 1] / m; return out; }
  const sphereVerts = (geo, k) => { const a = geo.attributes.position.array, un = sphereUnit(geo), out = [];
    for (let i = 0; i < un.length; i++) if (rnd() < k * Math.sqrt(Math.max(0, 1 - un[i] * un[i]))) out.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]); return out; };
  const vertsOf = (geo, max) => {
    const a = geo.attributes.position.array, n = a.length / 3, step = Math.max(1, Math.ceil(n / max)), out = [];
    for (let i = 0; i < n; i += step) out.push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
    return out;
  };
  // membrane shares the deforming geometry, so the dotted shell breathes and pinches with the cell
  // UV spheres crowd their poles: keep each vertex with a chance proportional to its ring's circumference
  const keepEven = (y, k) => rnd() < k * Math.sqrt(Math.max(0, 1 - y * y));
  { const n = memGeo.attributes.position.count, sz = new Float32Array(n), un = sphereUnit(memGeo);
    for (let i = 0; i < n; i++) sz[i] = keepEven(un[i], 0.3) ? 0.036 : 0;
    memGeo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    memGeo.setAttribute("aTone", new THREE.BufferAttribute(Float32Array.from({ length: n }, () => 0.45 + rnd() * 0.4), 1)); }
  membrane.add(mkP(memGeo, dotMat("membrane", false, 0.75)));
  // nucleus: dotted envelope + square pore nodes
  nucleus.add(mkP(ptsGeo(sphereVerts(nucleus.geometry, 0.28), 0.055, () => 0.1 + rnd() * 0.4), dotMat("nucleus")));
  { const m = new THREE.Matrix4(), v = new THREE.Vector3(), arr = [];
    for (let i = 0; i < pores.count; i++) { pores.getMatrixAt(i, m); v.setFromMatrixPosition(m); arr.push(v.x, v.y, v.z); }
    pores.add(mkP(ptsGeo(arr, 0.05, 0), dotMat("nucleus", true))); }
  nucleolus.add(mkP(ptsGeo(sphereVerts(nucleolus.geometry, 0.16), 0.12, 0), dotMat("nucleolus")));
  // tubes (chromatin, smooth ER): beads along the path + hairline
  const beadTube = (mesh, key, size, every, tone) => {
    const curve = mesh.geometry.parameters.path, len = curve.getLength(), pts = curve.getSpacedPoints(Math.max(4, Math.round(len / every)));
    mesh.add(mkP(ptsGeo(pts.flatMap((p) => [p.x, p.y, p.z]), size, tone), dotMat(key)));
    mesh.add(Object.assign(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(120)), lineMat(key, 0.45)), { raycast() {} }));
  };
  chromG.children.forEach((m) => beadTube(m, "chromatin", 0.075, 0.16, () => rnd() * 0.3));
  serG.children.forEach((m) => beadTube(m, "ser", 0.06, 0.2, () => 0.3 + rnd() * 0.3));
  // ribbons (rough ER, Golgi): dotted sheet + centre arc
  const ribbon = (mesh, key, size, max, tone) => {
    const { radius, arc } = mesh.geometry.parameters;
    mesh.add(mkP(ptsGeo(vertsOf(mesh.geometry, max), size, tone), dotMat(key, false, 0.85)));
    const pts = Array.from({ length: 64 }, (_, i) => { const a = (i / 63) * arc; return new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0); });
    mesh.add(Object.assign(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(key, 0.5)), { raycast() {} }));
  };
  rerG.children.forEach((m) => ribbon(m, "rer", 0.035, 260, () => 0.35 + rnd() * 0.3));
  golG.children.forEach((m, k) => ribbon(m, "golgi", 0.045, 220, 0.1 + k * 0.06));
  // mitochondria: dotted capsule + cristae as hairline zig-zag
  mitoG.children.forEach((m) => {
    m.add(mkP(ptsGeo(vertsOf(m.geometry, 160), 0.05, () => 0.2 + rnd() * 0.4), dotMat("mito")));
    const z = []; for (let i = 0; i <= 14; i++) { const y = -0.42 + (i / 14) * 0.84; z.push(new THREE.Vector3((i % 2 ? 1 : -1) * 0.12, y, 0)); }
    m.add(Object.assign(new THREE.Line(new THREE.BufferGeometry().setFromPoints(z), lineMat("mito", 0.55)), { raycast() {} }));
  });
  lysoG.children.forEach((m) => m.add(mkP(ptsGeo([0, 0, 0], m.geometry.parameters.radius * 1.7, 0), dotMat("lyso"))));
  [cen1, cen2].forEach((c) => c.traverse((o) => { if (o.isMesh) o.add(mkP(ptsGeo([0, 0.17, 0, 0, -0.17, 0], 0.035, 0), dotMat("centro", true))); }));
  chromatids.forEach((m) => m.add(mkP(ptsGeo([0, 0.25, 0, 0, 0.12, 0, 0, 0, 0, 0, -0.12, 0, 0, -0.25, 0], 0.11, 0), dotMat("chromo"))));
  daughters.forEach((d) => { d.children[0].add(mkP(ptsGeo(sphereVerts(d.children[0].geometry, 0.35), 0.055, () => 0.15 + rnd() * 0.35), dotMat("nucleus"))); d.children[1].add(mkP(ptsGeo(vertsOf(d.children[1].geometry, 90), 0.1, 0), dotMat("nucleolus"))); });
  // instanced clouds that move every frame (ribosomes, vesicles) get their own point sets, synced in update
  const riboPts = mkP(ptsGeo(new Float32Array(ribo.count * 3), 0.05, () => rnd() * 0.5), dotMat("ribo")); ribo.add(riboPts);
  const vesPts = mkP(ptsGeo(new Float32Array(VN * 3), 0.2, 0.55), dotMat("vesicle")); ves.add(vesPts);
  const syncInst = (im, pts, scaled) => {
    const pa = pts.geometry.attributes.position, sa = pts.geometry.attributes.aSize, m = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); m.decompose(v, q, s); pa.setXYZ(i, v.x, v.y, v.z); if (scaled) sa.setX(i, 0.2 * s.x); }
    pa.needsUpdate = true; if (scaled) sa.needsUpdate = true;
  };
  syncInst(ribo, riboPts);
  // hide every original surface (raycasting still works with material.visible = false)
  cell.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && !o.isPoints) o.material.visible = false; });
  rim.material.visible = false;
  cell.children.forEach((o) => { if (o.isLineSegments) o.material.color.set(0x11171e); });

  // lights (no background glow: flat field)
  const inner = new THREE.PointLight(0xfff1dc, 14, 0, 2); inner.position.set(0.6, 0.4, 1.2); cell.add(inner);
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-5, 7, 6); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xdfe6ee, 1.1); rimL.position.set(6, -2, -6); scene.add(rimL);

  const movers = [];
  [mitoG, lysoG, serG].forEach((g) => g.children.forEach((m, i) => { m.userData.base = m.position.clone(); m.userData.side = m.position.x >= 0.05 ? 1 : m.position.x <= -0.05 ? -1 : (i % 2 ? 1 : -1); movers.push(m); }));
  golG.userData.base = golG.position.clone(); golG.userData.side = 1; movers.push(golG);

  let camReturn = false, cutOn = false, cutC = 10, mit = 0, mitState = "idle", hold = 0, isolated = false, selected = null, hovered = null, fitDist = 10;
  const focus = new THREE.Vector3(), camDir = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), mtx = new THREE.Matrix4(), qI = new THREE.Quaternion(), sv = new THREE.Vector3();
  const HZ = new THREE.Color(0xf2c230), WH = new THREE.Color(0xffffff);
  const phaseEl = $("#cellPhase"), liveEl = $("#cellLive"), isoBtn = $('.tools [data-act="isolate"]', el);

  function highlight() {
    Object.entries(reg).forEach(([k, r]) => r.mats.forEach((m) => {
      if (k === selected) { m.emissive.copy(HZ); m.emissiveIntensity = 0.4; }
      else if (k === hovered) { m.emissive.copy(WH); m.emissiveIntensity = 0.2; }
      else { m.emissive.copy(m.userData.baseEm); m.emissiveIntensity = m.userData.baseEi; }
    }));
    rimMat.uniforms.uColor.value.set(selected === "membrane" ? 0xf2c230 : 0xfff6e1);
    Object.values(dotMats).forEach((m) => { const k = m.userData.key; m.uniforms.uHi.value = k === selected ? 2 : k === hovered ? 1 : 0; });
    Object.values(lineMats).forEach((m) => { const k = m.userData.key; m.color.set(k === selected ? 0xf2c230 : k === hovered ? 0x11171e : 0x6b7078); m.opacity = k === selected || k === hovered ? 0.9 : m.userData.op; });
    $$("#orgList button").forEach((b) => { const on = b.dataset.k === selected; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  }
  const panel = $("#cellPanel");
  function renderPanel() {
    const o = ORGANELLES[selected];
    if (!o) {
      panel.innerHTML = `<div class="label">Organelle</div><p class="empty">Hover any structure through the membrane, or open the cell with Cutaway. Select one, then Isolate to study it alone.</p>`;
      return;
    }
    const idx = ORG_ORDER.indexOf(selected);
    panel.innerHTML = `<div class="label">${idx >= 0 ? pad2(idx + 1) : "M"} / ORG · GRI-B-0031</div>
      <h3>${o.en}</h3><div class="zh-name">${o.zh}</div><p>${o.fn}</p>
      <table class="spec"><tr><td>Scale</td><td>${o.size}</td></tr><tr><td>Count</td><td>${o.count}</td></tr><tr><td>View</td><td>${isolated ? "Isolated" : cutOn ? "Cutaway" : "Whole cell"}</td></tr></table>`;
  }
  const canIsolate = () => !!selected && mitState === "idle" && selected !== "chromo";
  function select(k) {
    selected = selected === k ? null : k;
    if (isolated) setIsolate(!!selected);
    isoBtn.disabled = !canIsolate() && !isolated;
    highlight(); renderPanel();
  }
  function setIsolate(on) {
    isolated = on && !!selected;
    Object.entries(reg).forEach(([k, r]) => r.roots.forEach((o) => { o.visible = !isolated || k === selected; }));
    if (isolated && (selected === "nucleolus" || selected === "chromatin")) { nucG.visible = true; nucleus.visible = false; pores.visible = false; }
    else { nucleus.visible = true; pores.visible = true; }
    if (!isolated) { applyMitosisVisibility(); camReturn = true; }
    spindle.visible = false;
    setActBtn(el, "isolate", isolated, isolated ? "Show all" : "Isolate");
    isoBtn.disabled = !isolated && !canIsolate();
    renderPanel();
  }

  $("#orgList").innerHTML = ORG_ORDER.map((k, i) => `<button data-k="${k}" aria-pressed="false"><i>${pad2(i + 1)}</i><span>${ORGANELLES[k].en}</span><span class="zh">${ORGANELLES[k].zh}</span></button>`).join("");
  $("#orgList").addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (b) select(b.dataset.k); });

  const visibleDeep = (o) => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
  function pick(ray) {
    const list = [];
    Object.values(reg).forEach((r) => r.pick.forEach((m) => { if (visibleDeep(m)) list.push(m); }));
    memGeo.computeBoundingSphere(); ves.computeBoundingSphere(); ribo.computeBoundingSphere();
    let memHit = null;
    for (const h of ray.intersectObjects(list, false)) {
      if ((h.object.material.clippingPlanes || []).length && cutPlane.distanceToPoint(h.point) < 0) continue;
      if (h.object.userData.key === "membrane") { memHit = memHit || h; continue; }
      return h.object.userData.key;
    }
    return memHit ? "membrane" : null;
  }
  S.onHover = (ray, xy) => {
    const k = ray ? pick(ray) : null;
    if (k !== hovered) { hovered = k; highlight(); }
    el.style.cursor = k ? "pointer" : "grab";
    if (k) S.tip(`${ORGANELLES[k].en} <span class="zh">${ORGANELLES[k].zh}</span>`, xy); else S.tip(null);
  };
  S.onClick = (ray) => {
    const k = pick(ray);
    if (k) select(k);
    else if (selected && !isolated) select(selected);
  };

  const posAttr = memGeo.attributes.position;
  function deformMembrane(t, SX, P) {
    const a = posAttr.array;
    for (let i = 0; i < a.length; i += 3) {
      let x = memBase[i], y = memBase[i + 1], z = memBase[i + 2];
      const n = 1 + 0.022 * Math.sin(x * 2.1 + t * 0.7) * Math.sin(y * 1.8 + t * 0.5) + 0.016 * Math.sin(z * 2.7 - t * 0.6 + x);
      x *= n; y *= n; z *= n;
      if (SX > 0.0001 || P > 0.0001) {
        const x2 = x + Math.tanh(x * 1.4) * SX, k = 1 - P * 0.9 * Math.exp(-(x2 * x2) / 1.1);
        x = x2; y *= k; z *= k;
      }
      a[i] = x; a[i + 1] = y; a[i + 2] = z;
    }
    posAttr.needsUpdate = true;
    memGeo.computeVertexNormals();
    memGeo.boundingSphere = null;
  }

  const seg = (v, a, b) => ease(clamp((v - a) / (b - a), 0, 1));
  const PH = [[0.0, "Interphase", "间期"], [0.08, "Prophase", "前期"], [0.3, "Metaphase", "中期"], [0.46, "Anaphase", "后期"], [0.62, "Telophase", "末期"], [0.76, "Cytokinesis", "胞质分裂"]];
  function applyMitosisVisibility() {
    if (isolated) return;
    const env = 1 - seg(mit, 0.1, 0.26);
    nucG.visible = env > 0.01; rerG.visible = env > 0.01;
    chromoG.visible = mit > 0.1 && mit < 0.92;
    daughters.forEach((d) => (d.visible = mit > 0.7));
    cen2.visible = mit > 0.06;
  }
  let lastPhase = "";
  function applyMitosis() {
    const env = 1 - seg(mit, 0.1, 0.26);
    nucG.scale.setScalar(Math.max(env, 0.001));
    rerG.scale.setScalar(Math.max(0.3 + 0.7 * env, 0.001));
    chromG.scale.setScalar(1 - seg(mit, 0.04, 0.14) * 0.3);
    const pole = seg(mit, 0.06, 0.3), split = seg(mit, 0.62, 0.9), pinch = seg(mit, 0.66, 0.95), SX = split * 1.25, poleX = 2.1 + SX * 0.55;
    cen1.position.lerpVectors(CEN, tmp.set(-poleX, 0, 0), pole);
    cen2.position.lerpVectors(CEN, tmp.set(poleX, 0, 0), pole);
    const appear = seg(mit, 0.12, 0.3), apart = seg(mit, 0.46, 0.66), fade = 1 - seg(mit, 0.78, 0.9), scat = 1 - seg(mit, 0.18, 0.32);
    chromatids.forEach((m) => {
      const { y, z, side, len } = m.userData;
      m.position.set(side * (0.07 + apart * (1.55 + SX * 0.5)) + scat * side * 0.4, y * (1 - apart * 0.35) + scat * 0.3 * Math.sin(y * 9), z * (1 - apart * 0.35));
      m.rotation.z = side * 0.32 * (1 - apart);
      const s = Math.max(appear * fade, 0.001);
      m.scale.set(s, len * s, s);
    });
    const spOp = seg(mit, 0.22, 0.34) * (1 - seg(mit, 0.7, 0.84));
    spindle.material.opacity = spOp * 0.5; spindle.visible = spOp > 0.01 && !isolated;
    if (spindle.visible) {
      let o = 0;
      chromatids.forEach((m) => { const p = m.userData.side < 0 ? cen1.position : cen2.position; spPos.set([p.x, p.y, p.z, m.position.x, m.position.y, m.position.z], o); o += 6; });
      astral.forEach((d, i) => { const c = i % 2 ? cen2.position : cen1.position, sx = i % 2 ? 1 : -1; spPos.set([c.x, c.y, c.z, c.x + Math.abs(d.x) * sx, c.y + d.y, c.z + d.z], o); o += 6; });
      spindleGeo.attributes.position.needsUpdate = true;
    }
    const dn = seg(mit, 0.72, 0.9);
    daughters.forEach((d) => { d.position.set(d.userData.sx * (1.45 + SX * 0.9), 0.05, 0); d.scale.setScalar(Math.max(dn, 0.001)); });
    movers.forEach((m) => { const b = m.userData.base; m.position.set(b.x + m.userData.side * (SX * 1.05 + pinch * 0.35), b.y * (1 - pinch * 0.3), b.z * (1 - pinch * 0.3)); });
    cell.scale.setScalar(1 - 0.17 * split);
    applyMitosisVisibility();
    let ph = PH[0];
    if (mitState !== "idle") PH.forEach((p) => { if (mit >= p[0]) ph = p; });
    const label = `${ph[1]} · ${ph[2]}`;
    if (label !== lastPhase) { lastPhase = label; phaseEl.textContent = label; }
    return { SX, pinch };
  }

  // HUD overlay (DOM), same grammar as Fig. 02: crosshairs, dotted guides, brackets, readouts, ticker, reticle on the selection
  const chud = document.createElement("div"); chud.className = "dna-hud cell-hud"; chud.setAttribute("aria-hidden", "true");
  const ccross = Array.from({ length: 11 }, () => `<i class="x" style="left:${(8 + rnd() * 84).toFixed(1)}%;top:${(14 + rnd() * 72).toFixed(1)}%"></i>`).join("");
  const cread = ORG_ORDER.map((k, i) => `${pad2(i + 1)} ${ORGANELLES[k].en.toUpperCase()} · ${ORGANELLES[k].size}`).join("   /   ");
  chud.innerHTML = `${ccross}<i class="guide g1"></i><i class="guide g2"></i><i class="brk tl"></i><i class="brk br"></i>
    <div class="read gc"><span>Viability</span><b>98.6%</b></div><div class="read at"><span>Doubling time</span><b>22 h</b></div>
    <div class="side l">Cell line / GRI-B-0031</div><div class="side r">Subject / 0217</div>
    <div class="ticker"><span>${cread}   /   ${cread}</span></div>
    <div class="reticle"><svg viewBox="-110 -110 220 220"><defs><pattern id="cellTri" width="16" height="27.7" patternUnits="userSpaceOnUse"><path d="M0 0 L16 0 M0 0 L8 13.85 L16 0 M8 13.85 L0 27.7 M8 13.85 L16 27.7 M0 13.85 L16 13.85" stroke="#11171E" stroke-width=".35" fill="none" opacity=".35"/></pattern><clipPath id="cellClip"><circle r="78"/></clipPath></defs>
      <circle r="78" fill="url(#cellTri)" clip-path="url(#cellClip)"/><circle r="78" fill="none" stroke="#11171E" stroke-width=".7"/>
      <circle r="84" fill="none" stroke="#11171E" stroke-width=".6" stroke-dasharray="1 3"/><path d="M-96 0 A96 96 0 0 1 60 -75" fill="none" stroke="#11171E" stroke-width="1" stroke-dasharray="1.2 2.4"/>
      <path d="M96 0 A96 96 0 0 1 -60 75" fill="none" stroke="#11171E" stroke-width="1" stroke-dasharray="1.2 2.4"/><line x1="0" y1="-78" x2="0" y2="78" stroke="#11171E" stroke-width=".6"/>
      <path d="M0 -102 l-4 -7 h8 z M0 102 l-4 7 h8 z" fill="#11171E"/></svg><span class="tag t1" id="cellRetA">ORG</span><span class="tag t2" id="cellRetB">--</span></div>`;
  el.appendChild(chud);
  const cret = $(".reticle", chud), cretA = $("#cellRetA", chud), cretB = $("#cellRetB", chud);
  const rBox = new THREE.Box3(), rC = new THREE.Vector3(), rS = new THREE.Sphere();
  function placeCellReticle() {
    const k = selected || hovered;
    if (!k || k === "membrane" || !reg[k]) { cret.classList.remove("on"); return; }
    rBox.makeEmpty(); reg[k].roots.forEach((o) => { if (visibleDeep(o)) rBox.expandByObject(o); });
    if (rBox.isEmpty()) { cret.classList.remove("on"); return; }
    rBox.getBoundingSphere(rS); const r = clamp(rS.radius, 0.25, 1.6);
    rC.copy(rS.center).project(camera); const px = (rC.x * 0.5 + 0.5) * S.w, py = (-rC.y * 0.5 + 0.5) * S.h;
    const pxR = (r / (camera.position.distanceTo(rS.center) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))) * S.h * 0.5;
    cret.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`;
    cret.style.width = cret.style.height = clamp(pxR * 2.4, 90, S.h * 0.8).toFixed(0) + "px";
    const i = ORG_ORDER.indexOf(k); cretA.textContent = `${i >= 0 ? pad2(i + 1) : "M"} / ${ORGANELLES[k].zh}`; cretB.textContent = ORGANELLES[k].en;
    cret.classList.add("on");
  }

  function fit() { const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); fitDist = 1.18 * Math.max(3.6 / tan, 3.9 / (tan * camera.aspect)); }
  function resetCam() { fit(); camera.position.set(fitDist * 0.32, fitDist * 0.22, fitDist * 0.92); controls.target.set(0, 0, 0); controls.update(); }
  S.onResize = () => { const first = !S.sized; S.sized = true; if (first || !S.interacted) resetCam(); else fit(); };

  el.querySelector(".tools").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-act]");
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === "cut") { cutOn = !cutOn; setActBtn(el, "cut", cutOn); renderPanel(); }
    if (act === "mitosis") {
      if (isolated) setIsolate(false);
      if (mitState === "idle" || mitState === "back") { mitState = "fwd"; setActBtn(el, "mitosis", true, "Dividing"); }
      else mitState = "back";
      isoBtn.disabled = true;
    }
    if (act === "isolate") { setIsolate(!isolated); S.interacted = false; }
    if (act === "reset") {
      cutOn = false; setActBtn(el, "cut", false);
      if (isolated) setIsolate(false);
      if (mitState !== "idle") mitState = "back";
      if (selected) select(selected);
      S.interacted = false; resetCam();
    }
  });

  S.update = (dt, t) => {
    if (mitState === "fwd") { mit = Math.min(1, mit + dt / (REDUCED ? 3 : 7)); if (mit >= 1) { mitState = "hold"; hold = 1.8; } }
    else if (mitState === "hold") { hold -= dt; if (hold <= 0) mitState = "back"; }
    else if (mitState === "back") {
      mit = Math.max(0, mit - dt / (REDUCED ? 2 : 4.2));
      if (mit <= 0) { mitState = "idle"; setActBtn(el, "mitosis", false, "Mitosis"); isoBtn.disabled = !canIsolate(); }
    }
    const { SX, pinch } = applyMitosis();
    deformMembrane(REDUCED ? 0 : t, SX, pinch);

    // cutaway plane always faces the camera
    camDir.subVectors(camera.position, controls.target).normalize();
    cutC += ((cutOn ? 0.12 : 10) - cutC) * Math.min(1, dt * 2.4);
    cutPlane.normal.copy(camDir).negate();
    cutPlane.constant = cutC + camDir.dot(controls.target);

    if (!REDUCED && !isolated) cell.rotation.y += dt * 0.07;
    mitoG.children.forEach((m, i) => { m.rotation.x += dt * 0.12 * (i % 2 ? 1 : -1); m.position.y = m.userData.base.y * (1 - pinch * 0.3) + Math.sin(t * 0.6 + m.userData.phase) * 0.05; });
    nucleolus.rotation.y += dt * 0.1;
    chromG.rotation.y -= dt * 0.04;
    golG.rotation.z = 0.9 + Math.sin(t * 0.4) * 0.04;
    vesPaths.forEach((p, i) => {
      p.t += dt * p.sp * (REDUCED ? 0.3 : 1); if (p.t > 1) p.t -= 1;
      const s = p.s * Math.sin(Math.PI * Math.min(1, p.t * 1.1)) + 0.0001;
      tmp.lerpVectors(p.a, p.b, ease(p.t)); tmp.x += Math.sign(tmp.x || 1) * SX;
      mtx.compose(tmp, qI, sv.set(s, s, s)); ves.setMatrixAt(i, mtx);
    });
    ves.instanceMatrix.needsUpdate = true;
    if (SX > 0.0001 || ribo.userData.moved) {
      riboBase.forEach((b, i) => { mtx.makeTranslation(b.x + Math.sign(b.x || 1) * SX * 1.05, b.y * (1 - pinch * 0.3), b.z * (1 - pinch * 0.3)); ribo.setMatrixAt(i, mtx); });
      ribo.instanceMatrix.needsUpdate = true; ribo.userData.moved = SX > 0.0001;
    }
    if (isolated && selected) {
      const box = new THREE.Box3();
      reg[selected].roots.forEach((o) => { if (visibleDeep(o)) box.expandByObject(o); });
      if (!box.isEmpty()) {
        box.getCenter(focus);
        controls.target.lerp(focus, Math.min(1, dt * 3));
        if (!S.interacted) {
          const want = clamp(box.getSize(tmp2).length() * 1.6, 3.4, fitDist), d = camera.position.distanceTo(controls.target);
          camera.position.sub(controls.target).setLength(lerp(d, want, Math.min(1, dt * 2))).add(controls.target);
        }
      }
    } else {
      controls.target.lerp(tmp.set(0, 0, 0), Math.min(1, dt * 2.5));
      if (camReturn) {
        const d = camera.position.distanceTo(controls.target);
        camera.position.sub(controls.target).setLength(lerp(d, fitDist, Math.min(1, dt * 2.5))).add(controls.target);
        if (Math.abs(d - fitDist) < 0.03) camReturn = false;
      }
    }
    syncInst(ribo, riboPts); syncInst(ves, vesPts, true);
    cutU.value.set(cutPlane.normal.x, cutPlane.normal.y, cutPlane.normal.z, cutPlane.constant);
    { const dist = camera.position.distanceTo(controls.target), sc = S.h * S.renderer.getPixelRatio() * 0.5 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      Object.values(dotMats).forEach((m) => { const u = m.uniforms; u.uScale.value = sc; u.uNear.value = dist - 2.6; u.uFar.value = dist + 2.6; }); }
    placeCellReticle();
    const lt = mitState === "idle" ? "Live culture · 37 °C" : "Division · GRI-B-0031";
    if (liveEl.textContent !== lt) liveEl.textContent = lt;
  };

  highlight(); renderPanel();
  S.ready();
}

/* =====================================================================
   BOOT
   ===================================================================== */
function viewerError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("err");
  const l = $(".loading", el);
  if (l) { l.classList.remove("gone"); l.innerHTML = msg; }
  $$(".tools button", el).forEach((b) => (b.disabled = true));
}
function emptyPanels() {
  const d = $("#dnaPanel"), c = $("#cellPanel");
  if (d && !d.innerHTML.trim()) d.innerHTML = `<div class="label">Selected base pair</div><p class="empty">The 3D view is unavailable. Click a letter in the read below to see its locus.</p>`;
  if (c && !c.innerHTML.trim()) c.innerHTML = `<div class="label">Organelle</div><p class="empty">The 3D view is unavailable on this device.</p>`;
}

initStudyTable();
initIdeogram();
initHeatmap();
initCampus();
initWorldMap();

(async () => {
  const hasGL = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  if (!hasGL) {
    ["dnaViewer", "cellViewer"].forEach((id) => viewerError(id, "3D needs WebGL, which this browser has switched off.<br>The rest of the page works without it."));
    emptyPanels();
    return;
  }
  try {
    THREE = await import("three");
    [{ OrbitControls }, { RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([
      import("three/addons/controls/OrbitControls.js"),
      import("three/addons/environments/RoomEnvironment.js"),
      import("three/addons/geometries/RoundedBoxGeometry.js"),
    ]);
  } catch (err) {
    ["dnaViewer", "cellViewer"].forEach((id) => viewerError(id, "The 3D library could not load (offline?).<br>Reload to try again."));
    emptyPanels();
    return;
  }
  for (const [id, fn] of [["dnaViewer", initDNA], ["cellViewer", initCell]]) {
    try { fn(); } catch (err) { console.warn(err); viewerError(id, "This 3D view could not start on this device."); }
  }
  emptyPanels();
})();
