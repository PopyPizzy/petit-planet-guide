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
    4: ["Harvest 40 crops · 2 Strange crops", "Melon and Corn seeds · mixing 30 → 35"],
    5: ["Harvest 40 crops · 2 Plump crops", "Cabbage and Eggplant seeds · FastGro fertilizer · mixing 35 → 40"],
    6: ["Harvest 60 crops", "Dreamcrown crops · Cucumber and Strawberry seeds · mixing 40 → 45"],
    7: ["Harvest 180 crops", "Seeds · fertilizer mixing 45 → 50"],
    8: ["Harvest 180 crops · 5 Strange crops", "Seeds · fertilizer mixing 50 → 55"],
    9: ["Harvest 250 crops · fertilize 80 times", "Seeds · fertilizer mixing 55 → 60"],
    10: ["Harvest 300 crops · fertilize 100 times", "Seeds · fertilizer mixing 60 → 65"],
    11: ["Harvest 10 Strange and 10 Plump crops", "Seeds · fertilizer mixing 65 → 70"],
    12: ["Harvest 350 crops · 1 Dreamcrown crop", "Radiant Dreamcrown crops · a title · mixing 70 → 75"]
  };
  // Delivery (StarDash): what each level brings. Orders needed: as the game shows it.
  const DELIVERY = {
    1: "StarDash Helmet and Backpack", 2: "More orders a day", 3: "Higher-paying orders more likely",
    4: "Orders from unknown planets", 5: "Better delivery pay", 6: "Higher-paying orders more often · StarDash Uniform",
    7: "Better delivery pay", 8: "Higher-paying orders more often · Title: The Rain-or-Shine Paragon"
  };
  // Luca Arbor: +5 farm plots at these levels, and new places to catch things.
  const PLOT_UP = [3, 6, 8, 11, 16, 18, 21, 22, 26, 27, 29];
  const AREA_UP = { 1: "Coastal Waters & shore-dwellers", 13: "Highland (Mountain Lake, Waterfall, cliffs)" };
  function plotsAt(l) { return l < 2 ? 0 : 35 + 5 * PLOT_UP.filter(function (x) { return x <= l; }).length; }

  function el(tag, cls, text) { return A.el(tag, cls, text); }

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
  let editing = false;
  function saveDaily() { A.saveSettings(); renderDaily(); }
  function renderDaily() {
    const d = daily(), box = $("home-daily");
    box.hidden = !!d.off;
    box.replaceChildren();
    if (d.off) return;
    const shown = DAILY.filter(function (t) { return editing || d.hidden.indexOf(t[0]) === -1; });
    const left = DAILY.filter(function (t) { return d.hidden.indexOf(t[0]) === -1; });
    const n = left.filter(function (t) { return d.done.indexOf(t[0]) !== -1; }).length;
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Daily tasks"));
    head.appendChild(el("span", "count", n + "/" + left.length));
    const ed = el("button", "hd-edit", editing ? "Done" : "Edit");
    ed.type = "button";
    ed.addEventListener("click", function () { editing = !editing; renderDaily(); });
    head.appendChild(ed);
    box.appendChild(head);
    const ul = el("ul", "hd-list");
    shown.forEach(function (t) {
      const li = el("li");
      const hidden = d.hidden.indexOf(t[0]) !== -1, done = d.done.indexOf(t[0]) !== -1;
      const b = el("button", "hd-task" + (done ? " done" : "") + (hidden ? " off" : ""));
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
          saveDaily();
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
    } else box.appendChild(el("p", "hint", "Clears at 6:00 server time."));
  }
  function syncDailySetting() { const c = $("set-daily"); if (c) c.checked = !daily().off; }

  // ---------- collections you could finish right now ----------
  function renderFinish() {
    const box = $("home-finish");
    box.replaceChildren();
    const now = A.catchableNow();
    const last = [], two = {};
    now.items.forEach(function (it) {
      const s = A.setOf(it);
      if (!s) return;
      const m = A.setState(s).missing;
      if (m.length === 1) last.push({ it: it, set: s });
      else if (m.length === 2) { (two[s.name] = two[s.name] || { set: s, out: [] }).out.push(it); }
    });
    const twos = Object.keys(two).map(function (k) { return two[k]; });
    box.hidden = !last.length && !twos.length;
    if (box.hidden) return;
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Finish a collection now"));
    box.appendChild(head);
    box.appendChild(el("p", "hint", "Out right now: " + now.time + ", " + now.season + ", " +
      (now.weather === "clear" ? "clear sky" : now.weather) + " (the weather you last picked in Catch now)."));
    const ul = el("ul", "hf-list");
    last.forEach(function (x) {
      const li = el("li", "hf-last");
      li.appendChild(A.icon("star"));
      li.appendChild(el("b", null, x.it.name));
      li.appendChild(el("span", null, " completes " + x.set.name));
      ul.appendChild(li);
    });
    twos.forEach(function (x) {
      const li = el("li", "hf-two");
      li.appendChild(el("span", null, x.set.name + ": 2 to go — " + x.out.map(function (i) { return i.name; }).join(" and ") +
        (x.out.length === 2 ? " (both out now)" : " is out now")));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    const go = el("button", "btn small", "Open Catch now");
    go.type = "button";
    go.addEventListener("click", function () { A.showView("now"); });
    box.appendChild(go);
  }

  // ---------- skills ----------
  function noteInput(key, placeholder) {
    const inp = el("input", "sk-note");
    inp.type = "text"; inp.maxLength = 40; inp.placeholder = placeholder;
    inp.setAttribute("aria-label", "Your progress");
    const notes = A.settings.skillNote && typeof A.settings.skillNote === "object" ? A.settings.skillNote : (A.settings.skillNote = {});
    inp.value = notes[key] || "";
    inp.addEventListener("change", function () { notes[key] = inp.value.trim(); A.saveSettings(); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") inp.blur(); });
    return inp;
  }
  function skillRow(img, title, lines, key, placeholder) {
    const row = el("div", "sk-row");
    const pic = el("img", "sk-badge"); pic.src = img; pic.alt = "";
    row.appendChild(pic);
    const body = el("div", "sk-body");
    body.appendChild(el("span", "sk-title", title));
    lines.forEach(function (l) {
      const p = el("span", "sk-line" + (l[0] ? " " + l[0] : ""));
      if (l[1]) p.appendChild(el("b", null, l[1]));
      p.appendChild(document.createTextNode(l[2]));
      body.appendChild(p);
    });
    if (key) body.appendChild(noteInput(key, placeholder));
    row.appendChild(body);
    return row;
  }
  function renderSkills() {
    const s = A.settings, box = $("home-skills");
    box.replaceChildren();
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Skills & levels"));
    const ed = el("button", "hd-edit", "Change");
    ed.type = "button";
    ed.addEventListener("click", function () { A.showView("settings"); });
    head.appendChild(ed);
    box.appendChild(head);

    // Planet
    const L = s.luca, nextPlots = PLOT_UP.filter(function (x) { return x > L; })[0];
    const nextArea = Object.keys(AREA_UP).map(Number).filter(function (x) { return x > L; })[0];
    const pl = [[null, null, plotsAt(L) + " farm plots"]];
    if (nextPlots) pl.push(["next", "Lv. " + nextPlots + ": ", "+5 farm plots"]);
    if (nextArea) pl.push(["next", "Lv. " + nextArea + ": ", AREA_UP[nextArea]]);
    box.appendChild(skillRow("icons/nav-planet.png", "Luca Arbor · Lv. " + L, pl, "luca", "What the next level needs"));

    // Cooking
    const C = s.chef, cn = COOK[C + 1];
    const learned = A.learnedRecipes().length;
    const cl = cn ? [["next", "Lv. " + (C + 1) + ": ", cn[1]], ["need", "Needs: ", cn[0] + (cn[2] ? " (you've learned " + learned + ")" : "")]]
      : [[null, null, "Top level reached ✦"]];
    box.appendChild(skillRow("icons/nav-cook.png", "Cooking · Lv. " + C, cl, "chef", "Current EXP, e.g. 31/300"));

    // Farming
    const F = s.farming, fp = FARM[F];
    const fl = fp ? [["need", "Lv. " + F + " tasks: ", fp[0]], ["next", "Then: ", fp[1]]] : [[null, null, "Top level reached ✦"]];
    box.appendChild(skillRow("icons/skill-farming.png", "Farming · Lv. " + F, fl, "farming", "Your task progress, e.g. 12/40"));

    // Delivery
    const V = s.delivery || 1, vn = DELIVERY[V + 1];
    const vl = vn ? [["next", "Lv. " + (V + 1) + ": ", vn], ["need", "Needs: ", "more completed orders (the game shows how many)"]]
      : [[null, null, "Top level reached ✦"]];
    box.appendChild(skillRow("icons/skill-delivery.png", "Delivery · Lv. " + V, vl, "delivery", "e.g. 2 more orders"));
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
