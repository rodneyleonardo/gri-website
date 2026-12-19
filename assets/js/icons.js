// Department / system icons, drawn on the 12 x 12 grid with the mark's bar stroke and corner.
window.GRI = window.GRI || {};
GRI.icon = function (name, color = "currentColor") {
  const r = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx=".35" fill="${color}"/>`;
  const shapes = {
    gene: r(3, 1, 1.2, 10) + r(7.8, 1, 1.2, 10) + r(4, 3, 4, 1.1) + r(4, 5.5, 4, 1.1) + r(4, 8, 4, 1.1),
    sample: `<path d="M4 1.2h4v1.2h-.6v6.4a1.4 1.4 0 0 1-2.8 0V2.4H4z" fill="${color}"/>` + r(4.6, 5, 2.8, .2),
    reagent: `<path d="M5 1h2v1h-.3v2.6L9.8 10.6a.6.6 0 0 1-.5.9H2.7a.6.6 0 0 1-.5-.9L5.3 4.6V2H5z" fill="${color}"/><path d="M4.6 7.4h2.8l1.4 2.6H3.2z" fill="#FAFAFA"/>`,
    plate: [0, 1, 2].map((j) => [0, 1, 2, 3].map((i) => `<circle cx="${3 + i * 2}" cy="${4 + j * 2}" r=".65" fill="#FAFAFA"/>`).join("")).join("") ,
    cell: `<circle cx="6" cy="6" r="4.6" fill="none" stroke="${color}" stroke-width="1.15"/><circle cx="6" cy="6" r="1.9" fill="${color}"/>`,
    sequencing: r(2.5, 2.2, 6, 1.1) + r(4, 4.2, 5.5, 1.1) + r(2.5, 6.2, 7, 1.1) + r(4.6, 8.2, 3.6, 1.1),
    cold: r(5.4, 1, 1.2, 10) + r(2.2, 3.4, 7.6, 1.1) + r(3.2, 6.2, 5.6, 1.1),
    warning: `<path d="M6 1.4 11 10.6H1z" fill="${color}"/>` + `<rect x="5.45" y="4.6" width="1.1" height="3.2" rx=".3" fill="#F2C230"/><rect x="5.45" y="8.4" width="1.1" height="1.1" rx=".3" fill="#F2C230"/>`,
  };
  let body = shapes[name] || "";
  if (name === "plate") body = `<rect x="1.5" y="2.8" width="9" height="6.4" rx=".8" fill="${color}"/>` + body;
  return `<svg viewBox="0 0 12 12" aria-hidden="true">${body}</svg>`;
};
GRI.DEPTS = [
  { k: "A", zh: "基因测序", en: "Gene Sequencing", code: "GRI / A01 / LEVEL 1", icon: "sequencing", txt: "Long-read sequencing of every base subject before it is grown. 4,812 genomes read per week, archived in Data Centre F." },
  { k: "B", zh: "细胞培养", en: "Cell Culture", code: "GRI / B02 / LEVEL 1", icon: "cell", txt: "Incubation at 37°C / CO₂ 5%. Stem lines are expanded here, then seeded into growth pods for the 240-day cycle." },
  { k: "C", zh: "生物样本库", en: "Biobank", code: "GRI / C03 / LEVEL 1", icon: "cold", txt: "Cryogenic storage at -80°C and in vapour-phase nitrogen. 96 samples per box, every tube tracked from intake to delivery." },
  { k: "D", zh: "基因编辑", en: "Gene Editing", code: "GRI / D04 / LEVEL 2", icon: "gene", txt: "Precision editing of the base genome to client order: immunity, sleep, cold tolerance and the licensed enhancement packs." },
  { k: "E", zh: "生物安全三级实验室", en: "BSL-3 Containment", code: "GRI / E05 / LEVEL 2", icon: "warning", txt: "Negative-pressure containment for pathogen screening. Authorised personnel only. The one place yellow leads.", hazard: true },
  { k: "F", zh: "数据中心", en: "Data Centre", code: "GRI / F06 / LEVEL 2", icon: "plate", txt: "Sequence archive, chain-of-custody ledger and the GRI sample app. Every sleeve has a record that outlives the client." },
];
