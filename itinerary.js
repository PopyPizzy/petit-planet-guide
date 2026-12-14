// Personalised itinerary ("Plan my day"): pick one or two objectives for the day and get one checklist —
// the must-dos, the steps for your objective with the app's best answer built in, and the rest if you have time.
// Ticks of daily tasks are the same as on Home. Kept in settings.itin = { day, obj, last, done, stamps }.
(function () {
  "use strict";
  let A = null;
  const $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { return A.el(tag, cls, text); }

  const OBJ = [
    { key: "farm", title: "Farming & gathering" }, { key: "dough", title: "Making dough" },
    { key: "collect", title: "Collecting" }, { key: "islets", title: "Exploring islets" },
    { key: "social", title: "Social activities" },
    { key: "season", title: "Season activities", season: true } // only while a season is on
  ];
  // Bazaar Peel Palooza stamp card: done once, then gone for good.
  const STAMPS = [["cafe", "A Cup at Cafe Untamed!", "Chat with Nalo at Cafe Untamed."],
    ["wheel", "Hat-Trick Magic Wheel!", "Spin Civilla's wheel."], ["break", "Take a Break!", null],
    ["soup", "Riffe's Story Soup!", null], ["kiosk", "Prize Kiosk", "Redeem a Prize Kiosk reward."]];
  const BAZAAR_MORE = [["beat", "Beat Boogie", "Aleo's rhythm game against Planet Tenders from everywhere."],
    ["pitch", "Pitch & Profit", "Aleo's auction show: pitch your own treasures for the best price."],
    ["amira", "A round of Amira", "The Bazaar's card game."],
    ["nimue", "If you have Gold flowers: Nimue's Spellbubbles", "Give Nimue Gold Stellar-quality flowers for Spellbubbles."]];

  // ---------- state ----------
  function dayKey() { return window.PPHome ? window.PPHome.dayKey() : new Date().toISOString().slice(0, 10); }
  function st() {
    let s = A.settings.itin;
    if (!s || typeof s !== "object") s = { day: "", obj: [], last: [], done: [], stamps: {} };
    if (!s.stamps) s.stamps = {};
    if (!Array.isArray(s.last)) s.last = [];
    if (s.day !== dayKey()) { if (s.obj && s.obj.length) s.last = s.obj; s.obj = []; s.done = []; s.day = dayKey(); }
    if (!A.seasonNow()) { s.obj = s.obj.filter(function (k) { return k !== "season"; }); s.last = s.last.filter(function (k) { return k !== "season"; }); }
    A.settings.itin = s;
    return s;
  }
  function daily() { return window.PPHome.daily(); }
  function dailyName(id) { const t = window.PPHome.tasks().filter(function (x) { return x[0] === id; })[0]; return t ? t[1] : id; }
  function hiddenDaily(id) { return daily().hidden.indexOf(id) !== -1; }
  function isDone(step) {
    if (step.sub && step.sub.length && step.sub.every(isDone)) return true;
    if (step.daily) return window.PPHome.isDone(step.daily);
    if (step.stamp) return !!st().stamps[step.stamp];
    if (step.item) return A.isDone(step.item);
    return st().done.indexOf(step.id) !== -1;
  }
  function toggle(step) {
    const on = !isDone(step);
    if (step.daily) window.PPHome.setDone(step.daily, on);
    else if (step.stamp) { if (on) st().stamps[step.stamp] = 1; else delete st().stamps[step.stamp]; }
    else if (step.item) { A.setCaught(step.item, on); }
    else { const s = st(); if (on) s.done.push(step.id); else s.done = s.done.filter(function (x) { return x !== step.id; }); }
    A.saveSettings();
    if (window.PPHome.renderDaily) window.PPHome.renderDaily();
    render();
  }

  // ---------- time ----------
  const H = 3600000;
  function serverMidnight() {
    const off = A.serverOffset * H, s = new Date(Date.now() + off);
    return Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()) - off;
  }
  function local(ms) { return new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }

  // ---------- going to the right tool ----------
  function goDough(mode) { return function () { A.showView("dough"); const b = document.querySelector('#dough-switch [data-dmode="' + mode + '"]'); if (b) b.click(); }; }
  function goCook(mode) { return function () { A.showView("cook"); const b = document.querySelector('#cook-switch [data-cmode="' + mode + '"]'); if (b) b.click(); }; }
  const GO = {
    sale: ["Best dish", goDough("sale")], grow: ["Planting › Crops", function () { if (window.PPBreed) window.PPBreed.openCrops(); }],
    cook: ["Cook", goCook("cook")], strength: ["Most strength", goCook("strength")],
    sea: ["Starsea", function () { A.showView("sea"); if (window.PPStarsea) window.PPStarsea.render(); }],
    now: ["Catch now", function () { A.showView("now"); }], nb: ["Neighbors", function () { A.showView("neighbors"); }],
    plants: ["Plants", function () { if (window.PPPlants) window.PPPlants.open(); }],
    recipes: ["Recipes", function () { A.openCat("recipes"); }],
    cards: ["Inspo Cards", function () { if (window.PPFurniture) window.PPFurniture.open("cards"); }],
    breed: ["Flower breeding", function () { if (window.PPBreed) window.PPBreed.open(); }],
    beds: ["My beds", function () { if (window.PPBreed) window.PPBreed.openBeds(); }],
    craft: ["Craft", function () { if (window.PPInspo) window.PPInspo.openCraft("have"); }]
  };

  // ---------- dishes ----------
  function fam(n) { return n.replace(/ I{1,3}$/, ""); }
  function learned() { return A.learnedRecipes().filter(function (r) { return !r.feast && !(A.isHiddenDish && A.isHiddenDish(r)); }); }
  // What the Cook basket can make now (empty when the basket is empty).
  function fromBasket() { return A.cookableNow ? A.cookableNow() : []; }
  // Recipes you could get now but haven't learned yet: shown as "better once learned" when they beat your best.
  function unlearned() { return A.available("recipes").filter(function (r) { return !r.feast && !A.isDone(r); }); }
  function tier(e) { const m = / (I{1,3})$/.exec(e); return m ? m[1].length : 1; }
  function fxScore(b) { return tier(b.eff) * 10000 + (b.str || 0); }
  function fxOf(r) { return (window.PP_DATA.dishFx || {})[r.name] || null; }
  function bestFx(families, pool) {
    let best = null;
    (pool || learned()).forEach(function (r) {
      const fx = fxOf(r);
      if (!fx) return;
      const e = fx[1].filter(function (x) { return families.indexOf(fam(x)) !== -1; })[0];
      if (!e) return;
      const c = { r: r, eff: e, str: fx[0] };
      if (!best || fxScore(c) > fxScore(best)) best = c;
    });
    return best;
  }
  function bestRatio(pool) {
    const S = window.PPSale;
    let best = null;
    if (!S || !S.dishValue) return null;
    (pool || learned()).forEach(function (r) {
      const fx = fxOf(r), dv = S.dishValue(r);
      if (!fx || fx[0] == null || !dv) return;
      const ratio = dv.v > 0 ? fx[0] / dv.v : Infinity;
      if (!best || ratio > best.ratio) best = { r: r, str: fx[0], ratio: ratio };
    });
    return best;
  }
  function fxText(b) { return b.eff + (b.str ? " · Strength +" + b.str : ""); }
  function betterNote(b, u) { return "★ Better once learned: " + u.r.name + " (" + fxText(u) + ")" + (b ? "" : ""); }
  function dishStep(id, families, why) {
    const kb = bestFx(families, fromBasket()), b = kb || bestFx(families), u = bestFx(families, unlearned());
    const better = u && (!b || fxScore(u) > fxScore(b));
    if (b) return { id: id, fx: families, why: why, dish: b.r.name, t: "Cook " + b.r.name, d: fxText(b) + " — " + why + (kb ? " · from your basket" : ""), note: better ? betterNote(b, u) : null, go: "cook" };
    if (better) return { id: id, t: "Learn " + u.r.name + " (cook it once)", d: fxText(u) + " — " + why + ". You haven't learned a recipe with this effect yet.", go: "recipes" };
    return null;
  }
  // What's in the Cook basket, and the dish from it that sells best.
  function basket() { try { return JSON.parse(localStorage.getItem("pp.cook.v1")) || []; } catch (e) { return []; } }
  // The dish that sells best: from every recipe in the pool, or only those your basket covers (useBasket).
  function bestSell(pool, useBasket) {
    if (useBasket && A.cookableNow) {
      if (!window.PPSale) return null;
      const can = {}; fromBasket().forEach(function (r) { can[r.name] = 1; });
      pool = (pool || learned()).filter(function (r) { return can[r.name]; });
      useBasket = false;
      if (!pool.length) return null;
    }
    const pantry = new Set(basket());
    if (!window.PPSale || (useBasket && !pantry.size)) return null;
    const all = !useBasket;
    const P = A.parents || {}, PRO = A.produce || [];
    function have(k) {
      if (all || pantry.has(k)) return true;
      if (k === "Produce") return PRO.some(have);
      return Array.from(pantry).some(function (p) { return (P[p] || []).indexOf(k) !== -1; });
    }
    let best = null;
    (pool || learned()).forEach(function (r) {
      const slots = r.ingredients.map(A.parseSlot);
      if (!slots.length || slots.some(function (s) { return s.unknown || !s.options.some(have); })) return;
      const dv = window.PPSale.dishValue(r);
      if (dv && (!best || dv.v > best.v)) best = { r: r, v: dv.v, est: dv.est };
    });
    return best;
  }

  // ---------- Inspo Cards, by the way you get them ----------
  const CARD_WAYS = {
    dig: [["Logging", "Dig up with shovel", "Chopping/Shaking Trees", "Chopping Trees", "Dirt Mound", "Picking the Corresponding Flowers"],
      "Chop trees, dig and pick flowers: {n} Inspo Card{s} you're missing can drop", null, "cards"],
    shop: [["Loomix Mart", "Glenn's Goods"], "Check Loomix Mart and Glenn's Goods: {n} Inspo Card{s} you're missing are sold there", null, "cards"],
    memo: [["Memo Task Reward"], "Do your memo tasks: {n} Inspo Card{s} you're missing are rewards", null, "cards"],
    islet: [["Islet Exploration", "Neighbor Minigames on Islets"], "Explore islets: {n} Inspo Card{s} you're missing can turn up", null, "cards"],
    requests: [["Neighbor Events", "Neighbor Bond Quest Reward"], "Complete your neighbors' requests when they come up",
      "You don't choose when they appear. {n} Inspo Card{s} you're missing come from them.", "nb"]
  };
  function cardStep(way) {
    const IC = window.PPInspo, w = CARD_WAYS[way];
    if (!IC) return null;
    const n = IC.missing(w[0]);
    if (!n) return null;
    const fill = function (s) { return s && s.replace("{n}", n).replace("{s}", n > 1 ? "s" : ""); };
    return { id: "card-" + way, t: fill(w[1]), d: fill(w[2]), go: w[3] };
  }

  // ---------- Glenn's Goods: what to look for ----------
  function glennText() {
    const g = window.PPHome && window.PPHome.glenn ? window.PPHome.glenn() : { sets: [], wish: [] };
    const parts = g.sets.slice(0, 3).map(function (x) { return x.name + " (" + x.kind + "), " + (x.missing.length === 1 ? "last piece: " : "2 to go: ") + x.missing.join(" and "); });
    if (g.wish.length) parts.push("wishlist: " + g.wish.slice(0, 4).map(function (w) { return w.name; }).join(", ") + (g.wish.length > 4 ? "…" : ""));
    (g.nb || []).forEach(function (x) { parts.push("for " + x.name + ": " + x.missing.slice(0, 3).join(", ") + (x.missing.length > 3 ? "…" : "")); });
    return parts.length ? "Look for " + parts.join(" · ") : null;
  }

  // ---------- the steps of each objective ----------
  function dailyStep(id, d, go, when) { return hiddenDaily(id) ? null : { daily: id, t: dailyName(id), d: d || null, go: go || null, when: when || null }; }

  function farmSteps() {
    const out = [];
    const g = window.PPGrow && window.PPGrow.summary();
    if (g && g.plots) {
      const seeds = Object.keys(g.seeds).map(function (k) { return g.seeds[k] + " " + k; });
      out.push({ id: "f-plant", t: seeds.length ? "Plant " + seeds.join(", ") : g.ready ? "Pick your " + g.ready + " ready crops, then plant again" : "No free plots to plant",
        d: (g.ready ? g.ready + " crops ready to pick · " : "") + g.free + " free plots" + (seeds.length ? " · best for your fields today" : ""), go: "grow" });
    } else out.push({ id: "f-plant", t: "Draw your fields in Planting › Crops", d: "Then the plan says what to plant where.", go: "grow" });
    out.push(cardStep("dig"));
    out.push(dishStep("f-dish", ["Power Spread", "Quick Tilling"], "for farming"));
    out.push(dishStep("f-dish2", ["Mighty Strike"], "for chopping and mining"));
    return out;
  }
  let marketText = null;
  function doughSteps() {
    const out = [], S = window.PPSale;
    marketText = null;
    if (S && S.market) {
      const m = S.market();
      if (m.stale) out.push({ id: "d-prices", t: "Type today's Greenmarket prices", d: "Then the plan says what's worth selling there.", go: "sale" });
      else {
        const week = S.weekCrops();
        const good = Object.keys(m.prices).filter(function (k) { return !week.length || week.indexOf(k) !== -1; })
          .map(function (k) { return [k, m.prices[k], S.glennPrice(k, 1) || 2]; })
          .filter(function (x) { return x[1] > x[2]; }).sort(function (a, b) { return b[1] - a[1]; });
        marketText = good.length ? good.map(function (x) { return x[0] + " " + x[1] + " (vs " + x[2] + " at Glenn's)"; }).join(" · ") : "Nothing pays more than Glenn on today's board.";
      }
    }
    // The best-selling learned dish; you adjust for what you're missing. Your basket's best is added when you have one.
    const b = bestSell(learned(), false), u = bestSell(unlearned(), false), kb = bestSell(learned(), true);
    const price = function (x) { return (x.est ? "≈ " : "") + x.v; };
    const top = kb || b;
    if (top) out.push({ id: "d-dish", dish: top.r.name, t: "Cook and sell " + top.r.name, go: "sale",
      d: "Sells for " + price(top) + " Dough — " + (kb ? "the best from your basket" : "your best-selling dish"),
      note: u && u.v > top.v ? "★ Better once learned: " + u.r.name + " (sells for " + price(u) + ")" : null });
    else if (u) out.push({ id: "d-dish", t: "Learn " + u.r.name + " (cook it once)", d: "Sells for " + price(u) + " Dough. You haven't learned a recipe to sell yet.", go: "recipes" });
    // The best-selling piece your toolbox can craft now.
    // else your best-selling known piece, like the dish above.
    const IC = window.PPInspo, pc = IC && IC.craftableNow ? IC.craftableNow()[0] : null;
    const pk = pc || (IC && IC.known ? IC.known().filter(function (c) { return c.mats.length && !IC.isHiddenCard(c.slug) && IC.sellOf(c); })
      .sort(function (a, b) { return IC.sellOf(b) - IC.sellOf(a); })[0] : null);
    if (pk) out.push({ id: "d-craft", craft: pk.slug, t: "Craft and sell " + pk.name, d: "Sells for " + IC.sellOf(pk) + " Dough — " + (pc ? "the best from your toolbox" : "your best-selling piece"), go: "craft" });
    const g = window.PPGrow && window.PPGrow.summary();
    if (g && g.free) out.push({ id: "d-grow", t: "Plant for Dough", d: Object.keys(g.seeds).map(function (k) { return g.seeds[k] + " " + k; }).join(", ") || "See Planting › Crops", go: "grow" });
    return out;
  }
  function collectSteps() {
    const out = [];
    const now = A.catchableNow();
    if (st().obj.indexOf("islets") !== -1) now.items = now.items.filter(function (c) { return !A.isIslet(c); });
    now.items.slice(0, 6).forEach(function (c) {
      out.push({ item: c, t: "Catch " + c.name, d: (c.location || c.kind || "") + (c.weather && c.weather !== "any" ? " · " + c.weather : ""), go: "now" });
    });
    if (now.items.length > 6) out.push({ id: "c-more", t: "Catch the " + (now.items.length - 6) + " others you can catch now", d: now.items.slice(6, 11).map(function (c) { return c.name; }).join(", ") + (now.items.length > 11 ? "…" : ""), go: "now" });
    // the other half of the day
    const other = now.time === "day" ? "night" : "day";
    const seen = {}; now.items.forEach(function (c) { seen[c.cat + ":" + c.name] = 1; });
    const later = A.catchableNow({ time: other }).items.filter(function (c) { return !seen[c.cat + ":" + c.name] && !(st().obj.indexOf("islets") !== -1 && A.isIslet(c)); });
    if (later.length) {
      const at = serverMidnight() + (other === "night" ? 18 : 30) * H;
      out.push({ id: "c-later", when: "later", at: local(at), t: later.length + " more " + (other === "night" ? "at night" : "in the daytime"), d: later.slice(0, 5).map(function (c) { return c.name; }).join(", ") + (later.length > 5 ? "…" : ""), go: "now" });
    }
    // A recipe you can learn now: from your Cook basket if one fits, else the one that sells best.
    const nr = bestSell(unlearned(), true) || bestSell(unlearned(), false);
    if (nr) out.push({ id: "c-rec", t: "Learn " + nr.r.name + " (cook it once)", d: A.available("recipes").filter(function (r) { return !A.isDone(r); }).length + " recipes you can get are still to learn", go: "recipes" });
    out.push(cardStep("shop"));
    out.push(cardStep("dig"));
    out.push(cardStep("memo"));
    if (A.settings.voyage) out.push(cardStep("islet"));
    out.push(cardStep("requests"));
    if (window.PPInspo) {
      const ic = window.PPInspo.counts();
      const now = window.PPInspo.craftableNow ? window.PPInspo.craftableNow().filter(function (c) { return !window.PPInspo.crafted(c.slug); }).slice(0, 3) : [];
      now.forEach(function (c) { out.push({ id: "c-craft-" + c.slug, craft: c.slug, t: "Craft " + c.name, d: "From your toolbox · not crafted yet", go: "craft" }); });
      if (!now.length && ic.ready) out.push({ id: "c-craft", t: "Craft the " + ic.ready + " piece" + (ic.ready > 1 ? "s" : "") + " whose card you own", d: "Opens your Craft list with them in it.", go: "craft" });
    }
    breedSteps().forEach(function (x) { out.push(x); });
    out.push(dishStep("c-dish", ["Angler's Strength"], "for fishing"));
    return out;
  }
  function breedSteps() {
    const out = [];
    if (window.PPBreed) {
      const bn = window.PPBreed.next();
      if (bn.length) {
        const x = bn[0];
        out.push({ id: "c-breed", t: "Breed " + x.a + " + " + x.b + " " + x.kind, d: "Grows " + x.r + " " + x.kind + ", missing from your Omnidex" + (bn.length > 1 ? " · " + (bn.length - 1) + " more pairs you can breed" : ""), go: "breed" });
      }
      const bb = window.PPBreed.beds();
      bb.forEach(function (b) {
        out.push({ id: "c-bed-" + b.id, t: "Water bed " + b.n + " (" + b.kind + ") and check for buds", d: "Day " + b.day + ". Friends can water it too (up to 4 a day). Log what grew in My beds.", go: "beds" });
      });
      if (!bb.length && bn.length) out.push({ id: "c-water", t: "Water your breeding beds", d: "Friends can water them too (up to 4 a day): each watering raises the chance of a new colour.", go: "breed" });
    }
    return out;
  }
  function isletSteps() {
    const out = [dailyStep("islets")].concat(isletGroups(), [cardStep("islet")]);
    const lf = bestFx(["Lightfoot"]), lfu = bestFx(["Lightfoot"], unlearned());
    if (lf || lfu) out.push(dishStep("i-dish", ["Lightfoot"], "before you go"));
    else {
      const b = bestRatio(), u = bestRatio(unlearned());
      const note = u && (!b || u.ratio > b.ratio) ? "★ Better once learned: " + u.r.name + " (Strength +" + u.str + ")" : null;
      if (b) out.push({ id: "i-dish", t: "Cook " + b.r.name, d: "Strength +" + b.str + " — the most Strength for your Dough", note: note, go: "strength" });
    }
    return out;
  }
  // Seasonal neighbors still to meet twice / bond with before their season ends. In its last 14 days they get
  // their own section at the top of the plan, whatever the objectives; before that they sit in Social.
  function seasonNbSteps() {
    const NB = window.PPNeighbors;
    return (NB && NB.seasonSteps ? NB.seasonSteps() : []).map(function (x) {
      return { id: "s-season-" + x.n.slug, t: x.n.name + ": " + x.needs.join(" and "), urgent: x.daysLeft <= 14,
        d: "Before " + x.z.name + " ends (" + x.daysLeft + " day" + (x.daysLeft === 1 ? "" : "s") + " left), so you can invite " + x.n.name + " later.", go: "nb" };
    });
  }
  function socialSteps() {
    const out = [dailyStep("planets", st().obj.indexOf("farm") !== -1 && A.settings.friends ? "Pick their crops while you're there." : null)]
      .concat(seasonNbSteps().filter(function (x) { return !x.urgent; }));
    const NB = window.PPNeighbors, data = window.PP_NEIGHBORS;
    const res = NB ? NB.residents() : [];
    const names = {}; learned().forEach(function (r) { names[r.name] = 1; });
    const could = {}; unlearned().forEach(function (r) { could[r.name] = 1; });
    res.forEach(function (n) {
      const can = (n.loved || []).filter(function (g) { return names[g]; });
      const learn = (n.loved || []).filter(function (g) { return could[g]; });
      const note = learn.length ? "★ Also loved, once learned: " + learn.join(", ") : null;
      if (can.length) out.push({ id: "s-gift-" + n.slug, dish: can[0], gift: n.slug, t: "Cook " + can.join(" or ") + " for " + n.name, d: n.name + " loves " + (can.length > 1 ? "them" : "it"), note: note, go: "cook" });
      else if (learn.length) out.push({ id: "s-gift-" + n.slug, t: "Learn " + learn.join(" or ") + " for " + n.name + " (cook it once)", d: n.name + " loves " + (learn.length > 1 ? "them" : "it") + ". You haven't learned the recipe of a dish they love yet.", go: "recipes" });
    });
    if (NB && NB.birthdays) NB.birthdays().forEach(function (txt, i) { out.push({ id: "s-bday-" + i, t: "🎂 " + txt, d: "Have a gift ready.", go: "nb" }); });
    const reqAt = out.length, reqFor = [];
    // the Journey steps closest to lighting up
    if (NB && data) {
      const near = [];
      res.forEach(function (n) {
        const j = NB.journey(n.slug), bond = NB.state ? NB.state(n.slug).bond : 8;
        // A neighbor's own mini-game unlocks at Bond 6.
        if (n.own && bond < 6) out.push({ id: "s-b6-" + n.slug, t: "Reach Bond 6 with " + n.name,
          d: "Unlocks their mini-game (" + n.own.label.charAt(0).toLowerCase() + n.own.label.slice(1) + "). Bond " + bond + " now: chats, gifts and requests raise it.", go: "nb" });
        data.journey.concat(n.own && bond >= 6 ? [Object.assign({ key: "own" }, n.own)] : []).forEach(function (b) {
          const v = j[b.key] || 0;
          const i = b.steps.findIndex(function (x) { return v < x[0]; });
          if (i < 0) return;
          // Requests come when they come: they get one line, not one per neighbor.
          if (/request/i.test(b.task || b.label || "")) { if (reqFor.indexOf(n.name) < 0) reqFor.push(n.name); return; }
          near.push({ n: n, b: b, i: i, left: b.steps[i][0] - v });
        });
      });
      near.sort(function (a, b) { return a.left - b.left; }).slice(0, 3).forEach(function (x) {
        const title = x.b.titles && x.b.titles[x.i];
        out.push({ id: "s-j-" + x.n.slug + "-" + x.b.key, t: (title ? title + ": " : "") + (x.b.task || x.b.label + " {n}").replace("{n}", x.b.steps[x.i][0]).replace("{name}", x.n.name),
          d: x.left + " to go", go: "nb" });
      });
    }
    const rq = cardStep("requests") || { id: "card-requests", t: "Complete your neighbors' requests when they come up", d: "You don't choose when they appear.", go: "nb" };
    if (reqFor.length) rq.d = (rq.d ? rq.d + " " : "") + "Counts toward Glad to Help for " + reqFor.join(", ") + ".";
    out.splice(reqAt, 0, rq);
    STAMPS.forEach(function (s) { if (!st().stamps[s[0]]) out.push({ stamp: s[0], t: "Bazaar Peel Palooza: " + s[1], d: s[2] }); });
    return out;
  }
  // ---------- Season activities: the season's creatures, Omnidex rewards, neighbors and events ----------
  function seasonIslets(z) {
    // Groups on the season's islets (they can hold regular creatures too).
    return isletGroups().filter(function (g) { return g.sub && g.sub.some(function (x) { return x.item && x.item.where === z.where; }); });
  }
  function seasonSteps() {
    const z = A.seasonNow();
    if (!z) return [];
    const out = [];
    const today = dayKey();
    (z.events || []).filter(function (e) { return e[1] <= today && (e[2] || e[1]) >= today; }).forEach(function (e, i) {
      out.push({ id: "z-ev-" + i + "-" + e[1], t: e[2] && e[2] !== e[1] ? e[0] : e[0] + " (today)", d: e[2] && e[2] !== e[1] ? "On until " + fmtDay(e[2]) + "." : "Check the in-game event panel." });
    });
    if (z.omni) {
      const c = A.seasonCaught(z), total = z.omni.total || c.total, next = z.omni.rewards.filter(function (r) { return r[0] > c.n; })[0];
      if (next) out.push({ id: "z-omni", t: "Catch " + (next[0] - c.n) + " more " + z.short + " creature" + (next[0] - c.n > 1 ? "s" : "") + " for " + next[1],
        d: z.short + " Omnidex " + c.n + "/" + total + (z.omni.title ? " · all " + total + " before the season ends for the " + z.omni.title + " title" : ""), go: "sea" });
    }
    seasonIslets(z).forEach(function (g) { out.push(g); });
    seasonNbSteps().filter(function (x) { return !x.urgent; }).forEach(function (x) { out.push(x); });
    return out;
  }
  function fmtDay(iso) { return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  function isSeasonStep(y) {
    const z = A.seasonNow();
    if (!z) return false;
    if (y.item) return y.item.where === z.where;
    if (y.sub && y.sub.length) return y.sub.some(function (x) { return x.item && x.item.where === z.where; });
    return /^s-season-/.test(y.id || "");
  }
  // ---------- what two objectives have in common ----------
  function otherGal() { return A.settings.galaxy === "taffeh" ? "Hexia" : "Taffeh"; }
  function journeyStep(n, b) {
    const j = window.PPNeighbors.journey(n.slug), v = j[b.key] || 0;
    const i = b.steps.findIndex(function (x) { return v < x[0]; });
    if (i < 0) return null;
    const title = b.titles && b.titles[i];
    return { left: b.steps[i][0] - v, step: { id: "s-j-" + n.slug + "-" + b.key, t: (title ? title + ": " : "") + (b.task || b.label + " {n}").replace("{n}", b.steps[i][0]).replace("{name}", n.name), d: (b.steps[i][0] - v) + " to go", go: "nb" } };
  }
  // Islet creatures you're missing, grouped by the islets they live on. Islets keep their own time and
  // weather, so your clock doesn't matter. 3 Stellar Anchors a day: the 3 best lines first.
  function isletGroups() {
    const out = [];
    if (!A.settings.voyage) return out;
    const home = A.settings.galaxy === "taffeh" ? ["t31"] : ["h83", "h84"];
    const ZN = { h83: "Hexia", t31: "Taffeh", h84: "Snowfall" }, TY = { bugs: "bug", river: "freshwater fish", salt: "saltwater fish", shore: "shore creature" };
    const groups = {};
    A.catchableNow().items.filter(A.isIslet).forEach(function (c) {
      const l = A.isletsFor(c);
      if (!l.length) return;
      const ty = A.isletType(c), zs = l.map(function (i) { return i.z; }).filter(function (z, k, a) { return a.indexOf(z) === k; });
      const key = l.length === 1 ? "n:" + l[0].n : ty + ":" + l.map(function (i) { return i.n; }).join(",");
      let g = groups[key];
      if (!g) {
        const night = l.every(function (i) { return i.night; });
        let t;
        if (l.length === 1) t = "Go to " + l[0].n + " (" + A.zoneLabel[l[0].z] + (night ? ", night" : "") + ")";
        else if (zs.length === 1) t = ZN[zs[0]] + " " + (night ? "night " : "") + TY[ty] + " islets: " + l.map(function (i) { return i.n.replace(/ Islet$/, ""); }).join(", ");
        else t = TY[ty].charAt(0).toUpperCase() + TY[ty].slice(1) + " islets: " + zs.map(function (z) { return l.filter(function (i) { return i.z === z; }).map(function (i) { return i.n.replace(/ Islet$/, ""); }).join(", ") + " (" + ZN[z] + ")"; }).join(" · ");
        const SEA = window.PPStarsea, comp = l.length === 1 && SEA ? SEA.companionText(l[0].d) : null;
        g = groups[key] = { key: key, home: zs.some(function (z) { return home.indexOf(z) !== -1; }) ? 0 : 1, items: [], t: t, comp: comp };
      }
      g.items.push(c);
    });
    Object.keys(groups).map(function (k) { return groups[k]; })
      .sort(function (a, b) { return (a.home - b.home) || (b.items.length - a.items.length); })
      .forEach(function (g, i) {
        out.push({ id: "x-isl-" + g.key, t: g.t, d: g.items.length + " to catch" + (g.comp ? " · " + g.comp : ""), go: "sea", when: i < 3 ? null : "spare",
          sub: g.items.map(function (c) { return { item: c, t: c.name, d: [c.location, c.time !== "all" ? c.time + " only" : "", c.weather && c.weather !== "any" ? c.weather : ""].filter(Boolean).join(" · ") || null }; }) });
      });
    return out;
  }
  function goodCrops() {
    const S = window.PPSale;
    if (!S || !S.market) return [];
    const m = S.market();
    if (m.stale) return [];
    const week = S.weekCrops();
    return Object.keys(m.prices).filter(function (k) { return !week.length || week.indexOf(k) !== -1; })
      .filter(function (k) { return m.prices[k] > (S.glennPrice(k, 1) || 2); }).sort(function (a, b) { return m.prices[b] - m.prices[a]; });
  }
  const CROSS = {
    "collect+islets": function () { return isletGroups(); },
    // Season activities + another objective: the season's own steps that serve both move up to For both.
    "islets+season": function () { return [{ promote: isSeasonStep }]; },
    "collect+season": function () { return [{ promote: isSeasonStep }]; },
    "season+social": function () { return [{ promote: isSeasonStep }]; },
    "farm+season": function () {
      const z = A.seasonNow(), SEA = window.PPStarsea;
      if (!z || !A.settings.voyage || !SEA || !SEA.zonePlants) return [];
      const miss = SEA.zonePlants(z.zone);
      return miss.length ? [{ id: "x-zplants", t: "Gather " + z.short + " islet plants", d: miss.slice(0, 6).join(", ") + (miss.length > 6 ? "…" : "") + " grow on " + z.short + " islets.", go: "sea" }] : [];
    },
    "dough+farm": function () {
      const c = goodCrops();
      return c.length ? [{ id: "x-crops", t: "Plant " + c.join(", "), d: "They sell above Glenn's price at the Greenmarket today.", go: "grow" }] : [];
    },
    "collect+farm": function () {
      const out = [], PL = window.PPPlants;
      if (PL && PL.missing) {
        const m = ["wild", "mushrooms", "fruit"].reduce(function (a, k) { return a.concat(PL.missing(k)); }, []);
        if (m.length) out.push({ id: "x-gather", t: "Gather the plants missing from your Omnidex", d: m.slice(0, 6).join(", ") + (m.length > 6 ? "…" : ""), go: "plants" });
      }
      return out.concat(breedSteps());
    },
    "collect+dough": function () {
      const u = bestSell(unlearned(), false);
      return u ? [{ id: "c-rec", t: "Learn " + u.r.name + " (cook it once), then sell it", d: "Sells for " + (u.est ? "≈ " : "") + u.v + " Dough.", go: "recipes" }] : [];
    },
    "dough+social": function () {
      const NB = window.PPNeighbors, S = window.PPSale;
      if (!NB || !S || !S.dishValue) return [];
      let best = null;
      NB.residents().forEach(function (n) {
        (n.loved || []).forEach(function (g) {
          const r = learned().filter(function (x) { return x.name === g; })[0], dv = r && S.dishValue(r);
          if (dv && (!best || dv.v > best.v)) best = { n: n, r: r, v: dv.v };
        });
      });
      return best ? [{ id: "s-gift-" + best.n.slug, dish: best.r.name, gift: best.n.slug, t: "Cook " + best.r.name + " for " + best.n.name + ", and extra to sell", d: best.n.name + " loves it, and it sells for " + best.v + " Dough.", go: "cook" }] : [];
    },
    "farm+social": function () {
      const out = [{ id: "x-seeds", t: "Buy seeds from the " + otherGal() + " seed shop", d: "Seeds your own galaxy doesn't sell." }];
      if (A.settings.friends) {
        out.push({ id: "x-fwater", t: "Water your friends' flowerbeds", d: "Each watering raises the chance of a new colour." });
      }
      const NB = window.PPNeighbors;
      if (NB && NB.people) NB.people().forEach(function (x) {
        if (!x.p.met || x.p.bond < 6 || !x.n.own || !/crop|harvest|garden/i.test(x.n.own.label)) return;
        const s = journeyStep(x.n, Object.assign({ key: "own" }, x.n.own));
        if (s) out.push(s.step);
      });
      return out;
    },
    "collect+social": function () {
      const out = [{ promote: function (y) { return y.id === "card-requests"; } }];
      const IC = window.PPInspo;
      if (A.settings.voyage && IC) {
        const n = IC.missing(["Neighbor Minigames on Islets"]);
        if (n) out.push({ id: "x-minigame", t: "Play neighbor minigames on islets", d: n + " Inspo Card" + (n > 1 ? "s" : "") + " you're missing " + (n > 1 ? "are rewards" : "is a reward") + "." });
      }
      const gt = glennText();
      if (gt) out.push({ id: "x-glenn-other", t: "Try Glenn's Goods on other planets", d: gt + ". Each planet sells a different selection; no permission needed." });
      if (A.settings.friends) {
        const og = otherGal(), list = A.catchableNow().items.filter(function (c) { return c.where === og.toLowerCase(); });
        if (list.length) out.push({ id: "x-visit", t: "Ask a " + og + " player if you can visit", d: list.length + " " + og + " creature" + (list.length > 1 ? "s" : "") + " you're missing " + (list.length > 1 ? "are" : "is") + " out now: " + list.slice(0, 5).map(function (c) { return c.name; }).join(", ") + (list.length > 5 ? "…" : ""), go: "now" });
      }
      return out;
    },
    "islets+social": function () {
      const out = [], NB = window.PPNeighbors, data = window.PP_NEIGHBORS;
      if (!NB || !NB.people || !data) return out;
      if (A.settings.voyage) [["hexia", "Hexia", "H83"], ["taffeh", "Taffeh", "T31"]].forEach(function (z) {
        const names = NB.people().filter(function (x) { return !x.p.met && x.n.galaxy === z[0]; }).map(function (x) { return x.n.name; });
        if (names.length) out.push({ id: "x-meet-" + z[0], t: "Land on " + z[1] + " Zone " + z[2] + " islets", d: "You may get a first encounter with " + names.join(", ") + ". Encounter islets show up at random, once." });
      });
      const b = data.journey.filter(function (x) { return x.key === "islet"; })[0];
      if (b) NB.people().filter(function (x) { return x.p.met; }).map(function (x) { return journeyStep(x.n, b); }).filter(Boolean)
        .sort(function (a, c) { return a.left - c.left; }).slice(0, 2).forEach(function (s) { out.push(s.step); });
      return out;
    }
  };
  function stepKey(x) { return x.daily ? "d:" + x.daily : x.stamp ? "s:" + x.stamp : x.item ? "i:" + x.item.cat + ":" + x.item.name : "id:" + x.id; }
  // A learned dish with an effect from each list, the strongest first.
  function comboDish(f1, f2) {
    let best = null;
    learned().forEach(function (r) {
      const fx = fxOf(r);
      if (!fx) return;
      const e1 = fx[1].filter(function (x) { return f1.indexOf(fam(x)) !== -1; })[0];
      const e2 = fx[1].filter(function (x) { return f2.indexOf(fam(x)) !== -1 && x !== e1; })[0];
      if (!e1 || !e2) return;
      const sc = tier(e1) + tier(e2);
      if (!best || sc > best.sc || (sc === best.sc && (fx[0] || 0) > (best.str || 0))) best = { r: r, e1: e1, e2: e2, str: fx[0], sc: sc };
    });
    return best;
  }
  const HOME_CAT = { farm: "farm", social: "social", dough: "dough" };
  const BUILD = { farm: farmSteps, dough: doughSteps, collect: collectSteps, islets: isletSteps, social: socialSteps, season: seasonSteps };

  // ---------- drawing ----------
  function markDone(step) { if (!isDone(step)) toggle(step); else render(); }
  function stepLi(step) {
    const done = isDone(step);
    const li = el("li", "it-step" + (done ? " done" : ""));
    const b = el("button", "it-box", done ? "✓" : "");
    b.type = "button";
    b.setAttribute("aria-pressed", done ? "true" : "false");
    b.setAttribute("aria-label", (done ? "Untick " : "Tick ") + step.t);
    b.addEventListener("click", function () { toggle(step); });
    li.appendChild(b);
    const body = el("span", "it-body");
    body.appendChild(el("span", "it-t", step.t));
    if (step.d) body.appendChild(el("span", "it-d", step.d));
    if (step.also) body.appendChild(el("span", "it-also", "Also for " + step.also));
    if (step.note) body.appendChild(el("span", "it-better", step.note));
    if (step.sub && step.sub.length) { const ul = el("ul", "it-list it-sub"); step.sub.forEach(function (x) { ul.appendChild(stepLi(x)); }); body.appendChild(ul); }
    li.appendChild(body);
    const act = el("span", "it-act");
    if (step.dish && A.cookDish) {
      const r = A.recipeNamed && A.recipeNamed(step.dish);
      // Proficient or better: cook several at once (as many as the basket allows, up to 5).
      const k = A.batchCount ? A.batchCount(step.dish) : 0;
      if (k >= 2) act.appendChild(A.smallBtn("Cook ×" + k, "Cooked " + k + " " + step.dish + " at once: takes their ingredients out of the basket", function () { A.cookMany(step.dish, k); markDone(step); }, "want-cooked want-batch"));
      act.appendChild(A.smallBtn("Cooked", "Cooked one " + step.dish + ": takes its ingredients out of the basket", function () { A.cookDish(step.dish); markDone(step); }, "want-cooked"));
      if (r) act.appendChild(A.smallBtn("✕", "Not this one: suggest the next best", function () { A.hideDish(r); render(); }, "want-x"));
    }
    if (step.craft && window.PPInspo) {
      act.appendChild(A.smallBtn("Crafted", "Crafted one: takes its materials out of the toolbox", function () { window.PPInspo.craftedOne(step.craft); markDone(step); }, "want-cooked"));
      act.appendChild(A.smallBtn("✕", "Not this one: suggest the next", function () { window.PPInspo.hideCard(step.craft); render(); }, "want-x"));
    }
    if (step.gift && window.PPNeighbors && window.PPNeighbors.giftButton) act.appendChild(window.PPNeighbors.giftButton(step.gift, li, render));
    if (act.childNodes.length) body.appendChild(act);
    if (step.nb && window.PPNeighbors && window.PPNeighbors.residents().length) {
      const box = el("div", "it-nb");
      window.PPNeighbors.dailyList(box, function () { render(); });
      body.appendChild(box);
    }
    if (step.go && GO[step.go]) {
      const g = el("button", "it-go", GO[step.go][0] + " ›");
      g.type = "button";
      g.addEventListener("click", GO[step.go][1]);
      li.appendChild(g);
    }
    return li;
  }
  function section(title, steps) {
    steps = steps.filter(Boolean);
    if (!steps.length) return null;
    const box = el("section", "it-sec");
    box.appendChild(el("h3", "section-title", title));
    const now = steps.filter(function (s) { return s.when !== "later" && s.when !== "spare"; }), later = steps.filter(function (s) { return s.when === "later"; });
    const spare = steps.filter(function (s) { return s.when === "spare"; });
    const ul = el("ul", "it-list");
    now.forEach(function (s) { ul.appendChild(stepLi(s)); });
    if (spare.length) {
      const det = el("details", "it-spare");
      det.appendChild(el("summary", null, "If you have anchors left (" + spare.length + ")"));
      const ul3 = el("ul", "it-list");
      spare.forEach(function (s) { ul3.appendChild(stepLi(s)); });
      det.appendChild(ul3);
      const li = el("li", "it-spare-li");
      li.appendChild(det);
      ul.appendChild(li);
    }
    if (later.length) {
      box.appendChild(el("p", "it-when", "Now"));
      box.appendChild(ul);
      box.appendChild(el("p", "it-when", "Later today"));
      const ul2 = el("ul", "it-list");
      later.forEach(function (s) { const s2 = Object.assign({}, s, { d: (s.at ? s.at + " · " : "") + (s.d || "") }); ul2.appendChild(stepLi(s2)); });
      box.appendChild(ul2);
    } else box.appendChild(ul);
    return box;
  }

  function renderObjs() {
    const s = st(), box = $("it-objs");
    box.replaceChildren();
    const z = A.seasonNow();
    OBJ.forEach(function (o) {
      if (o.season && !z) return;
      const i = s.obj.indexOf(o.key);
      const b = el("button", "it-obj" + (i !== -1 ? " on" : "") + (o.season ? " it-obj-season" : ""));
      b.type = "button";
      b.setAttribute("aria-pressed", i !== -1 ? "true" : "false");
      if (i !== -1) b.appendChild(el("span", "it-rank", i === 0 ? "1st" : "2nd"));
      if (o.season) b.appendChild(A.seasonPill(z, o.title)); else b.appendChild(document.createTextNode(o.title));
      b.addEventListener("click", function () {
        const k = s.obj.indexOf(o.key);
        if (k !== -1) s.obj.splice(k, 1);
        else { if (s.obj.length >= 2) s.obj.shift(); s.obj.push(o.key); }
        A.saveSettings(); render(); if (window.PPBubbles) window.PPBubbles.refresh();
      });
      box.appendChild(b);
    });
    const again = $("it-again");
    again.replaceChildren();
    if (!s.obj.length && s.last.length) {
      const b = el("button", "btn small light it-again", "Same as yesterday: " + s.last.map(function (k) { return OBJ.find(function (o) { return o.key === k; }).title; }).join(" + "));
      b.type = "button";
      b.addEventListener("click", function () { s.obj = s.last.slice(); A.saveSettings(); render(); });
      again.appendChild(b);
    }
  }

  function render() {
    if (!A || !window.PPHome) return;
    if ($("view-itin").hidden && !(window.PPBubbles && window.PPBubbles.isOpen("plan"))) { if (window.PPBubbles) window.PPBubbles.refresh(); return; }
    const s = st();
    renderObjs();
    // Greenmarket warning: prices change within the hour
    const warn = $("it-warn");
    warn.replaceChildren();
    if (window.PPSale && window.PPSale.market) {
      const m = window.PPSale.market(), mins = Math.round((m.next - Date.now()) / 60000);
      if (mins > 0 && mins <= 60) warn.appendChild(el("div", "it-warn", "⚠ Greenmarket prices change at " + local(m.next) + " (in " + mins + " min): sell before, or check the new board after."));
    }
    const host = $("it-plan");
    host.replaceChildren();
    const used = {};
    const desc = { glenn: glennText() || null };
    const homeAfter = function () { render(); };
    // Must-do: every ★ task of the Home list, folded on demand (settings.itin.mustFold).
    const md = el("details", "it-sec it-must");
    md.open = !s.mustFold;
    md.addEventListener("toggle", function () { s.mustFold = !md.open; A.saveSettings(); });
    const mi = window.PPHome.mustItems();
    const ml = el("ul", "hd-list td-list");
    window.PPHome.drawTasks(ml, mi, { desc: desc, after: homeAfter });
    const mDone = mi.filter(function (t) { return window.PPHome.isDone(t.id); }).length;
    const ms = el("summary", "section-title", "Must-do");
    ms.insertBefore(A.icon("sparkle"), ms.firstChild);
    ms.appendChild(el("span", "td-count", " " + mDone + "/" + ml.children.length));
    md.appendChild(ms);
    md.appendChild(ml);
    host.appendChild(md);
    const sz = A.seasonNow(), urgentNb = seasonNbSteps().filter(function (x) { return x.urgent; });
    const secS = urgentNb.length ? section("Before " + sz.short + " ends", urgentNb) : null;
    if (secS) { secS.classList.add("it-season"); secS.querySelector(".section-title").replaceChildren(A.seasonPill(sz, "Before " + sz.short + " ends")); host.appendChild(secS); }
    if (!s.obj.length) {
      host.appendChild(el("p", "empty", "Pick an objective above to get your plan for today."));
    } else {
      const title = function (k) { return OBJ.find(function (x) { return x.key === k; }).title; };
      let first = BUILD[s.obj[0]]().filter(Boolean);
      let second = s.obj[1] ? BUILD[s.obj[1]]().filter(Boolean) : [];
      const both = [];
      if (s.obj[1]) {
        // One dish with an effect for each objective replaces the two separate dishes.
        first.filter(function (x) { return x.fx; }).forEach(function (d1) {
          second.filter(function (x) { return x.fx; }).forEach(function (d2) {
            if (d1.gone || d2.gone) return;
            const c = comboDish(d1.fx, d2.fx);
            if (!c) return;
            d1.gone = d2.gone = true;
            both.push({ id: "x-dish", dish: c.r.name, t: "Cook " + c.r.name, d: c.e1 + " + " + c.e2 + (c.str ? " · Strength +" + c.str : "") + " — " + d1.why + " and " + d2.why, go: "cook" });
          });
        });
        // What the two objectives have in common: new steps, or steps taken from either list.
        (CROSS[s.obj.slice().sort().join("+")] || function () { return []; })().filter(Boolean).forEach(function (x) {
          if (!x.promote) { both.push(x); return; }
          first.concat(second).forEach(function (y) {
            if (y.gone || !x.promote(y)) return;
            y.gone = true;
            if (!both.some(function (z) { return stepKey(z) === stepKey(y); })) both.push(y);
          });
        });
        const keys = {};
        both.forEach(function (x) { keys[stepKey(x)] = 1; (x.sub || []).forEach(function (y) { keys[stepKey(y)] = 1; }); });
        first = first.filter(function (x) { return !x.gone && !keys[stepKey(x)]; });
        // Steps both objectives need stay with the first one, marked; the second adds only what's new.
        const firstKeys = {};
        first.forEach(function (x) { firstKeys[stepKey(x)] = x; });
        second = second.filter(function (x) {
          if (x.gone || keys[stepKey(x)]) return false;
          const f = firstKeys[stepKey(x)];
          if (f) { f.also = title(s.obj[1]); return false; }
          return true;
        });
      }
      both.concat(first, second).forEach(function (x) { if (x.daily) used[x.daily] = 1; });
      if (marketText) desc.market = marketText;
      // The objective's own tasks from the Home list come first in its section.
      const withHome = function (k, sec, t) {
        const items = HOME_CAT[k] ? window.PPHome.otherItems(HOME_CAT[k]) : [];
        if (!items.length) return sec;
        const ul = el("ul", "hd-list td-list it-home");
        window.PPHome.drawTasks(ul, items, { desc: desc, after: homeAfter });
        if (!ul.children.length) return sec;
        if (!sec) { sec = el("section", "it-sec"); sec.appendChild(el("h3", "section-title", t)); }
        sec.insertBefore(ul, sec.children[1] || null);
        return sec;
      };
      const sec0 = section("For both", both);
      if (sec0) { sec0.classList.add("it-both"); host.appendChild(sec0); }
      const pillIf = function (k, sec) {
        const z = A.seasonNow(), h = sec && sec.querySelector(".section-title");
        if (k === "season" && z && h) { h.replaceChildren(A.seasonPill(z, title(k))); sec.classList.add("it-season-sec"); }
        return sec;
      };
      const sec1 = pillIf(s.obj[0], withHome(s.obj[0], section(title(s.obj[0]), first), title(s.obj[0])));
      if (sec1) host.appendChild(sec1);
      const sec2 = s.obj[1] ? pillIf(s.obj[1], withHome(s.obj[1], section(title(s.obj[1]), second), title(s.obj[1]))) : null;
      if (sec2) host.appendChild(sec2);
    }
    // If you have time: the rest of the daily tasks, and the Bazaar's other activities when Social is picked
    const rest = [];
    if (s.obj.indexOf("social") !== -1) BAZAAR_MORE.forEach(function (b) { rest.push({ id: "b-" + b[0], t: b[1], d: b[2] }); });
    const picked = s.obj.map(function (k) { return HOME_CAT[k]; });
    const homeRest = [];
    ["farm", "social", "dough"].forEach(function (k) { if (picked.indexOf(k) === -1) window.PPHome.otherItems(k).forEach(function (t) { homeRest.push(t); }); });
    const hl = el("ul", "hd-list td-list");
    window.PPHome.drawTasks(hl, homeRest, { desc: desc, after: homeAfter });
    const left = rest.filter(function (x) { return !isDone(x); }).length + homeRest.filter(function (t) { return !window.PPHome.isDone(t.id); }).length;
    if (rest.length || hl.children.length) {
      const det = el("details", "it-more");
      det.appendChild(el("summary", null, "If you have time (" + left + ")"));
      if (hl.children.length) det.appendChild(hl);
      const ul = el("ul", "it-list");
      rest.forEach(function (x) { ul.appendChild(stepLi(x)); });
      det.appendChild(ul);
      host.appendChild(det);
    }
  }

  function start() {
    A = window.PPApp;
    document.addEventListener("click", function (e) {
      if (e.target.closest('[data-tool="itin"], #hd-plantab')) setTimeout(render, 0);
    });
    A.onChange(function () { render(); });
    render();
  }
  window.PPItinerary = { render: render, go: function (k) { if (GO[k]) GO[k][1](); }, goLabel: function (k) { return GO[k] ? GO[k][0] : ""; }, active: function () { const s = A && A.settings.itin; return !!(s && s.day === dayKey() && s.obj && s.obj.length); },
    objectives: function () { const s = A && A.settings.itin; return s && s.day === dayKey() && s.obj ? s.obj.slice() : []; } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
