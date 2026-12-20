// Shared header, footer, cart badge and reveal-on-scroll for every page.
// Each page sets <body data-page="home|research|store|fleet|lab|about"> and has <div id="top"></div> + <div id="foot"></div>.
(function () {
  const PAGES = [
    ["home", "index.html", "Institute"],
    ["research", "research.html", "Research"],
    ["store", "store.html", "Sleeve Store"],
    ["fleet", "fleet.html", "Fleet"],
    ["lab", "lab.html", "Lab Tour 3D"],
    ["about", "about.html", "People"],
  ];
  const page = document.body.dataset.page || "home";
  const idx = PAGES.findIndex((p) => p[0] === page);

  const top = document.getElementById("top");
  if (top) {
    top.outerHTML = `
    <div class="fiction" role="note"><div class="wrap"><span><span class="dot"></span>Fictional project / creative exercise / based on the TV series <i>Altered Carbon</i></span><a href="index.html#fiction">Read the disclaimer</a></div></div>
    <header class="topbar"><div class="wrap">
      <a class="brand" href="index.html" aria-label="GRI home">
        <img src="assets/brand/mark.svg" alt="">
        <div><b>GRI</b> <span>基因研究所</span></div>
      </a>
      <button class="menu-btn" aria-expanded="false">Menu</button>
      <nav class="nav">
        ${PAGES.map(([k, href, name], i) => `<a href="${href}" class="${k === page ? "on" : ""}"><i class="n">0${i + 1}</i>${name}</a>`).join("")}
        <a href="store.html#cart" class="cart">Cart <i id="cartCount">0</i></a>
      </nav>
    </div></header>
    <div class="wrap crumb"><span class="label ink">Biohacking / Genetic Research Institute</span><span class="label">GRI-0217 / ${String(idx + 1).padStart(2, "0")} ${PAGES[idx] ? PAGES[idx][2] : ""}</span></div>`;
    const btn = document.querySelector(".menu-btn");
    btn.addEventListener("click", () => {
      const n = document.querySelector(".nav");
      n.classList.toggle("open");
      btn.setAttribute("aria-expanded", n.classList.contains("open"));
    });
  }

  const foot = document.getElementById("foot");
  if (foot) {
    foot.outerHTML = `
    <footer><div class="wrap">
      <div class="cols">
        <div>
          <div class="brand" style="margin-bottom:14px"><img src="assets/brand/mark.svg" alt="" style="width:44px;height:44px"><div><b>GRI</b><br><span>基因研究所</span></div></div>
          <p class="muted" style="font-size:12px">生命，按需定制。 Life, made to order.<br>Genetic Research Institute, Campus 01, Building B2.</p>
          <p class="disclaimer">GRI is a fictional project and creative exercise by Rodney Leonardo, based on the TV series Altered Carbon (Netflix, 2018–2020, from the novel by Richard K. Morgan). Not affiliated with any rights holder. Nothing on this site is real, medical or for sale.</p>
        </div>
        <div><div class="label" style="margin-bottom:8px">Institute</div><a href="index.html#departments">Departments</a><a href="index.html#campus">Campus</a><a href="about.html">People + wardrobe</a><a href="about.html#careers">Careers</a></div>
        <div><div class="label" style="margin-bottom:8px">Research</div><a href="research.html#dna">DNA 3D</a><a href="research.html#cell">Cell 3D</a><a href="research.html#studies">Genetic studies</a><a href="research.html#map">Facility map</a></div>
        <div><div class="label" style="margin-bottom:8px">Explore</div><a href="store.html">Sleeve store</a><a href="fleet.html">Fleet 3D</a><a href="lab.html">Lab walkthrough</a></div>
      </div>
      <div class="footer-mark" aria-hidden="true">GRI <span class="zh">基因研究所</span></div>
      <div class="codes"><span>GRI-0001 / V02 / 2026</span><span>© 2026 Rodney Leonardo</span></div>
    </div></footer>`;
  }

  // cart badge (store writes localStorage "gri-cart")
  window.GRI = window.GRI || {};
  GRI.cart = {
    get() { try { return JSON.parse(localStorage.getItem("gri-cart") || "[]"); } catch { return []; } },
    set(items) { localStorage.setItem("gri-cart", JSON.stringify(items)); GRI.cart.badge(); window.dispatchEvent(new Event("gri-cart")); },
    badge() { const el = document.getElementById("cartCount"); if (el) el.textContent = GRI.cart.get().reduce((a, b) => a + (b.qty || 1), 0); },
  };
  GRI.cart.badge();

  // 12-column grid overlay, like the brand boards: press G
  const lay = document.createElement("div");
  lay.className = "gridlay"; lay.setAttribute("aria-hidden", "true");
  lay.innerHTML = `<div class="wrap">${"<span></span>".repeat(12)}</div>`;
  document.body.appendChild(lay);
  addEventListener("keydown", (e) => {
    if ((e.key === "g" || e.key === "G") && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.body.dataset.page !== "lab") lay.classList.toggle("on");
  });

  // native-ratio guard: a photo frame takes the ratio of the photo inside it, so nothing is cropped at random.
  const FRAMES = ".explore a, .pcard .media, .gallery button, .prog-list .thumb, .readout .photo, .lab-card-img, .lab-rooms .ph, .citem .thumb";
  function fit(img) {
    const f = img.closest(FRAMES); if (!f || !img.naturalWidth) return;
    f.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
  }
  function guard(root) { root.querySelectorAll("img").forEach((img) => { if (img.complete) fit(img); else img.addEventListener("load", () => fit(img), { once: true }); }); }
  guard(document);
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) guard(n); }))).observe(document.body, { childList: true, subtree: true });

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();
