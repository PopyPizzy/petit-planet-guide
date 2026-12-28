// Planting › Crops (once "What to grow"): your fields as grids, and which crops to plant today, where, for your goal:
// the most Dough, crops and grades missing from your Omnidex, or one grade (Plump, Strange, Dreamcrown).
//
// Crop facts (from the in-game crop list, Dec 2026):
//   1D crops are ready the next day and give 1 harvest. 2D crops take 2 days per harvest, 3 harvests,
//   then wither. One crop per plot per harvest.
//   Glenn sells seeds for 2 Dough: up to 40 Wheat, 40 Rice and 20 of each other crop a day, no overall cap
//   (more at another planet's Glenn).
//   Dragon Fruit, Blueberry and Garlic seeds come from islet chests; Passion Fruit from Yunguo's garden.
// Farming skill (in-game Farming Skill book). A level's page lists tasks; its rewards come once they're done,
//   so they're yours from the next level: Lv. 2 Strange and Plump crops; Lv. 3 Wheat and Tomato seeds, YieldBoost;
//   Lv. 4 Potato, Carrot, Pineapple, QualityPro; Lv. 5 Melon, Corn; Lv. 6 Cabbage, Eggplant, FastGro;
//   Lv. 7 Cucumber, Strawberry; Dreamcrown from Lv. 6 and Radiant Dreamcrown from Lv. 12 (Bunnyxo's farming guide).
// Quality comes from the layout (Bunnyxo's farming guide): a 3×3 block of one crop can turn Plump; a checkerboard of two
// crops (one in the corners and centre, the other on the edges) can turn Strange, the centre most of all. Rows alternating
// two crops work too. Both are purple. Dreamcrown (gold): put a grown Plump and a grown Strange of the same crop side by side,
// plant new seeds of that crop around them (2×3, or 2×2) and water it a few days without harvesting: the pair and 2 of the
// new plants become one Dreamcrown. A coloured tree or
// flowers next to it make it Radiant (rarer flowers, better crop).
// The value of a crop is the best of selling it to Glenn and cooking it (the same numbers as Best sale).
// Seed costs, fertilizer effects and future Greenmarket prices aren't counted.
(function () {
  "use strict";

  // name: [days per harvest, harvests, where the seeds come from, Glenn's Farming Lv., initials, colour]
  const INFO = {
    Rice: [1, 1, "glenn", 1, "Ri", "#efe3b8"], Wheat: [1, 1, "glenn", 3, "Wh", "#f1cf6b"], Corn: [2, 3, "glenn", 5, "Co", "#f5d23c"],
    "Dragon Fruit": [1, 1, "bag", 0, "DF", "#f07aa8"], Blueberry: [2, 3, "bag", 0, "Bb", "#7c8ff0"],
    Strawberry: [2, 3, "glenn", 7, "St", "#f2707a"], Melon: [2, 3, "glenn", 5, "Me", "#9fd77e"],
    Pineapple: [2, 3, "glenn", 4, "Pi", "#f6b64a"], "Passion Fruit": [2, 3, "bag", 0, "PF", "#b77bd6"],
    Pepper: [1, 1, "glenn", 1, "Pe", "#e9574a"], Tomato: [2, 3, "glenn", 3, "To", "#f0644f"],
    Cabbage: [2, 3, "glenn", 6, "Cb", "#8fd08a"], Cucumber: [2, 3, "glenn", 7, "Cu", "#5fb56a"],
    Carrot: [2, 3, "glenn", 4, "Ca", "#f39a3d"], Garlic: [1, 1, "bag", 0, "Ga", "#ece5d8"],
    Eggplant: [2, 3, "glenn", 6, "Eg", "#9b6bc7"], Potato: [2, 3, "glenn", 4, "Po", "#caa16b"]
  };
  const FERT_LV = { YieldBoost: 3, QualityPro: 4, FastGro: 6 };
  const DREAM_LV = 6;
  // Where each crop goes in a Strange (checkerboard) bed
  const CENTRE = "in the corners and centre", EDGES = "on the edges";
  // In the game's Omnidex order (Plants › Crops)
  const CROP_ORDER = ["Tomato", "Wheat", "Melon", "Pepper", "Rice", "Passion Fruit", "Potato", "Pineapple", "Cabbage", "Corn", "Strawberry", "Cucumber", "Carrot", "Eggplant", "Garlic", "Dragon Fruit", "Blueberry"];
  const NAMES = CROP_ORDER.filter(function (k) { return INFO[k]; }).concat(Object.keys(INFO).filter(function (k) { return CROP_ORDER.indexOf(k) === -1; }));
  const BAG_CROPS = NAMES.filter(function (n) { return INFO[n][2] === "bag"; });
  // Glenn's daily seed limit, per crop (no overall cap): Wheat and Rice 40, every other crop 20.
  function seedCap(n) { return n === "Wheat" || n === "Rice" ? 40 : 20; }
  const MAX_SIDE = 20;
  const MARK = { plump: "Plump", strange: "Strange", dream: "Dreamcrown", radiant: "Radiant Dreamcrown" };
  const MARK_LV = { plump: 2, strange: 2, dream: 6, radiant: 12, yield: 2, stunted: 0, pin: 0 };
  // Quality colour each harvested crop goes into the Cook basket with: 0 grey, 1 blue, 2 purple, 3 gold, 4 rainbow.
  const MARK_TIER = { stunted: 0, plump: 2, strange: 2, dream: 3, radiant: 4 };
  // Fertiliser logged on a tile (tile.f), shown as a see-through tint.
  const FERT = { quality: "QualityPro", yield: "YieldBoost", fast: "FastGro" };
  // Luca Arbor: farming starts with 35 plots at Lv. 2, then +5 at these levels (in-game level rewards).
  const PLOT_UP = [3, 6, 8, 11, 16, 18, 21, 22, 26, 27, 29];
  function plotsAt(l) { return l < 2 ? 0 : 35 + 5 * PLOT_UP.filter(function (x) { return x <= l; }).length; }
  const CELL = 32;

  let A = null, S = null;
  const $ = function (id) { return document.getElementById(id); };
  let tool = "plant";
  let brushCrop = null, brushDay = 0, markKind = "plump", fertKind = "quality";
  let moveFrom = null;           // Move tool: the crop picked up ({ f, i }), waiting for the plot it goes to
  let preview = null;            // the current plan, drawn faded on the grids
  let flash = "";                // a one-off message ("Logged 9 crops…")

  // ---------- stored state (in settings, so it backs up to Drive) ----------
  // farm.fields: [{ id, name, w, h, plots: [cell index…], tiles: { index: { c, d, n, k, b, p, m, w } } }]
  //   c crop, d day planted, n day the next harvest is due, k harvests done, b bed (plain/plump/strange),
  //   p position in its 3×3 bed (0-8, when planted from a suggestion), m mark (strange/plump/dream), w withered,
//   pin 1 = pinned: kept and watered only (Harvested skips it, it's never ready or withered, no fertiliser suggested).
  // farm.log: one entry per crop you harvested: { t, c, b, p, m }.
  function farm() {
    const f = A.settings.farm || {};
    return {
      fields: f.fields || [], perType: f.perType || null, second: !!f.second, bag: f.bag || {}, seeds: f.seeds || {}, have: f.have || {},
      back: f.back || 1, log: f.log || [],
      goal: f.goal === "new" || f.goal === "type" ? f.goal : "dough", gtype: f.gtype in MARK ? f.gtype : "plump",
      fz: f.fz || {}   // fertilizer you have: { quality, yield, fast } (missing = not counted)
    };
  }
  // Undo, one per field: each save that changes a field keeps that field as it was (while the app is open).
  const undoBy = {};
  let lastBy = null;
  function snapBy(fields) { const m = {}; (fields || []).forEach(function (x) { m[x.id] = JSON.stringify(x); }); return m; }
  function saveFarm(f) {
    const now = snapBy(f.fields);
    if (lastBy) Object.keys(now).forEach(function (id) {
      if (lastBy[id] == null || lastBy[id] === now[id]) return;
      const s = undoBy[id] || (undoBy[id] = []);
      s.push(lastBy[id]); if (s.length > 40) s.shift();
    });
    lastBy = now;
    A.settings.farm = f; A.saveSettings();
    syncUndo();
  }
  function syncUndo() {
    document.querySelectorAll(".grow-undo[data-field]").forEach(function (u) { const s = undoBy[u.dataset.field]; u.disabled = !(s && s.length); });
  }
  function undoField(id) {
    const s = undoBy[id], p = s && s.pop(); if (p == null) return;
    const f = farm(), i = f.fields.findIndex(function (z) { return String(z.id) === String(id); });
    if (i < 0) return;
    f.fields[i] = JSON.parse(p); lastBy = snapBy(f.fields);
    A.settings.farm = f; A.saveSettings(); render();
  }
  function undoBtn(fl) {
    const u = el("button", "btn small light grow-undo", "↶ Undo");
    u.type = "button"; u.dataset.field = fl.id;
    u.setAttribute("aria-label", "Undo the last change to " + fl.name);
    const s = undoBy[fl.id]; u.disabled = !(s && s.length);
    u.addEventListener("click", function () { undoField(fl.id); });
    return u;
  }
  function today() { return Math.floor((Date.now() + A.serverOffset * 3600000) / 86400000); }
  function lv() { return A.settings.farming || 1; }

  // ---------- values ----------
  function unitValue(name, q) {
    const it = S.byName(name);
    if (!it) return 0;
    const n = 6;
    let best = 0;
    S.options(it, q, n).forEach(function (o) { if (o.total != null && o.title !== "Sell at the Greenmarket") best = Math.max(best, o.total / n); });
    return best;
  }
  function bestUse(name) {
    const it = S.byName(name);
    let best = null;
    S.options(it, 1, 6).forEach(function (o) { if (o.total != null && o.title !== "Sell at the Greenmarket" && (!best || o.total > best.total)) best = o; });
    return best && best.kind === "cook" ? best.title.replace(/^Cook /, "cook into ") : "sell to Glenn";
  }
  function isPurple(m) { return !!m && m in MARK; }   // "stunted" isn't in MARK: never purple
  // How often crops from a bed of that kind came out purple in your harvests.
  function purpleRate(f, bed) {
    let n = 0, p = 0;
    f.log.forEach(function (e) { if (e.b === bed && e.m !== "stunted") { n++; if (isPurple(e.m)) p++; } });
    return { r: n ? p / n : 0, n: n };
  }

  // ---------- goals ----------
  // The Omnidex entry a harvest registers: "Tomato", "Plump Tomato", "Strange Tomato", "Dreamcrown Tomato".
  function entry(n, kind) { return kind === "plump" ? "Plump " + n : kind === "strange" ? "Strange " + n : kind === "dream" ? "Dreamcrown " + n : kind === "radiant" ? "Radiant Dreamcrown " + n : n; }
  let ENTRIES = null;
  function inOmnidex(name) {
    if (!ENTRIES) { ENTRIES = {}; ((window.PP_DATA.plants || {}).crops || []).forEach(function (g) { g[1].forEach(function (e) { ENTRIES[e[1]] = true; }); }); }
    return !!ENTRIES[name];
  }
  function registered(name) { return !!(A.settings.plants && A.settings.plants[name]); }
  // The goal the plan works to: dough, new, plump, strange or dream. A grade you can't grow yet falls back to Dough.
  function goalOf(f) {
    if (f.goal === "new") return "new";
    if (f.goal === "type") return lv() >= MARK_LV[f.gtype] ? f.gtype : "dough";
    return "dough";
  }
  // What "New crops" can still find: the plain crop, and Plump and Strange from Farming Lv. 2 (Stunted isn't aimed for,
  // and Dreamcrown has its own goal: it takes moving grown crops together).
  function newKinds() { return lv() >= MARK_LV.plump ? ["plain", "plump", "strange"] : ["plain"]; }
  // Every crop entry ticked in the Omnidex (a tick there changes the plan).
  function ticks() { const o = []; NAMES.forEach(function (n) { ["plain", "plump", "strange", "dream", "radiant"].forEach(function (k) { if (registered(entry(n, k))) o.push(entry(n, k)); }); }); return o; }
  function missingList() {
    const out = [];
    NAMES.forEach(function (n) { newKinds().forEach(function (k) { const e = entry(n, k); if (inOmnidex(e) && !registered(e)) out.push(e); }); });
    return out;
  }

  // ---------- the fields ----------
  function stage(t, day) {
    if (t.w) return "withered";
    if (t.pin) return "pinned";   // kept in the ground: watered only, never harvested
    return day >= t.n ? "ready" : "growing";
  }
  let dcReserved = {};   // "field:tile" → true: empty plots kept for a Dreamcrown block (its new seeds, the partner's spot)
  function plotSet(fl) { const s = {}; fl.plots.forEach(function (i) { s[i] = true; }); return s; }
  function freeCells(fl) {
    const ps = plotSet(fl);
    return fl.plots.filter(function (i) { return !fl.tiles[i] && !dcReserved[fl.id + ":" + i]; }).filter(function (i) { return ps[i]; });
  }
  function counts(f) {
    let plots = 0, free = 0, ready = 0;
    const day = today();
    f.fields.forEach(function (fl) {
      plots += fl.plots.length;
      free += freeCells(fl).length;
      Object.keys(fl.tiles).forEach(function (i) { const st = stage(fl.tiles[i], day); if (st === "ready" || st === "withered") ready++; });
    });
    return { plots: plots, free: free, ready: ready };
  }
  // How many more plots the planet allows, beyond those in the other fields (Infinity if unknown).
  function capLeft(g, exceptId) {
    const max = plotsAt((A && A.settings.luca) || 0);
    if (!max) return Infinity;
    let used = 0;
    g.fields.forEach(function (z) { if (z.id !== exceptId) used += z.plots.length; });
    return Math.max(0, max - used);
  }
  let capNote = "";
  function newField(f) {
    const w = 9, h = 6, plots = [], cap = capLeft(f, null);
    for (let i = 0; i < w * h && plots.length < cap; i++) plots.push(i);
    if (plots.length < w * h) capNote = (w * h - plots.length) + " squares left blank: your planet has no more plots to farm. Fix the shape with Shape.";
    return { id: Date.now().toString(36), name: "Field " + (f.fields.length + 1), w: w, h: h, plots: plots, tiles: {} };
  }
  function resize(fl, w, h, g) {
    const cap = g ? capLeft(g, fl.id) : Infinity;
    const plots = [], tiles = {};
    fl.plots.forEach(function (i) { const x = i % fl.w, y = Math.floor(i / fl.w); if (x < w && y < h) plots.push(y * w + x); });
    Object.keys(fl.tiles).forEach(function (i) { const x = i % fl.w, y = Math.floor(i / fl.w); if (x < w && y < h) tiles[y * w + x] = fl.tiles[i]; });
    // new cells become plots
    // new cells become plots, up to what the planet allows; the rest stay blank
    let blank = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x >= fl.w || y >= fl.h) { if (plots.length < cap) plots.push(y * w + x); else blank++; }
    if (blank) capNote = blank + " new squares left blank: your planet has no more plots to farm. Fix the shape with Shape.";
    fl.w = w; fl.h = h; fl.plots = plots; fl.tiles = tiles;
  }
  function plant(fl, i, c, d) {
    fl.tiles[i] = { c: c, d: d, n: d + INFO[c][0], k: 0, m: null, w: false };
  }
  // Beds, read from the layout: a 3×3 block of one crop is a Plump bed; a checkerboard of two crops, or three rows
  // (or columns) alternating two crops, is a Strange bed. Spots are numbered 0-8, the centre is 4.
  function detectBeds(fl) {
    const beds = [], byCell = {}, used = {};
    const crop = function (x, y) { const t = fl.tiles[y * fl.w + x]; return t ? t.c : null; };
    for (let y = 0; y + 3 <= fl.h; y++) for (let x = 0; x + 3 <= fl.w; x++) {
      const g = [];
      let ok = true;
      for (let r = 0; r < 3 && ok; r++) { g.push([]); for (let k = 0; k < 3; k++) { const c = crop(x + k, y + r); if (!c || used[(y + r) * fl.w + x + k]) ok = false; g[r].push(c); } }
      if (!ok) continue;
      const rowSame = function (r) { return g[r][0] === g[r][1] && g[r][1] === g[r][2]; };
      const colSame = function (k) { return g[0][k] === g[1][k] && g[1][k] === g[2][k]; };
      let kind = null, pos = null;
      const A0 = g[0][0], B0 = g[0][1];
      if (A0 !== B0 && [g[0][2], g[1][1], g[2][0], g[2][2]].every(function (c) { return c === A0; }) &&
          [g[1][0], g[1][2], g[2][1]].every(function (c) { return c === B0; })) { kind = "strange"; pos = function (r, k) { return r * 3 + k; }; }   // checkerboard
      else if (rowSame(0) && rowSame(1) && rowSame(2)) {
        if (g[0][0] === g[1][0] && g[1][0] === g[2][0]) { kind = "plump"; pos = function (r, k) { return r * 3 + k; }; }
        else if (g[0][0] === g[2][0]) { kind = "strange"; pos = function (r, k) { return r * 3 + k; }; }
      } else if (colSame(0) && colSame(1) && colSame(2) && g[0][0] === g[0][2] && g[0][0] !== g[0][1]) {
        kind = "strange"; pos = function (r, k) { return k * 3 + r; };     // columns: the middle column counts as the middle row
      }
      if (!kind) continue;
      const cells = [];
      for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
        const i = (y + r) * fl.w + x + k;
        used[i] = true; cells.push(i);
        byCell[i] = { b: kind, p: pos(r, k) };
      }
      beds.push({ kind: kind, x: x, y: y });
    }
    return { beds: beds, byCell: byCell };
  }
  // Pick everything that's ready (logging it) and clear withered plants.
  function harvest(fl) {
    const f = farm();
    const field = f.fields.find(function (x) { return x.id === fl.id; });
    const day = today();
    const beds = detectBeds(field);
    let picked = 0, purple = 0, cleared = 0;
    const got = [];   // Omnidex Plants entries to tick
    const toBasket = {};   // crops for the Cook basket, by quality colour: 1 each, or 2 with increased yield (3 for Rice and Potato)
    // A merging Dreamcrown block stays (don't harvest) until it's marked Dreamcrown or Radiant: then it's picked as one crop.
    const groups = groupsOf(field);
    Object.keys(groups).forEach(function (id) {
      const ts = groups[id].map(function (i) { return field.tiles[i]; });
      const m = ts.map(function (t) { return t.m; }).filter(function (x) { return x === "dream" || x === "radiant"; })[0];
      if (!m || ts.some(function (t) { return t.pin; })) return;   // pinned: kept, not picked
      const c = ts[0].c;
      f.log.push({ t: Date.now(), c: c, b: "dream", p: null, m: m, f: null, y: 0 });
      picked++; purple++;
      got.push(entry(c, m));
      if (!toBasket[c]) toBasket[c] = [0, 0, 0, 0, 0];
      toBasket[c][MARK_TIER[m]] += 1;
      // The pair and 2 seed plants are used up; in a 2×3 the other 2 seed plants stay (the app takes those on one side:
      // fix it with Erase / Plant if the game kept others).
      const all = groups[id], pair = all.filter(function (i) { return field.tiles[i].dr; });
      let seeds = all.filter(function (i) { return !field.tiles[i].dr; });
      // the new plants you marked first, then (if fewer than 2) the ones on one side
      const isPick = function (i) { const u = field.tiles[i]; return u.m === "dream" || u.m === "radiant"; };
      const gone = all.length > 4 && pair.length === 2 ? pair.concat(seeds.sort(function (p, q) {
        const b = boxOf(field, all);
        return (isPick(q) - isPick(p)) || (b.w >= b.h ? (p % field.w) - (q % field.w) || p - q : p - q);
      }).slice(0, 2)) : all;
      all.forEach(function (i) {
        if (gone.indexOf(i) >= 0) { delete field.tiles[i]; return; }
        const t = field.tiles[i]; delete t.dc; delete t.dcn; delete t.dr; t.m = null;
      });
    });
    Object.keys(field.tiles).forEach(function (i) {
      const t = field.tiles[i];
      if (t.dc && groups[t.dc]) return;
      const st = stage(t, day);
      if (st === "withered") { delete field.tiles[i]; cleared++; return; }
      if (st !== "ready") return;
      const bed = beds.byCell[i] || { b: "plain", p: null };
      f.log.push({ t: Date.now(), c: t.c, b: bed.b, p: bed.p, m: t.m || null, f: t.f || null, y: t.y ? 1 : 0 });
      picked++; if (isPurple(t.m)) purple++;
      got.push(t.m === "plump" ? "Plump " + t.c : t.m === "strange" ? "Strange " + t.c : t.m === "radiant" ? "Radiant Dreamcrown " + t.c : t.m === "radiant" ? "Radiant Dreamcrown " + t.c : t.m && t.m !== "stunted" ? "Dreamcrown " + t.c : t.c);
      const tier = t.m in MARK_TIER ? MARK_TIER[t.m] : 1;
      if (!toBasket[t.c]) toBasket[t.c] = [0, 0, 0, 0, 0];
      toBasket[t.c][tier] += t.y ? (t.c === "Rice" || t.c === "Potato" ? 3 : 2) : 1;
      const info = INFO[t.c];
      t.k++; t.m = null; delete t.f; delete t.y; delete t.fd;
      if (t.k >= info[1]) { if (info[1] > 1) t.w = true; else delete field.tiles[i]; }
      else t.n = day + info[0];
    });
    f.log = f.log.slice(-3000);
    saveFarm(f);
    if (window.PPPlants) window.PPPlants.collect(got);
    let added = 0;
    Object.keys(toBasket).forEach(function (k) { toBasket[k].forEach(function (n) { added += n; }); });
    if (added && A && A.addToBasket) A.addToBasket(toBasket);
    return { picked: picked, purple: purple, cleared: cleared, added: added };
  }

  // ---------- planning ----------
  // Seeds you can plant: Glenn's crops by default his daily limit (0 until your Farming Lv. unlocks them), or the amount
  // you typed in Seeds (f.seeds); bag crops what's in your bag. A crop at 0 is greyed on the Plant tool's crop buttons.
  // No amounts: a crop is either in your inventory (plenty of seeds assumed) or not. By default Glenn's crops your
  // Farming Lv. unlocks are in; a tap adds any other, a long tap takes one out (f.have). Never resets.
  const PLENTY = 999;
  function glennDefault(f, n) { return INFO[n][2] === "glenn" && INFO[n][3] <= lv(); }
  function isAvailable(f, n) { const h = f.have && f.have[n]; return h != null ? !!h : glennDefault(f, n); }
  function seedAmount(f, n) { return isAvailable(f, n) ? PLENTY : 0; }
  function setAvailable(n, on) {
    const g = farm();
    g.have = Object.assign({}, g.have);
    if (on === glennDefault(g, n)) delete g.have[n]; else g.have[n] = on ? 1 : 0;
    if (!on && brushCrop === n) brushCrop = NAMES.find(function (x) { return x !== n && seedAmount(g, x) > 0; }) || brushCrop;
    saveFarm(g); render();
  }
  function seedsLeft(f) {
    const left = { total: Infinity };
    NAMES.forEach(function (n) { left[n] = seedAmount(f, n); });
    // Glenn seeds already planted today count against today's limit.
    const day = today();
    f.fields.forEach(function (fl) {
      Object.keys(fl.tiles).forEach(function (i) {
        const t = fl.tiles[i];
        if (t.d === day && t.k === 0 && INFO[t.c][2] === "glenn") take(left, t.c, 1);
      });
    });
    NAMES.forEach(function (n) { if (left[n] < 0) left[n] = 0; });
    if (left.total < 0) left.total = 0;
    return left;
  }
  function avail(left, n) { return INFO[n][2] === "glenn" ? Math.min(left[n], left.total) : left[n]; }
  function take(left, n, k) { left[n] -= k; if (INFO[n][2] === "glenn") left.total -= k; }

  function candidates(f) {
    const week = S.weekCrops();
    const plump = purpleRate(f, "plump").r, strange = purpleRate(f, "strange").r;
    return NAMES.map(function (n) {
      const info = INFO[n];
      const plain = unitValue(n, 1), purple = unitValue(n, 3);
      return {
        name: n, days: info[0], harvests: info[1], week: week.indexOf(n) !== -1, plain: plain, purple: purple,
        unit: { plain: plain, plump: (1 - plump) * plain + plump * purple, strange: (1 - strange) * plain + strange * purple },
        rate: { plain: 0, plump: plump, strange: strange }
      };
    }).sort(function (a, b) { const da = fastDays(a.days), db = fastDays(b.days); return (b.unit.plain / db - a.unit.plain / da) || (da - db); });
  }

  // Where full 3×3 beds fit on free plots, field by field.
  function bedSlots(f) {
    const slots = [];
    f.fields.forEach(function (fl) {
      const free = {}; freeCells(fl).forEach(function (i) { free[i] = true; });
      for (let y = 0; y + 3 <= fl.h; y++) for (let x = 0; x + 3 <= fl.w; x++) {
        const cells = [];
        for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) cells.push((y + dy) * fl.w + x + dx);
        if (cells.every(function (i) { return free[i]; })) { cells.forEach(function (i) { free[i] = false; }); slots.push({ f: fl.id, cells: cells }); }
      }
    });
    return slots;
  }

  // The plan. Each crop is judged by:
  //   1. ready when you're back first (crops wait, ripe, until you pick them);
  //   2. then Dough per plot per day it takes the plot. This week's Greenmarket crops are valued at today's best price
  //      (assumed to hold until harvest), falling with each crop you'd sell the same day (−1 per 5 sold to start, learned
  //      from your sales, never below 9), and at Glenn's or cooking for a harvest after Sunday's change (next week's crops can't be known).
  //   With a goal, the crops that would give an Omnidex entry you're missing come first (each entry once):
  //   New crops: Strange beds (the missing crop in the corners and centre), Plump beds, then crops never grown; leftovers make Dough.
  //   One grade: every bed of that kind (Plump: 3×3 of one crop; Strange: a checkerboard); Dreamcrown: pairs of beds of one
  //   crop, a Plump bed then a Strange bed with that crop in the corners and centre, crops whose Dreamcrown you lack first.
  function plan(f) {
    const goal = goalOf(f);
    const gold = goal === "dream" || goal === "radiant";   // Dreamcrown and Radiant: Plump + Strange bed pairs
    const planned = {};   // Omnidex entries this plan already gives
    function missing(n, kind) { const e = entry(n, kind); return inOmnidex(e) && !registered(e) && !planned[e]; }
    function prio(c, bed) {
      if (goal === "dough") return 0;
      if (gold) return missing(c.name, goal) ? 1 : 0;
      if (goal === "plump" || goal === "strange") return bed === goal && missing(c.name, goal) ? 1 : 0;
      const lvOk = lv() >= MARK_LV.plump;
      return (lvOk && bed !== "plain" && missing(c.name, bed) ? 2 : 0) + (missing(c.name, "plain") ? 1 : 0);
    }
    // What a bed gives: the crops themselves, its grade (Strange: the crop in the centre), Dreamcrown for a pair's Strange bed.
    function gain(bed, parts, pair) {
      const got = [];
      function add(e) { if (inOmnidex(e) && !registered(e) && !planned[e]) { planned[e] = true; got.push(e); } }
      // A grade goal lists only that grade; New crops lists the crops and their grade.
      parts.forEach(function (x) {
        const grade = bed === "plump" || (bed === "strange" && x[2] === CENTRE);
        if (goal === "new") { add(x[0].name); if (lv() >= MARK_LV.plump && grade) add(entry(x[0].name, bed)); }
        else if (gold) { if (pair && bed === "strange" && x[2] === CENTRE) add(entry(x[0].name, goal)); }
        else if (goal === bed && grade) add(entry(x[0].name, bed));
      });
      return goal === "dough" ? [] : got;
    }
    const left = seedsLeft(f);
    const cands = candidates(f);
    const slots = bedSlots(f);
    const out = [];
    const used = {};
    const takenCells = {};
    function bump(n) { used[n] = (used[n] || 0) + 1; }
    const M = S.marketModel ? S.marketModel() : null;
    const day0 = today();
    const resetIdx = M ? Math.floor((M.reset + A.serverOffset * 3600000) / 86400000) : -1;
    const sold = {};   // crop -> { day: crops already planned to sell that day }
    function hDays(c) { const sd = fastDays(c.days), o = []; for (let h = 0; h < c.harvests; h++) o.push(day0 + sd + c.days * h); return o; }
    function mPrice(c) { return M && M.week.indexOf(c.name) !== -1 && M.best[c.name] ? M.best[c.name] : 0; }
    function batch(c, r, units, already, p) {
      if (!p) return units * ((1 - r) * c.plain + r * c.purple);
      const floor = Math.min(p, M.min);
      let sum = 0;
      for (let j = 0; j < units; j++) {
        const pr = Math.max(floor, p - (already + j) * M.drop);
        sum += (1 - r) * Math.max(c.plain, pr * M.mult[1]) + r * Math.max(c.purple, pr * M.mult[3]);
      }
      return sum;
    }
    function worth(c, bed, units) {
      const r = c.rate[bed] || 0, p = mPrice(c);
      let tot = 0;
      hDays(c).forEach(function (d) { const on = p && d < resetIdx; tot += batch(c, r, units, on ? ((sold[c.name] || {})[d] || 0) : 0, on ? p : 0); });
      return tot;
    }
    function book(c, units) { const s = sold[c.name] || (sold[c.name] = {}); hDays(c).forEach(function (d) { s[d] = (s[d] || 0) + units; }); }
    function spanOf(c) { return fastDays(c.days) + c.days * (c.harvests - 1); }
    function ready(c) { return fastDays(c.days) <= f.back ? 1 : 0; }
    // The plot stays taken until you come back to pick and replant: a 1-day crop is worth 1 day out of every visit gap.
    function effSpan(c) { const b = Math.max(1, f.back || 1); return Math.ceil(spanOf(c) / b) * b; }
    function score(c, bed, units) { return worth(c, bed, units) / units / effSpan(c); }
    function order(bed, units) {
      return function (a, b) { return (prio(b, bed) - prio(a, bed)) || (ready(b) - ready(a)) || (score(b, bed, units) - score(a, bed, units)) || ((used[a.name] || 0) - (used[b.name] || 0)) || (cands.indexOf(a) - cands.indexOf(b)); };
    }
    let s = 0;
    let dreamNext = null;   // Dreamcrown: the crop whose Plump bed was just planned, waiting for its Strange bed
    while (s < slots.length) {
      let pool = cands.filter(function (c) { return avail(left, c.name) >= 5; }).sort(order("plump", 9));
      if (!pool.length) break;
      let top = pool[0];
      const slot = slots[s];
      let mate = goal === "plump" ? null : top.week && pool.find(function (c) { return c !== top && c.week && c.days === top.days; });
      let mid = null, outer = null;
      // Strange beds for the Strange goal, for New crops while a crop's Strange is missing, and for a Dreamcrown pair: the
      // wanted crop goes in the corners and centre, with a crop that grows as fast on the edges (the best one, or another new one).
      const sPool = cands.filter(function (c) { return avail(left, c.name) >= 5; }).sort(order("strange", 5));
      const sTop = gold ? (dreamNext && avail(left, dreamNext.name) >= 5 ? dreamNext : null) : sPool[0];
      if (gold && !sTop) mate = null;   // no pair waiting: start one with a Plump bed
      if (sTop && (goal === "strange" || gold || (goal === "new" && prio(sTop, "strange") >= 2))) {
        const m = sPool.find(function (c) { return c !== sTop && c.days === sTop.days && avail(left, c.name) >= 4; });
        if (m) { mid = sTop; outer = m; mate = m; top = sTop; }
        else if (goal === "new") { mate = null; pool = pool.filter(function (c) { return c !== sTop; }).concat([sTop]); top = pool[0]; }
      } else if (goal === "new" || goal === "strange") mate = null;
      let item = null;
      if (mate) {
        if (!mid) { mid = top.purple >= mate.purple ? top : mate; outer = mid === top ? mate : top; }
        const bothGlenn = INFO[outer.name][2] === "glenn" && INFO[mid.name][2] === "glenn";
        if (avail(left, outer.name) >= 4 && avail(left, mid.name) >= 5 && (!bothGlenn || left.total >= 9)) {
          take(left, outer.name, 4); take(left, mid.name, 5); bump(outer.name); bump(mid.name);
          let total = worth(mid, "strange", 5); book(mid, 5);
          total += worth(outer, "strange", 4); book(outer, 4);
          // Checkerboard: even spots (corners and centre) one crop, odd spots (edges) the other
          item = { bed: "strange", days: top.days, total: total, market: !!(mPrice(outer) || mPrice(mid)), parts: [[mid, 5, CENTRE], [outer, 4, EDGES]], goal: goal,
            pair: gold && dreamNext === mid,
            cells: slot.cells.map(function (i, p) { return { f: slot.f, i: i, p: p, c: (p % 2 === 0 ? mid : outer).name }; }) };
          dreamNext = null;
        }
      }
      if (!item) {
        dreamNext = null;
        // Dreamcrown: a crop that can fill both beds of the pair (9 + 5 seeds), with a partner for its Strange bed
        const one = (gold && pool.find(function (c) { return avail(left, c.name) >= 14 && pool.some(function (m) { return m !== c && m.days === c.days && avail(left, m.name) >= 4; }); })) ||
          pool.find(function (c) { return avail(left, c.name) >= 9; });
        if (!one) break;
        if (gold && lv() >= DREAM_LV) dreamNext = one;
        take(left, one.name, 9); bump(one.name);
        const total = worth(one, "plump", 9); book(one, 9);
        item = { bed: "plump", days: one.days, total: total, market: !!mPrice(one), parts: [[one, 9, "a solid 3×3 block"]], goal: goal,
          cells: slot.cells.map(function (i, p) { return { f: slot.f, i: i, p: p, c: one.name }; }) };
      }
      item.gets = gain(item.bed, item.parts, item.pair);
      item.cells.forEach(function (x) { takenCells[x.f + ":" + x.i] = true; });
      out.push(item);
      s++;
    }
    // Leftover free plots, one at a time: the best crop for the next plot (a Greenmarket crop loses value as more are planned).
    const rest = [];
    f.fields.forEach(function (fl) { freeCells(fl).forEach(function (i) { if (!takenCells[fl.id + ":" + i]) rest.push({ f: fl.id, i: i }); }); });
    const plainOf = {};
    let r = 0;
    while (r < rest.length) {
      const opts = cands.filter(function (c) { return avail(left, c.name) >= 1; });
      if (!opts.length) break;
      opts.sort(order("plain", 1));
      const c = opts[0];
      const v = worth(c, "plain", 1);
      take(left, c.name, 1); book(c, 1);
      let it = plainOf[c.name];
      if (!it) { it = plainOf[c.name] = { bed: "plain", days: c.days, total: 0, market: !!mPrice(c), parts: [[c, 0, null]], cells: [], goal: goal }; it.gets = gain("plain", it.parts, false); out.push(it); }
      it.parts[0][1]++; it.total += v;
      it.cells.push({ f: rest[r].f, i: rest[r].i, p: null, c: c.name });
      r++;
    }
    return { list: out, emptyLeft: rest.length - r, seedsLeft: left.total, goal: goal };
  }

  // Growing time with FastGro (1 day off) once it's unlocked; 1-day crops don't use it.
  function fastDays(d) { return d > 1 && lv() >= FERT_LV.FastGro ? d - 1 : d; }
  // The fertilizers worth putting on a suggestion, best first (the ones your Farming level has unlocked).
  function fertPrefs(s) {
    const L = lv(), o = [];
    const add = function (n) { if (L >= FERT_LV[n] && o.indexOf(n) < 0 && !(n === "FastGro" && s.days <= 1)) o.push(n); };
    if (s.goal && s.goal !== "dough" && s.bed !== "plain") add("QualityPro");   // growing for a grade or new entries: quality first on the beds
    if (s.days > 1) add("FastGro");
    if (s.bed !== "plain") add("QualityPro");
    add("YieldBoost"); add("QualityPro"); add("FastGro");
    return o;
  }
  function fertilizer(s) { return "fz" in s ? s.fz : (fertPrefs(s)[0] || null); }
  // Who gets the fertilizer first, by your goal: Make Dough = the most Dough; New crops or One grade = what fills a missing
  // Omnidex entry, then the beds (QualityPro turns them), then the most Dough. Crops already planted and today's suggestions compete alike.
  function fertScore(s) {
    if (!s.goal || s.goal === "dough") return s.total || 0;
    return (s.gets && s.gets.length ? 2e6 : 0) + (s.bed !== "plain" ? 1e6 : 0) + (s.total || 0);
  }
  // Share out the fertilizer you have: suggestions in fertScore order, each gets the best one you have enough of for its
  // plots (still to plant, or planted) — a fertilizer you haven't counted is never short.
  function assignFert(f, list, occ) {
    const left = Object.assign({}, f.fz);
    list.map(function (s, k) { return k; }).sort(function (a, b) { return fertScore(list[b]) - fertScore(list[a]); }).forEach(function (k) {
      const s = list[k], plots = s.planted ? s.cells.length : s.cells.filter(function (c) { return !occ[c.f + ":" + c.i]; }).length;
      const prefs = fertPrefs(s);
      const pick = prefs.find(function (n) { const fk = fzKeyOf(n); return left[fk] == null || left[fk] >= plots; }) || null;
      if (pick && left[fzKeyOf(pick)] != null) left[fzKeyOf(pick)] -= plots;
      s.fz = pick; s.fzShort = !pick && prefs.length > 0;
    });
  }
  // Crops already in the ground that could still take a fertilizer: growing, none on yet, not pinned, not in a merging 2×2,
  // not marked. In the game fertilizer covers the 3×2 in front of you (either way round) and skips crops that already have
  // one, so suggestions come as blocks you can hit: a 3×2, or less at a field's edge (a row of 3, 2 in a corner) or next to
  // fertilised crops. Each block covers at least 2 crops; a crop alone is left out (too fiddly to hit by itself).
  function plantedFert(f, goal) {
    const day = today(), out = [];
    out.singles = 0;
    if (!Object.keys(FERT).some(function (k) { return lv() >= FERT_LV[FERT[k]]; })) return out;
    const missing = function (e) { return inOmnidex(e) && !registered(e); };
    f.fields.forEach(function (fl) {
      const beds = detectBeds(fl), ok = {}, taken = {}, blocks = [];
      const ps = plotSet(fl);
      Object.keys(fl.tiles).forEach(function (k) {
        const i = Number(k), t = fl.tiles[k];
        if (t && ps[i] && !t.f && !t.dc && !t.m && !t.pin && stage(t, day) === "growing") ok[i] = true;
      });
      // a crop with no fertilizer that isn't worth one (pinned, ready, merging, marked, withered) would still get it
      const waste = function (i) { const t = fl.tiles[i]; return !!t && ps[i] && !t.f && !ok[i]; };
      const cellsOf = function (x, y, w, h) {
        const c = [];
        for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (xx >= 0 && yy >= 0 && xx < fl.w && yy < fl.h) c.push(yy * fl.w + xx);
        return c;
      };
      for (;;) {
        let best = null;
        [[3, 2], [2, 3]].forEach(function (sh) {
          for (let y = 1 - sh[1]; y < fl.h; y++) for (let x = 1 - sh[0]; x < fl.w; x++) {
            const c = cellsOf(x, y, sh[0], sh[1]).filter(function (i) { return !taken[i]; });
            const e = c.filter(function (i) { return ok[i]; }).length;
            if (e < 2) continue;
            const w = c.filter(waste).length, score = e - 1.5 * w;
            if (!best || score > best.score || (score === best.score && c.length > best.n)) best = { score: score, n: c.length, cells: c, e: e, w: w };
          }
        });
        if (!best || best.score < 2) break;
        blocks.push({ hit: best.cells.filter(function (i) { return ok[i]; }), extra: best.cells.filter(waste) });
        best.cells.forEach(function (i) { taken[i] = blocks[blocks.length - 1]; });
      }
      // A crop left alone next to a block: a second go right beside it hits only that one (the block's crops are done by then).
      Object.keys(ok).forEach(function (k) {
        const i = Number(k);
        if (taken[i]) return;
        const x0 = i % fl.w, y0 = Math.floor(i / fl.w);
        let to = null;
        [[3, 2], [2, 3]].forEach(function (sh) {
          for (let y = y0 - sh[1] + 1; y <= y0; y++) for (let x = x0 - sh[0] + 1; x <= x0; x++) {
            if (to) return;
            const c = cellsOf(x, y, sh[0], sh[1]);
            if (c.some(function (j) { return j !== i && !taken[j] && (ok[j] || waste(j)); })) continue;   // it would hit another crop
            const b = c.map(function (j) { return taken[j]; }).filter(Boolean)[0];
            // only if it doesn't change the block's fertilizer (a 1-day crop can't share a FastGro block)
            if (b && INFO[fl.tiles[i].c][0] >= Math.min.apply(null, b.hit.map(function (j) { return INFO[fl.tiles[j].c][0]; }))) to = b;
          }
        });
        if (to) { to.hit.push(i); taken[i] = to; }
      });
      blocks.forEach(function (bk) {
        const hit = bk.hit, extra = bk.extra;
        const cnt = {}, kinds = {}, gets = [];
        let total = 0, days = 9;
        hit.forEach(function (i) {
          const t = fl.tiles[i], info = INFO[t.c], bed = (beds.byCell[i] || { b: "plain" }).b;
          cnt[t.c] = (cnt[t.c] || 0) + 1; kinds[bed] = (kinds[bed] || 0) + 1;
          days = Math.min(days, info[0]);   // FastGro only when every crop in the block grows in 2 days
          total += unitValue(t.c, 1) * Math.max(1, info[1] - t.k);
          let e = null;
          if (bed !== "plain") {
            if (goal === "new" || goal === bed) e = entry(t.c, bed);
            else if (goal === "dream" || goal === "radiant") e = entry(t.c, goal);
          }
          if (e && missing(e) && gets.indexOf(e) < 0) gets.push(e);
        });
        const bedKinds = Object.keys(kinds).filter(function (k) { return k !== "plain"; }).sort(function (a, b) { return kinds[b] - kinds[a]; });
        const rows = hit.map(function (i) { return Math.floor(i / fl.w); }), cols = hit.map(function (i) { return i % fl.w; });
        out.push({ planted: true, f: fl.id, bed: bedKinds[0] || "plain", days: days, goal: goal, total: total, gets: gets,
          crops: Object.keys(cnt).map(function (c) { return [c, cnt[c]]; }).sort(function (a, b) { return b[1] - a[1]; }),
          area: [Math.min.apply(null, rows), Math.max.apply(null, rows), Math.min.apply(null, cols), Math.max.apply(null, cols)],
          extra: extra.length,
          cells: hit.concat(extra).map(function (i) { return { f: fl.id, i: i, c: fl.tiles[i].c }; }) });
      });
      Object.keys(ok).forEach(function (i) { if (!taken[i]) out.singles++; });
    });
    return out;
  }
  // Put the fertilizer on planted crops (like the Fertilise tool does).
  function fertPlanted(s) {
    const fk = fzKeyOf(s.fz);
    if (!fk) return;
    const f = farm();
    f.fz = Object.assign({}, f.fz);
    s.cells.forEach(function (x) {
      const fl = f.fields.find(function (z) { return z.id === x.f; }), t = fl && fl.tiles[x.i];
      if (!t || t.f) return;   // the block hits every crop in it that has none yet
      t.f = fk;
      if (fk === "fast" && !t.fd) { t.n -= 1; t.fd = 1; }
      if (f.fz[fk] != null) f.fz[fk] = Math.max(0, f.fz[fk] - 1);
    });
    saveFarm(f);
    flash = s.fz + " on " + s.cells.length + " crop" + (s.cells.length === 1 ? "" : "s") + ".";
    render();
  }
  // Plain plots side by side can't take different fertilizers (it goes on 3×2 at a time): the plain suggestions of a field
  // all get the fertilizer of the best-paying one, then the counts are shared out again (best first).
  function evenPlain(f, list, planted, occ) {
    const byField = {};
    list.forEach(function (s) { if (s.bed === "plain") (byField[s.cells[0].f] = byField[s.cells[0].f] || []).push(s); });
    Object.keys(byField).forEach(function (fid) {
      const g = byField[fid].slice().sort(function (a, b) { return fertScore(b) - fertScore(a); });
      const pick = (g.find(function (s) { return s.fz; }) || {}).fz || null;
      g.forEach(function (s) { s.fz = pick && fertPrefs(s).indexOf(pick) >= 0 ? pick : null; });
    });
    const left = Object.assign({}, f.fz), all = planted.concat(list);
    all.map(function (s, k) { return k; }).sort(function (a, b) { return fertScore(all[b]) - fertScore(all[a]); }).forEach(function (k) {
      const s = all[k], fk = s.fz && fzKeyOf(s.fz);
      if (!fk || left[fk] == null) return;
      const n = s.planted ? s.cells.length : s.cells.filter(function (c) { return !occ[c.f + ":" + c.i]; }).length;
      if (left[fk] >= n) left[fk] -= n; else { s.fz = null; s.fzShort = true; }
    });
  }
  let fertSug = {};   // "field:tile" → fertilizer key suggested for a planted crop (a light tint on the grid)
  function fzKeyOf(name) { return Object.keys(FERT).filter(function (k) { return FERT[k] === name; })[0] || null; }

  // ---------- rendering ----------
  function el(tag, cls, text) { return S.el(tag, cls, text); }

  function renderSeeds(f) {
    const unlocked = NAMES.filter(function (n) { return INFO[n][2] === "glenn" && INFO[n][3] <= lv(); });
    $("farm-lv-note").textContent = "Farming Lv. " + lv() + " (change it in Profile): Glenn sells you " + unlocked.join(", ") + ".";
    $("farm-pertype").value = f.perType || "";
    $("farm-second").checked = f.second;
    // Glenn's seeds: today's amount per crop (blank = his daily limit), above the bag.
    let gl = $("farm-glenn");
    if (!gl) {
      const p = el("p", "field", "Glenn's seeds today ");
      p.appendChild(el("span", "hint", "(blank = his daily limit; 0 = none)"));
      gl = el("div", "market-grid"); gl.id = "farm-glenn";
      const bagHead = $("farm-bag").previousElementSibling;
      bagHead.before(p); bagHead.before(gl);
    }
    gl.replaceChildren();
    NAMES.filter(function (n) { return INFO[n][2] === "glenn"; }).forEach(function (n) {
      const lab = el("label", "market-cell" + (seedAmount(f, n) <= 0 ? " off" : ""));
      lab.appendChild(el("span", null, n));
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.inputMode = "numeric"; inp.placeholder = String(glennDefault(f, n));
      if (f.seeds[n] != null) inp.value = f.seeds[n];
      inp.addEventListener("change", function () {
        const g = farm(); const v = parseInt(inp.value, 10);
        g.seeds = Object.assign({}, g.seeds);
        if (isNaN(v) || v < 0 || v === glennDefault(g, n)) delete g.seeds[n]; else g.seeds[n] = v;
        saveFarm(g); render();
      });
      lab.appendChild(inp);
      gl.appendChild(lab);
    });
    const bag = $("farm-bag");
    bag.replaceChildren();
    BAG_CROPS.forEach(function (n) {
      const lab = el("label", "market-cell");
      lab.appendChild(el("span", null, n));
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.inputMode = "numeric"; inp.placeholder = "0";
      if (f.bag[n]) inp.value = f.bag[n];
      inp.addEventListener("change", function () {
        const g = farm(); const v = parseInt(inp.value, 10);
        g.bag = Object.assign({}, g.bag); if (isNaN(v) || v <= 0) delete g.bag[n]; else g.bag[n] = v;
        saveFarm(g); render();
      });
      lab.appendChild(inp);
      bag.appendChild(lab);
    });
  }

  // The goal picker: Make Dough | New crops | One grade (Plump, Strange, Dreamcrown, Radiant Dreamcrown).
  function renderGoal(f) {
    // Grades you can't grow yet are hidden (One grade too, below Farming Lv. 2); a saved grade that's hidden shows as Make Dough.
    const open = function (k) { return lv() >= MARK_LV[k]; };
    const goal = f.goal === "type" && !open(f.gtype) ? "dough" : f.goal;
    document.querySelectorAll("#grow-goal button").forEach(function (b) {
      const on = b.dataset.goal === goal; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      if (b.dataset.goal === "type") b.hidden = !open("plump");
    });
    $("grow-gtype").hidden = goal !== "type";
    document.querySelectorAll("#grow-gtype button").forEach(function (b) {
      const k = b.dataset.gtype, on = k === f.gtype;
      b.hidden = !open(k);
      b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    f = Object.assign({}, f, { goal: goal });
    let hint;
    if (f.goal === "new") {
      const m = missingList().length;
      hint = (m ? m + " crop " + (m === 1 ? "entry" : "entries") + " missing from your Omnidex. " : "Your Omnidex has every crop you can aim for. ") +
        (lv() >= MARK_LV.plump ? "Strange beds first (a checkerboard, the missing crop in the corners and centre), then Plump beds, then crops you've never grown; plots left over make Dough."
          : "Crops you've never grown first; plots left over make Dough. Plump and Strange crops come from Farming Lv. 2.");
    } else if (f.goal === "type") {
      const k = f.gtype;
      hint = k === "plump" ? "Every bed a 3×3 block of one crop. Crops whose Plump you don't have go first, then the best for Dough."
        : k === "strange" ? "Every bed a checkerboard of two crops; the centre turns Strange most. Crops whose Strange you don't have go in the corners and centre first."
        : "Beds in pairs: a Plump bed, then a Strange bed with the same crop in the corners and centre. Once they've turned, put a Plump and a Strange side by side, plant new seeds of that crop around them (a 2×3, or a 2×2) and water it a few days without harvesting: the pair and 2 of the new plants become one " +
          (k === "radiant" ? "Radiant Dreamcrown, with a coloured tree or flowers next to it (rarer flowers give a better crop). Crops whose Radiant Dreamcrown you don't have go first." : "Dreamcrown. Crops whose Dreamcrown you don't have go first.");
    } else hint = "The most Dough per plot per day, from selling to Glenn, the Greenmarket or cooking.";
    $("grow-goal-hint").textContent = hint;
    $("grow-title").textContent = f.goal === "dough" ? "Plant today for Dough" : f.goal === "new" ? "Plant today for new crops" : "Plant today for " + MARK[f.gtype];
  }
  function setGoal(goal, gtype) {
    const g = farm();
    if (goal) g.goal = goal;
    if (gtype) { g.gtype = gtype; g.goal = "type"; }
    // One grade with a saved grade you can't grow yet: the highest one you can
    if (g.goal === "type" && lv() < MARK_LV[g.gtype]) g.gtype = ["radiant", "dream", "strange", "plump"].filter(function (k) { return lv() >= MARK_LV[k]; })[0] || "plump";
    saveFarm(g); render();
  }

  const TOOL_HINT = {
    plant: "Tap or drag over plots to plant.",
    mark: "Tap the crops that turned in game. Pin = keep it in the ground, water only (Harvested skips it).",
    erase: "Tap or drag to clear planted tiles.",
    move: "Tap a crop, then the plot it goes to (any field). A planted plot swaps the two.",
    fert: "Tap or drag over planted crops to log the fertiliser you used. Tap again to remove it. It clears when you press Harvested.",
    plots: "Tap or drag to say which squares are farm plots. Squares that aren't show dashed."
  };
  function renderTools() {
    document.querySelectorAll("#grow-tools button").forEach(function (b) {
      const on = b.dataset.tool === tool;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("plant-opts").hidden = tool !== "plant";
    $("mark-opts").hidden = tool !== "mark";
    $("fert-opts").hidden = tool !== "fert";
    const strip = $("brush-crops");
    strip.replaceChildren();
    const fm = farm();
    if (!brushCrop) brushCrop = NAMES.find(function (n) { return seedAmount(fm, n) > 0; }) || NAMES[0];
    // Greyed: no seeds of it. A tap makes it available (10 in the bag, or Glenn's daily limit) without picking it;
    // a long tap on an available crop greys it again (the ring fills while you hold).
    NAMES.forEach(function (n) {
      const off = seedAmount(fm, n) <= 0;
      const b = el("button", "crop-btn" + (n === brushCrop && !off ? " active" : "") + (off ? " off" : ""));
      b.type = "button";
      b.title = off ? n + ": no seeds. Tap once you have some" : n + " (hold when you run out of seeds)";
      b.setAttribute("aria-label", off ? n + ", no seeds: tap once you have some" : n);
      b.setAttribute("aria-pressed", n === brushCrop && !off ? "true" : "false");
      b.appendChild(window.ppCropIcon(n));
      b.appendChild(el("span", "crop-name", n));
      if (!off) {
        const ring = el("span", "hold-ring");
        ring.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" pathLength="100"></circle></svg>';
        b.appendChild(ring);
      }
      let timer = null, longDone = false;
      function stop() { clearTimeout(timer); b.classList.remove("holding"); }
      b.addEventListener("pointerdown", function () {
        if (off) return;
        longDone = false; b.classList.add("holding");
        timer = setTimeout(function () { longDone = true; stop(); setAvailable(n, false); }, 650);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(function (t) { b.addEventListener(t, stop); });
      b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () {
        if (longDone) { longDone = false; return; }
        if (off) { setAvailable(n, true); return; }
        brushCrop = n; renderTools();
      });
      strip.appendChild(b);
    });
    document.querySelectorAll("#brush-days button").forEach(function (b) {
      b.classList.toggle("active", Number(b.dataset.day) === brushDay);
    });
    const fertOk = function (k) { return FERT_LV[FERT[k]] <= lv(); };
    if (!fertOk(fertKind)) fertKind = Object.keys(FERT).find(fertOk) || fertKind;
    const have = fm.fz;
    document.querySelectorAll("#fert-opts button").forEach(function (b) {
      b.hidden = !fertOk(b.dataset.fert);
      b.classList.toggle("active", b.dataset.fert === fertKind);
      let n = b.querySelector(".fz-n");
      if (!n) { n = el("span", "fz-n"); b.appendChild(n); }
      const v = have[b.dataset.fert];
      n.textContent = v == null ? "" : String(v);
      n.hidden = v == null;
    });
    // How many of the picked fertilizer you have (blank = not counted)
    let hv = $("fert-have");
    if (!hv) {
      const lab = el("label", "fert-have", "I have ");
      hv = document.createElement("input");
      hv.type = "number"; hv.min = "0"; hv.inputMode = "numeric"; hv.id = "fert-have"; hv.placeholder = "–";
      hv.addEventListener("change", function () {
        const g = farm(), v = parseInt(hv.value, 10);
        g.fz = Object.assign({}, g.fz);
        if (isNaN(v) || v < 0) delete g.fz[fertKind]; else g.fz[fertKind] = v;
        saveFarm(g); render();
      });
      lab.appendChild(hv);
      $("fert-opts").appendChild(lab);
    }
    hv.setAttribute("aria-label", FERT[fertKind] + " you have");
    if (document.activeElement !== hv) hv.value = have[fertKind] == null ? "" : String(have[fertKind]);
    const fertBtn = document.querySelector('#grow-tools [data-tool="fert"]');
    fertBtn.hidden = !Object.keys(FERT).some(fertOk);
    if (fertBtn.hidden && tool === "fert") { tool = "plant"; return renderTools(); }
    if ((MARK_LV[markKind] || 0) > lv()) markKind = lv() >= 2 ? "plump" : "stunted";
    document.querySelectorAll("#mark-opts button").forEach(function (b) {
      b.hidden = MARK_LV[b.dataset.mark] > lv();
      b.classList.toggle("active", b.dataset.mark === markKind);
    });
    $("tool-hint").textContent = TOOL_HINT[tool] + (tool === "plant" ? " " + brushCrop + ", planted " + (brushDay === 0 ? "today" : brushDay === 1 ? "yesterday" : brushDay + " days ago") + "." : tool === "mark" ? " Tap again to remove the mark." : "");
    if (tool === "move" && moveFrom) {
      const g = farm(), fl = g.fields.find(function (z) { return z.id === moveFrom.f; }), t = fl && fl.tiles[moveFrom.i];
      if (t) $("tool-hint").textContent = moveFrom.big ? "Now tap the top-left plot of a free 2×2 for the Dreamcrown " + t.c + ". Tap it again to cancel." : "Now tap where the " + t.c + " goes. Tap it again to cancel.";
    }
  }

  // Draw one tile.
  function paintCell(cell, fl, i, day) {
    const isPlot = fl.plots.indexOf(i) !== -1;
    const t = fl.tiles[i];
    cell.className = "cell" + (isPlot ? " plot" : " ground");
    cell.replaceChildren();
    cell.removeAttribute("title");
    cell.style.gridColumn = String(i % fl.w + 1);
    cell.style.gridRow = String(Math.floor(i / fl.w) + 1);
    if (!isPlot) return;
    if (t) {
      const st = stage(t, day);
      cell.classList.add(st);
      if (st === "withered") cell.textContent = "✕";
      else {
        cell.appendChild(window.ppCropIcon(t.c));
        if (st === "growing") cell.appendChild(el("span", "days", String(t.n - day)));
      }
      if (t.f) cell.appendChild(el("span", "fert " + t.f));
      else if (fertSug[fl.id + ":" + i]) cell.appendChild(el("span", "fert sug " + fertSug[fl.id + ":" + i]));
      if (t.pin) cell.appendChild(el("span", "pin", "📌"));
      if (t.m) cell.appendChild(el("span", "badge " + t.m));
      if (t.y) cell.appendChild(el("span", "ydot"));
      if (dcPick[fl.id + ":" + i]) cell.classList.add("dc-pick");
      if (dcBig[fl.id + ":" + i]) cell.classList.add("dc-under");
      if (moveFrom && moveFrom.f === fl.id && moveFrom.i === i && !moveFrom.big) cell.classList.add("move-from");
      const when = st === "ready" ? "ready to pick" : st === "withered" ? "withered" : st === "pinned" ? "pinned: water only" : "ready " + (t.n - day === 1 ? "tomorrow" : "in " + (t.n - day) + " days");
      cell.title = t.c + " · " + when + (t.f ? " · " + FERT[t.f] : fertSug[fl.id + ":" + i] ? " · put " + FERT[fertSug[fl.id + ":" + i]] + " on it" : "") + (t.m ? " · " + (MARK[t.m] || "Stunted") : "") + (t.y ? " · increased yield" : "");
      return;
    }
    const pv = preview && preview.cells[fl.id + ":" + i];
    if (pv) {
      cell.classList.add("preview");
      cell.appendChild(window.ppCropIcon(pv.c));
      if (pv.fz) cell.appendChild(el("span", "fert " + pv.fz));
      cell.title = "Suggested: " + pv.c + (pv.fz ? " · " + FERT[pv.fz] : "");
    }
  }
  function outline(kind, x, y, dashed) {
    const o = el("div", "bed-outline " + kind + (dashed ? " dashed" : ""));
    o.style.gridColumn = (x + 1) + " / span 3";
    o.style.gridRow = (y + 1) + " / span 3";
    return o;
  }

  // ---------- Dreamcrown and Radiant, from your marks ----------
  // Dreamcrown (Farming Lv. 6): a Plump and a Strange of one crop side by side, with new seeds of that crop planted around
  // them: a 2×3 (the pair in the middle, 4 seeds on the outside) or, on fewer plots, a 2×2 (the pair, 2 seeds beside it).
  // Water it a few days without harvesting. When it turns, the 2 rare plants and 2 of the seed plants make one Dreamcrown.
  // Its tiles get t.dc (the block's id) and t.dcn (how many tiles), the pair t.dr. Marked Dreamcrown, Harvested picks one
  // Dreamcrown and empties those 4 plots; in a 2×3 the other 2 seed plants stay as ordinary crops. From Farming Lv. 12 a
  // marked Dreamcrown gets a flower stem from Flower breeding next to it (t.fl) to turn Radiant.
  // (From the game's Final Beta guide; new seeds confirmed in game by Popy, 27 Dec.)
  let dcPick = {};
  let dcBig = {};    // "field:tile" → true: under a big Dreamcrown (its own picture is hidden)   // "field:tile" → true: the tiles to put together, drawn with a ring in the Dreamcrown colour
  function groupsOf(fl) {
    const g = {};
    Object.keys(fl.tiles).forEach(function (i) { const t = fl.tiles[i]; if (t && t.dc && !t.w) (g[t.dc] = g[t.dc] || []).push(Number(i)); });
    Object.keys(g).forEach(function (k) { const n = fl.tiles[g[k][0]].dcn || 4; if (g[k].length !== n) delete g[k]; });
    return g;
  }
  function boxOf(fl, tiles) {
    const xs = tiles.map(function (i) { return i % fl.w; }), ys = tiles.map(function (i) { return Math.floor(i / fl.w); });
    const x = Math.min.apply(null, xs), y = Math.min.apply(null, ys);
    return { x: x, y: y, w: Math.max.apply(null, xs) - x + 1, h: Math.max.apply(null, ys) - y + 1 };
  }
  // The marked Dreamcrowns of a field, each one crop over a 2×2: [tile, tile, tile, tile] (the pair and the 2 new plants
  // that merged, or a whole 2×2 block).
  function bigsOf(fl) {
    const g = groupsOf(fl), out = [];
    Object.keys(g).forEach(function (id) {
      const ts = g[id], mk = function (i) { const m = fl.tiles[i].m; return m === "dream" || m === "radiant"; };
      const four = ts.length <= 4 ? (ts.some(mk) ? ts : []) : ts.filter(function (i) { return fl.tiles[i].dr && mk(i); })
        .concat(ts.filter(function (i) { return !fl.tiles[i].dr && mk(i); }));
      if (four.length !== 4) return;
      const b = boxOf(fl, four);
      if (b.w === 2 && b.h === 2) out.push(four.slice().sort(function (p, q) { return p - q; }));
    });
    return out;
  }
  function bigAt(fl, i) { return bigsOf(fl).filter(function (x) { return x.indexOf(i) >= 0; })[0] || null; }
  // Once it's pinned or moved it's settled: the new plants left over in a 2×3 become ordinary crops.
  function settleBig(fl, four) {
    const id = fl.tiles[four[0]].dc;
    Object.keys(fl.tiles).forEach(function (k) {
      const t = fl.tiles[k];
      if (!t || t.dc !== id) return;
      if (four.indexOf(Number(k)) >= 0) { t.dcn = 4; delete t.dr; }
      else { delete t.dc; delete t.dcn; delete t.dr; t.m = null; }
    });
  }
  function where(fl, i) { return fl.name + ", row " + (Math.floor(i / fl.w) + 1) + ", column " + (i % fl.w + 1); }
  // The best block around tile a (on fl) for its partner {fl, i}: every square a plot; the partner's spot next to a (where it
  // already is, an empty plot, or a plain crop to swap); the seed spots empty or already holding new seeds of the crop.
  // A 2×3 first, then a 2×2.
  function spotFor(fl, a, partner) {
    const X = fl.tiles[a].c, ps = plotSet(fl), ax = a % fl.w, ay = Math.floor(a / fl.w);
    const fresh = function (i) { const t = fl.tiles[i]; return !!t && t.c === X && !t.w && !t.dc && !t.m && !t.pin && t.k === 0; };
    const at = function (x, y) { return x < 0 || y < 0 || x >= fl.w || y >= fl.h ? -1 : y * fl.w + x; };
    let best = null;
    // the partner's spot: one of the 4 neighbours of a
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      const tg = at(ax + d[0], ay + d[1]);
      if (tg < 0 || !ps[tg]) return;
      const here = partner.fl.id === fl.id && partner.i === tg, t = fl.tiles[tg];
      const tScore = here ? 3 : !t ? 2 : !t.m && !t.dc && !t.pin ? 1 : -1;
      if (tScore < 0) return;
      const horiz = d[1] === 0;   // pair side by side in a row: seeds above and below; in a column: seeds left and right
      const lay = [];
      // 2×3: the pair in the middle, seeds on both sides
      lay.push(horiz ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]);
      // 2×2: seeds on one side
      lay.push(horiz ? [[0, -1]] : [[-1, 0]]); lay.push(horiz ? [[0, 1]] : [[1, 0]]);
      lay.forEach(function (sides, li) {
        const seeds = [];
        let okk = true;
        sides.forEach(function (o) {
          [a, tg].forEach(function (i) { const j = at(i % fl.w + o[0], Math.floor(i / fl.w) + o[1]); if (j < 0 || !ps[j]) okk = false; else seeds.push(j); });
        });
        if (!okk || !seeds.every(function (j) { return !fl.tiles[j] || fresh(j); })) return;
        const ready = seeds.filter(function (j) { return fl.tiles[j]; }).length;
        const score = (li === 0 ? 100 : 0) + tScore * 10 + ready;
        if (best && score <= best.score) return;
        const cells = [a, tg].concat(seeds), b = boxOf(fl, cells);
        best = { cells: cells, seeds: seeds, target: tg, move: !here, swap: !here && !!t, x: b.x, y: b.y, w: b.w, h: b.h, score: score, plant: seeds.length - ready };
      });
    });
    return best;
  }
  function dreamWork(f) {
    const out = { pairs: [], groups: [], lone: [] };
    if (lv() < DREAM_LV) return out;
    const by = {};
    f.fields.forEach(function (fl) {
      const g = groupsOf(fl);
      Object.keys(g).forEach(function (id) { out.groups.push({ fl: fl, id: id, tiles: g[id] }); });
      Object.keys(fl.tiles).forEach(function (k) {
        const i = Number(k), t = fl.tiles[k];
        if (!t || t.w || (t.dc && g[t.dc])) return;
        if (t.m === "plump" || t.m === "strange") { const b = by[t.c] || (by[t.c] = { plump: [], strange: [] }); b[t.m].push({ fl: fl, i: i }); }
        if (t.m === "dream" || t.m === "radiant") out.lone.push({ fl: fl, tiles: [i] });
      });
    });
    Object.keys(by).forEach(function (c) {
      const P = by[c].plump.slice();
      by[c].strange.forEach(function (st) {
        if (!P.length) return;
        let k = P.findIndex(function (x) { return x.fl.id === st.fl.id; });   // a Plump on the same field first
        if (k < 0) k = 0;
        const pl = P.splice(k, 1)[0];
        const s1 = spotFor(st.fl, st.i, pl), s2 = s1 ? null : spotFor(pl.fl, pl.i, st);
        out.pairs.push(s1 || !s2 ? { c: c, anchor: st, mover: pl, spot: s1 } : { c: c, anchor: pl, mover: st, spot: s2 });
      });
    });
    return out;
  }
  // Put the pair together: the moving crop goes next to the other one (what was there takes its place), new seeds go in the
  // empty seed spots (planted today), and the block starts merging.
  function startMerge(w) {
    const g = farm();
    const fa = g.fields.find(function (z) { return z.id === w.anchor.fl.id; }), fm = g.fields.find(function (z) { return z.id === w.mover.fl.id; });
    if (!fa || !fm) return;
    if (w.spot.move) {
      const moving = fm.tiles[w.mover.i], there = fa.tiles[w.spot.target];
      fa.tiles[w.spot.target] = moving;
      if (there) fm.tiles[w.mover.i] = there; else delete fm.tiles[w.mover.i];
    }
    const id = "dc" + Date.now(), X = fa.tiles[w.anchor.i].c, day = today();
    (w.spot.seeds || []).forEach(function (i) {
      if (fa.tiles[i]) return;
      plant(fa, i, X, day);
      if (INFO[X][2] === "bag" && g.bag[X]) { g.bag = Object.assign({}, g.bag); g.bag[X]--; }
    });
    w.spot.cells.forEach(function (i) { const t = fa.tiles[i]; if (t) { t.dc = id; t.dcn = w.spot.cells.length; } });
    [w.anchor.i, w.spot.target].forEach(function (i) { if (fa.tiles[i]) fa.tiles[i].dr = 1; });
    saveFarm(g); render();
  }
  function stopMerge(fid, id) {
    const g = farm(), fl = g.fields.find(function (z) { return z.id === fid; });
    Object.keys(fl.tiles).forEach(function (i) { const t = fl.tiles[i]; if (t && t.dc === id) { delete t.dc; delete t.dcn; delete t.dr; } });
    saveFarm(g); render();
  }
  // Flower stems you own (Flower breeding › My stems), rarest first.
  function stems() {
    const st = A.settings.bstock || {}, grade = {};
    ((window.PP_DATA.plants || {}).flowers || []).forEach(function (g) { g[1].forEach(function (e) { grade[e[1]] = e[0] || 0; }); });
    return Object.keys(st).filter(function (n) { return st[n] > 0; }).map(function (n) { return { name: n, n: st[n], g: grade[n] || 0 }; })
      .sort(function (a, b) { return (b.g - a.g) || a.name.localeCompare(b.name); });
  }
  const STEM_GRADE = ["grey", "blue", "purple", "gold"];
  // A stem planted next to a Dreamcrown (taken from My stems), or taken back (given back).
  function setFlower(fid, tiles, name) {
    const g = farm(), fl = g.fields.find(function (z) { return z.id === fid; });
    const st = A.settings.bstock || (A.settings.bstock = {});
    const was = fl.tiles[tiles[0]] && fl.tiles[tiles[0]].fl;
    if (was) st[was] = (st[was] || 0) + 1;
    if (name) { st[name] = (st[name] || 0) - 1; if (st[name] <= 0) delete st[name]; }
    tiles.forEach(function (i) { const t = fl.tiles[i]; if (t) { if (name) t.fl = name; else delete t.fl; } });
    saveFarm(g); render();   // saveFarm saves the settings, My stems included
  }
  function radiantBox(fl, tiles, t) {
    const box = el("div", "dc-radiant");
    if (t.fl) {
      box.appendChild(el("span", null, "Radiant: a " + t.fl + " is next to it. Keep watering, and mark it Radiant once it turns."));
      const back = el("button", "btn small light", "Take it back");
      back.type = "button"; back.title = "Gives the stem back to My stems";
      back.addEventListener("click", function () { setFlower(fl.id, tiles, null); });
      box.appendChild(back);
      return box;
    }
    const list = stems();
    if (!list.length) {
      box.appendChild(el("span", null, "Make it Radiant with a flower or a coloured tree next to it. No stems in Flower breeding › My stems yet."));
      const go = el("button", "btn small light", "Open Breed flowers");
      go.type = "button";
      go.addEventListener("click", function () { if (window.PPBreed) { window.PPBreed.setTop("breed"); window.PPBreed.render(); window.scrollTo(0, 0); } });
      box.appendChild(go);
      return box;
    }
    box.appendChild(el("span", null, "Make it Radiant: plant a flower next to it (rarer flowers, better crop)"));
    const sel = document.createElement("select");
    sel.setAttribute("aria-label", "Flower stem");
    list.forEach(function (x) { const o = document.createElement("option"); o.value = x.name; o.textContent = x.name + " (" + STEM_GRADE[x.g] + ", " + x.n + ")"; sel.appendChild(o); });
    box.appendChild(sel);
    const ok = el("button", "btn small", "Planted");
    ok.type = "button"; ok.title = "Takes one stem off My stems";
    ok.addEventListener("click", function () { setFlower(fl.id, tiles, sel.value); });
    box.appendChild(ok);
    return box;
  }
  // The cards under a field: pairs to put together, 2×2s merging, Dreamcrowns to make Radiant.
  function dreamCards(fl, dw) {
    const wrap = el("div", "dc-cards");
    dw.pairs.forEach(function (w) {
      if (w.anchor.fl.id !== fl.id) return;
      const c = w.c, mk = function (x) { return MARK[x.fl.tiles[x.i].m]; };
      const card = el("div", "dc-card");
      card.appendChild(el("strong", null, "Dreamcrown " + c));
      let txt;
      if (!w.spot) txt = "Your " + mk(w.anchor) + " " + c + " (" + where(w.anchor.fl, w.anchor.i) + ") and " + mk(w.mover) + " " + c + " (" + where(w.mover.fl, w.mover.i) + ") need free plots around them: side by side, with new " + c + " seeds around (a 2×3, or a 2×2). Free up some plots next to one of them.";
      else {
        const sp = w.spot, blk = sp.cells.length === 6 ? "2×3" : "2×2", n = sp.seeds.length;
        const seedTxt = sp.plant ? "plant " + sp.plant + " new " + c + " seed" + (sp.plant === 1 ? "" : "s") + " in the empty " + (sp.plant === 1 ? "plot" : "plots") + " of the dashed " + blk +
          (sp.plant < n ? " (the new " + c + " already there counts)" : "") : "the new " + c + " around them make the dashed " + blk;
        txt = (sp.move ? "Move the " + mk(w.mover) + " " + c + " (" + where(w.mover.fl, w.mover.i) + ") next to the " + mk(w.anchor) + " " + c +
            (sp.swap ? " (the crop there goes to its spot)" : "") + ", " : "Your " + mk(w.anchor) + " and " + mk(w.mover) + " " + c + " are side by side: ") +
          seedTxt + ", then water it a few days without harvesting.";
      }
      card.appendChild(el("span", null, txt));
      if (w.spot) {
        const b = el("button", "btn small", w.spot.move || w.spot.plant ? "Done" : "Start");
        b.title = (w.spot.move ? "Moves the crop" : "") + (w.spot.plant ? (w.spot.move ? " and plants" : "Plants") + " the new seeds today" : "") || "Starts watching it";
        b.type = "button";
        b.addEventListener("click", function () { startMerge(w); });
        card.appendChild(b);
      }
      wrap.appendChild(card);
    });
    const one = function (tiles, merging) {
      const t = fl.tiles[tiles[0]], c = t.c;
      const marked = tiles.map(function (i) { return fl.tiles[i].m; }).filter(function (m) { return m === "dream" || m === "radiant"; })[0];
      const card = el("div", "dc-card");
      if (!marked) {
        card.appendChild(el("strong", null, "Dreamcrown " + c + " on the way"));
        card.appendChild(el("span", null, "Water it every day for a few days, don't harvest. Once it turns, " + (tiles.length > 4
          ? "use Mark › Dreamcrown to tap a new plant on the side that merged in the game: that side and the pair become one big Dreamcrown over a 2×2. The other 2 stay as ordinary crops."
          : "mark it Dreamcrown (Mark tool): the pair and the 2 new plants make one Dreamcrown.")));
        const x = el("button", "btn small light", "Not merging");
        x.type = "button";
        x.addEventListener("click", function () { stopMerge(fl.id, t.dc); });
        card.appendChild(x);
      } else {
        card.appendChild(el("strong", null, (marked === "radiant" ? "Radiant Dreamcrown " : "Dreamcrown ") + c));
        let txt = merging ? "Harvested picks it as one crop and empties 4 plots." : "Harvested picks it.";
        if (merging && tiles.length > 4) {
          const n = tiles.filter(function (i) { const u = fl.tiles[i]; return !u.dr && (u.m === "dream" || u.m === "radiant"); }).length;
          txt = n >= 2 ? "Harvested picks it as one crop and empties its 2×2; the other 2 new plants stay. Wrong side? Tap a plant on the other side."
            : "Tap the " + (n ? "other new plant" : "2 new plants") + " that merged (Mark › Dreamcrown), " + n + " of 2 marked. Harvested then empties the pair and those 2" +
              (n ? "" : " (unmarked, it takes the 2 on one side)") + ".";
        }
        card.appendChild(el("span", null, txt));
        if (marked === "dream" && lv() >= MARK_LV.radiant) card.appendChild(radiantBox(fl, tiles, t));
      }
      wrap.appendChild(card);
    };
    dw.groups.forEach(function (g) { if (g.fl.id === fl.id) one(g.tiles, true); });
    dw.lone.forEach(function (g) { if (g.fl.id === fl.id && lv() >= MARK_LV.radiant && g.fl.tiles[g.tiles[0]].m === "dream") one(g.tiles, false); });
    return wrap.children.length ? wrap : null;
  }
  function outline2(x, y, dashed, w, h) {
    const o = el("div", "bed-outline dream" + (dashed ? " dashed" : ""));
    o.style.gridColumn = (x + 1) + " / span " + (w || 2);
    o.style.gridRow = (y + 1) + " / span " + (h || 2);
    return o;
  }

  function renderFields(f) {
    const box = $("fields");
    box.replaceChildren();
    const day = today();
    const dw = dreamWork(f);
    // A marked Dreamcrown is one big crop over its 2×2 (the pair and the 2 new plants that merged)
    dcBig = {};
    const bigs = [];
    f.fields.forEach(function (fl) {
      bigsOf(fl).forEach(function (four) {
        four.forEach(function (i) { dcBig[fl.id + ":" + i] = true; });
        bigs.push({ fl: fl, b: boxOf(fl, four), c: fl.tiles[four[0]].c, pin: four.some(function (i) { return fl.tiles[i].pin; }),
          m: four.some(function (i) { return fl.tiles[i].m === "radiant"; }) ? "radiant" : "dream" });
      });
    });
    dcPick = {};
    dw.pairs.forEach(function (w) { dcPick[w.anchor.fl.id + ":" + w.anchor.i] = true; dcPick[w.mover.fl.id + ":" + w.mover.i] = true; });
    f.fields.forEach(function (fl) {
      const card = el("div", "fieldcard");
      const head = el("div", "field-head");
      const name = document.createElement("input");
      name.type = "text"; name.value = fl.name; name.className = "field-name"; name.setAttribute("aria-label", "Field name");
      name.addEventListener("change", function () { const g = farm(); const x = g.fields.find(function (z) { return z.id === fl.id; }); x.name = name.value.trim() || x.name; saveFarm(g); });
      head.appendChild(name);
      function side(val, label, apply) {
        const inp = document.createElement("input");
        inp.type = "number"; inp.min = "1"; inp.max = String(MAX_SIDE); inp.value = val; inp.inputMode = "numeric";
        inp.className = "field-side"; inp.setAttribute("aria-label", label);
        inp.addEventListener("change", function () {
          const v = Math.max(1, Math.min(MAX_SIDE, parseInt(inp.value, 10) || val));
          const g = farm(); const x = g.fields.find(function (z) { return z.id === fl.id; });
          apply(x, v, g); saveFarm(g); render();
        });
        return inp;
      }
      head.appendChild(side(fl.w, "Width", function (x, v, g) { resize(x, v, x.h, g); }));
      head.appendChild(el("span", "times", "×"));
      head.appendChild(side(fl.h, "Height", function (x, v, g) { resize(x, x.w, v, g); }));
      const del = el("button", "log-del", "×");
      del.type = "button"; del.setAttribute("aria-label", "Delete this field");
      del.addEventListener("click", function () {
        if (!window.confirm("Delete " + fl.name + " and what's planted on it?")) return;
        const g = farm(); g.fields = g.fields.filter(function (z) { return z.id !== fl.id; }); saveFarm(g); render();
      });
      head.appendChild(undoBtn(fl));
      head.appendChild(del);
      card.appendChild(head);

      const scroller = el("div", "fgrid-scroll");
      const grid = el("div", "fgrid");
      grid.style.gridTemplateColumns = "repeat(" + fl.w + ", " + CELL + "px)";
      grid.style.gridTemplateRows = "repeat(" + fl.h + ", " + CELL + "px)";
      for (let i = 0; i < fl.w * fl.h; i++) {
        const cell = el("div");
        cell.dataset.i = i;
        paintCell(cell, fl, i, day);
        grid.appendChild(cell);
      }
      detectBeds(fl).beds.forEach(function (b) { grid.appendChild(outline(b.kind, b.x, b.y, false)); });
      dw.groups.forEach(function (g) { if (g.fl.id === fl.id) { const b = boxOf(fl, g.tiles); grid.appendChild(outline2(b.x, b.y, false, b.w, b.h)); } });
      bigs.forEach(function (x) {
        if (x.fl.id !== fl.id) return;
        const o = el("div", "dc-big");
        o.style.gridColumn = (x.b.x + 1) + " / span 2";
        o.style.gridRow = (x.b.y + 1) + " / span 2";
        o.appendChild(window.ppCropIcon(x.c));
        o.appendChild(el("span", "badge " + x.m));
        if (x.pin) o.appendChild(el("span", "pin", "📌"));
        if (moveFrom && moveFrom.f === fl.id && moveFrom.big) o.classList.toggle("move-from", moveFrom.big.indexOf(x.b.y * fl.w + x.b.x) >= 0);
        o.title = (x.m === "radiant" ? "Radiant Dreamcrown " : "Dreamcrown ") + x.c;
        grid.appendChild(o);
      });
      dw.pairs.forEach(function (w) { if (w.spot && w.anchor.fl.id === fl.id) grid.appendChild(outline2(w.spot.x, w.spot.y, true, w.spot.w, w.spot.h)); });
      if (preview) preview.beds.forEach(function (b) { if (b.f === fl.id) grid.appendChild(outline(b.kind, b.i % fl.w, Math.floor(b.i / fl.w), true)); });
      grid.dataset.fid = fl.id;
      wirePainting(grid, fl.id);
      scroller.appendChild(grid);
      card.appendChild(scroller);
      const dc = dreamCards(fl, dw);
      if (dc) card.appendChild(dc);

      const foot = el("div", "field-foot");
      const free = freeCells(fl).length;
      let ready = 0;
      Object.keys(fl.tiles).forEach(function (i) { const t = fl.tiles[i], st = stage(t, day); if (st === "ready" || st === "withered" || (t.dc && (t.m === "dream" || t.m === "radiant"))) ready++; });   // a 2×2 marked Dreamcrown can be picked
      foot.appendChild(el("span", "hint", fl.plots.length + " plots · " + free + " free" + (ready ? " · " + ready + " to pick or clear" : "")));
      const hv = el("button", "btn small", "Harvested");
      hv.type = "button"; hv.disabled = !ready;
      hv.addEventListener("click", function () {
        const r = harvest(fl);
        flash = "Logged " + r.picked + " crops from " + fl.name + (r.purple ? ", " + r.purple + " purple" : "") +
          (r.cleared ? "; cleared " + r.cleared + " withered" : "") + "." +
          (r.added ? " " + r.added + " added to your Cook basket." : "");
        render();
      });
      const clr = el("button", "btn small light", "Clear");
      clr.type = "button"; clr.disabled = !Object.keys(fl.tiles).length;
      clr.addEventListener("click", function () {
        if (!window.confirm("Clear every crop from " + fl.name + "? Nothing is logged.")) return;
        const g = farm(); const x = g.fields.find(function (z) { return z.id === fl.id; }); x.tiles = {}; saveFarm(g); render();
      });
      const btns = el("div", "foot-btns");
      btns.appendChild(clr); btns.appendChild(hv);
      foot.appendChild(btns);
      card.appendChild(foot);
      box.appendChild(card);
    });
    const c = counts(f);
    const should = plotsAt(A.settings.luca || 0);
    const check = should && c.plots !== should ? " Your planet (Lv. " + A.settings.luca + ") has " + should + " plots — your fields show " + c.plots + "." : "";
    $("field-free").textContent = (capNote ? capNote + " " : "") + (flash ? flash : f.fields.length ? c.free + " of " + c.plots + " plots free today." : "Add your first field, then use Shape to mark where its plots are.") + check;
  }

  // Tap / drag painting. Changes show at once; they're saved when the finger lifts.
  function wirePainting(grid, fid) {
    let draft = null, field = null, painting = false, eraseMark = null;
    function apply(cell) {
      if (!cell || cell.dataset.i == null) return;
      const i = Number(cell.dataset.i);
      const day = today();
      const isPlot = field.plots.indexOf(i) !== -1;
      if (tool === "plots") {
        if (eraseMark == null) eraseMark = isPlot;              // first square decides: add or remove
        if (eraseMark && isPlot) { field.plots = field.plots.filter(function (x) { return x !== i; }); delete field.tiles[i]; }
        if (!eraseMark && !isPlot) {
          // Never more plots in all fields together than the planet has.
          if (field.plots.length >= capLeft(draft, field.id)) {
            capNote = "All " + plotsAt(A.settings.luca) + " plots are placed — blank a square elsewhere first.";
            $("field-free").textContent = capNote;
            return;
          }
          field.plots.push(i);
        }
      } else if (!isPlot) return;
      else if (tool === "plant") plant(field, i, brushCrop, day - brushDay);
      else if (tool === "erase") { const bg = bigAt(field, i); (bg || [i]).forEach(function (j) { delete field.tiles[j]; }); }
      else if (tool === "fert") {
        const t = field.tiles[i];
        if (!t || t.w) return;
        if (eraseMark == null) eraseMark = t.f === fertKind;           // first tile decides: add or remove
        const had = t.f;
        if (eraseMark) delete t.f; else t.f = fertKind;
        // Your counts: putting one on uses it, taking it off gives it back
        if (had !== t.f) {
          draft.fz = Object.assign({}, draft.fz);
          if (had && draft.fz[had] != null) draft.fz[had]++;
          if (t.f && draft.fz[t.f] != null) draft.fz[t.f] = Math.max(0, draft.fz[t.f] - 1);
        }
        // FastGro takes 1 day off the growing time (t.fd remembers it, so taking it off puts the day back)
        if (t.f === "fast" && !t.fd) { t.n -= 1; t.fd = 1; }
        else if (t.f !== "fast" && t.fd) { t.n += 1; delete t.fd; }
      }
      else if (field.tiles[i] && markKind === "pin") {
        // Pinned: watered only, never harvested. Its own pin, so it can sit with any grade.
        const t = field.tiles[i];
        if (t.w) return;
        if (eraseMark == null) eraseMark = !!t.pin;
        const bg = bigAt(field, i);   // a Dreamcrown is one crop: the pin goes on its whole 2×2
        if (bg) settleBig(field, bg);
        (bg || [i]).forEach(function (j) { const u = field.tiles[j]; if (eraseMark) delete u.pin; else u.pin = 1; });
      }
      else if (field.tiles[i] && markKind === "yield") {
        // Increased yield is its own yellow dot: it can sit with Plump, Strange or Dreamcrown
        const t = field.tiles[i];
        if (eraseMark == null) eraseMark = !!t.y;
        if (eraseMark) delete t.y; else t.y = 1;
      }
      else if (field.tiles[i]) {
        const t = field.tiles[i];
        if (eraseMark == null) eraseMark = t.m === markKind;
        t.m = eraseMark ? null : markKind;
        // A merging block is one crop: in a 2×2 Dreamcrown / Radiant goes on all four. In a 2×3 you tap the 2 new plants
        // that merged (the pair is marked with them); a tap on the pair marks the pair only.
        if (t.dc && (markKind === "dream" || markKind === "radiant")) {
          const grp = Object.keys(field.tiles).map(function (j) { return field.tiles[j]; }).filter(function (u) { return u && u.dc === t.dc; });
          if ((t.dcn || 4) <= 4) grp.forEach(function (u) { u.m = t.m; });
          else if (!t.dr) {
            // the Dreamcrown fills a 2×2: the plant tapped and the one beside it, on the same side of the pair
            const ids = Object.keys(field.tiles).map(Number).filter(function (j) { return field.tiles[j] && field.tiles[j].dc === t.dc; });
            const pr = ids.filter(function (j) { return field.tiles[j].dr; });
            const near = pr.filter(function (j) { return Math.abs(j - i) === 1 && Math.floor(j / field.w) === Math.floor(i / field.w) || Math.abs(j - i) === field.w; })[0];
            const other = pr.filter(function (j) { return j !== near; })[0];
            const mate = near != null && other != null ? other + (i - near) : null;
            ids.forEach(function (j) { const u = field.tiles[j]; if (!u.dr) u.m = t.m && (j === i || j === mate) ? markKind : null; });
            ids.forEach(function (j) { const u = field.tiles[j]; if (u.dr) u.m = t.m ? markKind : null; });
          } else grp.forEach(function (u) { if (u.dr) u.m = t.m; });
        }
      }
      paintCell(cell, field, i, day);
      liveReplan(draft);
    }
    grid.addEventListener("pointerdown", function (e) {
      if (tool === "move") { e.preventDefault(); moveTap(fid, e.target.closest(".cell")); return; }
      draft = farm(); field = draft.fields.find(function (z) { return z.id === fid; });
      painting = true; eraseMark = null;
      try { grid.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ }
      apply(e.target.closest(".cell"));
      e.preventDefault();
    });
    grid.addEventListener("pointermove", function (e) {
      if (!painting || tool === "mark" || tool === "move") return;
      apply(document.elementFromPoint(e.clientX, e.clientY));
    });
    function end() { if (!painting) return; painting = false; saveFarm(draft); render(); }
    grid.addEventListener("pointerup", end);
    grid.addEventListener("pointercancel", end);
  }

  // Move: tap a crop, then the plot it goes to (on any field). A planted plot swaps the two. The crop keeps everything
  // (pin, grade, fertiliser, days left); only a merging 2×2 it leaves stops merging.
  function moveTap(fid, cell) {
    if (!cell || cell.dataset.i == null) return;
    const i = Number(cell.dataset.i), g = farm(), fl = g.fields.find(function (z) { return z.id === fid; });
    if (!fl || fl.plots.indexOf(i) === -1) return;
    if (!moveFrom) {
      if (!fl.tiles[i]) return;
      const bg = bigAt(fl, i);
      moveFrom = { f: fid, i: bg ? bg[0] : i, big: bg }; render(); return;
    }
    if (moveFrom.f === fid && (moveFrom.i === i || (moveFrom.big && moveFrom.big.indexOf(i) >= 0))) { moveFrom = null; render(); return; }   // same crop again: cancel
    if (moveFrom.big) { moveBig(g, fl, i); return; }
    const src = g.fields.find(function (z) { return z.id === moveFrom.f; }), a = moveFrom.i;
    moveFrom = null;
    const t = src && src.tiles[a];
    if (!t) { render(); return; }
    const there = fl.tiles[i];
    [t, there].forEach(function (x) {
      if (!x || !x.dc) return;
      const id = x.dc;
      [src, fl].forEach(function (z) { Object.keys(z.tiles).forEach(function (k) { if (z.tiles[k] && z.tiles[k].dc === id) delete z.tiles[k].dc; }); });
    });
    fl.tiles[i] = t;
    if (there) src.tiles[a] = there; else delete src.tiles[a];
    saveFarm(g);
    flash = (there ? "Swapped the " + t.c + " and the " + there.c : "Moved the " + t.c + " to " + where(fl, i)) + ".";
    render();
  }
  // A Dreamcrown moves as one 2×2: the plot tapped is its new top-left corner. The 4 plots must be free (or its own).
  function moveBig(g, fl, i) {
    const src = g.fields.find(function (z) { return z.id === moveFrom.f; }), four = moveFrom.big;
    moveFrom = null;
    if (!src || !four.every(function (j) { return src.tiles[j]; })) { render(); return; }
    const x = i % fl.w, y = Math.floor(i / fl.w), ps = plotSet(fl);
    const dst = [i, i + 1, i + fl.w, i + fl.w + 1];
    const mine = function (j) { return src === fl && four.indexOf(j) >= 0; };
    if (x + 1 >= fl.w || y + 1 >= fl.h || !dst.every(function (j) { return ps[j] && (!fl.tiles[j] || mine(j)); })) {
      flash = "A Dreamcrown needs 4 free plots: tap the top-left one of a free 2×2.";
      render(); return;
    }
    settleBig(src, four);
    const moving = four.map(function (j) { return src.tiles[j]; });
    four.forEach(function (j) { delete src.tiles[j]; });
    dst.forEach(function (j, k) { fl.tiles[j] = moving[k]; });
    saveFarm(g);
    flash = "Moved the Dreamcrown " + moving[0].c + " to " + where(fl, i) + ".";
    render();
  }
  // While painting, the suggestion follows every square at once (saved when the finger lifts).
  let replanQueued = false;
  function liveReplan(draft) {
    if (replanQueued) return;
    replanQueued = true;
    requestAnimationFrame(function () {
      replanQueued = false;
      renderPlan(draft);
      const day = today();
      document.querySelectorAll("#fields .fgrid").forEach(function (grid) {
        const fl = draft.fields.find(function (z) { return z.id === grid.dataset.fid; });
        if (!fl) return;
        grid.querySelectorAll(".bed-outline.dashed").forEach(function (o) { o.remove(); });
        grid.querySelectorAll(".cell").forEach(function (c) { paintCell(c, fl, Number(c.dataset.i), day); });
        if (preview) preview.beds.forEach(function (b) { if (b.f === fl.id) grid.appendChild(outline(b.kind, b.i % fl.w, Math.floor(b.i / fl.w), true)); });
      });
    });
  }
  // Planting what the plan suggests (by hand or with "Plant this") keeps the same plan instead of
  // working out a new one; anything else (another crop, erasing, new seeds, a new field shape, a new day) re-plans.
  let kept = null;
  function occupied(f) {
    const o = {};
    f.fields.forEach(function (fl) { Object.keys(fl.tiles || {}).forEach(function (i) { const t = fl.tiles[i]; if (t) o[fl.id + ":" + i] = t.c; }); });
    return o;
  }
  function planSig(f) {
    const M = S.marketModel ? S.marketModel() : null;
    return JSON.stringify([today(), f.back, f.perType, f.second, A.settings.farming, f.have, M && [M.week, M.best, M.drop], goalOf(f), ticks(),
      f.fields.map(function (fl) { return [fl.id, fl.w, fl.h, fl.plots || null]; })]);
  }
  function keepsPlan(f, occ) {
    if (!kept || kept.sig !== planSig(f)) return false;
    const was = kept.occ, cells = kept.cells;
    if (Object.keys(was).some(function (k) { return occ[k] !== was[k]; })) return false;            // something erased or changed
    if (Object.keys(occ).some(function (k) { return !(k in was) && (!cells[k] || cells[k].c !== occ[k]); })) return false;   // planted off-plan
    return NAMES.every(function (c) { return !isAvailable(f, c) || kept.have.indexOf(c) !== -1; });  // no crop added to the inventory
  }
  function renderPlan(f) {
    const list = $("grow-list");
    list.replaceChildren();
    const empty = $("grow-empty");
    empty.hidden = true;
    $("plant-all").hidden = true;
    preview = null; fertSug = {};
    if ($("grow-fzlist")) $("grow-fzlist").replaceChildren();
    if (!f.fields.length) { empty.textContent = "Add a field above to get suggestions."; empty.hidden = false; $("grow-notes").textContent = ""; $("grow-lead").textContent = ""; return; }
    const occ = occupied(f);
    let p;
    if (keepsPlan(f, occ)) {
      // Same plan; drop the suggestions that are now fully planted.
      p = { list: kept.p.list.filter(function (x) { return x.cells.some(function (c) { return !occ[c.f + ":" + c.i]; }); }), emptyLeft: kept.p.emptyLeft, goal: kept.p.goal };
    } else p = plan(f);
    const allCells = {};
    p.list.forEach(function (x) { x.cells.forEach(function (c) { allCells[c.f + ":" + c.i] = c; }); });
    kept = { p: p, sig: planSig(f), occ: occ, cells: allCells, have: NAMES.filter(function (c) { return isAvailable(f, c); }) };
    preview = { cells: {}, beds: [] };
    p.list.forEach(function (s) {
      s.cells.forEach(function (x) { preview.cells[x.f + ":" + x.i] = x; });
      if (s.bed !== "plain") preview.beds.push({ kind: s.bed, f: s.cells[0].f, i: s.cells[0].i });
    });
    $("grow-lead").textContent = p.list.length ? "Shown faded on your fields. Tap “Plant this” once it's in the ground." : "";
    if (!p.list.length) {
      empty.textContent = counts(f).free ? "No seeds: tap a greyed crop on the Plant tool once you have its seeds." : "Every plot is busy today.";
      empty.hidden = false;
    }
    const back = f.back;
    // Grouped by field, then merged: the same crop(s), bed type and fertilizer in one field make one row.
    const fzKey = function (name) { return Object.keys(FERT).filter(function (k) { return FERT[k] === name; })[0] || null; };
    const groups = [];
    const planted = plantedFert(f, p.goal);
    assignFert(f, planted.concat(p.list), occ);
    evenPlain(f, p.list, planted, occ);
    // The faded suggestion tiles show the fertilizer picked for them
    p.list.forEach(function (s) { const fk = s.fz ? fzKeyOf(s.fz) : null; s.cells.forEach(function (x) { x.fz = fk; }); });
    p.list.forEach(function (s) {
      const fid = s.cells[0].f, fz = fertilizer(s);
      const key = fid + "|" + s.bed + "|" + (fz || "") + "|" + s.parts.map(function (x) { return x[0].name; }).join("+");
      let g = groups.filter(function (x) { return x.key === key; })[0];
      if (!g) { g = { key: key, f: fid, bed: s.bed, fz: fz, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    f.fields.forEach(function (fl) {
      const gs = groups.filter(function (g) { return g.f === fl.id; });
      if (!gs.length) return;
      list.appendChild(el("li", "grow-fhead", fl.name));
      gs.forEach(function (g, idx) {
        const s0 = g.items[0], n = g.items.length;
        const li = el("li", "sale-opt" + (idx === 0 ? " best" : ""));
        const head = el("div", "sale-head");
        head.appendChild(el("span", "sale-rank", String(idx + 1)));
        const t = el("div", "sale-text");
        // crop counts summed over the merged suggestions
        const counts = {};
        g.items.forEach(function (s) { s.parts.forEach(function (x) { counts[x[0].name] = (counts[x[0].name] || 0) + x[1]; }); });
        t.appendChild(el("span", "sale-name", s0.parts.map(function (x) { return counts[x[0].name] + " " + x[0].name; }).join(" + ")));
        const how = g.bed === "plain" ? "Plain plots" :
          g.bed === "plump" ? (n > 1 ? n + " Plump beds (3×3)" : "Plump bed: " + s0.parts[0][2]) :
          (n > 1 ? n + " Strange beds: " : "Strange bed: ") + s0.parts.map(function (x) { return x[0].name + " " + x[2]; }).join(", ");
        t.appendChild(el("span", "sale-line", how));
        head.appendChild(t);
        let total = 0;
        g.items.forEach(function (s) {
          let v = s.total;
          if (v == null) { v = 0; s.parts.forEach(function (x) { v += x[0].unit[s.bed] * x[1] * x[0].harvests; }); }
          total += v;
        });
        const amt = el("span", "sale-amt");
        amt.appendChild(A.icon("coin"));
        amt.appendChild(document.createTextNode((g.bed !== "plain" || g.items.some(function (s) { return s.market; }) ? "≈ " : "") + Math.round(total)));
        head.appendChild(amt);
        li.appendChild(head);
        const notes = el("div", "sale-notes");
        const c0 = s0.parts[0][0];
        const fz = g.fz, sd = fz === "FastGro" ? s0.days - 1 : s0.days;   // FastGro counts for the first growth only (it has to be put on again after each harvest)
        notes.appendChild(el("span", "fact", "First harvest " + (sd === 1 ? "tomorrow" : "in " + sd + " days") + (sd !== s0.days ? " with FastGro" : "") +
          (c0.harvests > 1 ? " · " + c0.harvests + " harvests over " + (sd + s0.days * (c0.harvests - 1)) + " days" : "")));
        notes.appendChild(el("span", "fact " + (sd <= back ? "home" : "away"), sd <= back ? "Ready when you're back" : "Not ready when you're back"));
        const gets = [];
        g.items.forEach(function (s) { (s.gets || []).forEach(function (e) { if (gets.indexOf(e) < 0) gets.push(e); }); });
        if (gets.length) notes.appendChild(el("span", "fact new", (p.goal === "new" ? "New for your Omnidex: " : "Missing from your Omnidex: ") + gets.join(", ")));
        if (g.items.some(function (s) { return s.pair; })) {
          const dc = s0.parts[0][0].name;
          notes.appendChild(el("span", "fact gold", (p.goal === "radiant" ? "Radiant Dreamcrown" : "Dreamcrown") + ": once they've turned, put a Plump and a Strange " + dc + " side by side with new " + dc + " seeds around them (2×3, or 2×2)" +
            (p.goal === "radiant" ? ", put a coloured tree or flowers next to it (rarer flowers, better crop)" : "") + ", then water it a few days without harvesting"));
        }
        if (s0.parts.some(function (x) { return x[0].week; })) notes.appendChild(el("span", "fact gold", "Greenmarket buys it this week"));
        notes.appendChild(el("span", "fact" + (fz ? " fz-" + fzKey(fz) : ""), fz ? "Fertilizer: " + fz : g.items.some(function (s) { return s.fzShort; }) ? "No fertilizer left for this one" : "No fertilizer yet (Farming Lv. 2)"));
        s0.parts.forEach(function (x) { notes.appendChild(el("span", "fact", x[0].name + ": best to " + bestUse(x[0].name))); });
        const btns = el("span", "grow-go");
        if (fz) {
          const no = el("button", "btn small light", "Plant without fertilizer");
          no.type = "button";
          no.addEventListener("click", function () { plantPlan(g.items, false); });
          btns.appendChild(no);
        }
        const go = el("button", "btn small", "Plant this");
        go.type = "button";
        go.addEventListener("click", function () { plantPlan(g.items, true); });
        btns.appendChild(go);
        notes.appendChild(btns);
        li.appendChild(notes);
        list.appendChild(li);
      });
    });
    renderPlantedFert(f, planted);
    if (groups.length > 1) {
      $("plant-all").hidden = false;
      $("plant-all").onclick = function () { plantPlan(p.list, true); };
    }
    const notes = [];
    if (p.goal === "new" && !p.list.some(function (s) { return s.gets && s.gets.length; }) && p.list.length)
      notes.push(missingList().length ? "None of the crops you can plant today is missing from your Omnidex: this plan makes Dough." : "Every crop and grade you can aim for is in your Omnidex: this plan makes Dough.");
    const pr = purpleRate(f, "plump"), sr = purpleRate(f, "strange");
    if (p.list.some(function (s) { return s.bed !== "plain"; }))
      notes.push(pr.n || sr.n ? "Beds use your harvests: Plump beds " + Math.round(pr.r * 100) + "% purple (" + pr.n + " crops), Strange beds " + Math.round(sr.r * 100) + "% (" + sr.n + ")." :
        "Bed crops count as plain until you mark Strange / Plump crops and press Harvested.");
    if (p.emptyLeft > 0 && p.list.length) notes.push(p.emptyLeft + (p.emptyLeft === 1 ? " plot stays" : " plots stay") + " empty: no crop left to suggest.");
    notes.push("Dough figures don't count seed costs, fertilizer or Greenmarket prices on later days.");
    $("grow-notes").textContent = notes.join(" ");
  }
  // "Fertilise what's planted": crops already in the ground that get a fertilizer today.
  function renderPlantedFert(f, planted) {
    // its own list, under "Plant all of these"
    let list = $("grow-fzlist");
    if (!list) { list = el("ol", "sale-list"); list.id = "grow-fzlist"; $("plant-all").after(list); }
    list.replaceChildren();
    const rows = planted.filter(function (s) { return s.fz || s.fzShort; });
    if (!rows.length) return;

    rows.forEach(function (s) { const k = fzKeyOf(s.fz); if (k) s.cells.forEach(function (x) { fertSug[x.f + ":" + x.i] = k; }); });
    list.appendChild(el("li", "grow-fhead", "Fertilise what's planted"));
    f.fields.forEach(function (fl) {
      rows.filter(function (s) { return s.f === fl.id; }).sort(function (a, b) { return fertScore(b) - fertScore(a); }).forEach(function (s) {
        const li = el("li", "sale-opt grow-fz");
        const head = el("div", "sale-head");
        const t = el("div", "sale-text");
        t.appendChild(el("span", "sale-name", s.crops.map(function (x) { return x[1] + " " + x[0]; }).join(" + ")));
        const ar = s.area, span = function (a, b) { return a === b ? String(a + 1) : (a + 1) + "–" + (b + 1); };
        t.appendChild(el("span", "sale-line", (ar[0] === ar[1] ? "Row " : "Rows ") + span(ar[0], ar[1]) + ", " + (ar[2] === ar[3] ? "column " : "columns ") + span(ar[2], ar[3]) +
          " · " + (s.bed === "plain" ? "" : s.bed === "plump" ? "Plump bed · " : "Strange bed · ") + fl.name));
        head.appendChild(t);
        li.appendChild(head);
        const notes = el("div", "sale-notes");
        notes.appendChild(el("span", "fact" + (s.fz ? " fz-" + fzKeyOf(s.fz) : ""), s.fz ? "Fertilizer: " + s.fz : "No fertilizer left for this one"));
        if (s.gets.length) notes.appendChild(el("span", "fact new", "Missing from your Omnidex: " + s.gets.join(", ")));
        if (s.extra) notes.appendChild(el("span", "fact", "Also hits " + s.extra + " crop" + (s.extra === 1 ? "" : "s") + " that don't need it (pinned or ready)"));
        if (s.fz) {
          const btns = el("span", "grow-go");
          const go = el("button", "btn small", "Fertilised");
          go.type = "button";
          go.addEventListener("click", function () { fertPlanted(s); });
          btns.appendChild(go);
          notes.appendChild(btns);
        }
        li.appendChild(notes);
        list.appendChild(li);
      });
    });
    if (planted.singles) list.appendChild(el("li", "hint grow-fz-note", planted.singles + " crop" + (planted.singles === 1 ? "" : "s") + " left out: on " + (planted.singles === 1 ? "its" : "their") + " own, or the 3×2 would also hit pinned or ready crops."));
  }
  // Plant what was suggested, like you would in the game: the crops, and (withFert) the suggested fertilizer on each tile.
  function plantPlan(items, withFert) {
    const f = farm();
    f.fz = Object.assign({}, f.fz);
    const day = today();
    items.forEach(function (s) {
      const fz = withFert ? fertilizer(s) : null;
      const fk = fz ? Object.keys(FERT).filter(function (k) { return FERT[k] === fz; })[0] : null;
      s.cells.forEach(function (x) {
        const fl = f.fields.find(function (z) { return z.id === x.f; });
        if (fl && !fl.tiles[x.i]) {
          plant(fl, x.i, x.c, day);
          if (fk) {
            const t = fl.tiles[x.i];
            t.f = fk;
            if (fk === "fast" && !t.fd) { t.n -= 1; t.fd = 1; }
            if (f.fz[fk] != null) f.fz[fk] = Math.max(0, f.fz[fk] - 1);   // used up
          }
          if (INFO[x.c][2] === "bag" && f.bag[x.c]) { f.bag = Object.assign({}, f.bag); f.bag[x.c]--; }   // seeds leave the bag
        }
      });
    });
    saveFarm(f); render();
  }

  // What the harvests say: purple rates per bed, and per spot in a Strange bed.
  function fertLine(f) {
    const out = [];
    Object.keys(FERT).forEach(function (k) {
      let n = 0, p = 0;
      f.log.forEach(function (e) { if (e.f === k) { n++; if (isPurple(e.m)) p++; } });
      if (n) out.push(FERT[k] + ": " + n + " picked, " + Math.round(p / n * 100) + "% purple");
    });
    return out.length ? " With fertiliser — " + out.join("; ") + "." : "";
  }
  function renderStats(f) {
    const pr = purpleRate(f, "plump"), sr = purpleRate(f, "strange");
    $("hl-summary").textContent = f.log.length
      ? f.log.length + " crops logged. Plump beds: " + (pr.n ? Math.round(pr.r * 100) + "% purple of " + pr.n : "none yet") +
        ". Strange beds: " + (sr.n ? Math.round(sr.r * 100) + "% purple of " + sr.n : "none yet") + "." + fertLine(f)
      : "Mark Strange / Plump crops on your fields, then press Harvested: the app keeps count here.";
    const heat = $("hl-heat");
    heat.replaceChildren();
    ["strange", "plump"].forEach(function (bed) {
      const n = [], p = [];
      for (let k = 0; k < 9; k++) { n.push(0); p.push(0); }
      f.log.forEach(function (e) { if (e.b === bed && e.p != null) { n[e.p]++; if (isPurple(e.m)) p[e.p]++; } });
      if (!n.some(function (x) { return x; })) return;
      const wrap = el("div", "heat-wrap");
      wrap.appendChild(el("span", "hint", (bed === "strange" ? "Strange" : "Plump") + " beds, by spot (purple / picked):"));
      const g = el("div", "heat");
      for (let k = 0; k < 9; k++) {
        const c = el("div", "heat-cell", n[k] ? p[k] + "/" + n[k] : "–");
        if (n[k]) c.style.setProperty("--a", String(0.15 + 0.85 * p[k] / n[k]));
        g.appendChild(c);
      }
      wrap.appendChild(g);
      heat.appendChild(wrap);
    });
    $("hl-copy").hidden = !f.log.length;
  }
  function copyStats() {
    const f = farm();
    const rows = f.log.map(function (e) {
      return new Date(e.t).toISOString().slice(0, 10) + "\t" + e.c + "\t" + e.b + "\t" + (e.p == null ? "" : e.p) + "\t" + (e.m || "plain") + "\t" + (e.f ? FERT[e.f] : "");
    });
    const text = "date\tcrop\tbed\tspot(0-8)\tresult\tfertiliser\n" + rows.join("\n");
    const btn = $("hl-copy");
    const done = function () { btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = "Copy the harvest data"; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { window.prompt("Copy:", text); });
    else window.prompt("Copy:", text);
  }

  function render() {
    if (!A || !S || $("grow-view").hidden || $("view-breed").hidden) return;
    const f = farm();
    renderGoal(f);
    renderSeeds(f);
    renderTools();
    dcReserved = {};
    dreamWork(f).pairs.forEach(function (w) {
      if (w.spot) w.spot.cells.forEach(function (i) { if (!w.anchor.fl.tiles[i]) dcReserved[w.anchor.fl.id + ":" + i] = true; });
    });
    renderPlan(f);          // first: the preview it builds is drawn on the grids
    renderFields(f);
    $("grow-back").value = String(f.back);
    renderStats(f);
    flash = ""; capNote = "";
  }

  function start() {
    A = window.PPApp; S = window.PPSale;
    lastBy = snapBy(A.settings.farm && A.settings.farm.fields);
    A.onChange(function () { lastBy = snapBy(A.settings.farm && A.settings.farm.fields); render(); });   // Drive sync or restore
    document.querySelectorAll("#grow-goal button").forEach(function (b) { b.addEventListener("click", function () { setGoal(b.dataset.goal); }); });
    document.querySelectorAll("#grow-gtype button").forEach(function (b) { b.addEventListener("click", function () { setGoal(null, b.dataset.gtype); }); });
    document.querySelectorAll("#grow-tools button").forEach(function (b) {
      b.addEventListener("click", function () { tool = b.dataset.tool; if (moveFrom) { moveFrom = null; render(); } else renderTools(); });
    });
    document.querySelectorAll("#brush-days button").forEach(function (b) {
      b.addEventListener("click", function () { brushDay = Number(b.dataset.day); renderTools(); });
    });
    document.querySelectorAll("#mark-opts button").forEach(function (b) {
      b.addEventListener("click", function () { markKind = b.dataset.mark; renderTools(); });
    });
    document.querySelectorAll("#fert-opts button").forEach(function (b) {
      b.addEventListener("click", function () { fertKind = b.dataset.fert; renderTools(); });
    });
    $("field-new").addEventListener("click", function () { const g = farm(); g.fields = g.fields.concat([newField(g)]); saveFarm(g); render(); });
    $("farm-pertype").addEventListener("change", function () { const g = farm(); const v = parseInt(this.value, 10); g.perType = v > 0 ? v : null; saveFarm(g); render(); });
    $("farm-second").addEventListener("change", function () { const g = farm(); g.second = this.checked; saveFarm(g); render(); });
    $("grow-back").addEventListener("change", function () { const g = farm(); g.back = parseInt(this.value, 10) || 1; saveFarm(g); render(); });
    $("hl-copy").addEventListener("click", copyStats);
    // Greenmarket: Dough › Best dish › Today's Greenmarket prices, unfolded (the back arrow comes back here)
    $("grow-gm").addEventListener("click", function () {
      A.showView("dough");
      if (S.setMode) S.setMode("sale");
      const m = $("sale-market");
      m.open = true;
      setTimeout(function () { window.scrollTo({ top: m.getBoundingClientRect().top + window.scrollY - 120, behavior: "smooth" }); }, 60);
    });
    S.onChange(render);
    render();
  }
  // For the Itinerary: crops ready to pick, free plots, and today's planting suggestion (crop -> seeds).
  window.PPGrow = {
    render: function () { render(); },
    summary: function () {
      if (!A || !S) return null;
      const f = farm(), c = counts(f), seeds = {};
      if (c.free) plan(f).list.forEach(function (it) { it.parts.forEach(function (p) { seeds[p[0].name] = (seeds[p[0].name] || 0) + p[1]; }); });
      return { plots: c.plots, free: c.free, ready: c.ready, seeds: seeds };
    }
  };
  function ready() { if (window.PPApp && window.PPSale) start(); }
  if (window.PPSale) ready(); else document.addEventListener("ppsale-ready", ready);
})();
