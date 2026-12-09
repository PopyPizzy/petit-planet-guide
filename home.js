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
    ["deals", "Buy the Daily Deals"], ["glenn", "Check Glenn's Goods"], ["event", "Star Market event"]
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
  // Jars of Luca to reach a level (known up to Lv. 14: 20 each, 35 for Lv. 5 and Lv. 10),
  // and the levels that first need a Memo task done (shown on a white band in the game).
  function jarsFor(l) { return l > 14 ? null : (l === 5 || l === 10 ? 35 : 20); }
  const MEMO = { 21: "Luca: Starbloom Meadows" };
  function plotsAt(l) { return l < 2 ? 0 : 35 + 5 * PLOT_UP.filter(function (x) { return x <= l; }).length; }

  function el(tag, cls, text) { return A.el(tag, cls, text); }

  // ---------- level badges (drawn here, after the game's skill emblems) ----------
  const NS = "http://www.w3.org/2000/svg";
  function svg(markup) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 64 64");
    s.setAttribute("class", "sk-emblem");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = markup;
    return s;
  }
  function badge(kind, n) {
    const big = String(n).length > 1 ? 22 : 27;
    if (kind === "chef") {
      // gold cupcake-case badge: scalloped round top, ribbed case
      return svg(
        '<defs><linearGradient id="bgC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#f2a93b"/></linearGradient></defs>' +
        '<path d="M8 30 C8 12 56 12 56 30 L52 54 Q32 60 12 54 Z" fill="url(#bgC)" stroke="#c9792b" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M10 33 Q14 28 18 33 Q22 28 26 33 Q30 28 34 33 Q38 28 42 33 Q46 28 50 33 Q53 29 55 32" fill="none" stroke="#e08a2c" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M19 36 L20 53 M27 37 L27.5 55 M37 37 L36.5 55 M45 36 L44 53" stroke="#e59a36" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
        '<ellipse cx="22" cy="20" rx="6" ry="3" fill="#fff6c8" opacity=".8"/>' +
        '<text x="32" y="25" text-anchor="middle" font-size="10" font-weight="900" fill="#a2561c">Level</text>' +
        '<text x="32" y="50" text-anchor="middle" font-size="' + big + '" font-weight="900" fill="#7a3f14" stroke="#fff3c4" stroke-width="2.2" paint-order="stroke">' + n + '</text>');
    }
    if (kind === "farming") {
      // lime ribbon banner with folded tails
      return svg(
        '<path d="M3 26 L13 26 L13 44 L3 44 L8 35 Z" fill="#a9c43c" stroke="#7d9a22" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M61 26 L51 26 L51 44 L61 44 L56 35 Z" fill="#a9c43c" stroke="#7d9a22" stroke-width="2" stroke-linejoin="round"/>' +
        '<rect x="9" y="20" width="46" height="26" rx="9" fill="#dbe664" stroke="#8fae2a" stroke-width="2.5"/>' +
        '<rect x="13" y="23" width="20" height="4" rx="2" fill="#f3f7b0" opacity=".8"/>' +
        '<text x="32" y="40" text-anchor="middle" font-size="' + (String(n).length > 1 ? 14 : 16) + '" font-weight="900" fill="#4a3a28">Lv. ' + n + '</text>');
    }
    if (kind === "delivery") {
      // light-blue shield
      return svg(
        '<path d="M32 5 L55 13 L55 34 Q55 52 32 60 Q9 52 9 34 L9 13 Z" fill="#cdeef5" stroke="#5db4d3" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M32 10 L50 16.5 L50 33" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
        '<text x="32" y="25" text-anchor="middle" font-size="10" font-weight="900" fill="#3f8db0">Level</text>' +
        '<text x="32" y="50" text-anchor="middle" font-size="' + big + '" font-weight="900" fill="#25607e">' + n + '</text>');
    }
    // planet: green leaf badge
    return svg(
      '<path d="M32 4 C50 10 60 26 56 42 C52 56 40 60 32 60 C24 60 12 56 8 42 C4 26 14 10 32 4 Z" fill="#a9db7e" stroke="#5f9e3a" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M32 9 L32 22" stroke="#5f9e3a" stroke-width="2.2" stroke-linecap="round"/>' +
      '<ellipse cx="21" cy="20" rx="5" ry="3" fill="#e4f6c8" opacity=".85" transform="rotate(-30 21 20)"/>' +
      '<text x="32" y="33" text-anchor="middle" font-size="10" font-weight="900" fill="#3f7a22">Level</text>' +
      '<text x="32" y="54" text-anchor="middle" font-size="' + big + '" font-weight="900" fill="#2d5a17" stroke="#effbe0" stroke-width="2.2" paint-order="stroke">' + n + '</text>');
  }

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
    text.appendChild(el("span", "hb-planet", s.planetName || "Your planet"));
    text.appendChild(el("span", "hb-sub", (s.name ? s.name + " · " : "") + (s.galaxy === "taffeh" ? "Taffeh" : "Hexia") +
      " · Luca Arbor Lv. " + s.luca));
    if (!s.planetName) text.appendChild(el("span", "hb-hint", "Tap to name your planet"));
    box.appendChild(text);
    const g = el("img", "hb-galaxy");
    g.src = "icons/galaxy-" + (s.galaxy === "taffeh" ? "taffeh" : "hexia") + ".png"; g.alt = s.galaxy === "taffeh" ? "Taffeh" : "Hexia";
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
  let editing = false, showTicked = false;
  function saveDaily() { A.saveSettings(); renderDaily(); }
  function renderDaily() {
    const d = daily(), box = $("home-daily");
    box.hidden = !!d.off;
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
    const go = el("button", "btn small", "Open Catch now");
    go.type = "button";
    go.addEventListener("click", function () { A.showView("now"); });
    box.appendChild(go);
  }

  // ---------- skills ----------
  function card(kind, key, name, lv, needs, reward) {
    const c = el("div", "sk-card k-" + kind);
    const top = el("div", "sk-top");
    top.appendChild(badge(kind, lv));
    const id = el("div", "sk-id");
    id.appendChild(el("span", "sk-name", name));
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
      if (MEMO[L1]) pn.push(["Memo task: " + MEMO[L1], false]);
      const bits = [];
      if (PLOT_UP.indexOf(L1) !== -1) bits.push("+5 farm plots");
      if (AREA_UP[L1]) bits.push(AREA_UP[L1]);
      const np = PLOT_UP.filter(function (x) { return x > L1; })[0];
      pr = bits.length ? "Lv. " + L1 + ": " + bits.join(" · ") : (np ? "+5 farm plots at Lv. " + np : "");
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

    // Delivery
    const V = s.delivery || 1, vn = DELIVERY[V + 1];
    grid.appendChild(card("delivery", "delivery", "Delivery", V,
      vn ? [["Complete " + DELIVERY_ORDERS[V + 1] + " orders in total"]] : null,
      vn ? "Lv. " + (V + 1) + ": " + vn : ""));

    box.appendChild(grid);
    box.appendChild(el("p", "hint", "Use + and − when you level up in the game."));
  }

  // ---------- Plants tile (next to Fish, Bugs, Shore and Recipes) ----------
  function renderPlantsTile() {
    const host = $("home-tiles");
    if (!host || !window.PPPlants) return;
    const p = window.PPPlants.progress();
    const t = el("button", "tile");
    t.type = "button";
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
    renderBanner();
    renderDaily();
    renderFinish();
    renderSkills();
    renderPlantsTile();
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
    // The day can turn over while the app stays open.
    setInterval(function () { if (A.settings.daily && A.settings.daily.day !== dayKey()) renderDaily(); }, 60000);
    render();
  }
  window.PPHome = { render: render };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
