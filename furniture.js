// Omnidex · Furniture: every piece, by set or by type (the in-game kinds).
// Tap a piece once you own it; the heart puts it on your wishlist (owning it takes it off).
// Kept in settings.furniture and settings.fwish (synced like the rest of your settings).
(function () {
  "use strict";
  const TYPES = [
    { key: "living", title: "Living" }, { key: "functional", title: "Functional" }, { key: "fixtures", title: "Interior Fixtures" },
    { key: "decor", title: "Decorations" }, { key: "greenery", title: "Greenery" }, { key: "outdoor", title: "Outdoor Features" },
    { key: "other", title: "Other" }
  ];
  let A = null, F = null, PIECES = [], BY = {};
  let mode = "set", type = "living", show = "all", q = "";
  const $ = function (id) { return document.getElementById(id); };

  function bag(k) { if (!A.settings[k] || typeof A.settings[k] !== "object") A.settings[k] = {}; return A.settings[k]; }
  function owned(slug) { return !!(A.settings.furniture && A.settings.furniture[slug]); }
  function wished(slug) { return !!(A.settings.fwish && A.settings.fwish[slug]); }
  function save() { A.saveSettings(); render(); A.renderHome(); }
  function setOwned(slug, on) { const o = bag("furniture"); if (on) { o[slug] = 1; delete bag("fwish")[slug]; } else delete o[slug]; }

  // A set's colour gives its full-set reward. NiaDB lists the reward for a few; you set the others (settings.fgrade).
  const REWARD = { blue: 20, purple: 40, gold: 80 }, ORDER = ["", "blue", "purple", "gold"];
  const KNOWN = { floradise: "gold", grainharvester: "purple", "sprouting-star": "purple", supermarket: "blue" };
  function grade(s) { const g = A.settings.fgrade && A.settings.fgrade[s]; return g !== undefined ? g : (KNOWN[s] || ""); }
  function gradeChip(s, done) {
    const g = grade(s);
    const b = A.el("button", "fgrade" + (g ? " g-" + g : "") + (done ? " done" : ""),
      g ? (done ? "✓ " : "") + g[0].toUpperCase() + g.slice(1) + " set · " + REWARD[g] + " Lucasprouts" : "Set colour? Tap to pick");
    b.type = "button";
    b.setAttribute("aria-label", "Set colour: " + (g || "not set") + ". Tap to change.");
    b.addEventListener("click", function () { bag("fgrade")[s] = ORDER[(ORDER.indexOf(g) + 1) % ORDER.length]; save(); });
    return b;
  }
  function setPieces(s) { return F.sets[s][1].map(function (sl) { return BY[sl]; }).filter(Boolean); }
  function setsDone() {
    if (!F) return { n: 0, total: 0 };
    const keys = Object.keys(F.sets);
    return { n: keys.filter(function (s) { const p = setPieces(s); return p.length && p.every(function (x) { return owned(x.slug); }); }).length, total: keys.length };
  }
  function progress() {
    const n = PIECES.filter(function (p) { return owned(p.slug); }).length;
    return { n: n, total: PIECES.length, pct: PIECES.length ? Math.round(n / PIECES.length * 100) : 0 };
  }
  function passes(p) {
    if (show === "not" && owned(p.slug)) return false;
    if (show === "owned" && !owned(p.slug)) return false;
    if (show === "wish" && !wished(p.slug)) return false;
    if (q && p.name.toLowerCase().indexOf(q) < 0 && (!p.set || F.sets[p.set][0].toLowerCase().indexOf(q) < 0)
      && (p.sub || "").toLowerCase().indexOf(q) < 0) return false;
    return true;
  }

  function card(p) {
    const on = owned(p.slug), wish = wished(p.slug);
    const box = A.el("div", "wpiece" + (on ? " on" : ""));
    const b = A.el("button", "wbtn");
    b.type = "button";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", p.name + (on ? ": owned" : ": not yet"));
    const pod = A.el("span", "ppod wpod g-none");
    if (p.pic) {
      const img = A.el("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.src = "img/furniture/" + p.slug + ".webp";
      img.addEventListener("error", function () { img.replaceWith(A.icon("furniture")); });
      pod.appendChild(img);
    } else pod.appendChild(A.icon("furniture"));
    if (on) pod.appendChild(A.el("span", "ptick", "✓"));
    b.appendChild(pod);
    b.appendChild(A.el("span", "plant-name", p.name));
    const bits = [];
    if (p.sub) bits.push(p.sub);
    if (p.size) bits.push(p.size.replace(" by ", "×"));
    if (p.sell) bits.push(p.sell.toLocaleString("en") + " Dough");
    if (bits.length) b.appendChild(A.el("span", "wsub", bits.join(" · ")));
    if (p.craft) b.appendChild(A.el("span", "wsub fcraft", "Craft: " + p.craft));
    b.addEventListener("click", function () { setOwned(p.slug, !owned(p.slug)); save(); });
    box.appendChild(b);
    if (!on) {
      const h = A.el("button", "wheart" + (wish ? " on" : ""), wish ? "♥" : "♡");
      h.type = "button";
      h.setAttribute("aria-pressed", wish ? "true" : "false");
      h.setAttribute("aria-label", (wish ? "Remove " : "Add ") + p.name + (wish ? " from" : " to") + " your wishlist");
      h.addEventListener("click", function () { const w = bag("fwish"); if (w[p.slug]) delete w[p.slug]; else w[p.slug] = 1; save(); });
      box.appendChild(h);
    }
    return box;
  }
  function group(title, items, extra) {
    const box = A.el("section", "plant-group wgroup");
    const head = A.el("h3", "plant-group-head");
    head.appendChild(A.el("span", null, title));
    head.appendChild(A.el("span", "count", items.filter(function (p) { return owned(p.slug); }).length + "/" + items.length));
    box.appendChild(head);
    if (extra) box.appendChild(extra);
    const grid = A.el("div", "plant-grid wgrid");
    items.filter(passes).forEach(function (p) { grid.appendChild(card(p)); });
    box.appendChild(grid);
    return box;
  }

  function render() {
    if (!A || !F) return;
    document.querySelectorAll("#furn-mode button").forEach(function (b) { b.classList.toggle("active", b.dataset.mode === mode); });
    $("furn-types").hidden = mode !== "type";
    document.querySelectorAll("#furn-types button").forEach(function (b) {
      const on = b.dataset.type === type; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("#furn-show button").forEach(function (b) { b.classList.toggle("active", b.dataset.show === show); });
    const pr = progress(), sd = setsDone();
    $("furn-count").textContent = "Pieces " + pr.n + "/" + pr.total;
    $("furn-sets").textContent = "Complete sets " + sd.n + "/" + sd.total;
    const host = $("furn-groups");
    host.replaceChildren();
    if (mode === "set") {
      Object.keys(F.sets).sort(function (a, b) { return F.sets[a][0].localeCompare(F.sets[b][0]); }).forEach(function (s) {
        const items = setPieces(s);
        if (!items.length || !items.some(passes)) return;
        const done = items.every(function (p) { return owned(p.slug); });
        const ex = A.el("div", "wset-line");
        ex.appendChild(gradeChip(s, done));
        if (!done) {
          const all = A.el("button", "wtickall", "Tick all");
          all.type = "button";
          all.addEventListener("click", function () { items.forEach(function (p) { setOwned(p.slug, true); }); save(); });
          ex.appendChild(all);
        }
        host.appendChild(group(F.sets[s][0] + (done ? " ✓" : ""), items, ex));
      });
      const loose = PIECES.filter(function (p) { return !p.set; });
      if (loose.some(passes)) host.appendChild(group("Not in a set", loose));
    } else {
      host.appendChild(group(TYPES.find(function (t) { return t.key === type; }).title, PIECES.filter(function (p) { return p.kind === type; })));
    }
    if (!host.querySelector(".wpiece")) {
      host.replaceChildren(A.el("p", "empty", show === "wish" ? "Your wishlist is empty. Tap ♡ on a piece you'd like." : "Nothing matches."));
    }
  }

  function tile() {
    const host = $("home-tiles");
    if (!host || !F) return;
    const p = progress(), sd = setsDone();
    const t = A.el("button", "tile");
    t.type = "button";
    t.dataset.cat = "furniture";
    const ic = A.el("span", "tile-icon");
    ic.appendChild(A.icon("furniture"));
    t.appendChild(ic);
    t.appendChild(A.el("span", "tile-name", "Furniture"));
    const pill = A.el("span", "ppill");
    pill.appendChild(document.createTextNode(p.pct + "%"));
    pill.appendChild(A.el("span", "sep"));
    pill.appendChild(document.createTextNode(p.n + "/" + p.total));
    t.appendChild(pill);
    const bar = A.el("span", "bar"), fill = A.el("span");
    fill.style.width = p.pct + "%";
    bar.appendChild(fill);
    t.appendChild(bar);
    t.appendChild(A.el("span", "wtile-sets", "Sets " + sd.n + "/" + sd.total));
    t.setAttribute("aria-label", "Furniture: " + p.n + " of " + p.total + " pieces, " + sd.n + " sets complete");
    t.addEventListener("click", open);
    host.appendChild(t);
  }
  function open() { render(); A.showView("furniture"); }

  function start() {
    A = window.PPApp;
    F = window.PP_DATA && window.PP_DATA.furniture;
    if (!F) return;
    PIECES = F.pieces.map(function (r) { return { slug: r[0], name: r[1], kind: r[2], sub: r[3], size: r[4], sell: r[5], craft: r[6], set: r[7], pic: r[8] }; });
    PIECES.forEach(function (p) { BY[p.slug] = p; });
    // the Furniture button in every Omnidex category bar
    document.querySelectorAll(".catbar").forEach(function (bar) {
      bar.addEventListener("click", function (e) {
        const b = e.target.closest("button[data-cat]");
        if (!b) return;
        if (b.dataset.cat === "furniture") { e.stopPropagation(); open(); return; }
        if (bar.id === "cat-switch-f") {
          e.stopPropagation();
          if (b.dataset.cat === "plants") window.PPPlants.open();
          else if (b.dataset.cat === "wardrobe") window.PPWardrobe.open();
          else A.openCat(b.dataset.cat);
        }
      }, true);
    });
    const types = $("furn-types");
    TYPES.forEach(function (t) {
      const b = A.el("button", null, t.title);
      b.type = "button"; b.dataset.type = t.key;
      b.addEventListener("click", function () { type = t.key; render(); });
      types.appendChild(b);
    });
    document.querySelectorAll("#furn-mode button").forEach(function (b) { b.addEventListener("click", function () { mode = b.dataset.mode; render(); }); });
    document.querySelectorAll("#furn-show button").forEach(function (b) { b.addEventListener("click", function () { show = b.dataset.show; render(); }); });
    $("furn-search").addEventListener("input", function (e) { q = e.target.value.trim().toLowerCase(); render(); });
    render();
    A.renderHome();
  }
  window.PPFurniture = { progress: progress, setsDone: setsDone, render: render, tile: tile, open: open };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
