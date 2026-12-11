// Home: banner, daily tasks, collections you could finish right now, and your skills with what comes next.
// Level rewards and requirements are read from the owner's in-game skill screens (Dec 2026).
(function () {
  "use strict";
  let A = null;
  const $ = function (id) { return document.getElementById(id); };

  // ---------- data ----------
  // Daily tasks, by their in-game names. They reset at 6:00 server time.
  const DAILY = [
    ["login", "Login Rewards"], ["footprints", "Daily Footprints"], ["stardash", "StarDash deliveries"],
    ["water", "Water and harvest crops"], ["market", "Sell crops at the Greenmarket"], ["neighbors", "Chat with and gift neighbors"],
    ["deals", "Buy the Daily Deals"], ["glenn", "Check Glenn's Goods"], ["event", "Galactic Bazaar event"],
    ["fert", "Make fertilizer"], ["gather", "Gather flowers, fruits, wood and ore"],
    ["meteorite", "Dig up meteorite ore (x3)"], ["seasonal", "Seasonal events"], ["stars", "Catch shooting stars"],
    ["anchor", "Buy a Stellar Anchor"], ["islets", "Visit islets"]
  ];
  // Cooking: what it takes to reach each level, and what that level brings.
  const COOK = {
    2: ["Cook 5 dishes in total", "8 new Simple Dishes · chance of higher-quality dishes"],
    3: ["Learn 7 recipes", "12 new Simple Dishes · Freestyle Cooking", 7],
    4: ["Get 3 dishes to Mastery", "13 new Simple Dishes · chance of a Miracle Feast"],
    5: ["Learn 25 recipes", "Signature Dishes", 25],
    6: ["Cook 200 dishes in total", "11 new Signature Dishes · better chance of higher-quality dishes"],
    7: ["Get 4 dishes to Proficient", "10 new Signature Dishes"],
    8: ["Learn 50 recipes", "Banquet Dishes", 50],
    9: ["Learn 65 recipes", "5 new Banquet Dishes · better chance of a Miracle Feast", 65],
    10: ["Get 8 dishes to Proficient", "Title: Master of the Hearth"]
  };
  // Farming: each level's page has tasks; finishing them gives its rewards and the next level.
  const FARM = {
    1: ["Upgrade the Luca Arbor to Lv. 2", "Strange and Plump crops · Rice and Pepper seeds"],
    2: ["Harvest 20 crops", "Wheat and Tomato seeds at Glenn's · YieldBoost fertilizer"],
    3: ["Harvest 40 crops", "Potato, Carrot and Pineapple seeds · QualityPro fertilizer · mixing 25 → 30"],
    4: ["Harvest 40 crops · Harvest 2 Strange crops", "Melon and Corn seeds · mixing 30 → 35"],
    5: ["Harvest 40 crops · Harvest 2 Plump crops", "Cabbage and Eggplant seeds · FastGro fertilizer · mixing 35 → 40"],
    6: ["Harvest 60 crops", "Dreamcrown crops · Cucumber and Strawberry seeds · mixing 40 → 45"],
    7: ["Harvest 180 crops", "Seeds · fertilizer mixing 45 → 50"],
    8: ["Harvest 180 crops · Harvest 5 Strange crops", "Seeds · fertilizer mixing 50 → 55"],
    9: ["Harvest 250 crops · Fertilize 80 times", "Seeds · fertilizer mixing 55 → 60"],
    10: ["Harvest 300 crops · Fertilize 100 times", "Seeds · fertilizer mixing 60 → 65"],
    11: ["Harvest 10 Strange crops · Harvest 10 Plump crops", "Seeds · fertilizer mixing 65 → 70"],
    12: ["Harvest 350 crops · Harvest 1 Dreamcrown crop", "Radiant Dreamcrown crops · a title · mixing 70 → 75"]
  };
  // Delivery (StarDash): what each level brings, and the completed orders (in total) it takes.
  const DELIVERY = {
    1: "StarDash Helmet and Backpack", 2: "More orders a day", 3: "Higher-paying orders more likely",
    4: "Orders from unknown planets", 5: "Better delivery pay", 6: "Higher-paying orders more often · StarDash Uniform",
    7: "Better delivery pay", 8: "Higher-paying orders more often · Title: The Rain-or-Shine Paragon"
  };
  const DELIVERY_ORDERS = { 2: 4, 3: 10, 4: 16, 5: 25, 6: 34, 7: 46, 8: 58 };
  // Luca Arbor: +5 farm plots at these levels, and new places to catch things.
  const PLOT_UP = [3, 6, 8, 11, 16, 18, 21, 22, 26, 27, 29];
  const AREA_UP = { 1: "Coastal Waters & shore-dwellers", 13: "Highland (Mountain Lake, Waterfall, cliffs)" };
  // Every Luca Arbor level (from the owner's screenshots of a community site, terms checked, no credit needed):
  // [jars of Luca to reach it, what it unlocks, Lucasprouts back, Sea Whistles]. 1,000 Luca in all.
  // Sea Whistles come from the Planet Growth Rewards event. "hexia|taffeh" = the name differs by galaxy.
  const LUCA = {
    1: [0, "Beach · Luca Fruit slot"], 2: [20, "Farming", 10, 1], 3: [20, "+5 farm plots", 10], 4: [20, "Luca: Starlined Meadows|Luca: Starbloom Meadows", 10],
    5: [35, "Weather", 50], 6: [20, "+5 farm plots", 10], 7: [20, "Luca: Dragonstone Reef · Luca Fruit slot", 10, 1], 8: [20, "+5 farm plots", 10],
    9: [20, "Dirt Mounds to dig up", 10], 10: [35, "Luca: Pinecone Constellations · Luca Fruit slot", 50, 1], 11: [20, "+5 farm plots", 10],
    12: [20, "Luca Fruit slot", 10], 13: [20, "Mountain area (Mountain Lake, Waterfall, cliffs)", 10], 14: [20, "Hexian Flower Trees|Taffean Flower Trees", 10],
    15: [40, "Luca: Cherry Blossom Beaches", 50, 1], 16: [20, "+5 farm plots", 10], 17: [20, "+1 Neighbor space", 10], 18: [20, "+5 farm plots", 10],
    19: [20, "Luca Fruit slot", 10], 20: [40, "Luca: Starbloom Meadows|Luca: Starlined Meadows", 50, 2], 21: [20, "+5 farm plots", 10], 22: [20, "+5 farm plots", 10],
    23: [20, "Meteor showers", 10], 24: [20, "+1 Neighbor space", 10], 25: [40, "Luca: Morning Glory Meadows", 50, 2], 26: [20, "+5 farm plots", 10],
    27: [20, "+5 farm plots", 10], 28: [20, "+1 Neighbor space", 10], 29: [20, "+5 farm plots", 10], 30: [50, "Luca Fruit slot", 50, 2],
    31: [25, "+1 Neighbor space", 20], 32: [25, "Lucasprout gift", 20], 33: [25, "Luca Fruit slot", 20], 34: [25, "Lucasprout gift", 20],
    35: [50, "Luca Fruit slot", 50], 36: [25, "Lucasprout gift", 20], 37: [25, "Luca Fruit slot", 20], 38: [25, "Lucasprout gift", 20],
    39: [25, "Luca Fruit slot", 20], 40: [50, "Title: Planet Homesteader", 60]
  };
  function jarsFor(l) { return LUCA[l] ? LUCA[l][0] : null; }
  function lucaUnlock(l) {
    const u = LUCA[l]; if (!u) return "";
    const tx = /\|/.test(u[1]) ? u[1].split("|")[A.settings.galaxy === "taffeh" ? 1 : 0] : u[1];
    const back = [u[2] ? u[2] + " Lucasprouts" : "", u[3] ? u[3] + " Sea Whistle" + (u[3] > 1 ? "s" : "") + " (Planet Growth event)" : ""].filter(Boolean);
    return tx + (back.length ? " · " + back.join(" · ") : "");
  }
  const MEMO = { 20: "", 21: "Luca: Starbloom Meadows" };
  // Neighbors who can live on your planet: 5, +1 at Luca Arbor Lv. 17, 24, 28 and 31.
  function residentSpaces(l) { return 5 + [17, 24, 28, 31].filter(function (x) { return x <= l; }).length; }
  function plotsAt(l) { return l < 2 ? 0 : 35 + 5 * PLOT_UP.filter(function (x) { return x <= l; }).length; }

  function el(tag, cls, text) { return A.el(tag, cls, text); }

  // Skill badges: the game-style pastry badges (planet: the Luca Arbor planet).
  // Skills: the game's skill portraits, with a ribbon drawn in the skill's colour that shows your level.
  const BADGE = { planet: "icons/nav-planet.png", chef: "icons/portrait-skill-cooking.webp", farming: "icons/portrait-skill-farming.webp",
    delivery: "icons/portrait-skill-delivery.webp", deco: "icons/portrait-skill-decorating.webp" };

  // ---------- banner ----------
  function renderBanner() {
    const s = A.settings, box = $("home-banner");
    box.replaceChildren();
    const av = el("span", "hb-avatar");
    const a = A.avatarSrc(s.avatar || "character");
    const img = el("img"); img.src = a.src; img.alt = ""; if (a.contain) img.classList.add("contain");
    av.appendChild(img);
    box.appendChild(av);
    const text = el("span", "hb-text");
    // Your name big; your planet underneath.
    text.appendChild(el("span", "hb-planet", s.name || "Traveler"));
    text.appendChild(el("span", "hb-sub", (s.planetName ? s.planetName + " · " : "") + (s.galaxy === "taffeh" ? "Taffeh" : "Hexia") +
      " · Luca Arbor Lv. " + s.luca));
    if (!s.planetName || !s.name) text.appendChild(el("span", "hb-hint", !s.name ? "Tap to add your name" : "Tap to name your planet"));
    box.appendChild(text);
    // the galaxy badge, inverted: light disc, glyph in the galaxy colour (the glyph png is used as a mask)
    const g = el("span", "hb-galaxy");
    g.setAttribute("role", "img"); g.setAttribute("aria-label", s.galaxy === "taffeh" ? "Taffeh" : "Hexia");
    const gi = el("span", "hb-galaxy-glyph");
    gi.style.setProperty("--glyph", "url(icons/galaxy-" + (s.galaxy === "taffeh" ? "taffeh" : "hexia") + ".png)");
    g.appendChild(gi);
    box.appendChild(g);
  }

  // ---------- daily tasks ----------
  function dayKey() {
    const t = new Date(Date.now() + (A.serverOffset - 6) * 3600000);   // the game day starts at 6:00 server time
    return t.toISOString().slice(0, 10);
  }
  function daily() {
    let d = A.settings.daily;
    if (!d || typeof d !== "object") d = { day: "", done: [], hidden: [], off: false };
    if (!Array.isArray(d.done)) d.done = [];
    if (!Array.isArray(d.hidden)) d.hidden = [];
    if (d.day !== dayKey()) { d.day = dayKey(); d.done = []; }
    A.settings.daily = d;
    return d;
  }
  let editing = false, showTicked = false, nbOpen = false;
  function saveDaily() { A.saveSettings(); renderDaily(); }
  function renderDaily() {
    const d = daily(), box = $("home-daily");
    box.hidden = !!d.off;
    if ($("hd-plantab")) $("hd-plantab").hidden = !!d.off;
    box.replaceChildren();
    if (d.off) return;
    const left = DAILY.filter(function (t) { return d.hidden.indexOf(t[0]) === -1; });
    const isDone = function (t) { return d.done.indexOf(t[0]) !== -1; };
    const n = left.filter(isDone).length;
    // Ticked tasks leave the list (unless you ask to see them, to untick one).
    const shown = editing ? DAILY : left.filter(function (t) { return showTicked || !isDone(t); });
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Daily tasks"));
    head.appendChild(el("span", "count", n + "/" + left.length));
    const ed = el("button", "hd-edit", editing ? "Done" : "Edit");
    ed.type = "button";
    ed.addEventListener("click", function () { editing = !editing; renderDaily(); });
    head.appendChild(ed);
    box.appendChild(head);
    if (!shown.length) box.appendChild(el("p", "hd-alldone", "All done for today ✦"));
    const ul = el("ul", "hd-list");
    shown.forEach(function (t) {
      const li = el("li");
      const hidden = d.hidden.indexOf(t[0]) !== -1, done = isDone(t);
      const b = el("button", "hd-task" + (done && !editing ? " done" : "") + (hidden ? " off" : ""));
      b.type = "button";
      if (editing) {
        b.setAttribute("aria-pressed", hidden ? "false" : "true");
        b.appendChild(el("span", "hd-box", hidden ? "–" : "👁"));
        b.appendChild(el("span", null, t[1]));
        b.addEventListener("click", function () {
          if (hidden) d.hidden = d.hidden.filter(function (x) { return x !== t[0]; }); else d.hidden.push(t[0]);
          saveDaily();
        });
      } else if (t[0] === "neighbors" && window.PPNeighbors && window.PPNeighbors.residents().length) {
        b.setAttribute("aria-expanded", nbOpen ? "true" : "false");
        b.appendChild(el("span", "hd-box", done ? "✓" : ""));
        b.appendChild(el("span", null, t[1]));
        b.appendChild(el("span", "hd-chev", nbOpen ? "▴" : "▾"));
        b.addEventListener("click", function () { nbOpen = !nbOpen; renderDaily(); });
        if (nbOpen) {
          const sub = el("div", "hd-nb");
          window.PPNeighbors.dailyList(sub, function (all) {
            const has = d.done.indexOf("neighbors") !== -1;
            if (all && !has) { d.done.push("neighbors"); nbOpen = false; }
            if (!all && has) d.done = d.done.filter(function (x) { return x !== "neighbors"; });
            saveDaily();
          });
          li.appendChild(b);
          li.appendChild(sub);
          ul.appendChild(li);
          return;
        }
      } else {
        b.setAttribute("aria-pressed", done ? "true" : "false");
        b.appendChild(el("span", "hd-box", done ? "✓" : ""));
        b.appendChild(el("span", null, t[1]));
        b.addEventListener("click", function () {
          if (done) d.done = d.done.filter(function (x) { return x !== t[0]; }); else d.done.push(t[0]);
          if (!done) { li.classList.add("leaving"); setTimeout(saveDaily, showTicked ? 0 : 260); } else saveDaily();
        });
      }
      li.appendChild(b);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    if (editing) {
      const p = el("p", "hint", "Tap a task to hide it or bring it back. ");
      const off = el("button", "linkish", "Hide the whole list");
      off.type = "button";
      off.addEventListener("click", function () { d.off = true; editing = false; saveDaily(); syncDailySetting(); });
      p.appendChild(off);
      p.appendChild(document.createTextNode(" (turn it back on in My planet)."));
      box.appendChild(p);
    } else {
      const p = el("p", "hint", "Clears at 6:00 server time.");
      if (n) {
        const sh = el("button", "linkish", showTicked ? "Hide ticked" : "Show ticked (" + n + ")");
        sh.type = "button";
        sh.addEventListener("click", function () { showTicked = !showTicked; renderDaily(); });
        p.appendChild(document.createTextNode(" "));
        p.appendChild(sh);
      }
      box.appendChild(p);
    }
  }
  function syncDailySetting() { const c = $("set-daily"); if (c) c.checked = !daily().off; }

  // ---------- collections you could finish right now ----------
  // Season and time start on the real ones; the weather is the one picked in Catch now (shared both ways).
  const SEASONS = ["spring", "summer", "autumn", "winter"], TIMES = ["day", "night"], WEATHERS = ["clear", "rainy", "snowy"];
  const LABEL = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter", day: "Day", night: "Night",
    clear: "Clear", rainy: "Rain", snowy: "Snow" };
  let pick = { season: null, time: null };
  function chip(kind, value, list, onTap) {
    const b = el("button", "hf-chip c-" + value);
    b.type = "button";
    b.appendChild(A.icon(value));
    b.setAttribute("aria-label", kind + ": " + LABEL[value] + ". Tap to change.");
    b.title = LABEL[value];
    b.addEventListener("click", function () { onTap(list[(list.indexOf(value) + 1) % list.length]); });
    return b;
  }
  // ---------- Glenn's Goods: wishlist pieces, and sets 1 or 2 short, that Glenn sells ----------
  // Clothes say where they're sold; furniture that isn't crafted is Glenn's, except the gacha-only sets.
  const GACHA_FURN = { floradise: 1, "sprouting-star": 1 };
  function glenn() {
    const D = window.PP_DATA || {}, S = A.settings, sets = [], wish = [];
    function scan(kind, data, own, wl, sold, setSlugs) {
      if (!data || !data.pieces) return;
      const by = {};
      data.pieces.forEach(function (p) { by[p[0]] = p; });
      Object.keys(data.sets || {}).forEach(function (k) {
        const slugs = setSlugs(data.sets[k]).filter(function (s) { return by[s]; });
        const miss = slugs.filter(function (s) { return !own[s]; });
        if (!miss.length || miss.length > 2 || miss.length === slugs.length) return;
        if (!miss.every(function (s) { return sold(by[s]); })) return;
        sets.push({ kind: kind, name: data.sets[k][0], missing: miss.map(function (s) { return by[s][1]; }) });
      });
      Object.keys(wl).forEach(function (s) { if (wl[s] && by[s] && !own[s] && sold(by[s])) wish.push({ kind: kind, name: by[s][1] }); });
    }
    scan("clothes", D.wardrobe, S.wardrobe || {}, S.wish || {}, function (p) { return p[6] === "Glenn's Goods"; }, function (s) { return s[2] || []; });
    scan("furniture", D.furniture, S.furniture || {}, S.fwish || {}, function (p) { return !p[6] && !GACHA_FURN[p[7]]; }, function (s) { return s[1] || []; });
    sets.sort(function (a, b) { return a.missing.length - b.missing.length; });
    const nb = window.PPWardrobe && window.PPWardrobe.nbGlenn ? window.PPWardrobe.nbGlenn() : [];
    return { sets: sets, wish: wish, nb: nb };
  }
  function renderFinish() {
    const box = $("home-finish");
    box.replaceChildren();
    box.hidden = false;
    const realS = A.realSeason(), realT = A.autoTime();
    const now = A.catchableNow({ season: pick.season || realS, time: pick.time || realT });
    const last = [], two = {};
    now.items.forEach(function (it) {
      const s = A.setOf(it);
      if (!s) return;
      const m = A.setState(s).missing;
      if (m.length === 1) last.push({ it: it, set: s });
      else if (m.length === 2) { (two[s.name] = two[s.name] || { set: s, out: [] }).out.push(it); }
    });
    const twos = Object.keys(two).map(function (k) { return two[k]; });
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Finish a collection"));
    const chips = el("div", "hf-chips");
    chips.appendChild(chip("Season", now.season, SEASONS, function (v) { pick.season = v === realS ? null : v; renderFinish(); }));
    chips.appendChild(chip("Time", now.time, TIMES, function (v) { pick.time = v === realT ? null : v; renderFinish(); }));
    chips.appendChild(chip("Weather", now.weather, WEATHERS, function (v) { A.setNowWeather(v); renderFinish(); }));
    if (pick.season || pick.time) {
      const back = el("button", "hf-reset", "↺ now");
      back.type = "button";
      back.setAttribute("aria-label", "Back to the real season and time");
      back.addEventListener("click", function () { pick = { season: null, time: null }; renderFinish(); });
      chips.appendChild(back);
    }
    head.appendChild(chips);
    box.appendChild(head);
    if (!last.length && !twos.length) {
      box.appendChild(el("p", "hint", "Nothing out then would finish a collection. Tap the badges to try another season, time or weather."));
    } else {
      const ul = el("ul", "hf-list");
      last.forEach(function (x) {
        const li = el("li", "hf-last");
        li.appendChild(A.icon("sparkle"));
        li.appendChild(el("b", null, x.it.name));
        li.appendChild(el("span", "hf-set", "completes " + x.set.name));
        ul.appendChild(li);
      });
      twos.forEach(function (x) {
        const li = el("li", "hf-two");
        li.appendChild(el("b", null, "2 to go — "));
        li.appendChild(el("span", null, x.set.name + ": " + x.out.map(function (i) { return i.name; }).join(" and ") +
          (x.out.length === 2 ? " (both out)" : " is out")));
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    const g = glenn();
    if (g.sets.length || g.wish.length || g.nb.length) {
      box.appendChild(el("p", "hf-sub", "At Glenn's Goods (yours, or try other planets: each sells a different selection)"));
      const ul = el("ul", "hf-list");
      g.sets.slice(0, 6).forEach(function (x) {
        const li = el("li", x.missing.length === 1 ? "hf-last" : "hf-two");
        if (x.missing.length === 1) li.appendChild(A.icon("sparkle"));
        li.appendChild(el("b", null, x.missing.length === 1 ? x.missing[0] : "2 to go — "));
        li.appendChild(el("span", x.missing.length === 1 ? "hf-set" : null, (x.missing.length === 1 ? "completes " : "") + x.name + " (" + x.kind + ")" + (x.missing.length === 2 ? ": " + x.missing.join(" and ") : "")));
        ul.appendChild(li);
      });
      if (g.wish.length) ul.appendChild(el("li", "hf-two", "Wishlist: " + g.wish.slice(0, 6).map(function (w) { return w.name; }).join(", ") + (g.wish.length > 6 ? "…" : "")));
      g.nb.forEach(function (x) { ul.appendChild(el("li", "hf-two", "For " + x.name + " (doesn't have them): " + x.missing.slice(0, 5).join(", ") + (x.missing.length > 5 ? "…" : ""))); });
      box.appendChild(ul);
    }
    const go = el("button", "btn small", "Open Catch now");
    go.type = "button";
    go.addEventListener("click", function () { A.showView("now"); });
    const row = el("div", "hf-actions");
    row.appendChild(go);
    const tr = document.getElementById("trade-home");
    if (tr) { const c = tr.cloneNode(true); c.id = "trade-finish"; c.hidden = false; c.classList.add("in-finish"); row.appendChild(c); tr.hidden = true; }
    box.appendChild(row);
  }

  // ---------- skills ----------
  function card(kind, key, name, lv, needs, reward) {
    const c = el("div", "sk-card k-" + kind);
    const top = el("div", "sk-top");
    const pic = el("img", "sk-emblem"); pic.src = BADGE[kind]; pic.alt = "";
    if (kind === "planet") top.appendChild(pic);
    else {
      const pw = el("span", "sk-portrait");
      pw.appendChild(pic);
      pw.appendChild(el("span", "sk-ribbon", "Lv. " + lv));
      top.appendChild(pw);
    }
    const id = el("div", "sk-id");
    const nm = el("span", "sk-name", name);
    nm.appendChild(el("span", "sk-lv", "Lv. " + lv));
    id.appendChild(nm);
    const step = el("div", "sk-step");
    const r = A.levelRange[key];
    [[-1, "−", "down"], [1, "+", "up"]].forEach(function (s) {
      const b = el("button", null, s[1]);
      b.type = "button";
      b.setAttribute("aria-label", name + " level " + s[2]);
      b.disabled = s[0] < 0 ? lv <= r[0] : lv >= r[1];
      b.addEventListener("click", function () { A.stepLevel(key, s[0]); });
      step.appendChild(b);
    });
    id.appendChild(step);
    top.appendChild(id);
    c.appendChild(top);
    if (!needs) { c.appendChild(el("p", "sk-max", "Top level reached ✦")); return c; }
    c.appendChild(el("span", "sk-label", "Next lvl"));
    const ul = el("ul", "sk-needs");
    needs.forEach(function (n) {
      const li = el("li", n[1] ? "maybe" : null, n[0]);
      ul.appendChild(li);
    });
    c.appendChild(ul);
    if (reward) c.appendChild(el("p", "sk-reward", reward));
    return c;
  }
  function renderSkills() {
    const s = A.settings, box = $("home-skills");
    box.replaceChildren();
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Skills & levels"));
    box.appendChild(head);
    const grid = el("div", "sk-grid");

    // Planet (Luca Arbor)
    const L = s.luca, L1 = L + 1;
    let pn = null, pr = "";
    if (L < A.levelRange.luca[1]) {
      const jars = jarsFor(L1);
      pn = [[jars ? jars + " Jars of Luca" : "Jars of Luca (amount as the game shows)"]];
      if (MEMO[L1] !== undefined) pn.push([MEMO[L1] ? "Memo task: " + MEMO[L1] : "Finish a Memo task", false]);
      pr = "Lv. " + L1 + ": " + lucaUnlock(L1);
    }
    grid.appendChild(card("planet", "luca", "Planet", L, pn, pr));

    // Cooking
    const C = s.chef, cn = COOK[C + 1];
    const learned = A.learnedRecipes().length;
    grid.appendChild(card("chef", "chef", "Cooking", C,
      cn ? [[cn[0] + (cn[2] ? " (" + Math.min(learned, cn[2]) + "/" + cn[2] + ")" : "")]] : null,
      cn ? "Lv. " + (C + 1) + ": " + cn[1] : ""));

    // Farming
    const F = s.farming, fp = FARM[F];
    grid.appendChild(card("farming", "farming", "Farming", F,
      fp ? fp[0].split(" · ").map(function (t) { return [t]; }) : null,
      fp ? "Then: " + fp[1] : ""));

    // Decorating: levels come with the total of vignettes set up (only some totals are known)
    const VG = window.PPVignettes, D = s.deco || 1, dl = VG && VG.levels(), dn = dl && dl[D + 1];
    if (VG) {
      const need = VG.need()[D + 1], have = VG.count();
      const dc = card("deco", "deco", "Decorating", D,
        dn ? [[need ? "Set up " + need + " vignettes in total (" + Math.min(have, need) + "/" + need + ")" : "Set up more vignettes (" + have + " so far)"]] : null,
        dn ? "Lv. " + (D + 1) + ": " + dn[1] : "");
      grid.appendChild(dc);
    }

    // Delivery
    const V = s.delivery || 1, vn = DELIVERY[V + 1];
    grid.appendChild(card("delivery", "delivery", "Delivery", V,
      vn ? [["Complete " + DELIVERY_ORDERS[V + 1] + " orders in total"]] : null,
      vn ? "Lv. " + (V + 1) + ": " + vn : ""));

    box.appendChild(grid);
    // Tap a card for every level and its rewards; + and − only step the level.
    ["luca", "chef", "farming", "deco", "delivery"].forEach(function (k, i) {
      const c = grid.querySelector(".k-" + SKILL[k].kind);
      if (!c) return;
      c.classList.add("sk-link");
      c.addEventListener("click", function (e) { if (!e.target.closest("button")) openLevels(k); });
    });
    box.appendChild(el("p", "hint", "Tap a skill to see every level and its rewards. Use + and − when you level up in the game."));
  }

  // ---------- Level detail: every level of a skill, laid out like the game's skill book ----------
  const SKILL = {
    luca: { kind: "planet", name: "Planet" },
    chef: { kind: "chef", name: "Cooking", go: ["Cook › I have", function () { A.openCook("have"); }] },
    farming: { kind: "farming", name: "Farming", go: ["What to grow", function () {
      A.showView("dough"); const b = document.querySelector('#dough-switch [data-dmode="grow"]'); if (b) b.click(); }] },
    deco: { kind: "deco", name: "Decorating", go: ["Vignettes", function () { if (window.PPVignettes) window.PPVignettes.open(); }] },
    delivery: { kind: "delivery", name: "Delivery", go: ["Cook › I want", function () { A.openCook("want"); }] }
  };
  let lvOpen = null, lvPick = null;
  function titlePic(name) { return { src: "img/rewards/title-badge.webp", cls: "title", name: "Title: " + name }; }
  // One entry per level: { n, rewards: [..], need: "what it takes" or null, pic, reached, current }.
  function levelRows(k) {
    const s = A.settings, rows = [];
    const split = function (t) { return t ? t.split(" · ") : []; };
    const titled = function (r, list) {
      list.forEach(function (t) { const m = /^Title: (.+)$/.exec(t); if (m) r.pic = titlePic(m[1]); });
      return r;
    };
    if (k === "luca") {
      const L = s.luca;
      for (let n = 1; n <= 40; n++) {
        let need = null;
        if (n > 1) {
          need = jarsFor(n) + " Jars of Luca";
          if (n > L) { let go = 0; for (let x = L + 1; x <= n; x++) go += jarsFor(x) || 0; need += " · " + go + " to go"; }
          if (MEMO[n] !== undefined) need += " · " + (MEMO[n] ? "Memo task: " + MEMO[n] : "a Memo task");
        }
        const rw = split(lucaUnlock(n));
        rows.push(titled({ n: n, rewards: rw, need: need, reached: n <= L, current: n === L }, rw));
      }
    } else if (k === "chef") {
      const C = s.chef, learned = A.learnedRecipes().length;
      for (let n = 2; n <= 10; n++) {
        const c = COOK[n], rw = split(c[1]);
        rows.push(titled({ n: n, rewards: rw, need: c[0] + (c[2] && n > C ? " (" + Math.min(learned, c[2]) + "/" + c[2] + ")" : ""),
          reached: n <= C, current: n === C }, rw));
      }
    } else if (k === "farming") {
      // A Farming page lists tasks; doing them gives its rewards and the next level. Your page = your level.
      const F = s.farming, f = s.farm || {}, logged = (f.log || []).length;
      for (let n = 1; n <= 12; n++) {
        const p = FARM[n], rw = split(p[1]);
        rows.push(titled({ n: n, rewards: rw, needLabel: "Tasks", need: p[0] + (n === F && /Harvest/.test(p[0]) ? " · " + logged + " crop" + (logged === 1 ? "" : "s") + " logged in the app" : ""),
          reached: n < F, current: n === F }, rw));
      }
    } else if (k === "deco") {
      const VG = window.PPVignettes, VD = window.PP_DATA.vignettes || {};
      const D = s.deco || 1, lv = (VG && VG.levels()) || {}, need = (VG && VG.need()) || {}, have = VG ? VG.count() : 0;
      const FP = window.PPFurniture;
      for (let n = 1; n <= 9; n++) {
        if (!lv[n]) continue;
        const r = { n: n, rewards: split(lv[n][1]), reached: n <= D, current: n === D,
          need: n === 1 ? null : need[n] ? "Set up " + need[n] + " vignettes in total" + (n > D ? " (" + Math.min(have, need[n]) + "/" + need[n] + ")" : "") : "Not known yet" };
        const g = (VD.rewards || {})[n];
        if (g && g[0] === "card") {
          const piece = FP && FP.piece && FP.piece(g[1]);
          r.pic = { src: piece && piece.pic ? "img/furniture/" + g[1] + ".webp" : "img/rewards/" + g[1] + ".webp", cls: "card", name: "Inspo Card: " + g[2],
            slug: piece ? g[1] : null };
        } else if (g && g[0] === "title") r.pic = titlePic(g[2]);
        else if (g && g[0] === "?") r.unknownPic = true;
        rows.push(r);
      }
    } else if (k === "delivery") {
      const V = s.delivery || 1;
      for (let n = 1; n <= 8; n++) {
        const rw = split(DELIVERY[n]);
        rows.push(titled({ n: n, rewards: rw, need: n === 1 ? null : "Complete " + DELIVERY_ORDERS[n] + " orders in total", reached: n <= V, current: n === V }, rw));
      }
    }
    return rows;
  }
  function closeLevels() { lvOpen = null; lvPick = null; const sh = $("lv-sheet"); if (sh) sh.hidden = true; }
  function openLevels(k) { lvOpen = k; lvPick = null; renderLevels(true); }
  function renderLevels(scroll) {
    const k = lvOpen;
    let sh = $("lv-sheet");
    if (!k) { if (sh) sh.hidden = true; return; }
    if (!sh) { sh = el("div", "craft-sheet lv-sheet"); sh.id = "lv-sheet"; sh.setAttribute("role", "dialog"); document.body.appendChild(sh); }
    const sk = SKILL[k], cur = A.settings[k] || A.levelRange[k][0];
    sh.className = "craft-sheet lv-sheet k-" + sk.kind;
    sh.setAttribute("aria-label", sk.name + " levels");
    sh.hidden = false;
    const keepTop = sh.scrollTop;
    sh.replaceChildren();
    const head = el("div", "lv-head");
    const pic = el("img", "lv-portrait"); pic.src = BADGE[sk.kind]; pic.alt = "";
    head.appendChild(pic);
    const id = el("div", "lv-id");
    id.appendChild(el("b", "lv-sname", sk.name));
    id.appendChild(el("span", "lv-cur", "Lv. " + cur));
    head.appendChild(id);
    if (sk.go) {
      const go = el("button", "btn small lv-go", sk.go[0]); go.type = "button";
      go.addEventListener("click", function () { closeLevels(); sk.go[1](); });
      head.appendChild(go);
    }
    const x = el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", closeLevels);
    head.appendChild(x);
    sh.appendChild(head);
    const ol = el("ol", "lv-track");
    let target = null;
    const rows = levelRows(k);
    rows.forEach(function (r, i) {
      const li = el("li", "lv-row" + (r.reached ? " reached" : "") + (r.current ? " current" : "") + (rows[i + 1] && rows[i + 1].reached ? " line-on" : ""));
      li.appendChild(el("span", "lv-node", r.reached ? "★" : "◆"));
      const card = el("div", "lv-card");
      const tile = el("span", "lv-tile");
      tile.appendChild(el("small", null, "Level"));
      tile.appendChild(el("b", null, String(r.n)));
      card.appendChild(tile);
      const body = el("div", "lv-body");
      const ul = el("ul", "lv-rewards");
      r.rewards.forEach(function (t) { ul.appendChild(el("li", null, t)); });
      body.appendChild(ul);
      if (r.pic && r.rewards.indexOf(r.pic.name) === -1) body.appendChild(el("span", "lv-picname", r.pic.name));
      if (r.unknownPic) body.appendChild(el("span", "lv-picname", "Reward not known yet"));
      if (r.need) body.appendChild(el("span", "lv-need" + (r.need === "Not known yet" ? " unknown" : ""), (r.needLabel || "To reach") + ": " + r.need));
      if (lvPick === r.n) {
        const mine = el("button", "btn small lv-mine", r.current ? "This is your level" : "This is my level");
        mine.type = "button"; mine.disabled = r.current;
        mine.addEventListener("click", function (e) { e.stopPropagation(); lvPick = null; A.stepLevel(k, r.n - cur); renderLevels(false); });
        body.appendChild(mine);
      }
      card.appendChild(body);
      if (r.pic || r.unknownPic) {
        const pc = el(r.pic && r.pic.slug ? "button" : "span", "lv-pic " + (r.pic ? r.pic.cls : "unknown"));
        if (r.pic) {
          const im = el("img"); im.src = r.pic.src; im.alt = r.pic.name; im.loading = "lazy"; pc.appendChild(im);
          pc.title = r.pic.name;
          if (r.pic.slug) {
            pc.type = "button";
            pc.addEventListener("click", function (e) { e.stopPropagation(); if (window.PPInspo) { closeLevels(); window.PPInspo.openDetail(r.pic.slug); } });
          }
        } else pc.textContent = "?";
        card.appendChild(pc);
      }
      const st = el("span", "lv-state" + (r.reached ? " done" : ""), r.reached ? "✓" : "🎁");
      st.title = r.reached ? "Reached" : "Still to come";
      card.appendChild(st);
      li.appendChild(card);
      li.addEventListener("click", function () { lvPick = lvPick === r.n ? null : r.n; renderLevels(false); });
      ol.appendChild(li);
      if (!target && !r.reached) target = li;
    });
    sh.appendChild(ol);
    if (scroll) {
      const t = target || ol.lastChild;
      sh.scrollTop = Math.max(0, t.offsetTop - head.offsetHeight - 40);
    } else sh.scrollTop = keepTop;
  }

  // ---------- Plants tile (next to Fish, Bugs, Shore and Recipes) ----------
  function renderPlantsTile() {
    const host = $("home-tiles");
    if (!host || !window.PPPlants) return;
    const p = window.PPPlants.progress();
    const t = el("button", "tile");
    t.type = "button";
    t.dataset.cat = "plants";
    const ic = el("span", "tile-icon");
    ic.appendChild(A.icon("plants"));
    t.appendChild(ic);
    t.appendChild(el("span", "tile-name", "Plants"));
    const pill = el("span", "ppill");
    pill.appendChild(document.createTextNode(p.pct + "%"));
    pill.appendChild(el("span", "sep"));
    pill.appendChild(document.createTextNode(p.n + "/" + p.total));
    t.appendChild(pill);
    const bar = el("span", "bar"), fill = el("span");
    fill.style.width = p.pct + "%";
    bar.appendChild(fill);
    t.appendChild(bar);
    t.setAttribute("aria-label", "Plants: " + p.n + " of " + p.total + " registered");
    t.addEventListener("click", function () { window.PPPlants.open(); });
    host.appendChild(t);
  }

  function render() {
    if (!A) return;
    if (lvOpen) renderLevels(false);
    renderBanner();
    renderDaily();
    renderFinish();
    renderSkills();
    renderPlantsTile();
    if (window.PPWardrobe) window.PPWardrobe.tile();
    if (window.PPFurniture) window.PPFurniture.tile();
    if (window.PPNeighbors) window.PPNeighbors.render();
  }

  function start() {
    A = window.PPApp;
    A.learnedRecipes = A.learnedRecipes || function () { return []; };
    $("home-banner").addEventListener("click", function () { A.showView("settings"); });
    const c = $("set-daily");
    if (c) {
      c.checked = !daily().off;
      c.addEventListener("change", function () { const d = daily(); d.off = !c.checked; A.saveSettings(); renderDaily(); });
    }
    // My planet: tap a level badge for its levels (the + and − buttons only step it).
    document.querySelectorAll(".levels-row .lv-badge").forEach(function (b) {
      const st = b.querySelector("[data-step]");
      if (!st) return;
      b.classList.add("sk-link");
      b.addEventListener("click", function (e) { if (!e.target.closest("button")) openLevels(st.dataset.step); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && lvOpen) closeLevels(); });
    // The day can turn over while the app stays open.
    setInterval(function () { if (A.settings.daily && A.settings.daily.day !== dayKey()) renderDaily(); }, 60000);
    render();
  }
  // "Plan my day": a card tucked behind Daily tasks, its top edge showing like a folder tab.
  document.addEventListener("click", function (e) { if (e.target.closest("#hd-plantab") && A) A.showView("itin"); });
  window.PPHome = { render: render, dayKey: dayKey, daily: daily, tasks: function () { return DAILY; }, glenn: function () { return A ? glenn() : { sets: [], wish: [] }; }, renderDaily: function () { renderDaily(); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
