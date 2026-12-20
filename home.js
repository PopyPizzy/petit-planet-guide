// Home: banner, daily tasks, collections you could finish right now, and your skills with what comes next.
// Level rewards and requirements are read from the owner's in-game skill screens (Dec 2026).
(function () {
  "use strict";
  let A = null;
  const $ = function (id) { return document.getElementById(id); };

  // ---------- data ----------
  // Daily tasks, by their in-game names. They reset at 6:00 server time.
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
    if (d.day !== dayKey()) { d.day = dayKey(); d.done = []; d.count = {}; d.arch = []; A.settings.todoFold = {}; A.settings.todoOpen = {}; }
    A.settings.daily = d;
    return d;
  }
  // ---------- the to-do list: 4 categories ----------
  // must: Plan's Must-do (shown first). n: circles to fill, one tap each. sub: a group, ticked when all its tasks are.
  // Ticks in settings.daily.done (ids), circles in settings.daily.count; hidden ids in .hidden; folded categories in settings.todoFold.
  function tree() {
    const s = A.settings;
    return [
      { cat: "daily", name: "Daily", ico: "todo-daily", items: [
        { id: "login", t: "Login Rewards", must: 1 },
        { id: "footprints", t: "Tire out your Archiboos", must: 1 },
        { id: "stars", t: "Shooting stars", sub: [{ id: "stars-fly", t: "Flying", n: 3, must: 1 }, { id: "stars-beach", t: "Beach", n: 1, must: 1 }] },
        { id: "meteorite", t: "Dig it up", n: 3, must: 1 },
        archItem(),
        { id: "shop", t: "Shop", sub: [{ id: "glenn", t: "Visit Glenn's store", must: 1, go: "grow" }, { id: "loomix", t: "Visit Loomix Mart", must: 1 },
          { id: "anchor", t: "Get Stellar Anchors", must: 1, go: "sea" }] }
      ] },
      { cat: "farm", name: "Farming & gathering", ico: "todo-farm", items: [
        { id: "crops", t: "Crops", go: "grow", sub: [{ id: "harvest", t: "Harvest / plant", must: 1 }, { id: "water", t: "Water / fertilise", must: 1 },
          { id: "fert", t: "Make fertiliser", n: 2, must: 1 }] },
        { id: "gather", t: "Gather", sub: [{ id: "gather-wood", t: "Wood" }, { id: "gather-fruit", t: "Fruits" }, { id: "gather-ore", t: "Ore", n: 4 }, { id: "gather-flowers", t: "Flowers" }] },
        { id: "flowerbeds", t: "Water flower beds" }
      ] },
      { cat: "social", name: "Social activities", ico: "todo-social", items: [
        { id: "neighbors", t: "Chat + gifts neighbours", must: 1, go: "nb" },
        { id: "event", t: "Visit Bazaar" },
        { id: "notes", t: "Read star notes" }
      ] },
      { cat: "dough", name: "Making dough", ico: "todo-dough", items: [
        { id: "market", t: "Greenmarket", go: "sale" },
        { id: "stardash", t: "StarDash", n: (s.delivery || 1) >= 2 ? 3 : 2 }
      ] }
    ];
  }
  // ---------- the season's Archiboo tasks: a few slots a day ----------
  // Tap a slot to pick a task seen before or type a new one (kept per season for next time); its circle ticks it.
  // The tasks change every day: slots in settings.daily.arch [{ t, on }] (empty at the daily reset);
  // added tasks in settings.archTasks[season id].
  function archSeason() { const z = A.seasonNow(); return z && z.archiboo ? z : null; }
  function archSlots(z) { return z.archiboo.slots; }
  function archItem() {
    const z = archSeason();
    return z ? { id: "seasonal", t: z.archiboo.name, n: archSlots(z), must: 1, arch: z } : { id: "seasonal", t: "Seasonal Archiboos", n: 4, off: true };
  }
  function archState(n) {
    const d = daily();
    if (!Array.isArray(d.arch)) d.arch = [];
    while (d.arch.length < n) d.arch.push({ t: "", on: 0 });
    return d.arch.slice(0, n);
  }
  function archSync(n) { const d = daily(); if (!d.count) d.count = {}; d.count.seasonal = archState(n).filter(function (x) { return x.on; }).length; }
  function archKnown(z) {
    const added = ((A.settings.archTasks || {})[z.id]) || [];
    return z.archiboo.tasks.concat(added.filter(function (x) { return z.archiboo.tasks.indexOf(x) === -1; }));
  }
  let archMenu = -1, archOpen = false;
  function archList(t, ctx) {
    const z = t.arch, n = t.n, slots = archState(n);
    const box = el("div", "arch-slots");
    // v255: no task picked yet today: one line instead of empty "Pick a task…" slots.
    if (!archOpen && archMenu === -1 && !slots.some(function (x) { return x.t; })) {
      const go = el("button", "arch-pick arch-set", "Pick today's " + n + " tasks ›");
      go.type = "button";
      go.addEventListener("click", function () { archOpen = true; archMenu = 0; ctx.after(true); });
      box.appendChild(go);
      return box;
    }
    slots.forEach(function (sl, i) {
      const row = el("div", "arch-slot" + (sl.on ? " done" : ""));
      const dot = el("button", "arch-dot" + (sl.on ? " on" : ""), sl.on ? "✓" : "");
      dot.type = "button";
      dot.setAttribute("aria-pressed", sl.on ? "true" : "false");
      dot.setAttribute("aria-label", (sl.t || "Slot " + (i + 1)) + (sl.on ? ": done" : ": not done"));
      dot.addEventListener("click", function () {
        const before = catDone("daily");
        sl.on = sl.on ? 0 : 1; archSync(n); foldIfDone("daily", before); ctx.after();
      });
      row.appendChild(dot);
      const p = el("button", "arch-pick" + (sl.t ? " set" : ""), sl.t || "Pick a task…");
      p.type = "button";
      p.addEventListener("click", function () { archMenu = archMenu === i ? -1 : i; ctx.after(true); });
      row.appendChild(p);
      box.appendChild(row);
      if (archMenu !== i) return;
      const m = el("div", "arch-menu");
      const used = slots.map(function (x, k) { return k === i ? "" : x.t; });
      archKnown(z).filter(function (x) { return used.indexOf(x) === -1; }).forEach(function (x) {
        const o = el("button", "btn small light" + (x === sl.t ? " active" : ""), x);
        o.type = "button";
        o.addEventListener("click", function () { sl.t = x; archMenu = -1; ctx.after(); });
        m.appendChild(o);
      });
      const nw = el("form", "arch-new");
      const inp = el("input");
      inp.type = "text"; inp.placeholder = "New task"; inp.maxLength = 40; inp.setAttribute("aria-label", "New task");
      const add = el("button", "btn small light", "Add");
      add.type = "submit";
      nw.appendChild(inp); nw.appendChild(add);
      nw.addEventListener("submit", function (e) {
        e.preventDefault();
        const v = inp.value.trim();
        if (!v) return;
        if (!A.settings.archTasks) A.settings.archTasks = {};
        const l = A.settings.archTasks[z.id] = A.settings.archTasks[z.id] || [];
        if (archKnown(z).indexOf(v) === -1) l.push(v);
        sl.t = v; archMenu = -1; ctx.after();
      });
      m.appendChild(nw);
      if (sl.t) {
        const clr = el("button", "btn small light", "Empty this slot");
        clr.type = "button";
        clr.addEventListener("click", function () { sl.t = ""; sl.on = 0; archSync(n); archMenu = -1; ctx.after(); });
        m.appendChild(clr);
      }
      box.appendChild(m);
      setTimeout(function () { if (!sl.t) inp.focus(); }, 0);
    });
    return box;
  }
  // Tasks that only Plan my day shows.
  const PLAN_ONLY = [["islets", "Visit islets"], ["planets", "Visit other planets"]];
  function isMust(t) { return !!t.must || !!(t.sub && t.sub.some(function (x) { return x.must; })); }
  function findTask(id) {
    let f = null;
    tree().forEach(function (c) { c.items.forEach(function (t) { if (t.id === id) f = t; (t.sub || []).forEach(function (x) { if (x.id === id) f = x; }); }); });
    return f;
  }
  function isHid(id) { return daily().hidden.indexOf(id) !== -1; }
  function subsOf(t) { return t.sub.filter(function (x) { return !x.off && !isHid(x.id); }); }
  function count(id) { const c = daily().count; return (c && c[id]) || 0; }
  function doneT(t) {
    if (t.sub) { const s = subsOf(t); return s.length > 0 && s.every(doneT); }
    if (t.arch) { archSync(t.n); return count(t.id) >= t.n; }
    if (t.n) return count(t.id) >= t.n;
    return daily().done.indexOf(t.id) !== -1;
  }
  function setT(t, on) {
    const d = daily();
    if (t.sub) { subsOf(t).forEach(function (x) { setT(x, on); }); return; }
    if (t.arch) { archState(t.n).forEach(function (x) { x.on = on ? 1 : 0; }); archSync(t.n); }
    else if (t.n) { if (!d.count) d.count = {}; d.count[t.id] = on ? t.n : 0; }
    d.done = d.done.filter(function (x) { return x !== t.id; });
    if (on) d.done.push(t.id);
  }
  function isDoneId(id) { const t = findTask(id); return t ? doneT(t) : daily().done.indexOf(id) !== -1; }
  function setDoneId(id, on) {
    const t = findTask(id), d = daily();
    if (t) setT(t, on);
    else { d.done = d.done.filter(function (x) { return x !== id; }); if (on) d.done.push(id); }
  }
  function shownItems(items) { return items.filter(function (t) { return !t.off && !isHid(t.id) && (!t.sub || subsOf(t).length); }); }
  function catOf(id) { let k = null; tree().forEach(function (c) { c.items.forEach(function (t) { if (t.id === id || (t.sub || []).some(function (x) { return x.id === id; })) k = c.cat; }); }); return k; }
  function goTo(k) { if (window.PPItinerary && window.PPItinerary.go) window.PPItinerary.go(k); }

  let editing = false;
  const nbOpen = {};
  // One task's row (and its group's rows). ctx: { editing, after, desc, where }
  function taskLi(t, ctx) {
    const li = el("li", "td-item" + (t.sub ? " td-group" : ""));
    const hid = isHid(t.id), done = doneT(t);
    const row = el("div", "td-row");
    const b = el("button", "hd-task" + (done && !ctx.editing ? " done" : "") + (hid ? " off" : ""));
    b.type = "button";
    if (ctx.editing) {
      b.setAttribute("aria-pressed", hid ? "false" : "true");
      b.appendChild(el("span", "hd-box", hid ? "–" : "👁"));
      b.appendChild(el("span", "td-t", t.t));
      b.addEventListener("click", function () {
        const d = daily();
        if (hid) d.hidden = d.hidden.filter(function (x) { return x !== t.id; }); else d.hidden.push(t.id);
        ctx.after();
      });
      row.appendChild(b);
      li.appendChild(row);
      if (t.sub && !hid) {
        const ul = el("ul", "td-sub");
        t.sub.filter(function (x) { return !x.off; }).forEach(function (x) { ul.appendChild(taskLi(x, ctx)); });
        li.appendChild(ul);
      }
      return li;
    }
    const nb = (t.id === "neighbors" && window.PPNeighbors && window.PPNeighbors.residents().length) || !!t.arch;
    b.setAttribute("aria-pressed", done ? "true" : "false");
    b.appendChild(el("span", "hd-box", done ? "✓" : t.sub && subsOf(t).some(doneT) ? "–" : ""));
    if (t.arch) b.appendChild(A.seasonBadge(t.arch, "td-sb"));
    const tx = el("span", "td-t", t.t);
    if (ctx.desc && ctx.desc[t.id]) tx.appendChild(el("small", "td-d", ctx.desc[t.id]));
    b.appendChild(tx);
    const gOpen = !!(t.sub && (A.settings.todoOpen || {})[t.id]);
    if (t.sub) { const ss = subsOf(t); b.appendChild(el("span", "td-gcount", ss.filter(doneT).length + "/" + ss.length)); }
    if (t.n) {
      const dots = el("span", "td-dots");
      dots.setAttribute("aria-label", count(t.id) + " of " + t.n);
      for (let i = 0; i < t.n; i++) dots.appendChild(el("span", "td-dot" + (i < count(t.id) ? " on" : "")));
      b.appendChild(dots);
    }
    if (nb) {
      const key = ctx.where || "home";
      const ok = t.arch ? "arch-" + key : key;
      if (t.arch && nbOpen[ok] === undefined) nbOpen[ok] = !done;
      b.setAttribute("aria-expanded", nbOpen[ok] ? "true" : "false");
      b.appendChild(el("span", "hd-chev", nbOpen[ok] ? "▴" : "▾"));
      b.addEventListener("click", function () { nbOpen[ok] = !nbOpen[ok]; archMenu = -1; ctx.after(true); });
    } else {
      b.addEventListener("click", function (e) {
        // A group: the box ticks all its tasks; anywhere else on the row folds or opens it.
        if (t.sub && !e.target.closest(".hd-box")) { toggleGroup(t, gOpen); ctx.after(true); return; }
        const d = daily(), before = catDone(catOf(t.id));
        if (t.n) {
          if (!d.count) d.count = {};
          const c = count(t.id);
          d.count[t.id] = c >= t.n ? 0 : c + 1;
        } else setT(t, !done);
        foldIfDone(catOf(t.id), before);
        ctx.after();
      });
    }
    row.appendChild(b);
    if (t.sub) {
      const c = el("button", "td-fold", gOpen ? "▴" : "▾");
      c.type = "button";
      c.setAttribute("aria-expanded", gOpen ? "true" : "false");
      c.setAttribute("aria-label", (gOpen ? "Fold " : "Open ") + t.t);
      c.addEventListener("click", function () { toggleGroup(t, gOpen); ctx.after(true); });
      row.appendChild(c);
    }
    if (t.go && window.PPItinerary && window.PPItinerary.goLabel) {
      const g = ctx.where === "plan" ? el("button", "it-go", window.PPItinerary.goLabel(t.go) + " ›") : el("button", "td-go", "›");
      g.type = "button";
      g.setAttribute("aria-label", window.PPItinerary.goLabel(t.go));
      g.title = window.PPItinerary.goLabel(t.go);
      g.addEventListener("click", function () { goTo(t.go); });
      row.appendChild(g);
    }
    li.appendChild(row);
    if (t.arch && nbOpen["arch-" + (ctx.where || "home")]) li.appendChild(archList(t, ctx));
    else if (nb && !t.arch && nbOpen[ctx.where || "home"]) {
      const sub = el("div", "hd-nb");
      window.PPNeighbors.dailyList(sub, function (all) {
        const d = daily(), has = d.done.indexOf("neighbors") !== -1, before = catDone("social");
        if (all && !has) { d.done.push("neighbors"); nbOpen[ctx.where || "home"] = false; }
        if (!all && has) d.done = d.done.filter(function (x) { return x !== "neighbors"; });
        foldIfDone("social", before);
        ctx.after();
      });
      li.appendChild(sub);
    }
    if (t.sub && gOpen) {
      const ul = el("ul", "td-sub");
      subsOf(t).forEach(function (x) { ul.appendChild(taskLi(x, ctx)); });
      li.appendChild(ul);
    }
    return li;
  }
  function toggleGroup(t, open) {
    if (!A.settings.todoOpen) A.settings.todoOpen = {};
    if (open) delete A.settings.todoOpen[t.id]; else A.settings.todoOpen[t.id] = 1;
    A.saveSettings();
  }
  function catItems(c) { return shownItems(c.items).sort(function (a, b) { return (isMust(b) ? 1 : 0) - (isMust(a) ? 1 : 0); }); }
  function catCount(c) { const it = catItems(c); return [it.filter(doneT).length, it.length]; }
  function catDone(k) { const c = tree().filter(function (x) { return x.cat === k; })[0]; if (!c) return false; const n = catCount(c); return n[1] > 0 && n[0] === n[1]; }
  // A category folds itself the moment its last task is ticked.
  function foldIfDone(k, before) { if (k && !before && catDone(k)) { if (!A.settings.todoFold) A.settings.todoFold = {}; A.settings.todoFold[k] = true; } }
  function catIcon(c) {
    const s = el("span", "td-ico");
    s.setAttribute("aria-hidden", "true");
    const g = el("span", "td-ico-glyph g-" + c.cat);
    g.style.setProperty("--glyph", "url(icons/" + c.ico + ".png)");
    s.appendChild(g);
    return s;
  }
  function saveDaily() { A.saveSettings(); renderDaily(); if (window.PPItinerary) window.PPItinerary.render(); }
  function renderDaily() {
    const d = daily(), box = $("home-daily");
    box.hidden = !!d.off;
    if ($("hd-plantab")) $("hd-plantab").hidden = !!d.off;
    box.replaceChildren();
    if (d.off) return;
    const cats = tree();
    let n = 0, all = 0;
    cats.forEach(function (c) { const k = catCount(c); n += k[0]; all += k[1]; });
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "To do today"));
    head.appendChild(el("span", "count", n + "/" + all));
    const ed = el("button", "hd-edit", editing ? "Done" : "Edit");
    ed.type = "button";
    ed.addEventListener("click", function () { editing = !editing; renderDaily(); });
    head.appendChild(ed);
    box.appendChild(head);
    // v255: first visit, only Daily open; the other groups start folded (folds clear at the daily reset as before).
    if (!A.settings.todoFirst) {
      A.settings.todoFirst = 1;
      A.settings.todoFold = A.settings.todoFold || {};
      cats.forEach(function (c) { if (c.cat !== "daily") A.settings.todoFold[c.cat] = true; });
      A.saveSettings();
    }
    const fold = A.settings.todoFold || {};
    const ctx = { editing: editing, after: function (quiet) { if (quiet) renderDaily(); else saveDaily(); }, where: "home" };
    cats.forEach(function (c) {
      const items = editing ? c.items.filter(function (t) { return !t.off; }) : catItems(c);
      if (!items.length) return;
      const k = catCount(c), shut = !editing && !!fold[c.cat], full = k[1] > 0 && k[0] === k[1];
      const sec = el("section", "td-cat" + (full ? " full" : ""));
      const h = el("button", "td-head");
      h.type = "button";
      h.setAttribute("aria-expanded", shut ? "false" : "true");
      h.appendChild(catIcon(c));
      h.appendChild(el("span", "td-name", c.name));
      h.appendChild(el("span", "td-count", (full ? "✓ " : "") + k[0] + "/" + k[1]));
      h.appendChild(el("span", "hd-chev", shut ? "▾" : "▴"));
      h.addEventListener("click", function () { if (!A.settings.todoFold) A.settings.todoFold = {}; A.settings.todoFold[c.cat] = !shut; A.saveSettings(); renderDaily(); });
      sec.appendChild(h);
      if (!shut) {
        const ul = el("ul", "hd-list td-list");
        items.forEach(function (t) { ul.appendChild(taskLi(t, ctx)); });
        sec.appendChild(ul);
      }
      box.appendChild(sec);
    });
    if (editing) {
      const p = el("p", "hint", "Tap a task to hide it or bring it back. ");
      const off = el("button", "linkish", "Hide the whole list");
      off.type = "button";
      off.addEventListener("click", function () { d.off = true; editing = false; saveDaily(); syncDailySetting(); });
      p.appendChild(off);
      p.appendChild(document.createTextNode(" (turn it back on in Profile)."));
      box.appendChild(p);
    } else box.appendChild(el("p", "hint", "Tap a category to fold it. Clears at 6:00 server time."));
  }
  // For Plan my day: draw these tasks with the same rows; after() runs after each tick.
  function drawTasks(ul, items, opts) {
    const ctx = { editing: false, desc: opts.desc, where: "plan", after: function (quiet) { if (!quiet) A.saveSettings(); renderDaily(); opts.after(); } };
    shownItems(items).forEach(function (t) { ul.appendChild(taskLi(t, ctx)); });
  }
  function mustItems() { const out = []; tree().forEach(function (c) { c.items.forEach(function (t) { if (isMust(t)) out.push(t); }); }); return out; }
  function otherItems(k) { const c = tree().filter(function (x) { return x.cat === k; })[0]; return c ? c.items.filter(function (t) { return !isMust(t); }) : []; }
  function flatTasks() {
    const out = [];
    tree().forEach(function (c) { c.items.forEach(function (t) { out.push([t.id, t.t]); (t.sub || []).forEach(function (x) { out.push([x.id, t.t + ": " + x.t]); }); }); });
    return out.concat(PLAN_ONLY);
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
  // Clothes and furniture sets 1 or 2 pieces short (you own at least one piece), with where each missing piece comes from.
  function closeSets() {
    const D = window.PP_DATA || {}, S = A.settings, out = [];
    function scan(kind, data, own, setSlugs, where) {
      if (!data || !data.pieces) return;
      const by = {};
      data.pieces.forEach(function (p) { by[p[0]] = p; });
      Object.keys(data.sets || {}).forEach(function (k) {
        const slugs = setSlugs(data.sets[k]).filter(function (x) { return by[x]; });
        const miss = slugs.filter(function (x) { return !own[x]; });
        if (!miss.length || miss.length > 2 || miss.length === slugs.length) return;
        out.push({ kind: kind, name: data.sets[k][0], slugs: slugs, by: by, missing: miss.map(function (x) { return { name: by[x][1], where: where(by[x]) }; }) });
      });
    }
    scan("clothes", D.wardrobe, S.wardrobe || {}, function (x) { return x[2] || []; }, function (p) { return p[6] || ""; });
    scan("furniture", D.furniture, S.furniture || {}, function (x) { return x[1] || []; }, function (p) { return p[6] ? "craft it" : GACHA_FURN[p[7]] ? "" : "Glenn's Goods"; });
    return out.sort(function (a, b) { return a.missing.length - b.missing.length; });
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
    const sets = closeSets().slice(0, 6);
    if (!last.length && !twos.length && !sets.length) {
      box.appendChild(el("p", "hint", "Nothing out then would finish a collection. Tap the badges to try another season, time or weather."));
    } else {
      // One group per category; tap a line to see the whole collection and tick it.
      const groups = {};
      const add = function (g, row) { (groups[g] = groups[g] || []).push(row); };
      last.forEach(function (x) { add(x.set.cat, { one: true, big: x.it.name, sub: "completes " + x.set.name, open: function () { setSheet({ set: x.set, out: now.items }); } }); });
      twos.forEach(function (x) {
        add(x.set.cat, { big: x.set.name, sub: "2 to go: " + x.out.map(function (i) { return i.name; }).join(" and ") + (x.out.length === 2 ? " (both out)" : " is out"),
          open: function () { setSheet({ set: x.set, out: now.items }); } });
      });
      sets.forEach(function (x) {
        const at = function (m) { return m.where ? " (" + m.where + ")" : ""; };
        add(x.kind, x.missing.length === 1
          ? { one: true, big: x.missing[0].name, sub: "completes " + x.name + at(x.missing[0]), open: function () { setSheet({ pieces: x }); } }
          : { big: x.name, sub: "2 to go: " + x.missing.map(function (m) { return m.name + at(m); }).join(" and "), open: function () { setSheet({ pieces: x }); } });
      });
      FINISH_CATS.forEach(function (c) {
        const rows = groups[c[0]];
        if (!rows) return;
        const h = el("h3", "hf-cat"); h.appendChild(A.icon(c[2])); h.appendChild(document.createTextNode(c[1])); box.appendChild(h);
        const ul = el("ul", "hf-list");
        rows.forEach(function (r) {
          const li = el("li");
          const b = el("button", "hf-row" + (r.one ? " hf-last" : " hf-two")); b.type = "button";
          if (r.one) b.appendChild(A.icon("sparkle"));
          const t = el("span", "hf-txt"); t.appendChild(el("b", null, r.big)); t.appendChild(el("span", "hf-set", r.sub)); b.appendChild(t);
          b.appendChild(el("span", "hf-go", "\u203A"));
          b.addEventListener("click", r.open);
          li.appendChild(b); ul.appendChild(li);
        });
        box.appendChild(ul);
      });
    }
    if (!last.length && !twos.length && sets.length) box.insertBefore(el("p", "hint", "No creature out then would finish a collection. Tap the badges to try another season, time or weather."), box.children[1] || null);
    const tr = document.getElementById("trade-home");
    if (tr) {
      const row = el("div", "hf-actions");
      const c = tr.cloneNode(true); c.id = "trade-finish"; c.hidden = false; c.classList.add("in-finish"); row.appendChild(c); tr.hidden = true;
      box.appendChild(row);
    }
  }
  const FINISH_CATS = [["fish", "Fish", "fish"], ["bugs", "Bugs", "bugs"], ["shore", "Shore", "shore"], ["clothes", "Wardrobe", "wardrobe"], ["furniture", "Furniture", "furniture"]];

  // The collection sheet: every member as a picture; tap one to tick it (or untick it) in the Omnidex.
  let setOpen = null;
  function setSheet(o) {
    setOpen = o;
    let sh = $("hf-sheet"), scrim = $("hf-scrim");
    if (!sh) {
      scrim = el("div", "sdex-scrim"); scrim.id = "hf-scrim"; scrim.addEventListener("click", closeSet); document.body.appendChild(scrim);
      sh = el("div", "craft-sheet hf-sheet"); sh.id = "hf-sheet"; sh.setAttribute("role", "dialog"); document.body.appendChild(sh);
    }
    scrim.hidden = false; sh.hidden = false;
    renderSet();
  }
  function closeSet() { setOpen = null; const sh = $("hf-sheet"), sc = $("hf-scrim"); if (sh) sh.hidden = true; if (sc) sc.hidden = true; renderFinish(); }
  function renderSet() {
    const o = setOpen, sh = $("hf-sheet");
    if (!o || !sh) return;
    sh.replaceChildren();
    const W = window.PPWardrobe, F = window.PPFurniture;
    let title, cat, members;
    if (o.set) {
      const outNow = {}; (o.out || []).forEach(function (i) { outNow[i.cat + ":" + i.name] = 1; });
      title = o.set.name; cat = o.set.cat;
      members = o.set.items.map(function (it) {
        const done = A.isDone(it);
        return { name: it.name, done: done, url: A.artUrl(it), r: it.rarity, out: !!outNow[it.cat + ":" + it.name],
          tap: function () { A.setCaught(it, !done); A.feedback({ text: it.name + (done ? " unticked" : " ticked"), strong: !done, undo: function () { A.setCaught(it, done); renderSet(); } }); } };
      });
    } else {
      const x = o.pieces, M = x.kind === "clothes" ? W : F, dir = x.kind === "clothes" ? "wardrobe" : "furniture";
      title = x.name; cat = x.kind;
      members = x.slugs.map(function (slug) {
        const done = !!(M && M.owned(slug));
        return { name: x.by[slug][1], done: done, url: "img/" + dir + "/" + slug + ".webp",
          tap: function () { if (!M || !M.setOwned) return; M.setOwned(slug, !done); A.feedback({ text: x.by[slug][1] + (done ? " unticked" : " ticked"), strong: !done, undo: function () { M.setOwned(slug, done); renderSet(); } }); } };
      });
    }
    const n = members.filter(function (m) { return m.done; }).length;
    const c = FINISH_CATS.find(function (f) { return f[0] === cat; });
    const head = el("div", "cs-head");
    const h = el("h2", "catch-title"); if (c) h.appendChild(A.icon(c[2])); h.appendChild(document.createTextNode(title)); head.appendChild(h);
    const x = el("button", "cs-close", "\u2715"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", closeSet); head.appendChild(x);
    sh.appendChild(head);
    sh.appendChild(el("p", "hint catch-hint", (c ? c[1] + " · " : "") + n + "/" + members.length + " in your Omnidex. Tap one to tick it."));
    const grid = el("div", "sdex-grid hf-grid");
    members.forEach(function (m) {
      const b = el("button", "sdex-pod" + (m.done ? " done" : "")); b.type = "button";
      b.setAttribute("aria-pressed", m.done ? "true" : "false"); b.setAttribute("aria-label", m.name + (m.done ? " (ticked)" : ""));
      const pic = el("span", "sdex-pic" + (m.r ? " r" + Math.max(1, Math.min(4, m.r)) : ""));
      if (m.url) { const img = el("img"); img.alt = ""; img.loading = "lazy"; img.src = m.url; pic.appendChild(img); }
      b.appendChild(pic);
      if (m.out && !m.done) b.appendChild(el("span", "hf-out", "out now"));
      b.appendChild(el("span", "sdex-name", m.name));
      b.addEventListener("click", function () { m.tap(); renderSet(); });
      grid.appendChild(b);
    });
    sh.appendChild(grid);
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
    // v254: levels are changed in Profile only; Home shows what's next.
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
    // Tap a card for every level and its rewards.
    ["luca", "chef", "farming", "deco", "delivery"].forEach(function (k, i) {
      const c = grid.querySelector(".k-" + SKILL[k].kind);
      if (!c) return;
      c.classList.add("sk-link");
      c.addEventListener("click", function (e) { if (!e.target.closest("button")) openLevels(k); });
    });
    const hint = el("p", "hint", "Tap a skill to see every level and its rewards. Levelled up in the game? ");
    const prof = el("button", "linkish", "Change it in Profile ›"); prof.type = "button";
    prof.addEventListener("click", function () { A.showView("settings"); });
    hint.appendChild(prof);
    box.appendChild(hint);
  }

  // ---------- Level detail: every level of a skill, laid out like the game's skill book ----------
  const SKILL = {
    luca: { kind: "planet", name: "Planet" },
    chef: { kind: "chef", name: "Cooking", go: ["Cook now", function () { A.openCook("have"); }] },
    farming: { kind: "farming", name: "Farming", go: ["Planting › Crops", function () { if (window.PPBreed) window.PPBreed.openCrops(); }] },
    deco: { kind: "deco", name: "Decorating", go: ["Vignettes", function () { if (window.PPVignettes) window.PPVignettes.open(); }] },
    delivery: { kind: "delivery", name: "Delivery", go: ["Plan a dish", function () { A.openCook("want"); }] }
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
  // edit: opened from Profile, where "This is my level" can set it (v254: not from Home).
  let lvEdit = false;
  function openLevels(k, edit) { lvOpen = k; lvPick = null; lvEdit = !!edit; renderLevels(true); }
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
      if (lvEdit && lvPick === r.n) {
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

  // ---------- the season card: days left, the season's Omnidex, its title, neighbors and next event ----------
  function fmtDay(iso) { return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  function seasonEvent(z) {
    const today = dayKey();
    const evs = (z.events || []).filter(function (e) { return (e[2] || e[1]) >= today; });
    const on = evs.filter(function (e) { return e[1] <= today; })[0];
    if (on) return "Now: " + on[0] + (on[2] && on[2] !== on[1] ? " (until " + fmtDay(on[2]) + ")" : "");
    const next = evs[0];
    return next ? "Next: " + next[0] + ", " + fmtDay(next[1]) + (next[2] && next[2] !== next[1] ? "–" + fmtDay(next[2]) : "") : "";
  }
  // v255: the card shows the season, days left and its Omnidex; the rest (title, Neighbors to invite, event) under More.
  // In the last 14 days everything shows, as a warning.
  let scMore = false;
  function renderSeason() {
    const box = $("home-season");
    if (!box) return;
    const z = A.seasonNow();
    box.hidden = !z;
    box.replaceChildren();
    if (!z) return;
    const left = Math.max(0, Math.ceil((z.endMs - Date.now()) / 86400000)), urgent = left <= 14;
    box.setAttribute("aria-label", z.name + ", " + left + " days left. Open its zone in the Starsea.");
    const body = el("span", "sc-body");
    const t = el("span", "sc-title");
    t.appendChild(A.seasonPill(z, z.name));
    body.appendChild(t);
    // Top right: the Omni-Tome badge (opens the season's collections) with the days left under it.
    const side = el("span", "sc-side");
    if (z.omni) {
      const tome = el("button", "sc-tome");
      tome.type = "button";
      tome.setAttribute("aria-label", z.short + " collections");
      tome.title = z.short + " collections";
      const ti = el("img"); ti.src = "icons/omni-tome.png"; ti.alt = "";
      tome.appendChild(ti);
      tome.addEventListener("click", function (e) { e.stopPropagation(); openSeasonDex(z); });
      side.appendChild(tome);
    }
    side.appendChild(el("span", "sc-left" + (urgent ? " sc-urgent" : ""), left === 0 ? "Last day" : left + " day" + (left > 1 ? "s" : "") + " left"));
    if (z.omni) {
      const c = A.seasonCaught(z), total = z.omni.total || c.total;
      const next = z.omni.rewards.filter(function (r) { return r[0] > c.n; })[0];
      const l = el("span", "sc-line");
      l.appendChild(el("b", null, z.short + " Omnidex " + c.n + "/" + total));
      if (next) l.appendChild(document.createTextNode(" · " + (next[0] - c.n) + " more for " + next[1]));
      body.appendChild(l);
      const bar = el("span", "sc-bar"), fill = el("span");
      fill.style.width = Math.round(100 * c.n / total) + "%";
      bar.appendChild(fill);
      body.appendChild(bar);
    }
    const extra = [];
    if (z.omni && z.omni.title) {
      const c = A.seasonCaught(z), total = z.omni.total || c.total;
      extra.push(el("span", "sc-line" + (c.n < total && urgent ? " sc-urgent" : ""), c.n >= total ? "✓ " + z.omni.title + " title earned" :
        "Catch all " + total + " before it ends for the " + z.omni.title + " title"));
    }
    const nbs = window.PPNeighbors && window.PPNeighbors.seasonSteps ? window.PPNeighbors.seasonSteps() : [];
    if (nbs.length) extra.push(el("span", "sc-line" + (urgent ? " sc-urgent" : ""), "To invite later: " + nbs.map(function (x) { return x.n.name; }).join(", ") +
      " (meet twice in the Starsea, Bond Lv. 2)"));
    const ev = seasonEvent(z);
    if (ev) extra.push(el("span", "sc-ev", ev));
    if (urgent || scMore) extra.forEach(function (x) { body.appendChild(x); });
    if (extra.length && !urgent) {
      const more = el("button", "sc-more", scMore ? "Less ▴" : "More ▾");
      more.type = "button"; more.setAttribute("aria-expanded", scMore ? "true" : "false");
      more.addEventListener("click", function (e) { e.stopPropagation(); scMore = !scMore; renderSeason(); });
      body.appendChild(more);
    }
    box.appendChild(body);
    box.appendChild(side);
  }
  // The season's collections, like the game's Omnidex: a blue title per collection, then round pods.
  // Not caught yet: a dark silhouette, with its name. Tap one to tick it caught (or untick it); Open goes to its Omnidex card.
  // Tick all per collection. The page behind dims, and a tap there closes the window.
  let dexSeason = null;
  function closeSeasonDex() {
    dexSeason = null;
    const s = $("sdex-sheet"); if (s) s.hidden = true;
    const b = $("sdex-scrim"); if (b) b.hidden = true;
  }
  function openSeasonDex(z) {
    dexSeason = z;
    let sh = $("sdex-sheet");
    if (!sh) { sh = el("div", "craft-sheet sdex-sheet"); sh.id = "sdex-sheet"; sh.setAttribute("role", "dialog"); document.body.appendChild(sh); }
    let scrim = $("sdex-scrim");
    if (!scrim) {
      scrim = el("div", "sdex-scrim"); scrim.id = "sdex-scrim";
      scrim.addEventListener("click", closeSeasonDex);
      document.body.insertBefore(scrim, sh);
    }
    scrim.hidden = false;
    const keepTop = sh.hidden ? 0 : sh.scrollTop;
    sh.setAttribute("aria-label", z.short + " collections");
    sh.hidden = false;
    sh.replaceChildren();
    const redo = function () { const t = sh.scrollTop; openSeasonDex(z); sh.scrollTop = t; };
    const c = A.seasonCaught(z);
    const head = el("div", "cs-head");
    const h = el("h2", "sdex-title");
    const ti = el("img", "sdex-tome"); ti.src = "icons/omni-tome.png"; ti.alt = "";
    h.appendChild(ti);
    h.appendChild(document.createTextNode(z.short + " Omnidex " + c.n + "/" + (z.omni && z.omni.total || c.total)));
    head.appendChild(h);
    const x = el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", closeSeasonDex);
    head.appendChild(x);
    sh.appendChild(head);
    const COL = window.PP_DATA.collections || {};
    (z.collections || []).forEach(function (name) {
      let cat = null, row = null;
      ["fish", "bugs", "shore"].forEach(function (k) { (COL[k] || []).forEach(function (r) { if (r[0] === name) { cat = k; row = r; } }); });
      if (!row) return;
      const items = row[1].map(function (n) { return A.data[cat].filter(function (it) { return it.name === n; })[0]; }).filter(Boolean);
      const n = items.filter(function (it) { return A.caught[cat].has(it.name); }).length;
      const sec = el("section", "sdex-set");
      const sh2 = el("div", "sdex-head");
      sh2.appendChild(A.seasonPill(z, name));
      sh2.appendChild(el("span", "count", n + "/" + items.length));
      sec.appendChild(sh2);
      const line = el("div", "sdex-tick");
      line.appendChild(el("p", "sdex-reward", row[2] ? "Reward: " + row[2] : ""));
      if (n < items.length) {
        const all = el("button", "acc-tickall", "✓ Tick all"); all.type = "button";
        all.setAttribute("aria-label", "Tick all of " + name + " as caught");
        all.addEventListener("click", function () {
          items.forEach(function (it) { A.caught[cat].add(it.name); });
          A.setCaught(items[0], true);   // saves and redraws everything
          redo();
        });
        line.appendChild(all);
      }
      sec.appendChild(line);
      const grid = el("div", "sdex-grid");
      items.forEach(function (it) {
        const done = A.caught[cat].has(it.name);
        const cell = el("div", "sdex-cell");
        const b = el("button", "sdex-pod" + (done ? " done" : ""));
        b.type = "button";
        b.setAttribute("aria-pressed", done ? "true" : "false");
        b.setAttribute("aria-label", it.name + (done ? ": caught. Tap to untick." : ": not caught yet. Tap to tick it caught."));
        const pod = el("span", "sdex-pic");
        const art = A.artUrl(it);
        if (art) { const im = el("img"); im.src = art; im.alt = ""; im.loading = "lazy"; pod.appendChild(im); }
        else pod.appendChild(A.icon(it.cat));
        b.appendChild(pod);
        const q = done && A.qualityOf ? A.qualityOf(it) : 0;
        if (q && A.qualityMarks) b.appendChild(A.qualityMarks(it, q));
        b.appendChild(el("span", "sdex-name", it.name));
        b.addEventListener("click", function () { A.setCaught(it, !A.caught[cat].has(it.name)); redo(); });
        cell.appendChild(b);
        const op = el("button", "sdex-open", "Open"); op.type = "button";
        op.setAttribute("aria-label", "Open " + it.name + " in the Omnidex");
        op.addEventListener("click", function () { closeSeasonDex(); A.openItem(it.cat, it.name); });
        cell.appendChild(op);
        grid.appendChild(cell);
      });
      sec.appendChild(grid);
      sh.appendChild(sec);
    });
    sh.scrollTop = keepTop;
  }

  function render() {
    if (!A) return;
    renderSeason();
    if (lvOpen) renderLevels(false);
    renderBanner();
    renderDaily();
    renderFinish();
    renderSkills();
    renderPlantsTile();
    if (window.PPWardrobe) window.PPWardrobe.tile();
    if (window.PPFurniture) window.PPFurniture.tile();
    if (window.PPVignettes) window.PPVignettes.tile();
    if (window.PPNeighbors) window.PPNeighbors.render();
  }

  function start() {
    A = window.PPApp;
    A.learnedRecipes = A.learnedRecipes || function () { return []; };
    $("home-banner").addEventListener("click", function () { A.showView("settings"); });
    const openZone = function () {
      const z = A.seasonNow();
      if (!z) return;
      if (z.zone) { A.seaState().zone = z.zone; A.saveSettings(); }
      A.showView("sea");
      if (window.PPStarsea) window.PPStarsea.render();
    };
    $("home-season").addEventListener("click", openZone);
    $("home-season").addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && e.target === this) { e.preventDefault(); openZone(); } });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && dexSeason) closeSeasonDex(); });
    // My planet: tap a level badge for its levels (the + and − buttons only step it).
    document.querySelectorAll(".levels-row .lv-badge").forEach(function (b) {
      const st = b.querySelector("[data-step]");
      if (!st) return;
      b.classList.add("sk-link");
      b.addEventListener("click", function (e) { if (!e.target.closest("button")) openLevels(st.dataset.step, true); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && lvOpen) closeLevels(); });
    // The day can turn over while the app stays open.
    setInterval(function () { if (A.settings.daily && A.settings.daily.day !== dayKey()) { renderDaily(); renderSeason(); } }, 60000);
    // Profile › Daily tasks on Home: shows and sets the same switch as Edit › Hide the whole list.
    const dailySwitch = $("set-daily");
    if (dailySwitch) dailySwitch.addEventListener("change", function () { daily().off = !dailySwitch.checked; saveDaily(); });
    document.addEventListener("ppview", function (e) { if (e.detail === "settings") syncDailySetting(); });
    syncDailySetting();
    render();
  }
  // "Plan my day": a card tucked behind Daily tasks, its top edge showing like a folder tab.
  document.addEventListener("click", function (e) { if (e.target.closest("#hd-plantab") && A) A.showView("itin"); });
  window.PPHome = { render: render, dayKey: dayKey, daily: daily, tasks: function () { return A ? flatTasks() : []; }, isDone: function (id) { return isDoneId(id); }, setDone: function (id, on) { setDoneId(id, on); },
    drawTasks: drawTasks, mustItems: function () { return mustItems(); }, otherItems: function (k) { return otherItems(k); }, isMust: isMust, glenn: function () { return A ? glenn() : { sets: [], wish: [] }; }, renderDaily: function () { renderDaily(); }, renderSeason: function () { if (A) renderSeason(); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
