// Omnidex · Plants: crops, flowers, wild plants and mushrooms, like the game's Plants tabs.
// No stars here: each entry sits on a pod whose base shows its grade (grey, blue, purple, gold).
// What you've registered is kept in settings.plants (synced like the rest of your settings).
(function () {
  "use strict";
  const TABS = [
    { key: "crops", title: "Crops", ico: "pl-crops" },
    { key: "fruit", title: "Fruit", ico: "ing-fruit" },
    { key: "flowers", title: "Flowers", ico: "pl-flowers" },
    { key: "wild", title: "Wild plants", short: "Wild", ico: "pl-wild" },
    { key: "mushrooms", title: "Mushrooms", ico: "pl-mushrooms" }
  ];
  const GRADE = ["grey", "blue", "purple", "gold", "rainbow"];
  let A = null, P = null, tab = "crops";
  const $ = function (id) { return document.getElementById(id); };

  // Crops in the game's Omnidex order
  const CROP_ORDER = ["Tomato", "Wheat", "Melon", "Pepper", "Rice", "Passion Fruit", "Potato", "Pineapple", "Cabbage", "Corn", "Strawberry", "Cucumber", "Carrot", "Eggplant", "Garlic", "Dragon Fruit", "Blueberry"];
  function cropRank(n) { const i = CROP_ORDER.indexOf(n); return i === -1 ? 99 : i; }
  // Every tab as groups of entries: { title, items: [{ name, grade, pic }] }.
  function groups(key) {
    if (key === "crops" || key === "flowers") {
      const rows = key === "crops" ? P.crops.slice().sort(function (x, y) { return cropRank(x[0]) - cropRank(y[0]); }) : P[key];
      return rows.map(function (g) {
        return { title: g[0], items: g[1].map(function (e) { return { name: e[1], grade: e[0], pic: e[2], crop: key === "crops" ? g[0] : null }; }) };
      });
    }
    // Fruit from the owner's Omnidex: grey (the only grade they come in).
    if (key === "fruit") return [{ title: "Fruit", items: (P.fruit || []).map(function (e) { return { name: e[0], grade: 0, pic: e[1] }; }) }];
    const title = key === "wild" ? "Wild plants" : "Mushrooms";
    return [{ title: title, items: P[key].map(function (e) { return { name: e[0], grade: null, pic: e[1] }; }) }];
  }
  // Entries not known yet are "???#n": shown as ???, ticked one by one.
  function shown(name) { return name.replace(/#\d+$/, ""); }
  function has(name) { return !!(A.settings.plants && A.settings.plants[name]); }
  function count(list) { return list.filter(function (it) { return has(it.name); }).length; }
  function allItems(key) { let out = []; groups(key).forEach(function (g) { out = out.concat(g.items); }); return out; }
  function progress() {
    let n = 0, total = 0;
    TABS.forEach(function (t) { const all = allItems(t.key); total += all.length; n += count(all); });
    return { n: n, total: total, pct: total ? Math.round(n / total * 100) : 0 };
  }

  function toggle(name) {
    if (!A.settings.plants || typeof A.settings.plants !== "object") A.settings.plants = {};
    if (A.settings.plants[name]) delete A.settings.plants[name]; else A.settings.plants[name] = 1;
    A.saveSettings();
    render();
    A.renderHome();
  }
  // Called by What to grow when you log a harvest: ticks what you picked (never unticks).
  function collect(names) {
    if (!A || !names.length) return;
    if (!A.settings.plants || typeof A.settings.plants !== "object") A.settings.plants = {};
    let changed = false;
    names.forEach(function (n) { if (!A.settings.plants[n]) { A.settings.plants[n] = 1; changed = true; } });
    if (!changed) return;
    A.saveSettings();
    render();
    A.renderHome();
  }

  function fallback(it) {
    if (it.crop && window.ppCropIcon) return window.ppCropIcon(it.crop);
    return A.icon(tab === "fruit" ? "ing-fruit" : tab === "flowers" ? "flower" : tab === "wild" ? "tree" : tab === "mushrooms" ? "mushroom" : "plants");
  }
  // Radiant Dreamcrown (rainbow) keeps its name hidden as ??? until you tick it.
  function label(it, on) { return it.grade === 4 && !on ? "???" : shown(it.name); }
  function card(it) {
    const on = has(it.name);
    const b = A.el("button", "plant" + (on ? " on" : ""));
    b.type = "button";
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.title = label(it, on);
    b.setAttribute("aria-label", label(it, on) + (it.grade != null ? " (" + GRADE[it.grade] + ")" : "") + (on ? ": registered" : ": not yet"));
    const pod = A.el("span", "ppod g-" + (it.grade == null ? "none" : GRADE[it.grade]));
    if (it.pic) {
      const img = A.el("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.src = "img/plants/" + it.pic + ".webp";
      img.addEventListener("error", function () { img.replaceWith(fallback(it)); });
      pod.appendChild(img);
    } else pod.appendChild(fallback(it));
    if (on) pod.appendChild(A.el("span", "ptick", "✓"));
    b.appendChild(pod);
    b.appendChild(A.el("span", "plant-name", label(it, on)));
    b.addEventListener("click", function () { toggle(it.name); });
    return b;
  }

  function render() {
    if (!A) return;
    const gs = groups(tab);
    const all = allItems(tab);
    document.querySelectorAll("#plant-tabs button").forEach(function (b) {
      const on = b.dataset.tab === tab;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    const t = TABS.find(function (x) { return x.key === tab; });
    $("plant-count").textContent = t.title + " " + count(all) + "/" + all.length;
    if (A.refreshPill) A.refreshPill();
    const done = gs.filter(function (g) { return count(g.items) === g.items.length; }).length;
    $("plant-sets").textContent = gs.length > 1 ? "Complete groups " + done + "/" + gs.length : "";
    $("plant-breed").hidden = tab !== "flowers";
    const host = $("plant-groups");
    host.replaceChildren();
    gs.forEach(function (g) {
      const box = A.el("section", "plant-group");
      const head = A.el("h3", "plant-group-head");
      head.appendChild(A.el("span", null, g.title));
      head.appendChild(A.el("span", "count", count(g.items) + "/" + g.items.length));
      box.appendChild(head);
      const grid = A.el("div", "plant-grid");
      g.items.forEach(function (it) { grid.appendChild(card(it)); });
      box.appendChild(grid);
      host.appendChild(box);
    });
    $("plant-note").textContent = tab === "crops"
      ? "Each crop comes in 6 grades: Stunted, Normal, Strange, Plump, Dreamcrown and Radiant Dreamcrown (??? until you find it). Logging a harvest in Planting › Crops ticks the crops you picked."
      : tab === "fruit" ? "Fruit you pick from trees and plants. They only come in the grey grade."
      : tab === "flowers" ? "Colours as the Omnidex groups them. Pod colour = how rare the colour is (from what it sells for)."
      : tab === "wild" ? "Trees, bushes and other plants you can find growing. They have no grades."
      : "Mushrooms you can forage. They have no grades.";
  }

  function start() {
    A = window.PPApp;
    P = (A.data && window.PP_DATA && window.PP_DATA.plants) || window.PP_DATA.plants;
    if (!P) return;
    const tabs = $("plant-tabs");
    TABS.forEach(function (t) {
      const b = A.el("button");
      b.type = "button"; b.dataset.tab = t.key; b.setAttribute("aria-label", t.title);
      b.appendChild(A.icon(t.ico));
      b.appendChild(A.el("span", null, t.short || t.title));
      b.addEventListener("click", function () { tab = t.key; render(); });
      tabs.appendChild(b);
    });
    document.querySelectorAll("#cat-switch-p button").forEach(function (b) {
      b.addEventListener("click", function () { if (b.dataset.cat !== "plants") A.openCat(b.dataset.cat); });
    });
    $("plant-breed").addEventListener("click", function () { if (window.PPBreed) window.PPBreed.open(); else A.showView("breed"); });
    render();
    A.renderHome();
  }
  window.PPPlants = { missing: function (key) { return allItems(key).filter(function (it) { return !has(it.name); }).map(function (it) { return it.name; }); }, progress: progress, collect: collect, render: render, open: function (key) { if (key) tab = key; render(); if (A) A.showView("plants"); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
