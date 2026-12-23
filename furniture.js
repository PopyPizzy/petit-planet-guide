// Omnidex · Furniture: every piece, by set or by type (the in-game kinds), and the Inspo Cards view (cards.js).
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
  function setOwned(slug, on) {
    const o = bag("furniture");
    if (on) { if (!o[slug] && window.PPInspo) window.PPInspo.onOwned(slug); o[slug] = 1; delete bag("fwish")[slug]; } else delete o[slug];
  }
  // One group at a time shows every piece in detail (tap its title); remembered per view (furn / cards).
  const STORE_DET = "pp.fdetail.v1";
  function detState() { try { return JSON.parse(localStorage.getItem(STORE_DET)) || {}; } catch (e) { return {}; } }
  function isDetailed(view, key) { return detState()[view] === key; }
  function groupHead(view, key, count, open, label) {
    const h = A.el("button", "plant-group-head wghead");
    h.type = "button";
    h.setAttribute("aria-expanded", open ? "true" : "false");
    h.appendChild(A.el("span", "wgsign", open ? "−" : "+"));
    h.appendChild(A.el("span", "wgtitle", label || key));
    h.appendChild(A.el("span", "count", count));
    h.addEventListener("click", function () {
      const s = detState(); s[view] = open ? null : key;
      try { localStorage.setItem(STORE_DET, JSON.stringify(s)); } catch (e) { /* full */ }
      render();
      if (!open) { const el = document.querySelector('[data-gkey="' + view + ":" + key.replace(/"/g, "") + '"]'); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }
    });
    return h;
  }
  // Quality, sell and buy price from petitplanet.wiki (data/inspo.js); NiaDB's sell price when the wiki has none.
  function wiki(slug) { const I = window.PP_DATA.inspo; return I && I.pieces && I.pieces[slug] || null; }
  function priceLine(p) {
    const w = wiki(p.slug), sell = w && w[1] != null ? w[1] : p.sell, buy = w && w[2];
    return (sell != null ? "Sells " + sell.toLocaleString("en") + " Dough" : "") +
      (buy ? (sell != null ? " · " : "") + "Buy " + buy[0].toLocaleString("en") + " " + buy[1] + " at " + buy[2] : "") +
      (w && w[3] ? (sell != null || buy ? " · " : "") + w[3] : "");   // where it comes from, when it is not bought
  }

  // A set's colour gives its full-set reward (from the game's Furniture Sets screen): Floradise is gold,
  // Sprouting Star to Fluffy Snowdrift and Starry Surprise Night are purple, every other set is blue.
  const REWARD = { blue: 20, purple: 40, gold: 80 };
  const PURPLE = ["sprouting-star", "grainharvester", "wildwinds-reedgrass", "harvestsong", "cloudherder", "daisy", "redcap-grove",
    "sunflower", "cuddly-nook", "bazaar", "radiant-star", "golden-savanna", "icy-fluorite", "winter-plum", "harborlight",
    "peach-grove-master", "avocuddle", "fluffy-snowhill", "starry-surprise-night"];
  function grade(s) { return s === "floradise" ? "gold" : PURPLE.indexOf(s) !== -1 ? "purple" : "blue"; }
  function gradeChip(s, done) {
    const g = grade(s);
    return A.el("span", "fgrade g-" + g, (done ? "✓ " : "") + g[0].toUpperCase() + g.slice(1) + " set · " + REWARD[g] + " Lucasprouts");
  }
  let RANK = null;
  function rank(p) {
    if (!RANK) { RANK = {}; let i = 0; Object.keys(F.sets).forEach(function (s) { F.sets[s][1].forEach(function (sl) { if (RANK[sl] == null) RANK[sl] = i++; }); }); }
    return RANK[p.slug] == null ? 1e6 : RANK[p.slug];
  }
  // By type: the game's own order for that tab (F.typeOrder); a piece not listed goes right after the last listed piece of its set, else last.
  function gameAt(k) {
    const list = (F.typeOrder && F.typeOrder[k]) || [], at = {};
    list.forEach(function (sl, i) { at[sl] = i; });
    return function (p) {
      if (at[p.slug] != null) return at[p.slug];
      const mates = p.set && F.sets[p.set] ? F.sets[p.set][1].filter(function (sl) { return at[sl] != null; }) : [];
      return mates.length ? Math.max.apply(null, mates.map(function (sl) { return at[sl]; })) + 0.5 : 1e6;
    };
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

  function card(p, detailed) {
    const on = owned(p.slug), wish = wished(p.slug);
    const box = A.el("div", "wpiece" + (on ? " on" : "") + (detailed ? " fdet" : ""));
    const b = A.el("button", "wbtn");
    b.type = "button";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", p.name + (on ? ": owned" : ": not yet"));
    const w = wiki(p.slug);
    const pod = A.el("span", "ppod wpod g-" + (w && w[0] || "none"));
    if (p.pic) {
      const img = A.el("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.src = "img/furniture/" + p.slug + ".webp";
      img.addEventListener("error", function () { img.replaceWith(A.icon("furniture")); });
      pod.appendChild(img);
    } else pod.appendChild(A.icon("furniture"));
    if (on) pod.appendChild(A.el("span", "ptick", "✓"));
    const sz = A.seasonOf("furniture", p);
    if (sz) pod.appendChild(A.seasonBadge(sz, "corner"));
    b.appendChild(pod);
    b.appendChild(A.el("span", "plant-name", p.name));
    if (detailed) {
    const bits = [];
    if (p.sub) bits.push(p.sub);
    if (p.size) bits.push(p.size.replace(" by ", "×"));
    if (bits.length) b.appendChild(A.el("span", "wsub", bits.join(" · ")));
    const pl = priceLine(p);
    if (pl) b.appendChild(A.el("span", "wsub", pl));
    const dl = p.craft && window.PPInspo && window.PPInspo.detailLines(p.slug);
    if (dl) { b.appendChild(dl.mats); b.appendChild(A.el("span", "wsub csrc", dl.source)); }
    else if (p.craft) b.appendChild(A.el("span", "wsub fcraft", "Craft: " + p.craft));
    }
    b.addEventListener("click", function () { setOwned(p.slug, !owned(p.slug)); save(); });
    box.appendChild(b);
    const mk = window.PPInspo && window.PPInspo.marker(p.slug);
    if (mk) box.appendChild(mk);
    if (!on || wish) {
      const h = A.el("button", "wheart" + (wish ? " on" : ""), wish ? "♥" : "♡");
      h.type = "button";
      h.setAttribute("aria-pressed", wish ? "true" : "false");
      h.setAttribute("aria-label", (wish ? "Remove " : "Add ") + p.name + (wish ? " from" : " to") + " your wishlist");
      h.addEventListener("click", function () { const w = bag("fwish"); if (w[p.slug]) delete w[p.slug]; else w[p.slug] = 1; save(); });
      box.appendChild(h);
    }
    return box;
  }
  function group(key, title, items, extra) {
    const open = isDetailed("furn", key);
    const box = A.el("section", "plant-group wgroup");
    box.dataset.gkey = "furn:" + key.replace(/"/g, "");
    box.appendChild(groupHead("furn", key, items.filter(function (p) { return owned(p.slug); }).length + "/" + items.length, open, title));
    if (extra) box.appendChild(extra);
    const grid = A.el("div", "plant-grid wgrid" + (open ? " wdetail" : ""));
    items.filter(passes).forEach(function (p) { grid.appendChild(card(p, open)); });
    box.appendChild(grid);
    return box;
  }

  function render() {
    if (!A || !F) return;
    document.querySelectorAll("#furn-mode button").forEach(function (b) { b.classList.toggle("active", b.dataset.mode === mode); });
    $("furn-types").hidden = mode !== "type";
    const cards = mode === "cards" && !!window.PPInspo;
    $("card-group").hidden = !cards;
    document.querySelectorAll("#furn-show button").forEach(function (b) { b.textContent = cards ? { all: "All", not: "Not owned", owned: "Owned", notcrafted: "Not crafted", wish: "♥ Wishlist" }[b.dataset.show] : { all: "All", not: "Not yet", owned: "Owned", notcrafted: "Not crafted", wish: "♥ Wishlist" }[b.dataset.show]; b.hidden = b.dataset.show === "notcrafted" && !cards; });
    if (!cards && show === "notcrafted") show = "all";
    $("furn-search").placeholder = cards ? "Search cards, materials or where to get them..." : "Search furniture or sets...";
    document.querySelectorAll("#furn-types button").forEach(function (b) {
      const on = b.dataset.type === type; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("#furn-show button").forEach(function (b) { b.classList.toggle("active", b.dataset.show === show); });
    const pr = progress(), sd = setsDone();
    $("furn-count").textContent = "Pieces " + pr.n + "/" + pr.total;
    if (A.refreshPill) A.refreshPill();
    $("furn-sets").textContent = "Complete sets " + sd.n + "/" + sd.total;
    if (window.PPInspo) { const c = window.PPInspo.counts(); $("furn-cards").textContent = "Inspo Cards owned " + c.learned + "/" + c.total; }
    const host = $("furn-groups");
    host.replaceChildren();
    if (cards) { window.PPInspo.render(host, show, q); return; }
    if (mode === "set") {
      Object.keys(F.sets).forEach(function (s) {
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
        host.appendChild(group(s, F.sets[s][0] + (done ? " ✓" : ""), items, ex));
      });
      const loose = PIECES.filter(function (p) { return !p.set; });
      if (loose.some(passes)) host.appendChild(group("loose", "Not in a set", loose));
    } else {
      // By type: set after set, in the By set order, each set's pieces rarest first (its own order); then pieces in no set.
      const ofType = function (k) { const g = gameAt(k); return PIECES.filter(function (p) { return p.kind === k; }).sort(function (x, y) { return g(x) - g(y) || rank(x) - rank(y) || x.name.localeCompare(y.name); }); };
      if (type === "all") TYPES.forEach(function (t) { const items = ofType(t.key); if (items.some(passes)) host.appendChild(group("type-" + t.key, t.title, items)); });
      else host.appendChild(group("type-" + type, TYPES.find(function (t) { return t.key === type; }).title, ofType(type)));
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
    t.addEventListener("click", function () { open(); });
    host.appendChild(t);
  }
  function open(m) { if (m) mode = m; render(); A.showView("furniture"); if (window.PPInspo) window.PPInspo.renderBar(); }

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
    [{ key: "all", title: "All" }].concat(TYPES).forEach(function (t) {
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
  window.PPFurniture = { setOwned: function (s, on) { setOwned(s, on); save(); }, progress: progress, setsDone: setsDone, render: render, tile: tile, open: open,
    pieces: function () { return PIECES; }, piece: function (s) { return BY[s]; }, owned: owned, wished: wished, sets: function () { return F.sets; },
    types: function () { return TYPES; }, isDetailed: isDetailed, groupHead: groupHead,
    setReward: function (s) { const g = grade(s); return g[0].toUpperCase() + g.slice(1) + ", " + REWARD[g] + " Lucasprouts"; },
    markOwned: function (s) { bag("furniture")[s] = 1; }, toggleWish: function (s) { const w = bag("fwish"); if (w[s]) delete w[s]; else w[s] = 1; save(); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
