// First use: a 4-step welcome the very first time the app opens, then a few tip bubbles the first time
// each page opens (1 for simple pages, up to 3 for the busier tools). Everything can be skipped, and
// Profile › "Show the tips again" replays it all. Remembered on this device only (pp.onboard.v1).
// People who already had data when this arrived never see it unless they ask.
(function () {
  "use strict";
  const STORE = "pp.onboard.v1";
  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch (e) { return null; } }
  function keep() { localStorage.setItem(STORE, JSON.stringify(st)); }
  let st = load();
  if (!st) { st = window.PP_FRESH ? { w: 0, s: {} } : { w: 1, s: { all: 1 } }; keep(); }
  if (!st.s) st.s = {};

  let A = null;
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---------- Tips: page -> [[selector(s), text], ...] ----------
  // A step: [selector(s), text, options]. open: tapping Next also taps the target (opens a row);
  // optional: skipped when nothing on screen matches.
  const TIPS = {
    itin: [["#it-objs", "Select up to 2 objectives: the first one leads the plan."]],
    home: [["#hd-plantab", "Tap here each day: your to-do list, built from your objectives."],
      ["#catch-fab", "On every screen: Catch (what bites now) and Gather (wood, ore…). Tap what you got: +1 in your basket or toolbox.", { optional: true }]],
    collection: [
      ["#cat-switch", "Pick a part of your Omnidex: fish, bugs, plants, clothes, furniture, vignettes and more."],
      ["#col-groups .spot-tiles .tile:nth-child(2), #col-groups .tiles .tile, #col-groups .acc-head", "Pick a spot or a collection to see what lives there.", { open: true, optional: true }],
      ["#col-groups .row-main", "Tap the circle once you have it. Tap the row to see details.", { open: true }],
      ["#col-groups .row.open .row-details", "Where to find it, its sell price, its collection and the best quality you caught.", { optional: true }]
    ],
    recipes: [
      ["#col-groups .tiles .tile:nth-child(2), #col-groups .tiles .tile", "Pick a group to see its recipes.", { open: true, optional: true }],
      ["#col-groups .row-main", "Tap a recipe to see its details.", { open: true }],
      ["#col-groups .row.open .qpick", "Choose your proficiency level: the sell price depends on it.", { optional: true }]
    ],
    furniture: [
      ["#furn-groups .plant-group-head[aria-expanded=\"false\"] .wgsign, #furn-groups .plant-group-head .wgsign", "Tap + to see the sell prices.", { optional: true }]
    ],
    cards: [
      ["#furn-groups .wpiece .cicons .cicon:nth-child(1)", "Tick it when it's available to you.", { optional: true }],
      ["#furn-groups .wpiece .cicons .cicon:nth-child(2)", "Tick it once you've crafted it.", { optional: true }],
      ["#furn-groups .wpiece .cadd", "Add it to your To craft list.", { optional: true }]
    ],
    cook: [
      ["#basket-panel, #basket-home", "Tick the ingredients you have: they go into your basket."],
      ["#cook-switch", "Cook now: dishes your basket can make. Plan a dish: what you need for one. Best Strength: the most Strength for the Dough the dish would sell for."]
    ],
    dough: [
      ["#dough-switch", "Pick how you want to make money: sell a dish or sell a craft."],
      ["#sale-market", "Type today's Greenmarket prices here for better advice.", { optional: true }],
      ["#sale-log summary", "Log your sales to check and improve accuracy.", { optional: true }]
    ],
    toolbox: [["#tb-tabs, #tb-mats", "Tick the materials you have."]],
    craft: [["#xcan, #craft-sub", "Craft now: what your toolbox can make. Plan a piece: what you need for one."]],
    grow: [
      ["#field-new, #fields", "Add your fields, then set their size and shape."],
      ["#grow-tools", "Pick Plant, then tap or drag over plots to log what you planted."],
      ["#brush-crops", "Tap a crop to plant it. Greyed = no seeds: tap it once you have some, hold a crop when you run out.", { optional: true }],
      ["#grow-tools [data-tool=\"mark\"]", "Mark specific crops once grown to add them to your Cook basket."],
      ["#grow-title", "Suggestions show here and faded on your fields: tap Plant this once planted."]
    ],
    breed: [
      ["#br-root .seg", "Crops plans your fields, Breed flowers plans your flower beds (save them in My beds to track new hybrids), Dyes finds hair colours."]
    ],
    // v254: Breed flowers' own tips, shown when you open it (they used to be skipped on Crops).
    flowers: [
      [".plant-tabs, .br-tree", "Pick a flower to see which colours cross into which.", { optional: true }],
      [".br-stock summary", "Enter how many stems you have.", { optional: true }]
    ],
    sea: [[".sea-map, #sea-root", "Islet info stays hidden until you've docked there once."]],
    neighbors: [["#nb-root .nb-head, #nb-root", "Tap a neighbor to log meeting them, Bond and gifts."]],
    settings: [[".levels-row", "Keep your levels up to date: the advice depends on them."]]
  };

  function visible(e) { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest("[hidden]"); }
  function find(sel) {
    const parts = sel.split(",").map(function (x) { return x.trim(); });
    for (let i = 0; i < parts.length; i++) {
      const list = document.querySelectorAll(parts[i]);
      for (let j = 0; j < list.length; j++) if (visible(list[j])) return list[j];
    }
    return null;
  }

  let tour = null;   // { key, steps, i, box, ring, bubble }
  function endTour(skipAll) {
    if (!tour) return;
    tour.keys.forEach(function (k) { st.s[k] = 1; }); keep();
    tour.box.remove();
    window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true);
    tour = null;
    later(current());   // the page may have changed under the tip (e.g. Dough › What to grow)
  }
  // Which tip sets fit the screen now, in order (the first one not seen yet shows).
  function shown(id) { const e = document.getElementById(id); return !!e && !e.hidden && !e.closest("[hidden]"); }
  function current() {
    const v = document.documentElement.dataset.view || "home";
    if (v === "collection") return [A && A.cat && A.cat() === "recipes" ? "recipes" : "collection"];
    if (v === "dough") return shown("craft-view") ? ["dough", "toolbox"] : ["dough"];
    if (v === "breed") return shown("grow-view") ? ["breed", "grow"] : shown("br-credit") ? ["breed", "flowers"] : ["breed"];
    if (v === "craft") return ["toolbox", "craft"];
    if (v === "furniture") { const m = document.querySelector("#furn-mode .active"); return [m && m.dataset.mode === "cards" ? "cards" : "furniture"]; }
    return [v];
  }
  function place() {
    if (!tour) return;
    const t = tour.target, b = tour.bubble, ring = tour.ring;
    const vw = window.innerWidth, vh = window.innerHeight;
    if (!t) { ring.hidden = true; b.style.left = Math.max(12, (vw - b.offsetWidth) / 2) + "px"; b.style.top = Math.max(12, (vh - b.offsetHeight) / 2) + "px"; b.dataset.arrow = ""; return; }
    const r = t.getBoundingClientRect(), pad = 6;
    ring.hidden = false;
    ring.style.left = (r.left - pad) + "px"; ring.style.top = (r.top - pad) + "px";
    ring.style.width = (r.width + pad * 2) + "px"; ring.style.height = Math.min(r.height + pad * 2, vh * 0.6) + "px";
    const bw = b.offsetWidth, bh = b.offsetHeight;
    let left = Math.min(vw - bw - 12, Math.max(12, r.left + r.width / 2 - bw / 2));
    const below = r.top + Math.min(r.height, vh * 0.6) + pad + 14;
    let top, arrow;
    if (below + bh < vh - 90) { top = below; arrow = "up"; }
    else if (r.top - pad - 14 - bh > 12) { top = r.top - pad - 14 - bh; arrow = "down"; }
    else { top = Math.max(12, vh - bh - 100); arrow = ""; }
    b.style.left = left + "px"; b.style.top = top + "px"; b.dataset.arrow = arrow;
    b.style.setProperty("--ax", Math.min(bw - 24, Math.max(24, r.left + r.width / 2 - left)) + "px");
  }
  function showStep() {
    const s = tour.steps[tour.i];
    const t = find(s[0]);
    if (!t && s[2] && s[2].optional) { if (tour.i < tour.steps.length - 1) { tour.i++; showStep(); } else endTour(); return; }
    tour.target = t;
    if (t) t.scrollIntoView({ block: "center", behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
    tour.text.textContent = s[1];
    tour.count.textContent = tour.steps.length > 1 ? (tour.i + 1) + "/" + tour.steps.length : "";
    tour.next.textContent = tour.i < tour.steps.length - 1 ? "Next" : "Got it";
    requestAnimationFrame(place);
    setTimeout(place, 250);
  }
  // v254: every tip set not seen yet for this screen runs as ONE tour (Craft: toolbox + craft = 1/2, 2/2), and
  // optional steps with nothing to point at are dropped first so the count is right (Planting no longer shows 1/3
  // and then jumps to a new 1/7). Steps right after an "open" step are checked when they come (the click makes them).
  function startTour(keys) {
    const ks = [].concat(keys).filter(function (k) { return !st.s[k] && TIPS[k]; });
    if (tour || !st.w || st.s.all || !ks.length) return;
    let steps = [];
    ks.forEach(function (k) { steps = steps.concat(TIPS[k]); });
    steps = steps.filter(function (s, i) { return !(s[2] && s[2].optional) || (i && steps[i - 1][2] && steps[i - 1][2].open) || find(s[0]); });
    if (!steps.length) { ks.forEach(function (k) { st.s[k] = 1; }); keep(); return; }
    if (document.querySelector(".ob-welcome")) return;
    const box = el("div", "ob-layer");
    const ring = el("div", "ob-ring");
    const bubble = el("div", "ob-bubble"); bubble.setAttribute("role", "dialog"); bubble.setAttribute("aria-live", "polite");
    const text = el("p", "ob-text");
    const foot = el("div", "ob-foot");
    const count = el("span", "ob-count");
    const skip = el("button", "ob-skip", "Skip"); skip.type = "button";
    const next = el("button", "ob-next", "Next"); next.type = "button";
    foot.appendChild(count); foot.appendChild(skip); foot.appendChild(next);
    bubble.appendChild(text); bubble.appendChild(foot);
    box.appendChild(ring); box.appendChild(bubble);
    document.body.appendChild(box);
    tour = { keys: ks, steps: steps, i: 0, box: box, ring: ring, bubble: bubble, text: text, count: count, next: next };
    function advance() {
      if (!tour) return;
      const s = tour.steps[tour.i];
      if (s[2] && s[2].open && tour.target) tour.target.click();   // e.g. opens the row the next tip is about
      if (tour.i < tour.steps.length - 1) { tour.i++; setTimeout(showStep, s[2] && s[2].open ? 200 : 0); } else endTour();
    }
    skip.addEventListener("click", function (e) { e.stopPropagation(); endTour(true); });
    next.addEventListener("click", function (e) { e.stopPropagation(); advance(); });
    box.addEventListener("click", advance);   // a tap anywhere moves on
    window.addEventListener("resize", place); window.addEventListener("scroll", place, true);
    showStep();
  }
  function later(key) { setTimeout(function () { startTour(key); }, 450); }

  // Pages: the app tells us which page opened; Crops (What to grow) is a part of the Planting page.
  document.addEventListener("ppview", function (e) {
    if (tour) endTour();
    later(current());
  });
  // Sub-tabs that change the tips without changing the page: Planting › Crops, Dough › Best craft, Omnidex categories.
  function watchGrow() {
    ["grow-view", "craft-view", "br-credit"].forEach(function (id) {
      const g = document.getElementById(id);
      if (g) new MutationObserver(function () { if (!g.hidden) later(current()); }).observe(g, { attributes: true, attributeFilter: ["hidden"] });
    });
    const cs = document.getElementById("cat-switch");
    if (cs) cs.addEventListener("click", function () { later(current()); });
    const fm = document.getElementById("furn-mode");
    if (fm) fm.addEventListener("click", function () { later(current()); });
  }

  // ---------- Habitat legend: which icon is which spot (Catch now, Omnidex creatures) ----------
  function habitats() {
    const D = window.PP_DATA || {}, seen = {}, out = [];
    ["fish", "bugs", "shore"].forEach(function (k) { (D[k] || []).forEach(function (x) { const l = x[1]; if (l && !seen[l] && window.PP_ICONS && window.PP_ICONS[l]) { seen[l] = 1; out.push(l); } }); });
    return out.sort();
  }
  function legend(id) {
    const d = el("details", "hab-legend"); d.id = id;
    const sm = el("summary"); sm.appendChild(el("span", "hab-i", "i")); sm.appendChild(document.createTextNode("Habitat icons: which is which"));
    d.appendChild(sm);
    const g = el("div", "hab-grid");
    habitats().forEach(function (l) { const r = el("div", "hab-row"); r.appendChild(A.icon(l)); r.appendChild(el("span", null, l)); g.appendChild(r); });
    d.appendChild(g);
    return d;
  }
  function addLegends() {
    const nl = document.getElementById("now-list"), cg = document.getElementById("col-groups");
    if (nl && !document.getElementById("hab-now")) nl.parentNode.insertBefore(legend("hab-now"), nl);
    if (cg && !document.getElementById("hab-col")) {
      const lg = legend("hab-col");
      cg.parentNode.insertBefore(lg, cg);
      const sync = function () { lg.hidden = A.cat && A.cat() === "recipes"; };
      new MutationObserver(sync).observe(cg, { childList: true });
      sync();
    }
  }

  // ---------- Welcome ----------
  function welcome() {
    if (document.querySelector(".ob-welcome")) return;
    const S = A.settings, R = A.levelRange || { luca: [0, 40], chef: [1, 10], farming: [1, 12] };
    const box = el("div", "ob-welcome"); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    const card = el("div", "ob-card");
    box.appendChild(card);
    document.body.appendChild(box);
    let step = 0;
    function finish(goRestore) {
      st.w = 1; keep();
      A.saveSettings();
      box.remove();
      if (goRestore) {
        st.s.home = 1; keep();
        A.showView("settings");
        setTimeout(function () {
          const t = find("#cloud:not([hidden]), .quiet");
          if (t) t.scrollIntoView({ block: "center" });
          TIPS.restore = [["#cloud", "Saved to Google Drive before? Connect the same account here."],
                          [".quiet-row:has(#btn-export), #btn-export", "Or tap Import to load a backup file."]];
          startTour("restore");
          st.s.all = 1; keep();   // they know the app: no page tips (Profile › Show the tips again brings them back)
        }, 400);
        return;
      }
      location.reload();   // everything redraws with your galaxy and levels; Home then shows its first tip
    }
    function dots() {
      const d = el("div", "ob-dots");
      for (let i = 0; i < 4; i++) d.appendChild(el("span", i === step ? "on" : ""));
      return d;
    }
    function head() {
      const h = el("div", "ob-top");
      h.appendChild(dots());
      const sk = el("button", "ob-skip", "Skip"); sk.type = "button";
      sk.addEventListener("click", function () { finish(false); });
      h.appendChild(sk);
      return h;
    }
    function stepper(label, k) {
      const row = el("div", "ob-lv");
      row.appendChild(el("span", "ob-lvname", label));
      const m = el("button", "ob-sbtn", "−"), v = el("b", null, String(S[k])), p = el("button", "ob-sbtn", "+");
      m.type = p.type = "button";
      m.setAttribute("aria-label", label + " down"); p.setAttribute("aria-label", label + " up");
      function set(n) { const r = R[k]; S[k] = Math.max(r[0], Math.min(r[1], n)); v.textContent = String(S[k]); }
      m.addEventListener("click", function () { set(S[k] - 1); });
      p.addEventListener("click", function () { set(S[k] + 1); });
      row.appendChild(m); row.appendChild(v); row.appendChild(p);
      return row;
    }
    function nav(nextLabel) {
      const f = el("div", "ob-nav");
      if (step > 0) { const b = el("button", "btn small light", "Back"); b.type = "button"; b.addEventListener("click", function () { step--; draw(); }); f.appendChild(b); }
      const n = el("button", "btn small", nextLabel || "Next"); n.type = "button";
      n.addEventListener("click", function () { if (step < 3) { step++; draw(); } else finish(false); });
      f.appendChild(n);
      return f;
    }
    function draw() {
      card.replaceChildren();
      if (step === 0) {
        card.appendChild(dots());
        const img = el("img", "ob-logo"); img.src = "icons/icon.svg"; img.alt = "";
        card.appendChild(img);
        card.appendChild(el("h2", null, "Welcome to Petit Planet Guide"));
        card.appendChild(el("p", null, "Your guide and tracker for Petit Planet: what to catch, cook, grow and collect, day by day."));
        const go = el("button", "btn", "Start"); go.type = "button";
        go.addEventListener("click", function () { step = 1; draw(); });
        const old = el("button", "linkish ob-old", "I already use this app"); old.type = "button";
        old.addEventListener("click", function () { finish(true); });
        const f = el("div", "ob-nav col"); f.appendChild(go); f.appendChild(old);
        card.appendChild(f);
      } else if (step === 1) {
        card.appendChild(head());
        card.appendChild(el("h2", null, "About you"));
        const lab = el("label", "ob-field", "Your name (optional)");
        const inp = document.createElement("input"); inp.type = "text"; inp.maxLength = 24; inp.placeholder = "Traveler"; inp.value = S.name || "";
        inp.addEventListener("input", function () { S.name = inp.value.trim(); });
        lab.appendChild(inp); card.appendChild(lab);
        card.appendChild(el("p", "ob-q", "Your galaxy"));
        const seg = el("div", "seg galaxy-seg ob-gal");
        [["hexia", "Hexia"], ["taffeh", "Taffeh"]].forEach(function (g) {
          const b = el("button", "g-" + g[0] + (S.galaxy === g[0] ? " active" : "")); b.type = "button";
          b.appendChild(el("span", "gsym")); b.appendChild(document.createTextNode(g[1]));
          b.setAttribute("aria-pressed", S.galaxy === g[0] ? "true" : "false");
          b.addEventListener("click", function () { S.galaxy = g[0]; draw(); });
          seg.appendChild(b);
        });
        card.appendChild(seg);
        card.appendChild(nav());
      } else if (step === 2) {
        card.appendChild(head());
        card.appendChild(el("h2", null, "Your levels"));
        card.appendChild(el("p", "ob-small", "From your game. The advice depends on them. The other skills can be set later in Profile."));
        card.appendChild(stepper("Luca Arbor (planet)", "luca"));
        card.appendChild(stepper("Farming", "farming"));
        card.appendChild(stepper("Cooking", "chef"));
        card.appendChild(nav());
      } else {
        card.appendChild(head());
        card.appendChild(el("h2", null, "What's where"));
        [["icons/nav-home.png", "Home", "Your day: to-do list, neighbors, what to plan."],
         ["icons/nav-omnidex.png", "Omnidex", "Tick what you've caught and collected."],
         ["icons/nav-tools.png", "Tools", "Cook, sell, grow, breed, craft, Starsea."],
         ["icons/nav-catch.png", "The net", "On every screen: what you can catch now. Tap what you caught."]].forEach(function (x) {
          const r = el("div", "ob-where");
          const i = el("img"); i.src = x[0]; i.alt = "";
          const t = el("div"); t.appendChild(el("b", null, x[1])); t.appendChild(el("span", null, x[2]));
          r.appendChild(i); r.appendChild(t); card.appendChild(r);
        });
        card.appendChild(el("p", "ob-small", "Little tips will show the first time you open each page."));
        card.appendChild(nav("Let's go"));
      }
    }
    draw();
  }

  // Profile › Show the tips again
  function replayButton() {
    const quiet = document.querySelector("#view-settings .quiet");
    if (!quiet || document.getElementById("ob-replay")) return;
    const row = el("div", "quiet-row");
    row.appendChild(el("span", "quiet-title", "Tips"));
    const b = el("button", "btn small light", "Show the tips again"); b.type = "button"; b.id = "ob-replay";
    b.addEventListener("click", function () { st = { w: 0, s: {} }; keep(); A.showView("home"); welcome(); });
    row.appendChild(b);
    quiet.insertBefore(row, quiet.firstChild);
  }

  function start() {
    A = window.PPApp;
    replayButton();
    watchGrow();
    addLegends();
    if (!st.w) welcome();
    else later(current());
  }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
})();
