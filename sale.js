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
  // Mushrooms: each planet grows one of the three (Profile → Mushroom). Yours sells for 2 at home; the other two for 20,
  // and yours for 20 on another player's planet that grows a different one (Popy, 20 Dec).
  const MUSHROOMS = ["Oyster Mushroom", "Enoki Mushroom", "Shiitake Mushroom"];
  function homeMushroom() { return (A && A.settings.mushroom) || "Oyster Mushroom"; }
  const MARKET_MULT = { 1: 1, 2: 1.5, 3: 2 };                           // blue is a guess
  const MARKET_EST = { 2: true };
  // A recipe slot "(Rare or better)" takes a purple crop; "(Stellar or better)" a Dreamcrown one.
  const NEED_Q = { Rare: 3, Stellar: 4 };
  // Ingredients with a fixed value (Glenn sells Meat, Egg and Milk for 10). A flower counts as 2, like a plain crop:
  // Blissful Floral & Fruit Tea sells for 4 (owner, Dec 2026), i.e. (2 + 2) x 1.1 rounded.
  const FIXED = { Meat: 10, Egg: 10, Milk: 10, Flower: 2 };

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
    MUSHROOMS.forEach(function (m) { items.push({ name: m, type: "forage", price: m === homeMushroom() ? 2 : 20, kinds: [m, "Mushroom", "Produce"] }); });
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
    if (!boughtThisWeek(it.name)) return null;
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
    const r = logRange(hats);                       // sales you logged win over a single typed price
    if (r && r.lo <= r.hi) return { b: Math.round((r.lo + r.hi) / 2 * 1000) / 1000, known: true };
    const t = (A.settings.bonus || {})[hats];
    return t != null ? { b: t, known: true } : { b: 0.10, known: false };
  }
  const HAT_NAME = { 1: "Beginner", 2: "Proficient", 3: "Mastered", 4: "Perfect" };

  // ---------- the options ----------
  function options(it, q, n, pool) {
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
        line: !boughtThisWeek(it.name) ? "Not bought at the Greenmarket this week — Glenn still buys it"
          : market.prices[it.name] ? "Price for this quality not known yet" : "Type today's board price in Today's Greenmarket below" });
    }
    const rawUnit = Math.max(shop.v || 0, mk ? mk.v : 0);
    if (shop.v == null) return out;

    (pool || A.learnedRecipes()).forEach(function (r) {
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

  // What a dish you know is worth if sold, made from the cheapest ingredients that fit (used by Cook → Strength).
  function dishValue(r) {
    if (r.feast) return null;
    const slots = r.ingredients.map(A.parseSlot);
    if (!slots.length || slots.some(function (s) { return s.unknown; })) return null;
    let sum = 0;
    const missing = [];
    slots.forEach(function (s) {
      const sv = slotValue(s);
      if (sv.v == null) missing.push(s.options.join(" / ")); else sum += sv.v;
    });
    const hats = A.qualityOf(r) || 1;
    const bo = bonusOf(hats);
    return { ing: sum, v: Math.round(sum * (1 + bo.b)), est: !bo.known || missing.length > 0, missing: missing };
  }

  // The same, with one slot filled by something you have (at quality q): null if no slot takes it.
  function dishValueWith(r, it, q) {
    if (r.feast) return null;
    const slots = r.ingredients.map(A.parseSlot);
    if (!slots.length || slots.some(function (s) { return s.unknown; })) return null;
    const idx = slots.findIndex(function (s) { return fits(it, q, s); });
    if (idx < 0) return null;
    const own = shopValue(it, q);
    if (own.v == null) return null;
    let sum = own.v;
    const missing = [];
    slots.forEach(function (s, i) {
      if (i === idx) return;
      const sv = slotValue(s);
      if (sv.v == null) missing.push(s.options.join(" / ")); else sum += sv.v;
    });
    const bo = bonusOf(A.qualityOf(r) || 1);
    return { ing: sum, own: own.v, v: Math.round(sum * (1 + bo.b)), est: own.est || !bo.known || missing.length > 0, missing: missing };
  }
  // What a dish made from these ingredients should sell for: parts[i] = { k: basket item, t: colour 0-4 } for slot i
  // (or null: the cheapest thing that fits). Rounded up: the game has no decimals.
  function partValue(slot, part) {
    const it = part && part.k ? byName[part.k.toLowerCase()] : null;
    if (it) {
      let q = it.type === "forage" ? 1 : Math.min(4, (part.t || 0) + 1);
      const purple = it.type === "crop" && q >= 3;
      if (purple && !slot.quality) q = 1;              // a purple crop in a plain slot adds nothing
      const sv = shopValue(it, q);
      if (sv.v != null) return { v: sv.v, p: purple, est: sv.est };
    }
    const sv = slotValue(slot);
    return { v: sv.v, p: !!slot.quality, est: true };
  }
  function estimate(r, parts, hats) {
    if (!r || r.feast) return null;
    const slots = r.ingredients.map(A.parseSlot);
    if (!slots.length || slots.some(function (s) { return s.unknown; })) return null;
    const vs = slots.map(function (s, i) { return partValue(s, (parts || [])[i]); });
    const bo = bonusOf(hats || A.qualityOf(r) || 1);
    const known = vs.every(function (x) { return x.v != null; });
    const sum = vs.reduce(function (a, x) { return a + (x.v || 0); }, 0);
    return { v: vs.map(function (x) { return x.v; }), p: vs.map(function (x) { return x.p; }), sum: sum,
      total: known ? Math.ceil(sum * (1 + bo.b) - 1e-9) : null, est: !bo.known || vs.some(function (x) { return x.est; }) };
  }
  // Save a sale from Sold (Dishes made) in Log a sale.
  function logSale(name, hats, v, p, sold) {
    const log = saleLog().slice();
    log.push({ d: name, h: hats, v: v, p: p, s: sold, t: Date.now() });
    keepLog(log);
    if (!$("view-dough").hidden && mode === "sale") { renderLog(); render(); }
  }
  function qualities(it) { return !it || it.type === "forage" ? [] : it.type === "crop" ? CROP_Q : CREATURE_Q; }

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
    if (A.renderBasketBest) A.renderBasketBest();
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
    // A recipe you haven't learned yet that would do better than everything above.
    const top = opts.filter(function (o) { return o.total != null; })[0];
    const notYet = options(it, state.q, state.n, A.available("recipes").filter(function (r) { return !A.isDone(r); }))
      .filter(function (o) { return o.kind === "cook" && o.total != null; }).sort(function (a, b) { return b.total - a.total; })[0];
    // Your planet grows Oyster: it sells for 2 here but 20 on a planet that grows another mushroom (Popy, 20 Dec).
    if (it.name === homeMushroom())
      list.appendChild(el("li", "better-learn", "★ 20 each on another player's planet that grows " + MUSHROOMS.filter(function (m) { return m !== it.name; }).map(function (m) { return m.replace(" Mushroom", ""); }).join(" or ") + " — " + 20 * state.n + " Dough in all"));
    if (notYet && (!top || notYet.total > top.total))
      list.appendChild(el("li", "better-learn", "★ Better once learned: " + notYet.title + " — " + (notYet.est ? "≈ " : "") + notYet.total + " Dough in all"));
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
  // The Greenmarket buys 3 crops a week; the list changes on Sunday at 6:00 server time (no way to know the next ones).
  function lastWeekReset() {
    const off = A.serverOffset * 3600000;
    const now = Date.now(), s = new Date(now + off);
    const sinceSun = s.getUTCDay();                                     // days since Sunday
    let t = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate() - sinceSun, 6) - off;
    if (t > now) t -= 7 * 86400000;
    return t;
  }
  function weekCrops() {
    const w = market.week;
    if (!w || !w.crops || !w.crops.length || w.at < lastWeekReset()) return [];
    return w.crops;
  }
  function boughtThisWeek(name) { const w = weekCrops(); return !w.length || w.indexOf(name) !== -1; }
  let weekAll = false;   // the 3 crops are known: the others hide until Sunday unless "Show hidden"
  function renderWeek() {
    const fs = $("market-week");
    fs.querySelectorAll("label, .wk-more").forEach(function (l) { l.remove(); });
    const wk = weekCrops(), fold = wk.length >= 3 && !weekAll;
    CROPS.forEach(function (c) {
      if (fold && wk.indexOf(c[0]) === -1) return;
      const lab = el("label");
      const inp = document.createElement("input");
      inp.type = "checkbox"; inp.value = c[0]; inp.checked = wk.indexOf(c[0]) !== -1;
      inp.addEventListener("change", function () {
        let w = weekCrops().slice();
        if (inp.checked) { if (w.indexOf(c[0]) === -1) w.push(c[0]); } else w = w.filter(function (x) { return x !== c[0]; });
        market.week = { crops: w, at: Date.now() };
        keep(STORE_MARKET, market); renderMarket(); render(); changed();
      });
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(c[0]));
      fs.appendChild(lab);
    });
    if (wk.length >= 3) {
      const more = el("button", "wk-more linkish", weekAll ? "Hide the others" : "Show hidden (" + (CROPS.length - wk.length) + ")");
      more.type = "button";
      more.addEventListener("click", function () { weekAll = !weekAll; renderWeek(); });
      fs.appendChild(more);
    }
    $("week-stamp").textContent = wk.length ? "This week: " + wk.join(", ") + "." : "Not ticked yet this week.";
  }
  function renderMarket() {
    renderWeek();
    const g = $("market-grid");
    g.replaceChildren();
    const wk = weekCrops();
    ["mine", "fc", "arrow", "pct", "bought"].forEach(function (k) { if (!market[k]) market[k] = {}; });
    function save(c) {
      market.at = Date.now(); keep(STORE_MARKET, market);
      noteHist(c);
      stamp(); renderAdvice(); renderGmExtra(); render(); changed();
    }
    // signed: the board's Change % can be negative (−50); 0 is a real value there
    function num(c, k, label, title, signed, max) {
      const lab = el("label", "gm-f gm-" + k);
      lab.appendChild(el("span", null, label));
      const inp = document.createElement("input");
      inp.type = signed ? "text" : "number"; inp.inputMode = signed ? "text" : "numeric"; inp.placeholder = "–";
      if (!signed) inp.min = "0";
      if (max) inp.max = String(max);
      inp.setAttribute("aria-label", c + ": " + title);
      if (market[k][c] != null && (signed || max || market[k][c])) inp.value = signed && market[k][c] > 0 ? "+" + market[k][c] : market[k][c];
      inp.addEventListener("change", function () {
        const v = parseInt(inp.value.replace(/[%\s]/g, "").replace("\u2212", "-"), 10);
        if (isNaN(v) || (signed ? v <= -100 : max ? v < 0 : v <= 0)) delete market[k][c]; else market[k][c] = max ? Math.min(v, max) : v;
        if (signed && market[k][c] != null) inp.value = (market[k][c] > 0 ? "+" : "") + market[k][c];
        save(c);
      });
      lab.appendChild(inp);
      return lab;
    }
    CROPS.filter(function (c) { return !wk.length || wk.indexOf(c[0]) !== -1; }).forEach(function (cr) {
      const c = cr[0];
      const row = el("div", "market-row");
      const top = el("div", "gm-top");
      top.appendChild(el("b", null, c));
      const arr = el("div", "gm-arrow");
      arr.setAttribute("role", "group"); arr.setAttribute("aria-label", c + ": price arrow on my planet's board");
      [[1, "↑", "Green up arrow: above normal"], [0, "–", "No arrow: normal"], [-1, "↓", "Red down arrow: below normal"]].forEach(function (a) {
        const b = el("button", "gm-a" + (a[0] > 0 ? " up" : a[0] < 0 ? " down" : ""), a[1]);
        b.type = "button"; b.title = a[2]; b.setAttribute("aria-label", a[2]);
        const on = market.arrow[c] === a[0];
        b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
        b.addEventListener("click", function () {
          if (market.arrow[c] === a[0]) delete market.arrow[c]; else market.arrow[c] = a[0];
          arr.querySelectorAll("button").forEach(function (x, i) { const o = market.arrow[c] === [1, 0, -1][i]; x.classList.toggle("on", o); x.setAttribute("aria-pressed", o ? "true" : "false"); });
          save(c);
        });
        arr.appendChild(b);
      });
      row.appendChild(top);
      const mineL = el("div", "gm-line");
      mineL.appendChild(el("span", "gm-who", "My planet"));
      mineL.appendChild(num(c, "mine", "Price", "My planet's price"));
      mineL.appendChild(num(c, "fc", "Forecast", "My planet's Price Forecast for the next update"));
      const arrL = el("div", "gm-f gm-arr");
      arrL.appendChild(el("span", null, "Arrow"));
      arrL.appendChild(arr);
      mineL.appendChild(arrL);
      row.appendChild(mineL);
      const bestL = el("div", "gm-line");
      bestL.appendChild(el("span", "gm-who", "Best planet"));
      bestL.appendChild(num(c, "prices", "Price", "Best price today on another planet"));
      bestL.appendChild(num(c, "pct", "Change", "Change % shown next to the best price", true));
      bestL.appendChild(num(c, "bought", "Bought /50", "How many that planet has bought (out of 50)", false, CAP));
      row.appendChild(bestL);
      const adv = el("p", "gm-adv"); adv.dataset.crop = c;
      row.appendChild(adv);
      g.appendChild(row);
    });
    renderAdvice();
    stamp();
    renderGmExtra();
  }

  // ---------- Greenmarket history, guesses and what your sales do to your planet's price ----------
  // History (A.settings.gmHist, backed up with everything else): crop -> [{ t: board update (ms), b: best, m: my planet }].
  // Sales (A.settings.gmSales): [{ c: crop, n: how many, t: when, mine: sold at my planet? }].
  // Starting guesses: −1 for every 5 sold, +2 a night. Prices go far beyond the first guess of 9–21 (46 seen, 23 Dec):
  // no ceiling, and the floor only stops the sale maths going to nothing.
  const GM = { min: 1, max: Infinity, drop: 0.2, rec: 2 };
  const CAP = 50;   // a Greenmarket buys at most 50 of each crop (the board's 41/50)
  function gmHist() { if (!A.settings.gmHist) A.settings.gmHist = {}; return A.settings.gmHist; }
  function gmSales() { return A.settings.gmSales || []; }
  function noteHist(crop) {
    const h = gmHist(), t = lastUpdate();
    const list = h[crop] || (h[crop] = []);
    let e = list.find(function (x) { return x.t === t; });
    if (!e) { e = { t: t }; list.push(e); list.sort(function (a, b) { return a.t - b.t; }); }
    if (market.prices[crop]) e.b = market.prices[crop]; else delete e.b;
    if (market.mine[crop]) e.m = market.mine[crop]; else delete e.m;
    if (market.fc && market.fc[crop]) e.f = market.fc[crop]; else delete e.f;
    if (market.arrow && market.arrow[crop] != null) e.a = market.arrow[crop]; else delete e.a;
    if (market.pct && market.pct[crop] != null) e.p = market.pct[crop]; else delete e.p;
    delete e.w;
    if (list.length > 300) list.splice(0, list.length - 300);
    A.saveSettings();
  }
  // Two guesses checked against the next best price you type (same crop, within 2 days):
  // "stays the same" (the price before) and the game's Price Forecast (typed at the update before).
  function accuracy() {
    let n = 0, sum = 0, fn = 0, fsum = 0, fsame = 0;
    const h = gmHist();
    Object.keys(h).forEach(function (crop) {
      const l = h[crop].filter(function (e) { return e.b; });
      for (let i = 1; i < l.length; i++) {
        if (l[i].t - l[i - 1].t > 2 * 86400000) continue;
        n++; sum += Math.abs(l[i].b - l[i - 1].b);
        if (l[i - 1].f) { fn++; fsum += Math.abs(l[i].b - l[i - 1].f); fsame += Math.abs(l[i].b - l[i - 1].b); }
      }
    });
    return n ? { n: n, avg: sum / n, fn: fn, favg: fn ? fsum / fn : null, fsame: fn ? fsame / fn : null } : null;
  }
  // A crop's neutral Greenmarket price (not Glenn's): best price ÷ (1 + Change %), from the latest update that has both;
  // else the best prices typed with no arrow, or else all of them (3 at least).
  function fromPct(b, p) { return Math.round(b / (1 + p / 100)); }
  function normalOf(crop) {
    if (market.prices[crop] && market.pct && market.pct[crop] != null) return { v: fromPct(market.prices[crop], market.pct[crop]), pct: true };
    const l = (gmHist()[crop] || []).filter(function (e) { return e.b; });
    const withPct = l.filter(function (e) { return e.p != null; });
    if (withPct.length) { const e = withPct[withPct.length - 1]; return { v: fromPct(e.b, e.p), pct: true }; }
    const flat = l.filter(function (e) { return e.a === 0; });
    const use = flat.length >= 2 ? flat : l.length >= 3 ? l : null;
    if (!use) return null;
    const v = use.map(function (e) { return e.b; }).sort(function (a, b) { return a - b; });
    const m = v.length >> 1;
    return { v: v.length % 2 ? v[m] : Math.round((v[m - 1] + v[m]) / 2), n: v.length, flat: use === flat };
  }
  // Fresh: rate-up crops harvested this week. The week ends Sunday 6:00; the last board update before it is Saturday 20:00.
  function freshEnd() { return lastWeekReset() + 7 * 86400000; }
  function lastChance() {
    const s = new Date(Date.now() + A.serverOffset * 3600000);
    return s.getUTCDay() === 6 && s.getUTCHours() >= 20 || s.getUTCDay() === 0 && s.getUTCHours() < 6;
  }
  // One line per crop. Best planet: its Change % says above or below the neutral price. My planet: the arrow and the Forecast.
  function adviceOf(c) {
    const best = market.prices[c], fc = (market.fc || {})[c], arrow = (market.arrow || {})[c], mine = (market.mine || {})[c];
    const pct = (market.pct || {})[c], bought = (market.bought || {})[c];
    const N = normalOf(c);
    const room = bought != null ? CAP - bought : null;
    const full = room != null && room <= 0;
    const tail = N ? " Neutral price " + N.v + "." : "";
    if (!best && !mine) return { k: "", t: fc ? "Forecast " + fc + ". Type today's prices to compare." : "" };
    const why = [];
    let k = "";
    // where: the other planet if it pays more and still buys, else my planet
    const useBest = best && !full && (!mine || best > mine);
    const here = useBest ? "on the best planet" : "on your planet";
    const left = useBest && room != null ? " It buys " + room + " more." : "";
    if (lastChance()) return { k: "sell", t: "Sell now " + here + ": this is the last price before Fresh ends (Sunday 6:00)." + left };
    if (useBest && pct != null) { if (pct > 0) { k = "sell"; why.push("+" + pct + "% over neutral"); } else if (pct < 0) { k = "hold"; why.push(pct + "% under neutral"); } }
    if (mine && fc) { if (fc < mine) { if (!useBest) k = "sell"; why.push("your forecast drops to " + fc); } else if (fc > mine) { if (!useBest || !k) k = k || "hold"; why.push("your forecast rises to " + fc); } }
    if (!useBest && arrow === 1 && k !== "hold") { k = "sell"; why.push("green ↑ on your board"); }
    else if (!useBest && arrow === -1 && k !== "sell") { k = "hold"; why.push("red ↓ on your board"); }
    if (!why.length && N) { const p = useBest ? best : mine; if (p >= N.v + 1) { k = "sell"; why.push("above neutral"); } else if (p <= N.v - 1) { k = "hold"; why.push("below neutral"); } }
    const head = k === "sell" ? "Sell now " + here : k === "hold" ? "Hold if you can" : "Normal price " + here;
    return { k: k, t: head + (why.length ? ": " + why.join(", ") + "." : ".") + (full ? " The best planet has bought its 50." : left) + tail };
  }
  function renderAdvice() {
    document.querySelectorAll("#market-grid .gm-adv").forEach(function (p) {
      const a = adviceOf(p.dataset.crop);
      p.textContent = a.t; p.hidden = !a.t;
      p.className = "gm-adv" + (a.k ? " " + a.k : "");
    });
  }
  // Learn from your planet's prices: days with no sale there show the overnight rise, days with sales the drop per crop.
  function learned() {
    const h = gmHist(), sales = gmSales(), recs = [], drops = [];
    Object.keys(h).forEach(function (crop) {
      const l = h[crop].filter(function (e) { return e.m; });
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i], days = (b.t - a.t) / 86400000;
        if (days <= 0 || days > 2) continue;
        const sold = sales.filter(function (x) { return x.c === crop && x.mine && x.t >= a.t && x.t < b.t; }).reduce(function (s, x) { return s + x.n; }, 0);
        if (!sold) { if (a.m < GM.max) recs.push((b.m - a.m) / days); }
        else drops.push({ sold: sold, fall: a.m - b.m, days: days });
      }
    });
    const rec = recs.length >= 3 ? Math.max(0, recs.reduce(function (s, x) { return s + x; }, 0) / recs.length) : null;
    const r = rec == null ? GM.rec : rec;
    const ds = drops.map(function (d) { return Math.max(0, (d.fall + r * d.days) / d.sold); });
    const drop = ds.length >= 3 ? ds.reduce(function (s, x) { return s + x; }, 0) / ds.length : null;
    return { rec: r, drop: drop == null ? GM.drop : drop, recN: recs.length, dropN: ds.length, recOk: rec != null, dropOk: drop != null };
  }
  function renderGmExtra() {
    let box = $("gm-extra");
    if (!box) { box = el("div", "gm-extra"); box.id = "gm-extra"; $("market-grid").after(box); }
    box.replaceChildren();
    const r1 = function (x) { return Math.round(x * 10) / 10; };
    const days = Math.max(0, Math.ceil((freshEnd() - Date.now()) / 86400000));
    box.appendChild(el("p", "hint gm-fresh", "Fresh until Sunday 6:00 (" + (days <= 1 ? "less than a day" : days + " days") + "): this week's crops sell at full price only if harvested this week. " +
      "After that they're Carryover, −50% at the Greenmarket: cook them instead. A crop not on the list: leave it in the ground until a week it's on the list."));
    const acc = accuracy();
    box.appendChild(el("p", "hint", !acc
      ? "At each update (12:00 and 20:00) type the best price, the arrow and the game's Price Forecast: the app checks the forecast against the next real price and learns each crop's normal price."
      : acc.fn
        ? "Game forecast: off by " + r1(acc.favg) + " on average (" + acc.fn + (acc.fn === 1 ? " price" : " prices") + "); \u201cstays the same\u201d: off by " + r1(acc.fsame) + "."
        : "\u201cStays the same\u201d is off by " + r1(acc.avg) + " on average (" + acc.n + (acc.n === 1 ? " price" : " prices") + "). Type the game's forecast too to compare."));
    const L = learned();
    const per = L.drop > 0 ? Math.round(10 / L.drop) / 10 : null;
    box.appendChild(el("p", "hint", "Your sales: −1 for every " + (per == null ? "?" : per) + " sold" + (L.dropOk ? " (learned from " + L.dropN + ")" : " (a guess)") +
      ", +" + (Math.round(L.rec * 10) / 10) + " a night" + (L.recOk ? " (learned from " + L.recN + ")" : " (a guess)") + "."));
    // Log a Greenmarket sale
    const wk = weekCrops();
    const form = el("div", "gm-log");
    form.appendChild(el("b", null, "I sold at the Greenmarket"));
    const crop = document.createElement("select"); crop.setAttribute("aria-label", "Crop");
    (wk.length ? wk : CROPS.map(function (c) { return c[0]; })).forEach(function (n) { crop.appendChild(new Option(n, n)); });
    const num = document.createElement("input"); num.type = "number"; num.min = "1"; num.inputMode = "numeric"; num.placeholder = "How many"; num.setAttribute("aria-label", "How many");
    const at = document.createElement("select"); at.setAttribute("aria-label", "Sold at");
    at.appendChild(new Option("at my planet", "mine")); at.appendChild(new Option("at another planet", "other"));
    const add = el("button", "btn small", "Save"); add.type = "button";
    add.addEventListener("click", function () {
      const n = parseInt(num.value, 10);
      if (isNaN(n) || n <= 0) { num.focus(); return; }
      A.settings.gmSales = gmSales().concat([{ c: crop.value, n: n, t: Date.now(), mine: at.value === "mine" }]).slice(-300);
      A.saveSettings(); renderGmExtra();
    });
    form.appendChild(crop); form.appendChild(num); form.appendChild(at); form.appendChild(add);
    box.appendChild(form);
    const recent = gmSales().slice(-3).reverse();
    if (recent.length) box.appendChild(el("p", "hint", "Last: " + recent.map(function (x) {
      return x.n + " " + x.c + (x.mine ? " at my planet" : " elsewhere") + ", " + new Date(x.t).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" });
    }).join(" · ")));
  }
  // For What to grow: this week's crops, the best prices, the sale maths, and when the week's crops change.
  function marketModel() {
    const L = learned();
    const fc = market.fc || {}, best = Object.assign({}, market.prices);
    Object.keys(fc).forEach(function (c) { if (fc[c]) best[c] = fc[c]; });   // planting: the game's forecast beats today's price
    return { week: weekCrops(), best: best, mult: MARKET_MULT, min: GM.min, max: GM.max, drop: L.drop, rec: L.rec,
      reset: lastWeekReset() + 7 * 86400000 };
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

  // ---------- Log a sale ----------
  // Each entry: { d: dish, h: hats, v: [value of each ingredient], p: [purple or better?], s: sold for, t: when }.
  // Kept in settings so it backs up to Drive with everything else.
  function saleLog() { return A.settings.saleLog || []; }
  function keepLog(log) { A.settings.saleLog = log.slice(-100); A.saveSettings(); }
  function recipeOf(name) { return A.data.recipes.find(function (r) { return r.name === name; }); }
  // A purple crop in a slot that doesn't ask for one seems to add no bonus: keep those out of the bonus maths.
  function purpleInPlain(e) {
    const r = recipeOf(e.d);
    if (!r) return false;
    return r.ingredients.some(function (s, i) { return e.p[i] && !A.parseSlot(s).quality; });
  }
  function sumOf(e) { return e.v.reduce(function (a, b) { return a + b; }, 0); }
  // The bonus range every logged sale at this hat level agrees with (prices are rounded, so each sale gives a range).
  function logRange(hats) {
    let lo = -1, hi = 9, n = 0;
    saleLog().forEach(function (e) {
      const sum = sumOf(e);
      if (e.h !== hats || !sum || purpleInPlain(e)) return;
      lo = Math.max(lo, (e.s - 0.5) / sum - 1);
      hi = Math.min(hi, (e.s + 0.5) / sum - 1);
      n++;
    });
    return n ? { lo: lo, hi: hi, n: n } : null;
  }
  function pct(x) { return (Math.round(x * 1000) / 10) + "%"; }
  function renderLogForm() {
    const sel = $("log-dish");
    const keepName = sel.value;
    sel.replaceChildren();
    A.learnedRecipes().filter(function (r) { return !r.feast && r.ingredients.length; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); })
      .forEach(function (r) { sel.appendChild(new Option(r.name, r.name)); });
    if (keepName) sel.value = keepName;
    if (!sel.value && sel.options.length) sel.selectedIndex = 0;
    renderLogSlots(true);
  }
  function renderLogSlots(resetHats) {
    const r = recipeOf($("log-dish").value);
    const box = $("log-slots");
    box.replaceChildren();
    if (!r) return;
    if (resetHats) $("log-hats").value = String(A.qualityOf(r) || 1);
    r.ingredients.forEach(function (s) {
      const slot = A.parseSlot(s);
      const row = el("div", "log-slot");
      row.appendChild(el("span", null, s));
      const pl = el("label", "log-purple");
      const cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = !!slot.quality;
      pl.appendChild(cb); pl.appendChild(document.createTextNode("Purple+"));
      row.appendChild(pl);
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.inputMode = "numeric"; inp.placeholder = "Dough";
      const sv = slot.unknown ? { v: null } : slotValue(slot);
      if (sv.v != null && !slot.quality) inp.value = sv.v;
      inp.setAttribute("aria-label", "What " + s + " sells for");
      row.appendChild(inp);
      box.appendChild(row);
    });
  }
  function addLog() {
    const r = recipeOf($("log-dish").value);
    if (!r) return;
    const rows = Array.from($("log-slots").children);
    const v = rows.map(function (row) { return parseInt(row.querySelector('input[type="number"]').value, 10); });
    const sold = parseInt($("log-sold").value, 10);
    const bad = v.findIndex(function (x) { return isNaN(x) || x < 0; });
    if (bad !== -1) { const i = rows[bad].querySelector('input[type="number"]'); i.setCustomValidity("Type what it sells for"); i.reportValidity(); i.setCustomValidity(""); return; }
    if (isNaN(sold) || sold <= 0) { $("log-sold").setCustomValidity("Type what the dish sold for"); $("log-sold").reportValidity(); $("log-sold").setCustomValidity(""); return; }
    const log = saleLog().slice();
    log.push({ d: r.name, h: parseInt($("log-hats").value, 10), v: v, p: rows.map(function (row) { return row.querySelector('input[type="checkbox"]').checked; }), s: sold, t: Date.now() });
    keepLog(log);
    $("log-sold").value = "";
    renderLog(); render();
  }
  // What the formula predicts for a logged sale, with the bonus known from 1 hat or from the other sales.
  function check(e) {
    const sum = sumOf(e);
    const b = bonusOf(e.h);
    const pred = Math.round(sum * (1 + b.b));
    return { sum: sum, pred: pred, known: b.known, implied: sum ? e.s / sum - 1 : null };
  }
  function entryText(e) {
    const c = check(e);
    return e.d + " (" + e.h + (e.h > 1 ? " hats" : " hat") + "): " +
      e.v.map(function (x, i) { return x + (e.p[i] ? "P" : ""); }).join(" + ") + " = " + c.sum +
      " → sold " + e.s + " (formula " + c.pred + (c.implied != null ? ", bonus " + pct(c.implied) : "") + ")";
  }
  function renderLog() {
    const list = $("log-list");
    list.replaceChildren();
    const log = saleLog();
    log.slice().reverse().forEach(function (e) {
      const idx = log.indexOf(e);
      const c = check(e);
      const li = el("li");
      const d = el("div");
      const head = el("span"); head.appendChild(el("b", null, e.d)); head.appendChild(document.createTextNode(" · " + e.h + (e.h > 1 ? " hats" : " hat")));
      d.appendChild(head);
      d.appendChild(el("span", null, e.v.map(function (x, i) { return x + (e.p[i] ? " (purple)" : ""); }).join(" + ") + " = " + c.sum + " → sold for " + e.s));
      const fits = c.pred === e.s;
      d.appendChild(el("span", fits ? "ok" : "off",
        fits ? "Fits the formula ✓" :
        "Formula says " + c.pred + (c.implied != null ? " — this sale means a bonus of " + pct(c.implied) : "") +
        (purpleInPlain(e) ? " · purple ingredient in a plain slot" : "")));
      li.appendChild(d);
      const del = el("button", "log-del", "×");
      del.type = "button"; del.setAttribute("aria-label", "Delete this sale");
      del.addEventListener("click", function () { const l = saleLog().slice(); l.splice(idx, 1); keepLog(l); renderLog(); render(); });
      li.appendChild(del);
      list.appendChild(li);
    });
    $("log-copy").hidden = !log.length;
    const parts = [];
    [2, 3, 4].forEach(function (h) {
      const r = logRange(h);
      if (!r) return;
      parts.push(r.lo <= r.hi
        ? HAT_NAME[h] + ": bonus between +" + pct(Math.max(r.lo, 0)) + " and +" + pct(r.hi) + " (" + r.n + (r.n > 1 ? " sales" : " sale") + ") — used in Best sale"
        : HAT_NAME[h] + ": your " + r.n + " sales don't agree on one bonus — check them");
    });
    $("log-summary").textContent = log.length ? (parts.length ? parts.join(". ") + "." : "Log a sale at 2 hats or more to work out that level's bonus.") : "No sales logged yet.";
  }
  function copyLog() {
    const text = "Petit Planet Guide — sale log (P = purple or better)\n" + saleLog().map(entryText).join("\n");
    const done = function () { $("log-copy").textContent = "Copied ✓"; setTimeout(function () { $("log-copy").textContent = "Copy the log"; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { window.prompt("Copy the log:", text); });
    else window.prompt("Copy the log:", text);
  }

  // ---------- Dough maker: Best dish | Best craft (cards.js). What to grow is Planting › Crops (grow.js). ----------
  const STORE_DOUGH = "pp.dough.v1";
  let mode = load(STORE_DOUGH, "sale");
  const listeners = [];
  function changed() { listeners.forEach(function (f) { f(); }); }
  function setMode(m) {
    mode = m === "craft" ? m : "sale";
    keep(STORE_DOUGH, mode);
    document.querySelectorAll("#dough-switch button").forEach(function (b) {
      const on = b.dataset.dmode === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("sale-view").hidden = mode !== "sale";
    $("craft-view").hidden = mode !== "craft";
    buildItems();
    if (mode === "sale") { renderMarket(); renderLogForm(); renderLog(); render(); }
    else if (mode === "craft") { if (window.PPInspo) window.PPInspo.renderBest(); }
    changed();
  }

  // v255: "My basket | One item" and "My toolbox | One material" become one small "From: [my basket ▾]" line.
  // The buttons stay (hidden) and keep doing the work; the menu clicks them and follows them.
  function fromLines() {
    ["sale-src", "bc-src"].forEach(function (id) {
      const seg = $(id);
      if (!seg || seg.dataset.from) return;
      seg.dataset.from = "1";
      const btns = Array.prototype.slice.call(seg.querySelectorAll("button"));
      const lab = document.createElement("label"); lab.className = "src-line";
      lab.appendChild(document.createTextNode("From "));
      const sel = document.createElement("select"); sel.setAttribute("aria-label", seg.getAttribute("aria-label") || "From");
      btns.forEach(function (b, i) { sel.appendChild(new Option(b.textContent.charAt(0).toLowerCase() + b.textContent.slice(1), String(i))); });
      function sync() { const i = btns.findIndex(function (b) { return b.classList.contains("active"); }); if (i >= 0) sel.value = String(i); }
      sel.addEventListener("change", function () { btns[Number(sel.value)].click(); });
      btns.forEach(function (b) { new MutationObserver(sync).observe(b, { attributes: true, attributeFilter: ["class"] }); });
      lab.appendChild(sel);
      seg.hidden = true;
      seg.parentNode.insertBefore(lab, seg);
      sync();
    });
  }

  // ---------- New Greenmarket week: a window on the first open after Sunday 6:00 (once per week) ----------
  // A.settings.gmWeekSeen = the week reset (ms) last shown. Not on a first install, nor before the 3 crops were ever ticked.
  function closeWeekSheet() { const sh = $("gmw-sheet"); if (sh) sh.hidden = true; }
  function weekSheet(force) {
    const reset = lastWeekReset();
    if (!force && ((A.settings.gmWeekSeen || 0) >= reset || !market.week || !(market.week.crops || []).length)) return;
    if (!force && document.querySelector(".ob-welcome")) return;   // the welcome comes first; next open shows this
    A.settings.gmWeekSeen = reset; A.saveSettings();
    const old = market.week && market.week.at < reset ? market.week.crops || [] : [];
    let sh = $("gmw-sheet");
    if (!sh) {
      sh = el("div", "craft-sheet gmw-sheet"); sh.id = "gmw-sheet";
      sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "New Greenmarket week");
      document.body.appendChild(sh);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeWeekSheet(); });
    }
    sh.replaceChildren();
    const head = el("div", "cs-head");
    head.appendChild(el("h2", null, "New Greenmarket week"));
    const x = el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", closeWeekSheet);
    head.appendChild(x);
    sh.appendChild(head);
    const ul = el("ul", "gmw-list");
    ul.appendChild(el("li", null, "The Greenmarket buys 3 new crops since Sunday 6:00. Tick them and type today's prices."));
    if (old.length) ul.appendChild(el("li", null, "Last week's " + old.join(", ") + " harvested before Sunday are now Carryover: −50% at the Greenmarket. Cook them instead."));
    ul.appendChild(el("li", null, "Crops still in the ground stay Fresh: harvest this week's crops, and leave the others in until a week they're on the list."));
    sh.appendChild(ul);
    const row = el("div", "gmw-btns");
    const go = el("button", "btn", "Open Greenmarket"); go.type = "button";
    go.addEventListener("click", function () {
      closeWeekSheet();
      A.showView("dough"); setMode("sale");
      const d = $("sale-market"); if (d) { d.open = true; setTimeout(function () { d.scrollIntoView({ block: "start" }); }, 50); }
    });
    row.appendChild(go);
    const find = el("a", "btn light", "Find prices ↗");
    find.href = "https://gameta.gg/petit-planet/greenmarket/"; find.target = "_blank"; find.rel = "noopener";
    row.appendChild(find);
    sh.appendChild(row);
    sh.hidden = false;
  }

  function start() {
    A = window.PPApp;
    fromLines();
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
    $("market-clear").addEventListener("click", function () { market.prices = {}; market.mine = {}; market.fc = {}; market.arrow = {}; market.pct = {}; market.bought = {}; market.at = 0; keep(STORE_MARKET, market); renderMarket(); render(); });
    document.querySelectorAll("#dough-switch button").forEach(function (b) {
      b.addEventListener("click", function () { setMode(b.dataset.dmode); });
    });
    document.querySelectorAll('[data-view="dough"], [data-go="dough"]').forEach(function (b) {
      b.addEventListener("click", function () { setMode(mode); });
    });
    $("log-dish").addEventListener("change", function () { renderLogSlots(true); });
    $("log-add").addEventListener("click", addLog);
    $("log-copy").addEventListener("click", copyLog);
    A.onChange(function () {
      buildItems();   // also while hidden: a setting (your planet's mushroom) changes prices
      if ($("view-dough").hidden) return;
      if (mode === "sale") { renderLogForm(); renderLog(); render(); }
    });
    setInterval(stamp, 60000);
    setMode(mode);
    setTimeout(weekSheet, 600);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) weekSheet(); });   // left open across Sunday 6:00
    // What to grow (grow.js) works with the same values as Best sale.
    window.PPSale = {
      crops: CROPS, glenn: glenn, options: options, items: function () { return items; }, byName: function (n) { return byName[n.toLowerCase()]; },
      weekCrops: weekCrops, marketModel: marketModel, weekSheet: weekSheet, dishValue: dishValue, shopValue: shopValue, setMode: setMode, estimate: estimate, logSale: logSale,
      mode: function () { return mode; },
      // Greenmarket: typed prices, whether they're older than the last board update, when the next one comes (ms)
      market: function () {
        const off = A.serverOffset * 3600000, now = Date.now(), s = new Date(now + off);
        const day = Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()) - off;
        const next = [day + 12 * 3600000, day + 20 * 3600000, day + 36 * 3600000].filter(function (t) { return t > now; })[0];
        return { prices: Object.assign({}, market.prices), stale: !Object.keys(market.prices).length || market.at < lastUpdate(), next: next };
      },
      glennPrice: glenn, dishValueWith: dishValueWith, qualities: qualities, onChange: function (f) { listeners.push(f); }, el: el, load: load, keep: keep
    };
    document.dispatchEvent(new Event("ppsale-ready"));
  }
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
