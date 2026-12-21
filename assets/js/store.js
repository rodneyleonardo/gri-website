// GRI Sleeve Store: catalogue, product configurator, cart and concept checkout.
// Fictional. Collects no personal data; the cart lives in localStorage via GRI.cart (site.js).
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const yen = (n) => "¥ " + Math.round(n).toLocaleString("en-US");
  const IMG = "assets/img/";
  const SEAL = "assets/brand/mark.svg";
  const BADGE = IMG + "biostatic-badge.png";
  const now = new Date();
  const YYMM = String(now.getFullYear()).slice(2) + String(now.getMonth() + 1).padStart(2, "0");

  /* ---------- option tables ---------- */
  const SKIN = [
    { n: "Tone 01", c: "#F1D8C4" }, { n: "Tone 02", c: "#E6BE9E" }, { n: "Tone 03", c: "#CF9E78" },
    { n: "Tone 04", c: "#AE7952" }, { n: "Tone 05", c: "#875839" }, { n: "Tone 06", c: "#5B3C29" },
  ];
  const EYES = [
    { n: "Brown", c: "#5A3A22", p: 0 }, { n: "Black", c: "#1E1A18", p: 0 }, { n: "Hazel", c: "#8A6A3A", p: 0 },
    { n: "Grey", c: "#8D949B", p: 40000 }, { n: "Blue", c: "#5C7FA3", p: 40000 }, { n: "Green", c: "#5F7F5A", p: 40000 },
  ];
  const HAIR = [
    { n: "Black", c: "#1A1714", p: 0 }, { n: "Dark brown", c: "#3B2A20", p: 0 }, { n: "Chestnut", c: "#6B4128", p: 0 },
    { n: "Ash", c: "#9A9086", p: 0 }, { n: "Platinum", c: "#DCD5C6", p: 20000 }, { n: "None", c: null, p: 0 },
  ];
  const AGES = [
    { v: 18, p: 60000, d: 0 }, { v: 25, p: 0, d: 0 }, { v: 32, p: 120000, d: 30 }, { v: 40, p: 240000, d: 60 },
  ];
  const BUILDS = [
    { k: "lean", n: "Lean", f: 0.86, p: 0 }, { k: "standard", n: "Standard", f: 1, p: 0 },
    { k: "athletic", n: "Athletic", f: 1.12, p: 180000 }, { k: "dense", n: "Dense", f: 1.24, p: 90000 },
  ];
  const ENH = [
    { k: "immune", code: "IM-4", n: "Immune pack", zh: "免疫包", d: "Adaptive immunity pre-primed against 212 catalogued pathogens.", p: 320000 },
    { k: "sleep", code: "SR-5", n: "Sleep reduction", zh: "睡眠缩减", d: "Full restoration in five hours. Dreams shortened, not removed.", p: 540000 },
    { k: "cold", code: "CT-2", n: "Cold tolerance", zh: "耐寒", d: "Brown fat ratio raised 3×. Comfortable to −20°C without layers.", p: 260000 },
    { k: "telomere", code: "TH-1", n: "Telomere hold", zh: "端粒维持", d: "Cellular ageing slowed to 0.6× for the first forty years.", p: 880000 },
    { k: "optic", code: "OS-3", n: "Optic sharpening", zh: "视觉增强", d: "Fourth cone type. 20/10 acuity. Fluorescent light becomes unpleasant.", p: 410000 },
    { k: "myo", code: "MY-1", n: "Myostatin dampening", zh: "肌肉增益", d: "Lean mass +18% with no training load. Appetite +22%.", p: 380000 },
  ];

  /* ---------- catalogue ---------- */
  const PRODUCTS = [
    {
      id: "m0217", code: "0217", line: "base", sub: "BASE SUBJECT", name: "Base Subject M-0217", zh: "标准基体 · 男",
      sex: "M", grade: "consumer", price: 1280000, lead: 240, stock: ["In growth · 14", "live"],
      img: "products/m0217", pose: "fetal", h: 180, hr: [172, 190], build: "standard", skin: 1, hair: 0, eye: 0, age: 25,
      desc: "The reference unit. Every other line is measured against this one. Balanced, quiet, easy to decant.",
      genome: "GRI-H ref. 0217 · XY · 3.1 Gb", mass: "71 kg at decant",
    },
    {
      id: "f0218", code: "0218", line: "base", sub: "BASE SUBJECT", name: "Base Subject F-0218", zh: "标准基体 · 女",
      sex: "F", grade: "consumer", price: 1280000, lead: 240, stock: ["In growth · 11", "live"],
      img: "products/f0218", pose: "fetal", h: 168, hr: [158, 178], build: "standard", skin: 0, hair: 1, eye: 0, age: 25,
      desc: "Female reference unit, sequenced alongside 0217. Same film, same shelf life, same silence.",
      genome: "GRI-H ref. 0218 · XX · 3.0 Gb", mass: "58 kg at decant",
    },
    {
      id: "a0301", code: "0301", line: "athlete", sub: "ATHLETE SUBJECT", name: "Athlete A-0301", zh: "运动系列",
      sex: "M", grade: "consumer", price: 2460000, lead: 300, stock: ["Waitlist · 3", ""],
      img: "products/a0301", pose: "seated", h: 186, hr: [176, 198], build: "athletic", skin: 2, hair: 0, eye: 0, age: 25, incl: ["myo"],
      desc: "Fast-twitch dominant, VO₂ max 78 at decant. Arrives conditioned. Needs feeding within the hour.",
      genome: "GRI-H ref. 0217-A · XY · 3.1 Gb", mass: "84 kg at decant",
    },
    {
      id: "l0412", code: "0412", line: "longevity", sub: "LONGEVITY SUBJECT", name: "Longevity L-0412", zh: "长寿系列",
      sex: "F", grade: "consumer", price: 3900000, lead: 360, stock: ["Last 2 vats", "hz"],
      img: "products/l0412", pose: "straight", h: 172, hr: [160, 182], build: "lean", skin: 3, hair: 3, eye: 3, age: 25, incl: ["telomere", "immune"],
      desc: "Built to be kept. Telomere hold and immune pack as standard. Projected service life: 140 years.",
      genome: "GRI-H ref. 0412 · XX · 3.0 Gb", mass: "57 kg at decant",
    },
    {
      id: "n0233", code: "0233", line: "northern", sub: "NORTHERN SUBJECT", name: "Northern N-0233", zh: "寒带系列",
      sex: "M", grade: "consumer", price: 1740000, lead: 260, stock: ["In growth · 9", "live"],
      img: "products/n0233", pose: "seated", h: 182, hr: [172, 192], build: "dense", skin: 0, hair: 3, eye: 3, age: 32, incl: ["cold"],
      desc: "Developed for the Harbin and Ürümqi offices. Cold tolerance as standard. Shivers at −20°C, not before.",
      genome: "GRI-H ref. 0233 · XY · 3.1 Gb", mass: "86 kg at decant",
    },
    {
      id: "c0160", code: "0160", line: "compact", sub: "COMPACT SUBJECT", name: "Compact C-0160", zh: "紧凑型",
      sex: "Any", grade: "clinical", price: 960000, lead: 200, stock: ["In stock · 6", "live"],
      img: "products/c0160", pose: "fetal", h: 160, hr: [150, 166], build: "lean", skin: 2, hair: 0, eye: 2, age: 25,
      desc: "Rapid-deploy sleeve for clinical re-sleeving. Fits a standard courier pod. Rated 48 h cold-chain.",
      genome: "GRI-H ref. 0160 · selectable · 3.0 Gb", mass: "49 kg at decant",
    },
    {
      id: "r0500", code: "0500", line: "research", sub: "RESEARCH SUBJECT", name: "Research R-0500", zh: "科研级",
      sex: "Any", grade: "research", price: 880000, lead: 180, stock: ["Institutions only", ""],
      img: "products/r0500", pose: "straight", h: 175, hr: [165, 185], build: "standard", skin: 1, hair: 0, eye: 0, age: 25, noEnh: true,
      desc: "Unmodified by protocol. Sold to accredited institutions for longitudinal study. Specimen tag GRI-C112.",
      genome: "GRI-H ref. 0500 · selectable · 3.1 Gb", mass: "64 kg at decant",
    },
    {
      id: "b0000", code: "0000", line: "bespoke", sub: "BESPOKE SUBJECT", name: "Bespoke B-0000", zh: "定制系列",
      sex: "Any", grade: "consumer", price: 4800000, lead: 420, stock: ["Made to order", ""],
      img: "products/b0000", pose: "fetal", h: 178, hr: [150, 200], build: "standard", skin: 3, hair: 2, eye: 2, age: 25,
      desc: "Every parameter open, full height range, any enhancement. Includes two consultations with the B2 design desk.",
      genome: "GRI-H ref. client-selected · 3.0–3.1 Gb", mass: "Per specification",
    },
    {
      id: "a0302", code: "0302", line: "athlete", sub: "ATHLETE SUBJECT", name: "Athlete A-0302", zh: "运动系列 · 女",
      sex: "F", grade: "consumer", price: 2460000, lead: 300, stock: ["In growth · 5", "live"],
      img: "products/a0302", pose: "seated", h: 174, hr: [164, 186], build: "athletic", skin: 1, hair: 0, eye: 1, age: 25, incl: ["myo"],
      desc: "Female athlete line. Endurance biased, resting heart rate 44. Recovers from a marathon overnight.",
      genome: "GRI-H ref. 0218-A · XX · 3.0 Gb", mass: "66 kg at decant",
    },
    {
      id: "l0413", code: "0413", line: "longevity", sub: "LONGEVITY SUBJECT", name: "Longevity L-0413", zh: "长寿系列 · 男",
      sex: "M", grade: "consumer", price: 3900000, lead: 360, stock: ["Waitlist · 7", ""],
      img: "products/l0413", pose: "straight", h: 178, hr: [168, 188], build: "lean", skin: 2, hair: 3, eye: 3, age: 25, incl: ["telomere", "immune"],
      desc: "Male counterpart to 0412. Low inflammation profile, slow resting metabolism, quiet in every sense.",
      genome: "GRI-H ref. 0413 · XY · 3.1 Gb", mass: "64 kg at decant",
    },
    {
      id: "n0234", code: "0234", line: "northern", sub: "NORTHERN SUBJECT", name: "Northern N-0234", zh: "寒带系列 · 女",
      sex: "F", grade: "consumer", price: 1740000, lead: 260, stock: ["In growth · 6", "live"],
      img: "products/n0234", pose: "fetal", h: 172, hr: [162, 182], build: "dense", skin: 0, hair: 3, eye: 3, age: 32, incl: ["cold"],
      desc: "Cold-climate female line for the northern offices. Dense frame, thick dermis, steady at −20°C.",
      genome: "GRI-H ref. 0234 · XX · 3.0 Gb", mass: "74 kg at decant",
    },
    {
      id: "c0161", code: "0161", line: "compact", sub: "COMPACT SUBJECT", name: "Compact C-0161", zh: "紧凑型 · 男",
      sex: "M", grade: "clinical", price: 960000, lead: 200, stock: ["In stock · 4", "live"],
      img: "products/c0161", pose: "fetal", h: 164, hr: [156, 170], build: "lean", skin: 1, hair: 0, eye: 0, age: 25,
      desc: "Male compact sleeve for clinical re-sleeving. Same pod footprint as 0160, 48 h cold-chain rating.",
      genome: "GRI-H ref. 0161 · XY · 3.1 Gb", mass: "54 kg at decant",
    },
    {
      id: "r0501", code: "0501", line: "research", sub: "RESEARCH SUBJECT", name: "Research R-0501", zh: "科研级 · 女",
      sex: "F", grade: "research", price: 880000, lead: 180, stock: ["Institutions only", ""],
      img: "products/r0501", pose: "straight", h: 166, hr: [156, 176], build: "standard", skin: 1, hair: 0, eye: 0, age: 25, noEnh: true,
      desc: "Paired control for 0500. Unmodified by protocol, sold with full lineage record. Specimen tag GRI-C113.",
      genome: "GRI-H ref. 0501 · XX · 3.0 Gb", mass: "56 kg at decant",
    },
    {
      id: "b0001", code: "0001", line: "bespoke", sub: "BESPOKE SUBJECT", name: "Bespoke B-0001", zh: "定制系列 · 示例",
      sex: "Any", grade: "consumer", price: 5200000, lead: 420, stock: ["Made to order", ""],
      img: "products/b0001", pose: "fetal", h: 176, hr: [150, 200], build: "lean", skin: 5, hair: 4, eye: 3, age: 25, incl: ["optic"],
      desc: "A finished bespoke commission shown with the client's consent: deep skin, platinum hair, grey eyes, optic pack.",
      genome: "GRI-H ref. client-selected · 3.0 Gb", mass: "Per specification",
    },
  ];
  const BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
  const LINES = [["all", "All"], ["base", "Base"], ["athlete", "Athlete"], ["longevity", "Longevity"], ["northern", "Northern"], ["compact", "Compact"], ["research", "Research"], ["bespoke", "Bespoke"]];
  const SEXES = [["all", "All"], ["M", "Male"], ["F", "Female"], ["Any", "Selectable"]];
  const GRADES = [["all", "All"], ["consumer", "Consumer"], ["clinical", "Clinical"], ["research", "Research"]];
  const GRADE_N = { consumer: "Consumer grade", clinical: "Clinical grade", research: "Research grade" };

  /* ---------- small utilities ---------- */
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Code 128-style barcode: real start/stop guards, deterministic 11-module glyphs per character.
  const GLYPHS = (() => {
    const out = [];
    for (let i = 0; i < 4096; i++) {
      const w = [0, 1, 2, 3, 4, 5].map((k) => ((i >> (k * 2)) & 3) + 1);
      if (w.reduce((a, b) => a + b, 0) === 11) out.push(w);
    }
    return out;
  })();
  function barcode(text, cls = "") {
    const seq = [[2, 1, 1, 2, 1, 4]];
    let check = 104;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      seq.push(GLYPHS[(c * 7919) % GLYPHS.length]);
      check += (c - 32) * (i + 1);
    }
    seq.push(GLYPHS[(check % 103) * 37 % GLYPHS.length]);
    seq.push([2, 3, 3, 1, 1, 1, 2]);
    let x = 10, rects = "";
    seq.forEach((g) => g.forEach((w, j) => { if (j % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="40"/>`; x += w; }));
    const W = x + 10;
    return `<svg class="${cls}" viewBox="0 0 ${W} 40" preserveAspectRatio="none" shape-rendering="crispEdges" aria-label="Barcode ${esc(text)}" role="img"><g fill="#11171E">${rects}</g></svg>`;
  }

  /* ---------- configuration ---------- */
  function defaults(p) {
    return { sex: p.sex === "Any" ? (TALENT_SEX[p.id] || "F") : p.sex, age: p.age, h: p.h, build: p.build, skin: p.skin, eye: p.eye, hair: p.hair, enh: [] };
  }
  const isDefault = (p, c) => JSON.stringify(c) === JSON.stringify(defaults(p));
  function serial(p, c) {
    const letter = isDefault(p, c) ? "A" : String.fromCharCode(66 + (hash(p.id + JSON.stringify(c)) % 25));
    return `GRI-H-${p.code}-${YYMM}-${letter}`;
  }
  const bagSize = (c) => `${c.h}×${Math.round(c.h * 0.528)} CM`;
  function priceOf(p, c) {
    let t = p.price;
    // surcharges apply only when a parameter departs from the line's reference unit
    if (c.age !== p.age) t += AGES.find((a) => a.v === c.age).p;
    if (c.build !== p.build) t += BUILDS.find((b) => b.k === c.build).p;
    if (c.eye !== p.eye) t += EYES[c.eye].p;
    if (c.hair !== p.hair) t += HAIR[c.hair].p;
    t += Math.abs(c.h - p.h) * 6000;
    c.enh.forEach((k) => { if (!(p.incl || []).includes(k)) t += ENH.find((e) => e.k === k).p; });
    return t;
  }
  function leadOf(p, c) { return p.lead + Math.max(0, AGES.find((a) => a.v === c.age).d - AGES.find((a) => a.v === p.age).d) + c.enh.length * 10; }
  function cfgSummary(p, c) {
    const parts = [c.sex === "M" ? "Male" : "Female", `Age ${c.age}`, `${c.h} cm`, BUILDS.find((b) => b.k === c.build).n, SKIN[c.skin].n, `${EYES[c.eye].n} eyes`, HAIR[c.hair].n === "None" ? "No hair" : `${HAIR[c.hair].n} hair`];
    const enh = [...(p.incl || []), ...c.enh.filter((k) => !(p.incl || []).includes(k))];
    if (enh.length) parts.push(enh.map((k) => ENH.find((e) => e.k === k).code).join(" + "));
    return parts.join(" · ");
  }

  /* ---------- frosted bag render ---------- */
  /* ---------- photoreal configuration (v02) ---------- */
  const CFG = IMG + "config/";
  const SKIN_IMG = (i) => `${CFG}skin-${i + 1}.jpg`;
  const EYE_IMG = (i) => `${CFG}eye-${EYES[i].n.toLowerCase()}.jpg`;
  const HAIR_IMG = (i) => `${CFG}hair-${HAIR[i].n.toLowerCase().replace(/\s+/g, "")}.jpg`;
  const ENH_IMG = (k) => `${CFG}enh-${k}.jpg`;
  // One photographed sleeve per sex x build; a product shows its own photo when the config matches it.
  const TALENT_SEX = { c0160: "F", r0500: "M", b0000: "M" };
  const BODY = {
    "M-lean": "c0161", "M-standard": "m0217", "M-athletic": "a0301", "M-dense": "n0233",
    "F-lean": "l0412", "F-standard": "f0218", "F-athletic": "a0302", "F-dense": "n0234",
  };
  // v03: every product is photographed at all four builds with the same talent.
  function bodyId(p, c) {
    const d = defaults(p);
    if (c.sex === d.sex) return c.build === p.build ? p.id : `${p.id}-${c.build}`;
    return BODY[`${c.sex}-${c.build}`] || p.id;
  }
  function sameTalent(p, c) { return c.sex === defaults(p).sex; }
  function bodyImg(p, c, sm) { return `${IMG}products/${bodyId(p, c)}${sm ? "-sm" : ""}.jpg`; }
  function bag(p, c) {
    return `<img class="body-ph" src="${bodyImg(p, c, true)}" alt="${esc(p.name)} as configured, sealed in GRI biostatic film" loading="lazy">`;
  }
  function stage(p, c) {
    const tiles = [
      [SKIN_IMG(c.skin), "Skin", SKIN[c.skin].n],
      [EYE_IMG(c.eye), "Eyes", EYES[c.eye].n],
      [HAIR_IMG(c.hair), "Hair", HAIR[c.hair].n],
      ...[...new Set([...(p.incl || []), ...c.enh])].map((k) => { const e = ENH.find((x) => x.k === k); return [ENH_IMG(k), e.code, e.n]; }),
    ];
    const same = bodyId(p, c) === p.id;
    const capL = same ? "Reference unit" : sameTalent(p, c) ? "Same donor, regrown" : "Nearest grown unit";
    return `<figure class="ps-body" data-k="${bodyId(p, c)}"><img src="${bodyImg(p, c)}" alt="${esc(p.name)} configured: ${c.sex === "F" ? "female" : "male"}, ${c.build} build">
        <figcaption><span>${capL} / GRI-H-${p.id.slice(1)}${same ? "" : "-" + c.build.slice(0, 3).toUpperCase()}</span><span>${c.sex === "F" ? "F" : "M"} · ${BUILDS.find((b) => b.k === c.build).n} · ${c.h} cm · ${c.age} y</span></figcaption></figure>
      <div class="ps-detail" aria-label="Configured details">${tiles.map(([src, k, n]) => `<figure><img src="${src}" alt="${esc(k)}: ${esc(n)}" loading="lazy"><figcaption><b>${esc(k)}</b>${esc(n)}</figcaption></figure>`).join("")}</div>`;
  }
  function labelReplica(p, c) {
    const sn = serial(p, c);
    return `<div class="hd"><img src="${SEAL}" alt="GRI seal"><span><span class="zh">基因研究所</span> (GRI) × ${p.sub} ${p.code}</span></div>
      <div class="sub"><span class="zh">标准人体样本</span> · ${p.sub} for storage and transport<br>(<span class="zh">保存期限 240 天</span> · Keep at 4°C · Do not open)</div>
      <div class="ft"><div style="min-width:0">${barcode(sn)}<div>Material: <span class="zh">生物静滞</span> (biostatic)</div><div>Size: ${bagSize(c)}</div><div>S/N: <span class="sn" id="snOut">${sn}</span></div></div>
      <img class="badge" src="${BADGE}" alt="BIOSTATIC badge"></div>`;
  }

  /* ---------- catalogue grid ---------- */
  const state = { line: "all", sex: "all", grade: "all", sort: "featured" };
  function buildFilters() {
    const defs = { line: LINES, sex: SEXES, grade: GRADES };
    $$("[data-filter]").forEach((el) => {
      const key = el.dataset.filter;
      el.innerHTML = defs[key].map(([v, n]) => `<button type="button" data-v="${v}" class="${state[key] === v ? "on" : ""}" aria-pressed="${state[key] === v}">${n}</button>`).join("");
      el.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        state[key] = b.dataset.v;
        $$("button", el).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
        renderGrid();
      });
    });
    $("#sort").addEventListener("change", (e) => { state.sort = e.target.value; renderGrid(); });
  }
  function media(p, c, sm = true) {
    if (p.img && sm) {
      // v12: swipeable thumbnail, like a normal product page. Default slide = clean portrait outside the film.
      const slides = [
        [`${p.img}-clean-sm.jpg`, `${p.name}, clean portrait outside the film`, "cover"],
        [`${p.img}-pt-sm.jpg`, `${p.name}, portrait through GRI biostatic film`, "cover"],
        [`${p.img}-sm.jpg`, `${p.name}, full unit in GRI biostatic film, ${p.build} build`, "contain"],
        ...BUILDS.filter((b) => b.k !== p.build).map((b) => [`${p.img}-${b.k}-sm.jpg`, `${p.name}, ${b.n} build in GRI biostatic film`, "contain"]),
      ];
      return `<div class="car"><div class="car-track">${slides.map(([f, a, fit], i) => `<img class="${fit}" src="${IMG}${f}" alt="${esc(a)}" ${i ? 'loading="lazy"' : ""} draggable="false">`).join("")}</div>
        <span class="car-nav prev" data-car="-1" aria-hidden="true"></span><span class="car-nav next" data-car="1" aria-hidden="true"></span>
        <span class="car-dots" aria-hidden="true">${slides.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("")}</span></div>`;
    }
    if (p.img) return `<img src="${IMG}${p.img}.jpg" alt="${esc(p.name)}, packaged in GRI biostatic film" loading="lazy">`;
    return bag(p, c || defaults(p));
  }
  function renderGrid() {
    let list = PRODUCTS.filter((p) => (state.line === "all" || p.line === state.line) && (state.sex === "all" || p.sex === state.sex) && (state.grade === "all" || p.grade === state.grade));
    if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (state.sort === "lead") list = [...list].sort((a, b) => a.lead - b.lead);
    $("#resultCount").textContent = `${list.length} of ${PRODUCTS.length} lines shown`;
    $("#grid").innerHTML = list.length ? list.map((p) => `
      <button type="button" class="pcard" data-id="${p.id}" aria-label="Open ${esc(p.name)}">
        <div class="media">${media(p)}<div class="flags"><span class="chip ${p.stock[1] === "live" ? "dot live" : p.stock[1] === "hz" ? "hz" : ""}">${p.stock[0]}</span><span class="chip">${p.lead} d</span></div></div>
        <div class="meta"><span class="num">${String(PRODUCTS.indexOf(p) + 1).padStart(2, "0")}</span><span class="label">GRI-H-${p.code} · ${GRADE_N[p.grade]}</span></div>
        <h3>${p.name}</h3><span class="zh">${p.zh}</span>
        <p class="desc">${p.desc}</p>
        <div class="foot"><span class="price">${p.id === "b0000" ? "From " : ""}${yen(p.price)}</span><span class="open arrow">Configure </span></div>
      </button>`).join("")
      : `<div class="empty"><h3>No lines match</h3><p class="muted" style="margin:10px 0 0">Nothing in growth fits that combination. Widen a filter.</p></div>`;
  }

  /* ---------- product modal + configurator ---------- */
  let cur = null; // { p, c, view }
  let lastFocus = null;
  function openModal(m) { lastFocus = document.activeElement; m.classList.add("open"); document.body.style.overflow = "hidden"; }
  function closeModal(m) { m.classList.remove("open"); if (!$$(".modal.open").length) document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  function openProduct(id) {
    const p = BY_ID[id]; if (!p) return;
    cur = { p, c: defaults(p) };
    const sexLocked = p.sex !== "Any";
    const box = $("#pmBox");
    box.innerHTML = `
      <button class="btn x" type="button" data-close aria-label="Close">Close ×</button>
      <div class="pm-grid">
        <div class="pm-visual">
          <div class="pm-switch"><span class="label ink">Unit preview · 预览</span>
            <span class="label">Photographed units · updates live</span>
          </div>
          <div class="pm-stage" id="pmStage"></div>
          <div class="slabel" id="pmLabel"></div>
          <span class="disclaimer">Every preview is a photograph of a grown unit or a macro of the chosen trait. Label replica updates with your configuration.</span>
        </div>
        <div class="pm-info">
          <div class="pm-top"><span class="label ink">${String(PRODUCTS.indexOf(p) + 1).padStart(2, "0")} / ${p.line} line</span><span class="label">GRI-H-${p.code} · ${GRADE_N[p.grade]}</span></div>
          <h2 id="pmTitle">${p.name}</h2>
          <div class="zh-name">${p.zh}</div>
          <p class="intro">${p.desc}</p>
          <div class="chips"><span class="chip ${p.stock[1] === "live" ? "dot live" : p.stock[1] === "hz" ? "hz" : ""}">${p.stock[0]}</span><span class="chip">Lead ${p.lead} d</span><span class="chip">Ships blank</span>${(p.incl || []).map((k) => `<span class="chip">${ENH.find((e) => e.k === k).code} included</span>`).join("")}</div>

          <div class="pm-sec"><div class="label ink"><span>A / Specification · <span class="zh">规格</span></span><span>Sheet ${p.code}-S</span></div>
            <table class="spec">
              <tr><td>Genome base</td><td>${p.genome}</td></tr>
              <tr><td>Growth time</td><td>${p.lead} days, Building B2 vats</td></tr>
              <tr><td>Biostatic shelf life</td><td><span class="zh">保存 240 天</span> · 240 days at 4°C</td></tr>
              <tr><td>Height range</td><td>${p.hr[0]} to ${p.hr[1]} cm</td></tr>
              <tr><td>Mass</td><td>${p.mass}</td></tr>
              <tr><td>Cognitive state</td><td>Unimprinted. Autonomic function only at decant.</td></tr>
              <tr><td>Packaging</td><td>Frosted biostatic film BP-180, vacuum sealed, standard white garment set</td></tr>
              <tr><td>Transport</td><td>Cold-chain pod, 2 to 6°C, 48 h max out of vat</td></tr>
            </table>
          </div>

          <div class="pm-sec" id="cfg"><div class="label ink"><span>B / Configure your sleeve · <span class="zh">定制</span></span><button type="button" class="linkbtn" data-reset>Reset to reference</button></div><div class="cfg-wrap">
            <div class="cfg-row"><span class="label">Sex</span><div class="val"><div class="seg" data-k="sex">
              ${["M", "F"].map((v) => `<button type="button" data-v="${v}" ${sexLocked && p.sex !== v ? "disabled" : ""}>${v === "M" ? "Male" : "Female"}</button>`).join("")}</div>
              ${sexLocked ? `<span class="label">Fixed by genome</span>` : ""}</div></div>
            <div class="cfg-row"><span class="label">Age baseline<br>at decant</span><div class="val"><div class="seg" data-k="age">${AGES.map((a) => `<button type="button" data-v="${a.v}">${a.v}${a.p ? ` <small>+${(a.p / 1000).toFixed(0)}k</small>` : ""}</button>`).join("")}</div></div></div>
            <div class="cfg-row"><span class="label">Height</span><div class="val" style="flex-wrap:nowrap"><input type="range" id="hIn" min="${p.hr[0]}" max="${p.hr[1]}" step="1" value="${p.h}" aria-label="Height in centimetres"><output id="hOut">${p.h} cm</output></div></div>
            <div class="cfg-row"><span class="label">Build</span><div class="val"><div class="seg" data-k="build">${BUILDS.map((b) => `<button type="button" data-v="${b.k}">${b.n}</button>`).join("")}</div></div></div>
            <div class="cfg-row"><span class="label">Skin tone</span><div class="val" data-k="skin">${SKIN.map((s, i) => `<button type="button" class="swatch ph" data-v="${i}" style="background-image:url(${SKIN_IMG(i)})" aria-label="${s.n}" title="${s.n}"></button>`).join("")}<output id="skinOut"></output></div></div>
            <div class="cfg-row"><span class="label">Eye colour</span><div class="val" data-k="eye">${EYES.map((s, i) => `<button type="button" class="swatch ph" data-v="${i}" style="background-image:url(${EYE_IMG(i)})" aria-label="${s.n}" title="${s.n}${s.p ? " +¥40,000" : ""}"></button>`).join("")}<output id="eyeOut"></output></div></div>
            <div class="cfg-row"><span class="label">Hair</span><div class="val" data-k="hair">${HAIR.map((s, i) => `<button type="button" class="swatch ph" data-v="${i}" style="background-image:url(${HAIR_IMG(i)})" aria-label="${s.n}" title="${s.n}"></button>`).join("")}<output id="hairOut"></output></div></div>
          </div></div>

          <div class="pm-sec"><div class="label ink"><span>C / Optional enhancements · <span class="zh">增强</span></span><span>${p.noEnh ? "Locked" : "Per unit"}</span></div>
            ${p.noEnh ? `<p class="enh-lock">Research grade ships unmodified by protocol. Enhancements would invalidate the study baseline.</p>` : ""}
            <div class="enh" id="enh">${ENH.map((e) => {
              const inc = (p.incl || []).includes(e.k);
              return `<label class="${inc ? "on" : ""} ${inc || p.noEnh ? "dis" : ""}"><input type="checkbox" value="${e.k}" ${inc ? "checked disabled" : ""} ${p.noEnh ? "disabled" : ""}><span class="code"><img src="${ENH_IMG(e.k)}" alt="" loading="lazy">${e.code}</span><div>${e.n} <span class="zh muted">${e.zh}</span><small>${e.d}</small></div><span class="p">${inc ? "Included" : "+ " + yen(e.p)}</span></label>`;
            }).join("")}</div>
          </div>

          <div class="pm-buy">
            <div><span class="label">Configured unit · lead <span id="leadOut"></span></span><div class="total" id="priceOut"></div><div class="added" id="addedOut"></div></div>
            <button type="button" class="btn solid" id="addBtn">Add to cart</button>
          </div>
        </div>
      </div>
      ${p.img ? `<section class="pm-gallery" aria-label="Unit gallery">
        <div class="label ink"><span>D / Unit gallery · <span class="zh">全身影像</span></span><span>Same donor: decanted, then four builds sealed in BP-180 film</span></div>
        <div class="pm-gal"><figure><img src="${IMG}${p.img}-clean.jpg" alt="${esc(p.name)}, clean portrait outside the film" loading="lazy"><figcaption class="label"><span>Clean</span><span>GRI-H-${p.code}-CLN</span></figcaption></figure>${BUILDS.map((b) => {
          const f = b.k === p.build ? p.img : `${p.img}-${b.k}`;
          return `<figure><img src="${IMG}${f}.jpg" alt="${esc(p.name)}, ${b.n} build, full body in frosted biostatic film" loading="lazy"><figcaption class="label"><span>${b.n}${b.k === p.build ? " · reference" : ""}</span><span>GRI-H-${p.code}-${b.k.slice(0, 3).toUpperCase()}</span></figcaption></figure>`;
        }).join("")}</div>
      </section>` : ""}`;
    syncConfigUI();
    openModal($("#pmodal"));
    box.scrollTop = 0;
    $("[data-close]", box).focus();
  }

  function syncConfigUI() {
    const { p, c } = cur;
    $$("#cfg [data-k]").forEach((g) => {
      const k = g.dataset.k;
      $$("button[data-v]", g).forEach((b) => { const on = String(c[k]) === b.dataset.v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    });
    $("#hIn").value = c.h; $("#hOut").textContent = c.h + " cm";
    $("#skinOut").textContent = SKIN[c.skin].n; $("#eyeOut").textContent = EYES[c.eye].n; $("#hairOut").textContent = HAIR[c.hair].n;
    $$("#enh input").forEach((i) => { if (!i.disabled) i.checked = c.enh.includes(i.value); i.closest("label").classList.toggle("on", i.checked); });
    $("#priceOut").textContent = yen(priceOf(p, c));
    $("#leadOut").textContent = leadOf(p, c) + " d";
    renderStage();
    const prev = $("#snOut") && $("#snOut").textContent;
    $("#pmLabel").innerHTML = labelReplica(p, c);
    if (prev && prev !== serial(p, c)) { const sn = $("#snOut"); sn.classList.add("flash"); setTimeout(() => sn.classList.remove("flash"), 450); }
  }
  function renderStage() {
    const { p, c } = cur;
    $("#pmStage").innerHTML = stage(p, c);
  }

  function bindModal() {
    const m = $("#pmodal");
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) return closeModal(m);
      if (!cur) return;
      if (e.target.closest("[data-reset]")) { cur.c = defaults(cur.p); return syncConfigUI(); }
      const opt = e.target.closest("#cfg [data-k] button[data-v]");
      if (opt && !opt.disabled) {
        const k = opt.closest("[data-k]").dataset.k;
        const v = opt.dataset.v;
        cur.c[k] = k === "sex" || k === "build" ? v : Number(v);
        return syncConfigUI();
      }
      if (e.target.closest("#addBtn")) return addToCart();
      // v04: enhancement rows toggle on any click inside the row, independent of native label/checkbox behaviour
      const row = e.target.closest("#enh label");
      if (row) {
        const i = row.querySelector("input");
        if (e.target !== i) e.preventDefault(); // clicks on the box itself keep their native toggle
        if (!i || i.disabled) return;
        const k = i.value;
        const on = e.target === i ? i.checked : !cur.c.enh.includes(k);
        cur.c.enh = on ? [...new Set([...cur.c.enh, k])].sort() : cur.c.enh.filter((x) => x !== k);
        return syncConfigUI();
      }
    });
    m.addEventListener("input", (e) => {
      if (e.target.id === "hIn") { cur.c.h = Number(e.target.value); syncConfigUI(); }
    });

  }

  /* ---------- cart ---------- */
  function addToCart() {
    const { p, c } = cur;
    const sn = serial(p, c);
    const items = GRI.cart.get();
    const ex = items.find((i) => i.id === p.id && i.sn === sn);
    if (ex) ex.qty = (ex.qty || 1) + 1;
    else items.push({ id: p.id, sn, name: p.name, zh: p.zh, code: p.code, price: priceOf(p, c), lead: leadOf(p, c), cfg: JSON.parse(JSON.stringify(c)), summary: cfgSummary(p, c), qty: 1 });
    GRI.cart.set(items);
    $("#addedOut").textContent = `Added · ${sn}`;
    toast(`${p.name} added · <a href="#cart" data-gocart>View cart</a>`);
  }
  let toastT;
  function toast(html) {
    const t = $("#toast"); t.innerHTML = html; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3200);
  }

  const delivery = { mode: "fleet", slot: 0 };
  const FLEET_FEE = 18000;
  function slots(items) {
    const lead = items.length ? Math.max(...items.map((i) => i.lead || 240)) : 240;
    const windows = ["04:00–06:00 cold window", "22:00–00:00 cold window"];
    return [0, 3, 7, 14].map((off, i) => {
      const d = new Date(now); d.setDate(d.getDate() + lead + 3 + off);
      return d.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" }) + " · " + windows[i % 2];
    });
  }
  function totals(items) {
    const sub = items.reduce((a, i) => a + i.price * (i.qty || 1), 0);
    const ship = items.length && delivery.mode === "fleet" ? FLEET_FEE : 0;
    return { sub, ship, total: sub + ship };
  }
  function renderCart() {
    const items = GRI.cart.get();
    const n = items.reduce((a, b) => a + (b.qty || 1), 0);
    $("#cartMeta").textContent = n ? `${n} unit${n > 1 ? "s" : ""} reserved in browser only` : "Empty";
    $("#cartList").innerHTML = items.length ? items.map((it, idx) => {
      const p = BY_ID[it.id];
      const thumb = p ? (p.img ? `<img src="${IMG}${p.img}-sm.jpg" alt="">` : bag(p, it.cfg || defaults(p))) : "";
      return `<div class="citem" data-i="${idx}">
        <span class="num">${String(idx + 1).padStart(2, "0")}</span><div class="thumb">${thumb}</div>
        <div><span class="label">${esc(it.sn || "")}</span><h4>${esc(it.name)} <span class="zh" style="text-transform:none;font-weight:400">${esc(it.zh || "")}</span></h4>
          <div class="cfg">${esc(it.summary || "")}<br>Lead ${it.lead || 240} d · ${yen(it.price)} per unit</div>
          <button type="button" class="linkbtn" data-edit style="margin-top:6px">Reconfigure</button></div>
        <div class="right"><div class="qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><span>${it.qty || 1}</span><button type="button" data-q="1" aria-label="Increase quantity">+</button></div>
          <span>${yen(it.price * (it.qty || 1))}</span><button type="button" class="linkbtn" data-rm>Remove</button></div>
      </div>`;
    }).join("")
      : `<div class="cart-empty"><span class="num">00</span><h3>No vats reserved</h3><p class="muted" style="margin:0;font-size:13px">Your cart is empty. Units start at ${yen(880000)}.</p><a class="link arrow" href="#catalogue">Browse catalogue </a></div>`;

    const sl = slots(items);
    const sel = $("#slot");
    sel.innerHTML = sl.map((s, i) => `<option value="${i}" ${i === delivery.slot ? "selected" : ""}>${s}</option>`).join("");
    sel.disabled = !items.length;
    const t = totals(items);
    $("#rows").innerHTML = `
      <div><span>Subtotal</span><span>${yen(t.sub)}</span></div>
      <div><span>${delivery.mode === "fleet" ? "Cold-chain delivery" : "Showroom collection"}</span><span>${t.ship ? yen(t.ship) : "Included"}</span></div>
      <div><span>Biostatic handling</span><span>Included</span></div>
      <div><span>Deposit due today</span><span>¥ 0 · concept</span></div>
      <div class="tot"><span>Total</span><span>${yen(t.total)}</span></div>`;
    $("#reserveBtn").disabled = !items.length;
    $$("#deliveryOpts .opt").forEach((o) => o.classList.toggle("on", $("input", o).checked));
  }
  function bindCart() {
    $("#cartList").addEventListener("click", (e) => {
      const row = e.target.closest(".citem"); if (!row) return;
      const items = GRI.cart.get(); const i = Number(row.dataset.i); const it = items[i]; if (!it) return;
      const q = e.target.closest("[data-q]");
      if (q) { it.qty = Math.max(0, (it.qty || 1) + Number(q.dataset.q)); if (!it.qty) items.splice(i, 1); GRI.cart.set(items); return; }
      if (e.target.closest("[data-rm]")) { items.splice(i, 1); GRI.cart.set(items); return; }
      if (e.target.closest("[data-edit]") && BY_ID[it.id]) { openProduct(it.id); if (it.cfg) { cur.c = JSON.parse(JSON.stringify(it.cfg)); syncConfigUI(); } }
    });
    $("#deliveryOpts").addEventListener("change", (e) => { if (e.target.name === "dlv") { delivery.mode = e.target.value; renderCart(); } });
    $("#slot").addEventListener("change", (e) => { delivery.slot = Number(e.target.value); });
    $("#reserveBtn").addEventListener("click", () => checkout("review"));
    window.addEventListener("gri-cart", renderCart);
    window.addEventListener("storage", (e) => { if (e.key === "gri-cart") { GRI.cart.badge(); renderCart(); } });
  }

  /* ---------- concept checkout ---------- */
  const rnd = (n) => Math.floor(Math.random() * n);
  const hex4 = () => (0x1000 + rnd(0xefff)).toString(16).toUpperCase();
  let order = null;
  function newClientCode() { return `CL-${hex4()}-${String(rnd(10000)).padStart(4, "0")}`; }

  function checkout(step) {
    const box = $("#coBox");
    const m = $("#cmodal");
    if (step === "review") {
      const items = GRI.cart.get(); if (!items.length) return;
      order = order && order.stage !== "done" ? order : { client: newClientCode() };
      order.stage = "review";
      const t = totals(items);
      box.innerHTML = `<button class="btn x" type="button" data-close aria-label="Close">Close ×</button>
        <div class="co-in">
          <span class="label">Step 1 of 2 · Review · 核对</span>
          <h2>Reserve sleeve</h2>
          <p class="intro">GRI identifies clients by code, not by name. Nothing below asks who you are, and nothing will be charged.</p>
          <div class="co-list">${items.map((i) => `<div><span>${i.qty || 1} × ${esc(i.name)}<br><small class="muted">${esc(i.sn)}</small></span><span>${yen(i.price * (i.qty || 1))}</span></div>`).join("")}
            <div><span>${delivery.mode === "fleet" ? "Cold-chain delivery, GRI fleet" : "Collection, Showroom B2"}<br><small class="muted">${slots(items)[delivery.slot]}</small></span><span>${t.ship ? yen(t.ship) : "Included"}</span></div>
            <div style="font-size:15px;border-bottom:0"><span>Total (not charged)</span><span>${yen(t.total)}</span></div></div>
          <div class="clientcode"><span><span class="label">Client code · generated, anonymous</span><br><b id="ccOut">${order.client}</b></span><button type="button" class="linkbtn" data-regen>Regenerate</button></div>
          <label class="ack"><input type="checkbox" id="ack"><span>I understand this is a concept reservation. No sleeve will be grown, nothing will be charged and nothing will ship.</span></label>
          <div class="co-actions"><button type="button" class="linkbtn" data-close>Back to cart</button><button type="button" class="btn solid" id="confirmBtn" disabled>Confirm reservation (concept)</button></div>
        </div>`;
      if (!m.classList.contains("open")) openModal(m);
      $("#ack").focus();
    }
    if (step === "proc") {
      const items = GRI.cart.get();
      order.stage = "proc";
      order.no = `GRI-O-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(1000 + rnd(9000))}`;
      order.items = items; order.delivery = { ...delivery, slotText: slots(items)[delivery.slot] }; order.totals = totals(items);
      order.vat = `B2-${String(1 + rnd(48)).padStart(2, "0")}`;
      order.date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) + " " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
      const lines = [
        `Verifying genome reference ${[...new Set(items.map((i) => i.code))].join(", ")}`,
        `Allocating growth vat ${order.vat}`,
        ...items.map((i) => `Issuing serial ${i.sn}`),
        "Reserving biostatic film BP-180",
        delivery.mode === "fleet" ? "Booking cold-chain pod, GRI fleet" : "Booking decant suite, Showroom B2",
        "Printing concept receipt",
      ];
      box.innerHTML = `<div class="co-in"><span class="label">Step 2 of 2 · Processing · 处理中</span><h2>Sequencing order</h2><div class="proc" id="proc">${lines.map((l, i) => `<div data-n="${String(i + 1).padStart(2, "0")}"><span>${esc(l)}</span></div>`).join("")}</div><p class="note">Concept simulation. No request leaves this browser.</p></div>`;
      const rows = $$("#proc div");
      rows.forEach((r, i) => setTimeout(() => { r.classList.add("in"); if (i > 0) rows[i - 1].classList.add("ok"); }, 260 + i * 340));
      setTimeout(() => { if (order.stage === "proc") checkout("receipt"); }, 260 + rows.length * 340 + 300);
    }
    if (step === "receipt") {
      order.stage = "done";
      const o = order;
      box.innerHTML = `<button class="btn x" type="button" data-close aria-label="Close">Close ×</button>
        <div class="co-in">
          <span class="label">Reservation logged · 已预订</span>
          <h2 style="margin-bottom:22px">Order receipt</h2>
          <div class="receipt" id="receipt">
            <div class="rh"><img src="${SEAL}" alt="GRI seal"><div><b>GRI <span class="zh">基因研究所</span></b>Genetic Research Institute · Sleeve Store B2</div></div>
            <div style="margin-top:12px">
              <div class="kv"><span>Order no.</span><span>${o.no}</span></div>
              <div class="kv"><span>Issued</span><span>${o.date}</span></div>
              <div class="kv"><span>Client code</span><span>${o.client}</span></div>
              <div class="kv"><span>Growth vat</span><span>${o.vat}</span></div>
            </div>
            <hr>
            ${o.items.map((i) => `<div class="it"><div class="kv"><span>${i.qty || 1} × ${esc(i.name)}</span><span>${yen(i.price * (i.qty || 1))}</span></div><small>S/N ${esc(i.sn)}${(i.qty || 1) > 1 ? ` (units 1–${i.qty})` : ""} · ${esc(i.summary || "")}</small></div>`).join("")}
            <hr>
            <div class="kv"><span>${o.delivery.mode === "fleet" ? "Cold-chain, GRI fleet" : "Collect, Showroom B2"}</span><span>${o.totals.ship ? yen(o.totals.ship) : "Included"}</span></div>
            <div class="kv"><span>Slot</span><span style="text-align:right">${o.delivery.slotText}</span></div>
            <div class="kv"><span>Material</span><span><span class="zh">生物静滞</span> (biostatic)</span></div>
            <div class="kv"><span>Shelf life</span><span><span class="zh">保存 240 天</span> · 4°C</span></div>
            <hr>
            <div class="kv big"><span style="color:var(--ink)">Total</span><span>${yen(o.totals.total)}</span></div>
            <div class="kv"><span>Charged</span><span>¥ 0</span></div>
            <div class="bcw">${barcode(o.no)}<div>${o.no}</div></div>
            <div class="stamp"><span class="chip hz">Concept</span><div><b>Concept order, nothing will ship</b><small><span class="zh">概念订单 · 不会发货</span> · No payment taken · No data collected</small></div></div>
            <p class="fine">GRI is a fictional concept brand by Rodney Leonardo. This receipt is a design artefact.</p>
          </div>
          <div class="co-actions"><button type="button" class="linkbtn" id="printBtn">Print receipt</button><button type="button" class="btn solid" data-close>Back to store</button></div>
        </div>`;
      GRI.cart.set([]);
      delivery.slot = 0;
      box.scrollTop = 0;
    }
  }
  function bindCheckout() {
    const m = $("#cmodal");
    m.addEventListener("click", (e) => {
      if (e.target === m || e.target.closest("[data-close]")) { if (order && order.stage === "proc") return; return closeModal(m); }
      if (e.target.closest("[data-regen]")) { order.client = newClientCode(); $("#ccOut").textContent = order.client; return; }
      if (e.target.closest("#confirmBtn")) return checkout("proc");
      if (e.target.closest("#printBtn")) return window.print();
    });
    m.addEventListener("change", (e) => { if (e.target.id === "ack") $("#confirmBtn").disabled = !e.target.checked; });
  }

  /* ---------- FAQ ---------- */
  const FAQ = [
    ["Is the sleeve conscious when it arrives?", "送达时基体有意识吗？", "Base subjects are decanted with full autonomic function and no autobiographical memory. Whether that constitutes consciousness is outside the scope of this store."],
    ["Can I open the bag at home?", "可以在家打开包装吗？", "No. Opening the film outside a GRI decant suite ends biostatic stasis within eleven minutes. The bag says DO NOT OPEN in two languages for this reason."],
    ["What happens after 240 days in storage?", "保存 240 天之后会怎样？", "Stasis degrades after 保存 240 天. Unclaimed units return to Building B2 and are enrolled in the research programme. There is no refund, because nothing was charged."],
    ["Can I order a copy of a specific person?", "可以定制特定人物吗？", "No. GRI grows from licensed reference genomes only. Requests to match a named individual, living or otherwise, are declined and logged."],
    ["Why is every unit dressed the same?", "为什么统一着装？", "White cotton t-shirt and shorts, size-matched. Standard garments reduce film abrasion and keep inspection at the line under four minutes."],
    ["Can I return a sleeve?", "可以退货吗？", "A sealed, unscanned unit may be returned to the fleet within 48 hours. Once the barcode has been scanned at your door, the unit is considered received."],
    ["How is cold-chain delivery monitored?", "冷链配送如何监控？", "Each pod logs temperature, tilt and seal pressure every 30 seconds against your client code. Couriers are not authorised to discuss the contents."],
    ["Do I have to give my name or address?", "需要提供姓名或地址吗？", "No. Orders are identified by an auto-generated client code. Nothing you do here is stored beyond your own browser's cart."],
    ["Is any of this real?", "这是真的吗？", "No. GRI is a fictional brand and design case study. No sleeve, payment or delivery exists, and none ever will."],
  ];
  function renderFaq() {
    $("#faqList").innerHTML = FAQ.map(([q, zh, a], i) => `<details ${i === 0 ? "open" : ""}><summary><span class="num">${String(i + 1).padStart(2, "0")}</span><span>${q}<span class="zh">${zh}</span></span></summary><p>${esc(a)}</p></details>`).join("");
  }

  /* ---------- boot ---------- */
  function init() {
    buildFilters();
    renderGrid();
    renderFaq();
    bindModal();
    bindCart();
    bindCheckout();
    renderCart();

    $("#grid").addEventListener("click", (e) => {
      const nav = e.target.closest("[data-car]");
      if (nav) { e.preventDefault(); e.stopPropagation(); const t = nav.closest(".car").querySelector(".car-track"); t.scrollBy({ left: t.clientWidth * +nav.dataset.car, behavior: "smooth" }); return; }
      const c = e.target.closest(".pcard"); if (c) openProduct(c.dataset.id);
    });
    // carousel dots follow the scroll position (scroll does not bubble, so listen in the capture phase)
    $("#grid").addEventListener("scroll", (e) => {
      const t = e.target; if (!t.classList || !t.classList.contains("car-track")) return;
      const i = Math.round(t.scrollLeft / t.clientWidth), car = t.parentElement;
      car.querySelectorAll(".car-dots i").forEach((d, k) => d.classList.toggle("on", k === i));
      car.classList.toggle("first", i === 0); car.classList.toggle("last", i >= t.children.length - 1);
    }, true);
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-gocart]")) { $$(".modal.open").forEach(closeModal); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const open = $$(".modal.open").pop();
      if (open && !(open.id === "cmodal" && order && order.stage === "proc")) closeModal(open);
    });

    // deep link: store.html#p-m0217 opens a product
    const fromHash = () => { const m = location.hash.match(/^#p-(\w+)/); if (m && BY_ID[m[1]]) openProduct(m[1]); };
    window.addEventListener("hashchange", fromHash);
    fromHash();

    // vats-in-growth counter ticks slowly
    const vc = $("#vatCount"); let vats = 1184;
    if (vc && !matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { vats += Math.random() < 0.5 ? 1 : 0; vc.textContent = vats.toLocaleString("en-US"); }, 4000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
