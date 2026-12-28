(function () {
  "use strict";

  const STORE_CAUGHT = "pp.caught.v1";
  const STORE_SETTINGS = "pp.settings.v1";
  const STORE_NOW = "pp.now.v2";
  const STORE_COOK = "pp.cook.v1";
  const STORE_VIEW = "pp.view.v2";   // v227: only the pages you switched yourself (v1 saved every page's default too)
  const STORE_QUALITY = "pp.quality.v1"; // "cat:name" -> 1..4 (creatures: 1-3 diamonds, 4 Radiant; dishes: Beginner..Perfect)
  const SERVER_UTC_OFFSET = 1; // Europe server (UTC+1)
  const icon = window.ppIcon;

  // ---------- Data ----------
  function creature(cat) {
    return function (r) {
      return { cat: cat, name: r[0], location: r[1], time: r[2], seasons: r[3], weather: r[4],
        where: r[5], rarity: r[6], price: r[7], unverified: !!r[8] };
    };
  }
  const D = window.PP_DATA;
  // Shore-dwellers all live on the shore, so they're grouped by kind instead of by spot.
  const SHORE_GROUPS = ["Crustaceans", "Shellfish", "Sea critters"];
  function shoreGroup(name) {
    if (/Crab|Lobster|Shrimp|Prawn|Langoustine|Isopod/.test(name)) return "Crustaceans";
    if (/Abalone|Cockle|Oyster|Scallop|Clam|Melo Melo/.test(name)) return "Shellfish";
    return "Sea critters";
  }
  const dishKind = D.dishKind || {};
  const DATA = {
    fish: (D.fish || []).map(creature("fish")),
    bugs: (D.bugs || []).map(creature("bugs")),
    shore: (D.shore || []).map(function (r) {
      const c = creature("shore")(r);
      c.kind = shoreGroup(c.name);
      return c;
    }),
    recipes: (D.recipes || []).map(function (r) {
      // Chance dishes have no recipe: Miracle Feasts come from a dish kind, Mysterious dishes from a cookware.
      const mystery = r[1] === "Mysterious";
      const feast = r[1] === "Miracle Feast" || mystery;
      return { cat: "recipes", name: r[0], type: feast ? null : r[1], level: r[2], from: r[3],
        ingredients: r[4], cookware: r[5], price: r[6],
        feast: feast, mystery: mystery, feastOf: mystery ? r[5] : feast ? dishKind[r[0]] : null,
        dish: mystery ? "Mysterious" : feast ? "Miracle Feast" : (dishKind[r[0]] || "Other") };
    }).concat(Object.keys(D.dishUnknown || {}).map(function (n) {
      // Dishes nobody knows yet ("???#n"): listed as ??? with their shadow, never cooked or suggested.
      const k = D.dishUnknown[n], myst = k === "Mysterious";
      return { cat: "recipes", name: n, unknown: true, type: null, level: null, from: null, ingredients: [], cookware: null,
        price: null, feast: myst, mystery: myst, feastOf: null, dish: k };
    }))
  };
  const CATS = ["fish", "bugs", "shore", "recipes"];
  const CAT_TITLE = { fish: "Fish", bugs: "Bugs", shore: "Shore", recipes: "Recipes" };
  const CAT_LABEL = { fish: "fish", bugs: "bugs", shore: "shore-dwellers", recipes: "recipes" };
  const SHORE_ICON = { "Crustaceans": "crust", "Shellfish": "shell", "Sea critters": "critters" };
  const ALL = "__all"; // the "All" tile inside a category

  // Omnidex collections (sets): catch every member once to complete one.
  const SET_CATS = ["fish", "bugs", "shore"];
  const SETS = {};      // cat -> [{ cat, name, reward, items }]
  const SET_OF = {};    // "cat:name" -> set
  SET_CATS.forEach(function (cat) {
    const byName = {};
    DATA[cat].forEach(function (it) { byName[it.name] = it; });
    SETS[cat] = ((D.collections || {})[cat] || []).map(function (row) {
      const s = { cat: cat, name: row[0], reward: row[2] || null,
        items: row[1].map(function (n) { return byName[n]; }).filter(Boolean) };
      s.items.forEach(function (it) { SET_OF[cat + ":" + it.name] = s; it.set = s.name; });
      return s;
    });
  });
  function setOf(it) { return SET_OF[it.cat + ":" + it.name] || null; }
  const DISH_ORDER = ["Stir-Fry", "Stew", "Grilled Dish", "Soup", "Dessert", "Drink", "Fried Food", "Main Dish",
    "Miracle Feast", "Mysterious", "Other"];
  const DISH_TITLE = { Other: "Other dishes", Mysterious: "???" };
  // Place of each dish in its collection, as in the game Omnidex (data/recipes.js dishOrder).
  const DISH_RANK = {};
  Object.keys(D.dishOrder || {}).forEach(function (k) { D.dishOrder[k].forEach(function (n, i) { DISH_RANK[n] = i; }); });
  // A dish nobody knows yet shows as ??? (its "???#n" name only keeps it apart).
  function shownName(item) { return item.unknown ? "???" : item.name; }
  const DISH_ICON = { "Miracle Feast": "star", Mysterious: "recipes", Other: "recipes" };
  // Dishes the app used to call by another name (renamed to petitplanet.wiki's names, Dec 2026).
  // Floral Melon Tea is Chromabloom Melon Tea again (Popy, 20 Dec: the game's name).
  // Sea Breeze / Rustic Veggie Pizza are Ocean Breeze / Garden Fresh Pizza again (Popy, 28 Dec: the game's names).
  const RENAMED = {
    "Hearty Mixed Stew": "Braised Hodgepodge", "Seabreeze Lobster Stew": "Dreamy Seabreeze Lobster Stew",
    "Floral Melon Tea": "Chromabloom Melon Tea", "Dreamy Grilled Shrimp with Fruit": "Grilled Shrimp & Lobster Fruit Platter",
    "Rustic Veggie Pizza": "Garden Fresh Pizza", "Sea Breeze Pizza": "Ocean Breeze Pizza",
    "Tomato & Bamboo Shoot Borscht": "Tomato & Shoot Borscht"
  };
  // "Produce" in a recipe = any crop: fruit, vegetable, grain and the like.
  const PRODUCE = ["Fruit", "Vegetable", "Grain", "Corn", "Pepper", "Garlic", "Mushroom", "Bamboo Shoot"];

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
    "islet-h83": "Hexia Zone H83",
    "islet-t31": "Taffeh Zone T31"
  };
  // Seasons (data/seasons.js): limited-time season events. Their creatures live on the season's islets
  // (where: s.where) and stay catchable after the season; only its deadlines (title, neighbors) end.
  const SEASONS = D.seasons || [];
  SEASONS.forEach(function (s) { s.startMs = Date.parse(s.start); s.endMs = Date.parse(s.end); if (s.where) WHERE_LABEL[s.where] = s.whereLabel || s.name; });
  function seasonStarted(s) { return Date.now() >= s.startMs; }
  function seasonEnded(s) { return Date.now() > s.endMs; }
  // The season that is on now. Shown to everyone, islets switch or not (islet steps still need it).
  function seasonNow() { return SEASONS.filter(function (s) { return seasonStarted(s) && !seasonEnded(s); })[0] || null; }
  function seasonById(id) { return SEASONS.filter(function (s) { return s.id === id; })[0] || null; }
  // The season a thing belongs to (only once that season has started: no spoilers). kind: creature item,
  // "set" (collection name), "furniture" (piece {slug, set}), "wardrobe" (slug), "neighbor" (slug).
  function seasonOf(kind, x) {
    return SEASONS.filter(function (s) {
      if (!seasonStarted(s)) return false;
      if (kind === "set") return (s.collections || []).indexOf(x) !== -1;
      if (kind === "furniture") return (s.furniture || []).indexOf(x.slug) !== -1 || (!!x.set && (s.furnitureSets || []).indexOf(x.set) !== -1);
      if (kind === "wardrobe") return (s.wardrobe || []).indexOf(x) !== -1;
      if (kind === "neighbor") return (s.neighbors || []).indexOf(x) !== -1;
      return !!x && x.where === s.where;
    })[0] || null;
  }
  function seasonBadge(s, cls) {
    const b = el("img", "sbadge" + (cls ? " " + cls : ""));
    b.src = s.icon; b.alt = s.short; b.title = s.name + " Limited"; b.decoding = "async";
    return b;
  }
  // A title in the game's seasonal style: a blue pill with the snowflake overlapping its left end.
  function seasonPill(s, text, cls) {
    const p = el("span", "season-pill" + (cls ? " " + cls : ""));
    p.appendChild(seasonBadge(s));
    p.appendChild(el("span", "sp-t", text));
    return p;
  }
  // How many of the season's creatures you've caught.
  function seasonCaught(s) {
    let n = 0, total = 0;
    SET_CATS.forEach(function (k) { DATA[k].forEach(function (it) { if (it.where === s.where) { total++; if (caught[k].has(it.name)) n++; } }); });
    return { n: n, total: total };
  }
  // The islets of each zone and what lives there: data/starsea.js (one list of creatures per islet).
  // Islets keep their own time of day; night = a night islet.
  const SS = window.PP_STARSEA;
  const ZONE_LABEL = {};
  SS.zones.forEach(function (z) { ZONE_LABEL[z.id] = z.label; });
  const ISLETS = [];
  SS.zones.forEach(function (z) {
    z.islets.forEach(function (i) { ISLETS.push({ z: z.id, n: i.n, t: i.t, night: i.night, late: i.late, c: i.c, d: i }); });
  });
  // Starsea ticks: settings.starsea = { zone, docked: {"zone:Name": 1}, star: {...}, box: {day, done: {...}}, hide }
  function seaState() {
    let s = settings.starsea;
    if (!s || typeof s !== "object") s = settings.starsea = { zone: "", docked: {}, star: {}, box: { day: "", done: {} }, hide: false };
    if (!s.docked) s.docked = {};
    if (!s.star) s.star = {};
    if (!s.box || typeof s.box !== "object") s.box = { day: "", done: {} };
    return s;
  }
  function serverDay() {
    if (window.PPHome && window.PPHome.dayKey) return window.PPHome.dayKey();
    return new Date(Date.now() + SERVER_UTC_OFFSET * 3600000).toISOString().slice(0, 10);
  }
  // A seasonal zone shows from the day it opens.
  function zoneOpen(z) { if (typeof z === "string") z = SS.zones.filter(function (x) { return x.id === z; })[0]; return !!z && (!z.opens || serverDay() >= z.opens); }
  function zoneDocked(zid) {
    const d = seaState().docked, z = SS.zones.filter(function (x) { return x.id === zid; })[0];
    return z.islets.filter(function (i) { return d[zid + ":" + i.n]; });
  }
  // The 4 late islets appear once the 8 first ones have all been docked at. On the map they stay hidden
  // until then; elsewhere they only hide once you've started ticking Docked in that zone.
  function lateOpen(zid, strict) {
    const done = zoneDocked(zid), first = done.filter(function (i) { return !i.late; }).length;
    if (first >= 8) return true;
    return strict ? false : done.length === 0;
  }
  function isletShown(i) { return zoneOpen(i.z) && (!i.late || lateOpen(i.z, false)); }
  function isIslet(c) { return /^islet/.test(c.where || ""); }
  function isletType(c) { return c.cat === "fish" ? (c.location === "River" ? "river" : "salt") : c.cat; }
  // The islets a creature can be on: the islets that list it, then night-only and day-only ones on islets of that time.
  function isletsFor(c) {
    if (!isIslet(c)) return [];
    const l = ISLETS.filter(function (i) { return isletShown(i) && i.c.indexOf(c.name) !== -1; });
    const m = c.time === "night" ? l.filter(function (i) { return i.night; }) : c.time === "day" ? l.filter(function (i) { return !i.night; }) : l;
    return m.length ? m : l;
  }
  function isletName(c) { const l = isletsFor(c); return l.length === 1 ? l[0].n : null; }
  function isletLabel(c) {
    const l = isletsFor(c);
    if (l.length === 1) return l[0].n + " (" + ZONE_LABEL[l[0].z] + ")";
    if (l.length > 1 && l.length <= 3) return l.map(function (i) { return i.n.replace(/ Islet$/, ""); }).join(", ") + " islets";
    return WHERE_LABEL[c.where] || c.where;
  }
  const TIME_INFO = { all: ["allday", "All day"], day: ["day", "Day"], night: ["night", "Night"] };
  const SEASON_TITLE = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };

  // Ingredient kinds: a more precise kind also counts for the general one.
  const PARENTS = {
    "Freshwater Fish": ["Fish"], "Saltwater Fish": ["Fish"],
    "Red Fruit": ["Fruit"], "Yellow Fruit": ["Fruit"], "Green Fruit": ["Fruit"], "Blue Fruit": ["Fruit"],
    "Apple": ["Fruit"], "Plum": ["Fruit"], "Melon": ["Fruit"], "Mango": ["Fruit"], "Avocado": ["Fruit"],
    "Strawberry": ["Fruit"], "Blueberry": ["Fruit"], "Dragon Fruit": ["Fruit"], "Pineapple": ["Fruit"],
    "Passion Fruit": ["Fruit"], "Cactus Fruit": ["Fruit"],
    "Green Vegetable": ["Vegetable"], "Red Vegetable": ["Vegetable"], "Yellow Vegetable": ["Vegetable"],
    // Coloured vegetables are categories (Popy, 20 Dec): red = Tomato, Pepper; green = Cabbage, Cucumber, Bamboo Shoot;
    // yellow = Carrot. Corn is a grain.
    "Tomato": ["Red Vegetable", "Vegetable"], "Pepper": ["Red Vegetable", "Vegetable"],
    "Cabbage": ["Green Vegetable", "Vegetable"], "Cucumber": ["Green Vegetable", "Vegetable"], "Bamboo Shoot": ["Green Vegetable", "Vegetable"],
    "Carrot": ["Yellow Vegetable", "Vegetable"],
    "Potato": ["Vegetable"], "Eggplant": ["Vegetable"],
    "Rice": ["Grain"], "Wheat": ["Grain"], "Corn": ["Grain"],
    "Shrimp": ["Seafood"], "Crab": ["Seafood"], "Shellfish": ["Seafood"], "Lobster": ["Seafood"], "Sea Urchin": ["Seafood"],
    "Crayfish": ["Seafood"]
  };
  // [tab icon, tab name, kinds, options]. "specificOnly": you always hold a specific fruit or vegetable,
  // so the umbrella kind ("Fruit", "Vegetable") isn't offered as a chip; any fruit you tick still counts as Fruit.
  const INGREDIENT_GROUPS = [
    // No broad "Fish" chip and no coloured-fruit chips (Popy, 20 Dec): you always hold a saltwater or freshwater fish, a specific fruit.
    ["fish", "Fish & seafood", ["Freshwater Fish", "Saltwater Fish", "Seafood", "Shrimp", "Crab", "Shellfish", "Lobster", "Sea Urchin"],
      { sections: [["Fish", ["Freshwater Fish", "Saltwater Fish"]], ["Seafood", ["Seafood", "Shrimp", "Crab", "Shellfish", "Lobster", "Sea Urchin"]]] }],
    ["ing-fruit", "Fruit", ["Fruit", "Apple", "Plum", "Melon", "Mango", "Avocado", "Strawberry", "Blueberry", "Dragon Fruit", "Pineapple", "Passion Fruit", "Cactus Fruit"], { specificOnly: true }],
    ["ing-veg", "Vegetables", ["Vegetable", "Green Vegetable", "Red Vegetable", "Yellow Vegetable", "Carrot", "Tomato", "Cabbage", "Cucumber", "Potato", "Eggplant", "Pepper", "Garlic", "Bamboo Shoot", "Mushroom"], { specificOnly: true }],
    ["Near Crops", "Grain & more", ["Grain", "Rice", "Wheat", "Corn", "Milk", "Egg", "Meat", "Flower"],
      { sections: [["Grain", ["Grain", "Rice", "Wheat", "Corn"]], ["Other", ["Milk", "Egg", "Meat", "Flower"]]] }]
  ];

  // ---------- Storage ----------
  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  // Keys that make up your progress: a change to one of them is what the Google Drive save syncs.
  const SYNCED_KEYS = new Set(["pp.caught.v1", "pp.settings.v1", "pp.quality.v1", "pp.cook.v1", "pp.cookqty.v1", "pp.cookwant.v1", "pp.cookmade.v1", "pp.cookhide.v1"]);
  const changeListeners = [];
  function save(key, value) {
    const s = JSON.stringify(value);
    const changed = localStorage.getItem(key) !== s;
    localStorage.setItem(key, s);
    if (changed && SYNCED_KEYS.has(key)) changeListeners.forEach(function (f) { f(); });
  }

  const caught = {};
  function readCaught(raw) {
    CATS.forEach(function (k) { caught[k] = new Set(raw[k] || []); });
    caught.recipes = new Set(Array.from(caught.recipes).map(function (n) { return RENAMED[n] || n; }));
    // One version briefly saved shore-dwellers in three lists: fold them back in.
    ["crust", "shell", "critters"].forEach(function (k) {
      (raw[k] || []).forEach(function (name) { caught.shore.add(name); });
    });
  }
  readCaught(load(STORE_CAUGHT, {}));
  const settings = Object.assign(
    { galaxy: "hexia", luca: 0, chef: 1, farming: 1, delivery: 1, deco: 1, voyage: false, friends: false, secrets: [], name: "",
      avatar: "character", planetName: "", plants: {}, wardrobe: {}, wish: {}, furniture: {}, fwish: {}, daily: null, skillNote: {} },
    load(STORE_SETTINGS, {})
  );
  function saveCaught() {
    const out = {};
    CATS.forEach(function (k) { out[k] = Array.from(caught[k]); });
    save(STORE_CAUGHT, out);
  }
  function saveSettings() { save(STORE_SETTINGS, settings); }

  // Earlier versions ticked the owner's own catches on every install (from their screenshots). That's gone:
  // a new install starts empty. A device that still has some of that starting list is asked once, on Home,
  // whether to clear it (seedPrompt below); nothing is cleared without that tap.
  // Neighbors: an untouched copy of the old starting point (same people, same values, nobody else met).
  function nbSeeded() {
    const old = window.PP_NEIGHBORS && window.PP_NEIGHBORS.oldStart, nb = settings.nb;
    if (!old || !nb || !nb.people || nb.archiboos !== old.archiboos) return false;
    const same = Object.keys(old.people).every(function (k) {
      const a = old.people[k], b = nb.people[k];
      return b && b.met === a.met && b.lives === a.lives && b.bond === a.bond && b.keep === a.keep && JSON.stringify(b.j || {}) === JSON.stringify(a.j);
    });
    const others = Object.keys(nb.people).some(function (k) { return !old.people[k] && (nb.people[k].met || nb.people[k].lives); });
    return same && !others;
  }
  function seededLeft() {
    const seed = load("pp.synced.v1", []);
    return seed.filter(function (key) { const i = key.indexOf(":"), k = key.slice(0, i); return caught[k] && caught[k].has(key.slice(i + 1)); });
  }

  // ---------- Quality (best quality caught / dish proficiency) ----------
  const quality = load(STORE_QUALITY, {});
  function renameQuality() {
    Object.keys(RENAMED).forEach(function (o) {
      const k = "recipes:" + o;
      if (k in quality) { quality["recipes:" + RENAMED[o]] = quality[k]; delete quality[k]; }
    });
  }
  renameQuality();
  const Q_MAX = 4;
  function hasQuality(item) { return !item.feast; }
  function qualityOf(item) {
    if (!caught[item.cat].has(item.name) || !hasQuality(item)) return 0;
    return quality[item.cat + ":" + item.name] || 1;
  }
  function setQuality(item, q) {
    quality[item.cat + ":" + item.name] = q;
    caught[item.cat].add(item.name);   // you can't have a quality without having it
    save(STORE_QUALITY, quality);
    saveCaught();
  }
  const Q_LABELS = {
    creature: ["1 diamond", "2 diamonds", "3 diamonds", "Radiant"],
    dish: ["Beginner", "Proficient", "Mastered", "Perfect"]
  };
  // The marks under a picture, like the game: diamonds / Radiant splotch, or chef hats / star hat.
  function qualityMarks(item, q) {
    const dish = item.cat === "recipes";
    const m = el("span", "qmarks" + (dish ? " dish" : ""));
    if (q >= Q_MAX) {
      const img = el("img", dish ? "q-perfect" : "q-radiant"); img.alt = "";
      img.src = dish ? "icons/q-hat-perfect.png" : "icons/q-radiant.png";
      m.appendChild(img);
    } else {
      for (let i = 0; i < q; i++) {
        if (dish) { const img = el("img", "q-hat"); img.alt = ""; img.src = "icons/q-hat.png"; m.appendChild(img); }
        else m.appendChild(el("span", "q-dia"));
      }
    }
    m.setAttribute("aria-label", Q_LABELS[dish ? "dish" : "creature"][q - 1]);
    m.setAttribute("role", "img");
    return m;
  }
  function qualityPicker(item) {
    const dish = item.cat === "recipes";
    const wrap = el("div", "qpick");
    wrap.appendChild(el("span", "qpick-title", dish ? "Proficiency" : "Best quality"));
    const seg = el("div", "qpick-row");
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", dish ? "Proficiency" : "Best quality");
    const cur = qualityOf(item);
    for (let q = 1; q <= Q_MAX; q++) {
      const b = el("button", "qpick-btn");
      b.type = "button";
      b.setAttribute("aria-pressed", q === cur ? "true" : "false");
      b.appendChild(qualityMarks(item, q));
      b.appendChild(el("span", "qpick-name", dish ? Q_LABELS.dish[q - 1] : (q === Q_MAX ? "Radiant" : "")));
      b.setAttribute("aria-label", Q_LABELS[dish ? "dish" : "creature"][q - 1]);
      b.addEventListener("click", function () {
        openRows.add(item.cat + ":" + item.name);
        setQuality(item, q);
        renderAll();
      });
      seg.appendChild(b);
    }
    wrap.appendChild(seg);
    return wrap;
  }

  // ---------- Availability (no spoilers) ----------
  function isHome(c) { return c.where === "all" || c.where === settings.galaxy; }
  // Areas to hide everywhere. Unreleased content is kept out of the public data entirely (HoYoverse asks fans
  // not to repost unreleased content), so this is only a safety net.
  const NOT_RELEASED = [];
  // listing = for the Omnidex: the islet and other-galaxy switches only trim suggestions (Catch now, plans),
  // never what the Omnidex lists.
  function isAvailable(item, listing) {
    if (NOT_RELEASED.indexOf(item.where) !== -1) return false;
    // Anything already caught or learned is reachable by definition, whatever the settings say.
    if (caught[item.cat] && caught[item.cat].has(item.name)) return true;
    if (item.cat === "recipes") {
      if (item.unknown) return !!listing;
      if (item.type === "Secret") return settings.secrets.indexOf(item.name) !== -1;
      // A Miracle Feast can only turn up once you can cook a dish of its kind.
      // A Mysterious dish, once you can cook anything with its cookware.
      if (item.mystery) return DATA.recipes.some(function (r) { return !r.feast && r.cookware === item.cookware && isAvailable(r); });
      if (item.feast) return DATA.recipes.some(function (r) { return !r.feast && r.dish === item.feastOf && isAvailable(r); });
      const need = item.level == null ? FREESTYLE_LEVEL : item.level;
      return settings.chef >= need;
    }
    if (isHome(item)) return settings.luca >= (AREA_LEVEL[item.location] || 0);
    if (item.where === "hexia" || item.where === "taffeh") return listing || !!settings.friends;
    return true; // islets (v254: no "I can sail to islets" switch any more; the net sheet has its own)
  }
  function available(cat) { return DATA[cat].filter(function (it) { return isAvailable(it); }); }
  function isListed(item) { return isAvailable(item, true); }
  function listed(cat) { return DATA[cat].filter(isListed); }
  function isDone(it) { return caught[it.cat].has(it.name); }

  // A set's state. Members you can't reach yet count in the total, but are never named.
  function setState(s) {
    const missing = s.items.filter(function (it) { return !isDone(it); });
    const reach = s.items.filter(isListed);
    return {
      n: s.items.length - missing.length, total: s.items.length,
      pct: Math.round(((s.items.length - missing.length) / s.items.length) * 100),
      complete: missing.length === 0,
      missing: missing,
      hiddenMissing: missing.filter(function (it) { return !isListed(it); }).length,
      hiddenTotal: s.items.length - reach.length,
      visible: reach.length > 0 // a set with nothing reachable yet stays hidden (no spoilers)
    };
  }
  function visibleSets(cat) { return SETS[cat].filter(function (s) { return setState(s).visible; }); }
  // True when catching this creature finishes its set.
  function isLastOne(it) {
    const s = setOf(it);
    if (!s || isDone(it)) return false;
    const m = setState(s).missing;
    return m.length === 1 && m[0] === it;
  }
  function setsProgress() {
    let n = 0, total = 0;
    SET_CATS.forEach(function (cat) {
      visibleSets(cat).forEach(function (s) { total++; if (setState(s).complete) n++; });
    });
    if (window.PPWardrobe) { const w = window.PPWardrobe.setsDone(); n += w.n; total += w.total; }   // clothing sets count too
    if (window.PPFurniture) { const f = window.PPFurniture.setsDone(); n += f.n; total += f.total; }   // and furniture sets
    return { n: n, total: total };
  }
  function progressOf(cat) {
    const avail = listed(cat);
    const n = avail.filter(isDone).length;
    return { n: n, total: avail.length, pct: avail.length ? Math.round((n / avail.length) * 100) : 0 };
  }

  // ---------- Helpers ----------
  const $ = function (id) { return document.getElementById(id); };
  // Official art (data/art.js): only for names that have a thumbnail file.
  const ART = {};
  Object.keys(D.art || {}).forEach(function (cat) { ART[cat] = new Set(D.art[cat]); });
  function slug(name) { return name.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
  const ARTW = {};
  Object.keys(D.artMeow || {}).forEach(function (cat) { ARTW[cat] = new Set(D.artMeow[cat]); });
  function artUrl(item) {
    if (item.unknown) return "img/recipes/dish-unknown-" + item.name.split("#")[1] + ".webp";
    const s = slug(item.name);
    if (ARTW[item.cat] && ARTW[item.cat].has(s)) return "img/" + item.cat + "/" + s + ".webp";
    return ART[item.cat] && ART[item.cat].has(s) ? "img/" + item.cat + "/" + s + ".jpg" : null;
  }
  // A small picture for a basket / toolbox item (Popy, 20 Dec: pictures read faster than words), or null.
  // Plants (any variant), creatures, materials (icons/mat-*), then a stand-in for a whole kind.
  const MAT_ICONS = ["Bamboo Log", "Baobab Wood", "Broken Seashell", "Broken Wood", "Cactus Fiber", "Coral Branch", "Dracaena Wood", "Fir Wood",
    "Flamewood", "Frostpine Wood", "Ginkgo Wood", "Goldflux Ore", "Iron Ore", "Meteorite Ore", "Pure Snowflake", "Quartz",
    "Raw Timber", "Snow Crystal", "Stone", "Tree Sap", "Unidentified Stone", "Wildgrass"];
  // Whole kinds show one ingredient of that kind (Popy, 20 Dec); fish by water: the fish icon with a small spot badge.
  const KIND_PIC = { "Fish": "icons/cat-fish.png", "Seafood": "img/shore/sea-pineapple.webp", "Shrimp": "img/shore/tiger-prawn.webp",
    "Crab": "img/shore/red-egg-crab.webp", "Lobster": "img/shore/scalloped-spiny-lobster.webp", "Shellfish": "img/shore/pearl-oyster.webp",
    "Sea Urchin": "img/shore/sea-urchin.webp", "Flower": "img/plants/white-daisy.webp",
    "Fruit": "icons/ing-fruit.png", "Vegetable": "icons/ing-vegetables.png", "Grain": "img/plants/wheat.webp",
    "Egg": "icons/ing-egg.webp", "Milk": "icons/ing-milk.webp", "Meat": "icons/ing-meat.webp",
    "Saltwater Fish": "icons/cat-fish.png", "Freshwater Fish": "icons/cat-fish.png" };
  const KIND_BADGE = { "Saltwater Fish": "icons/loc-coastal-waters.png", "Freshwater Fish": "River" };   // an image path, or an icons.js name
  const picCache = {};
  function pictureOf(n) {
    if (n === "Mushroom") return "img/plants/" + slug(settings.mushroom || "Oyster Mushroom") + ".webp";   // your planet's mushroom
    if (n in picCache) return picCache[n];
    let u = null;
    if (MAT_ICONS.indexOf(n) !== -1) u = "icons/mat-" + slug(n) + ".webp";
    const pl = window.PP_DATA.plants || {};
    if (!u) ["crops", "flowers", "wild", "mushrooms", "fruit"].some(function (key) {
      return (pl[key] || []).some(function (e) {
        if (!Array.isArray(e[1])) { if (e[0] === n && e[1]) u = "img/plants/" + e[1] + ".webp"; return !!u; }
        const v = e[1].filter(function (x) { return x[1] === n && x[2]; })[0]
          || (e[0] === n ? e[1].filter(function (x) { return x[0] === 1 && x[2]; })[0] || e[1].filter(function (x) { return x[2]; })[0] : null);
        if (v) u = "img/plants/" + v[2] + ".webp";
        return !!u;
      });
    });
    if (!u) ["fish", "bugs", "shore"].some(function (cat) { u = artUrl({ name: n, cat: cat }); return !!u; });
    if (KIND_PIC[n]) u = KIND_PIC[n];
    return (picCache[n] = u);
  }
  // A chip's label: the picture (name kept for screen readers and as a tooltip), or the name when there's none.
  function chipLabel(b, n) {
    const u = pictureOf(n);
    if (!u) { b.appendChild(document.createTextNode(n)); return; }
    const img = document.createElement("img");
    img.className = "chip-pic"; img.src = u; img.alt = n; img.loading = "lazy";
    img.onerror = function () { img.replaceWith(document.createTextNode(n)); b.classList.remove("has-pic"); };
    b.title = n; b.classList.add("has-pic");
    const bd = KIND_BADGE[n];
    if (!bd) { b.appendChild(img); return; }
    const wrap = el("span", "chip-picw");
    wrap.appendChild(img);
    if (/\./.test(bd)) { const s2 = document.createElement("img"); s2.src = bd; s2.alt = ""; s2.className = "chip-badge"; wrap.appendChild(s2); }
    else { const s2 = icon(bd); s2.classList.add("chip-badge"); wrap.appendChild(s2); }
    b.appendChild(wrap);
  }
  // Picker chips: a small picture before the name (Popy, 20 Dec: pictures in the selection too, words kept).
  function picText(lab, n) {
    const u = pictureOf(n), bd = KIND_BADGE[n];
    if (bd) {   // fish by water: the drawn fish (it shows on a light chip too) with the spot badge
      const wrap = el("span", "pick-picw"), f = icon("fish");
      f.classList.add("pick-pic"); wrap.appendChild(f);
      if (/\./.test(bd)) { const s2 = document.createElement("img"); s2.src = bd; s2.alt = ""; s2.className = "chip-badge"; wrap.appendChild(s2); }
      else { const s2 = icon(bd); s2.classList.add("chip-badge"); wrap.appendChild(s2); }
      lab.appendChild(wrap);
    } else if (u) {
      const img = document.createElement("img");
      img.className = "pick-pic"; img.src = u; img.alt = ""; img.loading = "lazy";
      img.onerror = function () { img.remove(); };
      lab.appendChild(img);
    }
    lab.appendChild(document.createTextNode(n));
  }
  // A MeowDB picture has no background: it sits on a cream pod whose base shows the rarity.
  function podClass(item, url) {
    return /\.webp$/.test(url || "") ? " pod r" + (item.cat === "recipes" ? 1 : Math.max(1, Math.min(4, item.rarity || 1))) : "";
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // ---------- Feedback: every add or tick gets a buzz, a pop and a line at the bottom (with Undo) ----------
  // Android buzzes with navigator.vibrate; iPhone (iOS 18+) only gives a tick when a switch input is toggled,
  // so a hidden one is flipped instead.
  let hapticEl = null;
  function buzz(strong) {
    try {
      if (navigator.vibrate) { navigator.vibrate(strong ? [10, 40, 10] : 12); return; }
      if (!hapticEl) {
        hapticEl = document.createElement("label");
        hapticEl.className = "pp-haptic"; hapticEl.setAttribute("aria-hidden", "true");
        const sw = document.createElement("input"); sw.type = "checkbox"; sw.setAttribute("switch", ""); sw.tabIndex = -1;
        hapticEl.appendChild(sw); document.body.appendChild(hapticEl);
      }
      hapticEl.click();
    } catch (e) { /* no haptics here */ }
  }
  function pop(node) {
    if (!node) return;
    node.classList.remove("pp-pop"); void node.offsetWidth; node.classList.add("pp-pop");
  }
  let toastTimer = null;
  // feedback({ text, undo, node, strong }): undo is a function; node pops.
  // The buzz comes as the finger touches a logging button (not when it lifts): ~60 ms after it lands, unless the
  // finger slides (a scroll) first; a very quick tap buzzes as it lifts. feedback() then skips its own buzz.
  const TAP_FB = ".gather-tile, .gather-amts button, .catch-pod, .basket-chip, .want-cooked, .qt-all, .pp-toast-undo, button.check, .qt-on .row-main";
  let touchBuzzAt = 0;
  document.addEventListener("pointerdown", function (e) {
    if (e.button || !e.target.closest || !e.target.closest(TAP_FB)) return;
    const x = e.clientX, y = e.clientY;
    let over = false, timer = null;
    const end = function () {
      over = true; clearTimeout(timer);
      document.removeEventListener("pointermove", move, true); document.removeEventListener("pointerup", fire, true);
      document.removeEventListener("pointercancel", end, true);
    };
    const fire = function () { if (over) return; end(); buzz(); touchBuzzAt = Date.now(); };
    const move = function (ev) { if (Math.abs(ev.clientX - x) + Math.abs(ev.clientY - y) > 10) end(); };
    timer = setTimeout(fire, 60);
    document.addEventListener("pointermove", move, true); document.addEventListener("pointerup", fire, true);
    document.addEventListener("pointercancel", end, true);
  }, true);
  function feedback(o) {
    if (Date.now() - touchBuzzAt > 1200) buzz(o.strong);
    pop(o.node);
    let t = $("pp-toast");
    if (!t) { t = el("div", "pp-toast"); t.id = "pp-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    const hide = function () { t.classList.remove("on"); };
    t.replaceChildren(el("span", "pp-toast-t", o.text));
    if (o.undo) {
      const u = el("button", "pp-toast-undo", "Undo"); u.type = "button";
      u.addEventListener("click", function () { hide(); clearTimeout(toastTimer); o.undo(); if (Date.now() - touchBuzzAt > 1200) buzz(); });
      t.appendChild(u);
    }
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hide, o.undo ? 5000 : 2200);
  }
  // Hold (~0.45 s) on a node: onHold runs, and the tap that follows the hold is swallowed.
  function onHold(node, fn) {
    let timer = null, x = 0, y = 0, fired = false;
    const stop = function () { clearTimeout(timer); timer = null; };
    node.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      fired = false; x = e.clientX; y = e.clientY; stop();
      timer = setTimeout(function () { timer = null; fired = true; fn(e); }, 450);
    });
    node.addEventListener("pointermove", function (e) { if (timer && Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 12) stop(); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) { node.addEventListener(ev, stop); });
    node.addEventListener("click", function (e) { if (fired) { fired = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    node.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }

  function withIcon(tag, cls, iconName, text) {
    const e = el(tag, cls);
    e.appendChild(icon(iconName));
    if (text != null) e.appendChild(document.createTextNode(text));
    return e;
  }
  function ppill(p) {
    const s = el("span", "ppill");
    s.appendChild(document.createTextNode(p.pct + "%"));
    s.appendChild(el("span", "sep"));
    s.appendChild(document.createTextNode(p.n + "/" + p.total));
    return s;
  }
  function parseSlot(s) {
    if (s === "?") return { unknown: true, label: "?" };
    let quality = null;
    let base = s;
    const m = s.match(/^(.*) \((Rare|Stellar) or better\)$/);
    if (m) { base = m[1]; quality = m[2]; }
    return { unknown: false, options: base.split(" or "), quality: quality, label: s };
  }
  function dishIcon(dish) { return DISH_ICON[dish] || dish; }
  function whereFact(c) {
    if (isHome(c)) return withIcon("span", "fact home", "home", "My planet");
    if (c.where === "hexia" || c.where === "taffeh") {
      const g = c.where.charAt(0).toUpperCase() + c.where.slice(1);
      return withIcon("span", "fact away", "rocket", g + " — visit a friend");
    }
    const sz = seasonOf("creature", c);
    if (sz) { const e = el("span", "fact away"); e.appendChild(seasonBadge(sz)); e.appendChild(document.createTextNode(" " + isletLabel(c))); return e; }
    return withIcon("span", "fact away", "boat", isletLabel(c));
  }

  // ---------- Rows ----------
  const openRows = new Set();

  function checkButton(item) {
    const set = caught[item.cat];
    const btn = el("button", "check");
    btn.type = "button";
    btn.appendChild(icon("check"));
    const done = set.has(item.name);
    btn.setAttribute("aria-pressed", done ? "true" : "false");
    btn.setAttribute("aria-label", (item.feast ? "Got it: " : item.cat === "recipes" ? "Learned (cooked once): " : "Caught: ") + shownName(item));
    if (flashKey === item.cat + ":" + item.name) btn.classList.add("pp-pop");
    btn.addEventListener("click", function () { toggleCaught(item); });
    return btn;
  }
  // Tick or untick one entry, with feedback and Undo (its quality comes back too).
  let flashKey = null;
  function toggleCaught(item) {
    const set = caught[item.cat], key = item.cat + ":" + item.name, had = set.has(item.name), q = quality[key];
    if (had) { set.delete(item.name); delete quality[key]; save(STORE_QUALITY, quality); }
    else set.add(item.name);
    saveCaught();
    flashKey = key; renderAll(); flashKey = null;
    const what = item.cat === "recipes" ? (had ? "not learned" : "learned") : (had ? "unticked" : "ticked");
    feedback({ text: shownName(item) + " " + what, strong: !had, undo: function () {
      if (had) { set.add(item.name); if (q) { quality[key] = q; save(STORE_QUALITY, quality); } } else set.delete(item.name);
      saveCaught(); renderAll();
    } });
  }

  // Strength and effects of a dish, as the game prints them ("Strength +40", "Power Spread I"); "?" = not known yet.
  function dishFx(item) { return (D.dishFx && D.dishFx[item.name]) || null; }
  function fxFamily(name) { return name.replace(/ I{1,3}$/, ""); }
  function fxIcon(name) {
    const f = D.fxInfo && D.fxInfo[fxFamily(name)];
    if (!f || !f[0]) return null;
    const i = el("img"); i.src = "icons/" + f[0] + ".png"; i.alt = ""; return i;
  }
  function fxLine(item) {
    const fx = dishFx(item);
    const s = el("span", "dish-fx");
    s.appendChild(document.createTextNode("Strength " + (fx && fx[0] != null ? "+" + fx[0] : "?")));
    (fx ? fx[1] : []).forEach(function (b) {
      const ic = fxIcon(b);
      if (ic) s.appendChild(ic);
      s.appendChild(document.createTextNode((ic ? "" : " · ") + b));
    });
    return s;
  }
  function renderRow(item, opts) {
    opts = opts || {};
    const key = item.cat + ":" + item.name;
    const done = caught[item.cat].has(item.name);
    const isRecipe = item.cat === "recipes";
    const open = opts.open || openRows.has(key);
    const li = el("li", "row" + (done ? " done" : "") + (open && !(quickTick && !opts.noQuick) ? " open" : "") + (quickTick && !opts.noQuick ? " qt" : ""));

    const head = el("div", "row-head");
    const main = el("button", "row-main");
    main.type = "button";
    main.setAttribute("aria-expanded", open ? "true" : "false");
    const ped = el("span", "ped");
    // Not caught yet: the spot's icon instead of the picture (no spoilers), when the spot has one.
    const spotOnly = !done && !isRecipe && !!window.PP_ICONS[item.location];
    const art = spotOnly ? null : artUrl(item);
    if (spotOnly) {
      ped.className = "ped spot";
      ped.appendChild(icon(item.location));
      ped.title = item.location;
    } else if (art) {
      ped.className = "ped art" + podClass(item, art);
      const img = el("img");
      img.src = art; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      ped.appendChild(img);
    } else {
      ped.appendChild(icon(isRecipe ? dishIcon(item.dish) : item.kind ? SHORE_ICON[item.kind] :
        (window.PP_ICONS[item.location] ? item.location : item.cat)));
    }
    if (item.where === "hexia" || item.where === "taffeh") {
      const tag = el("span", "gtag g-" + item.where);
      tag.title = "Only in " + (item.where === "hexia" ? "Hexia" : "Taffeh");
      tag.appendChild(el("span", "gsym"));
      ped.appendChild(tag);
    } else if (isIslet(item)) {
      const tag = el("span", "gtag g-islet");
      tag.title = "Only on islets: " + isletLabel(item);
      const gx = item.where === "islet-t31" ? "taffeh" : item.where === "islet-h83" ? "hexia" : null;
      const sz = seasonOf("creature", item);
      if (sz) { tag.className = "gtag g-islet g-season"; tag.title = sz.name + " Limited: " + isletLabel(item); tag.appendChild(seasonBadge(sz)); }
      else if (gx) tag.appendChild(el("span", "gsym g-" + gx)); else tag.appendChild(icon("star"));
      ped.appendChild(tag);
    }
    const q = qualityOf(item);
    if (q) ped.appendChild(qualityMarks(item, q));
    main.appendChild(ped);
    const text = el("span", "row-text");
    text.appendChild(el("span", "row-name", shownName(item)));
    const sub = el("span", "row-sub");
    if (item.unknown) {
      sub.appendChild(el("span", null, "Not known yet"));
    } else if (item.mystery) {
      sub.appendChild(withIcon("span", null, "recipes", "Chance with the " + item.cookware));
    } else if (item.feast) {
      sub.appendChild(withIcon("span", null, "star", "Lucky " + item.feastOf));
    } else if (isRecipe) {
      if (item.type === "Secret") sub.appendChild(el("span", null, "Secret" + (item.from ? " · " + item.from : "")));
      else sub.appendChild(el("span", null, item.level == null ? "Freestyle" : "Cooking Lv. " + item.level));
      sub.appendChild(fxLine(item));
      if (!done) sub.appendChild(withIcon("span", null, "lock", "ingredients hidden"));
      if (opts.missing) {
        sub.appendChild(el("span", "need", (opts.needQ ? "Needs " : "Missing: ") + opts.missing));
        // Only one thing missing: a trade could finish it (the first option of that slot)
        // A general kind (Grain, Fruit, Fish…) isn't an item name: open the board without copying
        if (opts.trade) sub.appendChild(tradeButton(GENERAL.has(opts.trade) || PARENTS[opts.trade] || ["Produce", "Flower", "Mushroom"].indexOf(opts.trade) !== -1 ? null : opts.trade));
      }
      if (opts.note) sub.appendChild(opts.note);
    } else {
      const t = TIME_INFO[item.time] || TIME_INFO.all;
      sub.appendChild(withIcon("span", null, t[0], t[1]));
      if (item.seasons.indexOf("all") !== -1) sub.appendChild(withIcon("span", null, "allyear", "All year"));
      else item.seasons.forEach(function (s) { sub.appendChild(withIcon("span", null, s, SEASON_TITLE[s] || s)); });
      if (item.weather === "rainy") sub.appendChild(withIcon("span", "need", "rainy", "Rain only"));
      if (item.weather === "snowy") sub.appendChild(withIcon("span", "need", "snowy", "Snow only"));
      if (isLastOne(item)) sub.appendChild(withIcon("span", "last", "star", "Last one for " + item.set + "!"));
    }
    text.appendChild(sub);
    main.appendChild(text);
    main.addEventListener("click", function () {
      if (quickTick) { toggleCaught(item); return; }
      const nowOpen = !li.classList.contains("open");
      li.classList.toggle("open", nowOpen);
      main.setAttribute("aria-expanded", nowOpen ? "true" : "false");
      if (nowOpen) openRows.add(key); else openRows.delete(key);
    });
    // Hold a row: Quick tick (then every tap on a row ticks it).
    if (!opts.noQuick) onHold(main, function () { if (!quickTick) setQuickTick(true); toggleCaught(item); });
    head.appendChild(main);
    head.appendChild(checkButton(item));
    li.appendChild(head);

    const details = el("div", "row-details");
    const facts = el("div", "facts");
    if (item.price != null) facts.appendChild(withIcon("span", "fact gold", "coin", item.price + " Dough"));
    if (item.unknown) {
      facts.appendChild(withIcon("span", "fact", "sparkle", "Nobody knows this dish yet. It gets its name here once it is found."));
    } else if (item.mystery) {
      facts.appendChild(withIcon("span", "fact", "recipes",
        "Can turn up by chance when cooking anything with the " + item.cookware));
    } else if (item.feast) {
      facts.appendChild(withIcon("span", "fact", "star",
        "Can appear by luck when cooking a dish of this kind: " + item.feastOf));
    } else if (isRecipe) {
      facts.appendChild(withIcon("span", "fact", dishIcon(item.dish), DISH_TITLE[item.dish] || item.dish));
      ((dishFx(item) || [0, []])[1]).forEach(function (b) {
        const info = D.fxInfo && D.fxInfo[fxFamily(b)];
        const f = el("span", "fact fx-desc");
        const ic = fxIcon(b);
        if (ic) f.appendChild(ic);
        f.appendChild(el("b", null, b + ": "));
        f.appendChild(document.createTextNode(info ? info[1] : ""));
        f.appendChild(document.createTextNode(" (a chance after eating)"));
        facts.appendChild(f);
      });
      if (item.type) facts.appendChild(el("span", "fact", item.type));
      if (!done) {
        facts.appendChild(withIcon("span", "fact locked", "lock", "Cook it once to reveal the ingredients"));
      } else {
        if (item.cookware) facts.appendChild(el("span", "fact", item.cookware));
        details.appendChild(facts);
        const ings = el("div", "facts");
        item.ingredients.map(parseSlot).forEach(function (s) {
          if (s.unknown) { ings.appendChild(el("span", "fact warn", "? unknown")); return; }
          const f = el("span", "fact ing");
          f.appendChild(slotNodes({ options: s.options.map(function (o) { return o === "Produce" || GENERAL.has(o) ? o : o; }), quality: s.quality }, " / "));
          if (s.quality) f.title = s.quality + " quality or better: " + QCOL[SLOT_Q[s.quality]] + " or better";
          ings.appendChild(f);
        });
        details.appendChild(ings);
        details.appendChild(qualityPicker(item));
        li.appendChild(details);
        return li;
      }
    } else {
      const st = el("span", "fact stars", "★".repeat(item.rarity));
      st.setAttribute("aria-label", item.rarity + " stars");
      facts.appendChild(st);
      facts.appendChild(whereFact(item));
      facts.appendChild(withIcon("span", "fact", window.PP_ICONS[item.location] ? item.location : "sparkle", item.location));
      if (item.set) facts.appendChild(withIcon("span", "fact gold", "sparkle", item.set));
      if (item.unverified) facts.appendChild(el("span", "fact warn", "unverified"));
      // Comes to your planet once a vignette is set up (vignettes.js)
      const vg = window.PPVignettes && window.PPVignettes.bringer(item.name);
      if (vg) {
        const vb = el("button", "fact vg-fact", (vg.done ? "✓ " : "") + "Comes when you set up " + vg.name);
        vb.type = "button";
        vb.addEventListener("click", function (e) { e.stopPropagation(); window.PPVignettes.open(vg.slug); });
        facts.appendChild(vb);
      }
      facts.appendChild(tradeButton(item.name, "Find trades"));
    }
    details.appendChild(facts);
    if (hasQuality(item)) details.appendChild(qualityPicker(item));
    li.appendChild(details);
    return li;
  }

  // Trading board (gameta.gg): its search can't be linked to, so the item's name is copied on the way.
  const TRADE_URL = "https://gameta.gg/petit-planet/trading/?tab=requests";
  function tradeNote(text) {
    let n = document.getElementById("trade-note");
    if (!n) { n = el("div", "trade-note"); n.id = "trade-note"; n.setAttribute("role", "status"); document.body.appendChild(n); }
    n.textContent = text;
    n.classList.add("on");
    clearTimeout(tradeNote.t);
    tradeNote.t = setTimeout(function () { n.classList.remove("on"); }, 3200);
  }
  // name = null: a general kind (Grain, Fruit…) – the button just opens the board, nothing is copied.
  function tradeButton(name, label) {
    const b = el("button", "trade-mini");
    b.type = "button";
    b.title = name ? "Find " + name + " on the trading board (copies the name)" : "Open the trading board";
    b.setAttribute("aria-label", b.title);
    const im = el("img"); im.src = "icons/trade-rack.png"; im.alt = "";
    b.appendChild(im);
    if (label) b.appendChild(el("span", null, label));
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      if (!name) { window.open(TRADE_URL, "_blank", "noopener"); return; }
      const done = function (ok) { tradeNote(ok ? "Copied \u201C" + name + "\u201D: paste it in the search bar" : "Search for \u201C" + name + "\u201D on the trading board"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(name).then(function () { done(true); }, function () { done(false); });
      else done(false);
      window.open(TRADE_URL, "_blank", "noopener");
    });
    return b;
  }

  function fillList(listEl, emptyEl, nodes) {
    listEl.replaceChildren.apply(listEl, nodes);
    if (emptyEl) emptyEl.hidden = nodes.length > 0;
  }

  // ---------- Home ----------
  // One-time question on Home for devices that got the old starting list of catches.
  function seedPrompt() {
    let box = $("seed-ask");
    const asked = load("pp.seedask.v1", null), left = asked ? [] : seededLeft(), nbOld = !asked && nbSeeded();
    if (!left.length && !nbOld) { if (box) box.remove(); return; }
    if (!box) {
      box = el("div", "panel seed-ask"); box.id = "seed-ask";
      const ban = $("home-banner"); if (ban) ban.after(box); else $("view-home").prepend(box);
    }
    box.replaceChildren();
    box.appendChild(el("b", null, "Already ticked when you installed?"));
    box.appendChild(el("p", "hint", "Older versions of this guide came with " + [left.length ? left.length + " creatures ticked as caught (with their best quality)" : "", nbOld ? "4 neighbors met (3 living with you), their Bond and 39 Archiboos" : ""].filter(Boolean).join(" and ") + " already filled in, from the guide author's game. If they aren't yours, clear them. Anything you ticked yourself stays."));
    const row = el("div", "seed-row");
    const clr = el("button", "btn small", "Clear them"); clr.type = "button";
    clr.addEventListener("click", function () {
      if (!confirm("Clear what came already filled in?")) return;
      left.forEach(function (key) { const i = key.indexOf(":"); caught[key.slice(0, i)].delete(key.slice(i + 1)); delete quality[key]; });
      if (nbOld) { settings.nb = { archiboos: 0, people: {} }; saveSettings(); }
      saveCaught(); save(STORE_QUALITY, quality); save("pp.seedask.v1", "cleared");
      location.reload();
    });
    const keep = el("button", "btn small light", "Keep, they're mine"); keep.type = "button";
    keep.addEventListener("click", function () { save("pp.seedask.v1", "kept"); seedPrompt(); });
    row.appendChild(clr); row.appendChild(keep); box.appendChild(row);
  }
  // Neighbors data loads after this file: ask again once everything is in.
  window.addEventListener("load", function () { seedPrompt(); });
  function renderHome() {
    seedPrompt();
    const host = $("home-tiles");
    host.replaceChildren();
    CATS.forEach(function (cat) {
      const p = progressOf(cat);
      const t = el("button", "tile");
      t.type = "button";
      t.dataset.cat = cat;
      const ic = el("span", "tile-icon");
      ic.appendChild(icon(cat));
      t.appendChild(ic);
      t.appendChild(el("span", "tile-name", CAT_TITLE[cat]));
      t.appendChild(ppill(p));
      const bar = el("span", "bar");
      const fillBar = el("span");
      fillBar.style.width = p.pct + "%";
      bar.appendChild(fillBar);
      t.appendChild(bar);
      t.setAttribute("aria-label", CAT_TITLE[cat] + ": " + p.n + " of " + p.total + (cat === "recipes" ? " learned" : " caught"));
      t.addEventListener("click", function () { currentCat = cat; setupCollectionControls(); renderCollection(); showView("collection"); });
      host.appendChild(t);
    });
    const sp = setsProgress();
    $("home-sets-count").textContent = sp.n + "/" + sp.total;
    if (window.PPHome) window.PPHome.render();
  }

  // Creatures out right now (server time, this month's season, the weather last picked in Catch now)
  // that you haven't caught yet. Used by Home's "finish a collection" box.
  // o (optional): { season, time, weather } picked on Home instead of the real ones.
  function realSeason() { return ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][new Date().getMonth()]; }
  function nowWeather() { const w = load(STORE_NOW, {}).weather; return ["clear", "rainy", "snowy"].indexOf(w) === -1 ? "clear" : w; }
  // Home's weather badge and Catch now share the weather.
  function setNowWeather(w) {
    save(STORE_NOW, Object.assign(load(STORE_NOW, {}), { weather: w }));
    const r = document.querySelector('input[name="weather"][value="' + w + '"]');
    if (r) { r.checked = true; renderNow(); }
  }
  function catchableNow(o) {
    o = o || {};
    const season = o.season || realSeason();
    const weather = o.weather || nowWeather();
    const time = o.time || autoTime();
    let items = [];
    SET_CATS.forEach(function (k) { items = items.concat(available(k)); });
    return { season: season, weather: weather, time: time, items: items.filter(function (c) {
      return !isDone(c) && (c.seasons.indexOf("all") !== -1 || c.seasons.indexOf(season) !== -1) &&
        // Islets keep their own time and weather: you go to the right islet whatever it's like at home.
        (isIslet(c) || ((c.time === "all" || c.time === time) && (c.weather === "any" || c.weather === weather)));
    }) };
  }

  // ---------- Collection ----------
  let currentCat = "fish";
  let openSet = null;     // the group (collection, spot, category) opened in the cards; one at a time
  const shutSets = new Set(); // while searching or filtering every card is open: the ones tapped shut

  // "By spot / By collection" choice per category, remembered between visits.
  // Every category opens By collection, like the game Omnidex. Dishes: By collection (dish kind) or By category.
  try { localStorage.removeItem("pp.view.v1"); } catch (e) { /* ignore */ }
  const viewPicked = load(STORE_VIEW, {});
  const viewMode = Object.assign({ fish: "set", bugs: "set", shore: "set", recipes: "set" }, viewPicked);
  function bySet() { return SET_CATS.indexOf(currentCat) !== -1 && viewMode[currentCat] === "set"; }
  function byDish() { return currentCat === "recipes" && viewMode.recipes === "set"; }
  // A dish's category, as the game prints it on its card.
  function dishCategory(it) { return it.mystery ? "???" : it.feast ? "Miracle" : String(it.type); }

  // What the tiles (and the "Spot / Dish / Category" filter) split the current category into.
  const RECIPE_TYPES = ["Simple", "Signature", "Banquet", "Secret", "Miracle", "???", "null"];
  function groupKey(it) {
    if (currentCat === "recipes") return byDish() ? it.dish : dishCategory(it);
    if (bySet()) return it.set;
    if (currentCat === "shore") return it.kind;
    return it.location;
  }
  function groupKeys(items) {
    if (currentCat === "recipes") return byDish() ? DISH_ORDER.slice() : RECIPE_TYPES.slice();
    if (bySet()) return visibleSets(currentCat).map(function (s) { return s.name; });
    if (currentCat === "shore") return SHORE_GROUPS.slice();
    return spotsOf(items);
  }
  function groupTitle(k) {
    if (currentCat === "recipes") return byDish() ? (DISH_TITLE[k] || k) : k === "null" ? "Category not known yet" : k;
    return k;
  }
  function groupIcon(k) {
    if (currentCat === "recipes") {
      if (byDish()) return dishIcon(k);
      return k === "null" ? "sparkle" : k === "Miracle" ? "star" : k === "???" ? "recipes" : "type-" + k.toLowerCase();
    }
    if (bySet()) return currentCat;
    if (currentCat === "shore") return SHORE_ICON[k];
    return k; // spot names are icon names too
  }
  function groupWord() {
    if (bySet() || byDish()) return "collections";
    return currentCat === "recipes" ? "categories" : currentCat === "shore" ? "kinds" : "spots";
  }
  // The game's "Collection Progress" bar: one point per creature registered, rewards at set totals.
  function renderMilestones() {
    const box = $("milestones");
    const m = (D.milestones || {})[currentCat];
    box.hidden = !m;
    if (!m) return;
    const names = new Set(DATA[currentCat].map(function (it) { return it.name; }));
    const pts = Array.from(caught[currentCat]).filter(function (n) { return names.has(n); }).length;
    const last = m.steps[m.steps.length - 1];
    const next = m.steps.find(function (s) { return pts < s; });
    const head = el("div", "ms-head");
    head.appendChild(withIcon("span", "ms-title", "sparkle", "Collection progress"));
    head.appendChild(el("span", "ppill", next ? "Next reward at " + next : "All rewards earned"));   // the header pill has the caught/total
    const track = el("div", "ms-track");
    const fill = el("span", "ms-fill");
    fill.style.width = Math.min(100, (pts / last) * 100) + "%";
    track.appendChild(fill);
    m.steps.forEach(function (s, i) {
      const isFinal = i === m.steps.length - 1;
      const dot = el("span", "ms-dot" + (pts >= s ? " got" : "") + (isFinal ? " final" : ""));
      dot.style.left = (s / last) * 100 + "%";
      dot.appendChild(icon(pts >= s ? "check" : isFinal ? "star" : "coin"));
      dot.appendChild(el("span", "ms-num", String(s)));
      dot.title = s + ": " + (isFinal ? "a " + m.final : m.step);
      track.appendChild(dot);
    });
    const note = el("p", "ms-note", next
      ? (next - pts) + " more to reach " + next + " — reward: " + (next === last ? "a " + m.final : m.step)
      : "All rewards earned ✓");
    box.replaceChildren(head, track, note);
  }
  function setNote(ss) {
    if (ss.complete) return "Complete! ✓";
    if (ss.hiddenMissing && ss.hiddenMissing === ss.missing.length)
      return "Waiting on " + ss.hiddenMissing + " you can't reach yet";
    if (ss.hiddenMissing) return ss.hiddenMissing + " not reachable yet";
    return "";
  }
  function setByName(name) {
    return SETS[currentCat].find(function (s) { return s.name === name; });
  }

  function setupCollectionControls() {
    const isRecipe = currentCat === "recipes";
    const grp = $("col-group");
    grp.replaceChildren();
    $("lbl-group").textContent = bySet() || byDish() ? "Collection" : isRecipe ? "Category" : currentCat === "shore" ? "Kind" : "Spot";
    const sw = $("view-switch");
    sw.hidden = false;
    sw.querySelector('[data-mode="spot"]').textContent = isRecipe ? "By category" : currentCat === "shore" ? "By kind" : "By spot";
    sw.querySelectorAll("button").forEach(function (b) {
      const on = b.dataset.mode === viewMode[currentCat];
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    grp.appendChild(new Option("All " + groupWord(), ""));
    const avail = listed(currentCat);
    groupKeys(avail).forEach(function (k) {
      if (avail.some(function (it) { return groupKey(it) === k; })) grp.appendChild(new Option(groupTitle(k), k));
    });
    $("wrap-where").hidden = isRecipe;
    $("col-where").value = "";
    $("wrap-type").hidden = !isRecipe || byDish();
    const ty = $("col-type");
    ty.replaceChildren(new Option("All dishes", ""));
    DISH_ORDER.forEach(function (d) { ty.appendChild(new Option(DISH_TITLE[d] || d, d)); });
    const st = $("col-status");
    st.replaceChildren(new Option("All", ""),
      new Option(isRecipe ? "Not learned yet" : "Not caught", "missing"),
      new Option(isRecipe ? "Learned" : "Caught", "done"));
    const so = $("col-sort");
    // A dish has no fixed price (it depends on its ingredients), so recipes sort by name or level only.
    so.replaceChildren();
    // Dishes, All and By category: most proficient first, then in the order they unlock. Everything else (and dishes
    // By collection) lists in the game Omnidex order first (collection after collection, each in its own order).
    if (isRecipe && !byDish()) so.appendChild(new Option("Proficiency", "prof"));
    so.appendChild(new Option("Game order", "dex"));
    so.appendChild(new Option("Name", "name"));
    if (isRecipe) so.appendChild(new Option("Level", "level"));
    else { so.appendChild(new Option("Price", "price")); so.appendChild(new Option("Rarity", "rarity")); }
    openSet = null; shutSets.clear();
    $("col-search").placeholder = "Search " + CAT_LABEL[currentCat] + "…";
    $("cat-label").textContent = CAT_TITLE[currentCat];
    document.querySelectorAll("#cat-switch button").forEach(function (b) {
      const on = b.dataset.cat === currentCat;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function spotsOf(items) {
    return Array.from(new Set(items.map(function (c) { return c.location; }))).sort(function (a, b) {
      return (AREA_LEVEL[a] || 0) - (AREA_LEVEL[b] || 0) || a.localeCompare(b);
    });
  }

  // Sort direction per sort, remembered: 1 = A→Z / low→high, -1 = Z→A / high→low.
  const STORE_SORTDIR = "pp.sortdir.v1";
  const sortDir = load(STORE_SORTDIR, {});
  const DEFAULT_DIR = { prof: 1, dex: 1, name: 1, price: -1, rarity: -1, level: 1 };
  function defaultSort() { return currentCat === "recipes" && !byDish() ? "prof" : "dex"; }
  // Proficiency order: regular dishes Perfect → Mastered → Proficient → Beginner → not learned, each by the Cooking
  // level it needs (freestyle = Lv. 3), then the game order; then Secret recipes, Miracle Feasts and ??? dishes (yours first).
  function profKey(it) {
    const kind = it.mystery || it.unknown ? 3 : it.feast ? 2 : it.type === "Secret" ? 1 : 0;
    const q = kind === 0 ? (isDone(it) ? 4 - qualityOf(it) : 4) : (isDone(it) ? 0 : 1);
    const lv = kind === 0 ? (it.level == null ? FREESTYLE_LEVEL : it.level) : 0;
    return ((kind * 10 + q) * 100 + lv) * 100000 + dexRank(it);
  }
  function dirOf(sort) { return sortDir[sort] || DEFAULT_DIR[sort] || 1; }
  function showSortDir() {
    const sort = $("col-sort").value, d = dirOf(sort), b = $("col-sortdir");
    b.textContent = sort === "prof" ? (d === 1 ? "↓ Most proficient first" : "↑ Least proficient first") : sort === "dex" ? (d === 1 ? "↓ First to last" : "↑ Last to first") : sort === "name" ? (d === 1 ? "↓ A to Z" : "↑ Z to A") : (d === 1 ? "↑ Low to high" : "↓ High to low");
    b.setAttribute("aria-label", "Sort order: " + b.textContent.slice(2) + ". Tap to flip.");
  }
  // Place in the game Omnidex: the set's place, then the creature's place in it.
  function dexRank(it) {
    if (it.cat === "recipes") return DISH_ORDER.indexOf(it.dish) * 1000 + (DISH_RANK[it.name] != null ? DISH_RANK[it.name] : 999);
    const s = setOf(it);
    if (!s) return 1e6;
    return SETS[it.cat].indexOf(s) * 1000 + s.items.indexOf(it);
  }
  function sorter(sort, dir) {
    dir = dir || 1;
    return function (a, b) {
      let d;
      if (sort === "prof") d = profKey(a) - profKey(b);
      else if (sort === "dex") d = dexRank(a) - dexRank(b);
      else if (sort === "price") d = (a.price || 0) - (b.price || 0);
      else if (sort === "rarity") d = a.rarity - b.rarity;
      else if (sort === "level") {
        d = (a.level == null ? FREESTYLE_LEVEL : a.level) - (b.level == null ? FREESTYLE_LEVEL : b.level);
      } else d = a.name.localeCompare(b.name);
      return d * dir || a.name.localeCompare(b.name);
    };
  }

  // One group as a card (collection, spot or category): its progress and reward; open, it lists its members.
  function accCard(g, open, browsing) {
    const set = bySet() ? setByName(g.key) : null, ss = set ? setState(set) : null;
    const n = ss ? ss.n : g.items.filter(isDone).length, total = ss ? ss.total : g.items.length;
    const p = { n: n, total: total, pct: Math.round((n / total) * 100) };
    const box = el("section", "acc" + (open ? " open" : "") + (ss && ss.complete ? " complete" : ""));
    const hb = el("button", "acc-head");
    hb.type = "button";
    hb.setAttribute("aria-expanded", open ? "true" : "false");
    const ic = el("span", "tile-icon");
    const tsz = set && !(ss && ss.complete) ? seasonOf("set", set.name) : null;
    ic.appendChild(tsz ? seasonBadge(tsz, "big") : icon(ss && ss.complete ? "check" : g.ico));
    hb.appendChild(ic);
    const txt = el("span", "acc-text");
    txt.appendChild(el("span", "tile-name", g.title));
    const line = el("span", "acc-line");
    line.appendChild(ppill(p));
    const bar = el("span", "bar"), fill = el("span");
    fill.style.width = p.pct + "%"; bar.appendChild(fill); line.appendChild(bar);
    txt.appendChild(line);
    if (ss && setNote(ss)) txt.appendChild(el("span", "tile-note", setNote(ss)));
    // Open with something to tick: the reward moves to the Tick all line below.
    const members = set ? set.items : byDish() ? listed("recipes").filter(function (it) { return it.dish === g.key && !it.unknown; }) : null;
    const canTick = open && members && members.some(function (it) { return !isDone(it); });
    if (set && set.reward && !canTick) txt.appendChild(withIcon("span", "tile-note reward", "star", set.reward));
    hb.appendChild(txt);
    hb.appendChild(el("span", "acc-chev", open ? "▴" : "▾"));
    hb.addEventListener("click", function () {
      if (!browsing) { if (open) shutSets.add(g.key); else shutSets.delete(g.key); renderCollection(); return; }
      openSet = open ? null : g.key;
      renderCollection();
      const now = $("col-groups").querySelector(".acc.open");
      if (now) now.scrollIntoView({ block: "start" });   // instant: the card that closed above would throw a smooth scroll off
    });
    box.appendChild(hb);
    if (open) {
      // Tick all: every member of the collection at once (dishes nobody knows yet stay as they are).
      if (canTick) {
        const line = el("div", "acc-tick");
        if (set && set.reward) line.appendChild(withIcon("span", "tile-note reward", "star", set.reward));
        const all = el("button", "acc-tickall", "✓ Tick all");
        all.type = "button";
        all.addEventListener("click", function () { members.forEach(function (it) { caught[it.cat].add(it.name); }); saveCaught(); renderAll(); });
        line.appendChild(all);
        box.appendChild(line);
      }
      const ul = el("ul", "rows");
      g.items.forEach(function (it) { ul.appendChild(renderRow(it)); });
      box.appendChild(ul);
    }
    return box;
  }
  // ---------- Quick tick: hold a row (or tap Quick tick), then each tap on a row ticks it ----------
  let quickTick = false;
  const shown = { collection: [], now: [] };   // what the list shows now, for Tick all shown
  function setQuickTick(on) {
    quickTick = on;
    if (on) openRows.clear();
    renderCollection(); renderNow();
  }
  function renderQtBar() {
    let bar = $("qt-bar");
    ["btn-qt", "btn-qt-now"].forEach(function (id) { const b = $(id); if (b) { b.classList.toggle("on", quickTick); b.setAttribute("aria-pressed", quickTick ? "true" : "false"); } });
    const here = currentView === "collection" || currentView === "now";
    document.documentElement.classList.toggle("qt-on", quickTick && here);
    if (!quickTick || !here) { if (bar) bar.hidden = true; return; }
    if (!bar) { bar = el("div", "qt-bar"); bar.id = "qt-bar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Quick tick"); document.body.appendChild(bar); }
    bar.hidden = false;
    bar.replaceChildren();
    const left = (shown[currentView] || []).filter(function (it) { return !isDone(it) && !it.unknown; });
    const txt = el("span", "qt-txt");
    txt.appendChild(el("b", null, "Quick tick"));
    txt.appendChild(el("span", null, "Tap a row to tick it"));
    bar.appendChild(txt);
    if (left.length) {
      const all = el("button", "qt-all", "✓ Tick all " + left.length); all.type = "button";
      all.setAttribute("aria-label", "Tick all " + left.length + " shown");
      all.addEventListener("click", function () {
        left.forEach(function (it) { caught[it.cat].add(it.name); });
        saveCaught(); renderAll();
        feedback({ text: left.length + " ticked", strong: true, undo: function () {
          left.forEach(function (it) { caught[it.cat].delete(it.name); }); saveCaught(); renderAll();
        } });
      });
      bar.appendChild(all);
    }
    const done = el("button", "qt-done", "Done"); done.type = "button";
    done.addEventListener("click", function () { setQuickTick(false); });
    bar.appendChild(done);
  }

  function renderCollection() {
    if (currentView === "collection") setTint();
    // Trading covers creatures (and crops, flowers, materials), not dishes
    if ($("trade-col")) $("trade-col").hidden = currentCat === "recipes";
    const q = $("col-search").value.trim().toLowerCase();
    const grp = $("col-group").value;
    const where = $("col-where").value;
    const status = $("col-status").value;
    const sort = $("col-sort").value;
    const type = $("col-type").value;
    const isRecipe = currentCat === "recipes";

    const active = [grp, isRecipe ? "" : where, isRecipe ? type : "", status, sort !== defaultSort() ? sort : ""]
      .filter(Boolean).length;
    $("filter-badge").hidden = active === 0;
    $("filter-badge").textContent = active;

    const items = listed(currentCat).filter(function (it) {
      if (q && it.name.toLowerCase().indexOf(q) === -1) return false;
      if (grp && groupKey(it) !== grp) return false;
      if (isRecipe && type && it.dish !== type) return false;
      if (it.cat !== "recipes" && where === "home" && !isHome(it)) return false;
      if (it.cat !== "recipes" && where === "away" && isHome(it)) return false;
      if (status === "done" && !isDone(it)) return false;
      if (status === "missing" && isDone(it)) return false;
      return true;
    }).sort(sorter(sort, dirOf(sort)));
    showSortDir();

    const groups = groupKeys(items).map(function (k) {
      return { key: k, title: groupTitle(k), ico: groupIcon(k),
        items: items.filter(function (it) { return groupKey(it) === k; }) };
    });
    const filled = groups.filter(function (g) { return g.items.length; });

    const host = $("col-groups");
    host.replaceChildren();
    const browsing = !q && active === 0;
    $("secret-box").hidden = !(isRecipe && browsing);
    if (viewMode[currentCat] === "all" || filled.length < 2) {
      // All: every entry as one list, in the chosen order (no collection cards).
      const ul = el("ul", "rows");
      items.forEach(function (it) { ul.appendChild(renderRow(it)); });
      host.appendChild(ul);
    } else {
      // A card per collection (or spot, or category): tap to open it in place and close the one that was open.
      // Searching or filtering: every card with a match is open.
      filled.forEach(function (g) {
        host.appendChild(accCard(g, browsing ? openSet === g.key : !shutSets.has(g.key), browsing));
      });
    }
    $("col-empty").hidden = items.length > 0;
    shown.collection = items;
    renderMilestones();
    renderQtBar();

    refreshPill();
  }
  // The % pill in the top bar, on every Omnidex page (Fish, Bugs, Shore, Recipes, Plants, Wardrobe, Furniture, Vignettes).
  function refreshPill() {
    const v = currentView;
    let p = null;
    if (v === "collection") p = progressOf(currentCat);
    else if (v === "plants" && window.PPPlants) p = window.PPPlants.progress();
    else if (v === "wardrobe" && window.PPWardrobe) p = window.PPWardrobe.progress();
    else if (v === "furniture" && window.PPFurniture) p = window.PPFurniture.progress();
    else if (v === "vignettes" && window.PPVignettes) { const n = window.PPVignettes.count(), t = window.PPVignettes.total(); p = { n: n, total: t, pct: t ? Math.round(n / t * 100) : 0 }; }
    const pill = $("progress");
    pill.hidden = !p;
    if (p) pill.replaceChildren.apply(pill, Array.from(ppill(p).childNodes));
  }

  function addSecret() {
    const typed = $("secret-input").value.trim().toLowerCase();
    if (!typed) return;
    const match = DATA.recipes.find(function (r) { return r.type === "Secret" && r.name.toLowerCase() === typed; });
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
    return { h: (now.getUTCHours() + SERVER_UTC_OFFSET + 24) % 24, m: now.getUTCMinutes() };
  }
  function autoTime() { const s = serverHour(); return s.h >= 6 && s.h < 18 ? "day" : "night"; }
  function updateClock() {
    const s = serverHour();
    $("server-clock").textContent = "· server " + String(s.h).padStart(2, "0") + ":" + String(s.m).padStart(2, "0") +
      " (" + autoTime() + ")";
  }

  // Catch now: the filters fold into one line ("Winter · Night · Clear · My planet · Not caught"), results first.
  function nowSummary(cat, season, time, weather, homeOnly, missingOnly) {
    const label = function (name, v) { const i = document.querySelector('input[name="' + name + '"][value="' + v + '"]'); return i ? i.parentElement.textContent.trim() : ""; };
    const t = time === "auto" ? (autoTime() === "night" ? "Night" : "Day") + " (now)" : label("time", time);
    const parts = [cat === "all" ? "" : label("ncat", cat), season ? label("season", season) : "", t, label("weather", weather),
      homeOnly ? "My planet" : "", missingOnly ? "Not caught" : ""].filter(Boolean);
    $("now-sum-text").textContent = parts.join(" · ");
  }
  function renderNow() {
    const cat = radioValue("ncat") || "all";
    const season = radioValue("season");
    let time = radioValue("time") || "auto";
    const weather = radioValue("weather") || "clear";
    const homeOnly = $("now-home").checked;
    const missingOnly = $("now-missing").checked;
    const setsFirst = $("now-sets").checked;
    save(STORE_NOW, { cat: cat, season: season, time: time, weather: weather, home: homeOnly, missing: missingOnly,
      sets: setsFirst });
    nowSummary(cat, season, time, weather, homeOnly, missingOnly);
    if (time === "auto") time = autoTime();

    const cats = cat === "all" ? ["fish", "bugs", "shore"] : [cat];
    let items = [];
    cats.forEach(function (k) { items = items.concat(available(k)); });
    items = items.filter(function (c) {
      if (season && c.seasons.indexOf("all") === -1 && c.seasons.indexOf(season) === -1) return false;
      // "Day only" / "Rain only": just the creatures that never show up at another time / in other weather.
      if (time === "dayonly" || time === "nightonly") { if (c.time !== time.replace("only", "")) return false; }
      else if (c.time !== "all" && c.time !== time) return false;
      if (weather === "rainonly" || weather === "snowonly") { if (c.weather !== weather.replace("only", "y")) return false; }
      else if (c.weather !== "any" && c.weather !== weather) return false;
      if (homeOnly && !isHome(c)) return false;
      if (missingOnly && caught[c.cat].has(c.name)) return false;
      return true;
    }).sort(function (a, b) {
      if (setsFirst) {
        // Fewest members still missing in its set first (a "last one" is 1); already-caught ones go last.
        const ma = isDone(a) ? 999 : setState(setOf(a)).missing.length;
        const mb = isDone(b) ? 999 : setState(setOf(b)).missing.length;
        if (ma !== mb) return ma - mb;
      }
      return b.rarity - a.rarity || a.name.localeCompare(b.name);
    });
    $("now-title").textContent = "Out there now · " + items.length;
    shown.now = items;
    renderQtBar();
    fillList($("now-list"), $("now-empty"), items.map(function (c) { return renderRow(c); }));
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
      const r = document.querySelector('input[name="' + p[0] + '"][value="' + p[1] + '"]') ||
        (p[0] === "ncat" ? document.querySelector('input[name="ncat"][value="all"]') : null);
      if (r) r.checked = true;
    });
    $("now-home").checked = v.home;
    $("now-missing").checked = v.missing;
    $("now-sets").checked = !!v.sets;
  }

  // ---------- What can I cook? ----------
  const pantry = new Set(load(STORE_COOK, []));
  // How many of each ingredient you have, when the app knows (crops logged as harvested in What to grow).
  const STORE_COOK_QTY = "pp.cookqty.v1";
  // Each entry is how many of each quality colour: [grey, blue, purple, gold, rainbow]. An item in the basket
  // with no entry means "some, how many not set" and counts as grey. (Older saves kept one number: grey.)
  const pantryQty = normQty(load(STORE_COOK_QTY, {}));
  // Umbrella kinds can't be held in game (you hold a specific fruit, a saltwater or freshwater fish…), so older
  // saves that still have them as basket items drop them (Popy, 27 Dec).
  const UMBRELLA = ["Fish", "Fruit", "Vegetable", "Red Fruit", "Yellow Fruit", "Green Fruit", "Blue Fruit",
    "Red Vegetable", "Green Vegetable", "Yellow Vegetable"];
  if (UMBRELLA.some(function (k) { return pantry.has(k) || pantryQty[k]; })) {
    UMBRELLA.forEach(function (k) { pantry.delete(k); delete pantryQty[k]; });
    save(STORE_COOK, Array.from(pantry)); save(STORE_COOK_QTY, pantryQty);
  }
  const QCOL = ["grey", "blue", "purple", "gold", "rainbow"];
  // A recipe's "(Rare or better)" takes a purple crop, "(Stellar or better)" a gold (Dreamcrown) one, as in Best sale.
  const SLOT_Q = { Rare: 2, Stellar: 3 };
  function normQty(o) {
    Object.keys(o).forEach(function (k) {
      if (typeof o[k] === "number") o[k] = [o[k], 0, 0, 0, 0];
      if (!Array.isArray(o[k]) || !o[k].some(function (n) { return n > 0; })) delete o[k];
    });
    return o;
  }
  function bestTier(k) { const a = pantryQty[k]; if (!a) return 0; for (let i = 4; i >= 0; i--) if (a[i] > 0) return i; return 0; }
  function qDot(t, txt) { return el("span", "qd q-" + QCOL[t], txt || "◆"); }
  // "Rice ◆ purple or better" as nodes.
  function slotNodes(s, sep) {
    const span = el("span", "slot-t", s.options.map(function (o) { return o === "Produce" || GENERAL.has(o) ? "Any " + o : o; }).join(sep || " or "));
    if (s.quality) { span.appendChild(document.createTextNode(" ")); span.appendChild(qDot(SLOT_Q[s.quality])); span.appendChild(document.createTextNode(" " + QCOL[SLOT_Q[s.quality]] + " or better")); }
    return span;
  }

  function learnedRecipes() {
    return available("recipes").filter(function (r) { return caught.recipes.has(r.name); });
  }
  // q: the lowest quality colour that will do (0 = any).
  function have(kind, q) {
    q = q || 0;
    if (pantry.has(kind) && bestTier(kind) >= q) return true;
    if (kind === "Produce") return PRODUCE.some(function (k) { return have(k, q); });
    return Array.from(pantry).some(function (p) { return (PARENTS[p] || []).indexOf(kind) !== -1 && bestTier(p) >= q; });
  }
  // anyQ: ignore the quality a slot asks for.
  function missingSlots(r, anyQ) {
    const slots = r.ingredients.map(parseSlot);
    if (!slots.length || slots.some(function (s) { return s.unknown; })) return null;
    return slots.filter(function (s) { return !s.options.some(function (o) { return have(o, anyQ ? 0 : SLOT_Q[s.quality] || 0); }); });
  }

  // One ingredient group at a time (tabs), general kinds apart from specific ones,
  // and a basket of what's ticked so far that you can empty one tap at a time.
  const STORE_COOK_TAB = "pp.cooktab.v1";
  let ingTab = load(STORE_COOK_TAB, null);
  const GENERAL = new Set();
  Object.keys(PARENTS).forEach(function (k) { PARENTS[k].forEach(function (p) { GENERAL.add(p); }); });
  function setPantry(k, on) {
    if (on) { pantry.add(k); editK = k; } else { pantry.delete(k); delete pantryQty[k]; save(STORE_COOK_QTY, pantryQty); if (editK === k) editK = null; }
    save(STORE_COOK, Array.from(pantry));
    renderCookIngredients();
    renderCook();
  }
  // Every ingredient, learned recipes or not, so you can fill your basket first (like the Craft toolbox).
  function cookGroups() {
    return INGREDIENT_GROUPS.map(function (g) {
      return { icon: g[0], label: g[1], specificOnly: !!(g[3] && g[3].specificOnly), sections: g[3] && g[3].sections, kinds: g[2].slice() };
    }).filter(function (g) { return g.kinds.length; });
  }
  function chip(k) {
    const lab = el("label");
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.value = k;
    inp.checked = pantry.has(k);
    inp.addEventListener("change", function () {
      const on = inp.checked;
      setPantry(k, on);
      if (on) feedback({ text: k + " in your basket", undo: function () { setPantry(k, false); } });
    });
    // Already in the basket: tapping it opens its counts (remove it with Remove from basket).
    lab.addEventListener("click", function (e) {
      if (!pantry.has(k)) return;
      e.preventDefault();
      editK = k; renderCookIngredients();
      const ed = $("cook-basket-edit"); if (ed && ed.scrollIntoView) ed.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    if (pantry.has(k)) lab.title = "Tap to set how many";
    lab.appendChild(inp);
    picText(lab, k);
    return lab;
  }
  // The basket: one chip per item, with a dot and a count per colour.
  // "Rice, Fish aren't counted: count them to track them", under a basket or toolbox.
  function uncWarn(after, names) {
    let w = after.nextElementSibling;
    if (!w || !w.classList.contains("unc-warn")) { w = el("p", "unc-warn"); after.after(w); }
    w.hidden = !names.length;
    w.textContent = names.length ? "⚠ " + names.join(", ") + (names.length > 1 ? " aren't counted: count them to track them." : " isn't counted: count it to track it.") : "";
  }
  function renderBasketChips() {
    const items = Array.from(pantry).sort();
    $("cook-basket").hidden = items.length === 0 && !made.length;
    $("cook-clear").hidden = items.length === 0;
    uncWarn($("cook-basket-items"), items.filter(function (k) { return !pantryQty[k]; }));
    renderMade();
    const bi = $("cook-basket-items");
    bi.replaceChildren();
    items.forEach(function (k) {
      const b = el("button", "basket-chip" + (k === editK ? " on" : ""));
      b.type = "button";
      b.dataset.k = k;
      b.setAttribute("aria-label", "One more " + k + " (hold to set how many)");
      chipLabel(b, k);
      const a = pantryQty[k];
      if (a) a.forEach(function (n, t) { if (n) { b.appendChild(qDot(t, "●")); b.appendChild(el("span", "bq-n", String(n))); } });
      // Tap: one more, in the colour you last added (or its best one). Hold: the editor.
      b.addEventListener("click", function () { plusOne(k); });
      onHold(b, function () { editK = editK === k ? null : k; renderCookIngredients(); buzz(); });
      bi.appendChild(b);
    });
  }
  const lastTier = {};
  function plusOne(k) {
    const before = pantryQty[k] ? pantryQty[k].slice() : null;
    const cnt = pantryQty[k] || [1, 0, 0, 0, 0];
    const t = lastTier[k] != null ? lastTier[k] : cnt.indexOf(Math.max.apply(null, cnt));   // last colour added, else the one you have most of
    stepQ(k, t, 1);
    if (editK === k) renderBasketEdit();
    const chip = $("cook-basket-items").querySelector('[data-k="' + CSS.escape(k) + '"]');
    feedback({ text: k + " +1 (" + QCOL[t] + ")", node: chip, undo: function () {
      if (before) pantryQty[k] = before; else delete pantryQty[k];
      save(STORE_COOK_QTY, pantryQty); renderCookIngredients(); renderCook();
    } });
  }
  function renderCookIngredients() {
    const groups = cookGroups();
    renderBasketChips();
    renderBasketEdit();
    // tabs
    if (!groups.some(function (g) { return g.label === ingTab; })) ingTab = groups.length ? groups[0].label : null;
    const tabs = $("ing-tabs");
    tabs.replaceChildren();
    groups.forEach(function (g) {
      const b = el("button", "ing-tab");
      b.type = "button";
      b.setAttribute("role", "tab");
      const on = g.label === ingTab;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.classList.toggle("active", on);
      const bub = el("span", "ing-bub");
      bub.appendChild(icon(g.icon));
      b.appendChild(bub);
      b.appendChild(el("span", "ing-tab-name", g.label));
      const n = g.kinds.filter(function (k) { return pantry.has(k); }).length;
      if (n) b.appendChild(el("span", "badge", String(n)));
      b.addEventListener("click", function () { ingTab = g.label; save(STORE_COOK_TAB, ingTab); renderCookIngredients(); });
      tabs.appendChild(b);
    });
    // chips of the open group: "any kind" first, then specific ingredients
    const host = $("cook-ingredients");
    host.replaceChildren();
    const g = groups.filter(function (x) { return x.label === ingTab; })[0];
    if (!g) return;
    const general = g.specificOnly ? [] : g.kinds.filter(function (k) { return GENERAL.has(k); });
    const specific = g.kinds.filter(function (k) { return !GENERAL.has(k); });
    const parts = (g.sections
      ? g.sections.map(function (s) { return [s[0], s[1].filter(function (k) { return g.kinds.indexOf(k) !== -1; })]; })
      : [["Any kind — covers everything in it", general], ["Specific", specific]])
      .filter(function (part) { return part[1].length; });
    parts.forEach(function (part) {
      const fs = el("fieldset", "chips");
      if (parts.length > 1) fs.appendChild(el("legend", null, part[0]));
      part[1].forEach(function (k) { fs.appendChild(chip(k)); });
      host.appendChild(fs);
    });
  }

  // Under the basket: how many of each colour, typed or stepped, for the item tapped (or just ticked).
  let editK = null;
  function renderBasketEdit() {
    const host = $("cook-basket-edit");
    host.replaceChildren();
    if (!editK || !pantry.has(editK)) { editK = null; host.hidden = true; return; }
    host.hidden = false;
    const k = editK;
    host.appendChild(el("div", "be-name", k));
    host.appendChild(el("p", "hint", "How many of each colour? Leave them all at 0 if you don't want to count: it then counts as some, grey."));
    const grid = el("div", "be-rows");
    QCOL.forEach(function (c, t) {
      const row = el("div", "be-row");
      row.appendChild(el("span", "be-dot q-" + c));
      row.appendChild(el("span", "be-lab", c.charAt(0).toUpperCase() + c.slice(1)));
      const minus = el("button", "btn small light", "−"), plus = el("button", "btn small light", "+");
      minus.type = "button"; plus.type = "button";
      minus.setAttribute("aria-label", "One less " + c); plus.setAttribute("aria-label", "One more " + c);
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.max = "999"; inp.inputMode = "numeric"; inp.className = "be-input";
      inp.setAttribute("aria-label", c + " " + k);
      const cur = function () { const a = pantryQty[k]; return a ? a[t] : 0; };
      inp.value = cur() ? String(cur()) : "";
      inp.placeholder = "0";
      minus.disabled = !cur();
      inp.addEventListener("focus", function () { inp.select(); });
      inp.addEventListener("input", function () {
        const v = parseInt(inp.value, 10);
        setQ(k, t, isNaN(v) ? 0 : Math.min(999, Math.max(0, v)));
        minus.disabled = !cur();
      });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") inp.blur(); });
      minus.addEventListener("click", function () { setQ(k, t, cur() - 1); inp.value = cur() ? String(cur()) : ""; minus.disabled = !cur(); });
      plus.addEventListener("click", function () { setQ(k, t, cur() + 1); inp.value = String(cur()); minus.disabled = false; });
      row.appendChild(minus); row.appendChild(inp); row.appendChild(plus);
      grid.appendChild(row);
    });
    host.appendChild(grid);
    const foot = el("div", "be-foot");
    const rm = el("button", "btn small light", "Remove from basket"); rm.type = "button";
    rm.addEventListener("click", function () { setPantry(k, false); });
    const ok = el("button", "btn small", "Done"); ok.type = "button";
    ok.addEventListener("click", function () { editK = null; renderCookIngredients(); });
    foot.appendChild(rm); foot.appendChild(ok);
    host.appendChild(foot);
  }
  // Set one colour's count; refreshes the chips and the dish lists but leaves the editor (and its typing) alone.
  function setQ(k, t, n) {
    const a = pantryQty[k] || [0, 0, 0, 0, 0];
    if (n > a[t]) lastTier[k] = t;
    a[t] = Math.max(0, n);
    if (a.some(function (x) { return x > 0; })) pantryQty[k] = a; else delete pantryQty[k];
    save(STORE_COOK_QTY, pantryQty);
    renderBasketChips(); renderCook();
  }
  function stepQ(k, t, d) { const a = pantryQty[k]; setQ(k, t, (a ? a[t] : 0) + d); }

  // ---------- What can I cook? → I want: the dishes you're after, top first ----------
  const STORE_WANT = "pp.cookwant.v1";
  const wanted = load(STORE_WANT, []).filter(function (w) { return w && w.n && w.c > 0; });   // [{ n: dish, c: how many }]
  function saveWant() { save(STORE_WANT, wanted); renderWant(); }
  function recipeNamed(n) { return available("recipes").filter(function (r) { return r.name === n; })[0] || null; }
  // Basket kinds that can fill one option of a slot: specific ones first, the "any kind" chip last.
  function fillers(opt) {
    if (opt === "Produce") {
      const out = [];
      PRODUCE.forEach(function (p) { fillers(p).forEach(function (k) { if (out.indexOf(k) === -1) out.push(k); }); });
      return out;
    }
    const out = Array.from(pantry).filter(function (p) { return (PARENTS[p] || []).indexOf(opt) !== -1; });
    if (pantry.has(opt)) out.push(opt);
    return out;
  }
  // Share the basket out over the list, top dish first. Each slot takes the lowest colour that's good enough;
  // slots that ask for a colour, then the narrowest slots, go first. An item with no count set is "plenty, grey".
  function allocate(list, strict) {
    const pool = {};
    pantry.forEach(function (k) { pool[k] = pantryQty[k] ? pantryQty[k].slice() : [Infinity, 0, 0, 0, 0]; });
    const need = {}, dishes = [];
    const width = function (s) {
      return (s.quality ? 0 : 1000) + s.options.reduce(function (n, o) { return n + (o === "Produce" ? 50 : GENERAL.has(o) ? 10 : 1); }, 0);
    };
    list.forEach(function (w) {
      const r = recipeNamed(w.n);
      const slots = r ? r.ingredients.map(parseSlot) : [];
      const res = { w: w, r: r, short: [], taken: [], unknown: !r || !slots.length || slots.some(function (s) { return s.unknown; }) };
      dishes.push(res);
      if (res.unknown) return;
      const order = slots.slice().sort(function (a, b) { return width(a) - width(b); });
      const idx = new Map(slots.map(function (s, i) { return [s, i]; }));
      for (let u = 0; u < w.c; u++) order.forEach(function (s) {
        const q = SLOT_Q[s.quality] || 0;
        const sh = need[s.label] || (need[s.label] = { s: s, need: 0, got: 0 });
        sh.need++;
        const ks = [];
        s.options.forEach(function (o) { fillers(o).forEach(function (k) { if (ks.indexOf(k) === -1) ks.push(k); }); });
        // Never a higher grade than the slot asks for (Popy, 20 Dec): exact colour first. A blue one in a plain (grey)
        // slot is fine, with a note. Cook may fall back to anything better (flagged "over", shown as a note);
        // strict (Dough) stops there.
        let got = null;
        for (let t = q; t < (strict ? q + (q === 0 ? 2 : 1) : 5) && !got; t++) for (let i = 0; i < ks.length; i++) {
          if (pool[ks[i]][t] > 0) { pool[ks[i]][t]--; got = { k: ks[i], t: t, over: t > q }; break; }
        }
        if (got) { sh.got++; got.i = idx.get(s); if (u === 0) res.taken.push(got); }
        else if (!res.short.some(function (x) { return x.label === s.label; })) res.short.push(s);
      });
    });
    return { dishes: dishes, need: need };
  }
  function moveWant(i, d) {
    const j = i + d;
    if (j < 0 || j >= wanted.length) return;
    const t = wanted[i]; wanted[i] = wanted[j]; wanted[j] = t;
    saveWant();
  }
  // ---------- Cooked → Dishes made ----------
  // Cooked takes one dish's ingredients out of the basket (counted items only: an uncounted one never runs out)
  // and puts the dish in Dishes made, remembering what went in, for Sold.
  const STORE_MADE = "pp.cookmade.v1";
  const made = load(STORE_MADE, []).filter(function (m) { return m && m.n; });   // [{ n, h: hats, parts: [{k,t}|null per slot], at }]
  function saveMade() { save(STORE_MADE, made); }
  // quiet: no buzz / toast (the caller gives one for the whole batch).
  function cookDish(n, quiet) {
    const r = recipeNamed(n);
    const res = allocate([{ n: n, c: 1 }]).dishes[0];
    const parts = r ? r.ingredients.map(function () { return null; }) : [];
    const took = [];
    res.taken.forEach(function (x) {
      if (x.i != null) parts[x.i] = { k: x.k, t: x.t };
      const a = pantryQty[x.k];
      if (!a) return;
      if (a[x.t] > 0) took.push({ k: x.k, t: x.t });
      a[x.t] = Math.max(0, a[x.t] - 1);
      if (!a.some(function (v) { return v > 0; })) { delete pantryQty[x.k]; pantry.delete(x.k); }
    });
    save(STORE_COOK_QTY, pantryQty); save(STORE_COOK, Array.from(pantry));
    made.push({ n: n, h: r ? (qualityOf(r) || 1) : 1, parts: parts, took: took, at: Date.now() });
    saveMade();
    renderCookIngredients(); renderCook();
    if (!quiet) cookedNote(n, 1);
  }
  // Buzz + toast after Cooked; Undo puts the dishes' ingredients back (and the plan's count, via back()).
  function cookedNote(n, k, back) {
    feedback({ text: (k > 1 ? k + "× " : "") + n + " cooked · in Dishes made", undo: function () {
      for (let j = 0; j < k; j++) undoMade(n);
      if (back) back();
    } });
  }
  function wantSnap() { const o = JSON.stringify(wanted); return function () { wanted.splice.apply(wanted, [0, wanted.length].concat(JSON.parse(o))); save(STORE_WANT, wanted); renderCook(); }; }
  // Batch cooking (Proficient or better in the game): how many of a dish the basket can make at once, up to 5.
  function batchCount(n) {
    const r = recipeNamed(n);
    if (!r || r.feast || qualityOf(r) < 2) return 0;
    for (let k = 5; k >= 2; k--) {
      const d = allocate([{ n: n, c: k }]).dishes[0];
      if (!d.unknown && !d.short.length) return k;
    }
    return 0;
  }
  function cookMany(n, k, back) { for (let j = 0; j < k; j++) cookDish(n, true); cookedNote(n, k, back); }
  function cookedMany(i, k) {
    const back = wantSnap(), w = wanted[i];
    w.c -= k;
    if (w.c <= 0) wanted.splice(i, 1);
    save(STORE_WANT, wanted);
    cookMany(w.n, k, back);
  }
  function cookedOne(i) {
    const back = wantSnap(), w = wanted[i];
    w.c--;
    if (w.c <= 0) wanted.splice(i, 1);
    save(STORE_WANT, wanted);
    cookDish(w.n, true);
    cookedNote(w.n, 1, back);
  }
  // Dishes made, under the basket: Sold (asks what the game paid, for Log a sale) or − (gave it, placed it, ate it).
  let soldOpen = null, soldMsg = null;
  function takeMade(n) {
    for (let i = made.length - 1; i >= 0; i--) if (made[i].n === n) { const m = made.splice(i, 1)[0]; saveMade(); return m; }
    return null;
  }
  // The bin: Cooked by mistake. Takes the dish back out and puts its ingredients back in the basket.
  function undoMade(n) {
    const m = takeMade(n);
    if (!m) return;
    (m.took || []).forEach(function (x) {
      pantry.add(x.k);
      const a = pantryQty[x.k] || [0, 0, 0, 0, 0];
      a[x.t]++;
      pantryQty[x.k] = a;
    });
    save(STORE_COOK_QTY, pantryQty); save(STORE_COOK, Array.from(pantry));
    if (soldOpen === n && !made.some(function (x) { return x.n === n; })) soldOpen = null;
    soldMsg = null;
    renderCookIngredients(); renderCook();
  }
  function binBtn(label, fn) {
    const b = el("button", "bin-btn");
    b.type = "button"; b.title = label; b.setAttribute("aria-label", label);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h2v-8h-2z"/></svg>';
    b.addEventListener("click", fn);
    return b;
  }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }
  function renderMade() {
    const host = $("cook-made");
    if (!host) return;
    host.replaceChildren();
    host.hidden = !made.length && !soldMsg;
    if (soldMsg) { host.appendChild(el("p", "sold-msg", soldMsg)); }
    if (!made.length) return;
    host.appendChild(el("div", "made-title", "Dishes made"));
    const groups = [];
    made.forEach(function (m) { const g = groups.filter(function (x) { return x.n === m.n; })[0]; if (g) g.c++; else groups.push({ n: m.n, c: 1 }); });
    groups.forEach(function (g) {
      const row = el("div", "made-row");
      row.appendChild(el("span", "made-name", g.n));
      row.appendChild(el("b", "made-c", "×" + g.c));
      row.appendChild(smallBtn("Sold", "Sold one " + g.n, function () { soldOpen = soldOpen === g.n ? null : g.n; soldMsg = null; renderMade(); }, "made-sold"));
      row.appendChild(binBtn("Cooked by mistake: remove one " + g.n + " and put its ingredients back", function () { undoMade(g.n); }));
      row.appendChild(smallBtn("−", "One less " + g.n + " (gave it, placed it or ate it)", function () { takeMade(g.n); if (soldOpen === g.n && !made.some(function (m) { return m.n === g.n; })) soldOpen = null; soldMsg = null; renderCookIngredients(); renderCook(); }));
      host.appendChild(row);
      if (soldOpen === g.n) host.appendChild(soldBox(g.n));
    });
  }
  function soldBox(n) {
    const box = el("div", "sold-box");
    const m = made.filter(function (x) { return x.n === n; }).slice(-1)[0];
    const r = recipeNamed(n), S = window.PPSale;
    const est = r && S && S.estimate ? S.estimate(r, m.parts, m.h) : null;
    box.appendChild(el("div", "sold-q", "What did the game pay for " + n + " (" + m.h + (m.h > 1 ? " hats" : " hat") + ")?"));
    const row = el("div", "sold-row");
    const inp = document.createElement("input");
    inp.type = "number"; inp.min = "1"; inp.inputMode = "numeric"; inp.className = "sold-input";
    inp.placeholder = est && est.total != null ? "about " + fmt(est.total) : "Dough";
    inp.setAttribute("aria-label", "What the game paid");
    const ok = el("button", "btn small", "Save"); ok.type = "button";
    row.appendChild(inp); row.appendChild(ok);
    box.appendChild(row);
    const canLog = est && est.v.every(function (v) { return v != null; });
    if (!canLog) box.appendChild(el("p", "hint", "Some ingredient prices aren't known, so this sale can't go in Log a sale."));
    function finish(sold) {
      const mm = takeMade(n);
      soldOpen = null;
      if (sold && canLog && mm) {
        S.logSale(n, mm.h, est.v, est.p, sold);
        soldMsg = est.total != null ? (est.total === sold ? "App said " + fmt(est.total) + ", you got " + fmt(sold) + ": spot on." : "App said " + fmt(est.total) + ", you got " + fmt(sold) + ". Saved in Log a sale (Best dish).") : "Saved in Log a sale (Best dish).";
      } else soldMsg = null;
      renderCookIngredients(); renderCook();
    }
    ok.addEventListener("click", function () {
      const v = parseInt(inp.value, 10);
      if (isNaN(v) || v <= 0) { inp.setCustomValidity("Type what the game paid"); inp.reportValidity(); inp.setCustomValidity(""); return; }
      finish(v);
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ok.click(); });
    const skip = el("button", "linkish", "Sold, don't log"); skip.type = "button";
    skip.addEventListener("click", function () { finish(null); });
    box.appendChild(skip);
    setTimeout(function () { inp.focus(); }, 0);
    return box;
  }

  // ---------- ✕: hide a suggestion ----------
  // A dish hidden while it was short of something comes back once one of those ingredients is in the basket;
  // one hidden while it could be cooked (or with an empty basket) stays until you put it back from "Show N hidden".
  const STORE_HIDE = "pp.cookhide.v1";
  const hiddenDish = load(STORE_HIDE, {});   // dish → slot labels it was short of (null: nothing)
  function hideDish(r) {
    const miss = pantry.size ? missingSlots(r) : null;
    hiddenDish[r.name] = miss && miss.length ? miss.map(function (x) { return x.label; }) : null;
    save(STORE_HIDE, hiddenDish);
    renderCook();
  }
  function unhideDish(n) { delete hiddenDish[n]; save(STORE_HIDE, hiddenDish); renderCook(); }
  function isHidden(r) {
    if (!Object.prototype.hasOwnProperty.call(hiddenDish, r.name)) return false;
    const was = hiddenDish[r.name];
    if (was && was.length) {
      const still = (missingSlots(r) || []).map(function (x) { return x.label; });
      if (was.some(function (l) { return still.indexOf(l) === -1; })) { delete hiddenDish[r.name]; save(STORE_HIDE, hiddenDish); return false; }
    }
    return true;
  }
  const hiddenOpen = {};
  function renderHidden(host) {
    if (!host) return;
    host.replaceChildren();
    const list = learnedRecipes().filter(isHidden).sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (!list.length) return;
    const d = el("details", "hidden-dishes");
    d.open = !!hiddenOpen[host.id];
    d.addEventListener("toggle", function () { hiddenOpen[host.id] = d.open; });
    d.appendChild(el("summary", null, "Show " + list.length + " hidden"));
    const ul = el("ul", "hidden-list");
    list.forEach(function (r) {
      const li = el("li", "hidden-row");
      li.appendChild(el("span", null, r.name));
      li.appendChild(smallBtn("+", "Put " + r.name + " back in the suggestions", function () { unhideDish(r.name); }));
      ul.appendChild(li);
    });
    d.appendChild(ul);
    host.appendChild(d);
  }

  // ---------- One dish row, the same everywhere (I have, I want, Best dish) ----------
  // o: { name, state: "ok"|"short", move: node, count: [nodes], info: text, status: node|text, onX, xLabel, onCooked,
  //      pic: picture node, onOpen: tap on the name (default: the recipe card), doneLabel: "Cooked" }
  const openDish = new Set();
  function dishRow(r, o) {
    const name = o.name || (r && r.name);
    const li = el("li", "want-item" + (o.state ? " " + o.state : ""));
    const top = el("div", "want-top");
    if (o.move) top.appendChild(o.move);
    const head = el("button", "want-head");
    head.type = "button";
    if (o.pic) head.appendChild(o.pic);
    else {
      const ped = el("span", "ped small");
      const art = r && artUrl(r);
      if (art) { const im = el("img"); im.src = art; im.alt = ""; im.loading = "lazy"; ped.appendChild(im); }
      else ped.appendChild(icon(r ? dishIcon(r.dish) : "recipes"));
      head.appendChild(ped);
    }
    head.appendChild(el("span", "want-name", name));
    top.appendChild(head);
    if (o.onX) top.appendChild(smallBtn("✕", o.xLabel || "Hide " + name, o.onX, "want-x"));
    li.appendChild(top);
    if (o.pin) pinParts(li, top, name, o.pin);
    const ctl = el("div", "want-ctl");
    (o.count || []).forEach(function (n) { ctl.appendChild(n); });
    if (o.info) ctl.appendChild(el("span", "want-info", o.info));
    if (o.onCooked && !o.doneLabel && r && r.cat === "recipes") {
      const k = batchCount(name);
      if (k >= 2) ctl.appendChild(smallBtn("Cook ×" + k, "Cooked " + k + " " + name + " at once: takes what they used out of the basket",
        function () { if (o.onCookedN) o.onCookedN(k); else cookMany(name, k); }, "want-cooked want-batch"));
    }
    if (o.onCooked) ctl.appendChild(smallBtn(o.doneLabel || "Cooked", (o.doneLabel || "Cooked") + " one " + name + ": takes what it used out of the " + (o.doneLabel ? "toolbox" : "basket"), o.onCooked, "want-cooked"));
    li.appendChild(ctl);
    if (o.status) {
      const st = el("div", "want-st");
      if (typeof o.status === "string") st.textContent = o.status; else st.appendChild(o.status);
      li.appendChild(st);
    }
    let card = null;
    function setOpen(on) {
      if (on) openDish.add(name); else openDish.delete(name);
      head.setAttribute("aria-expanded", on ? "true" : "false");
      if (on && !card && r) { card = el("ul", "rows want-card"); card.appendChild(renderRow(r, { open: true, noQuick: true })); li.appendChild(card); }
      if (!on && card) { card.remove(); card = null; }
    }
    if (o.onOpen) head.addEventListener("click", o.onOpen);
    else if (r) head.addEventListener("click", function () { setOpen(!openDish.has(name)); });
    if (!o.onOpen) setOpen(!!r && openDish.has(name));
    return li;
  }
  // "✓ All in your basket" / "Short: …", plus a note when an ingredient isn't counted.
  function cookStatus(d) {
    const st = el("span");
    if (d.unknown) { st.textContent = "Ingredients not known yet"; return st; }
    if (!d.short.length) {
      st.appendChild(document.createTextNode("✓ All in your basket"));
      const over = d.taken.filter(function (x) { return x.over; });
      if (over.length) {
        const w = el("span", "grade-warn");
        w.appendChild(document.createTextNode("⚠ Uses "));
        over.forEach(function (x, j) { if (j) w.appendChild(document.createTextNode(", ")); w.appendChild(qDot(x.t)); w.appendChild(document.createTextNode(" " + QCOL[x.t] + " " + x.k)); });
        st.appendChild(w);
      }
      const unc = [];
      d.taken.forEach(function (x) { if (!pantryQty[x.k] && unc.indexOf(x.k) === -1) unc.push(x.k); });
      if (unc.length) st.appendChild(el("span", "want-unc", " · " + unc.join(", ") + (unc.length > 1 ? " aren't" : " isn't") + " counted: count it to track it"));
      return st;
    }
    st.appendChild(el("span", "need", "Short: "));
    d.short.forEach(function (s, j) { if (j) st.appendChild(document.createTextNode(", ")); st.appendChild(slotNodes(s)); });
    const one = d.short.length === 1 && d.short[0].options.length === 1 ? d.short[0].options[0] : null;
    st.appendChild(tradeButton(one && one !== "Produce" && !GENERAL.has(one) && !PARENTS[one] ? one : null));
    return st;
  }
  // How many times the basket can make it (30+ when an ingredient isn't counted).
  function timesCan(r, strict) {
    let n = 0;
    while (n < 30 && !allocate([{ n: r.name, c: n + 1 }], strict).dishes[0].short.length) n++;
    return n;
  }
  function timesText(n) { return n >= 30 ? "plenty with your basket" : "×" + n + " with your basket"; }
  function strengthOf(r) { const fx = dishFx(r); return fx && fx[0] != null ? fx[0] : null; }

  // ---------- Pins (Cook › You can cook, Craft › You can craft) ----------
  // A pinned item goes to the top of its list, in the order you set by dragging its ⠿ handle.
  // pins: the saved array of keys (pinned order). Returns a sort key: its place in pins, or Infinity.
  function pinRank(pins, key) { const i = pins.indexOf(key); return i === -1 ? Infinity : i; }
  // The rows on screen are only some of the pins: put them back in their new order, in the places they had.
  function reorderPins(pins, newSub) {
    const set = new Set(newSub), slots = [];
    pins.forEach(function (k, i) { if (set.has(k)) slots.push(i); });
    const out = pins.slice();
    slots.forEach(function (at, j) { out[at] = newSub[j]; });
    return out;
  }
  // Drag a pinned row up or down by its handle; drop calls done(keys of the pinned rows, in their new order).
  function pinDrag(handle, li, done) {
    let startY = 0, rows = null, moved = false, ptr = null;
    handle.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      e.preventDefault();
      ptr = e.pointerId; startY = e.clientY; moved = false;
      rows = Array.from(li.parentNode.children).filter(function (n) { return n.classList.contains("pinned"); });
      try { handle.setPointerCapture(ptr); } catch (x) {}
      li.classList.add("dragging");
    });
    handle.addEventListener("pointermove", function (e) {
      if (ptr !== e.pointerId || !rows) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 3) moved = true;
      li.style.transform = "translateY(" + dy + "px)";
      // Swap with the neighbour whose middle we passed (move the neighbour, not the dragged row: moving it
      // would drop the pointer capture); keep the row under the finger.
      const i = rows.indexOf(li), r = li.getBoundingClientRect(), mid = r.top + r.height / 2;
      const prev = rows[i - 1], next = rows[i + 1];
      const midOf = function (n) { const b = n.getBoundingClientRect(); return b.top + b.height / 2; };
      let swap = 0;
      if (prev && mid < midOf(prev)) { li.style.transform = ""; const t0 = li.offsetTop; li.parentNode.insertBefore(prev, li.nextSibling); rows.splice(i, 1); rows.splice(i - 1, 0, li); swap = li.offsetTop - t0; }
      else if (next && mid > midOf(next)) { li.style.transform = ""; const t0 = li.offsetTop; li.parentNode.insertBefore(next, li); rows.splice(i, 1); rows.splice(i + 1, 0, li); swap = li.offsetTop - t0; }
      if (swap) { startY += swap; li.style.transform = "translateY(" + (e.clientY - startY) + "px)"; }
    });
    const end = function (e) {
      if (ptr !== e.pointerId || !rows) return;
      li.style.transform = ""; li.classList.remove("dragging");
      const keys = rows.map(function (n) { return n.dataset.pin; });
      rows = null; ptr = null;
      if (moved) done(keys);
    };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }
  function pinParts(li, top, name, p) {
    li.dataset.pin = p.key;
    if (p.on) li.classList.add("pinned");
    const b = smallBtn("\uD83D\uDCCC", (p.on ? "Unpin " : "Pin ") + name + (p.on ? "" : " to the top"), p.onToggle, "pin-btn" + (p.on ? " on" : ""));
    b.setAttribute("aria-pressed", p.on ? "true" : "false");
    li.appendChild(b);
    if (p.on) {
      const h = el("span", "pin-drag", "\u283F");
      h.setAttribute("aria-label", "Drag to reorder " + name); h.title = "Drag up or down";
      pinDrag(h, li, p.onReorder);
      top.insertBefore(h, top.firstChild);
    }
  }
  function smallBtn(txt, label, fn, cls) {
    const b = el("button", "btn small light" + (cls ? " " + cls : ""), txt);
    b.type = "button";
    if (label) { b.setAttribute("aria-label", label); b.title = label; }
    b.addEventListener("click", fn);
    return b;
  }
  function renderWant() {
    if (!$("want-list")) return;
    const res = allocate(wanted);
    const list = $("want-list");
    list.replaceChildren();
    res.dishes.forEach(function (d, i) {
      const mv = el("span", "want-move");
      const up = smallBtn("↑", "Move up", function () { moveWant(i, -1); }); up.disabled = i === 0;
      const dn = smallBtn("↓", "Move down", function () { moveWant(i, 1); }); dn.disabled = i === wanted.length - 1;
      mv.appendChild(up); mv.appendChild(dn);
      list.appendChild(dishRow(d.r, {
        name: d.w.n, state: d.unknown ? "" : d.short.length ? "short" : "ok", move: mv,
        onX: function () { wanted.splice(i, 1); saveWant(); }, xLabel: "Remove " + d.w.n,
        count: [smallBtn("−", "One less", function () { if (d.w.c > 1) { d.w.c--; saveWant(); } }), el("b", "want-c", "×" + d.w.c),
          smallBtn("+", "One more", function () { d.w.c++; saveWant(); })],
        onCooked: function () { cookedOne(i); }, onCookedN: function (k) { cookedMany(i, k); }, status: cookStatus(d)
      }));
    });
    $("want-empty").hidden = wanted.length > 0;
    // Shopping list: everything the list needs, what's missing first.
    const shop = $("shop-list");
    shop.replaceChildren();
    const rows = Object.keys(res.need).map(function (k) { return res.need[k]; });
    rows.sort(function (a, b) { return (b.need - b.got > 0) - (a.need - a.got > 0) || a.s.label.localeCompare(b.s.label); });
    rows.forEach(function (x) {
      const miss = x.got < x.need;
      const li = el("li", "shop-row" + (miss ? " miss" : ""));
      li.appendChild(slotNodes(x.s));
      li.appendChild(el("b", "shop-n", x.got + "/" + x.need));
      if (miss) {
        const o = x.s.options[0];
        li.appendChild(tradeButton(x.s.options.length === 1 && o !== "Produce" && !GENERAL.has(o) && !PARENTS[o] ? o : null));
      }
      shop.appendChild(li);
    });
    $("shop-empty").hidden = rows.length > 0;
    $("shop-empty").textContent = wanted.length ? "No ingredients known for these dishes yet." : "Add the dishes you want: what they need shows here.";
    // Add dishes: shown only once you type. Learned recipes only (like Craft's Add pieces).
    const q = ($("want-search").value || "").trim().toLowerCase();
    const add = $("want-add");
    add.replaceChildren();
    const names = new Set(wanted.map(function (w) { return w.n; }));
    const pool = !q ? [] : learnedRecipes().filter(function (r) { return !names.has(r.name) && !r.mystery && !r.feast && r.name.toLowerCase().indexOf(q) !== -1; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
    pool.forEach(function (r) {
      const known = caught.recipes.has(r.name);
      const li = el("li", "want-add-row" + (known ? "" : " unlearned"));
      const b = el("button", "want-add-btn");
      b.type = "button";
      b.appendChild(el("span", "want-tick"));
      b.appendChild(el("span", null, r.name));
      if (!known) b.appendChild(el("span", "want-unl", "not learned yet"));
      b.addEventListener("click", function () { wanted.push({ n: r.name, c: 1 }); saveWant(); });
      li.appendChild(b);
      add.appendChild(li);
    });
    giftPanel($("want-gifts"), $("want-gifts-empty"), "cook", cookGiftIdeas, function (it) {
      const w = wanted.filter(function (x) { return x.n === it.name; })[0];
      if (w) w.c++; else wanted.push({ n: it.name, c: 1 });
      saveWant();
    }, "Nothing in your basket makes a dish your neighbors love or like yet.");
    $("want-add-empty").hidden = pool.length > 0;
    $("want-add-empty").className = q ? "empty" : "hint";
    $("want-add-empty").textContent = q ? "No other dish by that name." : "Type to find a dish.";
  }
  // "Gifts you can make" (Cook › I want and Craft › I want): one row per resident, their best gift you can make now.
  // ideas(n) gives the options best first; ✕ moves to the next one (settings.giftX, cleared each day).
  function giftPanel(ul, empty, kind, ideas, onAdd, emptyText) {
    if (!ul) return;
    const day = window.PPHome && window.PPHome.dayKey ? window.PPHome.dayKey() : "";
    let gx = settings.giftX;
    if (!gx || gx.day !== day) gx = settings.giftX = { day: day, x: {} };
    const res = window.PPNeighbors ? window.PPNeighbors.residents() : [];
    ul.replaceChildren();
    res.forEach(function (n) {
      const all = ideas(n), skip = gx.x[kind + ":" + n.slug] || 0, it = all[skip];
      if (!it) return;
      const li = el("li", "gift-row");
      li.appendChild(window.PPNeighbors.face(n, "small"));
      const t = el("span", "gift-t");
      t.appendChild(el("b", null, it.name));
      t.appendChild(el("span", "gift-why", (it.love ? "♥ " + n.name + " loves it" : n.name + " likes " + it.cat) + (it.info ? " · " + it.info : "")));
      li.appendChild(t);
      const add = el("button", "btn small", "+ Add"); add.type = "button";
      add.addEventListener("click", function () { onAdd(it); });
      li.appendChild(add);
      const x = el("button", "gift-x", "✕"); x.type = "button";
      x.setAttribute("aria-label", all[skip + 1] ? "Show the next gift for " + n.name : "No other gift for " + n.name + " today: hide");
      x.addEventListener("click", function () { gx.x[kind + ":" + n.slug] = skip + 1; saveSettings(); giftPanel(ul, empty, kind, ideas, onAdd, emptyText); });
      li.appendChild(x);
      ul.appendChild(li);
    });
    if (empty) { empty.hidden = ul.children.length > 0; empty.textContent = res.length ? emptyText : "No neighbor lives on your planet yet."; }
  }
  function cookTimes(r) { let k = 0; while (k < 20 && !allocate([{ n: r.name, c: k + 1 }]).dishes[0].short.length) k++; return k; }
  function cookGiftIdeas(n) {
    if (!pantry.size) return [];
    const K = dishKind, loved = n.loved || [], liked = n.liked || [];
    const ok = learnedRecipes().filter(function (r) { return !r.feast && !r.mystery && !isHidden(r) && missingSlots(r) !== null && !missingSlots(r).length && !allocate([{ n: r.name, c: 1 }]).dishes[0].short.length; });
    const out = [];
    ok.forEach(function (r) {
      if (loved.indexOf(r.name) !== -1) out.push({ name: r.name, love: true, r: r });
      else if (K[r.name] && liked.indexOf(K[r.name]) !== -1) out.push({ name: r.name, love: false, cat: K[r.name], r: r });
    });
    out.forEach(function (o) { o.times = cookTimes(o.r); o.info = o.times >= 20 ? "plenty with your basket" : "×" + o.times + " with your basket"; });
    return out.sort(function (a, b) { return (b.love - a.love) || (b.times - a.times) || a.name.localeCompare(b.name); });
  }
  // For a Neighbor's card: dishes you can cook for them now (best first), then learned ones your basket doesn't cover yet.
  function dishGiftIdeas(n) {
    const now = cookGiftIdeas(n).map(function (o) { o.ready = true; return o; });
    const K = dishKind, loved = n.loved || [], liked = n.liked || [], later = [];
    learnedRecipes().forEach(function (r) {
      if (r.feast || r.mystery || isHidden(r) || now.some(function (o) { return o.name === r.name; })) return;
      if (loved.indexOf(r.name) !== -1) later.push({ name: r.name, love: true, r: r, info: "not in your basket yet" });
      else if (K[r.name] && liked.indexOf(K[r.name]) !== -1) later.push({ name: r.name, love: false, cat: K[r.name], r: r, info: "not in your basket yet" });
    });
    later.sort(function (a, b) { return (b.love - a.love) || a.name.localeCompare(b.name); });
    return now.concat(later);
  }
  const STORE_CSUB = "pp.cooksub.v1";
  let cookSub = load(STORE_CSUB, "have") === "want" ? "want" : "have";
  function setCookSub(m) {
    cookSub = m === "want" ? "want" : "have";
    save(STORE_CSUB, cookSub);
    cookTabs();
    $("have-view").hidden = cookSub !== "have";
    $("want-view").hidden = cookSub !== "want";
    if (cookSub === "want") renderWant();
  }

  function renderCook() {
    const can = [], almost = [];
    const learned = learnedRecipes();
    learned.forEach(function (r) {
      const miss = missingSlots(r);
      if (miss === null || isHidden(r)) return;
      // Everything is there, but maybe not enough of it (two Fish, one in the basket).
      if (miss.length === 0) { if (allocate([{ n: r.name, c: 1 }]).dishes[0].short.length) almost.push({ r: r }); else can.push(r); return; }
      if (!pantry.size) return;
      // Short only on quality: say which colour it needs.
      if (missingSlots(r, true).length === 0) {
        almost.push({ r: r, note: miss.map(function (s) { return QCOL[SLOT_Q[s.quality]] + " " + s.options.join(" or "); }).join(", "), q: true });
      } else if (miss.length === 1) almost.push({ r: r, note: miss[0].label, trade: miss[0].options[0] });
    });
    const fxPick = $("cook-fx") ? $("cook-fx").value : "";
    if (fxPick) {
      const hasFx = function (r) { const fx = dishFx(r); return !!fx && fx[1].some(function (b) { return fxFamily(b) === fxPick; }); };
      for (let i = can.length - 1; i >= 0; i--) if (!hasFx(can[i])) can.splice(i, 1);
      for (let i = almost.length - 1; i >= 0; i--) if (!hasFx(almost[i].r)) almost.splice(i, 1);
    }
    // Search box over the two lists: dish name or one of its ingredients.
    // A specific ingredient also finds the general slots it fills ("apple" finds Fruit dishes).
    const cq = $("cook-q") ? $("cook-q").value.trim().toLowerCase() : "";
    if (cq) {
      const fills = new Set();
      Object.keys(PARENTS).forEach(function (k) { if (k.toLowerCase().indexOf(cq) !== -1) PARENTS[k].forEach(function (p) { fills.add(p); }); });
      const hit = function (r) {
        return r.name.toLowerCase().indexOf(cq) !== -1 || r.ingredients.some(function (s) {
          return s.toLowerCase().indexOf(cq) !== -1 || parseSlot(s).options && parseSlot(s).options.some(function (o) { return fills.has(o); });
        });
      };
      for (let i = can.length - 1; i >= 0; i--) if (!hit(can[i])) can.splice(i, 1);
      for (let i = almost.length - 1; i >= 0; i--) if (!hit(almost[i].r)) almost.splice(i, 1);
    }
    const byStr = function (a, b) { const x = strengthOf(a), y = strengthOf(b); return (y == null ? -1 : y) - (x == null ? -1 : x) || a.name.localeCompare(b.name); };
    // Pinned dishes first, in your order (settings.cpin), then the rest by Strength.
    const cpin = settings.cpin || [];
    const byPin = function (a, b) { const x = pinRank(cpin, a.name), y = pinRank(cpin, b.name); return x === y ? byStr(a, b) : x < y ? -1 : 1; };
    can.sort(byPin);
    almost.sort(function (a, b) { return byPin(a.r, b.r); });
    const pinOf = function (r) {
      return { key: r.name, on: cpin.indexOf(r.name) !== -1,
        onToggle: function () { const L = (settings.cpin || []).slice(), i = L.indexOf(r.name); if (i === -1) L.push(r.name); else L.splice(i, 1); settings.cpin = L; saveSettings(); renderCook(); },
        onReorder: function (keys) { settings.cpin = reorderPins(settings.cpin || [], keys); saveSettings(); renderCook(); } };
    };
    const strInfo = function (r) { const v = strengthOf(r); return v == null ? "" : "Strength " + v; };
    fillList($("cook-can"), $("cook-can-empty"), can.map(function (r) {
      const d = allocate([{ n: r.name, c: 1 }]).dishes[0];
      return dishRow(r, { state: "ok", info: [strInfo(r), timesText(timesCan(r))].filter(Boolean).join(" · "), status: cookStatus(d),
        onX: function () { hideDish(r); }, onCooked: function () { cookDish(r.name); }, pin: pinOf(r) });
    }));
    $("cook-can-empty").textContent = !learned.length
      ? "No learned recipes yet. In Omnidex → Recipes, tick a recipe once you've cooked it: what you can cook shows here."
      : cq && pantry.size ? "No dish you can cook matches \u201C" + $("cook-q").value.trim() + "\u201D."
      : pantry.size ? "Nothing yet with these ingredients." : "Tick some ingredients to see what you can cook.";
    fillList($("cook-almost"), null, almost.map(function (a) {
      let st;
      if (a.q) { st = el("span"); st.appendChild(el("span", "need", "Needs " + a.note)); }
      else st = cookStatus(allocate([{ n: a.r.name, c: 1 }]).dishes[0]);
      return dishRow(a.r, { state: "short", info: strInfo(a.r), status: st, onX: function () { hideDish(a.r); }, onCooked: function () { cookDish(a.r.name); }, pin: pinOf(a.r) });
    }));
    renderHidden($("cook-hidden"));
    renderBasketBest();
    if (window.PPBubbles) window.PPBubbles.refresh();
    if (cookSub === "want") renderWant();
    $("cook-almost-title").hidden = almost.length === 0;
    $("cook-almost-title").lastChild.textContent = almost.some(function (a) { return a.q; }) ? "Missing one ingredient, or a better colour" : "Missing just one ingredient";
    const jump = $("cook-jump");
    jump.hidden = !pantry.size;
    jump.textContent = can.length
      ? "See the " + can.length + (can.length === 1 ? " dish" : " dishes") + " I can cook ↓"
      : almost.length ? "See " + almost.length + " almost there ↓" : "Nothing to cook yet — add more";
    jump.disabled = !can.length && !almost.length;
  }

  // ---------- Best dish → My basket: the same basket, dishes ranked by what they sell for ----------
  const STORE_SSRC = "pp.salesrc.v1";
  let saleSrc = load(STORE_SSRC, "basket") === "item" ? "item" : "basket";
  // The basket panel lives in Cook; Best dish borrows it while My basket is open.
  function mountBasket(where) {
    const p = $("basket-panel"), host = $(where === "sale" ? "basket-mount" : "basket-home");
    if (p && host && p.parentNode !== host) host.appendChild(p);
    $("cook-jump").classList.toggle("off", where === "sale");
  }
  function setSaleSrc(m) {
    saleSrc = m === "item" ? "item" : "basket";
    save(STORE_SSRC, saleSrc);
    document.querySelectorAll("#sale-src button").forEach(function (b) {
      const on = b.dataset.src === saleSrc;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("sale-basket-view").hidden = saleSrc !== "basket";
    $("sale-item-view").hidden = saleSrc !== "item";
    renderBasketBest();
  }
  function renderBasketBest() {
    const list = $("bb-list");
    if (!list || $("view-dough").hidden || $("sale-view").hidden || saleSrc !== "basket") return;
    mountBasket("sale");
    const S = window.PPSale, empty = $("bb-empty");
    if (!S || !S.estimate) { fillList(list, empty, []); empty.textContent = "Loading prices…"; return; }
    const rows = [];
    learnedRecipes().forEach(function (r) {
      if (r.feast || r.mystery) return;
      const miss = missingSlots(r);
      if (miss === null || (pantry.size && miss.length) || isHidden(r)) return;
      const d = pantry.size ? allocate([{ n: r.name, c: 1 }], true).dishes[0] : null;
      if (d && d.short.length) return;
      const parts = r.ingredients.map(function () { return null; });
      if (d) d.taken.forEach(function (x) { if (x.i != null) parts[x.i] = { k: x.k, t: x.t }; });
      rows.push({ r: r, d: d, est: S.estimate(r, parts, qualityOf(r) || 1) });
    });
    rows.sort(function (a, b) {
      const x = a.est && a.est.total, y = b.est && b.est.total;
      return (y == null ? -1 : y) - (x == null ? -1 : x) || a.r.name.localeCompare(b.r.name);
    });
    $("bb-title").textContent = pantry.size ? "Best dishes from my basket" : "Best dishes from my learned recipes";
    fillList(list, empty, rows.slice(0, pantry.size ? 50 : 10).map(function (x) {
      const price = x.est && x.est.total != null ? "Sells for " + (x.est.est ? "about " : "") + fmt(x.est.total) : "Price not known yet";
      return dishRow(x.r, { state: x.d ? "ok" : "", info: x.d ? price + " · " + timesText(timesCan(x.r, true)) : price,
        status: x.d ? cookStatus(x.d) : null, onX: function () { hideDish(x.r); }, onCooked: function () { cookDish(x.r.name); } });
    }));
    empty.textContent = !learnedRecipes().length ? "No learned recipes yet. In Omnidex → Recipes, tick a recipe once you've cooked it."
      : pantry.size ? "Nothing to cook with this basket yet: add more above." : "No dish to suggest.";
    renderHidden($("bb-hidden"));
  }

  // ---------- Cook → Strength: most Strength per Dough ----------
  const STORE_CMODE = "pp.cookmode.v1";
  let cookMode = load(STORE_CMODE, "cook");
  function setCookMode(m) {
    cookMode = m === "strength" ? "strength" : "cook";
    save(STORE_CMODE, cookMode);
    cookTabs();
    $("cook-view").hidden = cookMode !== "cook";
    $("strength-view").hidden = cookMode !== "strength";
    if (cookMode === "strength") renderStrength();
  }
  // v255: Cook's one row of tabs: Cook now (have) · Plan a dish (want) · Best Strength.
  function cookTabs() {
    const cur = cookMode === "strength" ? "strength" : cookSub;
    document.querySelectorAll("#cook-switch button").forEach(function (b) {
      const on = b.dataset.c === cur;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function renderStrength() {
    const S = window.PPSale;
    const list = $("str-list"), empty = $("str-empty");
    if (!S || !S.dishValue) { fillList(list, empty, []); empty.textContent = "Loading prices…"; return; }
    const fxPick = $("str-fx").value;
    // An ingredient you have: only dishes that use it, valued with it in one slot.
    const it = strPick.item && S.byName ? S.byName(strPick.item) : null;
    const qs = S.qualities ? S.qualities(it) : [];
    $("str-q-row").hidden = !qs.length;
    const qsel = $("str-q");
    qsel.replaceChildren();
    qs.forEach(function (q) { qsel.appendChild(new Option(q[1], q[0])); });
    if (!qs.some(function (q) { return q[0] === strPick.q; })) strPick.q = 1;
    if (qs.length) qsel.value = String(strPick.q);
    function rank(pool, rows, noStr) {
      pool.forEach(function (r) {
        if (r.feast) return;
        const fx = dishFx(r);
        if (fxPick && !(fx && fx[1].some(function (b) { return fxFamily(b) === fxPick; }))) return;
        if (!fx || fx[0] == null) { noStr.push(r); return; }
        const dv = it ? S.dishValueWith(r, it, strPick.q) : S.dishValue(r);
        if (!dv) { if (!it) noStr.push(r); return; }
        rows.push({ r: r, str: fx[0], dv: dv, ratio: dv.v > 0 ? fx[0] / dv.v : Infinity });
      });
      rows.sort(function (a, b) { return b.ratio - a.ratio || b.str - a.str || a.r.name.localeCompare(b.r.name); });
      return rows;
    }
    const rows = [], noStr = [];
    rank(learnedRecipes(), rows, noStr);
    // A recipe you haven't learned yet with more Strength per Dough than your best.
    const notYet = rank(available("recipes").filter(function (r) { return !isDone(r); }), [], [])[0];
    const better = notYet && (!rows.length || notYet.ratio > rows[0].ratio) ? notYet : null;
    const nodes = rows.map(function (x, i) {
      const note = el("span", "str-note" + (i === 0 ? " best" : ""));
      note.appendChild(el("b", null, "#" + (i + 1) + " · " + (x.ratio === Infinity ? "free" : (Math.round(x.ratio * 100) / 100) + " Strength per Dough")));
      note.appendChild(document.createTextNode(" — sells for " + (x.dv.est ? "≈ " : "") + x.dv.v + " Dough" + (it ? " (your " + it.name + " is worth " + x.dv.own + ")" : "") +
        (x.dv.missing.length ? " (" + x.dv.missing.join(", ") + " not counted)" : "")));
      return renderRow(x.r, { note: note });
    });
    if (!it) noStr.sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (r) {
      nodes.push(renderRow(r, { note: el("span", "str-note na", "Strength or price not known yet") }));
    });
    if (better) nodes.unshift(el("li", "better-learn", "★ Better once learned: " + better.r.name + " — " +
      (better.ratio === Infinity ? "free" : (Math.round(better.ratio * 100) / 100) + " Strength per Dough") + " (Strength +" + better.str + ")"));
    fillList(list, empty, nodes);
    empty.textContent = it ? "None of your learned recipes" + (fxPick ? " with this effect" : "") + " uses " + it.name + (qs.length ? " at this quality." : ".") : strPick.item ? "Nothing by that name." : learnedRecipes().length ? "No learned recipe with this effect." : "No learned recipes yet. In Omnidex → Recipes, tick a recipe once you've cooked it.";
  }
  const STORE_STR = "pp.strength.v1";
  const strPick = Object.assign({ item: "", q: 1 }, load(STORE_STR, {}));
  function startSaleSrc() {
    document.querySelectorAll("#sale-src button").forEach(function (b) { b.addEventListener("click", function () { setSaleSrc(b.dataset.src); }); });
    setSaleSrc(saleSrc);
  }
  function startStrength() {
    startSaleSrc();
    $("str-item").value = strPick.item;
    $("str-item").addEventListener("input", function () {
      const v = this.value.trim(), S = window.PPSale;
      const it = v && S && S.byName ? S.byName(v) : null;
      if (it && it.name !== strPick.item) strPick.q = 1;
      strPick.item = it ? it.name : v;
      save(STORE_STR, strPick); renderStrength();
    });
    $("str-q").addEventListener("change", function () { strPick.q = parseInt(this.value, 10) || 1; save(STORE_STR, strPick); renderStrength(); });
    const sel = $("str-fx");
    Object.keys(D.fxInfo || {}).forEach(function (k) { sel.appendChild(new Option(k, k)); });
    sel.addEventListener("change", renderStrength);
    document.querySelectorAll("#cook-switch button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.c === "strength") setCookMode("strength");
        else { setCookSub(b.dataset.c); setCookMode("cook"); }
      });
    });
    onChangeStrength();
    setCookMode(cookMode);
  }
  function onChangeStrength() {
    changeListeners.push(function () { if (cookMode === "strength" && !$("view-cook").hidden) renderStrength(); });
    document.addEventListener("ppsale-ready", function () { if (cookMode === "strength") renderStrength(); });
  }

  // ---------- Navigation ----------
  let currentView = "home";
  // Pages tied to a skill take that skill's colour (Cook = Cooking, Dough maker = Farming): <html data-tint="...">.
  // Everything else (My planet, Omnidex, Catch now) keeps the galaxy's colours.
  function setTint() {
    const t = { cook: "cook", dough: "dough" }[currentView] || "";
    if (t) document.documentElement.dataset.tint = t; else delete document.documentElement.dataset.tint;
  }
  // Cook, Dough maker, Planting, Craft and Starsea sit under one Tools button; it reopens the one you used last.
  // v254: no Catch now tool any more: catching is the net button's sheet (catching.js).
  const TOOLS = ["cook", "dough", "craft", "breed", "sea"];
  let lastTool = "cook";
  // The tool buttons stay at the top and shrink in steps as you scroll down: two roomy rows at the very top,
  // one row of chips with icons, then small text-only chips further down (and back again going up).
  (function () {
    const ts = document.getElementById("tools-switch");
    if (!ts) return;
    let quietUntil = 0;
    const bar0 = document.querySelector(".topbar");
    function mode() { return ts.classList.contains("expanded") ? "big" : ts.classList.contains("mini") ? "mini" : "row"; }
    function setH() { if (typeof setTop === "function") setTop(); }
    // Stick right under the title bar, whatever its real height on this phone (notch, font size)
    const bar = document.querySelector(".topbar");
    function setTop() { if (bar && bar.offsetHeight) document.documentElement.style.setProperty("--top-h", bar.offsetHeight + "px"); }
    setTop();
    if (bar && window.ResizeObserver) new ResizeObserver(setTop).observe(bar);
    window.addEventListener("resize", setTop);
    function set(m) {
      if (mode() === m) return;
      const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const btns = Array.prototype.slice.call(ts.querySelectorAll("button"));
      const before = btns.map(function (b) { return b.getBoundingClientRect(); }), h0 = ts.offsetHeight;
      ts.classList.toggle("expanded", m === "big");
      ts.classList.toggle("mini", m === "mini");
      if (bar0) bar0.classList.toggle("mini", m === "mini");
      quietUntil = Date.now() + 450; // the bar changing height moves the page: don't read that as a scroll
      if (!still && !ts.hidden) {
        // Smooth switch: each button glides from where it was to its new place and size, the bar eases to its new height
        const h1 = ts.offsetHeight;
        btns.forEach(function (b, i) {
          const a = before[i], c = b.getBoundingClientRect();
          if (!c.width || !c.height) return;
          b.style.transition = "none";
          b.style.transformOrigin = "0 0";
          b.style.transform = "translate(" + (a.left - c.left) + "px," + (a.top - c.top) + "px) scale(" + (a.width / c.width) + "," + (a.height / c.height) + ")";
        });
        ts.style.transition = "none";
        ts.style.height = h0 + "px";
        void ts.offsetHeight;
        requestAnimationFrame(function () {
          btns.forEach(function (b) { b.style.transition = "transform .3s ease"; b.style.transform = ""; });
          ts.style.transition = "height .3s ease";
          ts.style.height = h1 + "px";
        });
        setTimeout(function () {
          btns.forEach(function (b) { b.style.transition = ""; b.style.transformOrigin = ""; });
          ts.style.transition = ""; ts.style.height = "";
          setH();
        }, 340);
      }
      setH();
    }
    // From where you are on the page only. A smaller bar pulls the page up by the height it loses (the browser
    // keeps what you're reading in place), so each step down waits until that can't bring you back above it.
    const H = { big: 210, row: 117, mini: 81 };
    let pending = 0;
    function update() {
      if (Date.now() < quietUntil) { if (!pending) pending = setTimeout(function () { pending = 0; update(); }, quietUntil - Date.now() + 20); return; }
      const m = mode();
      if (bar0 && bar0.offsetHeight && !ts.hidden) H[m] = bar0.offsetHeight;
      const y = window.scrollY, toRow = H.big - H.row + 24, toMini = toRow + 140, backRow = toMini - (H.row - H.mini) - 30;
      let want = m;
      if (m === "big") want = y > toMini + (H.big - H.row) ? "mini" : y > toRow ? "row" : "big";
      else if (m === "row") want = y > toMini ? "mini" : "row";   // v241: one row at the top (no more two-row grid)
      else want = y < backRow ? "row" : "mini";
      set(want);
    }
    window.addEventListener("scroll", update, { passive: true });
    window.PPToolsBar = { reset: function () { ts.classList.remove("expanded"); ts.classList.remove("mini"); if (bar0) bar0.classList.remove("mini"); requestAnimationFrame(function () { setH(); update(); }); } };
  })();
  // Back: every page you open is remembered, so the ‹ button in the top bar (and the phone's own back
  // button or gesture, through the browser history) returns to the page before, Omnidex category included.
  const navStack = [];
  let goingBack = false, shownCat = null;
  function goBack() { if (navStack.length) history.back(); }
  // Pop-up sheets (card details, Craft list, levels, dyes, bubbles…) get their own step too: back closes them.
  function openSheets() { return Array.prototype.filter.call(document.querySelectorAll(".craft-sheet"), function (x) { return !x.hidden && x.isConnected; }); }
  let sheetCount = 0;
  new MutationObserver(function () {
    const n = openSheets().length;
    if (n > sheetCount) { navStack.push({ sheet: true }); history.pushState({ pp: navStack.length }, ""); $("nav-back").hidden = false; }
    sheetCount = n;
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden"] });
  window.addEventListener("popstate", function () {
    const prev = navStack.pop();
    if (!prev) return;
    if (prev.sheet) {
      const open = openSheets();
      if (open.length) {
        // Every sheet closes on Escape; hide it anyway if one didn't.
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        const still = openSheets();
        if (still.length === open.length) still[still.length - 1].hidden = true;
        sheetCount = openSheets().length;
      } else if (navStack.length) history.back();   // already closed with its ✕: skip this step
      $("nav-back").hidden = !navStack.length;
      return;
    }
    goingBack = true;
    if (prev.cat && prev.cat !== currentCat) { currentCat = prev.cat; $("col-search").value = ""; setupCollectionControls(); renderCollection(); }
    showView(prev.v);
    goingBack = false;
  });
  function showView(name) {
    // v254: Catch now is the net button's sheet (Home's "Open Catch now", Plan my day's Catch links).
    if (name === "now") { if (window.PPCatching) window.PPCatching.open(); return; }
    if (name === "tools") name = lastTool;
    if (!goingBack && (name !== currentView || (name === "collection" && currentCat !== shownCat))) {
      navStack.push({ v: currentView, cat: currentView === "collection" ? shownCat : null });
      if (navStack.length > 40) navStack.shift();
      history.pushState({ pp: navStack.length }, "");
    }
    const isTool = TOOLS.indexOf(name) >= 0;
    if (isTool) lastTool = name;
    $("tools-switch").hidden = !isTool;
    if (window.PPToolsBar) window.PPToolsBar.reset();
    document.querySelectorAll("#tools-switch button").forEach(function (b) { const on = b.dataset.tool === name; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    currentView = name;
    document.documentElement.dataset.view = name;
    setTint();
    document.querySelectorAll(".view").forEach(function (v) { v.hidden = v.id !== "view-" + name; });
    document.querySelectorAll(".tabbar button").forEach(function (b) {
      const on = b.dataset.view === (name === "plants" || name === "wardrobe" || name === "furniture" || name === "vignettes" ? "collection" : isTool ? "tools" : name);
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    $("view-title").textContent = $("view-" + name).dataset.title;
    if (name === "cook") mountBasket("cook");
    if (name === "dough") { renderBasketBest(); if (window.PPInspo && window.PPInspo.renderBest) window.PPInspo.renderBest(); }
    if (name === "craft" && window.PPInspo && window.PPInspo.renderCraft) window.PPInspo.renderCraft();
    if (name === "cook" && cookMode === "strength") renderStrength();
    if (name === "settings") renderProfile();   // v254: Wardrobe, Furniture… load after the first render
    refreshPill();
    shownCat = name === "collection" ? currentCat : shownCat;
    $("nav-back").hidden = !navStack.length;
    if (quickTick && name !== "collection" && name !== "now") setQuickTick(false); else renderQtBar();
    window.scrollTo(0, 0);
    document.dispatchEvent(new CustomEvent("ppview", { detail: name }));   // onboard.js: first-visit tips
  }

  // v280: Cook opens the Omnidex Recipes, Craft opens the Omnidex Inspo Cards (Popy, 28 Dec).
  document.addEventListener("click", function (e) {
    const b = e.target.closest && e.target.closest(".omni-link");
    if (!b) return;
    const cat = b.dataset.omni === "cards" ? "furniture" : "recipes";
    const tab = document.querySelector('.tabbar [data-view="collection"]');
    if (tab) tab.click();
    const cb = Array.from(document.querySelectorAll('[data-cat="' + cat + '"]')).find(function (x) { return x.offsetParent; });
    if (cb) cb.click();
    if (b.dataset.omni === "cards") { const m = document.querySelector('#furn-mode [data-mode="cards"]'); if (m) m.click(); }
  });

  function renderAll() {
    renderHome();
    renderCollection();
    renderNow();
    renderCookIngredients();
    renderCook();
    renderProfile();
  }

  // ---------- Backup ----------
  // Everything worth keeping, as one object (used by the backup file and the Google Drive save).
  function snapshot() {
    const c = {};
    CATS.forEach(function (k) { c[k] = Array.from(caught[k]); });
    return { app: "petit-planet-guide", version: 2, exported: new Date().toISOString(),
      settings: settings, caught: c, quality: quality, pantry: Array.from(pantry), pantryQty: pantryQty, wanted: wanted };
  }
  function applySnapshot(data) {
    if (!data || data.app !== "petit-planet-guide" || !data.caught) throw new Error("bad file");
    readCaught(data.caught);
    saveCaught();
    Object.keys(quality).forEach(function (k) { delete quality[k]; });
    if (data.quality) Object.assign(quality, data.quality);
    renameQuality();
    save(STORE_QUALITY, quality);
    if (data.settings) { Object.assign(settings, data.settings); saveSettings(); }
    if (data.pantry) { pantry.clear(); data.pantry.forEach(function (p) { pantry.add(p); }); save(STORE_COOK, data.pantry); }
    Object.keys(pantryQty).forEach(function (k) { delete pantryQty[k]; });
    if (data.pantryQty) Object.assign(pantryQty, data.pantryQty);
    normQty(pantryQty);
    save(STORE_COOK_QTY, pantryQty);
    if (data.wanted) { wanted.length = 0; data.wanted.forEach(function (w) { if (w && w.n && w.c > 0) wanted.push(w); }); save(STORE_WANT, wanted); }
    loadSettingsForm();
    setupCollectionControls();
    renderAll();
  }
  function exportBackup() {
    const data = snapshot();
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
        applySnapshot(JSON.parse(reader.result));
        $("backup-msg").textContent = "Backup imported.";
      } catch (e) {
        $("backup-msg").textContent = "This file is not a Petit Planet Guide backup.";
      }
    };
    reader.readAsText(file);
  }

  // ---------- My planet: player profile ----------
  const LEVEL_RANGE = { luca: [0, 40], chef: [1, 10], farming: [1, 12], delivery: [1, 8], deco: [1, 9] };
  const UNLOCKS = { 1: "Coastal Waters & shore-dwellers", 13: "Highland (Mountain Lake, Waterfall, cliffs)" };
  // Avatar ids: "character", "outfit", "planet", or "art:<cat>:<name>" (any creature/dish picture you've ticked).
  function avatarSrc(id) {
    if (id === "planet") return { src: "icons/nav-planet.png", contain: true };
    if (id === "outfit") return { src: "img/avatar/outfit-hexia.jpg", contain: false };
    if (id && id.indexOf("art:") === 0) {
      const p = id.split(":"), cat = p[1], name = p.slice(2).join(":");
      const url = artUrl({ cat: cat, name: name });
      if (url) return { src: url, contain: false };
    }
    return { src: "img/avatar/character.jpg", contain: false };
  }
  function setAvatarImg(img, id) {
    const a = avatarSrc(id);
    img.src = a.src;
    img.classList.toggle("contain", a.contain);
  }
  function renderAvatarPicker() {
    const grid = $("avatar-grid");
    grid.replaceChildren();
    const ids = ["character", "outfit", "planet"];
    CATS.forEach(function (cat) {
      DATA[cat].forEach(function (it) {
        if (caught[cat].has(it.name) && artUrl(it)) ids.push("art:" + cat + ":" + it.name);
      });
    });
    ids.forEach(function (id) {
      const b = el("button");
      b.type = "button";
      b.setAttribute("aria-pressed", id === (settings.avatar || "character") ? "true" : "false");
      b.setAttribute("aria-label", id === "character" ? "My character" : id === "outfit" ? "Leaf outfit" : id === "planet" ? "My planet" : id.split(":").slice(2).join(":"));
      const img = el("img"); img.alt = ""; img.loading = "lazy";
      setAvatarImg(img, id);
      b.appendChild(img);
      b.addEventListener("click", function () {
        settings.avatar = id;
        saveSettings();
        loadSettingsForm();
        toggleAvatarPicker(false);
      });
      grid.appendChild(b);
    });
  }
  function toggleAvatarPicker(open) {
    const p = $("avatar-picker");
    if (open === undefined) open = p.hidden;
    if (open) renderAvatarPicker();
    p.hidden = !open;
    $("avatar-btn").setAttribute("aria-expanded", open ? "true" : "false");
  }
  function levelHint() {
    const next = Object.keys(UNLOCKS).map(Number).sort(function (a, b) { return a - b; })
      .filter(function (lv) { return lv > settings.luca; })[0];
    const h = $("lv-hint");
    h.replaceChildren();
    if (next === undefined) { h.textContent = "Everything on your planet is unlocked. ✦"; return; }
    h.appendChild(document.createTextNode("Next unlock: "));
    h.appendChild(el("b", null, "Lv. " + next));
    h.appendChild(document.createTextNode(" · " + UNLOCKS[next]));
  }
  function renderProfile() {
    const host = $("profile-rings");
    host.replaceChildren();
    CATS.forEach(function (cat) {
      const p = progressOf(cat);
      const b = el("button", "ring-btn" + (p.total && p.n === p.total ? " full" : ""));
      b.type = "button";
      const r = el("span", "pring");
      r.style.setProperty("--p", p.pct);
      const inner = el("span");
      inner.appendChild(icon(cat));
      r.appendChild(inner);
      b.appendChild(r);
      b.appendChild(el("span", "ring-name", CAT_TITLE[cat]));
      b.appendChild(el("span", "ring-count", p.n + "/" + p.total));
      b.setAttribute("aria-label", CAT_TITLE[cat] + ": " + p.n + " of " + p.total);
      b.addEventListener("click", function () { currentCat = cat; $("col-search").value = ""; setupCollectionControls(); renderCollection(); showView("collection"); });
      host.appendChild(b);
    });
    // v254: every Omnidex category counts, not just the four above (Plants, Wardrobe, Furniture, Vignettes too).
    let entries = 0;
    CATS.forEach(function (cat) { DATA[cat].forEach(function (it) { if (caught[cat].has(it.name)) entries++; }); });
    const VG = window.PPVignettes;
    [["plants", window.PPPlants, "Plants", function (m) { m.open(); }],
     ["wardrobe", window.PPWardrobe, "Wardrobe", function (m) { m.open(); }],
     ["furniture", window.PPFurniture, "Furniture", function (m) { m.open(); }],
     ["vignettes", VG && { progress: function () { const n = VG.count(), t = VG.total(); return { n: n, total: t, pct: t ? Math.round(n / t * 100) : 0 }; }, open: VG.open }, "Vignettes", function (m) { m.open(); }]
    ].forEach(function (x) {
      const m = x[1];
      if (!m || !m.progress) return;
      const p = m.progress();
      entries += p.n;
      const b = el("button", "ring-btn" + (p.total && p.n === p.total ? " full" : ""));
      b.type = "button";
      const r = el("span", "pring");
      r.style.setProperty("--p", p.pct);
      const inner = el("span");
      inner.appendChild(icon(x[0]));
      r.appendChild(inner);
      b.appendChild(r);
      b.appendChild(el("span", "ring-name", x[2]));
      b.appendChild(el("span", "ring-count", p.n + "/" + p.total));
      b.setAttribute("aria-label", x[2] + ": " + p.n + " of " + p.total);
      b.addEventListener("click", function () { x[3](m); });
      host.appendChild(b);
    });
    const sp = setsProgress();
    $("stat-sets").textContent = sp.n + " / " + sp.total;
    $("stat-entries").textContent = entries;
    let rad = 0, radTotal = 0, perf = 0, perfTotal = 0;
    SET_CATS.forEach(function (cat) { DATA[cat].forEach(function (it) { radTotal++; if (qualityOf(it) === Q_MAX) rad++; }); });
    DATA.recipes.forEach(function (it) { if (!hasQuality(it)) return; perfTotal++; if (qualityOf(it) === Q_MAX) perf++; });
    $("stat-radiant").textContent = rad + " / " + radTotal;
    $("stat-perfect").textContent = perf + " / " + perfTotal;
  }
  // Galaxy colours: the whole page (via data-galaxy on <html>) and the phone's status bar.
  function applyGalaxyTheme() {
    document.documentElement.dataset.galaxy = settings.galaxy;
    $("theme-light").content = settings.galaxy === "taffeh" ? "#efc07a" : "#b3c98a";
  }
  function loadSettingsForm() {
    applyGalaxyTheme();
    $("set-name").value = settings.name || "";
    setAvatarImg($("avatar-img"), settings.avatar || "character");
    document.querySelectorAll("#set-galaxy button").forEach(function (b) {
      const on = b.dataset.galaxy === settings.galaxy;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll("#set-mushroom button").forEach(function (b) {
      const on = b.dataset.mush === (settings.mushroom || "Oyster Mushroom");
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("luca-val").textContent = settings.luca;
    $("chef-val").textContent = settings.chef;
    $("farming-val").textContent = settings.farming;
    $("delivery-val").textContent = settings.delivery;
    $("deco-val").textContent = settings.deco || 1;
    $("set-planet").value = settings.planetName || "";
    document.querySelectorAll("[data-step]").forEach(function (b) {
      const k = b.dataset.step, d = Number(b.dataset.d), r = LEVEL_RANGE[k];
      b.disabled = d < 0 ? settings[k] <= r[0] : settings[k] >= r[1];
    });
    $("set-friends").checked = !!settings.friends;
    levelHint();
  }
  function stepLevel(k, d) {
    const r = LEVEL_RANGE[k];
    settings[k] = Math.max(r[0], Math.min(r[1], (settings[k] || r[0]) + d));
    onSettingsChange();
  }
  function onSettingsChange() {
    settings.friends = $("set-friends").checked;
    saveSettings();
    loadSettingsForm();
    setupCollectionControls();
    renderAll();
  }

  // ---------- Init ----------
  function init() {
    document.querySelectorAll("[data-ico]").forEach(function (s) { s.replaceWith(icon(s.dataset.ico)); });

    document.querySelectorAll("#cat-switch button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.cat === "plants") { showView("plants"); return; }   // plants.js
        currentCat = b.dataset.cat;
        $("col-search").value = "";
        setupCollectionControls();
        renderCollection();
      });
    });
    document.querySelectorAll("#view-switch button").forEach(function (b) {
      b.addEventListener("click", function () {
        viewMode[currentCat] = viewPicked[currentCat] = b.dataset.mode;
        save(STORE_VIEW, viewPicked);
        setupCollectionControls();
        renderCollection();
      });
    });
    $("home-sets").addEventListener("click", function () {
      currentCat = "fish";
      viewMode.fish = viewPicked.fish = "set";
      save(STORE_VIEW, viewPicked);
      $("col-search").value = "";
      setupCollectionControls();
      renderCollection();
      showView("collection");
    });
    ["btn-qt", "btn-qt-now"].forEach(function (id) { $(id).addEventListener("click", function () { setQuickTick(!quickTick); }); });
    $("btn-filters").addEventListener("click", function () {
      const f = $("filters");
      f.hidden = !f.hidden;
      this.setAttribute("aria-expanded", f.hidden ? "false" : "true");
    });
    $("col-search").addEventListener("input", renderCollection);
    ["col-group", "col-where", "col-type", "col-status", "col-sort"].forEach(function (id) {
      $(id).addEventListener("change", renderCollection);
    });
    $("col-sortdir").addEventListener("click", function () {
      const s = $("col-sort").value;
      sortDir[s] = -dirOf(s);
      save(STORE_SORTDIR, sortDir);
      renderCollection();
    });
    $("secret-add").addEventListener("click", addSecret);
    $("secret-input").addEventListener("keydown", function (e) { if (e.key === "Enter") addSecret(); });

    document.querySelectorAll("#view-now input").forEach(function (i) { i.addEventListener("change", renderNow); });
    (function () {
      const sel = $("cook-fx");
      if (!sel) return;
      Object.keys(D.fxInfo || {}).forEach(function (k) { const o = el("option", null, k); o.value = k; sel.appendChild(o); });
      sel.addEventListener("change", renderCook);
    })();
    if ($("cook-q")) $("cook-q").addEventListener("input", renderCook);
    $("cook-clear").addEventListener("click", function () {
      pantry.clear(); save(STORE_COOK, []);
      Object.keys(pantryQty).forEach(function (k) { delete pantryQty[k]; }); save(STORE_COOK_QTY, pantryQty);
      editK = null;
      renderCookIngredients(); renderCook();
    });
    $("want-search").addEventListener("input", renderWant);
    setCookSub(cookSub);
    $("cook-jump").addEventListener("click", function () {
      const target = $("cook-can").children.length ? $("cook-can").previousElementSibling : $("cook-almost-title");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    document.querySelectorAll(".tabbar button").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.dataset.view); });
    });
    document.querySelectorAll("#tools-switch button").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.dataset.tool); });
    });
    document.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.dataset.go); });
    });
    window.addEventListener("scroll", function () {
      $("topbar").classList.toggle("scrolled", window.scrollY > 8);
    }, { passive: true });

    loadSettingsForm();
    ["set-friends"].forEach(function (id) {
      $(id).addEventListener("change", onSettingsChange);
    });
    document.querySelectorAll("#set-galaxy button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (settings.galaxy === b.dataset.galaxy) return;
        settings.galaxy = b.dataset.galaxy;
        onSettingsChange();
      });
    });
    // The mushroom your planet grows (Popy, 20 Dec): it sells for 2 at home, 20 on a planet that grows another one.
    document.querySelectorAll("#set-mushroom button").forEach(function (b) {
      b.addEventListener("click", function () {
        if ((settings.mushroom || "Oyster Mushroom") === b.dataset.mush) return;
        settings.mushroom = b.dataset.mush;
        onSettingsChange();
      });
    });
    document.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () {
        const k = b.dataset.step, r = LEVEL_RANGE[k];
        stepLevel(k, Number(b.dataset.d));
      });
    });
    $("set-name").addEventListener("change", function () {
      settings.name = this.value.trim().slice(0, 24);
      this.value = settings.name;
      saveSettings();
      renderHome();
    });
    $("set-name").addEventListener("keydown", function (e) { if (e.key === "Enter") this.blur(); });
    $("set-planet").addEventListener("change", function () {
      settings.planetName = this.value.trim().slice(0, 24);
      this.value = settings.planetName;
      saveSettings();
      renderHome();
    });
    $("set-planet").addEventListener("keydown", function (e) { if (e.key === "Enter") this.blur(); });
    $("avatar-btn").addEventListener("click", function () { toggleAvatarPicker(); });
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
    $("nav-back").addEventListener("click", goBack);
    showView("home");

    // Offline cache only on the published site (not while testing locally).
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      // When a new version takes over, reload once so it shows straight away.
      const hadController = !!navigator.serviceWorker.controller;
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (hadController && !reloaded) { reloaded = true; location.reload(); }
      });
      navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
        .then(function (reg) { reg.update(); })
        .catch(function () {});
    }
  }

  init();
  startStrength();
  // Small bridge for cloud.js (Google Drive save) and sale.js (Best sale).
  window.PPApp = {
    snapshot: snapshot,
    apply: applySnapshot,
    onChange: function (f) { changeListeners.push(f); },
    count: function () { let n = 0; CATS.forEach(function (k) { n += caught[k].size; }); return n; },
    data: DATA,
    available: available, listed: listed,
    learnedRecipes: learnedRecipes,
    qualityOf: qualityOf,
    parseSlot: parseSlot,
    parents: PARENTS,
    produce: PRODUCE,
    settings: settings,
    saveSettings: saveSettings,
    serverOffset: SERVER_UTC_OFFSET,
    icon: icon,
    // for home.js and plants.js
    el: el, showView: showView, refreshPill: refreshPill, avatarSrc: avatarSrc, setOf: setOf, setState: setState, isDone: isDone,
    tradeButton: tradeButton, tradeUrl: TRADE_URL,
    isIslet: isIslet, isletName: isletName, isletsFor: isletsFor, isletType: isletType, zoneLabel: ZONE_LABEL,
    seasons: SEASONS, seasonNow: seasonNow, seasonById: seasonById, seasonOf: seasonOf, seasonBadge: seasonBadge, seasonPill: seasonPill, qualityMarks: qualityMarks,
    seasonStarted: seasonStarted, seasonEnded: seasonEnded, seasonCaught: seasonCaught,
    seaState: seaState, zoneOpen: zoneOpen, lateOpen: lateOpen, serverDay: serverDay, caught: caught, saveCaught: saveCaught, renderAll: function () { renderAll(); },
    feedback: feedback, onHold: onHold, pop: pop, isHome: isHome, quality: quality,
    setQualityQuiet: function (item, q) { if (q) quality[item.cat + ":" + item.name] = q; else delete quality[item.cat + ":" + item.name]; save(STORE_QUALITY, quality); },
        catchableNow: catchableNow, renderHome: renderHome, artUrl: artUrl, pictureOf: pictureOf, chipLabel: chipLabel, picText: picText, nowWeather: nowWeather,
    setCaught: function (item, on) { if (on) caught[item.cat].add(item.name); else caught[item.cat].delete(item.name); saveCaught(); renderAll(); },
    realSeason: realSeason, autoTime: autoTime, setNowWeather: setNowWeather, stepLevel: stepLevel, levelRange: LEVEL_RANGE,
    // Put harvested crops in the Cook basket: { "Potato": [grey, blue, purple, gold, rainbow], ... } (a number = grey).
    addToBasket: function (counts) {
      Object.keys(counts).forEach(function (k) {
        const c = typeof counts[k] === "number" ? [counts[k], 0, 0, 0, 0] : counts[k];
        if (!c || !c.some(function (n) { return n > 0; })) return;
        pantry.add(k);
        const a = pantryQty[k] || [0, 0, 0, 0, 0];
        c.forEach(function (n, i) { a[i] += n || 0; });
        pantryQty[k] = a;
      });
      save(STORE_COOK_QTY, pantryQty);
      save(STORE_COOK, Array.from(pantry));
      renderCookIngredients(); renderCook();
    },
    // Gather's tree fruits: how many of one produce are in the basket, and +d / -d of it (grey, as all fruit is).
    basketCount: function (k) { const a = pantryQty[k]; return a ? a.reduce(function (x, n) { return x + n; }, 0) : 0; },
    basketStep: function (k, d) {
      const a = pantryQty[k] || [0, 0, 0, 0, 0];
      a[0] = Math.max(0, a[0] + d);
      if (a.some(function (n) { return n > 0; })) { pantryQty[k] = a; pantry.add(k); } else { delete pantryQty[k]; pantry.delete(k); }
      save(STORE_COOK_QTY, pantryQty); save(STORE_COOK, Array.from(pantry));
      renderCookIngredients(); renderCook();
    },
    openItem: function (cat, name) { currentCat = cat; $("col-search").value = name; openRows.add(cat + ":" + name); setupCollectionControls(); renderCollection(); showView("collection"); },
    // Open Cook → What can I cook? on "have" or "want".
    renderBasketBest: renderBasketBest, cookDish: cookDish, batchCount: batchCount, cookMany: cookMany,
    // For Plan, the bubbles, suggestions and gifts
    basketSize: function () { return pantry.size; }, giftPanel: giftPanel, dishGiftIdeas: dishGiftIdeas,
    refreshGifts: function () { if (cookSub === "want") renderWant(); },
    canCook: function (r) { const m = missingSlots(r); return m !== null && m.length === 0 && !allocate([{ n: r.name, c: 1 }]).dishes[0].short.length; },
    cookableNow: function () {
      if (!pantry.size) return [];
      return learnedRecipes().filter(function (r) { return !r.feast && !isHidden(r) && missingSlots(r) !== null && !missingSlots(r).length && !allocate([{ n: r.name, c: 1 }]).dishes[0].short.length; })
        .sort(function (a, b) { const x = strengthOf(a), y = strengthOf(b); return (y == null ? -1 : y) - (x == null ? -1 : x) || a.name.localeCompare(b.name); });
    },
    // Rows for the Basket bubble: what you can cook, Cooked and ✕.
    cookRows: function () {
      return this.cookableNow().map(function (r) {
        const d = allocate([{ n: r.name, c: 1 }]).dishes[0], v = strengthOf(r);
        return dishRow(r, { state: "ok", info: [v == null ? "" : "Strength " + v, timesText(timesCan(r))].filter(Boolean).join(" · "), status: cookStatus(d),
          onX: function () { hideDish(r); }, onCooked: function () { cookDish(r.name); } });
      });
    },
    isHiddenDish: function (r) { return isHidden(r); }, hideDish: function (r) { hideDish(r); },
    wantDish: function (n) { if (!wanted.some(function (w) { return w.n === n; })) { wanted.push({ n: n, c: 1 }); saveWant(); } },
    wantedDishes: function () { return wanted.map(function (w) { return w.n; }); },
    recipeNamed: recipeNamed,
    // Dishes made and basket items, for neighbour gifts
    madeNames: function () { const o = {}; made.forEach(function (m) { o[m.n] = (o[m.n] || 0) + 1; }); return o; },
    takeMade: function (n) { const m = takeMade(n); renderCookIngredients(); renderCook(); return m; },
    undoMade: function (n) { undoMade(n); },
    putMade: function (m) { if (m) { made.push(m); saveMade(); renderCookIngredients(); renderCook(); } },
    basketHas: function (k) { return pantry.has(k); },
    basketTake: function (k) {
      const a = pantryQty[k];
      if (!a) return pantry.has(k) ? { k: k, t: null } : null;
      for (let t = 0; t < 5; t++) if (a[t] > 0) { a[t]--; if (!a.some(function (n) { return n > 0; })) { delete pantryQty[k]; pantry.delete(k); } save(STORE_COOK_QTY, pantryQty); save(STORE_COOK, Array.from(pantry)); renderCookIngredients(); renderCook(); return { k: k, t: t }; }
      return null;
    },
    basketPut: function (x) {
      if (!x || x.t == null) return;
      pantry.add(x.k); const a = pantryQty[x.k] || [0, 0, 0, 0, 0]; a[x.t]++; pantryQty[x.k] = a;
      save(STORE_COOK_QTY, pantryQty); save(STORE_COOK, Array.from(pantry)); renderCookIngredients(); renderCook();
    }, itemRow: dishRow, smallBtn: smallBtn, pinRank: pinRank, reorderPins: reorderPins, fmt: fmt, binBtn: binBtn, uncWarn: uncWarn,
    // Crops shared with the Craft toolbox: [grey..rainbow] counts, "some" (in the basket, not counted) or null.
    basketGet: function (k) { return pantryQty[k] ? pantryQty[k].slice() : pantry.has(k) ? "some" : null; },
    basketSet: function (k, a) {
      if (a === null) { pantry.delete(k); delete pantryQty[k]; }
      else if (a === "some") { pantry.add(k); delete pantryQty[k]; }
      else { pantry.add(k); if (a.some(function (n) { return n > 0; })) pantryQty[k] = a.slice(); else { delete pantryQty[k]; pantry.delete(k); } }
      save(STORE_COOK_QTY, pantryQty); save(STORE_COOK, Array.from(pantry));
      renderCookIngredients(); renderCook();
    },
    openCook: function (sub) { setCookMode("cook"); setCookSub(sub); showView("cook"); },
    cat: function () { return currentCat; },
    openCat: function (cat) { currentCat = cat; $("col-search").value = ""; setupCollectionControls(); renderCollection(); showView("collection"); }
  };
  document.dispatchEvent(new Event("ppapp-ready"));
})();
