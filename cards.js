// Inspo Cards (in Furniture), the Craft list, and Best craft (in the Dough maker).
// A card teaches a piece to craft. Owned cards: settings.fcard (1 owned, 0 unticked); crafted: settings.fcraft {slug: 1}.
// Craft list: settings.craft {slug: how many}; what you have of each material: settings.mhave {name: n}.
(function () {
  "use strict";
  let A = null, D = null, FP = null;
  let CARDS = [], BYC = {};
  let cgroup = "source", sheetOpen = false;
  const $ = function (id) { return document.getElementById(id); };
  const STORE_CG = "pp.cardgroup.v1", STORE_BC = "pp.bestcraft.v1";
  const RNAME = { grey: "Grey", blue: "Blue", purple: "Purple", gold: "Gold" };
  function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function keep(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } }
  function bag(k) { if (!A.settings[k] || typeof A.settings[k] !== "object") A.settings[k] = {}; return A.settings[k]; }
  function save() { A.saveSettings(); if (FP) FP.render(); renderBar(); if (sheetOpen) renderSheet(); if (bcVisible()) renderBest(); }

  // ---------- cards ----------
  function parseCraft(s) {
    return (s || "").split(/,\s*/).map(function (x) { const m = /^(.+?) x(\d+)$/.exec(x.trim()); return m ? [m[1], parseInt(m[2], 10)] : null; }).filter(Boolean);
  }
  function source(slug) { return D.cards[slug] || null; }
  function isDefault(slug) { const s = source(slug); return !!s && s[0] === "Available by Default"; }
  function learned(slug) { const f = A.settings.fcard || {}; return f[slug] === 1 || (f[slug] !== 0 && isDefault(slug)); }
  function setLearned(slug, on) { bag("fcard")[slug] = on ? 1 : 0; }
  function owned(c) { return c.gift ? false : FP.owned(c.slug); }
  function build() {
    CARDS = FP.pieces().filter(function (p) { return p.craft; }).map(function (p) {
      return { slug: p.slug, name: p.name, kind: p.kind, sub: p.sub, set: p.set, sell: p.sell, craft: p.craft, pic: p.pic, mats: parseCraft(p.craft) };
    });
    D.gifts.forEach(function (g) { CARDS.push({ slug: g[0], name: g[1], kind: "gifts", sub: "Gift", set: null, sell: g[4], craft: g[3], pic: 0, gift: true, rarity: g[2], mats: parseCraft(g[3]) }); });
    CARDS.forEach(function (c) { BYC[c.slug] = c; });
  }
  function rarityOf(c) { if (c.rarity) return c.rarity; const w = D.pieces && D.pieces[c.slug]; return w && w[0] || null; }
  function sellOf(c) { const w = D.pieces && D.pieces[c.slug]; return w && w[1] != null ? w[1] : c.sell; }
  function buyOf(c) { const w = D.pieces && D.pieces[c.slug]; return w && w[2] ? w[2] : null; }   // [amount, currency, shop]

  // ---------- materials ----------
  let MATR = null;
  function matRarityFromOmnidex(name) {
    if (!MATR) {
      MATR = {};
      const G = ["grey", "blue", "purple", "gold"], P = window.PP_DATA.plants || {};
      Object.keys(P).forEach(function (k) { if (!Array.isArray(P[k])) return; P[k].forEach(function (row) { if (Array.isArray(row) && Array.isArray(row[1])) row[1].forEach(function (v) { if (Array.isArray(v) && v[0] != null && MATR[v[1]] == null) MATR[v[1]] = G[v[0]]; }); }); });
      ["fish", "bugs", "shore"].forEach(function (k) { (window.PP_DATA[k] || []).forEach(function (r) { const s = r[6]; MATR[r[0]] = s >= 5 ? "gold" : s === 4 ? "purple" : s === 3 ? "blue" : "grey"; }); });
    }
    return MATR[name] || null;
  }
  const FLOWER_SELL = { grey: 2, blue: 12, purple: 48, gold: 240 };
  function matInfo(name) {
    const m = D.mats[name] || [null, null];
    let rarity = m[0] || matRarityFromOmnidex(name), sell = m[1], est = false;
    if (sell == null && name === "Wildgrass") sell = 1;
    // A Plump or Strange crop is the purple-quality crop: what the shop pays for it at that quality
    const pc = /^(Plump|Strange) (.+)$/.exec(name);
    if (sell == null && pc && window.PPSale && window.PPSale.byName(pc[2])) sell = window.PPSale.shopValue(window.PPSale.byName(pc[2]), 3).v;
    // Flowers sell by rarity: grey 2, blue 12, purple 48, gold 240
    if (sell == null && inPlants("flowers", name) && FLOWER_SELL[rarity] != null) sell = FLOWER_SELL[rarity];
    if (sell == null && window.PPSale) {
      const it = window.PPSale.byName(name);
      if (it && window.PPSale.shopValue) sell = window.PPSale.shopValue(it, 1).v;
    }
    return { name: name, rarity: rarity, sell: sell, est: est };
  }
  // Material type for the Craft list: wood, ore, flowers, crops, other; then least rare first.
  const KINDS = ["Wood", "Ore", "Flowers", "Crops", "Other"], RORDER = ["grey", "blue", "purple", "gold"];
  const WOOD = ["Tree Sap", "Flamewood"], ORE = ["Stone", "Quartz"];
  function inPlants(k, name) { return ((window.PP_DATA.plants || {})[k] || []).some(function (row) { return Array.isArray(row) && (row[0] === name || (Array.isArray(row[1]) && row[1].some(function (v) { return Array.isArray(v) && v[1] === name; }))); }); }
  function matKind(name) {
    if (/ Wood$|Timber$|Log$/.test(name) || WOOD.indexOf(name) !== -1) return 0;
    if (/ Ore$/.test(name) || ORE.indexOf(name) !== -1) return 1;
    if (inPlants("flowers", name)) return 2;
    if (inPlants("crops", name)) return 3;
    return 4;
  }
  function rarityRank(r) { const i = RORDER.indexOf(r); return i === -1 ? RORDER.length : i; }
  function rarityChip(r, text) { return A.el("span", "rchip r-" + (r || "none"), text || (r ? RNAME[r] : "Rarity not known yet")); }
  function matsLine(c) {
    const box = A.el("span", "cmats");
    c.mats.forEach(function (m) { const i = matInfo(m[0]); box.appendChild(A.el("span", "cmat r-" + (i.rarity || "none"), m[0] + " ×" + m[1])); });
    return box;
  }

  // ---------- icons ----------
  const SVG = {
    hammer: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-40 12 12)"><rect x="7" y="3.5" width="11" height="6.5" rx="2" fill="#d9a43c"/><rect x="11" y="9" width="3.4" height="12" rx="1.7" fill="#d9a43c"/></g></svg>',
    tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" fill="none" stroke="#4f8a2e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cardTick: '<img src="icons/inspo-card.png" alt=""><svg class="cm-st" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M6.5 12.5l3.5 3.5 7-8" fill="none" stroke="#4f8a2e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cardCross: '<img src="icons/inspo-card.png" alt=""><svg class="cm-st" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M7.5 7.5l9 9M16.5 7.5l-9 9" stroke="#c94a3a" stroke-width="3.4" stroke-linecap="round"/></svg>'
  };
  function icon(kind, cls) { const s = A.el("span", "cico " + (cls || "")); s.innerHTML = SVG[kind]; return s; }
  // The card marker on a furniture tile: owned (green tick) or not (red cross). Tapping it opens the card.
  function marker(slug) {
    if (!BYC[slug]) return null;
    const on = learned(slug);
    const m = A.el("button", "cmark");
    m.type = "button";
    m.innerHTML = SVG[on ? "cardTick" : "cardCross"];
    m.setAttribute("aria-label", "Inspo Card " + (on ? "owned" : "not owned") + " — open the card");
    m.addEventListener("click", function (e) { e.stopPropagation(); openDetail(slug); });
    return m;
  }

  // ---------- owned / crafted ----------
  function crafted(slug) { return !!(A.settings.fcraft && A.settings.fcraft[slug]); }
  // Crafted: also owns the card and ticks the Omnidex (one way); asks before taking it off the Craft list.
  function setCrafted(slug, on) {
    const f = bag("fcraft");
    if (!on) { delete f[slug]; return; }
    f[slug] = 1;
    setLearned(slug, true);
    const L = A.settings.craft || {};
    if (L[slug] && window.confirm(BYC[slug].name + " is on your Craft list. Take it off?")) delete L[slug];
    if (!BYC[slug].gift) FP.markOwned(slug);
  }
  function toggleOwned(c) { if (isDefault(c.slug)) return; setLearned(c.slug, !learned(c.slug)); save(); }
  function toggleCrafted(c) { setCrafted(c.slug, !crafted(c.slug)); save(); }

  // ---------- the Inspo Cards view (drawn into Furniture) ----------
  function pod(c, big) {
    const r = rarityOf(c);
    const p = A.el("span", "ppod wpod g-" + (r || "none") + (big ? " cbig" : ""));
    if (c.pic) {
      const img = A.el("img");
      img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.src = "img/furniture/" + c.slug + ".webp";
      img.addEventListener("error", function () { img.replaceWith(A.icon("furniture")); });
      p.appendChild(img);
    } else p.appendChild(c.gift ? A.el("span", "cgift", "🎁") : A.icon("furniture"));
    return p;
  }
  function priceText(c) {
    const sell = sellOf(c), buy = buyOf(c);
    return (sell != null ? "Sells " + sell.toLocaleString("en") + " Dough" : "Sell price not known yet") +
      (buy ? " · Buy " + buy[0].toLocaleString("en") + " " + buy[1] + " at " + buy[2] : "");
  }
  function sourceText(c) { const s = source(c.slug); return "Card: " + (s ? s[0] + (s[1] ? " · " + s[1] : "") : "where to get it not known yet"); }
  function typeText(c) { const p = FP.piece(c.slug); return [c.sub, p && p.size ? p.size.replace(" by ", "×") : ""].filter(Boolean).join(" · "); }
  function cardTile(c, detailed) {
    const isL = learned(c.slug), isC = crafted(c.slug), wish = FP.wished(c.slug);
    const box = A.el("div", "wpiece ccard" + (isL ? " on" : "") + (detailed ? " cdet" : ""));
    const b = A.el("button", "wbtn");
    b.type = "button";
    b.setAttribute("aria-label", c.name + " card: " + (isL ? "owned" : "not owned") + (isC ? ", crafted" : "") + ". Open details");
    b.appendChild(pod(c));
    b.appendChild(A.el("span", "plant-name", c.name));
    if (detailed) {
      const tt = typeText(c);
      if (tt) b.appendChild(A.el("span", "wsub", tt));
      b.appendChild(matsLine(c));
      b.appendChild(A.el("span", "wsub", priceText(c)));
      b.appendChild(A.el("span", "wsub csrc", sourceText(c)));
    }
    b.addEventListener("click", function () { openDetail(c.slug); });
    box.appendChild(b);
    // the two round icons on the picture's corner: owned (tick), crafted (hammer)
    const icons = A.el("span", "cicons");
    const o = A.el("button", "cicon" + (isL ? " on" : ""));
    o.type = "button"; o.innerHTML = SVG.tick;
    o.setAttribute("aria-pressed", isL ? "true" : "false");
    o.setAttribute("aria-label", c.name + ": card " + (isL ? "owned" : "not owned") + (isDefault(c.slug) ? " (you always have it)" : ""));
    o.addEventListener("click", function (e) { e.stopPropagation(); toggleOwned(c); });
    icons.appendChild(o);
    if (!c.gift) {
      const k = A.el("button", "cicon" + (isC ? " on" : ""));
      k.type = "button"; k.innerHTML = SVG.hammer;
      k.setAttribute("aria-pressed", isC ? "true" : "false");
      k.setAttribute("aria-label", c.name + ": " + (isC ? "crafted" : "not crafted yet"));
      k.addEventListener("click", function (e) { e.stopPropagation(); toggleCrafted(c); });
      icons.appendChild(k);
    }
    box.appendChild(icons);
    const inList = (A.settings.craft || {})[c.slug];
    const add = A.el("button", "cadd" + (inList ? " on" : ""), inList ? "✓ " + inList : "+");
    add.type = "button";
    add.setAttribute("aria-label", inList ? c.name + " is on your Craft list (" + inList + ")" : "Add " + c.name + " to your Craft list");
    add.addEventListener("click", function () { const L = bag("craft"); L[c.slug] = (L[c.slug] || 0) + 1; save(); });
    box.appendChild(add);
    {
      const h = A.el("button", "wheart" + (wish ? " on" : ""), wish ? "♥" : "♡");
      h.type = "button";
      h.setAttribute("aria-label", (wish ? "Remove " : "Add ") + c.name + (wish ? " from" : " to") + " your wishlist");
      h.addEventListener("click", function () { FP.toggleWish(c.slug); });
      box.appendChild(h);
    }
    return box;
  }

  // ---------- the details panel ----------
  let detailSlug = null;
  function closeDetail() { detailSlug = null; const s = $("card-detail"); if (s) s.hidden = true; }
  function openDetail(slug) { detailSlug = slug; renderDetail(); }
  function tickRow(label, on, locked, note, fn) {
    const r = A.el("label", "cd-tick" + (locked ? " locked" : ""));
    const i = document.createElement("input");
    i.type = "checkbox"; i.checked = on; i.disabled = !!locked;
    i.addEventListener("change", fn);
    r.appendChild(i);
    r.appendChild(A.el("span", null, label));
    if (note) r.appendChild(A.el("span", "cd-note", note));
    return r;
  }
  function renderDetail() {
    const c = BYC[detailSlug];
    let sh = $("card-detail");
    if (!c) { if (sh) sh.hidden = true; return; }
    if (!sh) { sh = A.el("div", "craft-sheet card-detail"); sh.id = "card-detail"; sh.setAttribute("role", "dialog"); document.body.appendChild(sh); }
    sh.setAttribute("aria-label", c.name + " card");
    sh.hidden = false;
    sh.replaceChildren();
    const head = A.el("div", "cs-head");
    const h2 = A.el("h2", "cd-title");
    const logo = A.el("img", "cd-logo"); logo.src = "icons/inspo-card.png"; logo.alt = "";
    h2.appendChild(logo); h2.appendChild(document.createTextNode("Inspo Card"));
    head.appendChild(h2);
    const x = A.el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", closeDetail);
    head.appendChild(x);
    sh.appendChild(head);
    const top = A.el("div", "cd-top");
    top.appendChild(pod(c, true));
    const info = A.el("div", "cd-info");
    info.appendChild(A.el("b", "cd-name", c.name));
    const r = rarityOf(c);
    info.appendChild(A.el("span", "cd-line", [r ? RNAME[r] : null, typeText(c)].filter(Boolean).join(" · ")));
    if (c.set && FP.sets()[c.set]) info.appendChild(A.el("span", "cd-line", FP.sets()[c.set][0] + " set · " + FP.setReward(c.set)));
    top.appendChild(info);
    sh.appendChild(top);
    sh.appendChild(tickRow("Card owned", learned(c.slug), isDefault(c.slug), isDefault(c.slug) ? "you always have it" : null,
      function () { setLearned(c.slug, this.checked); save(); }));
    if (!c.gift) sh.appendChild(tickRow("Crafted", crafted(c.slug), false, "also ticks the Omnidex",
      function () { setCrafted(c.slug, this.checked); save(); }));
    sh.appendChild(A.el("h3", "section-title", "Materials"));
    sh.appendChild(matsLine(c));
    sh.appendChild(A.el("p", "cd-line", priceText(c)));
    sh.appendChild(A.el("p", "cd-line", sourceText(c)));
    const btns = A.el("div", "cd-btns");
    const wish = FP.wished(c.slug);
    const w = A.el("button", "btn small light", wish ? "♥ On your wishlist" : "♡ Wishlist"); w.type = "button";
    w.addEventListener("click", function () { FP.toggleWish(c.slug); renderDetail(); });
    const inList = (A.settings.craft || {})[c.slug];
    const add = A.el("button", "btn small light", inList ? "+ Craft list (" + inList + ")" : "+ Craft list"); add.type = "button";
    add.addEventListener("click", function () { const L = bag("craft"); L[c.slug] = (L[c.slug] || 0) + 1; save(); });
    btns.appendChild(w); btns.appendChild(add);
    sh.appendChild(btns);
  }

  function passes(c, show, q) {
    if (show === "not" && learned(c.slug)) return false;
    if (show === "owned" && !learned(c.slug)) return false;
    if (show === "wish" && !FP.wished(c.slug)) return false;
    if (show === "notcrafted" && (c.gift || crafted(c.slug))) return false;
    if (q) {
      const s = source(c.slug);
      const hay = (c.name + " " + c.craft + " " + (s ? s.join(" ") : "") + " " + (c.set && FP.sets()[c.set] ? FP.sets()[c.set][0] : "")).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  }
  function group(title, items, show, q) {
    const vis = items.filter(function (c) { return passes(c, show, q); });
    if (!vis.length) return null;
    const open = FP.isDetailed("cards", title);
    const box = A.el("section", "plant-group wgroup");
    box.dataset.gkey = "cards:" + title.replace(/"/g, "");
    box.appendChild(FP.groupHead("cards", title, items.filter(function (c) { return learned(c.slug); }).length + "/" + items.length, open));
    const grid = A.el("div", "plant-grid wgrid" + (open ? " wdetail" : ""));
    vis.forEach(function (c) { grid.appendChild(cardTile(c, open)); });
    box.appendChild(grid);
    return box;
  }
  function render(host, show, q) {
    const seg = $("card-group");
    if (seg) seg.querySelectorAll("button").forEach(function (b) { const on = b.dataset.cg === cgroup; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    const groups = [];
    if (cgroup === "source") {
      const order = D.groups.slice(), by = {};
      CARDS.forEach(function (c) { const s = source(c.slug); const k = s ? s[0] : (c.gift ? "Gifts" : "Where to get it: not known yet"); (by[k] = by[k] || []).push(c); if (order.indexOf(k) < 0) order.push(k); });
      order.forEach(function (k) { if (by[k]) groups.push([k, by[k]]); });
    } else if (cgroup === "set") {
      const sets = FP.sets();
      Object.keys(sets).forEach(function (s) { const items = CARDS.filter(function (c) { return c.set === s; }); if (items.length) groups.push([sets[s][0], items]); });
      groups.push(["Not in a set", CARDS.filter(function (c) { return !c.set || !sets[c.set]; })]);
    } else {
      FP.types().concat([{ key: "gifts", title: "Gifts" }]).forEach(function (t) { const items = CARDS.filter(function (c) { return c.kind === t.key; }); if (items.length) groups.push([t.title, items]); });
    }
    groups.forEach(function (g) { const s = group(g[0], g[1], show, q); if (s) host.appendChild(s); });
    if (!host.children.length) host.appendChild(A.el("p", "empty", show === "wish" ? "Your wishlist is empty." : "Nothing matches."));
    if (detailSlug) renderDetail();
  }
  function counts() { return { learned: CARDS.filter(function (c) { return learned(c.slug); }).length, total: CARDS.length, ready: ready().length }; }
  // Ready to craft: you own the card and haven't ticked Crafted (gifts can be crafted again and again, so they don't count).
  function ready() { return CARDS.filter(function (c) { return !c.gift && learned(c.slug) && !crafted(c.slug); }).map(function (c) { return c.slug; }); }
  function missing(groups) { return CARDS.filter(function (c) { const s = source(c.slug); return !learned(c.slug) && (!groups || (s && groups.indexOf(s[0]) !== -1)); }).length; }

  // ---------- the Craft list ----------
  function list() { return A.settings.craft || {}; }
  function listSlugs() { return Object.keys(list()).filter(function (s) { return BYC[s] && list()[s] > 0; }); }
  function totals() {
    const t = {}, order = [];
    listSlugs().forEach(function (s) { const n = list()[s]; BYC[s].mats.forEach(function (m) { if (t[m[0]] == null) { t[m[0]] = 0; order.push(m[0]); } t[m[0]] += m[1] * n; }); });
    return order.map(function (k) { return [k, t[k]]; });
  }
  function renderBar() {
    let bar = $("craft-bar");
    const n = listSlugs().reduce(function (a, s) { return a + list()[s]; }, 0);
    const onFurn = !$("view-furniture").hidden;
    if (!bar) {
      bar = A.el("button", "craft-bar");
      bar.id = "craft-bar"; bar.type = "button";
      bar.addEventListener("click", function () { openSheet(); });
      document.body.appendChild(bar);
    }
    bar.textContent = "🛠 Craft list · " + n + (n === 1 ? " piece" : " pieces") + " ›";
    bar.hidden = !n || !onFurn || sheetOpen;
  }
  function openSheet() { sheetOpen = true; renderSheet(); renderBar(); }
  function closeSheet() { sheetOpen = false; const s = $("craft-sheet"); if (s) s.hidden = true; renderBar(); }
  function stepper(val, onSet, label) {
    const w = A.el("div", "stepper small");
    const m = A.el("button", null, "−"); m.type = "button"; m.setAttribute("aria-label", "One less " + label);
    const i = document.createElement("input"); i.type = "number"; i.min = "0"; i.inputMode = "numeric"; i.value = val; i.setAttribute("aria-label", label);
    const p = A.el("button", null, "+"); p.type = "button"; p.setAttribute("aria-label", "One more " + label);
    m.addEventListener("click", function () { onSet(Math.max(0, (parseInt(i.value, 10) || 0) - 1)); });
    p.addEventListener("click", function () { onSet((parseInt(i.value, 10) || 0) + 1); });
    i.addEventListener("change", function () { onSet(Math.max(0, parseInt(i.value, 10) || 0)); });
    w.appendChild(m); w.appendChild(i); w.appendChild(p);
    return w;
  }
  function renderSheet() {
    let sh = $("craft-sheet");
    if (!sh) { sh = A.el("div", "craft-sheet"); sh.id = "craft-sheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Craft list"); document.body.appendChild(sh); }
    sh.hidden = false;
    sh.replaceChildren();
    const head = A.el("div", "cs-head");
    head.appendChild(A.el("h2", null, "🛠 Craft list"));
    const x = A.el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close the Craft list");
    x.addEventListener("click", closeSheet);
    head.appendChild(x);
    sh.appendChild(head);
    const slugs = listSlugs();
    if (!slugs.length) { sh.appendChild(A.el("p", "empty", "Nothing on your list. Tap + on a card to add it.")); return; }
    const ul = A.el("ul", "cs-list");
    let value = 0, valueUnknown = 0;
    slugs.forEach(function (s) {
      const c = BYC[s], n = list()[s];
      const li = A.el("li", "cs-item");
      const nm = A.el("span", "cs-name");
      nm.appendChild(A.el("b", null, c.name));
      nm.appendChild(matsLine(c));
      li.appendChild(nm);
      li.appendChild(stepper(n, function (v) { if (v) list()[s] = v; else delete bag("craft")[s]; save(); }, c.name));
      ul.appendChild(li);
      const sell = sellOf(c);
      if (sell != null) value += sell * n; else valueUnknown++;
    });
    sh.appendChild(ul);
    sh.appendChild(A.el("h3", "section-title", "Materials you need"));
    const have = bag("mhave");
    const tl = A.el("ul", "cs-mats");
    let lastKind = -1;
    totals().map(function (t) { return { t: t, k: matKind(t[0]), r: rarityRank(matInfo(t[0]).rarity) }; })
      .sort(function (a, b) { return a.k - b.k || a.r - b.r || a.t[0].localeCompare(b.t[0]); })
      .forEach(function (x) {
      const t = x.t, info = matInfo(t[0]);
      if (x.k !== lastKind) { lastKind = x.k; tl.appendChild(A.el("li", "cs-kind", KINDS[x.k])); }
      const li = A.el("li", "cs-mat");
      li.appendChild(rarityChip(info.rarity, " "));
      const nm = A.el("span", "cs-mname");
      nm.appendChild(A.el("b", null, t[0] + " ×" + t[1]));
      const h = have[t[0]];
      if (h != null) nm.appendChild(A.el("span", "cs-togo" + (h >= t[1] ? " ok" : ""), h >= t[1] ? "you have enough" : (t[1] - h) + " to go"));
      li.appendChild(nm);
      if (h != null && h < t[1] && A.tradeButton) li.appendChild(A.tradeButton(t[0]));
      const lab = A.el("label", "cs-have");
      lab.appendChild(document.createTextNode("Have "));
      const i = document.createElement("input"); i.type = "number"; i.min = "0"; i.inputMode = "numeric"; i.value = h != null ? h : "";
      i.setAttribute("aria-label", "How many " + t[0] + " you have");
      i.addEventListener("change", function () { const v = parseInt(i.value, 10); if (isNaN(v)) delete have[t[0]]; else have[t[0]] = Math.max(0, v); save(); });
      lab.appendChild(i);
      li.appendChild(lab);
      tl.appendChild(li);
    });
    sh.appendChild(tl);
    sh.appendChild(A.el("p", "cs-value", "All of it sells for " + value.toLocaleString("en") + " Dough" + (valueUnknown ? " (+ " + valueUnknown + " with no known price)" : "")));
    const clr = A.el("button", "btn small light", "Clear the list"); clr.type = "button";
    clr.addEventListener("click", function () { if (window.confirm("Clear your Craft list?")) { A.settings.craft = {}; save(); } });
    sh.appendChild(clr);
  }
  function openList(slugs) {
    const L = bag("craft");
    slugs.forEach(function (s) { if (!L[s]) L[s] = 1; });
    A.saveSettings();
    FP.open("cards");
    openSheet();
  }
  // Marking a piece owned: ask before taking it off the Craft list.
  function onOwned(slug) {
    const L = A.settings.craft || {};
    if (L[slug] && window.confirm((FP.piece(slug) || {}).name + " is on your Craft list. Take it off?")) delete L[slug];
  }

  // ---------- Best craft (Dough maker) ----------
  const bc = Object.assign({ mat: "", n: 10, np: false, ng: false }, load(STORE_BC, {}));
  function bcVisible() { const v = $("craft-view"); return v && !v.hidden && !$("view-dough").hidden; }
  function allMats() { const s = {}; CARDS.forEach(function (c) { c.mats.forEach(function (m) { s[m[0]] = 1; }); }); return Object.keys(s).sort(); }
  function rankFor(pool, mat, n) {
    const out = [];
    pool.forEach(function (c) {
      const mine = c.mats.filter(function (m) { return m[0] === mat; })[0];
      if (!mine) return;
      const others = c.mats.filter(function (m) { return m[0] !== mat; }).map(function (m) { return [m, matInfo(m[0])]; });
      if (bc.np && others.some(function (o) { return o[1].rarity === "purple"; })) return;
      if (bc.ng && others.some(function (o) { return o[1].rarity === "gold"; })) return;
      const sell = sellOf(c);
      const raw = matInfo(mat).sell || 0;
      const crafts = Math.floor(n / mine[1]), left = n - crafts * mine[1];
      let otherVal = 0; const unknown = [];
      others.forEach(function (o) { if (o[1].sell == null) unknown.push(o[0][0]); else otherVal += o[1].sell * o[0][1]; });
      out.push({ c: c, crafts: crafts, per: mine[1], left: left, sell: sell, otherVal: otherVal, unknown: unknown, others: others,
        total: sell == null || !crafts ? null : crafts * (sell - otherVal) + left * raw });
    });
    return out.sort(function (a, b) { if (a.total == null) return 1; if (b.total == null) return -1; return b.total - a.total; });
  }
  function renderBest() {
    const host = $("bc-list");
    if (!host) return;
    host.replaceChildren();
    $("bc-np").checked = bc.np; $("bc-ng").checked = bc.ng;
    const mat = allMats().filter(function (m) { return m.toLowerCase() === (bc.mat || "").toLowerCase(); })[0];
    if (!mat) { host.appendChild(A.el("p", "empty", bc.mat ? "No card uses that material." : "Pick a material to see what to craft with it.")); return; }
    const info = matInfo(mat), n = bc.n;
    const top = A.el("p", "bc-mat");
    top.appendChild(rarityChip(info.rarity));
    top.appendChild(document.createTextNode(" " + mat + (info.sell != null ? " sells for " + info.sell + " Dough each" + (info.est ? " (about)" : "") : " — sell price not known")));
    host.appendChild(top);
    const learnedPool = CARDS.filter(function (c) { return learned(c.slug); }), unlearnedPool = CARDS.filter(function (c) { return !learned(c.slug); });
    const rows = rankFor(learnedPool, mat, n);
    const raw = info.sell != null ? n * info.sell : null;
    const best = rows.filter(function (r) { return r.total != null; })[0];
    const better = rankFor(unlearnedPool, mat, n).filter(function (r) { return r.total != null; })[0];
    if (better && (!best || better.total > best.total) && (raw == null || better.total > raw))
      host.appendChild(A.el("p", "better-learn", "★ Better once learned: " + better.c.name + " — " + better.total.toLocaleString("en") + " Dough in all"));
    const ul = A.el("ul", "sale-list");
    const items = rows.map(function (r) { return { r: r, total: r.total }; });
    if (raw != null) items.push({ raw: true, total: raw });
    items.sort(function (a, b) { if (a.total == null) return 1; if (b.total == null) return -1; return b.total - a.total || (a.raw ? -1 : 1); });
    let rank = 0;
    items.forEach(function (x) {
      const li = A.el("li", "bc-row" + (x.total != null && rank === 0 ? " best" : ""));
      if (x.raw) {
        li.appendChild(A.el("b", null, (x.total != null ? "#" + (++rank) + " · " : "") + "Sell all " + n + " " + mat + " raw"));
        li.appendChild(A.el("span", "bc-total", x.total.toLocaleString("en") + " Dough"));
      } else {
        const r = x.r;
        li.appendChild(A.el("b", null, (r.total != null ? "#" + (++rank) + " · " : "") + "Craft " + r.c.name));
        li.appendChild(A.el("span", "bc-total", r.total != null ? r.total.toLocaleString("en") + " Dough" : "—"));
        const d = A.el("span", "bc-line");
        d.textContent = !r.crafts ? "Needs " + r.per + " " + mat + " each — you have " + n + "."
          : r.sell == null ? "Its sell price isn't known yet."
          : r.crafts + " × " + r.sell + " Dough" + (r.per > 1 ? " (" + r.per + " " + mat + " each)" : "") +
            (r.otherVal ? " − " + (r.crafts * r.otherVal) + " for the other materials" : "") +
            (r.left && info.sell ? " + " + r.left + " left over sold for " + (r.left * info.sell) : "") +
            (r.unknown.length ? " (" + r.unknown.join(", ") + ": price not known, not counted)" : "");
        li.appendChild(d);
        if (r.others.length) {
          const o = A.el("span", "cmats");
          r.others.forEach(function (x) { o.appendChild(A.el("span", "cmat r-" + (x[1].rarity || "none"), x[0][0] + " ×" + x[0][1] * Math.max(1, r.crafts))); });
          li.appendChild(o);
        }
      }
      ul.appendChild(li);
    });
    host.appendChild(ul);
    if (!rows.length) host.appendChild(A.el("p", "hint", "None of your learned cards uses " + mat + (bc.np || bc.ng ? " (with the rarities you skip)" : "") + "."));
  }
  function startBest() {
    if (!$("bc-mat")) return;
    const dl = $("bc-mats");
    allMats().forEach(function (m) { dl.appendChild(new Option(m)); });
    $("bc-mat").value = bc.mat;
    $("bc-n").value = bc.n;
    function setN(v) { bc.n = Math.max(1, Math.min(9999, v || 1)); $("bc-n").value = bc.n; keep(STORE_BC, bc); renderBest(); }
    $("bc-mat").addEventListener("input", function () {
      bc.mat = this.value.trim();
      const h = (A.settings.mhave || {})[bc.mat];
      if (h) setN(h); else { keep(STORE_BC, bc); renderBest(); }
    });
    $("bc-n").addEventListener("change", function () { setN(parseInt(this.value, 10)); });
    $("bc-minus").addEventListener("click", function () { setN(bc.n - 1); });
    $("bc-plus").addEventListener("click", function () { setN(bc.n + 1); });
    $("bc-np").addEventListener("change", function () { bc.np = this.checked; keep(STORE_BC, bc); renderBest(); });
    $("bc-ng").addEventListener("change", function () { bc.ng = this.checked; keep(STORE_BC, bc); renderBest(); });
  }

  function start() {
    A = window.PPApp; D = window.PP_DATA && window.PP_DATA.inspo; FP = window.PPFurniture;
    if (!D || !FP) return;
    cgroup = load(STORE_CG, "source");
    build();
    document.querySelectorAll("#card-group button").forEach(function (b) {
      b.addEventListener("click", function () { cgroup = b.dataset.cg; keep(STORE_CG, cgroup); FP.render(); });
    });
    startBest();
    A.onChange(function () { renderBar(); if (bcVisible()) renderBest(); });
    document.addEventListener("click", function (e) { if (e.target.closest(".tabbar, [data-view], .catbar button")) setTimeout(renderBar, 0); });
    document.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; if (detailSlug) closeDetail(); else if (sheetOpen) closeSheet(); });
    document.addEventListener("click", function (e) { if (e.target.closest(".tabbar button, button[data-view], [data-go], .catbar button, #furn-mode button, #card-group button")) closeDetail(); });
    renderBar();
  }
  window.PPInspo = { matInfo: matInfo, render: render, counts: counts, ready: ready, missing: missing, openList: openList, onOwned: onOwned,
    renderBest: renderBest, renderBar: renderBar, learned: learned, crafted: crafted, matInfo: matInfo, marker: marker, openDetail: openDetail,
    detailLines: function (slug) { const c = BYC[slug]; return c ? { mats: matsLine(c), source: sourceText(c) } : null; } };
  function ready2() { if (window.PPApp && window.PPFurniture && window.PPFurniture.pieces) start(); }
  if (window.PPApp) setTimeout(ready2, 0); else document.addEventListener("ppapp-ready", function () { setTimeout(ready2, 0); });
})();
