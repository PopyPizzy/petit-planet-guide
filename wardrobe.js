// Omnidex · Wardrobe: every piece of clothing, by set (with the set's Lucasprouts reward) or by type.
// Tap a piece once you own it; the heart puts it on your wishlist (owning it takes it off).
// Kept in settings.wardrobe and settings.wish (synced like the rest of your settings).
(function () {
  "use strict";
  const TYPES = [
    { key: "onepiece", title: "One-pieces" }, { key: "top", title: "Tops" }, { key: "bottom", title: "Bottoms" },
    { key: "socks", title: "Socks" }, { key: "shoes", title: "Footwear" }, { key: "acc", title: "Accessories" },
    { key: "hair", title: "Hair" }, { key: "eyes", title: "Eyes" }, { key: "brows", title: "Eyebrows" }
  ];
  const GRADE = { 1: "grey", 2: "grey", 3: "blue", 4: "purple", 5: "gold", 6: "radiant" };
  const GRADE_NAME = { grey: "Grey", blue: "Blue", purple: "Purple", gold: "Gold", radiant: "Radiant" };
  // Hair, eyes and eyebrows you have from the start are always yours.
  const START = "From the start";
  let A = null, W = null, PIECES = [], BY = {}, WEAR = {};
  // Neighbor mode: ticking a neighbor's own wardrobe (settings.nwear[slug]). Only pieces neighbors can wear.
  let nb = null; // { slug, name }
  let mode = "set", type = "onepiece", show = "all", grade = "", shop = "", q = "";
  const $ = function (id) { return document.getElementById(id); };

  function owned(slug) { return !!(A.settings.wardrobe && A.settings.wardrobe[slug]) || !!(BY[slug] && BY[slug].shop === START); }
  function wished(slug) { return !!(A.settings.wish && A.settings.wish[slug]); }
  function bag(k) { if (!A.settings[k] || typeof A.settings[k] !== "object") A.settings[k] = {}; return A.settings[k]; }
  function save() { A.saveSettings(); render(); A.renderHome(); }
  function setOwned(slug, on) { const o = bag("wardrobe"); if (on) { o[slug] = 1; delete bag("wish")[slug]; } else delete o[slug]; }
  function toggleOwned(slug) { setOwned(slug, !owned(slug)); save(); }
  function nbag(s) { const o = bag("nwear"); if (!o[s] || typeof o[s] !== "object") o[s] = {}; return o[s]; }
  function nbHas(s, slug) { const o = A.settings.nwear; return !!(o && o[s] && o[s][slug]); }
  // what the screen ticks: yours, or the neighbor's
  function has(slug) { return nb ? nbHas(nb.slug, slug) : owned(slug); }
  function setHas(slug, on) {
    if (!nb) { setOwned(slug, on); return; }
    const o = nbag(nb.slug);
    if (on) { o[slug] = 1; if (A.settings.wardrobe) delete A.settings.wardrobe[slug]; } // the copy you gave is theirs now
    else delete o[slug];
  }
  function list() { return nb ? PIECES.filter(function (p) { return WEAR[p.slug]; }) : PIECES; }
  function toggleWish(slug) { const w = bag("wish"); if (w[slug]) delete w[slug]; else w[slug] = 1; save(); }

  // Like Furniture: one group at a time shows every piece in detail (tap its title).
  const STORE_DET = "pp.wdetail.v1";
  function detKey() { try { return localStorage.getItem(STORE_DET) || null; } catch (e) { return null; } }
  function setDet(k) { try { if (k) localStorage.setItem(STORE_DET, k); else localStorage.removeItem(STORE_DET); } catch (e) { /* full */ } }
  function groupHead(key, count, open, label) {
    const h = A.el("button", "plant-group-head wghead");
    h.type = "button";
    h.setAttribute("aria-expanded", open ? "true" : "false");
    h.appendChild(A.el("span", "wgsign", open ? "−" : "+"));
    h.appendChild(A.el("span", "wgtitle", label));
    h.appendChild(A.el("span", "count", count));
    h.addEventListener("click", function () {
      setDet(open ? null : key);
      render();
      if (!open) { const el = document.querySelector('[data-gkey="ward:' + key.replace(/"/g, "") + '"]'); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); }
    });
    return h;
  }
  // The game's order (Clothing > Outfits screen); sets the game doesn't list there come last.
  const ORDER = ["Galactic Dreamseeker", "Astral Dreamseeker", "Cloud Waltz", "Unfallen Rain", "Realm of Stars", "Cosmic Traveler",
    "Mummy of the Great Sun", "Wonky Cat Witch", "Grayowl Witchknight", "Wispfire", "Cloudborne Petals", "Candyland",
    "Legato", "Silver Ginkgo", "Bazaar", "Blossoming Gardenia", "Aviator Mk.I", "New Rain Farming",
    "Explorer", "Navy Cafe", "Cape Jasmine", "Dewy Grass Farming", "Cherry Tomato", "Simple Denim",
    "Hardy Craftsman", "Sunny Orange", "Rose Latte School", "Deckgraff", "Fernograff", "Sleepymoon Nightgown",
    "Polystar Nightgown", "Hollow Bamboo", "Mocha", "Blue Craftsman", "Cherry Blossom Biker", "Puffy Mushroom", "Sproutling"];
  function setKeys() {
    const at = function (s) { const i = ORDER.indexOf(W.sets[s][0]); return i < 0 ? 999 : i; };
    return Object.keys(W.sets).sort(function (a, b) { return at(a) - at(b); });
  }
  function setPieces(s) { return W.sets[s][2].map(function (sl) { return BY[sl]; }).filter(Boolean); }
  function setsDone() {
    if (!W) return { n: 0, total: 0 };
    const keys = Object.keys(W.sets);
    return { n: keys.filter(function (s) { const p = setPieces(s); return p.length && p.every(function (x) { return owned(x.slug); }); }).length, total: keys.length };
  }
  function progress() {
    if (nb) { const L = list(), m = L.filter(function (p) { return has(p.slug); }).length; return { n: m, total: L.length, pct: L.length ? Math.round(m / L.length * 100) : 0 }; }
    const n = PIECES.filter(function (p) { return owned(p.slug); }).length;
    return { n: n, total: PIECES.length, pct: PIECES.length ? Math.round(n / PIECES.length * 100) : 0 };
  }
  function passes(p) {
    if (show === "not" && has(p.slug)) return false;
    if (show === "owned" && !has(p.slug)) return false;
    if (show === "wish" && !wished(p.slug)) return false;
    if (grade && GRADE[p.stars] !== grade) return false;
    if (shop && p.shop !== shop) return false;
    if (q && p.name.toLowerCase().indexOf(q) < 0 && (!p.set || W.sets[p.set][0].toLowerCase().indexOf(q) < 0)) return false;
    return true;
  }

  function card(p, detailed) {
    const on = has(p.slug), wish = !nb && wished(p.slug);
    const box = A.el("div", "wpiece" + (on ? " on" : "") + (detailed ? " fdet" : ""));
    const b = A.el("button", "wbtn");
    b.type = "button";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", p.name + ", " + p.color + (on ? ": owned" : ": not yet"));
    const pod = A.el("span", "ppod wpod g-" + (GRADE[p.stars] || "none"));
    if (p.pic) {
      const img = A.el("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.src = "img/wardrobe/" + p.slug + ".webp";
      img.addEventListener("error", function () { img.replaceWith(A.icon("wardrobe")); });
      pod.appendChild(img);
    } else pod.appendChild(A.icon("wardrobe"));
    if (on) pod.appendChild(A.el("span", "ptick", "✓"));
    const sz = A.seasonOf("wardrobe", p.slug);
    if (sz) pod.appendChild(A.seasonBadge(sz, "corner"));
    b.appendChild(pod);
    b.appendChild(A.el("span", "plant-name", p.name));
    if (detailed) {
      const one = { onepiece: "One-piece", top: "Top", bottom: "Bottom", socks: "Socks", shoes: "Footwear", acc: "Accessory", hair: "Hair", eyes: "Eyes", brows: "Eyebrows" }[p.type];
      b.appendChild(A.el("span", "wsub", [one, p.color].filter(Boolean).join(" · ")));
      if (p.sell) b.appendChild(A.el("span", "wsub", "Sells " + p.sell.toLocaleString("en") + " Dough"));
      // Loomix Mart sells for Footprints; Glenn's Goods for Dough.
      const cur = p.shop === "Loomix Mart" ? " Footprints" : p.shop === "Glenn's Goods" ? " Dough" : " Dough at Glenn's Goods"; // e.g. the Handstitched hats are sold there too
      if (p.shop) b.appendChild(A.el("span", "wsub csrc", p.shop + (p.buy ? " · " + p.buy.toLocaleString("en") + cur : "")));
    }
    b.addEventListener("click", function () { if (nb) { setHas(p.slug, !has(p.slug)); save(); } else if (p.shop !== START) toggleOwned(p.slug); });
    box.appendChild(b);
    // Hairstyles you own: the dyes unlocked on it (dye.js)
    if (!nb && on && p.type === "hair" && window.PPDye) box.appendChild(window.PPDye.badge(p.slug));
    if (!nb && (!on || wish)) {
      const h = A.el("button", "wheart" + (wish ? " on" : ""), wish ? "♥" : "♡");
      h.type = "button";
      h.setAttribute("aria-pressed", wish ? "true" : "false");
      h.setAttribute("aria-label", (wish ? "Remove " : "Add ") + p.name + (wish ? " from" : " to") + " your wishlist");
      h.addEventListener("click", function () { toggleWish(p.slug); });
      box.appendChild(h);
    }
    return box;
  }
  function group(key, title, items, extra) {
    const open = detKey() === key;
    const box = A.el("section", "plant-group wgroup");
    box.dataset.gkey = "ward:" + key.replace(/"/g, "");
    box.appendChild(groupHead(key, items.filter(function (p) { return has(p.slug); }).length + "/" + items.length, open, title));
    if (extra) box.appendChild(extra);
    const grid = A.el("div", "plant-grid wgrid" + (open ? " wdetail" : ""));
    items.filter(passes).forEach(function (p) { grid.appendChild(card(p, open)); });
    box.appendChild(grid);
    return box;
  }

  function render() {
    if (!A || !W) return;
    document.querySelectorAll("#ward-mode button").forEach(function (b) { b.classList.toggle("active", b.dataset.mode === mode); });
    $("ward-types").hidden = mode !== "type";
    document.querySelectorAll("#ward-types button").forEach(function (b) {
      const on = b.dataset.type === type; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("#ward-show button").forEach(function (b) { b.classList.toggle("active", b.dataset.show === show); });
    const pr = progress(), sd = setsDone();
    $("ward-count").textContent = (nb ? nb.name + "'s pieces " : "Pieces ") + pr.n + "/" + pr.total;
    if (A.refreshPill) A.refreshPill();
    $("ward-sets").textContent = nb ? "" : "Complete sets " + sd.n + "/" + sd.total;
    const host = $("ward-groups");
    host.replaceChildren();
    if (mode === "set") {
      setKeys().forEach(function (s) {
        const items = setPieces(s).filter(function (p) { return !nb || WEAR[p.slug]; });
        if (!items.length || !items.some(passes)) return;
        const done = items.every(function (p) { return has(p.slug); });
        const ex = A.el("div", "wset-line");
        if (!nb && W.sets[s][1] != null) ex.appendChild(A.el("span", "wreward" + (done ? " done" : ""), (done ? "✓ " : "Reward: ") + W.sets[s][1] + " Lucasprouts"));
        if (!done) {
          const all = A.el("button", "wtickall", "Tick all");
          all.type = "button";
          all.addEventListener("click", function () { items.forEach(function (p) { setHas(p.slug, true); }); save(); });
          ex.appendChild(all);
        }
        host.appendChild(group(s, W.sets[s][0] + (done ? " ✓" : ""), items, ex));
      });
      const loose = list().filter(function (p) { return !p.set; });
      if (loose.some(passes)) host.appendChild(group("loose", "Not in a set", loose));
    } else {
      // By type: set after set in the By set order, each set's pieces in its own order; then pieces in no set.
      const rk = {};
      setKeys().forEach(function (k, i) { W.sets[k][2].forEach(function (sl, j) { rk[sl] = i * 1000 + j; }); });
      // The game's own order for this tab (W.typeOrder); a piece not listed goes right after the last listed piece of its set, else by set order.
      const go = {}; ((W.typeOrder && W.typeOrder[type]) || []).forEach(function (sl, i) { go[sl] = i; });
      const at = function (p) {
        if (go[p.slug] != null) return go[p.slug];
        const mates = p.set && W.sets[p.set] ? W.sets[p.set][2].filter(function (sl) { return go[sl] != null; }) : [];
        if (mates.length) return Math.max.apply(null, mates.map(function (sl) { return go[sl]; })) + 0.5;
        return 1e6 + (rk[p.slug] != null ? rk[p.slug] : 1e6);
      };
      const items = list().filter(function (p) { return p.type === type; }).sort(function (x, y) { return at(x) - at(y); });
      host.appendChild(group("type-" + type, TYPES.find(function (t) { return t.key === type; }).title, items));
    }
    if (!host.children.length || !host.querySelector(".wpiece")) {
      host.replaceChildren(A.el("p", "empty", nb && mode === "type" && !list().some(function (p) { return p.type === type; }) ? "Neighbors can't wear these." :
        show === "wish" && !nb ? "Your wishlist is empty. Tap ♡ on a piece you'd like." : "Nothing matches."));
    }
    document.querySelectorAll("#ward-show button[data-show=wish]").forEach(function (b) { b.hidden = !!nb; });
    if (nb) host.prepend(banner());
  }

  function tile() {
    const host = $("home-tiles");
    if (!host || !W) return;
    const p = progress(), sd = setsDone();
    const t = A.el("button", "tile");
    t.type = "button";
    t.dataset.cat = "wardrobe";
    const ic = A.el("span", "tile-icon");
    ic.appendChild(A.icon("wardrobe"));
    t.appendChild(ic);
    t.appendChild(A.el("span", "tile-name", "Wardrobe"));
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
    t.setAttribute("aria-label", "Wardrobe: " + p.n + " of " + p.total + " pieces, " + sd.n + " sets complete");
    t.addEventListener("click", open);
    host.appendChild(t);
  }
  function banner() {
    const b = A.el("div", "wnb-banner");
    b.appendChild(A.el("b", null, "Ticking for " + nb.name + "'s wardrobe"));
    b.appendChild(A.el("p", null, "Only clothes neighbors can wear. A piece you give stays with " + nb.name + ", so it leaves your wardrobe: buy another for anyone else. " +
      "One copy can only be worn by one resident or neighbor at a time."));
    const back = A.el("button", "btn small light", "Back to my wardrobe");
    back.type = "button";
    back.addEventListener("click", function () { nb = null; render(); });
    b.appendChild(back);
    return b;
  }
  // openFor(slug, name): a neighbor's own wardrobe (from their card)
  function openFor(slug, name) {
    nb = { slug: slug, name: name };
    show = "all"; grade = ""; shop = ""; q = ""; $("ward-search").value = ""; $("ward-grade").value = ""; $("ward-shop").value = "";
    if (mode === "type" && !list().some(function (p) { return p.type === type; })) type = "onepiece";
    render(); A.showView("wardrobe"); window.scrollTo(0, 0);
  }
  function nbCount(slug) { const L = PIECES.filter(function (p) { return WEAR[p.slug]; }); return { n: L.filter(function (p) { return nbHas(slug, p.slug); }).length, total: L.length }; }
  // Glenn's Goods pieces a neighbor doesn't have, for neighbors whose wardrobe you've started ticking
  function nbGlenn() {
    const o = A.settings.nwear || {}, D = window.PP_NEIGHBORS, out = [];
    if (!W || !D) return out;
    D.list.forEach(function (n) {
      if (!o[n.slug] || !Object.keys(o[n.slug]).length) return;
      const miss = PIECES.filter(function (p) { return WEAR[p.slug] && p.shop === "Glenn's Goods" && !o[n.slug][p.slug]; });
      if (miss.length) out.push({ name: n.name, missing: miss.map(function (p) { return p.name; }) });
    });
    return out;
  }
  // open(name): straight to one piece (its type, searched by name) — used by the neighbors' BFF outfit button.
  function open(name) {
    nb = null;
    const p = typeof name === "string" && PIECES.find(function (x) { return x.name === name; });
    if (p) {
      mode = "type"; type = p.type; show = "all"; grade = ""; shop = ""; q = p.name.toLowerCase();
      $("ward-search").value = p.name; $("ward-grade").value = ""; $("ward-shop").value = "";
      setDet("type-" + p.type);
    }
    render(); A.showView("wardrobe");
  }

  function start() {
    A = window.PPApp;
    W = window.PP_DATA && window.PP_DATA.wardrobe;
    // stays hidden until the full NiaDB wardrobe is in (it's still downloading)
    if (!W || W.pieces.length < 500) { document.querySelectorAll('.catbar button[data-cat="wardrobe"]').forEach(function (b) { b.hidden = true; }); W = null; return; }
    PIECES = W.pieces.map(function (r) { return { slug: r[0], name: r[1], type: r[2], color: r[3], set: r[4], stars: r[5], shop: r[6], sell: r[7], pic: r[8], buy: r[9] || 0 }; });
    PIECES.forEach(function (p) { BY[p.slug] = p; });
    (W.wear || []).forEach(function (s) { WEAR[s] = 1; });
    // the Wardrobe button in every Omnidex category bar
    document.querySelectorAll(".catbar").forEach(function (bar) {
      bar.addEventListener("click", function (e) {
        const b = e.target.closest("button[data-cat]");
        if (!b) return;
        if (b.dataset.cat === "wardrobe") { e.stopPropagation(); nb = null; open(); return; }
        if (b.dataset.cat === "furniture") return;   // furniture.js
        if (bar.id === "cat-switch-w") { e.stopPropagation(); if (b.dataset.cat === "plants") window.PPPlants.open(); else A.openCat(b.dataset.cat); }
      }, true);
    });
    const types = $("ward-types");
    TYPES.forEach(function (t) {
      const b = A.el("button", null, t.title);
      b.type = "button"; b.dataset.type = t.key;
      b.addEventListener("click", function () { type = t.key; render(); });
      types.appendChild(b);
    });
    document.querySelectorAll("#ward-mode button").forEach(function (b) { b.addEventListener("click", function () { mode = b.dataset.mode; render(); }); });
    document.querySelectorAll("#ward-show button").forEach(function (b) { b.addEventListener("click", function () { show = b.dataset.show; render(); }); });
    const gs = $("ward-grade");
    ["grey", "blue", "purple", "gold", "radiant"].forEach(function (g) { const o = A.el("option", null, GRADE_NAME[g]); o.value = g; gs.appendChild(o); });
    gs.addEventListener("change", function () { grade = gs.value; render(); });
    const ss = $("ward-shop");
    PIECES.map(function (p) { return p.shop; }).filter(function (s, i, a) { return s && a.indexOf(s) === i; }).sort().forEach(function (s) {
      const o = A.el("option", null, s); o.value = s; ss.appendChild(o);
    });
    ss.addEventListener("change", function () { shop = ss.value; render(); });
    $("ward-search").addEventListener("input", function (e) { q = e.target.value.trim().toLowerCase(); render(); });
    render();
    A.renderHome();
  }
  window.PPWardrobe = { setOwned: function (s, on) { setOwned(s, on); save(); }, pieces: function () { return PIECES; }, owned: owned, progress: progress, setsDone: setsDone, render: render, tile: tile, open: open, openFor: openFor, nbCount: nbCount, nbGlenn: nbGlenn, wears: function (name) { const p = PIECES.find(function (x) { return x.name === name; }); return !!(p && WEAR[p.slug]); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
