// Catching: from any screen, the round bubble bottom left (Catch tab) opens the pictures of what you can catch right now.
// Tap a picture = you caught one: +1 in the Cook basket (Saltwater Fish, Crab…, at its star colour), +1 in the
// Craft toolbox when it's a material (Ground Beetle, Mosquitofish), ticked in the Omnidex if it's new.
// The basket colour is the species' own (its rarity); quality (diamonds, Radiant) is per catch: hold a picture to
// pick it, and it becomes the Omnidex best quality when it beats it. Every tap buzzes, pops and can be undone.
(function () {
  "use strict";
  const STORE = "pp.catching.v1";   // { cat, spot, where, view: "pics" | "list" }
  // Starsea voyage: st.voyage, this sheet's own switch (v254: the only one; Home and Plan my day don't depend on it).
  const STORE_LOG = "pp.catchlog.v1"; // { day, n: { "fish:Bay Salmon": 3 } } — today's catches (server day)
  let A = null;
  const $ = function (id) { return document.getElementById(id); };
  function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } }
  const st = Object.assign({ cat: "all", spot: "", where: "home" }, load(STORE, {}));
  let open = false;
  function voyage() { return !!st.voyage; }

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
  function tierOf(c) { return Math.max(0, Math.min(3, (c.rarity || 1) - 1)); }
  const QN = ["", "1 diamond", "2 diamonds", "3 diamonds", "Radiant"];
  function isMat(c) { return !!(window.PPInspo && window.PPInspo.isMat && window.PPInspo.isMat(c.name)); }

  // What you could catch now: this season, and (except on islets, which keep their own) this hour and weather.
  function list() {
    const season = A.realSeason(), time = A.autoTime(), weather = A.nowWeather();
    let items = [];
    ["fish", "bugs", "shore"].forEach(function (k) { if (st.cat === "all" || st.cat === k) items = items.concat(A.listed(k)); });
    return items.filter(function (c) {
      if (c.unknown) return false;
      if (c.seasons.indexOf("all") === -1 && c.seasons.indexOf(season) === -1) return false;
      if (!A.isIslet(c) && !((c.time === "all" || c.time === time) && (c.weather === "any" || c.weather === weather))) return false;
      // Hexia / Taffeh: everywhere-creatures plus that galaxy's own; Both: the two galaxies.
      // Starsea voyage adds the islets: that galaxy's islets (H83 Hexia, T31 Taffeh) and the shared ones (seasonal…).
      const g = st.where;
      if (A.isIslet(c)) {
        if (!voyage()) return false;
        if (c.where === "islet-h83") return g !== "taffeh";
        if (c.where === "islet-t31") return g !== "hexia";
        return true;
      }
      if (g === "hexia" || g === "taffeh") return c.where === "all" || c.where === g;
      return true;
    });
  }

  // q: the quality picked by holding (1-3 diamonds, 4 Radiant), or 0 for a plain tap.
  function logCatch(c, q, node) {
    const kind = basketKind(c), t = tierOf(c), mat = isMat(c);
    const set = A.caught[c.cat], wasNew = !set.has(c.name), key = c.cat + ":" + c.name;
    const oldQ = A.quality[key];
    const before = kind ? A.basketGet(kind) : null;
    if (kind) { const a = Array.isArray(before) ? before.slice() : [0, 0, 0, 0, 0]; a[t]++; A.basketSet(kind, a); }
    if (mat) window.PPInspo.addHave(c.name, 1);
    if (wasNew) set.add(c.name);
    const better = q && (!oldQ || q > oldQ);
    if (better) A.setQualityQuiet(c, q);
    bump(key, 1);
    A.saveCaught(); A.renderAll();
    render();
    const bits = [];
    if (kind) bits.push(kind + " +1 (" + COL[t] + ")");
    if (mat) bits.push("toolbox +1");
    if (wasNew) bits.push("new in Omnidex ✓");
    if (better && !wasNew) bits.push("best quality ↑");
    if (!bits.length) bits.push("logged (bugs don't go in the basket)");
    A.feedback({ text: c.name + (q ? " (" + QN[q] + ")" : "") + ": " + bits.join(" · "), strong: wasNew || better, undo: function () {
      if (kind) A.basketSet(kind, before === "some" ? "some" : before);
      if (mat) window.PPInspo.addHave(c.name, -1);
      if (wasNew) set.delete(c.name);
      if (better) A.setQualityQuiet(c, oldQ || 0);
      bump(key, -1);
      A.saveCaught(); A.renderAll(); render();
    } });
    const again = sheet().querySelector('[data-key="' + CSS.escape(key) + '"]');
    A.pop(again || node);
  }

  // Hold a picture: which quality was it? Four buttons drawn like the game (diamonds, Radiant).
  function pickQuality(c, node) {
    const old = $("catch-q"); if (old) old.remove();
    const box = A.el("div", "catch-q"); box.id = "catch-q"; box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Quality of the " + c.name + " you caught");
    box.appendChild(A.el("div", "catch-q-t", c.name + ": which quality?"));
    const row = A.el("div", "qpick-row");
    [1, 2, 3, 4].forEach(function (q) {
      const b = A.el("button", "qpick-btn"); b.type = "button"; b.setAttribute("aria-label", QN[q]);
      b.appendChild(A.qualityMarks(c, q));
      if (q === 4) b.appendChild(A.el("span", "qpick-name", "Radiant"));
      b.addEventListener("click", function () { box.remove(); logCatch(c, q, node); });
      row.appendChild(b);
    });
    box.appendChild(row);
    const x = A.el("button", "linkish", "Cancel"); x.type = "button"; x.addEventListener("click", function () { box.remove(); });
    box.appendChild(x);
    sheet().appendChild(box);
    A.pop(node);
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
      if (o[3]) b.appendChild(A.el("span", "gsym " + o[3]));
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
    sh.appendChild(head("catch", close));
    const season = A.realSeason(), time = A.autoTime(), weather = A.nowWeather();
    const cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    sh.appendChild(A.el("p", "hint catch-hint", cap(season) + " · " + cap(time) + " · " + ({ clear: "Clear", rainy: "Rain", snowy: "Snow" }[weather]) +
      ". Tap what you caught: +1 in your basket. Hold it to pick its quality (diamonds or Radiant)."));

    sh.appendChild(chipRow("What", [["all", "All", "sparkle"], ["fish", "Fish", "fish"], ["bugs", "Bugs", "bugs"], ["shore", "Shore", "shore"]], st.cat, function (v) { st.spot = ""; setSt("cat", v); }));
    if (["hexia", "taffeh", "both"].indexOf(st.where) === -1) st.where = A.settings.galaxy === "taffeh" ? "taffeh" : "hexia";
    const wrow = chipRow("Where", [["hexia", "Hexia", null, "g-hexia"], ["taffeh", "Taffeh", null, "g-taffeh"], ["both", "Both"]], st.where, function (v) { st.spot = ""; setSt("where", v); });
    // Starsea voyage: an on/off switch with the anchor, adds the islets' creatures.
    const vy = A.el("button", "catch-chip catch-voyage" + (voyage() ? " on" : "")); vy.type = "button";
    vy.setAttribute("role", "switch"); vy.setAttribute("aria-checked", voyage() ? "true" : "false");
    const an = A.el("img"); an.src = "icons/cur-anchor.webp"; an.alt = ""; vy.appendChild(an);
    vy.appendChild(document.createTextNode("Starsea voyage"));
    vy.appendChild(A.el("span", "catch-sw"));
    vy.addEventListener("click", function () {
      st.spot = ""; setSt("voyage", !voyage());
    });
    sh.appendChild(wrow);
    sh.appendChild(vy);
    const all = list();
    // Fish spots are just Saltwater / Freshwater: River fish also bite in lakes and below waterfalls.
    const SPOT_ICON = { Saltwater: "Coastal Waters", Freshwater: "Lowland Lake" };
    function spotOf(c) { return c.cat !== "fish" ? c.location : c.location === "Coastal Waters" ? "Saltwater" : "Freshwater"; }
    const spots = [];
    all.forEach(function (c) { const s = spotOf(c); if (spots.indexOf(s) === -1) spots.push(s); });
    spots.sort();
    if (st.spot && spots.indexOf(st.spot) === -1) st.spot = "";
    if (spots.length > 1) sh.appendChild(chipRow("Spot", [["", "All spots"]].concat(spots.map(function (s) { const ic = SPOT_ICON[s] || s; return [s, s, window.PP_ICONS[ic] ? ic : null]; })), st.spot, function (v) { setSt("spot", v); }));

    const items = all.filter(function (c) { return !st.spot || spotOf(c) === st.spot; })
      .sort(function (a, b) { return a.rarity - b.rarity || a.name.localeCompare(b.name); });
    const log = todayLog().n;
    const total = Object.keys(log).reduce(function (n, k) { return n + log[k]; }, 0);
    const asList = st.view === "list";
    const bar = A.el("div", "catch-bar");
    bar.appendChild(A.el("div", "catch-count", items.length + " here" + (total ? " · caught today: " + total : "")));
    const vw = A.el("div", "seg catch-view"); vw.setAttribute("role", "group"); vw.setAttribute("aria-label", "Show as");
    [["pics", "Pictures"], ["list", "List"]].forEach(function (o) {
      const on = (o[0] === "list") === asList;
      const b = A.el("button", on ? "active" : "", o[1]); b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
      b.addEventListener("click", function () { if (!on) setSt("view", o[0]); });
      vw.appendChild(b);
    });
    bar.appendChild(vw);
    sh.appendChild(bar);
    const grid = A.el("div", asList ? "catch-list" : "sdex-grid catch-grid");
    const cap2 = function (x) { return x.charAt(0).toUpperCase() + x.slice(1); };
    items.forEach(function (c) {
      const key = c.cat + ":" + c.name, isNew = !A.caught[c.cat].has(c.name), n = log[key] || 0;
      const b = A.el("button", "sdex-pod catch-pod done" + (asList ? " catch-row" : "")); b.type = "button"; b.dataset.key = key;
      b.setAttribute("aria-label", "Caught a " + c.name + (isNew ? " (new)" : "") + (n ? ", " + n + " today" : ""));
      const pic = A.el("span", "sdex-pic catch-pic r" + Math.max(1, Math.min(4, c.rarity || 1)));
      // Not caught yet: the habitat's icon instead of the picture (no spoilers), like the Omnidex.
      const art = isNew && window.PP_ICONS[c.location] ? null : A.artUrl(c);
      if (!art) pic.classList.add("spot");
      if (art) { const im = A.el("img"); im.src = art; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; pic.appendChild(im); }
      else pic.appendChild(A.icon(window.PP_ICONS[c.location] ? c.location : c.cat));
      if (isNew) pic.appendChild(A.el("span", "catch-new", "NEW"));
      if (n) pic.appendChild(A.el("span", "catch-n", "×" + n));
      b.appendChild(pic);
      if (asList) {
        // List: name, then where and when (spot · time · seasons · weather), like the Omnidex rows.
        const txt = A.el("span", "catch-row-txt");
        txt.appendChild(A.el("span", "sdex-name", c.name));
        const when = [c.location, c.time === "all" ? "All day" : cap2(c.time),
          c.seasons.indexOf("all") !== -1 ? "All year" : c.seasons.map(cap2).join(", "),
          c.weather && c.weather !== "any" ? cap2(c.weather) : ""].filter(Boolean).join(" · ");
        txt.appendChild(A.el("span", "catch-row-sub", when));
        b.appendChild(txt);
      } else b.appendChild(A.el("span", "sdex-name", c.name));
      b.addEventListener("click", function () { logCatch(c, 0, b); });
      A.onHold(b, function () { pickQuality(c, b); });
      grid.appendChild(b);
    });
    sh.appendChild(grid);
    if (!items.length) sh.appendChild(A.el("p", "empty", "Nothing to catch here right now."));
    sh.scrollTop = top;
  }

  // ---------- One bubble, bottom left, for both sheets: Catch | Gather tabs ----------
  // Opens on the tab used last (its picture is on the bubble). "Hide bubble" hides it until the app is
  // next opened; the "Catch & Gather bubble" switch in My planet turns it off for good (settings.bubbles.field).
  const TAB_KEY = "pp.fieldtab.v1";
  const TABS = { catch: { name: "Catch", img: "icons/nav-catch.png" }, gather: { name: "Gather", img: "icons/mat-stone.webp" } };
  let hiddenNow = false;
  function lastTab() { return localStorage.getItem(TAB_KEY) === "gather" && window.PPGather ? "gather" : "catch"; }
  function bubbleOn() { const b = A.settings.bubbles || {}; return b.field !== false; }
  function openTab(t) {
    try { localStorage.setItem(TAB_KEY, t); } catch (e) { /* full */ }
    if (t === "gather" && window.PPGather) { close(); window.PPGather.open(); }
    else { if (window.PPGather) window.PPGather.close(); show(); }
    fab();
  }
  function closeAll() { close(); if (window.PPGather) window.PPGather.close(); }
  // The sheet's top line: the two tabs, Hide bubble, ✕. cur = the tab shown.
  function head(cur, onClose) {
    const hd = A.el("div", "cs-head field-head");
    const seg = A.el("div", "seg field-tabs"); seg.setAttribute("role", "tablist");
    Object.keys(TABS).forEach(function (t) {
      const on = t === cur;
      const b = A.el("button", on ? "active" : ""); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", on ? "true" : "false");
      const im = A.el("img"); im.src = TABS[t].img; im.alt = ""; b.appendChild(im);
      b.appendChild(document.createTextNode(TABS[t].name));
      b.addEventListener("click", function () { if (!on) openTab(t); });
      seg.appendChild(b);
    });
    hd.appendChild(seg);
    const r = A.el("div", "field-head-r");
    r.appendChild(A.smallBtn("Hide bubble", "Hide this bubble until you next open the app", function () { hiddenNow = true; closeAll(); fab(); }, "field-hide"));
    const x = A.el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.addEventListener("click", onClose);
    r.appendChild(x);
    hd.appendChild(r);
    return hd;
  }
  function fab() {
    let b = $("catch-fab");
    if (!b) {
      b = A.el("button", "catch-fab field-fab"); b.type = "button"; b.id = "catch-fab";
      b.appendChild(A.el("img"));
      b.addEventListener("click", function () {
        if (open || (window.PPGather && window.PPGather.isOpen())) closeAll(); else openTab(lastTab());
      });
      document.body.appendChild(b);
    }
    const t = lastTab();
    b.hidden = hiddenNow || !bubbleOn();
    b.setAttribute("aria-label", "Catch and Gather: log what you caught or picked up (opens " + TABS[t].name + ")");
    const im = b.firstChild; if (im.getAttribute("src") !== TABS[t].img) { im.src = TABS[t].img; im.alt = ""; }
    b.classList.toggle("on-gather", t === "gather");
  }

  function start() {
    A = window.PPApp;
    if (!A) return;
    fab();
    const sw = $("set-bub-field");
    if (sw) {
      sw.checked = bubbleOn();
      sw.addEventListener("change", function () {
        if (!A.settings.bubbles || typeof A.settings.bubbles !== "object") A.settings.bubbles = {};
        A.settings.bubbles.field = sw.checked;
        if (sw.checked) hiddenNow = false;
        A.saveSettings();
        fab();
      });
    }
    window.addEventListener("load", fab); // Gather loads after this file: show its picture if it was used last
    if (A.onChange) A.onChange(function () { if (sw) sw.checked = bubbleOn(); fab(); });
    document.addEventListener("keydown", function (e) { if (open && e.key === "Escape") close(); });
  }
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
  window.PPCatching = { open: show, close: close, basketKind: basketKind, head: head, isOpen: function () { return open; } };
})();
