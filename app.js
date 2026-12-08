(function () {
  "use strict";

  const STORE_CAUGHT = "pp.caught.v1";
  const STORE_SETTINGS = "pp.settings.v1";
  const STORE_NOW = "pp.now.v2";
  const STORE_COOK = "pp.cook.v1";
  const SERVER_UTC_OFFSET = 1; // Europe server (UTC+1)

  // ---------- Data ----------
  function creature(cat) {
    return function (r) {
      return { cat: cat, name: r[0], location: r[1], time: r[2], seasons: r[3], weather: r[4],
        where: r[5], rarity: r[6], price: r[7], unverified: !!r[8] };
    };
  }
  const D = window.PP_DATA;
  const DATA = {
    fish: (D.fish || []).map(creature("fish")),
    bugs: (D.bugs || []).map(creature("bugs")),
    shore: (D.shore || []).map(creature("shore")),
    recipes: (D.recipes || []).map(function (r) {
      return { cat: "recipes", name: r[0], type: r[1], level: r[2], from: r[3],
        ingredients: r[4], cookware: r[5], price: r[6] };
    })
  };
  const CAT_LABEL = { fish: "fish", bugs: "bugs", shore: "shore-dwellers", recipes: "recipes" };
  const CAT_ICON = { fish: "🐟", bugs: "🦋", shore: "🦀" };

  // Planet (Luca Arbor) level needed for each spot. Unlisted spots count as level 0.
  const AREA_LEVEL = {
    "River": 0, "Lowland Lake": 0,
    "Grassland": 0, "Aerial": 0, "Near Crops": 0, "Near Flowers": 0, "Near Shrubs": 0, "Tree Trunk": 0, "Ore": 0,
    "Coastal Waters": 1, "Shore": 1,
    "Mountain Lake": 13, "Waterfall Downstream": 13, "Near Cliffs": 13
  };
  const FREESTYLE_LEVEL = 3; // dishes with no level come from freestyle cooking (Cooking Lv. 3)

  const WHERE_LABEL = {
    "islets": "Islets",
    "islet-h83": "Islet H83 (Hexia zone)",
    "islet-t31": "Islet T31 (Taffeh zone)",
    "islet-snow": "Snowfall islet"
  };
  const TIME_LABEL = { all: "🕒 All day", day: "🌞 Day", night: "🌙 Night" };
  const SEASON_LABEL = { spring: "🌸 Spring", summer: "☀️ Summer", autumn: "🍂 Autumn", winter: "❄️ Winter" };
  const WEATHER_LABEL = { rainy: "🌧️ Rain only", snowy: "🌨️ Snow only" };

  // Ingredient kinds: a more precise kind also counts for the general one.
  const PARENTS = {
    "Freshwater Fish": ["Fish"], "Saltwater Fish": ["Fish"],
    "Red Fruit": ["Fruit"], "Yellow Fruit": ["Fruit"], "Green Fruit": ["Fruit"], "Blue Fruit": ["Fruit"],
    "Apple": ["Fruit"], "Plum": ["Fruit"], "Melon": ["Fruit"], "Mango": ["Fruit"], "Avocado": ["Fruit"],
    "Strawberry": ["Fruit"], "Blueberry": ["Fruit"], "Dragon Fruit": ["Fruit"], "Pineapple": ["Fruit"],
    "Passion Fruit": ["Fruit"], "Cactus Fruit": ["Fruit"],
    "Green Vegetable": ["Vegetable"], "Red Vegetable": ["Vegetable"], "Yellow Vegetable": ["Vegetable"],
    "Carrot": ["Vegetable"], "Tomato": ["Vegetable"], "Cabbage": ["Vegetable"], "Cucumber": ["Vegetable"],
    "Potato": ["Vegetable"], "Eggplant": ["Vegetable"],
    "Rice": ["Grain"], "Wheat": ["Grain"],
    "Shrimp": ["Seafood"], "Crab": ["Seafood"], "Shellfish": ["Seafood"], "Lobster": ["Seafood"], "Sea Urchin": ["Seafood"]
  };
  const INGREDIENT_GROUPS = [
    ["🐟 Fish & seafood", ["Fish", "Freshwater Fish", "Saltwater Fish", "Seafood", "Shrimp", "Crab", "Shellfish", "Lobster", "Sea Urchin"]],
    ["🍎 Fruit", ["Fruit", "Red Fruit", "Yellow Fruit", "Green Fruit", "Blue Fruit", "Apple", "Plum", "Melon", "Mango", "Avocado", "Strawberry", "Blueberry", "Dragon Fruit", "Pineapple", "Passion Fruit", "Cactus Fruit"]],
    ["🥕 Vegetables", ["Vegetable", "Green Vegetable", "Red Vegetable", "Yellow Vegetable", "Carrot", "Tomato", "Cabbage", "Cucumber", "Potato", "Eggplant", "Pepper", "Garlic", "Corn", "Bamboo Shoot", "Mushroom"]],
    ["🌾 Grain & more", ["Grain", "Rice", "Wheat", "Milk", "Egg", "Meat", "Flower"]]
  ];

  // ---------- Storage ----------
  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

  const caught = {};
  (function () {
    const raw = load(STORE_CAUGHT, {});
    Object.keys(DATA).forEach(function (k) { caught[k] = new Set(raw[k] || []); });
  })();
  const settings = Object.assign(
    { galaxy: "hexia", luca: 0, chef: 1, voyage: false, friends: false, secrets: [] },
    load(STORE_SETTINGS, {})
  );
  function saveCaught() {
    const out = {};
    Object.keys(caught).forEach(function (k) { out[k] = Array.from(caught[k]); });
    save(STORE_CAUGHT, out);
  }
  function saveSettings() { save(STORE_SETTINGS, settings); }

  // ---------- Availability (no spoilers) ----------
  function isHome(c) { return c.where === "all" || c.where === settings.galaxy; }
  function isAvailable(item) {
    if (item.cat === "recipes") {
      if (item.type === "Secret") return settings.secrets.indexOf(item.name) !== -1;
      const need = item.level == null ? FREESTYLE_LEVEL : item.level;
      return settings.chef >= need;
    }
    if (isHome(item)) {
      const need = AREA_LEVEL[item.location] || 0;
      return settings.luca >= need;
    }
    if (item.where === "hexia" || item.where === "taffeh") return !!settings.friends;
    return !!settings.voyage; // islets
  }
  function available(cat) { return DATA[cat].filter(isAvailable); }

  // ---------- Helpers ----------
  const $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function whereTag(c) {
    if (isHome(c)) return { cls: "home", text: "🏡 My planet" };
    if (c.where === "hexia" || c.where === "taffeh") {
      const g = c.where.charAt(0).toUpperCase() + c.where.slice(1);
      return { cls: "away", text: "🚀 " + g + " — visit a friend" };
    }
    return { cls: "away", text: "⛵ " + (WHERE_LABEL[c.where] || c.where) };
  }
  function seasonText(c) {
    if (c.seasons.indexOf("all") !== -1) return "📅 All year";
    return c.seasons.map(function (s) { return SEASON_LABEL[s] || s; }).join(" · ");
  }
  function parseSlot(s) {
    if (s === "?") return { unknown: true, label: "?" };
    let quality = null;
    let base = s;
    const m = s.match(/^(.*) \((Rare|Stellar) or better\)$/);
    if (m) { base = m[1]; quality = m[2]; }
    return { unknown: false, options: base.split(" or "), quality: quality, label: s };
  }
  function checkButton(item) {
    const set = caught[item.cat];
    const btn = el("button", "check", "✓");
    btn.type = "button";
    const done = set.has(item.name);
    btn.setAttribute("aria-pressed", done ? "true" : "false");
    btn.setAttribute("aria-label", (item.cat === "recipes" ? "Mark as learned (cooked once): " : "Mark as caught: ") + item.name);
    btn.addEventListener("click", function () {
      if (set.has(item.name)) set.delete(item.name); else set.add(item.name);
      saveCaught();
      renderAll();
    });
    return btn;
  }

  function renderCreature(c, showCat) {
    const li = el("li", "card" + (caught[c.cat].has(c.name) ? " done" : ""));
    const info = el("div", "info");
    const row = el("div", "name-row");
    row.appendChild(el("span", "name", (showCat ? CAT_ICON[c.cat] + " " : "") + c.name));
    row.appendChild(el("span", "price", c.price + " Dough"));
    info.appendChild(row);
    info.appendChild(el("div", "stars", "★".repeat(c.rarity)));
    const tags = el("div", "tags");
    const w = whereTag(c);
    tags.appendChild(el("span", "tag " + w.cls, w.text));
    tags.appendChild(el("span", "tag loc", "📍 " + c.location));
    tags.appendChild(el("span", "tag", TIME_LABEL[c.time] || c.time));
    tags.appendChild(el("span", "tag", seasonText(c)));
    if (WEATHER_LABEL[c.weather]) tags.appendChild(el("span", "tag", WEATHER_LABEL[c.weather]));
    if (c.unverified) tags.appendChild(el("span", "tag warn", "unverified"));
    info.appendChild(tags);
    li.appendChild(checkButton(c));
    li.appendChild(info);
    return li;
  }

  // Recipe status: hidden (not available) → available (name only) → learned (cooked once: everything shown).
  function renderRecipe(r, missingNote) {
    const learned = caught.recipes.has(r.name);
    const li = el("li", "card" + (learned ? " done learned" : ""));
    const info = el("div", "info");
    const row = el("div", "name-row");
    row.appendChild(el("span", "name", r.name));
    if (r.price != null) row.appendChild(el("span", "price", r.price + " Dough"));
    info.appendChild(row);
    const meta = [];
    if (r.type) meta.push(r.type);
    if (r.type === "Secret") meta.push(r.from ? "from " + r.from : "secret");
    else meta.push(r.level == null ? "Freestyle" : "Cooking Lv. " + r.level);
    if (learned && r.cookware) meta.push(r.cookware);
    info.appendChild(el("div", "meta", meta.join(" · ")));
    const tags = el("div", "tags");
    if (!learned) {
      tags.appendChild(el("span", "tag locked", "🔒 Cook it once to reveal the ingredients"));
      info.appendChild(tags);
      li.appendChild(checkButton(r));
      li.appendChild(info);
      return li;
    }
    r.ingredients.map(parseSlot).forEach(function (s) {
      if (s.unknown) { tags.appendChild(el("span", "tag warn", "? unknown")); return; }
      const t = el("span", "tag ing", s.options.join(" / ") + (s.quality ? (s.quality === "Stellar" ? " 🌟" : " ⭐") : ""));
      if (s.quality) t.title = s.quality + " quality or better";
      tags.appendChild(t);
    });
    info.appendChild(tags);
    if (missingNote) info.appendChild(el("div", "meta missing", "Missing: " + missingNote));
    li.appendChild(checkButton(r));
    li.appendChild(info);
    return li;
  }

  function fill(listEl, emptyEl, nodes) {
    listEl.replaceChildren.apply(listEl, nodes);
    if (emptyEl) emptyEl.hidden = nodes.length > 0;
  }

  // ---------- Collection view ----------
  let currentCat = "fish";

  function setupCollectionControls() {
    const isRecipe = currentCat === "recipes";
    const loc = $("col-location");
    loc.replaceChildren();
    if (isRecipe) {
      loc.appendChild(new Option("All types", ""));
      ["Simple", "Signature", "Banquet", "Secret"].forEach(function (t) { loc.appendChild(new Option(t, t)); });
    } else {
      loc.appendChild(new Option("All locations", ""));
      Array.from(new Set(available(currentCat).map(function (c) { return c.location; }))).sort()
        .forEach(function (l) { loc.appendChild(new Option(l, l)); });
    }
    $("col-where").hidden = isRecipe;
    const st = $("col-status");
    st.replaceChildren(new Option("All", ""),
      new Option(isRecipe ? "Not learned yet" : "Not caught", "missing"),
      new Option(isRecipe ? "Learned" : "Caught", "done"));
    const so = $("col-sort");
    so.replaceChildren(new Option("A → Z", "name"), new Option("Price ↓", "price"));
    so.appendChild(isRecipe ? new Option("Level ↑", "level") : new Option("Rarity ↓", "rarity"));
    $("secret-box").hidden = !isRecipe;
    $("col-search").placeholder = "Search " + CAT_LABEL[currentCat] + "…";
    document.querySelectorAll("#cat-switch button").forEach(function (b) {
      const on = b.dataset.cat === currentCat;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function renderCollection() {
    const q = $("col-search").value.trim().toLowerCase();
    const loc = $("col-location").value;
    const where = $("col-where").value;
    const status = $("col-status").value;
    const sort = $("col-sort").value;
    const set = caught[currentCat];
    const isRecipe = currentCat === "recipes";

    const items = available(currentCat).filter(function (it) {
      if (q && it.name.toLowerCase().indexOf(q) === -1) return false;
      if (loc && (isRecipe ? it.type !== loc : it.location !== loc)) return false;
      if (!isRecipe && where === "home" && !isHome(it)) return false;
      if (!isRecipe && where === "away" && isHome(it)) return false;
      if (status === "done" && !set.has(it.name)) return false;
      if (status === "missing" && set.has(it.name)) return false;
      return true;
    });
    items.sort(function (a, b) {
      if (sort === "price") return (b.price || 0) - (a.price || 0) || a.name.localeCompare(b.name);
      if (sort === "rarity") return b.rarity - a.rarity || a.name.localeCompare(b.name);
      if (sort === "level") {
        const la = a.level == null ? FREESTYLE_LEVEL : a.level, lb = b.level == null ? FREESTYLE_LEVEL : b.level;
        return la - lb || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
    fill($("col-list"), $("col-empty"),
      items.map(function (it) { return isRecipe ? renderRecipe(it) : renderCreature(it, false); }));

    const avail = available(currentCat);
    const n = avail.filter(function (it) { return set.has(it.name); }).length;
    $("progress").textContent = n + " / " + avail.length + " " + CAT_LABEL[currentCat] + (isRecipe ? " learned" : " caught");
  }

  function addSecret() {
    const typed = $("secret-input").value.trim().toLowerCase();
    const match = DATA.recipes.find(function (r) { return r.type === "Secret" && r.name.toLowerCase() === typed; });
    if (!typed) return;
    if (!match) { $("secret-msg").textContent = "No secret recipe with that exact name. Check the spelling in the game."; return; }
    if (settings.secrets.indexOf(match.name) === -1) settings.secrets.push(match.name);
    saveSettings();
    $("secret-input").value = "";
    $("secret-msg").textContent = "Added: " + match.name + ".";
    renderAll();
  }

  // ---------- Catch now ----------
  function radioValue(name) {
    const r = document.querySelector('input[name="' + name + '"]:checked');
    return r ? r.value : null;
  }
  function serverHour() {
    const now = new Date();
    const h = (now.getUTCHours() + SERVER_UTC_OFFSET + 24) % 24;
    return { h: h, m: now.getUTCMinutes() };
  }
  function autoTime() { const s = serverHour(); return s.h >= 6 && s.h < 18 ? "day" : "night"; }
  function updateClock() {
    const s = serverHour();
    const t = String(s.h).padStart(2, "0") + ":" + String(s.m).padStart(2, "0");
    $("server-clock").textContent = "· server time " + t + " (" + (autoTime() === "day" ? "day" : "night") + ")";
  }

  function renderNow() {
    const cat = radioValue("ncat") || "all";
    const season = radioValue("season");
    let time = radioValue("time") || "auto";
    const weather = radioValue("weather") || "clear";
    const homeOnly = $("now-home").checked;
    const missingOnly = $("now-missing").checked;
    save(STORE_NOW, { cat: cat, season: season, time: time, weather: weather, home: homeOnly, missing: missingOnly });
    if (time === "auto") time = autoTime();

    const cats = cat === "all" ? ["fish", "bugs", "shore"] : [cat];
    let items = [];
    cats.forEach(function (k) { items = items.concat(available(k)); });
    items = items.filter(function (c) {
      if (season && c.seasons.indexOf("all") === -1 && c.seasons.indexOf(season) === -1) return false;
      if (c.time !== "all" && c.time !== time) return false;
      if (c.weather !== "any" && c.weather !== weather) return false;
      if (homeOnly && !isHome(c)) return false;
      if (missingOnly && caught[c.cat].has(c.name)) return false;
      return true;
    }).sort(function (a, b) { return b.rarity - a.rarity || a.name.localeCompare(b.name); });
    fill($("now-list"), $("now-empty"), items.map(function (c) { return renderCreature(c, cat === "all"); }));
  }

  function restoreNow() {
    const month = new Date().getMonth();
    const defaults = {
      cat: "all",
      season: ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][month],
      time: "auto", weather: "clear", home: true, missing: true
    };
    const v = Object.assign(defaults, load(STORE_NOW, {}));
    [["ncat", v.cat], ["season", v.season], ["time", v.time], ["weather", v.weather]].forEach(function (p) {
      const r = document.querySelector('input[name="' + p[0] + '"][value="' + p[1] + '"]');
      if (r) r.checked = true;
    });
    $("now-home").checked = v.home;
    $("now-missing").checked = v.missing;
  }

  // ---------- What can I cook? ----------
  const pantry = new Set(load(STORE_COOK, []));

  function have(kind) {
    if (pantry.has(kind)) return true;
    return Array.from(pantry).some(function (p) { return (PARENTS[p] || []).indexOf(kind) !== -1; });
  }
  function missingSlots(r) {
    const slots = r.ingredients.map(parseSlot);
    if (slots.some(function (s) { return s.unknown; })) return null; // can't tell
    return slots.filter(function (s) { return !s.options.some(have); });
  }

  // Only learned recipes (cooked once) count: you don't know the others' ingredients yet.
  function learnedRecipes() {
    return available("recipes").filter(function (r) { return caught.recipes.has(r.name); });
  }

  function renderCookIngredients() {
    // Only show kinds used by recipes you've learned (no spoilers).
    const used = new Set();
    learnedRecipes().forEach(function (r) {
      r.ingredients.map(parseSlot).forEach(function (s) { if (!s.unknown) s.options.forEach(function (o) { used.add(o); }); });
    });
    const host = $("cook-ingredients");
    host.replaceChildren();
    INGREDIENT_GROUPS.forEach(function (g) {
      const kinds = g[1].filter(function (k) {
        return used.has(k) || Object.keys(PARENTS).some(function (c) { return c === k && (PARENTS[c] || []).some(function (p) { return used.has(p); }); });
      });
      if (!kinds.length) return;
      const fs = el("fieldset", "chips");
      fs.appendChild(el("legend", null, g[0]));
      kinds.forEach(function (k) {
        const lab = el("label");
        const inp = document.createElement("input");
        inp.type = "checkbox";
        inp.value = k;
        inp.checked = pantry.has(k);
        inp.addEventListener("change", function () {
          if (inp.checked) pantry.add(k); else pantry.delete(k);
          save(STORE_COOK, Array.from(pantry));
          renderCook();
        });
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(" " + k));
        fs.appendChild(lab);
      });
      host.appendChild(fs);
    });
  }

  function renderCook() {
    const can = [], almost = [];
    const learned = learnedRecipes();
    learned.forEach(function (r) {
      const miss = missingSlots(r);
      if (miss === null) return;
      if (miss.length === 0) can.push(r);
      else if (miss.length === 1 && pantry.size) almost.push({ r: r, note: miss[0].label });
    });
    const byName = function (a, b) { return a.name.localeCompare(b.name); };
    can.sort(byName);
    almost.sort(function (a, b) { return byName(a.r, b.r); });
    fill($("cook-can"), $("cook-can-empty"), can.map(function (r) { return renderRecipe(r); }));
    $("cook-can-empty").textContent = !learned.length
      ? "No learned recipes yet. In Collection → Recipes, tick a recipe once you've cooked it: its ingredients unlock here."
      : pantry.size ? "Nothing yet with these ingredients." : "Tick some ingredients to see what you can cook.";
    fill($("cook-almost"), null, almost.map(function (a) { return renderRecipe(a.r, a.note); }));
    $("cook-almost-title").hidden = almost.length === 0;
  }

  // ---------- Navigation ----------
  function showView(name) {
    document.querySelectorAll(".view").forEach(function (v) { v.hidden = v.id !== "view-" + name; });
    document.querySelectorAll(".tabbar button").forEach(function (b) {
      b.classList.toggle("active", b.dataset.view === name);
    });
    $("view-title").textContent = $("view-" + name).dataset.title;
    $("progress").hidden = name !== "collection";
    window.scrollTo(0, 0);
  }

  function renderAll() {
    renderCollection();
    renderNow();
    renderCookIngredients();
    renderCook();
  }

  // ---------- Backup ----------
  function exportBackup() {
    const c = {};
    Object.keys(caught).forEach(function (k) { c[k] = Array.from(caught[k]); });
    const data = { app: "petit-planet-guide", version: 2, exported: new Date().toISOString(),
      settings: settings, caught: c, pantry: Array.from(pantry) };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "petit-planet-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    $("backup-msg").textContent = "Backup exported.";
  }
  function importBackup(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(reader.result);
        if (data.app !== "petit-planet-guide" || !data.caught) throw new Error("bad file");
        Object.keys(DATA).forEach(function (k) { caught[k] = new Set(data.caught[k] || []); });
        saveCaught();
        if (data.settings) { Object.assign(settings, data.settings); saveSettings(); }
        if (data.pantry) { pantry.clear(); data.pantry.forEach(function (p) { pantry.add(p); }); save(STORE_COOK, data.pantry); }
        loadSettingsForm();
        setupCollectionControls();
        renderAll();
        $("backup-msg").textContent = "Backup imported.";
      } catch (e) {
        $("backup-msg").textContent = "This file is not a Petit Planet Guide backup.";
      }
    };
    reader.readAsText(file);
  }

  // ---------- Settings form ----------
  function loadSettingsForm() {
    $("set-galaxy").value = settings.galaxy;
    $("set-luca").value = settings.luca;
    $("set-chef").value = settings.chef;
    $("set-voyage").checked = !!settings.voyage;
    $("set-friends").checked = !!settings.friends;
  }
  function clampInt(v, lo, hi, fallback) {
    const n = parseInt(v, 10);
    if (isNaN(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }
  function onSettingsChange() {
    settings.galaxy = $("set-galaxy").value;
    settings.luca = clampInt($("set-luca").value, 0, 40, settings.luca);
    settings.chef = clampInt($("set-chef").value, 1, 10, settings.chef);
    settings.voyage = $("set-voyage").checked;
    settings.friends = $("set-friends").checked;
    saveSettings();
    setupCollectionControls();
    renderAll();
  }

  // ---------- Init ----------
  function init() {
    document.querySelectorAll("#cat-switch button").forEach(function (b) {
      b.addEventListener("click", function () {
        currentCat = b.dataset.cat;
        $("col-search").value = "";
        setupCollectionControls();
        renderCollection();
      });
    });
    $("col-search").addEventListener("input", renderCollection);
    ["col-location", "col-where", "col-status", "col-sort"].forEach(function (id) {
      $(id).addEventListener("change", renderCollection);
    });
    $("secret-add").addEventListener("click", addSecret);
    $("secret-input").addEventListener("keydown", function (e) { if (e.key === "Enter") addSecret(); });

    document.querySelectorAll("#view-now input").forEach(function (i) { i.addEventListener("change", renderNow); });
    $("cook-clear").addEventListener("click", function () {
      pantry.clear(); save(STORE_COOK, []); renderCookIngredients(); renderCook();
    });
    document.querySelectorAll(".tabbar button").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.dataset.view); });
    });

    loadSettingsForm();
    ["set-galaxy", "set-luca", "set-chef", "set-voyage", "set-friends"].forEach(function (id) {
      $(id).addEventListener("change", onSettingsChange);
    });
    $("btn-export").addEventListener("click", exportBackup);
    $("btn-import").addEventListener("change", function () {
      if (this.files[0]) importBackup(this.files[0]);
      this.value = "";
    });
    $("data-date").textContent = D.updated;

    restoreNow();
    updateClock();
    setInterval(function () { updateClock(); if (radioValue("time") === "auto") renderNow(); }, 60000);
    setupCollectionControls();
    renderAll();

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  }

  init();
})();
