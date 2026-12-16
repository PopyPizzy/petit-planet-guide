// Catching: from any screen, the round net button opens the pictures of what you can catch right now.
// Tap a picture = you caught one: +1 in the Cook basket (Saltwater Fish, Crab…, at its star colour), +1 in the
// Craft toolbox when it's a material (Ground Beetle, Mosquitofish), ticked in the Omnidex if it's new.
// Hold a picture = a Radiant one (rainbow in the basket). Every tap buzzes, pops and can be undone.
(function () {
  "use strict";
  const STORE = "pp.catching.v1";   // { cat, spot, where }
  const STORE_LOG = "pp.catchlog.v1"; // { day, n: { "fish:Bay Salmon": 3 } } — today's catches (server day)
  let A = null;
  const $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } }
  const st = Object.assign({ cat: "all", spot: "", where: "home" }, load(STORE, {}));
  let open = false;

  function todayLog() {
    const day = A.serverDay(), l = load(STORE_LOG, null);
    return l && l.day === day ? l : { day: day, n: {} };
  }
  function bump(key, d) {
    const l = todayLog(); l.n[key] = Math.max(0, (l.n[key] || 0) + d); if (!l.n[key]) delete l.n[key]; keep(STORE_LOG, l);
  }

  // The Cook basket's word for it (as in Best sale): the most precise one.
  function basketKind(c) {
    if (c.cat === "fish") return /Crayfish/.test(c.name) ? "Crayfish" : c.location === "Coastal Waters" ? "Saltwater Fish" : "Freshwater Fish";
    if (c.cat !== "shore") return null;
    if (/Crab/.test(c.name)) return "Crab";
    if (/Lobster/.test(c.name)) return "Lobster";
    if (/Crayfish/.test(c.name)) return "Crayfish";
    if (/Shrimp|Prawn|Langoustine/.test(c.name)) return "Shrimp";
    if (/Urchin/.test(c.name)) return "Sea Urchin";
    if (/Abalone|Cockle|Oyster|Scallop|Clam|Melo Melo/.test(c.name)) return "Shellfish";
    return "Seafood";
  }
  const COL = ["grey", "blue", "purple", "gold", "rainbow"];
  function tierOf(c, radiant) { return radiant ? 4 : Math.max(0, Math.min(3, (c.rarity || 1) - 1)); }
  function isMat(c) { return !!(window.PPInspo && window.PPInspo.isMat && window.PPInspo.isMat(c.name)); }

  // What you could catch now: this season, and (except on islets, which keep their own) this hour and weather.
  function list() {
    const season = A.realSeason(), time = A.autoTime(), weather = A.nowWeather();
    let items = [];
    ["fish", "bugs", "shore"].forEach(function (k) { if (st.cat === "all" || st.cat === k) items = items.concat(A.available(k)); });
    return items.filter(function (c) {
      if (c.unknown) return false;
      if (c.seasons.indexOf("all") === -1 && c.seasons.indexOf(season) === -1) return false;
      if (!A.isIslet(c) && !((c.time === "all" || c.time === time) && (c.weather === "any" || c.weather === weather))) return false;
      if (st.where === "home" && !A.isHome(c)) return false;
      if (st.where === "islets" && !A.isIslet(c)) return false;
      return true;
    });
  }

  function logCatch(c, radiant, node) {
    const kind = basketKind(c), t = tierOf(c, radiant), mat = isMat(c);
    const set = A.caught[c.cat], wasNew = !set.has(c.name), key = c.cat + ":" + c.name;
    const oldQ = A.quality[key];
    const before = kind ? A.basketGet(kind) : null;
    if (kind) { const a = Array.isArray(before) ? before.slice() : [0, 0, 0, 0, 0]; a[t]++; A.basketSet(kind, a); }
    if (mat) window.PPInspo.addHave(c.name, 1);
    if (wasNew) set.add(c.name);
    if (radiant) A.setQualityQuiet(c, 4);
    bump(key, 1);
    A.saveCaught(); A.renderAll();
    render();
    const bits = [];
    if (kind) bits.push(kind + " +1 (" + COL[t] + ")");
    if (mat) bits.push("toolbox +1");
    if (wasNew) bits.push("new in Omnidex ✓");
    if (!bits.length) bits.push("logged (bugs don't go in the basket)");
    A.feedback({ text: (radiant ? "Radiant " : "") + c.name + ": " + bits.join(" · "), strong: wasNew || radiant, undo: function () {
      if (kind) A.basketSet(kind, before === "some" ? "some" : before);
      if (mat) window.PPInspo.addHave(c.name, -1);
      if (wasNew) set.delete(c.name);
      if (radiant) A.setQualityQuiet(c, oldQ || 0);
      bump(key, -1);
      A.saveCaught(); A.renderAll(); render();
    } });
    const again = sheet().querySelector('[data-key="' + CSS.escape(key) + '"]');
    A.pop(again || node);
  }

  function sheet() {
    let sh = $("catch-sheet");
    if (!sh) {
      sh = A.el("div", "craft-sheet catch-sheet"); sh.id = "catch-sheet"; sh.hidden = true;
      sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Catching");
      const scrim = A.el("div", "sdex-scrim"); scrim.id = "catch-scrim"; scrim.hidden = true;
      scrim.addEventListener("click", close);
      document.body.appendChild(scrim); document.body.appendChild(sh);
    }
    return sh;
  }
  function close() { open = false; sheet().hidden = true; $("catch-scrim").hidden = true; document.documentElement.classList.remove("catching"); }
  function show() {
    open = true; sheet().hidden = false; $("catch-scrim").hidden = false; document.documentElement.classList.add("catching");
    render(); sheet().scrollTop = 0;
  }

  function chipRow(label, opts, cur, onPick) {
    const row = A.el("div", "catch-chips"); row.setAttribute("role", "group"); row.setAttribute("aria-label", label);
    opts.forEach(function (o) {
      const b = A.el("button", "catch-chip" + (o[0] === cur ? " on" : "")); b.type = "button";
      b.setAttribute("aria-pressed", o[0] === cur ? "true" : "false");
      if (o[2]) b.appendChild(A.icon(o[2]));
      b.appendChild(document.createTextNode(o[1]));
      b.addEventListener("click", function () { onPick(o[0]); });
      row.appendChild(b);
    });
    return row;
  }
  function setSt(k, v) { st[k] = v; keep(STORE, st); render(); }

  function render() {
    if (!open) return;
    const sh = sheet(), top = sh.scrollTop;
    sh.replaceChildren();
    const head = A.el("div", "cs-head");
    const h = A.el("h2", "catch-title"); const hi = A.el("img"); hi.src = "icons/nav-catch.png"; hi.alt = ""; h.appendChild(hi); h.appendChild(document.createTextNode("Catching"));
    head.appendChild(h);
    const x = A.el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", close);
    head.appendChild(x);
    sh.appendChild(head);
    const season = A.realSeason(), time = A.autoTime(), weather = A.nowWeather();
    const cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    sh.appendChild(A.el("p", "hint catch-hint", cap(season) + " · " + cap(time) + " · " + ({ clear: "Clear", rainy: "Rain", snowy: "Snow" }[weather]) +
      ". Tap what you caught: +1 in your basket. Hold it if it's Radiant."));

    sh.appendChild(chipRow("What", [["all", "All", "sparkle"], ["fish", "Fish", "fish"], ["bugs", "Bugs", "bugs"], ["shore", "Shore", "shore"]], st.cat, function (v) { st.spot = ""; setSt("cat", v); }));
    sh.appendChild(chipRow("Where", [["home", "My planet", "home"], ["islets", "Islets", "boat"], ["all", "Everywhere", "rocket"]], st.where, function (v) { st.spot = ""; setSt("where", v); }));
    const all = list();
    const spots = [];
    all.forEach(function (c) { if (spots.indexOf(c.location) === -1) spots.push(c.location); });
    spots.sort();
    if (st.spot && spots.indexOf(st.spot) === -1) st.spot = "";
    if (spots.length > 1) sh.appendChild(chipRow("Spot", [["", "All spots"]].concat(spots.map(function (s) { return [s, s, window.PP_ICONS[s] ? s : null]; })), st.spot, function (v) { setSt("spot", v); }));

    const items = all.filter(function (c) { return !st.spot || c.location === st.spot; })
      .sort(function (a, b) { return a.location.localeCompare(b.location) || a.rarity - b.rarity || a.name.localeCompare(b.name); });
    const log = todayLog().n;
    const total = Object.keys(log).reduce(function (n, k) { return n + log[k]; }, 0);
    sh.appendChild(A.el("div", "catch-count", items.length + " here" + (total ? " · caught today: " + total : "")));
    const grid = A.el("div", "sdex-grid catch-grid");
    items.forEach(function (c) {
      const key = c.cat + ":" + c.name, isNew = !A.caught[c.cat].has(c.name), n = log[key] || 0;
      const b = A.el("button", "sdex-pod catch-pod done"); b.type = "button"; b.dataset.key = key;
      b.setAttribute("aria-label", "Caught a " + c.name + (isNew ? " (new)" : "") + (n ? ", " + n + " today" : ""));
      const pic = A.el("span", "sdex-pic catch-pic r" + Math.max(1, Math.min(4, c.rarity || 1)));
      const art = A.artUrl(c);
      if (art) { const im = A.el("img"); im.src = art; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; pic.appendChild(im); }
      else pic.appendChild(A.icon(window.PP_ICONS[c.location] ? c.location : c.cat));
      if (isNew) pic.appendChild(A.el("span", "catch-new", "NEW"));
      if (n) pic.appendChild(A.el("span", "catch-n", "×" + n));
      b.appendChild(pic);
      b.appendChild(A.el("span", "sdex-name", c.name));
      b.addEventListener("click", function () { logCatch(c, false, b); });
      A.onHold(b, function () { logCatch(c, true, b); });
      grid.appendChild(b);
    });
    sh.appendChild(grid);
    if (!items.length) sh.appendChild(A.el("p", "empty", "Nothing to catch here right now."));
    sh.scrollTop = top;
  }

  function fab() {
    const b = A.el("button", "catch-fab"); b.type = "button"; b.id = "catch-fab";
    b.setAttribute("aria-label", "Catching: log what you caught");
    const im = A.el("img"); im.src = "icons/nav-catch.png"; im.alt = ""; b.appendChild(im);
    b.addEventListener("click", function () { if (open) close(); else show(); });
    document.body.appendChild(b);
  }

  function start() {
    A = window.PPApp;
    if (!A) return;
    fab();
    document.addEventListener("keydown", function (e) { if (open && e.key === "Escape") close(); });
  }
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
  window.PPCatching = { open: show, close: close };
})();
