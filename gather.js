// Gather: from any screen, the round button left of the screen opens your materials (wood, ore, other) and tree fruit as tiles.
// Tap a tile = you picked one up: +1 in the Craft toolbox. Hold it for a bigger haul (+2 … +10, or type it).
// A material that isn't counted yet asks how many you have. The ones you logged last come first. Every add can be undone.
(function () {
  "use strict";
  const STORE = "pp.gather.v1";   // { recent: [names, last first] }
  let A = null, open = false;
  const $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } }
  const st = Object.assign({ recent: [] }, load(STORE, {}));
  const KINDS = ["Wood", "Mushrooms", "Ore", "Other"], RECENT = 6;
  // Material pictures (game art). A material with none shows its name instead. New ones: icons/mat-<name>.webp.
  const PICS = ["Bamboo Log", "Baobab Wood", "Broken Seashell", "Broken Wood", "Cactus Fiber", "Coral Branch", "Dracaena Wood", "Fir Wood",
    "Flamewood", "Frostpine Wood", "Ginkgo Wood", "Goldflux Ore", "Iron Ore", "Meteorite Ore", "Pure Snowflake", "Quartz",
    "Raw Timber", "Snow Crystal", "Stone", "Tree Sap", "Unidentified Stone", "Wildgrass"];
  const ICON = {}; PICS.forEach(n => { ICON[n] = "icons/mat-" + n.toLowerCase().replace(/ /g, "-") + ".webp"; });

  // Tree fruits go in the Cook basket (Bamboo Shoot still cooks as a vegetable), each shown next to the wood of its plant.
  const FRUIT_AFTER = { "Mango": "Flamewood", "Avocado": "Flamewood", "Bamboo Shoot": "Bamboo Log", "Apple": "Raw Timber", "Plum": "Raw Timber", "Cactus Fruit": "Cactus Fiber" };
  // Popy's Wood order: Broken Wood, Tree Sap, the woods with fruit, then the rest (anything new lands before that last group).
  const WOOD_FIRST = ["Broken Wood", "Tree Sap", "Bamboo Log", "Flamewood", "Raw Timber", "Cactus Fiber"];
  const IN_WOOD = ["Cactus Fiber"];   // shown with the woods here (with its Cactus Fruit), even if the toolbox files it under Other
  const WOOD_LAST = ["Baobab Wood", "Dracaena Wood", "Ginkgo Wood", "Fir Wood", "Frostpine Wood"];
  function woodRank(n) { const i = WOOD_FIRST.indexOf(n), j = WOOD_LAST.indexOf(n); return i !== -1 ? i : j !== -1 ? 100 + j : 50; }
  // Cook basket items: tree fruit (each its own kind) and mushrooms (they all cook as "Mushroom").
  function fruits() {
    return ((window.PP_DATA.plants || {}).fruit || []).map(function (f) { return { name: f[0], bk: f[0], pic: f[1] ? "img/plants/" + f[1] + ".webp" : null }; });
  }
  function mushrooms() {
    return ((window.PP_DATA.plants || {}).mushrooms || []).map(function (f) { return { name: f[0], bk: "Mushroom", kind: "Mushrooms", pic: f[1] ? "img/plants/" + f[1] + ".webp" : null }; });
  }
  const FRUIT = {};
  function bkOf(name) { if (!Object.keys(FRUIT).length) fruits().concat(mushrooms()).forEach(function (f) { FRUIT[f.name] = f.bk; }); return FRUIT[name] || null; }
  function isFruit(name) { return !!bkOf(name); }
  function haveOf(name) { const k = bkOf(name); if (k) { const n = A.basketCount(k); return n ? n : null; } return I().haveOf(name); }
  function where(name) { const k = bkOf(name); return k ? (k !== name ? k + " " : "") + "in your Cook basket" : "in your toolbox"; }

  function I() { return window.PPInspo; }
  function used(name) { st.recent = [name].concat(st.recent.filter(function (n) { return n !== name; })).slice(0, 12); keep(STORE, st); }
  function countText(h) { return h == null ? "0" : h === Infinity ? "not counted" : String(h); }

  function add(name, d, node) {
    if (isFruit(name)) {
      const k = bkOf(name);
      A.basketStep(k, d); used(name); render();
      A.feedback({ text: name + " +" + d + " \u00B7 " + A.basketCount(k) + " " + where(name), undo: function () { A.basketStep(k, -d); render(); } });
      const again0 = sheet().querySelector('[data-mat="' + CSS.escape(name) + '"]');
      A.pop(again0 || node);
      return;
    }
    const before = I().haveOf(name);
    if (before === Infinity) { askTotal(name, node); return; }
    I().addHave(name, d); used(name);
    A.renderAll(); render();
    A.feedback({ text: name + " +" + d + " \u00B7 " + I().haveOf(name) + " in your toolbox", undo: function () {
      I().addHave(name, -d); A.renderAll(); render();
    } });
    const again = sheet().querySelector('[data-mat="' + CSS.escape(name) + '"]');
    A.pop(again || node);
  }
  function setTotal(name, n, node) {
    const before = I().haveOf(name);
    I().setHave(name, n); used(name);
    A.renderAll(); render();
    A.feedback({ text: name + ": " + n + " in your toolbox", undo: function () {
      I().restoreHave(name, before);
      A.renderAll(); render();
    } });
    const again = sheet().querySelector('[data-mat="' + CSS.escape(name) + '"]');
    A.pop(again || node);
  }

  // Hold a tile (or tap one that isn't counted): how many?
  function picker(name, node, total) {
    const old = $("gather-q"); if (old) old.remove();
    const box = A.el("div", "catch-q gather-q"); box.id = "gather-q"; box.setAttribute("role", "group");
    box.appendChild(A.el("div", "catch-q-t", total ? name + ": how many do you have now?" : name + ": how many did you get?"));
    if (!total) {
      const row = A.el("div", "gather-amts");
      [2, 3, 4, 5, 10].forEach(function (n) {
        const b = A.el("button", "btn gather-amt", "+" + n); b.type = "button";
        b.addEventListener("click", function () { box.remove(); add(name, n, node); });
        row.appendChild(b);
      });
      box.appendChild(row);
    }
    const f = A.el("form", "gather-type");
    const inp = document.createElement("input");
    inp.type = "number"; inp.min = "1"; inp.max = "9999"; inp.inputMode = "numeric"; inp.className = "be-input";
    inp.placeholder = total ? "How many" : "Other"; inp.setAttribute("aria-label", total ? "How many " + name + " you have" : "How many " + name + " you got");
    const ok = A.el("button", "btn small", total ? "Set" : "Add"); ok.type = "submit";
    f.appendChild(inp); f.appendChild(ok);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      const v = parseInt(inp.value, 10);
      if (isNaN(v) || v < (total ? 0 : 1)) { inp.focus(); return; }
      box.remove();
      if (total) setTotal(name, Math.min(9999, v), node); else add(name, Math.min(9999, v), node);
    });
    box.appendChild(f);
    const x = A.el("button", "linkish", "Cancel"); x.type = "button"; x.addEventListener("click", function () { box.remove(); });
    box.appendChild(x);
    sheet().appendChild(box);
    if (total) setTimeout(function () { inp.focus(); }, 50);
    A.pop(node);
  }
  function askTotal(name, node) { picker(name, node, true); }

  function sheet() {
    let sh = $("gather-sheet");
    if (!sh) {
      sh = A.el("div", "craft-sheet catch-sheet gather-sheet"); sh.id = "gather-sheet"; sh.hidden = true;
      sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Gather");
      const scrim = A.el("div", "sdex-scrim"); scrim.id = "gather-scrim"; scrim.hidden = true;
      scrim.addEventListener("click", close);
      document.body.appendChild(scrim); document.body.appendChild(sh);
    }
    return sh;
  }
  function close() { open = false; sheet().hidden = true; $("gather-scrim").hidden = true; document.documentElement.classList.remove("catching", "gathering"); }
  function show() {
    if (window.PPCatching) window.PPCatching.close();
    open = true; sheet().hidden = false; $("gather-scrim").hidden = false; document.documentElement.classList.add("catching", "gathering");
    render(); sheet().scrollTop = 0;
  }

  function tile(m) {
    const h = haveOf(m.name);
    const b = A.el("button", "gather-tile" + (h == null ? " none" : h === Infinity ? " unc" : "")); b.type = "button"; b.dataset.mat = m.name;
    b.setAttribute("aria-label", m.name + ", " + countText(h) + ". Tap: one more. Hold: more than one.");
    const src = ICON[m.name] || m.pic;
    if (src) {
      const im = A.el("img", "gather-ico"); im.src = src; im.alt = ""; im.title = m.name; b.appendChild(im);
      b.classList.add("pic");
    } else b.appendChild(A.el("span", "gather-name", m.name));
    b.appendChild(A.el("span", "gather-n", countText(h)));
    b.addEventListener("click", function () { add(m.name, 1, b); });
    A.onHold(b, function () { if (haveOf(m.name) === Infinity) askTotal(m.name, b); else picker(m.name, b, false); });
    return b;
  }
  function render() {
    if (!open) return;
    const sh = sheet(), top = sh.scrollTop;
    sh.replaceChildren();
    const head = A.el("div", "cs-head");
    const h = A.el("h2", "catch-title"); const hi = A.el("img"); hi.src = "icons/mat-stone.webp"; hi.alt = ""; h.appendChild(hi); h.appendChild(document.createTextNode("Gather"));
    head.appendChild(h);
    const x = A.el("button", "cs-close", "\u2715"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", close);
    head.appendChild(x);
    sh.appendChild(head);
    sh.appendChild(A.el("p", "hint catch-hint", "Tap what you just picked up: +1 in your Craft toolbox (fruit and mushrooms: in your Cook basket). Hold it for more than one."));
    // Each tree fruit right after its plant's wood; one whose wood isn't known yet ends the Wood list.
    const mats = [], fr = fruits(), byName = {};
    I().gatherMats().map(function (m) { return IN_WOOD.indexOf(m.name) !== -1 ? Object.assign({}, m, { kind: "Wood" }) : m; }).map(function (m, i) { return { m: m, k: m.kind === "Wood" ? woodRank(m.name) : 0, i: i }; })
      .sort(function (a, b) { return a.k - b.k || a.i - b.i; }).map(function (x) { return x.m; }).forEach(function (m) {
      mats.push(m);
      fr.forEach(function (f) { if (FRUIT_AFTER[f.name] === m.name) { f.kind = m.kind; mats.push(f); } });
    });
    fr.forEach(function (f) { if (!f.kind) { f.kind = "Wood"; mats.push(f); } });
    mushrooms().forEach(function (f) { mats.push(f); });
    mats.forEach(function (m) { byName[m.name] = m; });
    const recent = st.recent.filter(function (n) { return byName[n]; }).slice(0, RECENT);
    if (recent.length) {
      sh.appendChild(A.el("h3", "gather-h", "Recent"));
      const g = A.el("div", "gather-grid"); recent.forEach(function (n) { g.appendChild(tile(byName[n])); }); sh.appendChild(g);
    }
    KINDS.forEach(function (k) {
      const list = mats.filter(function (m) { return m.kind === k && recent.indexOf(m.name) === -1; });
      if (!list.length) return;
      sh.appendChild(A.el("h3", "gather-h", k));
      const g = A.el("div", "gather-grid"); list.forEach(function (m) { g.appendChild(tile(m)); }); sh.appendChild(g);
    });
    sh.scrollTop = top;
  }

  function fab() {
    const b = A.el("button", "catch-fab gather-fab"); b.type = "button"; b.id = "gather-fab";
    b.setAttribute("aria-label", "Gather: log the wood, ore and other materials you picked up");
    const im = A.el("img"); im.src = "icons/mat-stone.webp"; im.alt = ""; b.appendChild(im);
    b.addEventListener("click", function () { if (open) close(); else show(); });
    document.body.appendChild(b);
  }

  function start() {
    A = window.PPApp;
    if (!A || !window.PPInspo) return;
    fab();
    document.addEventListener("keydown", function (e) { if (open && e.key === "Escape") close(); });
  }
  if (window.PPApp && window.PPInspo) start(); else window.addEventListener("load", start);
  window.PPGather = { open: show, close: close };
})();
