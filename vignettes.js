// Omnidex · Vignettes: every vignette with its setup checklist, size, reward and the creature it brings.
// Tick one once it's set up (settings.vignettes); the count drives the Decorating Skill hint (settings.deco).
// Named pieces open their furniture card; kinds of things (any table, any flower...) list what counts.
(function () {
  "use strict";
  let A = null, V = null, LIST = [], FBY = {};
  let show = "all", stars = 0, sort = "stars", q = "", openSlug = null, openSlot = null;
  const $ = function (id) { return document.getElementById(id); };

  function bag() { if (!A.settings.vignettes || typeof A.settings.vignettes !== "object") A.settings.vignettes = {}; return A.settings.vignettes; }
  function done(slug) { return !!(A.settings.vignettes && A.settings.vignettes[slug]); }
  function count() { return LIST.filter(function (v) { return done(v.slug); }).length; }
  function deco() { return A.settings.deco || 1; }
  function save() { A.saveSettings(); render(); A.renderHome(); }

  // The creature a vignette brings, as the app knows it (fish, bugs, shore).
  function creature(name) {
    let hit = null;
    ["bugs", "fish", "shore"].forEach(function (cat) { if (!hit && A.data[cat]) { const it = A.data[cat].find(function (x) { return x.name === name; }); if (it) hit = it; } });
    return hit;
  }
  function caught(it) { return !!(it && A.caught[it.cat] && A.caught[it.cat].has(it.name)); }

  // ---------- what counts for a slot ----------
  const FURN_TYPE = { "Table": "Tables", "Seat": "Seating", "Lighting": "Lighting", "Playground Decor": "Playground Decor" };
  // No furniture type for these: matched by name, so other pieces may count too.
  const FURN_NAME = { "Fence": /\bFence\b/, "Potted Plant": /Potted/, "Shelf": /Shelf|Bookcase|Bookshelf/, "Plushie": /Plushie/,
    "Computer": /Laptop|Computer/, "Bathtub": /Bathtub/ };
  const DISH = { "Drink": "Drink", "Dessert": "Dessert", "Stew": "Stew", "Grilled Dish": "Grilled Dish" };
  function plants(k) { const P = window.PP_DATA.plants; return P && P[k] || []; }
  function flowerNames() { return plants("flowers").map(function (f) { return f[0]; }); }
  function wild(kind) {
    const T = V.trees || [];
    return plants("wild").map(function (w) { return w[0]; }).filter(function (n) { return kind === "tree" ? T.indexOf(n) >= 0 : T.indexOf(n) < 0; });
  }
  function furnPic(p) { return p[8] ? "img/furniture/" + p[0] + ".webp" : null; }
  function owned(slug) { return !!(window.PPFurniture && window.PPFurniture.owned(slug)); }
  // { note, items: [{ name, pic, have, slug }] } or null when the app can't list it.
  function slot(name) {
    const F = window.PP_DATA.furniture, pieces = F ? F.pieces : [];
    const furn = function (test) { return pieces.filter(test).map(function (p) { return { name: p[1], pic: furnPic(p), have: owned(p[0]), slug: p[0] }; }); };
    if (FURN_TYPE[name]) return { note: "Any piece of the " + FURN_TYPE[name] + " type.", items: furn(function (p) { return p[3] === FURN_TYPE[name]; }) };
    if (FURN_NAME[name]) return { note: "Pieces with that in their name. Others may count too.", items: furn(function (p) { return FURN_NAME[name].test(p[1]); }) };
    if (name === "Any Flower" || name === "Flower" || name === "Flower Plant") return { note: "Any flower" + (name === "Flower Plant" ? ", planted." : "."), items: flowerNames().map(function (n) { return { name: n }; }) };
    const col = /^(White|Purple|Red) Flower Plant$/.exec(name);
    if (col) {
      const fam = { White: "white", Purple: "purple", Red: "red" }[col[1]], D = window.PP_DATA.dye;
      const fl = D ? Object.keys(D.flowers).filter(function (f) { return D.flowers[f].length === 1 && D.flowers[f][0] === fam; }) : [];
      return { note: "A " + col[1].toLowerCase() + " flower, planted. These dye " + col[1].toLowerCase() + ", so they're likely to count.", items: fl.map(function (n) { return { name: n }; }) };
    }
    if (name === "Any Crop" || name === "Crop Plant" || name === "Vegetable Plant") return { note: name === "Any Crop" ? "Any crop." : "A crop, planted.", items: plants("crops").map(function (c) { return { name: c[0] }; }) };
    if (name === "Dreamcrown Crop") return { note: "Any crop at Dreamcrown quality.", items: plants("crops").map(function (c) { return { name: "Dreamcrown " + c[0] }; }) };
    if (name === "Tree Fruit") return { note: "Fruit from a tree.", items: plants("fruit").map(function (f) { return { name: f[0] }; }) };
    if (name === "Tree") return { note: "Trees from Plants > Wild.", items: wild("tree").map(function (n) { return { name: n }; }) };
    if (name === "Shrub") return { note: "Shrubs from Plants > Wild.", items: wild("shrub").map(function (n) { return { name: n }; }) };
    if (name === "Plant") return { note: "Any plant: a flower, a tree or a shrub.", items: flowerNames().concat(plants("wild").map(function (w) { return w[0]; })).map(function (n) { return { name: n }; }) };
    const learned = A.learnedRecipes().map(function (r) { return r.name || r; });
    const dish = function (n) { return { name: n, have: learned.indexOf(n) >= 0 }; };
    if (name === "Any Food") return { note: "Any dish. Yours are ticked.", items: (window.PP_DATA.recipes || []).map(function (r) { return dish(r[0]); }) };
    if (DISH[name]) {
      const K = window.PP_DATA.dishKind || {};
      return { note: "Any " + DISH[name].toLowerCase() + ". Yours are ticked.", items: Object.keys(K).filter(function (n) { return K[n] === DISH[name]; }).sort().map(dish) };
    }
    return null;
  }
  function isSlot(name) { return !FBY[name.toLowerCase()] && name !== "Hexian Flower Tree" && (slot(name) !== null || /^(Seat|Table)$/.test(name)); }

  // ---------- the list ----------
  function passes(v) {
    if (show === "not" && done(v.slug)) return false;
    if (show === "done" && !done(v.slug)) return false;
    if (show === "creature" && !v.brings) return false;
    if (stars && v.stars !== stars) return false;
    if (q && v.name.toLowerCase().indexOf(q) < 0 && !v.items.some(function (i) { return i[0].toLowerCase().indexOf(q) >= 0; })
      && (v.brings || "").toLowerCase().indexOf(q) < 0) return false;
    return true;
  }
  function sorted() {
    const L = LIST.filter(passes);
    const by = { stars: function (v) { return v.stars; }, reward: function (v) { return -v.reward; }, size: function (v) { return v.size; } }[sort];
    return L.sort(function (a, b) { return by(a) - by(b) || a.order - b.order; });
  }

  function starRow(n) { const s = A.el("span", "vg-stars", "★".repeat(n)); s.setAttribute("aria-label", n + (n > 1 ? " stars" : " star")); return s; }
  function reward(n) { const r = A.el("span", "vg-reward"); const i = A.el("img"); i.src = "icons/cur-flower.png"; i.alt = ""; r.appendChild(i); r.appendChild(document.createTextNode(n)); return r; }

  function pieceChip(item) {
    const name = item[0], n = item[1];
    const p = FBY[name.toLowerCase()];
    const chip = A.el("button", "vg-item" + (p && owned(p[0]) ? " have" : ""));
    chip.type = "button";
    const pic = A.el("span", "vg-ipic");
    if (p && p[8]) { const im = A.el("img"); im.src = furnPic(p); im.alt = ""; im.loading = "lazy"; pic.appendChild(im); }
    else if (name === "Hexian Flower Tree") pic.appendChild(A.icon("plants"));
    else pic.appendChild(A.icon(p ? "furniture" : isSlot(name) ? "sparkle" : "furniture"));
    chip.appendChild(pic);
    const label = (name === "Hexian Flower Tree" && A.settings.galaxy === "taffeh") ? "Taffean Flower Tree" : name;
    chip.appendChild(A.el("span", "vg-iname", label + " ×" + n));
    if (p && owned(p[0])) chip.appendChild(A.el("span", "vg-have", "✓"));
    const list = !p && name !== "Hexian Flower Tree" && slot(name);
    if (p) {
      chip.title = "Open " + name + " in Furniture";
      chip.addEventListener("click", function () { openFurniture(name); });
    } else if (name === "Hexian Flower Tree") {
      chip.addEventListener("click", function () { if (window.PPPlants) window.PPPlants.open("wild"); });
    } else if (list) {
      chip.classList.add("slot");
      chip.setAttribute("aria-expanded", openSlot === name ? "true" : "false");
      chip.addEventListener("click", function () { openSlot = openSlot === name ? null : name; render(); });
    } else chip.disabled = true;
    return chip;
  }
  function slotPanel(name) {
    const s = slot(name);
    const box = A.el("div", "vg-slot");
    box.appendChild(A.el("p", "vg-slot-note", s.note));
    const ul = A.el("ul", "vg-slot-list");
    s.items.forEach(function (it) {
      const li = A.el("li", it.have ? "have" : null);
      if (it.pic) { const im = A.el("img"); im.src = it.pic; im.alt = ""; im.loading = "lazy"; li.appendChild(im); }
      li.appendChild(document.createTextNode((it.have ? "✓ " : "") + it.name));
      if (it.slug) { li.classList.add("link"); li.tabIndex = 0; li.setAttribute("role", "button"); li.addEventListener("click", function () { openFurniture(it.name); }); }
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }
  function openFurniture(name) {
    if (!window.PPFurniture) return;
    window.PPFurniture.open("set");
    const s = $("furn-search"); s.value = name; s.dispatchEvent(new Event("input"));
  }

  function card(v) {
    const on = done(v.slug), open = openSlug === v.slug;
    const it = v.brings && creature(v.brings), newOne = it && !caught(it);
    const box = A.el("article", "vg-card" + (on ? " on" : "") + (open ? " open" : ""));
    box.id = "vg-" + v.slug;
    const head = A.el("div", "vg-head");
    const main = A.el("button", "vg-main");
    main.type = "button";
    main.setAttribute("aria-expanded", open ? "true" : "false");
    const th = A.el("span", "vg-thumb");
    const im = A.el("img"); im.src = "img/vignettes/" + v.slug + ".webp"; im.alt = ""; im.loading = "lazy";
    th.appendChild(im);
    main.appendChild(th);
    const tx = A.el("span", "vg-text");
    tx.appendChild(A.el("span", "vg-name", v.name));
    const sub = A.el("span", "vg-sub");
    sub.appendChild(starRow(v.stars));
    sub.appendChild(A.el("span", "vg-size", v.size + "×" + v.size));
    sub.appendChild(reward(v.reward));
    tx.appendChild(sub);
    if (v.brings) tx.appendChild(A.el("span", "vg-brings" + (newOne ? " new" : ""), (newOne ? "New creature: " : "Brings ") + v.brings));
    main.appendChild(tx);
    main.addEventListener("click", function () { openSlug = open ? null : v.slug; openSlot = null; render(); });
    head.appendChild(main);
    const t = A.el("button", "vg-tick" + (on ? " on" : ""), on ? "✓" : "");
    t.type = "button";
    t.setAttribute("aria-pressed", on ? "true" : "false");
    t.setAttribute("aria-label", v.name + (on ? ": set up" : ": not set up yet"));
    t.addEventListener("click", function () { const b = bag(); if (b[v.slug]) delete b[v.slug]; else b[v.slug] = 1; save(); });
    head.appendChild(t);
    box.appendChild(head);
    if (open) {
      const body = A.el("div", "vg-body");
      body.appendChild(A.el("span", "vg-label", "Setup checklist"));
      const items = A.el("div", "vg-items");
      v.items.forEach(function (i) { items.appendChild(pieceChip(i)); });
      body.appendChild(items);
      if (openSlot && v.items.some(function (i) { return i[0] === openSlot; })) body.appendChild(slotPanel(openSlot));
      if (it) {
        const c = A.el("button", "vg-creature" + (newOne ? " new" : ""));
        c.type = "button";
        const art = A.artUrl(it);
        if (art && caught(it)) { const ci = A.el("img"); ci.src = art; ci.alt = ""; c.appendChild(ci); } else c.appendChild(A.icon(it.cat));
        c.appendChild(A.el("span", null, (caught(it) ? "Brings " : "Brings a new creature: ") + it.name));
        c.addEventListener("click", function () { if (A.openItem) A.openItem(it.cat, it.name); });
        body.appendChild(c);
      }
      box.appendChild(body);
    }
    return box;
  }

  function levelLine() {
    const host = $("vg-level");
    host.replaceChildren();
    const n = count(), L = deco(), next = L + 1, need = V.need[next], lv = V.levels[L];
    const t = A.el("p", "vg-lvtext");
    t.appendChild(A.el("b", null, n + " set up"));
    t.appendChild(document.createTextNode(" · Decorating Lv. " + L + (lv ? " " + lv[0] : "")));
    host.appendChild(t);
    if (V.levels[next]) {
      const p = A.el("p", "vg-lvnext", "Lv. " + next + (need ? " at " + need + " set up" : "") + ": " + V.levels[next][1]);
      host.appendChild(p);
      if (need && n >= need) {
        const b = A.el("button", "vg-lvup", "Level up?");
        b.type = "button";
        b.addEventListener("click", function () { A.stepLevel("deco", 1); });
        host.appendChild(b);
      }
    } else host.appendChild(A.el("p", "vg-lvnext", "Top level reached ✦"));
  }

  function render() {
    if (!A || !V) return;
    document.querySelectorAll("#vg-show button").forEach(function (b) { const on = b.dataset.show === show; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    document.querySelectorAll("#vg-stars button").forEach(function (b) { const on = Number(b.dataset.stars) === stars; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    $("vg-sort").value = sort;
    $("vg-count").textContent = "Set up " + count() + "/" + LIST.length;
    if (A.refreshPill) A.refreshPill();
    levelLine();
    const host = $("vg-list");
    host.replaceChildren();
    const L = sorted();
    L.forEach(function (v) { host.appendChild(card(v)); });
    if (!L.length) host.appendChild(A.el("p", "empty", "Nothing matches."));
  }

  // Home › My Omnidex tile, like the Wardrobe and Furniture ones.
  function tile() {
    const host = document.getElementById("home-tiles");
    if (!host || !A || !V) return;
    const n = count(), total = LIST.length, pct = total ? Math.round(n / total * 100) : 0;
    const t = A.el("button", "tile");
    t.type = "button";
    t.dataset.cat = "vignettes";
    const ic = A.el("span", "tile-icon");
    ic.appendChild(A.icon("vignettes"));
    t.appendChild(ic);
    t.appendChild(A.el("span", "tile-name", "Vignettes"));
    const pill = A.el("span", "ppill");
    pill.appendChild(document.createTextNode(pct + "%"));
    pill.appendChild(A.el("span", "sep"));
    pill.appendChild(document.createTextNode(n + "/" + total));
    t.appendChild(pill);
    const bar = A.el("span", "bar"), fill = A.el("span");
    fill.style.width = pct + "%";
    bar.appendChild(fill);
    t.appendChild(bar);
    t.setAttribute("aria-label", "Vignettes: " + n + " of " + total + " set up");
    t.addEventListener("click", function () { open(); });
    host.appendChild(t);
  }
  function open(slug) {
    if (slug) { openSlug = slug; show = "all"; stars = 0; q = ""; $("vg-search").value = ""; }
    render();
    A.showView("vignettes");
    if (slug) setTimeout(function () { const el = $("vg-" + slug); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
  }
  // Which vignette brings this creature (for the creature's card).
  function bringer(name) { const v = LIST.find(function (x) { return x.brings === name; }); return v ? { slug: v.slug, name: v.name, done: done(v.slug) } : null; }

  // Keep the chosen tab in view in each scrolling category bar.
  function centreTabs() {
    document.querySelectorAll(".catbar").forEach(function (bar) {
      const a = bar.querySelector("button.active");
      if (a && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2;
    });
  }

  function start() {
    A = window.PPApp;
    V = window.PP_DATA && window.PP_DATA.vignettes;
    if (!V) return;
    LIST = V.vignettes.map(function (r, i) { return { slug: r[0], name: r[1], stars: r[2], size: r[3], reward: r[4], items: r[5], brings: r[6] || null, order: i }; });
    const F = window.PP_DATA.furniture;
    if (F) F.pieces.forEach(function (p) { FBY[p[1].toLowerCase()] = p; });
    // The Vignettes button in every Omnidex category bar, and the other buttons in its own bar.
    // Capture on the document: runs before the bars' own handlers.
    document.addEventListener("click", function (e) {
      const b = e.target.closest && e.target.closest(".catbar button[data-cat]");
      if (!b) return;
      const bar = b.closest(".catbar");
      if (b.dataset.cat === "vignettes") { e.stopPropagation(); open(); return; }
      if (bar.id !== "cat-switch-v") return;
      e.stopPropagation();
      const c = b.dataset.cat;
      if (c === "plants") window.PPPlants.open();
      else if (c === "wardrobe" && window.PPWardrobe) window.PPWardrobe.open();
      else if (c === "furniture" && window.PPFurniture) window.PPFurniture.open();
      else A.openCat(c);
    }, true);
    document.querySelectorAll("#vg-show button").forEach(function (b) { b.addEventListener("click", function () { show = b.dataset.show; render(); }); });
    document.querySelectorAll("#vg-stars button").forEach(function (b) { b.addEventListener("click", function () { stars = Number(b.dataset.stars); render(); }); });
    $("vg-sort").addEventListener("change", function () { sort = this.value; render(); });
    $("vg-search").addEventListener("input", function (e) { q = e.target.value.trim().toLowerCase(); render(); });
    A.onChange(function () { render(); });
    const obs = new MutationObserver(centreTabs);
    document.querySelectorAll(".view").forEach(function (v) { obs.observe(v, { attributes: true, attributeFilter: ["hidden"] }); });
    render();
    A.renderHome();
  }
  window.PPVignettes = { open: open, bringer: bringer, tile: tile, count: count, total: function () { return LIST.length; }, render: render, levels: function () { return V && V.levels; }, need: function () { return V && V.need; } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
