// Import from screenshots (v269): pick screenshots of the game's bag (Crops & Materials tab), the app reads every
// slot (bagread.js), shows what it found, asks "Which item is this?" for the ones it isn't sure of (and remembers
// your answer on this phone), and only saves when you tap Save. A screenshot is the truth for every item it shows:
// stacks of the same item are added up, the circle's colour is the quality, and the same slots seen in two
// overlapping screenshots count once. Materials and flowers go in the Craft toolbox, crops, fruit, mushrooms, Egg,
// Milk and Meat in the Cook basket, seed bags mark the crop as one you have seeds of (Planting), flower plants with
// roots are your stems for Flower breeding (Popy, 23 Dec).
// v269 also reads the other bag tabs (Popy, 25 Dec): Consumables (dishes go in Dishes made; crops and fruit there are
// left to the Crops & Materials tab, blueprint cards are skipped), Creatures (Cook basket at the species' colour,
// toolbox for bug materials, Omnidex tick), Clothing and Furniture (ticked as owned; furniture that can be gifted is
// also counted on the Crafted shelf). The tab is told by the dark tab button; the last tab isn't read.
(function () {
  "use strict";
  const STORE_TEACH = "pp.bagteach.v1";   // [{ n: name ("_" = not tracked), a: base64 of a 32 x 32 RGBA icon }]
  let refStat = { ok: 0, bad: 0, err: "" };
  let A = null, refsBy = {}, refsBusy = {}, open = false, petals = [];   // petals: [{ name, f }] of the flower pictures
  let rows = [], shots = 0, busy = "", done = null, other = 0;
  const TABS = ["Consumables", "Crops & Materials", "Creatures", "Clothing", "Furniture"];
  const $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } }
  function slug(n) { return n.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  const MATS = ["Bamboo Log", "Baobab Wood", "Broken Seashell", "Broken Wood", "Cactus Fiber", "Coral Branch", "Dracaena Wood", "Fir Wood",
    "Flamewood", "Frostpine Wood", "Ginkgo Wood", "Goldflux Ore", "Iron Ore", "Meteorite Ore", "Pure Snowflake", "Quartz",
    "Raw Timber", "Snow Crystal", "Stone", "Tree Sap", "Unidentified Stone", "Wildgrass"];
  const QN = ["grey", "blue", "purple", "gold", "rainbow"];

  // ---------- What each name is, and where it goes ----------
  // dest: mat | flower (Craft toolbox) · basket (Cook basket, kind) · seed (Planting, crop) · skip (not tracked).
  let CAT = null;
  const ALIAS = {}, GRADES = [];
  function catalog() {
    if (CAT) return CAT;
    const pl = window.PP_DATA.plants || {}, c = {};
    MATS.forEach(function (n) { c[n] = { dest: "mat", pics: ["icons/mat-" + slug(n) + ".webp"] }; });
    (pl.crops || []).forEach(function (e) {
      c[e[0]] = { dest: "basket", kind: e[0], pics: e[1].filter(function (v) { return v[2]; }).map(function (v) { return "img/plants/" + v[2] + ".webp"; }) };
      c[e[0] + " seeds"] = { dest: "seed", crop: e[0], pics: [] };
      e[1].forEach(function (v) { if (v[1] !== e[0]) { ALIAS[v[1].toLowerCase()] = e[0]; GRADES.push(v[1]); } });   // "Strange Tomato" = Tomato: the disc colour gives the grade
    });
    (pl.flowers || []).forEach(function (g) { g[1].forEach(function (v) {
      c[v[1]] = { dest: "flower", pics: v[2] ? ["img/plants/" + v[2] + ".webp"] : [] };
      c[v[1] + " plant"] = { dest: "stem", flower: v[1], pics: [] };   // with roots: a stem to plant (Flower breeding)
    }); });
    (pl.mushrooms || []).forEach(function (m) { c[m[0]] = { dest: "basket", kind: "Mushroom", pics: m[1] ? ["img/plants/" + m[1] + ".webp"] : [] }; });
    (pl.fruit || []).forEach(function (m) { c[m[0]] = { dest: "basket", kind: m[0], pics: m[1] ? ["img/plants/" + m[1] + ".webp"] : [] }; });
    (pl.wild || []).forEach(function (m) { if (!c[m[0]]) c[m[0]] = { dest: "skip", pics: m[1] && !/unknown/.test(m[1]) ? ["img/plants/" + m[1] + ".webp"] : [] }; });
    [["Egg", "icons/ing-egg.webp"], ["Milk", "icons/ing-milk.webp"], ["Meat", "icons/ing-meat.webp"]].forEach(function (x) { c[x[0]] = { dest: "basket", kind: x[0], pics: [x[1]] }; });
    Object.keys(c).forEach(function (n) { c[n].tab = 1; });
    const add = function (n, e) { if (!c[n]) c[n] = e; };
    const D = A.data || {};
    (D.recipes || []).forEach(function (r) { const u = r.unknown ? null : A.artUrl(r); if (u) add(r.name, { dest: "dish", tab: 0, pics: [u] }); });
    ["fish", "bugs", "shore"].forEach(function (k) { (D[k] || []).forEach(function (it) { const u = A.artUrl(it); add(it.name, { dest: "creature", tab: 2, item: it, pics: u ? [u] : [] }); }); });
    ((window.PP_DATA.wardrobe || {}).pieces || []).forEach(function (p) { add(p[1], { dest: "wear", tab: 3, slug: p[0], pics: p[8] ? ["img/wardrobe/" + p[0] + ".webp"] : [] }); });
    ((window.PP_DATA.furniture || {}).pieces || []).forEach(function (p) { add(p[1], { dest: "furn", tab: 4, slug: p[0], pics: p[8] ? ["img/furniture/" + p[0] + ".webp"] : [] }); });
    c._ = { dest: "skip", pics: [] };
    c["~stem"] = { dest: "ask", pics: [] };   // a flower plant, which one not known yet
    return (CAT = c);
  }
  function where(n) {
    const e = catalog()[n];
    if (!e) return "";
    if (e.dest === "dish") return "Cook: Dishes made";
    if (e.dest === "creature") { const k = creatureKind(e); return ["Omnidex", k ? "Cook basket (" + k + ")" : "", isMat(n) ? "Craft toolbox" : ""].filter(Boolean).join(" · "); }
    if (e.dest === "wear") return "Omnidex: Wardrobe";
    if (e.dest === "furn") return "Omnidex: Furniture" + (giftCard(e) ? " · Crafted shelf (gifts)" : "");
    return e.dest === "mat" || e.dest === "flower" ? "Craft toolbox" : e.dest === "basket" ? "Cook basket" + (e.kind !== n ? " (" + e.kind + ")" : "") : e.dest === "seed" ? "Planting: seeds you have" : e.dest === "stem" ? "Flower breeding: my stems" : "not tracked by the app";
  }

  function creatureKind(e) { return window.PPCatching && window.PPCatching.basketKind ? window.PPCatching.basketKind(e.item) : null; }
  function isMat(n) { return !!(window.PPInspo.isMat && window.PPInspo.isMat(n)); }
  function speciesTier(e) { return Math.max(0, Math.min(3, (e.item.rarity || 1) - 1)); }
  // A furniture piece that has a craft card and can be gifted (Crafting Tables can't): counted on the Crafted shelf.
  function giftCard(e) { const c = window.PPInspo.card && window.PPInspo.card(e.slug); return c && c.sub !== "Crafting Tables" ? c : null; }

  // ---------- References: the app's pictures, pictures cut from real bags, and what you taught ----------
  function imgOf(src) { return new Promise(function (ok) { const i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function b64(a) { let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); }
  function unb64(s) { const t = atob(s), a = new Uint8ClampedArray(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; }
  function dataUrl(f) { return new Promise(function (ok) { const r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { ok(null); }; r.readAsDataURL(f); }); }
  function taught() { return load(STORE_TEACH, []); }
  // The pictures for one bag tab (loaded the first time that tab is read). Consumables also gets the crops and
  // fruit, which show up there too.
  function getRefs(tab) {
    if (tab == null) tab = 1;
    if (refsBy[tab]) return Promise.resolve(refsBy[tab]);
    if (refsBusy[tab]) return refsBusy[tab];
    const R = window.PPBagRead, c = catalog(), out = [], jobs = [];
    if (tab === 1) petals = [];
    // One picture that can't be read (missing, or blocked from the canvas) must not stop the others.
    function safe(f) { return function (im) { if (!im) { refStat.bad++; return; } try { f(im); refStat.ok++; } catch (e) { refStat.bad++; refStat.err = String(e && e.message || e); } }; }
    Object.keys(c).forEach(function (n) { if (!(c[n].tab === tab || (tab === 0 && c[n].tab === 1 && c[n].dest === "basket"))) return; c[n].pics.forEach(function (p) { jobs.push(imgOf(p).then(safe(function (im) {
      const r = R.pictureRef(im); if (r) out.push({ name: n, ref: r });
      if (c[n].dest === "flower" && tab === 1) petals.push({ name: n, f: R.picturePetals(im) });
    }))); }); });
    jobs.push(imgOf("img/bagrefs.png").then(safe(function (im) {
      const G = R.G, cv = document.createElement("canvas"); cv.width = im.width; cv.height = G;
      const x = cv.getContext("2d"); x.drawImage(im, 0, 0);
      const T = window.PP_DATA.bagref.tabs || [];
      (window.PP_DATA.bagref.refs || []).forEach(function (n, i) { const t = T[i] == null ? 1 : T[i]; if (t === tab || (tab === 0 && t === 1)) out.push({ name: n, ref: R.cutRef(x.getImageData(i * G, 0, G, G).data) }); });
    })));
    refsBusy[tab] = Promise.all(jobs).then(function () {
      taught().forEach(function (t) { const e = c[t.n]; if (t.n === "_" || (e && (e.tab === tab || tab === 0))) out.push({ name: t.n, ref: R.cutRef(unb64(t.a)), mine: true }); });
      refsBy[tab] = out; refsBusy[tab] = null; return out;
    });
    return refsBusy[tab];
  }
  // The 4 flowers whose picture's colours are closest to this plant's: tap one instead of typing.
  function likelyFlowers(r) {
    const f = window.PPBagRead.cellPetals(r.v, r.col);
    return petals.map(function (p) { let s = 0; for (let i = 0; i < 17; i++) s += f[i] * p.f[i]; return [s, p.name]; })
      .sort(function (a, b) { return b[0] - a[0]; }).slice(0, 4).map(function (x) { return x[1] + " plant"; });
  }
  // The game's name for what's in the circle: a grey crop is Stunted, a gold one Dreamcrown (Popy, 23 Dec).
  function shown(r) {
    const e = catalog()[r.name];
    if (!e || e.dest !== "basket" || e.kind !== r.name || !(window.PP_DATA.plants.crops || []).some(function (c) { return c[0] === r.name; })) return r.name;
    return [ "Stunted " + r.name, r.name, r.name + " (Plump or Strange)", "Dreamcrown " + r.name, "Radiant Dreamcrown " + r.name ][Math.min(4, r.tier)];
  }
  function teach(row, name) {
    const R = window.PPBagRead, a = R.cutOf(row.v, row.col), t = taught();
    t.push({ n: name, a: b64(a) }); keep(STORE_TEACH, t.slice(-400));
    const ref = R.cutRef(a);
    Object.keys(refsBy).forEach(function (t) { refsBy[t].push({ name: name, ref: ref, mine: true }); });
    row.name = name; row.sure = true; row.taught = true; row.stem = false;
    // The same icon elsewhere in this import gets the same answer (checked against this one picture only, so a tap stays instant).
    rows.forEach(function (r) { if (r === row || r.sure || r.tier !== row.tier || r.tab !== row.tab) return; if (R.matches(r.v, r.col, ref)) { r.name = name; r.sure = true; r.stem = false; } });
  }

  // ---------- Reading ----------
  function key(r) { return (r.sure ? r.name : "?" + Math.round(r.v[400] + r.v[500])) + "|" + r.tier + "|" + r.n; }
  // The longest run of slots this screenshot shares with one read before (scrolling overlap): those count once.
  function dropOverlap(list) {
    const prev = rows.slice(), keys = list.map(key), pk = prev.map(key);
    let best = 0, at = -1;
    for (let i = 0; i < pk.length; i++) for (let j = 0; j < keys.length; j++) {
      let k = 0; while (i + k < pk.length && j + k < keys.length && pk[i + k] === keys[j + k] && prev[i + k].shot !== shots) k++;
      if (k > best) { best = k; at = j; }
    }
    if (best >= 4 && new Set(keys.slice(at, at + best)).size >= 2) return list.filter(function (_, j) { return j < at || j >= at + best; });
    return list;
  }
  function readFiles(files) {
    busy = "Getting ready…"; render(); other = 0;
    Promise.resolve().then(function () {
      let p = Promise.resolve(), i = 0;
      Array.prototype.forEach.call(files, function (f) {
        p = p.then(function () {
          i++; busy = "Reading screenshot " + i + " of " + files.length + "…"; render();
          return new Promise(function (ok) { setTimeout(ok, 30); }).then(function () { return dataUrl(f); }).then(imgOf).then(function (im) {
            if (!im) { done = "One file isn't a picture the app can open."; return; }
            const R = window.PPBagRead;
            let px, tab;
            try { px = R.pixels(im); tab = R.tab(px); } catch (e) { done = "Couldn't read that screenshot (" + (e && e.message || e) + ")."; return; }
            if (tab == null || tab > 4) { other++; return; }
            if (!refsBy[tab]) { busy = "Getting the " + TABS[tab] + " pictures ready (once)…"; render(); }
            return getRefs(tab).then(function (refs) {
            busy = "Reading screenshot " + i + " of " + files.length + " (" + TABS[tab] + ")…"; render();
            return new Promise(function (ok) { setTimeout(ok, 30); }).then(function () {
            shots++;
            let read;
            try { read = R.read(px, refs); } catch (e) { done = "Couldn't read that screenshot (" + (e && e.message || e) + ")."; return; }
            const got = read.map(function (r) { r.shot = shots; r.on = true; r.tab = tab;
              if (tab === 0 && r.score > 85 && R.isCard(r.v)) { r.name = "_"; r.sure = true; }   // a blueprint card
              if (r.name === "~stem" || (!r.sure && / plant$/.test(r.name || ""))) { r.stem = true; r.sure = false; r.alts = likelyFlowers(r); } return r; });
            if (!got.length) { busy = ""; done = "No bag found in one screenshot: open your bag in the game and take the screenshot there."; return; }
            dropOverlap(got).forEach(function (r) { rows.push(r); });
            }); });
          });
        });
      });
      return p;
    }).then(function () {
      busy = "";
      if (other) done = other + (other > 1 ? " screenshots were" : " screenshot was") + " left out: the app reads the Consumables, Crops & Materials, Creatures, Clothing and Furniture tabs of the bag.";
      render();
    });
  }

  // ---------- Saving ----------
  // A row that changes something: crops and fruit seen in Consumables are left to the Crops & Materials tab.
  function useful(r) { const e = catalog()[r.name]; return !!e && e.dest !== "skip" && e.dest !== "ask" && !(r.tab === 0 && e.dest !== "dish"); }
  function plan() {
    const c = catalog(), out = {};
    const put = function (k, e, name, n, t) { const o = out[k] || (out[k] = { e: e, name: name, n: 0, q: [0, 0, 0, 0, 0] }); o.n += n; o.q[t] += n; };
    rows.forEach(function (r) {
      if (!r.on || !r.sure || r.n == null || !useful(r)) return;
      const e = c[r.name];
      if (e.dest === "dish") return put("d:" + r.name, e, r.name, r.n, Math.min(4, r.tier));
      if (e.dest === "creature") {
        const kind = creatureKind(e), t = speciesTier(e);
        if (kind) put("b:" + kind, { dest: "basket", kind: kind }, kind, r.n, t);
        if (isMat(r.name)) put("m:" + r.name, { dest: "mat" }, r.name, r.n, 0);
        if (!A.caught[e.item.cat].has(r.name)) out["c:" + r.name] = { e: { dest: "tick", item: e.item }, name: r.name, n: 1, q: [] };
        return;
      }
      if (e.dest === "wear" || e.dest === "furn") {
        const W = e.dest === "wear" ? window.PPWardrobe : window.PPFurniture;
        if (W && !W.owned(e.slug)) out["o:" + e.slug] = { e: { dest: "own", W: W, slug: e.slug, what: e.dest === "wear" ? "Wardrobe" : "Furniture" }, name: r.name, n: 1, q: [] };
        if (e.dest === "furn" && giftCard(e)) put("h:" + e.slug, { dest: "shelf", slug: e.slug }, r.name, r.n, 0);
        return;
      }
      const k = e.dest === "basket" ? "b:" + e.kind : e.dest === "seed" ? "s:" + e.crop : e.dest === "stem" ? "t:" + e.flower : "m:" + r.name;
      const o = out[k] || (out[k] = { e: e, name: e.dest === "basket" ? e.kind : e.dest === "seed" ? e.crop : e.dest === "stem" ? e.flower : r.name, n: 0, q: [0, 0, 0, 0, 0] });
      o.n += r.n; o.q[Math.min(4, r.tier)] += r.n;
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }
  function madeOf(n) { return (A.madeNames ? A.madeNames() : {})[n] || 0; }
  function oldOf(o) {
    if (o.e.dest === "dish") return madeOf(o.name);
    if (o.e.dest === "tick" || o.e.dest === "own") return "not yet";
    if (o.e.dest === "shelf") return (window.PPInspo.shelf()[o.e.slug] || 0);
    if (o.e.dest === "basket") { const a = A.basketGet(o.name); return Array.isArray(a) ? a.reduce(function (x, y) { return x + y; }, 0) : a === "some" ? "some" : 0; }
    if (o.e.dest === "seed") { const f = A.settings.farm || {}; return f.have && f.have[o.name] ? "yes" : "—"; }
    if (o.e.dest === "stem") return (A.settings.bstock || {})[o.name] || 0;
    const h = window.PPInspo.haveOf(o.name); return h == null ? 0 : h === Infinity ? "some" : h;
  }
  function save() {
    const P = plan(), I = window.PPInspo, undo = [];
    const IC = window.PPInspo;
    P.forEach(function (o) {
      if (o.e.dest === "dish") {
        const r = A.recipeNamed ? A.recipeNamed(o.name) : null, h = r && A.qualityOf ? (A.qualityOf(r) || 1) : 1, gone = [];
        let have = madeOf(o.name);
        while (have > o.n) { const m = A.takeMade(o.name); if (!m) break; gone.push(m); have--; }
        let added = 0;
        while (have < o.n) { A.putMade({ n: o.name, h: h, parts: [], took: [], at: Date.now() }); have++; added++; }
        undo.push(function () { for (let j = 0; j < added; j++) A.takeMade(o.name); gone.reverse().forEach(function (m) { A.putMade(m); }); });
        return;
      }
      if (o.e.dest === "tick") { const set = A.caught[o.e.item.cat]; set.add(o.name); A.saveCaught(); undo.push(function () { set.delete(o.name); A.saveCaught(); }); return; }
      if (o.e.dest === "own") { const W = o.e.W, sl = o.e.slug; W.setOwned(sl, true); undo.push(function () { W.setOwned(sl, false); }); return; }
      if (o.e.dest === "shelf") {
        const sl = o.e.slug; let have = IC.shelf()[sl] || 0, d = 0;
        while (have > o.n) { IC.takeShelf(sl); have--; d--; }
        while (have < o.n) { IC.putShelf(sl); have++; d++; }
        undo.push(function () { for (let j = 0; j < Math.abs(d); j++) { if (d > 0) IC.takeShelf(sl); else IC.putShelf(sl); } });
        return;
      }
      if (o.e.dest === "basket") { const was = A.basketGet(o.name); undo.push(function () { A.basketSet(o.name, was); }); A.basketSet(o.name, o.q); }
      else if (o.e.dest === "seed") {
        const f = A.settings.farm || (A.settings.farm = {}); f.have = Object.assign({}, f.have); const was = f.have[o.name];
        undo.push(function () { const g = A.settings.farm || {}; g.have = Object.assign({}, g.have); if (was == null) delete g.have[o.name]; else g.have[o.name] = was; A.settings.farm = g; A.saveSettings(); });
        f.have[o.name] = 1; A.saveSettings();
      } else if (o.e.dest === "stem") {
        const st = A.settings.bstock || (A.settings.bstock = {}), was = st[o.name];
        undo.push(function () { const s2 = A.settings.bstock || (A.settings.bstock = {}); if (was == null) delete s2[o.name]; else s2[o.name] = was; A.saveSettings(); });
        st[o.name] = o.n; A.saveSettings();
      } else { const was = I.haveOf(o.name); undo.push(function () { I.restoreHave(o.name, was); }); I.setHave(o.name, o.n); }
    });
    if (A.renderAll) A.renderAll();
    rows = []; shots = 0; done = "Saved " + P.length + " item" + (P.length === 1 ? "" : "s") + ".";
    render();
    A.feedback({ text: "Bag imported: " + P.length + " items updated", undo: function () { undo.reverse().forEach(function (f) { f(); }); if (A.renderAll) A.renderAll(); } });
  }

  // ---------- The sheet ----------
  function sheet() {
    let sh = $("bag-sheet");
    if (!sh) {
      sh = A.el("div", "craft-sheet catch-sheet bag-sheet"); sh.id = "bag-sheet"; sh.hidden = true;
      sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Import from screenshots");
      const scrim = A.el("div", "sdex-scrim"); scrim.id = "bag-scrim"; scrim.hidden = true; scrim.addEventListener("click", close);
      document.body.appendChild(scrim); document.body.appendChild(sh);
    }
    return sh;
  }
  function close() { open = false; sheet().hidden = true; $("bag-scrim").hidden = true; document.documentElement.classList.remove("catching"); }
  function show() {
    if (window.PPCatching) window.PPCatching.close();
    if (window.PPGather) window.PPGather.close();
    open = true; done = null; sheet().hidden = false; $("bag-scrim").hidden = false; document.documentElement.classList.add("catching");
    render(); sheet().scrollTop = 0; getRefs();
  }
  function names(tab) { const c = catalog(); return Object.keys(c).filter(function (n) { return n !== "_" && n !== "~stem" && (tab == null || c[n].tab === tab); }).sort(); }
  function picker(row, host) {
    const box = A.el("div", "bag-teach");
    const inp = A.el("input"); inp.type = "search"; inp.placeholder = row.stem ? "Flower name, e.g. White Lily plant" : "Type its name…"; inp.setAttribute("list", row.stem ? "bag-plants" : "bag-names-" + (row.tab == null ? 1 : row.tab)); inp.setAttribute("aria-label", "Which item is this?");
    const ok = A.el("button", "btn small", "OK"); ok.type = "button";
    const no = A.el("button", "btn small light", "Not in the app"); no.type = "button"; no.title = "This item isn't in the app (or the app doesn't follow it): skip it now and next time";
    function pick(n) { teach(row, n); render(); }
    ok.addEventListener("click", function () {
      const v = inp.value.trim().toLowerCase(), all = names();
      const m = (row.stem ? all.filter(function (n) { return n.toLowerCase() === v + " plant"; })[0] : null) || all.filter(function (n) { return n.toLowerCase() === v; })[0] || (catalog(), ALIAS[v]);
      if (m) pick(m); else { miss.hidden = false; inp.focus(); }
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ok.click(); });
    no.addEventListener("click", function () { pick("_"); });
    const miss = A.el("p", "hint bag-miss", "No item with that name in the app: pick one from the list, or tap Not in the app."); miss.hidden = true;
    inp.addEventListener("input", function () { miss.hidden = true; });
    const alts = A.el("div", "bag-alts");
    // a flower picture also stands for its plant (with roots), which has no picture of its own until taught
    const sug = [];
    (row.alts || []).forEach(function (n) {
      const e = catalog()[n]; if (!e || n === "_" || n === "~stem") return;
      [n].concat(e.dest === "flower" ? [n + " plant"] : []).forEach(function (k) { if (catalog()[k] && sug.indexOf(k) < 0 && (!row.stem || / plant$/.test(k))) sug.push(k); });
    });
    sug.slice(0, row.stem ? 4 : 6).forEach(function (n) {
      const b = A.el("button", "bag-alt", row.stem ? n.replace(/ plant$/, "") : n); b.type = "button"; b.addEventListener("click", function () { pick(n); }); alts.appendChild(b);
    });
    box.appendChild(alts); box.appendChild(inp); box.appendChild(ok); box.appendChild(no); box.appendChild(miss);
    host.appendChild(box);
  }
  function rowEl(r) {
    const li = A.el("li", "bag-row" + (r.on ? "" : " off"));
    const im = A.el("img", "bag-pic"); im.src = r.thumb; im.alt = ""; li.appendChild(im);
    const mid = A.el("div", "bag-mid");
    if (r.sure && r.name !== "_") {
      const nm = A.el("button", "bag-name linkish", shown(r)); nm.type = "button"; nm.title = "Not this item? Tap to change it";
      nm.addEventListener("click", function () { r.sure = false; r.alts = [r.name].concat(r.alts || []); render(); });
      mid.appendChild(nm);
      mid.appendChild(A.el("span", "bag-where", useful(r) || r.tab !== 0 ? where(r.name) : "counted from your Crops & Materials screenshots"));
    } else { mid.appendChild(A.el("b", "bag-ask", r.stem ? "Which flower plant is this?" : "Which item is this?")); picker(r, mid); }
    li.appendChild(mid);
    const n = A.el("input", "bag-n" + (r.sureN ? "" : " unsure")); n.type = "number"; n.min = "1"; n.inputMode = "numeric"; n.value = r.n == null ? "" : r.n;
    n.setAttribute("aria-label", "How many"); if (!r.sureN) n.title = "Not sure of this number: check it";
    n.addEventListener("change", function () { const v = parseInt(n.value, 10); r.n = v > 0 ? v : null; r.sureN = true; n.classList.remove("unsure"); renderFoot(); });
    li.appendChild(n);
    const q = A.el("span", "qd q-" + QN[Math.min(4, r.tier)], "◆"); q.title = QN[r.tier] + " circle"; li.appendChild(q);
    return li;
  }
  function renderFoot() {
    const f = $("bag-foot"); if (!f) return;
    const P = plan(); f.replaceChildren();
    if (!P.length) return;
    const ul = A.el("ul", "bag-plan");
    P.sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (o) {
      const was = oldOf(o), now = o.e.dest === "seed" ? "yes" : o.e.dest === "tick" ? "caught ✓" : o.e.dest === "own" ? "owned ✓" : o.n;
      const isCrop = o.e.dest === "basket" && (window.PP_DATA.plants.crops || []).some(function (c) { return c[0] === o.name; });
      const parts = isCrop && o.q.filter(function (n) { return n > 0; }).length > 1 ? " (" + o.q.map(function (n, t) { return n ? n + " " + ["Stunted", "plain", "purple", "Dreamcrown", "Radiant"][t] : ""; }).filter(Boolean).join(", ") + ")" : "";
      ul.appendChild(A.el("li", was === now ? "same" : "", o.name + (o.e.dest === "seed" ? " seeds" : o.e.dest === "stem" ? " (stems)" : o.e.dest === "dish" ? " (Dishes made)" : o.e.dest === "shelf" ? " (Crafted shelf)" : o.e.dest === "tick" ? " (Omnidex)" : o.e.dest === "own" ? " (" + o.e.what + ")" : "") + "  " + was + " → " + now + parts));
    });
    const d = A.el("details", "bag-plan-box"); d.appendChild(A.el("summary", "", "What will change (" + P.length + ")")); d.appendChild(ul); f.appendChild(d);
    const b = A.el("button", "btn", "Save " + P.length + " item" + (P.length === 1 ? "" : "s")); b.type = "button"; b.addEventListener("click", save); f.appendChild(b);
  }
  function render() {
    if (!open) return;
    const sh = sheet(), top = sh.scrollTop; sh.replaceChildren();
    const head = A.el("div", "cs-head"), h = A.el("h2", "catch-title");
    const hi = A.el("img"); hi.src = "icons/bag-backpack.webp"; hi.alt = ""; h.appendChild(hi); h.appendChild(document.createTextNode("Import from screenshots"));
    head.appendChild(h);
    const x = A.el("button", "cs-close", "\u2715"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", close); head.appendChild(x);
    sh.appendChild(head);
    if (!document.getElementById("bag-names-1")) {
      [0, 1, 2, 3, 4].map(function (t) { return ["bag-names-" + t, t === 1 ? names(1).concat(GRADES).sort() : names(t)]; }).concat([["bag-plants", names(1).filter(function (n) { return / plant$/.test(n); })]]).forEach(function (x) {
        const dl = A.el("datalist"); dl.id = x[0]; x[1].forEach(function (n) { const o = A.el("option"); o.value = n; dl.appendChild(o); }); document.body.appendChild(dl);
      });
    }
    if (!rows.length) sh.appendChild(A.el("p", "hint catch-hint", "In the game, open your bag and screenshot each tab you want to update (Consumables, Crops & Materials, Creatures, Clothing, Furniture): scroll and take another until you've seen every row. Pick them all here. A tab's screenshots set its counts, so include all of its rows. Nothing is saved until you check and tap Save."));
    if (done) sh.appendChild(A.el("p", "bag-done", done));
    const pick = A.el("label", "btn" + (rows.length ? " light small" : ""), rows.length ? "Add more screenshots" : "Pick screenshots");
    const inp = A.el("input"); inp.type = "file"; // no accept filter: Android then offers Files too, not only the photo picker (non-pictures are skipped)
    inp.multiple = true; inp.hidden = true; inp.id = "bag-files";
    inp.addEventListener("change", function () { if (inp.files.length) { done = null; readFiles(inp.files); } });
    pick.appendChild(inp);
    if (busy) sh.appendChild(A.el("p", "bag-busy", busy)); else sh.appendChild(pick);
    if (window.PP_PREVIEW && !busy && taught().length) sh.appendChild(copyBtn());
    if (window.PP_PREVIEW && Object.keys(refsBy).length) sh.appendChild(A.el("p", "hint", "Test info: " + refStat.ok + " pictures ready, " + refStat.bad + " failed" + (refStat.err ? " (" + refStat.err + ")" : "") + "."));   // test preview only: send your answers back to be shipped
    if (rows.length) {
      const c = catalog();
      const ask = rows.filter(function (r) { return !r.sure; }), ready = rows.filter(function (r) { return r.sure && useful(r); }),
        skip = rows.filter(function (r) { return r.sure && !useful(r); });
      const nUns = ready.filter(function (r) { return !r.sureN; }).length;
      sh.appendChild(A.el("p", "hint", rows.length + " slots read · " + ready.length + " ready" + (nUns ? " (" + nUns + " numbers to check, in red)" : "") + " · " + ask.length + " to name · " + skip.length + " not tracked"));
      if (ask.length) {
        sh.appendChild(A.el("h3", "gather-h", "Which item is this? (" + ask.length + ")"));
        sh.appendChild(A.el("p", "hint", "Tap the right name once: this phone remembers it next time."));
        const plants = ask.filter(function (r) { return r.stem; });
        if (plants.length > 1) {
          const sk = A.el("button", "btn small light", "Skip the " + plants.length + " flower plants this time"); sk.type = "button";
          sk.addEventListener("click", function () { plants.forEach(function (r) { r.name = "_"; r.sure = true; r.stem = false; }); render(); });
          sh.appendChild(sk);
        }
        const ul = A.el("ul", "bag-list"); ask.forEach(function (r) { ul.appendChild(rowEl(r)); }); sh.appendChild(ul);
      }
      if (ready.length) { sh.appendChild(A.el("h3", "gather-h", "Ready (" + ready.length + ")")); const ul = A.el("ul", "bag-list"); ready.forEach(function (r) { ul.appendChild(rowEl(r)); }); sh.appendChild(ul); }
      if (skip.length) {
        const d = A.el("details", "bag-skip"); d.appendChild(A.el("summary", "", "Skipped: not in the app, or counted elsewhere (" + skip.length + ")"));
        const g = A.el("div", "bag-skip-pics"); skip.forEach(function (r) { const i = A.el("img"); i.src = r.thumb; i.alt = ""; i.title = r.name === "_" ? "" : r.name; g.appendChild(i); });
        d.appendChild(g); sh.appendChild(d);
      }
      const foot = A.el("div", "bag-foot"); foot.id = "bag-foot"; sh.appendChild(foot); renderFoot();
      const cl = A.el("button", "linkish", "Start over"); cl.type = "button"; cl.addEventListener("click", function () { rows = []; shots = 0; render(); }); sh.appendChild(cl);
    }
    sh.scrollTop = top;
  }

  // Test preview only (window.PP_PREVIEW): copies the names you taught, each with a small 8 x 8 copy of its icon,
  // so they can be matched to the bag screenshots and shipped as references for everyone.
  function copyBtn() {
    const b = A.el("button", "btn small light", "Copy my answers"); b.type = "button";
    b.addEventListener("click", function () {
      const lines = taught().map(function (t) {
        const a = unb64(t.a), s8 = new Uint8ClampedArray(8 * 8 * 3);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) for (let c = 0; c < 3; c++) {
          let sum = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) sum += a[((y * 4 + j) * 32 + x * 4 + i) * 4 + c];
          s8[(y * 8 + x) * 3 + c] = sum / 16;
        }
        return t.n + "\t" + b64(s8);
      });
      const txt = "PP bag answers v1 (" + lines.length + ")\n" + lines.join("\n");
      const done2 = function () { A.feedback({ text: lines.length + " answers copied: paste them in the chat" }); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done2, function () { window.prompt("Copy this:", txt); });
      else window.prompt("Copy this:", txt);
    });
    return b;
  }
  function start() {
    A = window.PPApp;
    if (!A || !window.PPInspo || !window.PPBagRead) return;
    const b = $("btn-bag-import"); if (b) b.addEventListener("click", show);
    document.addEventListener("keydown", function (e) { if (open && e.key === "Escape") close(); });
  }
  if (window.PPApp && window.PPInspo) start(); else window.addEventListener("load", start);
  window.PPBagImport = { open: show, close: close, rows: function () { return rows; }, plan: plan, read: readFiles, catalog: function () { return catalog(); } };
})();
