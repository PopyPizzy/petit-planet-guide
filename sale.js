// Best sale: for one thing you have, compare every way to earn Dough from it —
// sell it to Glenn / the shop, sell it at today's Greenmarket, or cook it into a dish you know.
//
// How the game prices things (checked in game, Dec 2026):
//   - a dish sells for (value of its ingredients) × (1 + proficiency bonus), rounded.
//     The bonus is +10% at 1 hat (2 × 14-Dough fish → Catch of the Day Soup sells for 31).
//     The game doesn't show it for higher levels: you type one sale price and the app works it out.
//   - an ingredient's value is what Glenn / the shop pays for it, not the Greenmarket price.
//   - creatures: the price in the app is the 1★ price; better quality sells for more (estimated below).
//   - crops: Glenn pays 2 (plain), 12 (blue), 50 (purple). The Greenmarket pays its board price × quality.
(function () {
  "use strict";

  const STORE_MARKET = "pp.market.v1";  // { at: ms, prices: { Wheat: 6, … } } — kept on this device only
  const STORE_SALE = "pp.sale.v1";      // last item, quality and count
  const $ = function (id) { return document.getElementById(id); };
  function load(k, f) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function keep(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // Creature quality (same scale as the quality marks): 1-3 diamonds, 4 = Radiant.
  const CREATURE_Q = [[1, "1★"], [2, "2★"], [3, "3★"], [4, "Radiant"]];
  const CREATURE_MULT = { 1: 1, 2: 1.15, 3: 1.3, 4: 5.2 };            // from in-game prices, estimated
  // Crop quality: plain, blue, purple (Plump / Strange), Dreamcrown.
  const CROP_Q = [[1, "Plain"], [2, "Blue"], [3, "Purple"], [4, "Dreamcrown"]];
  const GLENN = { 1: 2, 2: 12, 3: 50 };                                 // Dreamcrown: not known yet
  const GLENN_CROP = { Garlic: { 1: 12 } };                             // crops that sell for something else
  function glenn(name, q) { const t = GLENN_CROP[name] || GLENN; return t[q] == null ? null : t[q]; }
  // Things you pick up rather than grow or catch. One price for now: their better qualities aren't known yet.
  const FORAGE = [["Enoki Mushroom", 20, ["Mushroom"]]];
  const MARKET_MULT = { 1: 1, 2: 1.5, 3: 2 };                           // blue is a guess
  const MARKET_EST = { 2: true };
  // A recipe slot "(Rare or better)" takes a purple crop; "(Stellar or better)" a Dreamcrown one.
  const NEED_Q = { Rare: 3, Stellar: 4 };
  // Ingredients with a fixed value (Glenn sells Meat, Egg and Milk for 10; flowers are picked for free).
  const FIXED = { Meat: 10, Egg: 10, Milk: 10, Flower: 0 };

  const CROPS = [
    ["Rice", ["Grain"]], ["Wheat", ["Grain"]], ["Corn", ["Grain"]],
    ["Dragon Fruit", ["Fruit"]], ["Blueberry", ["Blue Fruit", "Fruit"]], ["Strawberry", ["Red Fruit", "Fruit"]],
    ["Melon", ["Fruit"]], ["Pineapple", ["Yellow Fruit", "Fruit"]], ["Passion Fruit", ["Fruit"]],
    ["Pepper", ["Red Vegetable", "Vegetable"]], ["Tomato", ["Red Vegetable", "Vegetable"]],
    ["Cabbage", ["Green Vegetable", "Vegetable"]], ["Cucumber", ["Green Vegetable", "Vegetable"]],
    ["Carrot", ["Yellow Vegetable", "Vegetable"]], ["Garlic", ["Vegetable"]], ["Eggplant", ["Vegetable"]],
    ["Potato", ["Vegetable"]]
  ];
  const CROP_KINDS = {};   // every kind word that is a crop (a plain one is worth 2 at Glenn's)
  CROPS.forEach(function (c) { CROP_KINDS[c[0]] = true; c[1].forEach(function (k) { CROP_KINDS[k] = true; }); });
  CROP_KINDS.Grain = CROP_KINDS.Produce = true;
  // Every fruit sells for 2, including the ones you don't grow from a seed.
  ["Green Fruit", "Apple", "Avocado", "Mango", "Plum", "Cactus Fruit"].forEach(function (k) { CROP_KINDS[k] = true; });

  let A = null;            // window.PPApp
  let items = [];          // everything you can sell
  let byName = {};
  const market = load(STORE_MARKET, { at: 0, prices: {} });
  const state = Object.assign({ item: "", q: 1, n: 1 }, load(STORE_SALE, {}));

  // ---------- what each thing is ----------
  function creatureKinds(c) {
    if (c.cat === "fish" && /Crayfish/.test(c.name)) return ["Crayfish", "Seafood"];
    if (c.cat === "fish") return ["Fish", c.location === "Coastal Waters" ? "Saltwater Fish" : "Freshwater Fish"];
    if (c.cat !== "shore") return [];
    const k = ["Seafood"];
    if (/Crab/.test(c.name)) k.push("Crab");
    if (/Lobster/.test(c.name)) k.push("Lobster");
    if (/Crayfish/.test(c.name)) k.push("Crayfish");
    if (/Shrimp|Prawn|Langoustine/.test(c.name)) k.push("Shrimp");
    if (/Urchin/.test(c.name)) k.push("Sea Urchin");
    if (/Abalone|Cockle|Oyster|Scallop|Clam|Melo Melo/.test(c.name)) k.push("Shellfish");
    return k;
  }
  function buildItems() {
    items = [];
    ["fish", "bugs", "shore"].forEach(function (cat) {
      A.available(cat).forEach(function (c) {
        items.push({ name: c.name, type: "creature", cat: cat, price: c.price, kinds: [c.name].concat(creatureKinds(c)), ref: c });
      });
    });
    CROPS.forEach(function (c) { items.push({ name: c[0], type: "crop", kinds: [c[0]].concat(c[1], ["Produce"]) }); });
    FORAGE.forEach(function (f) { items.push({ name: f[0], type: "forage", price: f[1], kinds: [f[0]].concat(f[2], ["Produce"]) }); });
    byName = {};
    items.forEach(function (it) { byName[it.name.toLowerCase()] = it; });
    const dl = $("sale-items");
    dl.replaceChildren();
    items.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
      .forEach(function (it) { dl.appendChild(new Option(it.type === "crop" ? "Crop" : it.type === "forage" ? "Foraged" : it.cat === "fish" ? "Fish" : it.cat === "bugs" ? "Bug" : "Shore", it.name)); });
  }

  // ---------- values ----------
  function realPrices() { return A.settings.realPrice || {}; }
  // What Glenn / the shop pays for one, at quality q. { v, est } — v null when not known.
  function shopValue(it, q) {
    if (it.type === "crop") return { v: glenn(it.name, q), est: false };
    if (it.type === "forage") return { v: it.price, est: false };
    if (it.price == null) return { v: null, est: false };
    const typed = realPrices()[it.cat + ":" + it.name + ":" + q];
    if (typed != null) return { v: typed, est: false };
    return { v: Math.round(it.price * CREATURE_MULT[q]), est: q > 1 };
  }
  function marketValue(it, q) {
    if (it.type !== "crop") return null;
    const p = market.prices[it.name];
    if (!p || MARKET_MULT[q] == null) return null;
    return { v: Math.round(p * MARKET_MULT[q]), est: !!MARKET_EST[q] };
  }
  // Cheapest known value of something that fills a recipe slot you aren't selling.
  // A fish or seafood slot counts the cheapest one you can catch now that fits (its 1★ price).
  function slotValue(slot) {
    let best = null, who = null;
    slot.options.forEach(function (o) {
      let v = null, w = null;
      if (o in FIXED) v = FIXED[o];
      else if (CROP_KINDS[o]) {
        // the cheapest crop of that kind (a plain vegetable is 2, but a garlic is 12)
        const q = slot.quality ? NEED_Q[slot.quality] : 1;
        const fit = CROPS.filter(function (c) { return c[0] === o || c[1].indexOf(o) !== -1 || o === "Produce"; })
          .map(function (c) { return glenn(c[0], q); }).filter(function (x) { return x != null; });
        v = fit.length ? Math.min.apply(null, fit) : (CROPS.some(function (c) { return c[0] === o; }) ? null : GLENN[q]);
      }
      if (v == null) items.forEach(function (it) {
        if (it.type !== "crop" && it.price != null && it.kinds.indexOf(o) !== -1 && (v == null || it.price < v)) { v = it.price; w = it.name; }
      });
      if (v != null && (best == null || v < best)) { best = v; who = w; }
    });
    return { v: best, who: who }; // v null: depends on what you use (a mushroom…) — not counted
  }
  function fits(it, q, slot) {
    if (!slot.options.some(function (o) { return it.kinds.indexOf(o) !== -1; })) return false;
    if (it.type === "crop" && slot.quality && q < NEED_Q[slot.quality]) return false;
    // A purple (or better) crop only pays in a slot that asks for that quality: in a plain slot it adds
    // no bonus (a purple fruit + a 20 mushroom made a Forager's Salad worth 70, not 77).
    if (it.type === "crop" && q >= 3 && !slot.quality) return false;
    return true;
  }
  // Proficiency bonus at a hat level: 1 hat is known (+10%); the others you teach the app.
  function bonusOf(hats) {
    if (hats <= 1) return { b: 0.10, known: true };
    const t = (A.settings.bonus || {})[hats];
    return t != null ? { b: t, known: true } : { b: 0.10, known: false };
  }
  const HAT_NAME = { 1: "Beginner", 2: "Proficient", 3: "Mastered", 4: "Perfect" };

  // ---------- the options ----------
  function options(it, q, n) {
    const out = [];
    const shop = shopValue(it, q);
    const mk = marketValue(it, q);
    const where = it.type === "crop" ? "Sell to Glenn" : "Sell at the shop";
    if (shop.v != null) out.push({ kind: "raw", title: where, unit: shop.v, total: shop.v * n, est: shop.est,
      line: n + " × " + shop.v + " Dough" + (shop.est ? " (estimated)" : "") });
    else out.push({ kind: "raw", title: where, total: null, line: "Price not known for this quality yet" });
    if (it.type === "crop") {
      if (mk) out.push({ kind: "raw", title: "Sell at the Greenmarket", unit: mk.v, total: mk.v * n, est: mk.est,
        line: n + " × " + mk.v + " Dough" + (q > 1 ? " (board price × quality" + (mk.est ? ", estimated" : "") + ")" : "") });
      else out.push({ kind: "raw", title: "Sell at the Greenmarket", total: null,
        line: market.prices[it.name] ? "Price for this quality not known yet" : "Not on today's list — or type its price in Today's Greenmarket below" });
    }
    const rawUnit = Math.max(shop.v || 0, mk ? mk.v : 0);
    if (shop.v == null) return out;

    A.learnedRecipes().forEach(function (r) {
      if (r.feast) return;
      const slots = r.ingredients.map(A.parseSlot);
      if (!slots.length || slots.some(function (s) { return s.unknown; })) return;
      const mine = slots.filter(function (s) { return fits(it, q, s); });
      if (!mine.length) return;
      const k = Math.min(mine.length, n);
      // the slots your item doesn't fill
      let used = 0;
      const others = slots.filter(function (s) { if (used < k && fits(it, q, s)) { used++; return false; } return true; });
      let otherVal = 0, missingNames = [], extraNames = [];
      others.forEach(function (s) {
        const sv = slotValue(s), v = sv.v;
        if (v == null) missingNames.push(s.options.join(" / "));
        else { otherVal += v; extraNames.push(s.options.join(" / ") + (sv.who ? " (cheapest: " + sv.who + ", " + v + ")" : v ? " (worth " + v + ")" : " (free)")); }
      });
      const hats = A.qualityOf(r) || 1;
      const bo = bonusOf(hats);
      const ingredientValue = k * shop.v + otherVal;
      const dish = Math.round(ingredientValue * (1 + bo.b));
      const net = dish - otherVal;
      const dishes = Math.floor(n / k), left = n - dishes * k;
      const total = dishes * net + left * rawUnit;
      out.push({
        kind: "cook", recipe: r, title: "Cook " + r.name, total: total, est: shop.est || !bo.known || missingNames.length > 0,
        dishes: dishes, k: k, dish: dish, hats: hats, bonus: bo, ingredientValue: ingredientValue, otherVal: otherVal,
        missing: missingNames, extra: extraNames, left: left,
        line: dishes + " × " + dish + " Dough" + (k > 1 ? " (" + k + " per dish)" : "") +
          (otherVal ? " − " + dishes * otherVal + " for the other ingredients" : "") +
          (left ? " + " + left + " left over sold for " + left * rawUnit : "")
      });
    });
    return out;
  }

  // ---------- rendering ----------
  function setQ(q) { state.q = q; keep(STORE_SALE, state); render(); }
  function renderPicker(it) {
    const fs = $("sale-q");
    fs.hidden = !it || it.type === "forage";
    $("sale-count-row").hidden = !it;
    fs.querySelectorAll("label").forEach(function (l) { l.remove(); });
    if (!it) return;
    if (it.type === "forage") state.q = 1;
    else (it.type === "crop" ? CROP_Q : CREATURE_Q).forEach(function (p) {
      const lab = el("label");
      const inp = document.createElement("input");
      inp.type = "radio"; inp.name = "sale-q"; inp.value = p[0]; inp.checked = state.q === p[0];
      inp.addEventListener("change", function () { setQ(p[0]); });
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(p[1]));
      fs.appendChild(lab);
    });
    $("sale-n").value = state.n;
  }
  function renderReal(it) {
    const box = $("sale-real");
    box.replaceChildren();
    if (!it || it.type !== "creature" || it.price == null) return;
    const sv = shopValue(it, state.q);
    const row = el("label", "sale-realrow");
    row.appendChild(el("span", null, sv.est ? "Know its real price at this quality?" : "Its price at this quality"));
    const inp = document.createElement("input");
    inp.type = "number"; inp.min = "0"; inp.inputMode = "numeric"; inp.placeholder = sv.v != null ? "≈ " + sv.v : "";
    const key = it.cat + ":" + it.name + ":" + state.q;
    if (realPrices()[key] != null) inp.value = realPrices()[key];
    inp.addEventListener("change", function () {
      const rp = Object.assign({}, realPrices());
      const v = parseInt(inp.value, 10);
      if (isNaN(v) || v <= 0) delete rp[key]; else rp[key] = v;
      A.settings.realPrice = rp; A.saveSettings(); render();
    });
    row.appendChild(inp);
    box.appendChild(row);
  }
  function card(o, rank, best, rawBest) {
    const li = el("li", "sale-opt" + (rank === 0 && o.total != null ? " best" : "") + (o.total == null ? " na" : ""));
    const head = el("div", "sale-head");
    head.appendChild(el("span", "sale-rank", o.total == null ? "–" : String(rank + 1)));
    const t = el("div", "sale-text");
    t.appendChild(el("span", "sale-name", o.title));
    t.appendChild(el("span", "sale-line", o.line));
    head.appendChild(t);
    const amt = el("span", "sale-amt");
    if (o.total != null) {
      amt.appendChild(A.icon("coin"));
      amt.appendChild(document.createTextNode((o.est ? "≈ " : "") + o.total));
    } else amt.textContent = "?";
    head.appendChild(amt);
    li.appendChild(head);
    const notes = el("div", "sale-notes");
    if (o.kind === "cook") {
      notes.appendChild(el("span", "fact", HAT_NAME[o.hats] + " · +" + Math.round(o.bonus.b * 100) + "%" + (o.bonus.known ? "" : " at least")));
      if (o.extra.length) notes.appendChild(el("span", "fact", "Also uses " + o.extra.join(", ")));
      if (o.missing.length) notes.appendChild(el("span", "fact warn", "Also needs " + o.missing.join(", ") + (o.missing.length > 1 ? " — their value isn't counted" : " — its value isn't counted")));
      if (rawBest != null && o.total != null) {
        const d = o.total - rawBest;
        notes.appendChild(el("span", "fact " + (d > 0 ? "gold" : ""), (d > 0 ? "+" : "") + d + " vs selling it as is"));
      }
      if (!o.bonus.known && !o.missing.length) notes.appendChild(teachBonus(o));
    }
    if (notes.childNodes.length) li.appendChild(notes);
    return li;
  }
  // At 2 hats or more the bonus isn't shown in game: one sale price is enough to work it out.
  function teachBonus(o) {
    const row = el("label", "sale-teach");
    row.appendChild(el("span", null, "Sold one at " + HAT_NAME[o.hats] + "? Its price:"));
    const inp = document.createElement("input");
    inp.type = "number"; inp.min = "1"; inp.inputMode = "numeric"; inp.placeholder = "Dough";
    inp.addEventListener("change", function () {
      const v = parseInt(inp.value, 10);
      if (isNaN(v) || v <= 0 || !o.ingredientValue) return;
      const b = Math.round((v / o.ingredientValue - 1) * 100) / 100;
      if (b < 0 || b > 2) { inp.setCustomValidity("That doesn't fit these ingredients"); inp.reportValidity(); return; }
      A.settings.bonus = Object.assign({}, A.settings.bonus || {});
      A.settings.bonus[o.hats] = b;
      A.saveSettings(); render();
    });
    row.appendChild(inp);
    return row;
  }
  function render() {
    if (!A) return;
    const it = byName[(state.item || "").toLowerCase()] || null;
    if (it && it.type === "crop" && state.q > 4) state.q = 1;
    renderPicker(it);
    renderReal(it);
    const list = $("sale-list");
    list.replaceChildren();
    $("sale-empty").hidden = !!it;
    $("sale-title").textContent = it ? "Best ways to sell " + (state.n > 1 ? state.n + " × " : "") + it.name : "Best ways to sell";
    if (!it) { $("sale-empty").textContent = state.item ? "Nothing to sell by that name yet." : "Pick something to sell to see your options."; $("sale-empty").hidden = false; return; }
    const opts = options(it, state.q, state.n);
    opts.sort(function (a, b) {
      if (a.total == null) return 1; if (b.total == null) return -1;
      return b.total - a.total || (a.kind === "raw" ? -1 : 1);
    });
    const raws = opts.filter(function (o) { return o.kind === "raw" && o.total != null; }).map(function (o) { return o.total; });
    const rawBest = raws.length ? Math.max.apply(null, raws) : null;
    let rank = 0;
    opts.forEach(function (o) { list.appendChild(card(o, o.total == null ? -1 : rank, null, rawBest)); if (o.total != null) rank++; });
    if (it.cat === "bugs") list.appendChild(el("li", "sale-none", "Bugs aren't cooked: selling is the only way."));
    else if (!opts.some(function (o) { return o.kind === "cook"; }))
      list.appendChild(el("li", "sale-none", it.type === "crop" && state.q >= 3
        ? "A purple crop only adds to a dish whose recipe asks for one, and none of the recipes you've learned does."
        : "None of the recipes you've learned uses it" + (it.type === "crop" ? " at this quality." : ".")));
  }

  // ---------- Greenmarket ----------
  // Prices update at 12:00 and 20:00 server time.
  function lastUpdate() {
    const off = A.serverOffset * 3600000;
    const now = Date.now(), s = new Date(now + off);
    const day = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()) - off;
    const marks = [day - 4 * 3600000, day + 12 * 3600000, day + 20 * 3600000];   // yesterday 20:00, today 12:00, 20:00
    return marks.filter(function (t) { return t <= now; }).pop();
  }
  function renderMarket() {
    const g = $("market-grid");
    g.replaceChildren();
    CROPS.forEach(function (c) {
      const lab = el("label", "market-cell");
      lab.appendChild(el("span", null, c[0]));
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.inputMode = "numeric"; inp.placeholder = "–";
      if (market.prices[c[0]]) inp.value = market.prices[c[0]];
      inp.addEventListener("change", function () {
        const v = parseInt(inp.value, 10);
        if (isNaN(v) || v <= 0) delete market.prices[c[0]]; else market.prices[c[0]] = v;
        market.at = Date.now(); keep(STORE_MARKET, market); stamp(); render();
      });
      lab.appendChild(inp);
      g.appendChild(lab);
    });
    stamp();
  }
  function stamp() {
    const s = $("market-stamp");
    const n = Object.keys(market.prices).length;
    if (!n) { s.textContent = "No prices yet."; s.classList.remove("warn"); return; }
    const when = new Date(market.at).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
    const old = market.at < lastUpdate();
    s.textContent = n + (n === 1 ? " price" : " prices") + ", typed " + when + "." +
      (old ? " Prices have been updated since (12:00 / 20:00): check the board again." : "");
    s.classList.toggle("warn", old);
  }

  // ---------- switching between the two cook tools ----------
  function setMode(mode) {
    document.querySelectorAll("#cook-switch button").forEach(function (b) {
      const on = b.dataset.cmode === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("sale-view").hidden = mode !== "sale";
    $("cook-view").hidden = mode === "sale";
    const title = mode === "sale" ? "Best sale" : "What can I cook?";
    $("view-cook").dataset.title = title;
    if (!$("view-cook").hidden) $("view-title").textContent = title;
    if (mode === "sale") { buildItems(); render(); }
  }

  function start() {
    A = window.PPApp;
    buildItems();
    renderMarket();
    $("sale-item").value = state.item;
    $("sale-item").addEventListener("input", function () {
      const v = this.value.trim();
      const it = byName[v.toLowerCase()];
      if (it && it.name !== state.item) { state.q = 1; }
      state.item = it ? it.name : v;
      keep(STORE_SALE, state); render();
    });
    function setN(n) { state.n = Math.max(1, Math.min(999, n || 1)); keep(STORE_SALE, state); render(); }
    $("sale-n").addEventListener("change", function () { setN(parseInt(this.value, 10)); });
    $("sale-minus").addEventListener("click", function () { setN(state.n - 1); });
    $("sale-plus").addEventListener("click", function () { setN(state.n + 1); });
    $("market-clear").addEventListener("click", function () { market.prices = {}; market.at = 0; keep(STORE_MARKET, market); renderMarket(); render(); });
    document.querySelectorAll("#cook-switch button").forEach(function (b) {
      b.addEventListener("click", function () { setMode(b.dataset.cmode); });
    });
    A.onChange(function () { if (!$("sale-view").hidden) { buildItems(); render(); } });
    setInterval(stamp, 60000);
  }
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
