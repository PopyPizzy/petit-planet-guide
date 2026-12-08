// What to grow: which crops to plant today, and how many, for the most Dough.
//
// Crop facts (from the in-game crop list, Dec 2026):
//   1D crops are ready the next day and give 1 harvest. 2D crops take 2 days per harvest, 3 harvests (6 days),
//   then wither. One crop per plot per harvest.
//   Glenn sells seeds for 2 Dough, at most 20 a day (a second batch at another planet's Glenn).
//   Dragon Fruit, Blueberry and Garlic seeds come from islet chests; Passion Fruit from Yunguo's garden.
// Quality comes from the layout: a 3×3 block of one crop can turn Plump, rows alternating two crops can turn
// Strange (the middle row, its centre most of all, turns Strange most often). Both are purple.
// The value of a crop is the best of selling it to Glenn and cooking it (the same numbers as Best sale).
// Seed costs, fertilizer effects and future Greenmarket prices aren't counted.
(function () {
  "use strict";

  const INFO = {
    Rice: [1, 1, "glenn"], Wheat: [1, 1, "glenn"], Corn: [2, 3, "glenn"],
    "Dragon Fruit": [1, 1, "bag"], Blueberry: [2, 3, "bag"], Strawberry: [2, 3, "glenn"], Melon: [2, 3, "glenn"],
    Pineapple: [2, 3, "glenn"], "Passion Fruit": [2, 3, "bag"],
    Pepper: [1, 1, "glenn"], Tomato: [2, 3, "glenn"], Cabbage: [2, 3, "glenn"], Cucumber: [2, 3, "glenn"],
    Carrot: [2, 3, "glenn"], Garlic: [1, 1, "bag"], Eggplant: [2, 3, "glenn"], Potato: [2, 3, "glenn"]
  };
  const NAMES = Object.keys(INFO);
  const GLENN_CROPS = NAMES.filter(function (n) { return INFO[n][2] === "glenn"; });
  const BAG_CROPS = NAMES.filter(function (n) { return INFO[n][2] === "bag"; });
  const SEEDS_A_DAY = 20;
  const BED = { plain: "Plain", plump: "Plump bed", strange: "Strange bed" };
  const PERMANENT = "Permanent (anything)";

  let A = null, S = null;
  const $ = function (id) { return document.getElementById(id); };

  // ---------- stored state (in settings, so it backs up to Drive) ----------
  function farm() {
    const f = A.settings.farm || {};
    return {
      plots: f.plots || 0, glenn: f.glenn || GLENN_CROPS.slice(), perType: f.perType || null,
      second: !!f.second, bag: f.bag || {}, field: f.field || [], back: f.back || 1, harvests: f.harvests || []
    };
  }
  function saveFarm(f) { A.settings.farm = f; A.saveSettings(); }
  function today() { return Math.floor((Date.now() + A.serverOffset * 3600000) / 86400000); }

  // ---------- values ----------
  // Dough one crop brings at quality q: the best of Glenn and cooking it (Best sale's numbers, per crop).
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
    return best ? (best.kind === "cook" ? best.title.replace(/^Cook /, "cook into ") : "sell to Glenn") : "sell to Glenn";
  }
  // How often a bed of that kind turned purple in your harvests (0 until you log some).
  function purpleRate(f, bed) {
    let n = 0, p = 0;
    f.harvests.forEach(function (h) { if (h.b === bed) { n += h.n; p += h.p; } });
    return n ? { r: p / n, n: n } : { r: 0, n: 0 };
  }

  // ---------- the field ----------
  function stage(row, t) {
    if (row.c === PERMANENT) return { busy: true, text: "Stays planted" };
    const info = INFO[row.c];
    const age = t - row.d;
    const life = info[0] * info[1];
    if (age >= life) return { busy: false, text: info[1] > 1 ? "All " + info[1] + " harvests done — withered, clear it" : "Done — harvest it, the plots are free" };
    const next = Math.floor(age / info[0]) + 1;           // the harvest that comes next
    const inDays = next * info[0] - age;
    const ready = age > 0 && age % info[0] === 0;
    const k = ready ? age / info[0] : next;
    const label = info[1] > 1 ? "Harvest " + k + " of " + info[1] : "Harvest";
    return { busy: true, text: ready ? label + " ready today" : label + (inDays === 1 ? " tomorrow" : " in " + inDays + " days") };
  }
  function freePlots(f) {
    const t = today();
    let used = 0;
    f.field.forEach(function (r) { if (stage(r, t).busy) used += r.n; });
    return { free: Math.max(0, f.plots - used), used: used };
  }

  // ---------- suggestions ----------
  function seedsLeft(f) {
    const mult = f.second ? 2 : 1;
    const left = { total: SEEDS_A_DAY * mult };
    NAMES.forEach(function (n) {
      if (INFO[n][2] === "glenn") left[n] = f.glenn.indexOf(n) === -1 ? 0 : (f.perType ? f.perType * mult : Infinity);
      else left[n] = f.bag[n] || 0;
    });
    return left;
  }
  function canTake(left, name, k) {
    if (INFO[name][2] === "glenn") return Math.min(left[name], left.total) >= k;
    return left[name] >= k;
  }
  function take(left, name, k) { left[name] -= k; if (INFO[name][2] === "glenn") left.total -= k; }
  function available(left, name) { return INFO[name][2] === "glenn" ? Math.min(left[name], left.total) : left[name]; }

  function candidates(f) {
    const week = S.weekCrops();
    const plump = purpleRate(f, "plump").r, strange = purpleRate(f, "strange").r;
    return NAMES.map(function (n) {
      const info = INFO[n];
      const plain = unitValue(n, 1), purple = unitValue(n, 3);
      return {
        name: n, days: info[0], harvests: info[1], week: week.indexOf(n) !== -1,
        plain: plain, purple: purple,
        perDay: { plain: plain / info[0], plump: ((1 - plump) * plain + plump * purple) / info[0], strange: ((1 - strange) * plain + strange * purple) / info[0] }
      };
    }).sort(function (a, b) { return (b.week - a.week) || (b.perDay.plain - a.perDay.plain) || (a.days - b.days); });
  }

  function plan(f) {
    const left = seedsLeft(f);
    let free = freePlots(f).free;
    const cands = candidates(f);
    const out = [];
    function have(c) { return available(left, c.name) > 0; }
    const used = {};                                       // spread beds over this week's crops
    // 3×3 beds first, while there are 9 free plots and 9 seeds.
    while (free >= 9) {
      const pool = cands.filter(function (c) { return available(left, c.name) >= 3; })
        .sort(function (a, b) { return (b.week - a.week) || ((used[a.name] || 0) - (used[b.name] || 0)) || (cands.indexOf(a) - cands.indexOf(b)); });
      if (!pool.length) break;
      const top = pool[0];
      // A Strange bed: two of this week's crops that grow at the same pace, the pricier one in the middle row.
      const mate = top.week && pool.find(function (c) { return c !== top && c.week && c.days === top.days; });
      if (mate) {
        const mid = top.purple >= mate.purple ? top : mate, outer = mid === top ? mate : top;
        if (canTake(left, outer.name, 6) && canTake(left, mid.name, 3) && (INFO[outer.name][2] !== "glenn" || INFO[mid.name][2] !== "glenn" || left.total >= 9)) {
          take(left, outer.name, 6); take(left, mid.name, 3); free -= 9;
          used[outer.name] = (used[outer.name] || 0) + 1; used[mid.name] = (used[mid.name] || 0) + 1;
          out.push({ bed: "strange", parts: [[outer, 6, "top and bottom rows"], [mid, 3, "middle row"]], days: top.days });
          continue;
        }
      }
      if (canTake(left, top.name, 9)) {
        take(left, top.name, 9); free -= 9; used[top.name] = (used[top.name] || 0) + 1;
        out.push({ bed: "plump", parts: [[top, 9, "a solid 3×3 block"]], days: top.days });
        continue;
      }
      // not enough of the top crop for a full block: try the next crop for a block
      const other = pool.find(function (c) { return canTake(left, c.name, 9); });
      if (!other) break;
      take(left, other.name, 9); free -= 9;
      out.push({ bed: "plump", parts: [[other, 9, "a solid 3×3 block"]], days: other.days });
    }
    // Leftover plots: single plain crops, best first.
    cands.forEach(function (c) {
      if (free <= 0 || !have(c)) return;
      const k = Math.min(free, available(left, c.name));
      if (k <= 0) return;
      take(left, c.name, k); free -= k;
      out.push({ bed: "plain", parts: [[c, k, null]], days: c.days });
    });
    // merge plain rows of the same crop
    return { list: out, freeLeft: free, seedsLeft: left.total };
  }

  // ---------- rendering ----------
  function el(tag, cls, text) { return S.el(tag, cls, text); }
  function opt(sel, value, text) { sel.appendChild(new Option(text, value)); }

  function renderFarm(f) {
    $("farm-plots").value = f.plots || "";
    $("farm-pertype").value = f.perType || "";
    $("farm-second").checked = f.second;
    const fs = $("farm-glenn");
    fs.querySelectorAll("label").forEach(function (l) { l.remove(); });
    GLENN_CROPS.forEach(function (n) {
      const lab = el("label");
      const inp = document.createElement("input");
      inp.type = "checkbox"; inp.checked = f.glenn.indexOf(n) !== -1;
      inp.addEventListener("change", function () {
        const g = farm();
        g.glenn = inp.checked ? g.glenn.concat([n]) : g.glenn.filter(function (x) { return x !== n; });
        saveFarm(g); render();
      });
      lab.appendChild(inp); lab.appendChild(document.createTextNode(n));
      fs.appendChild(lab);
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

  function renderField(f) {
    const t = today();
    const list = $("field-list");
    list.replaceChildren();
    f.field.forEach(function (r, i) {
      const st = stage(r, t);
      const li = el("li", st.busy ? "" : "done");
      const d = el("div");
      const head = el("span");
      head.appendChild(el("b", null, r.n + " × " + r.c));
      if (r.c !== PERMANENT) head.appendChild(document.createTextNode(" · " + BED[r.b] + " · planted " + (t - r.d === 0 ? "today" : t - r.d === 1 ? "yesterday" : (t - r.d) + " days ago")));
      d.appendChild(head);
      d.appendChild(el("span", st.busy ? "" : "ok", st.text));
      li.appendChild(d);
      const del = el("button", "log-del", "×");
      del.type = "button"; del.setAttribute("aria-label", st.busy ? "Remove this row" : "Cleared: remove this row");
      del.addEventListener("click", function () { const g = farm(); g.field = g.field.slice(); g.field.splice(i, 1); saveFarm(g); render(); });
      li.appendChild(del);
      list.appendChild(li);
    });
    const fp = freePlots(f);
    $("field-free").textContent = f.plots
      ? fp.free + " of " + f.plots + " plots free today" + (fp.used ? " (" + fp.used + " in use)." : ".")
      : "Set how many plots you have in My farm above.";
  }

  function fertilizer(s) {
    if (s.days > 1) return "FastGro";
    if (s.bed !== "plain") return "QualityPro";
    return "YieldBoost";
  }

  function renderPlan(f) {
    const list = $("grow-list");
    list.replaceChildren();
    const empty = $("grow-empty");
    empty.hidden = true;
    if (!f.plots) { empty.textContent = "Tell the app how many plots you have (My farm) to get suggestions."; empty.hidden = false; $("grow-notes").textContent = ""; return; }
    const p = plan(f);
    const back = f.back;
    if (!p.list.length) {
      empty.textContent = freePlots(f).free ? "No seeds to plant: tick the seeds Glenn sells you, or add seeds from your bag." : "Every plot is busy today.";
      empty.hidden = false;
    }
    let rank = 0;
    p.list.forEach(function (s) {
      const li = el("li", "sale-opt" + (rank === 0 ? " best" : ""));
      const head = el("div", "sale-head");
      head.appendChild(el("span", "sale-rank", String(++rank)));
      const t = el("div", "sale-text");
      const title = s.parts.map(function (x) { return x[1] + " " + x[0].name; }).join(" + ");
      t.appendChild(el("span", "sale-name", title));
      const how = s.bed === "plain" ? "Plain plots" :
        s.bed === "plump" ? "Plump bed: " + s.parts[0][2] :
        "Strange bed: " + s.parts.map(function (x) { return x[0].name + " in the " + x[2]; }).join(", ");
      t.appendChild(el("span", "sale-line", how));
      head.appendChild(t);
      // expected Dough over the crops' whole life
      let total = 0, est = false;
      s.parts.forEach(function (x) {
        const c = x[0];
        const per = s.bed === "plain" ? c.plain : (s.bed === "plump" ? c.perDay.plump : c.perDay.strange) * c.days;
        total += per * x[1] * c.harvests;
        if (s.bed !== "plain") est = true;
      });
      const amt = el("span", "sale-amt");
      amt.appendChild(A.icon("coin"));
      amt.appendChild(document.createTextNode((est ? "≈ " : "") + Math.round(total)));
      head.appendChild(amt);
      li.appendChild(head);
      const notes = el("div", "sale-notes");
      const c0 = s.parts[0][0];
      notes.appendChild(el("span", "fact", "First harvest " + (s.days === 1 ? "tomorrow" : "in " + s.days + " days") +
        (c0.harvests > 1 ? " · " + c0.harvests + " harvests over " + s.days * c0.harvests + " days" : "")));
      notes.appendChild(el("span", "fact " + (s.days <= back ? "home" : "away"), s.days <= back ? "Ready when you're back" : "Not ready when you're back"));
      if (s.parts.some(function (x) { return x[0].week; })) notes.appendChild(el("span", "fact gold", "Greenmarket buys it this week"));
      notes.appendChild(el("span", "fact", "Fertilizer: " + fertilizer(s)));
      s.parts.forEach(function (x) { notes.appendChild(el("span", "fact", x[0].name + ": best to " + bestUse(x[0].name))); });
      li.appendChild(notes);
      list.appendChild(li);
    });
    const notes = [];
    const pr = purpleRate(f, "plump"), sr = purpleRate(f, "strange");
    if (p.list.some(function (s) { return s.bed !== "plain"; }))
      notes.push(pr.n || sr.n ? "Beds use your logged purple rates (Plump " + Math.round(pr.r * 100) + "% of " + pr.n + ", Strange " + Math.round(sr.r * 100) + "% of " + sr.n + ")." :
        "Bed crops are counted as plain until you log a few harvests below.");
    if (p.freeLeft > 0 && p.list.length) notes.push(p.freeLeft + (p.freeLeft === 1 ? " plot stays" : " plots stay") + " empty: not enough seeds today" + (p.seedsLeft <= 0 ? " (Glenn's 20 are used up)." : "."));
    notes.push("Dough figures don't count seed costs, fertilizer or Greenmarket prices on later days.");
    $("grow-notes").textContent = notes.join(" ");
  }

  function renderHarvest(f) {
    const sel = $("hl-crop");
    const keepV = sel.value;
    if (!sel.options.length) NAMES.forEach(function (n) { opt(sel, n, n); });
    if (keepV) sel.value = keepV;
    const list = $("hl-list");
    list.replaceChildren();
    f.harvests.slice().reverse().forEach(function (h) {
      const idx = f.harvests.indexOf(h);
      const li = el("li");
      const d = el("div");
      const head = el("span"); head.appendChild(el("b", null, h.c)); head.appendChild(document.createTextNode(" · " + BED[h.b]));
      d.appendChild(head);
      d.appendChild(el("span", null, h.p + " purple out of " + h.n + " (" + Math.round(h.p / h.n * 100) + "%)"));
      li.appendChild(d);
      const del = el("button", "log-del", "×");
      del.type = "button"; del.setAttribute("aria-label", "Delete this harvest");
      del.addEventListener("click", function () { const g = farm(); g.harvests = g.harvests.slice(); g.harvests.splice(idx, 1); saveFarm(g); render(); });
      li.appendChild(del);
      list.appendChild(li);
    });
    const pr = purpleRate(f, "plump"), sr = purpleRate(f, "strange");
    $("hl-summary").textContent = f.harvests.length
      ? "Plump beds: " + (pr.n ? Math.round(pr.r * 100) + "% purple (" + pr.n + " crops)" : "no harvest yet") +
        ". Strange beds: " + (sr.n ? Math.round(sr.r * 100) + "% purple (" + sr.n + " crops)" : "no harvest yet") + "."
      : "No harvests logged yet.";
  }

  function render() {
    if (!A || !S || $("grow-view").hidden) return;
    const f = farm();
    renderFarm(f);
    renderField(f);
    $("grow-back").value = String(f.back);
    renderPlan(f);
    renderHarvest(f);
  }

  function start() {
    A = window.PPApp; S = window.PPSale;
    const crop = $("field-crop");
    NAMES.forEach(function (n) { opt(crop, n, n); });
    opt(crop, PERMANENT, PERMANENT);
    function num(id, fn) {
      $(id).addEventListener("change", function () {
        const v = parseInt(this.value, 10);
        const g = farm(); fn(g, isNaN(v) || v <= 0 ? 0 : v); saveFarm(g); render();
      });
    }
    num("farm-plots", function (g, v) { g.plots = Math.min(v, 200); });
    num("farm-pertype", function (g, v) { g.perType = v || null; });
    $("farm-second").addEventListener("change", function () { const g = farm(); g.second = this.checked; saveFarm(g); render(); });
    $("grow-back").addEventListener("change", function () { const g = farm(); g.back = parseInt(this.value, 10) || 1; saveFarm(g); render(); });
    $("field-crop").addEventListener("change", function () { $("field-bed").disabled = this.value === PERMANENT; });
    $("field-add").addEventListener("click", function () {
      const n = parseInt($("field-n").value, 10);
      if (isNaN(n) || n <= 0) { $("field-n").reportValidity(); return; }
      const g = farm();
      g.field = g.field.concat([{ c: crop.value, n: n, d: today() - parseInt($("field-day").value, 10), b: $("field-bed").value }]);
      saveFarm(g); render();
    });
    $("hl-add").addEventListener("click", function () {
      const n = parseInt($("hl-n").value, 10), p = parseInt($("hl-p").value, 10) || 0;
      if (isNaN(n) || n <= 0) { $("hl-n").setCustomValidity("How many did you pick?"); $("hl-n").reportValidity(); $("hl-n").setCustomValidity(""); return; }
      if (p > n) { $("hl-p").setCustomValidity("More than you picked"); $("hl-p").reportValidity(); $("hl-p").setCustomValidity(""); return; }
      const g = farm();
      g.harvests = g.harvests.concat([{ c: $("hl-crop").value, b: $("hl-bed").value, n: n, p: p, t: Date.now() }]).slice(-200);
      saveFarm(g);
      $("hl-n").value = ""; $("hl-p").value = "";
      render();
    });
    S.onChange(render);
    render();
  }
  function ready() { if (window.PPApp && window.PPSale) start(); }
  if (window.PPSale) ready(); else document.addEventListener("ppsale-ready", ready);
})();
