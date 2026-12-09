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
    { key: "social", title: "Social activities" }
  ];
  const MUST = ["login", "footprints", "water", "neighbors", "fert"];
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
    A.settings.itin = s;
    return s;
  }
  function daily() { return window.PPHome.daily(); }
  function dailyName(id) { const t = window.PPHome.tasks().filter(function (x) { return x[0] === id; })[0]; return t ? t[1] : id; }
  function hiddenDaily(id) { return daily().hidden.indexOf(id) !== -1; }
  function isDone(step) {
    if (step.daily) return daily().done.indexOf(step.daily) !== -1;
    if (step.stamp) return !!st().stamps[step.stamp];
    if (step.item) return A.isDone(step.item);
    return st().done.indexOf(step.id) !== -1;
  }
  function toggle(step) {
    const on = !isDone(step);
    if (step.daily) { const d = daily(); if (on) d.done.push(step.daily); else d.done = d.done.filter(function (x) { return x !== step.daily; }); }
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
    sale: ["Best dish", goDough("sale")], grow: ["What to grow", goDough("grow")],
    cook: ["Cook", goCook("cook")], strength: ["Most strength", goCook("strength")],
    now: ["Catch now", function () { A.showView("now"); }], nb: ["Neighbors", function () { A.showView("neighbors"); }],
    plants: ["Plants", function () { if (window.PPPlants) window.PPPlants.open(); }],
    recipes: ["Recipes", function () { A.openCat("recipes"); }],
    cards: ["Inspo Cards", function () { if (window.PPFurniture) window.PPFurniture.open("cards"); }],
    breed: ["Flower breeding", function () { if (window.PPBreed) window.PPBreed.open(); }],
    beds: ["My beds", function () { if (window.PPBreed) window.PPBreed.openBeds(); }],
    craft: ["Craft list", function () { if (window.PPInspo) window.PPInspo.openList(window.PPInspo.ready()); }]
  };

  // ---------- dishes ----------
  function fam(n) { return n.replace(/ I{1,3}$/, ""); }
  function learned() { return A.learnedRecipes().filter(function (r) { return !r.feast; }); }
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
    const b = bestFx(families), u = bestFx(families, unlearned());
    const better = u && (!b || fxScore(u) > fxScore(b));
    if (b) return { id: id, fx: families, why: why, t: "Cook " + b.r.name, d: fxText(b) + " — " + why, note: better ? betterNote(b, u) : null, go: "cook" };
    if (better) return { id: id, t: "Learn " + u.r.name + " (cook it once)", d: fxText(u) + " — " + why + ". You haven't learned a dish with this effect yet.", go: "recipes" };
    return null;
  }
  // What's in the Cook basket, and the dish from it that sells best.
  function basket() { try { return JSON.parse(localStorage.getItem("pp.cook.v1")) || []; } catch (e) { return []; } }
  // The dish that sells best: from every recipe in the pool, or only those your basket covers (useBasket).
  function bestSell(pool, useBasket) {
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

  // ---------- the steps of each objective ----------
  function dailyStep(id, d, go, when) { return hiddenDaily(id) ? null : { daily: id, t: dailyName(id), d: d || null, go: go || null, when: when || null }; }

  function farmSteps() {
    const out = [];
    const g = window.PPGrow && window.PPGrow.summary();
    if (g && g.plots) {
      const seeds = Object.keys(g.seeds).map(function (k) { return g.seeds[k] + " " + k; });
      out.push({ id: "f-plant", t: seeds.length ? "Plant " + seeds.join(", ") : g.ready ? "Pick your " + g.ready + " ready crops, then plant again" : "No free plots to plant",
        d: (g.ready ? g.ready + " crops ready to pick · " : "") + g.free + " free plots" + (seeds.length ? " · best for your fields today" : ""), go: "grow" });
    } else out.push({ id: "f-plant", t: "Draw your fields in What to grow", d: "Then the plan says what to plant where.", go: "grow" });
    out.push(dailyStep("gather"));
    out.push(dailyStep("meteorite"));
    out.push(cardStep("dig"));
    out.push(dishStep("f-dish", ["Power Spread", "Quick Tilling"], "for farming"));
    out.push(dishStep("f-dish2", ["Mighty Strike"], "for chopping and mining"));
    return out;
  }
  function doughSteps() {
    const out = [], S = window.PPSale;
    if (S && S.market) {
      const m = S.market();
      if (m.stale) out.push({ id: "d-prices", t: "Type today's Greenmarket prices", d: "Then the plan says what's worth selling there.", go: "sale" });
      else {
        const week = S.weekCrops();
        const good = Object.keys(m.prices).filter(function (k) { return !week.length || week.indexOf(k) !== -1; })
          .map(function (k) { return [k, m.prices[k], S.glennPrice(k, 1) || 2]; })
          .filter(function (x) { return x[1] > x[2]; }).sort(function (a, b) { return b[1] - a[1]; });
        out.push(dailyStep("market", good.length ? good.map(function (x) { return x[0] + " " + x[1] + " (vs " + x[2] + " at Glenn's)"; }).join(" · ")
          : "Nothing pays more than Glenn on today's board.", "sale"));
      }
    }
    out.push(dailyStep("deals"));
    out.push(dailyStep("glenn"));
    // The best-selling learned dish; you adjust for what you're missing. Your basket's best is added when you have one.
    const b = bestSell(learned(), false), u = bestSell(unlearned(), false), kb = bestSell(learned(), true);
    const price = function (x) { return (x.est ? "≈ " : "") + x.v; };
    if (b) out.push({ id: "d-dish", t: "Cook and sell " + b.r.name, go: "cook",
      d: "Sells for " + price(b) + " Dough — your best-selling dish" + (kb && kb.r !== b.r ? " · from your basket: " + kb.r.name + " (" + price(kb) + ")" : ""),
      note: u && u.v > b.v ? "★ Better once learned: " + u.r.name + " (sells for " + price(u) + ")" : null });
    else if (u) out.push({ id: "d-dish", t: "Learn " + u.r.name + " (cook it once)", d: "Sells for " + price(u) + " Dough. You haven't learned a dish to sell yet.", go: "recipes" });
    const g = window.PPGrow && window.PPGrow.summary();
    if (g && g.free) out.push({ id: "d-grow", t: "Plant for Dough", d: Object.keys(g.seeds).map(function (k) { return g.seeds[k] + " " + k; }).join(", ") || "See What to grow", go: "grow" });
    return out;
  }
  function collectSteps() {
    const out = [];
    const now = A.catchableNow();
    now.items.slice(0, 6).forEach(function (c) {
      out.push({ item: c, t: "Catch " + c.name, d: (c.location || c.kind || "") + (c.weather && c.weather !== "any" ? " · " + c.weather : ""), go: "now" });
    });
    if (now.items.length > 6) out.push({ id: "c-more", t: "Catch the " + (now.items.length - 6) + " others you can catch now", d: now.items.slice(6, 11).map(function (c) { return c.name; }).join(", ") + (now.items.length > 11 ? "…" : ""), go: "now" });
    // the other half of the day
    const other = now.time === "day" ? "night" : "day";
    const seen = {}; now.items.forEach(function (c) { seen[c.cat + ":" + c.name] = 1; });
    const later = A.catchableNow({ time: other }).items.filter(function (c) { return !seen[c.cat + ":" + c.name]; });
    if (later.length) {
      const at = serverMidnight() + (other === "night" ? 18 : 30) * H;
      out.push({ id: "c-later", when: "later", at: local(at), t: later.length + " more " + (other === "night" ? "at night" : "in the daytime"), d: later.slice(0, 5).map(function (c) { return c.name; }).join(", ") + (later.length > 5 ? "…" : ""), go: "now" });
    }
    out.push(dailyStep("stars", "All day long."));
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
      if (ic.ready) out.push({ id: "c-craft", t: "Craft the " + ic.ready + " piece" + (ic.ready > 1 ? "s" : "") + " whose card you own", d: "Opens your Craft list with them in it.", go: "craft" });
    }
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
    out.push(dishStep("c-dish", ["Angler's Strength"], "for fishing"));
    return out;
  }
  function isletSteps() {
    const out = [dailyStep("anchor"), dailyStep("islets"), cardStep("islet")];
    const lf = bestFx(["Lightfoot"]), lfu = bestFx(["Lightfoot"], unlearned());
    if (lf || lfu) out.push(dishStep("i-dish", ["Lightfoot"], "before you go"));
    else {
      const b = bestRatio(), u = bestRatio(unlearned());
      const note = u && (!b || u.ratio > b.ratio) ? "★ Better once learned: " + u.r.name + " (Strength +" + u.str + ")" : null;
      if (b) out.push({ id: "i-dish", t: "Cook " + b.r.name, d: "Strength +" + b.str + " — the most Strength for your Dough", note: note, go: "strength" });
    }
    return out;
  }
  function socialSteps() {
    const out = [];
    const NB = window.PPNeighbors, data = window.PP_NEIGHBORS;
    const res = NB ? NB.residents() : [];
    const names = {}; learned().forEach(function (r) { names[r.name] = 1; });
    const could = {}; unlearned().forEach(function (r) { could[r.name] = 1; });
    res.forEach(function (n) {
      const can = (n.loved || []).filter(function (g) { return names[g]; });
      const learn = (n.loved || []).filter(function (g) { return could[g]; });
      const note = learn.length ? "★ Also loved, once learned: " + learn.join(", ") : null;
      if (can.length) out.push({ id: "s-gift-" + n.slug, t: "Cook " + can.join(" or ") + " for " + n.name, d: n.name + " loves " + (can.length > 1 ? "them" : "it"), note: note, go: "cook" });
      else if (learn.length) out.push({ id: "s-gift-" + n.slug, t: "Learn " + learn.join(" or ") + " for " + n.name + " (cook it once)", d: n.name + " loves " + (learn.length > 1 ? "them" : "it") + ". You haven't learned a dish they love yet.", go: "recipes" });
    });
    if (NB && NB.birthdays) NB.birthdays().forEach(function (txt, i) { out.push({ id: "s-bday-" + i, t: "🎂 " + txt, d: "Have a gift ready.", go: "nb" }); });
    const reqAt = out.length, reqFor = [];
    // the Journey steps closest to lighting up
    if (NB && data) {
      const near = [];
      res.forEach(function (n) {
        const j = NB.journey(n.slug);
        data.journey.concat(n.own ? [Object.assign({ key: "own" }, n.own)] : []).forEach(function (b) {
          const v = j[b.key] || 0;
          const i = b.steps.findIndex(function (x) { return v < x[0]; });
          if (i < 0) return;
          // Requests come when they come: they get one line, not one per neighbor.
          if (/request/i.test(b.task || b.label || "")) { if (reqFor.indexOf(n.name) < 0) reqFor.push(n.name); return; }
          near.push({ n: n, b: b, i: i, left: b.steps[i][0] - v });
        });
      });
      near.sort(function (a, b) { return a.left - b.left; }).slice(0, 3).forEach(function (x, k) {
        const title = x.b.titles && x.b.titles[x.i];
        out.push({ id: "s-j-" + k, t: (title ? title + ": " : "") + (x.b.task || x.b.label + " {n}").replace("{n}", x.b.steps[x.i][0]).replace("{name}", x.n.name),
          d: x.left + " to go", go: "nb" });
      });
    }
    const rq = cardStep("requests") || { id: "card-requests", t: "Complete your neighbors' requests when they come up", d: "You don't choose when they appear.", go: "nb" };
    if (reqFor.length) rq.d = (rq.d ? rq.d + " " : "") + "Counts toward Glad to Help for " + reqFor.join(", ") + ".";
    out.splice(reqAt, 0, rq);
    STAMPS.forEach(function (s) { if (!st().stamps[s[0]]) out.push({ stamp: s[0], t: "Bazaar Peel Palooza: " + s[1], d: s[2] }); });
    return out;
  }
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
  const BUILD = { farm: farmSteps, dough: doughSteps, collect: collectSteps, islets: isletSteps, social: socialSteps };
  // Daily tasks each objective already covers (so they don't show again under "If you have time").
  const COVERS = { farm: ["gather", "meteorite"], dough: ["market", "deals", "glenn"], collect: ["stars"], islets: ["anchor", "islets"], social: [] };

  // ---------- drawing ----------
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
    li.appendChild(body);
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
    const now = steps.filter(function (s) { return s.when !== "later"; }), later = steps.filter(function (s) { return s.when === "later"; });
    const ul = el("ul", "it-list");
    now.forEach(function (s) { ul.appendChild(stepLi(s)); });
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
    OBJ.forEach(function (o) {
      const i = s.obj.indexOf(o.key);
      const b = el("button", "it-obj" + (i !== -1 ? " on" : ""));
      b.type = "button";
      b.setAttribute("aria-pressed", i !== -1 ? "true" : "false");
      if (i !== -1) b.appendChild(el("span", "it-rank", i === 0 ? "1st" : "2nd"));
      b.appendChild(document.createTextNode(o.title));
      b.addEventListener("click", function () {
        const k = s.obj.indexOf(o.key);
        if (k !== -1) s.obj.splice(k, 1);
        else { if (s.obj.length >= 2) s.obj.shift(); s.obj.push(o.key); }
        A.saveSettings(); render();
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
    if (!A || !window.PPHome || $("view-itin").hidden) return;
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
    const must = MUST.map(function (id) { used[id] = 1; return dailyStep(id, id === "neighbors" && window.PPNeighbors && window.PPNeighbors.residents().length ? "Each resident: a chat and a gift (on Home)." : null); });
    host.appendChild(section("Must-do", must));
    if (!s.obj.length) {
      host.appendChild(el("p", "empty", "Pick an objective above to get your plan for today."));
    } else {
      s.obj.forEach(function (k) { COVERS[k].forEach(function (id) { used[id] = 1; }); });
      const title = function (k) { return OBJ.find(function (x) { return x.key === k; }).title; };
      const first = BUILD[s.obj[0]]().filter(Boolean);
      let second = s.obj[1] ? BUILD[s.obj[1]]().filter(Boolean) : [];
      if (second.length) {
        // One dish for both objectives' effects replaces the two separate dishes.
        first.filter(function (x) { return x.fx; }).forEach(function (d1) {
          second.filter(function (x) { return x.fx; }).forEach(function (d2) {
            if (d1.both || d2.gone) return;
            const c = comboDish(d1.fx, d2.fx);
            if (!c) return;
            d1.both = true; d2.gone = true;
            d1.t = "Cook " + c.r.name; d1.d = c.e1 + " + " + c.e2 + (c.str ? " · Strength +" + c.str : "") + " — " + d1.why + " and " + d2.why; d1.note = null;
            d1.also = title(s.obj[1]);
          });
        });
        // Steps both objectives need stay with the first one, marked; the second adds only what's new.
        const keys = {};
        first.forEach(function (x) { keys[stepKey(x)] = x; });
        second = second.filter(function (x) {
          if (x.gone) return false;
          const f = keys[stepKey(x)];
          if (f) { f.also = title(s.obj[1]); return false; }
          return true;
        });
      }
      const sec1 = section(title(s.obj[0]), first);
      if (sec1) host.appendChild(sec1);
      const sec2 = s.obj[1] ? section(title(s.obj[1]), second) : null;
      if (sec2) host.appendChild(sec2);
    }
    // If you have time: the rest of the daily tasks, and the Bazaar's other activities when Social is picked
    const rest = window.PPHome.tasks().filter(function (t) { return !used[t[0]] && !hiddenDaily(t[0]); })
      .map(function (t) { return { daily: t[0], t: t[1] }; });
    if (s.obj.indexOf("social") !== -1) BAZAAR_MORE.forEach(function (b) { rest.push({ id: "b-" + b[0], t: b[1], d: b[2] }); });
    const left = rest.filter(function (x) { return !isDone(x); }).length;
    if (rest.length) {
      const det = el("details", "it-more");
      det.appendChild(el("summary", null, "If you have time (" + left + ")"));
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
  window.PPItinerary = { render: render };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
