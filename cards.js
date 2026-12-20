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
  function save() { A.saveSettings(); if (FP) FP.render(); renderBar(); if (sheetOpen) renderSheet(); if (bcVisible()) renderBest(); if (craftVisible()) renderCraft(); if (window.PPBubbles) window.PPBubbles.refresh(); }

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
    D.gifts.forEach(function (g) { CARDS.push({ slug: g[0], name: g[1], kind: "gifts", sub: "Gift", set: null, sell: g[4], craft: g[3], pic: g[5] ? 1 : 0, gift: true, rarity: g[2], mats: parseCraft(g[3]) }); });
    CARDS.forEach(function (c) { BYC[c.slug] = c; });
  }
  function rarityOf(c) { if (c.rarity) return c.rarity; const w = D.pieces && D.pieces[c.slug]; return w && w[0] || null; }
  function sellOf(c) { const t = (A.settings.realSell || {})[c.slug]; if (t != null) return t; const w = D.pieces && D.pieces[c.slug]; return w && w[1] != null ? w[1] : c.sell; }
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
  const WOOD = ["Tree Sap", "Flamewood"], ORE = ["Stone", "Unidentified Stone", "Quartz"];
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
      bar.addEventListener("click", function () { openCraft("want"); });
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
    openCraft("want");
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
    if (!$("bc-src")) return renderBestItem();
    $("bc-tb-view").hidden = bcSrc !== "toolbox";
    $("bc-item-view").hidden = bcSrc !== "item";
    document.querySelectorAll("#bc-src button").forEach(function (b) { const on = b.dataset.src === bcSrc; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    if (bcSrc === "toolbox") { if (bcVisible()) renderBestTB(); return; }
    renderBestItem();
  }
  function renderBestItem() {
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

  // ---------- The toolbox: what you have of each material ----------
  // Flowers are settings.fpicked, picked flowers (shared with Dye; stems for breeding are settings.bstock, apart); crops are the Cook basket (a Plump or Strange crop
  // is its purple colour, a plain one its grey + blue); the rest is settings.mhave ({ name: n }, null = there, not counted).
  function isFlower(name) { return inPlants("flowers", name); }
  function cropOf(name) {
    const m = /^(Plump|Strange) (.+)$/.exec(name);
    if (m && inPlants("crops", m[2])) return { k: m[2], tiers: [2] };
    if (inPlants("crops", name)) return { k: name, tiers: [0, 1] };
    return null;
  }
  // A number, Infinity (there, not counted) or null (not in the toolbox).
  function haveOf(name) {
    if (isFlower(name)) { const n = (A.settings.fpicked || {})[name]; return n > 0 ? n : null; }
    const cp = cropOf(name);
    if (cp) {
      const a = A.basketGet(cp.k);
      if (a == null) return null;
      if (a === "some") return cp.tiers[0] === 0 ? Infinity : null;
      const n = cp.tiers.reduce(function (x, t) { return x + a[t]; }, 0);
      return n > 0 ? n : null;
    }
    const m = A.settings.mhave || {};
    if (!Object.prototype.hasOwnProperty.call(m, name)) return null;
    return m[name] == null ? Infinity : m[name] > 0 ? m[name] : null;
  }
  // Add (d > 0) or take (d < 0) some; an uncounted one never runs out.
  function changeHave(name, d) {
    if (!d || (d < 0 && haveOf(name) === Infinity)) return;
    if (isFlower(name)) { const st = bag("fpicked"); const v = Math.max(0, (st[name] || 0) + d); if (v) st[name] = v; else delete st[name]; return; }
    const cp = cropOf(name);
    if (cp) {
      let a = A.basketGet(cp.k);
      if (a == null || a === "some") a = [0, 0, 0, 0, 0];
      if (d > 0) a[cp.tiers[0]] += d;
      else { let left = -d; cp.tiers.forEach(function (t) { const x = Math.min(a[t], left); a[t] -= x; left -= x; }); }
      A.basketSet(cp.k, a.some(function (x) { return x > 0; }) ? a : null);
      return;
    }
    const m = bag("mhave"); const v = Math.max(0, (m[name] || 0) + d); if (v) m[name] = v; else delete m[name];
  }
  function removeHave(name) {
    if (isFlower(name)) { delete bag("fpicked")[name]; return; }
    const cp = cropOf(name);
    if (cp) {
      const a = A.basketGet(cp.k);
      if (a == null) return;
      if (a === "some") { A.basketSet(cp.k, null); return; }
      cp.tiers.forEach(function (t) { a[t] = 0; });
      A.basketSet(cp.k, a.some(function (x) { return x > 0; }) ? a : null);
      return;
    }
    delete bag("mhave")[name];
  }
  function setCount(name, n) {
    const cur = haveOf(name);
    if (cur === Infinity) removeHave(name);
    changeHave(name, n - (cur == null || cur === Infinity ? 0 : cur));
  }
  // Ticked: there, how many not set (a flower or a purple crop starts at 1: those always count).
  function addSome(name) {
    const cp = cropOf(name);
    if (isFlower(name) || (cp && cp.tiers[0] !== 0)) changeHave(name, 1);
    else if (cp) A.basketSet(cp.k, A.basketGet(cp.k) || "some");
    else bag("mhave")[name] = null;
  }
  function knownCards() { return CARDS.filter(function (c) { return learned(c.slug); }); }
  function usedMats() { const u = {}; knownCards().forEach(function (c) { c.mats.forEach(function (m) { u[m[0]] = 1; }); }); return Object.keys(u); }
  // Every material in the game (known cards or not), so you can log one before you learn a card that needs it
  function allMats() { const u = {}; Object.keys(D.mats || {}).forEach(function (m) { u[m] = 1; }); CARDS.forEach(function (c) { c.mats.forEach(function (m) { u[m[0]] = 1; }); }); return Object.keys(u); }

  // Share the toolbox out over a list of [{ slug, c }], top first.
  function allocC(list) {
    const pool = {}, need = {}, rows = [];
    usedMats().forEach(function (m) { const h = haveOf(m); if (h != null) pool[m] = h; });
    list.forEach(function (w) {
      const c = BYC[w.slug], res = { w: w, c: c, short: [], unc: [] };
      rows.push(res);
      if (!c) return;
      c.mats.forEach(function (m) {
        const want = m[1] * w.c, have = pool[m[0]] || 0, got = Math.min(have, want);
        const nd = need[m[0]] || (need[m[0]] = { need: 0, got: 0 });
        nd.need += want; nd.got += got;
        if (have !== Infinity) pool[m[0]] = have - got; else if (res.unc.indexOf(m[0]) === -1) res.unc.push(m[0]);
        if (got < want) res.short.push([m[0], want - got]);
      });
    });
    return { rows: rows, need: need };
  }
  function timesCraft(c) { let n = 0; while (n < 30 && !allocC([{ slug: c.slug, c: n + 1 }]).rows[0].short.length) n++; return n; }
  // Gifts: a piece a neighbor loves (by name), or likes (by its materials, or what kind of piece it is).
  const LIKE_MAT = { "Wood": function (m) { return matKind(m) === 0; }, "Stone": function (m) { return /Stone/.test(m); }, "Bamboo": function (m) { return /Bamboo/.test(m); },
    "Glass": function (m) { return /Glass/.test(m); }, "Yarn": function (m) { return /Yarn|Wool/.test(m); }, "Natural Fiber": function (m) { return /Fiber|Wildgrass|Straw/.test(m); } };
  const LIKE_TYPE = { "Bathtub": /Bathtub|Bath Tub/, "Fridge": /Fridge|Refrigerator/, "Plushie": /Plush/, "Water Feature": /Fountain|Pond|Waterfall|Aquarium/,
    "Farm Decor": /Scarecrow|Haystack|Hay Bale|Windmill|Wheelbarrow|Farm/, "Street Decor": /Streetlamp|Street Lamp|Signpost|Mailbox|Street/ };
  function likedCat(c, liked) {
    for (let i = 0; i < liked.length; i++) {
      const k = liked[i];
      if (LIKE_MAT[k] && c.mats.some(function (m) { return LIKE_MAT[k](m[0]); })) return k;
      if (LIKE_TYPE[k] && LIKE_TYPE[k].test(c.name + " " + (c.sub || ""))) return k;
    }
    return null;
  }
  // Crafting Tables (DIY Bench, Cooking Counter, trading racks...) can't be gifted in the game.
  function giftable(c) { return c.sub !== "Crafting Tables"; }
  function craftGiftIdeas(n) {
    if (!haveAny()) return [];
    const loved = n.loved || [], liked = n.liked || [], out = [];
    knownCards().forEach(function (c) {
      if (!giftable(c)) return;
      if (allocC([{ slug: c.slug, c: 1 }]).rows[0].short.length) return;
      if (loved.indexOf(c.name) !== -1) out.push({ name: c.name, love: true, c: c });
      else { const k = likedCat(c, liked); if (k) out.push({ name: c.name, love: false, cat: k, c: c }); }
    });
    out.forEach(function (o) { o.times = timesCraft(o.c); o.info = timesText(o.times); });
    return out.sort(function (a, b) { return (b.love - a.love) || (b.times - a.times) || a.name.localeCompare(b.name); });
  }
  // For a Neighbor's card: pieces you can craft for them now (best first), then known cards your toolbox doesn't cover yet.
  function pieceGiftIdeas(n) {
    const now = craftGiftIdeas(n).map(function (o) { o.ready = true; return o; });
    const loved = n.loved || [], liked = n.liked || [], later = [];
    knownCards().forEach(function (c) {
      if (!c.mats.length || !giftable(c) || now.some(function (o) { return o.c.slug === c.slug; })) return;
      if (loved.indexOf(c.name) !== -1) later.push({ name: c.name, love: true, c: c, info: "not in your toolbox yet" });
      else { const k = likedCat(c, liked); if (k) later.push({ name: c.name, love: false, cat: k, c: c, info: "not in your toolbox yet" }); }
    });
    later.sort(function (a, b) { return (b.love - a.love) || a.name.localeCompare(b.name); });
    return now.concat(later);
  }
  function timesText(n) { return n >= 30 ? "plenty with your toolbox" : "×" + n + " with your toolbox"; }
  function craftStatus(res) {
    const st = A.el("span");
    if (!res.short.length) {
      st.appendChild(document.createTextNode("✓ All in your toolbox"));
      if (res.unc.length) st.appendChild(A.el("span", "want-unc", " · " + res.unc.join(", ") + (res.unc.length > 1 ? " aren't" : " isn't") + " counted: count it to track it"));
      return st;
    }
    st.appendChild(A.el("span", "need", "Short: "));
    st.appendChild(document.createTextNode(res.short.map(function (x) { return x[0] + " ×" + x[1]; }).join(", ")));
    if (A.tradeButton) st.appendChild(A.tradeButton(res.short[0][0]));
    return st;
  }
  // Crafted: takes the materials out, marks the piece crafted (and owned), puts it on the Crafted shelf.
  // back: puts the plan's count back on Undo (Plan a piece).
  function craftedOne(slug, back) {
    const c = BYC[slug];
    if (!c) return;
    // what it really took (counted materials only) and what the Omnidex said before, for the bin
    const took = [];
    c.mats.forEach(function (m) { const h = haveOf(m[0]); if (h != null && h !== Infinity) took.push([m[0], Math.min(h, m[1])]); changeHave(m[0], -m[1]); });
    const undo = bag("craftUndo");
    (undo[slug] = undo[slug] || []).push({ took: took, wc: crafted(slug) ? 1 : 0, wo: !c.gift && FP.owned(slug) ? 1 : 0 });
    if (undo[slug].length > 20) undo[slug].shift();
    bag("fcraft")[slug] = 1;
    setLearned(slug, true);
    if (!c.gift) FP.markOwned(slug);
    const sh = bag("crafted"); sh[slug] = (sh[slug] || 0) + 1;
    save();
    A.feedback({ text: c.name + " crafted · on the Crafted shelf", undo: function () { undoCraft(slug); if (back) back(); } });
  }
  // ✕: hidden while short comes back once one of those materials is added; otherwise until + in "Show N hidden".
  function hideCard(c) {
    const res = haveAny() ? allocC([{ slug: c.slug, c: 1 }]).rows[0] : null;
    bag("chide")[c.slug] = res && res.short.length ? res.short.map(function (x) { return x[0]; }) : null;
    save();
  }
  function hiddenC(c) {
    const h = A.settings.chide || {};
    if (!Object.prototype.hasOwnProperty.call(h, c.slug)) return false;
    const was = h[c.slug];
    if (was && was.length) {
      const still = allocC([{ slug: c.slug, c: 1 }]).rows[0].short.map(function (x) { return x[0]; });
      if (was.some(function (m) { return still.indexOf(m) === -1; })) { delete h[c.slug]; A.saveSettings(); return false; }
    }
    return true;
  }
  const hidOpen = {};
  function renderHiddenC(host) {
    if (!host) return;
    host.replaceChildren();
    const list = knownCards().filter(hiddenC).sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (!list.length) return;
    const d = A.el("details", "hidden-dishes");
    d.open = !!hidOpen[host.id];
    d.addEventListener("toggle", function () { hidOpen[host.id] = d.open; });
    d.appendChild(A.el("summary", null, "Show " + list.length + " hidden"));
    const ul = A.el("ul", "hidden-list");
    list.forEach(function (c) {
      const li = A.el("li", "hidden-row");
      li.appendChild(A.el("span", null, c.name));
      li.appendChild(A.smallBtn("+", "Put " + c.name + " back in the suggestions", function () { delete bag("chide")[c.slug]; save(); }));
      ul.appendChild(li);
    });
    d.appendChild(ul);
    host.appendChild(d);
  }
  function haveAny() { return allMats().some(function (m) { return haveOf(m) != null; }); }
  function cardRow(c, o) {
    o.name = c.name;
    const p = pod(c); p.classList.add("xpod");
    o.pic = p;
    o.onOpen = function () { openDetail(c.slug); };
    o.doneLabel = "Crafted";
    return A.itemRow(null, o);
  }
  function sellText(c) { const v = sellOf(c); return v != null ? "Sells for " + A.fmt(v) : "Sell price not known yet"; }

  // ---------- Toolbox panel ----------
  let tbEdit = null, tbTab = load("pp.tbtab.v1", null), soldOpen = null, soldMsg = null;
  function renderToolbox() {
    const items = allMats().filter(function (m) { return haveOf(m) != null; }).sort();
    const shelf = A.settings.crafted || {};
    const crafted = Object.keys(shelf).filter(function (s) { return shelf[s] > 0 && BYC[s]; });
    $("tb-box").hidden = !items.length && !crafted.length && !soldMsg;
    const bi = $("tb-items");
    bi.replaceChildren();
    items.forEach(function (m) {
      const h = haveOf(m);
      const b = A.el("button", "basket-chip" + (m === tbEdit ? " on" : ""));
      b.type = "button";
      b.dataset.k = m;
      b.setAttribute("aria-label", "One more " + m + " (hold to set how many)");
      b.appendChild(document.createTextNode(m));
      if (h !== Infinity) b.appendChild(A.el("span", "bq-n", " " + h));
      // Tap: one more. Hold: the editor.
      b.addEventListener("click", function () {
        const was = haveOf(m);
        if (was === Infinity) setCount(m, 1); else changeHave(m, 1);
        save();
        const chip = $("tb-items").querySelector('[data-k="' + CSS.escape(m) + '"]');
        A.feedback({ text: m + " +1", node: chip, undo: function () { if (was === Infinity) { removeHave(m); addSome(m); } else changeHave(m, -1); save(); } });
      });
      A.onHold(b, function () { tbEdit = tbEdit === m ? null : m; renderCraft(); });
      bi.appendChild(b);
    });
    A.uncWarn(bi, items.filter(function (m) { return haveOf(m) === Infinity; }));
    $("tb-clear").hidden = !items.length;
    // editor
    const ed = $("tb-edit");
    ed.replaceChildren();
    if (!tbEdit || haveOf(tbEdit) == null) { tbEdit = null; ed.hidden = true; }
    else {
      ed.hidden = false;
      const m = tbEdit, h = haveOf(m);
      ed.appendChild(A.el("div", "be-name", m));
      ed.appendChild(A.el("p", "hint", h === Infinity ? "How many isn't set: it counts as plenty." : isFlower(m) ? "Picked flowers, shared with Dye (not the stems in My beds)." : cropOf(m) ? "Shared with the Cook basket." : ""));
      const row = A.el("div", "be-row tb-row");
      const minus = A.smallBtn("−", "One less " + m, function () { if (haveOf(m) !== Infinity) { changeHave(m, -1); save(); } });
      const inp = document.createElement("input");
      inp.type = "number"; inp.min = "0"; inp.max = "9999"; inp.inputMode = "numeric"; inp.className = "be-input";
      inp.value = h === Infinity ? "" : String(h); inp.placeholder = "0";
      inp.setAttribute("aria-label", "How many " + m);
      inp.addEventListener("focus", function () { inp.select(); });
      inp.addEventListener("change", function () { const v = parseInt(inp.value, 10); if (!isNaN(v) && v > 0) { setCount(m, Math.min(9999, v)); save(); } });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") inp.blur(); });
      const plus = A.smallBtn("+", "One more " + m, function () { const c = haveOf(m); if (c === Infinity) setCount(m, 1); else changeHave(m, 1); save(); });
      row.appendChild(minus); row.appendChild(inp); row.appendChild(plus);
      ed.appendChild(row);
      const foot = A.el("div", "be-foot");
      foot.appendChild(A.smallBtn("Remove from toolbox", null, function () { removeHave(m); tbEdit = null; save(); }));
      const ok = A.el("button", "btn small", "Done"); ok.type = "button";
      ok.addEventListener("click", function () { tbEdit = null; renderCraft(); });
      foot.appendChild(ok);
      ed.appendChild(foot);
    }
    // Crafted shelf
    const sh = $("tb-made");
    sh.replaceChildren();
    sh.hidden = !crafted.length && !soldMsg;
    if (soldMsg) sh.appendChild(A.el("p", "sold-msg", soldMsg));
    if (crafted.length) sh.appendChild(A.el("div", "made-title", "Crafted"));
    crafted.forEach(function (s) {
      const c = BYC[s];
      const row = A.el("div", "made-row");
      row.appendChild(A.el("span", "made-name", c.name));
      row.appendChild(A.el("b", "made-c", "×" + shelf[s]));
      row.appendChild(A.smallBtn("Sold", "Sold one " + c.name, function () { soldOpen = soldOpen === s ? null : s; soldMsg = null; renderCraft(); }, "made-sold"));
      row.appendChild(A.binBtn("Crafted by mistake: remove one " + c.name + " and put its materials back", function () { undoCraft(s); }));
      row.appendChild(A.smallBtn("−", "One less " + c.name + " (placed it or gave it away)", function () { takeShelf(s); soldMsg = null; save(); }));
      sh.appendChild(row);
      if (soldOpen === s) sh.appendChild(soldBox(c));
    });
    // material groups to tick
    const used = allMats();
    const groups = KINDS.map(function (k, i) { return { label: k, mats: used.filter(function (m) { return matKind(m) === i; }).sort(function (a, b) { return rarityRank(matInfo(a).rarity) - rarityRank(matInfo(b).rarity) || a.localeCompare(b); }) }; })
      .filter(function (g) { return g.mats.length; });
    if (!groups.some(function (g) { return g.label === tbTab; })) tbTab = groups.length ? groups[0].label : null;
    const tabs = $("tb-tabs");
    tabs.replaceChildren();
    groups.forEach(function (g) {
      const b = A.el("button", "ing-tab" + (g.label === tbTab ? " active" : ""));
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", g.label === tbTab ? "true" : "false");
      b.appendChild(A.el("span", "ing-tab-name", g.label));
      const n = g.mats.filter(function (m) { return haveOf(m) != null; }).length;
      if (n) b.appendChild(A.el("span", "badge", String(n)));
      b.addEventListener("click", function () { tbTab = g.label; keep("pp.tbtab.v1", tbTab); renderToolbox(); });   // not renderCraft: it does nothing when the toolbox sits in Dough › Best craft
      tabs.appendChild(b);
    });
    const host = $("tb-mats");
    host.replaceChildren();
    const g = groups.filter(function (x) { return x.label === tbTab; })[0];
    if (!g) { host.appendChild(A.el("p", "empty", "No learned cards yet. In Omnidex → Furniture → Inspo Cards, tick the cards you have.")); return; }
    const fs = A.el("fieldset", "chips");
    g.mats.forEach(function (m) {
      const lab = A.el("label");
      const inp = document.createElement("input");
      inp.type = "checkbox"; inp.checked = haveOf(m) != null;
      inp.addEventListener("change", function () {
        if (inp.checked) { addSome(m); tbEdit = m; } else { removeHave(m); if (tbEdit === m) tbEdit = null; }
        save();
        if (inp.checked) A.feedback({ text: m + " in your toolbox", undo: function () { removeHave(m); if (tbEdit === m) tbEdit = null; save(); } });
      });
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(m));
      fs.appendChild(lab);
    });
    host.appendChild(fs);
  }
  // The bin: Crafted by mistake. Puts the materials back and, if that was the first one, un-ticks crafted / owned.
  function undoCraft(s) {
    const c = BYC[s], undo = bag("craftUndo"), u = (undo[s] || []).pop();
    if (undo[s] && !undo[s].length) delete undo[s];
    takeShelf(s);
    if (u) {
      u.took.forEach(function (x) { changeHave(x[0], x[1]); });
      if (!u.wc) delete bag("fcraft")[s];
      if (!u.wo && c && !c.gift) delete bag("furniture")[s];
    }
    soldMsg = null;
    save();
  }
  function takeShelf(s) { const sh = bag("crafted"); if (sh[s] > 1) sh[s]--; else delete sh[s]; if (soldOpen === s && !sh[s]) soldOpen = null; }
  function soldBox(c) {
    const box = A.el("div", "sold-box");
    const est = sellOf(c);
    box.appendChild(A.el("div", "sold-q", "What did the game pay for " + c.name + "?"));
    const row = A.el("div", "sold-row");
    const inp = document.createElement("input");
    inp.type = "number"; inp.min = "1"; inp.inputMode = "numeric"; inp.className = "sold-input";
    inp.placeholder = est != null ? "about " + A.fmt(est) : "Dough";
    inp.setAttribute("aria-label", "What the game paid");
    const ok = A.el("button", "btn small", "Save"); ok.type = "button";
    row.appendChild(inp); row.appendChild(ok);
    box.appendChild(row);
    ok.addEventListener("click", function () {
      const v = parseInt(inp.value, 10);
      if (isNaN(v) || v <= 0) { inp.setCustomValidity("Type what the game paid"); inp.reportValidity(); inp.setCustomValidity(""); return; }
      takeShelf(c.slug);
      bag("realSell")[c.slug] = v;
      soldMsg = (est != null ? "App said " + A.fmt(est) + ", you got " + A.fmt(v) + "." : "Got " + A.fmt(v) + ".") + " The app uses your price for " + c.name + " from now on.";
      save();
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") ok.click(); });
    const skip = A.el("button", "linkish", "Sold, don't save the price"); skip.type = "button";
    skip.addEventListener("click", function () { takeShelf(c.slug); soldMsg = null; save(); });
    box.appendChild(skip);
    setTimeout(function () { inp.focus(); }, 0);
    return box;
  }
  // The toolbox panel lives in Craft; Best craft borrows it while My toolbox is open.
  function mountToolbox(where) {
    const p = $("toolbox-panel"), host = $(where === "best" ? "toolbox-mount" : "toolbox-home");
    if (p && host && p.parentNode !== host) host.appendChild(p);
  }

  // ---------- Craft tool: I have | I want ----------
  let xsub = load("pp.craftsub.v1", "have") === "want" ? "want" : "have";
  let bcSrc = load("pp.bcsrc.v1", "toolbox") === "item" ? "item" : "toolbox";
  function craftVisible() { const v = $("view-craft"); return v && !v.hidden; }
  function setXSub(m) {
    xsub = m === "want" ? "want" : "have";
    keep("pp.craftsub.v1", xsub);
    renderCraft();
  }
  function openCraft(sub) { if (sub) { xsub = sub; keep("pp.craftsub.v1", xsub); } A.showView("craft"); renderCraft(); }
  function renderCraft() {
    if (!craftVisible() || !$("xhave-view")) return;
    document.querySelectorAll("#craft-sub button").forEach(function (b) { const on = b.dataset.xsub === xsub; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    $("xhave-view").hidden = xsub !== "have";
    $("xwant-view").hidden = xsub !== "want";
    if (xsub === "have") { mountToolbox("craft"); renderToolbox(); renderXHave(); } else renderXWant();
  }
  function bySell(a, b) { const x = sellOf(a), y = sellOf(b); return (y == null ? -1 : y) - (x == null ? -1 : x) || a.name.localeCompare(b.name); }
  function renderXHave() {
    const can = [], almost = [], any = haveAny();
    knownCards().forEach(function (c) {
      if (!c.mats.length || hiddenC(c)) return;
      const res = allocC([{ slug: c.slug, c: 1 }]).rows[0];
      if (!res.short.length) { if (any) can.push({ c: c, res: res }); }
      // missing just one material (a one-material piece only when you have some of it)
      else if (any && res.short.length === 1 && (c.mats.length > 1 || haveOf(res.short[0][0]) != null)) almost.push({ c: c, res: res });
    });
    // Search box over the two lists: piece name or one of its materials
    const q = $("xcan-q") ? $("xcan-q").value.trim().toLowerCase() : "";
    if (q) {
      const hit = function (x) { return x.c.name.toLowerCase().indexOf(q) !== -1 || x.c.mats.some(function (m) { return m[0].toLowerCase().indexOf(q) !== -1; }); };
      for (let i = can.length - 1; i >= 0; i--) if (!hit(can[i])) can.splice(i, 1);
      for (let i = almost.length - 1; i >= 0; i--) if (!hit(almost[i])) almost.splice(i, 1);
    }
    // Pinned pieces first, in your order (settings.xpin), then the rest by sell price.
    const xpin = A.settings.xpin || [];
    const byPin = function (a, b) { const x = A.pinRank(xpin, a.c.slug), y = A.pinRank(xpin, b.c.slug); return x === y ? bySell(a.c, b.c) : x < y ? -1 : 1; };
    can.sort(byPin);
    almost.sort(byPin);
    const pinOf = function (c) {
      return { key: c.slug, on: xpin.indexOf(c.slug) !== -1,
        onToggle: function () { const L = (A.settings.xpin || []).slice(), i = L.indexOf(c.slug); if (i === -1) L.push(c.slug); else L.splice(i, 1); A.settings.xpin = L; save(); },
        onReorder: function (keys) { A.settings.xpin = A.reorderPins(A.settings.xpin || [], keys); save(); } };
    };
    const list = $("xcan");
    list.replaceChildren.apply(list, can.map(function (x) {
      return cardRow(x.c, { state: "ok", info: sellText(x.c) + " · " + timesText(timesCraft(x.c)), status: craftStatus(x.res),
        onX: function () { hideCard(x.c); }, onCooked: function () { craftedOne(x.c.slug); }, pin: pinOf(x.c) });
    }));
    $("xcan-empty").hidden = can.length > 0;
    $("xcan-empty").textContent = !knownCards().length ? "No learned cards yet. In Omnidex → Furniture → Inspo Cards, tick the cards you have."
      : q && any ? "No piece you can craft matches \u201C" + $("xcan-q").value.trim() + "\u201D."
      : any ? "Nothing to craft with these materials yet." : "Tick some materials to see what you can craft.";
    const al = $("xalmost");
    al.replaceChildren.apply(al, almost.map(function (x) {
      return cardRow(x.c, { state: "short", info: sellText(x.c), status: craftStatus(x.res), onX: function () { hideCard(x.c); }, onCooked: function () { craftedOne(x.c.slug); }, pin: pinOf(x.c) });
    }));
    $("xalmost-title").hidden = !almost.length;
    const jump = $("xcan-jump");
    jump.hidden = !any;
    jump.textContent = can.length
      ? "See the " + can.length + (can.length === 1 ? " piece" : " pieces") + " I can craft ↓"
      : almost.length ? "See " + almost.length + " almost there ↓" : "Nothing to craft yet — add more";
    jump.disabled = !can.length && !almost.length;
    renderHiddenC($("xhidden"));
  }
  function wantSlugs() { return Object.keys(list()).filter(function (s) { return BYC[s] && list()[s] > 0; }); }
  function moveXWant(i, d) {
    const keys = wantSlugs(), j = i + d;
    if (j < 0 || j >= keys.length) return;
    const t = keys[i]; keys[i] = keys[j]; keys[j] = t;
    const L = list(), out = {};
    keys.forEach(function (k) { out[k] = L[k]; });
    A.settings.craft = out;
    save();
  }
  function renderXWant() {
    const keys = wantSlugs();
    const res = allocC(keys.map(function (s) { return { slug: s, c: list()[s] }; }));
    const ul = $("xw-list");
    let value = 0, unknown = 0;
    ul.replaceChildren.apply(ul, res.rows.map(function (x, i) {
      const s = x.w.slug, c = x.c;
      const sell = sellOf(c); if (sell != null) value += sell * x.w.c; else unknown++;
      const mv = A.el("span", "want-move");
      const up = A.smallBtn("↑", "Move up", function () { moveXWant(i, -1); }); up.disabled = i === 0;
      const dn = A.smallBtn("↓", "Move down", function () { moveXWant(i, 1); }); dn.disabled = i === keys.length - 1;
      mv.appendChild(up); mv.appendChild(dn);
      return cardRow(c, { state: x.short.length ? "short" : "ok", move: mv, xLabel: "Remove " + c.name,
        onX: function () { delete bag("craft")[s]; save(); },
        count: [A.smallBtn("−", "One less", function () { if (list()[s] > 1) { list()[s]--; save(); } }), A.el("b", "want-c", "×" + x.w.c),
          A.smallBtn("+", "One more", function () { list()[s]++; save(); })],
        onCooked: function () { const L = bag("craft"), was = L[s]; if (L[s] > 1) L[s]--; else delete L[s]; craftedOne(s, function () { bag("craft")[s] = was; save(); }); },
        status: craftStatus(x) });
    }));
    $("xw-empty").hidden = keys.length > 0;
    $("xw-value").textContent = keys.length ? "All of it sells for " + A.fmt(value) + " Dough" + (unknown ? " (+ " + unknown + " with no known price)" : "") : "";
    // materials
    const shop = $("xw-shop");
    const rows = Object.keys(res.need).map(function (m) { return { m: m, n: res.need[m], info: matInfo(m) }; });
    rows.sort(function (a, b) { return (b.n.got < b.n.need) - (a.n.got < a.n.need) || matKind(a.m) - matKind(b.m) || a.m.localeCompare(b.m); });
    shop.replaceChildren.apply(shop, rows.map(function (x) {
      const miss = x.n.got < x.n.need;
      const li = A.el("li", "shop-row" + (miss ? " miss" : ""));
      li.appendChild(rarityChip(x.info.rarity, " "));
      li.appendChild(A.el("span", "slot-t", x.m));
      li.appendChild(A.el("b", "shop-n", (x.n.got === Infinity ? "plenty" : x.n.got) + "/" + x.n.need));
      if (miss && A.tradeButton) li.appendChild(A.tradeButton(x.m));
      return li;
    }));
    $("xw-shop-empty").hidden = rows.length > 0;
    $("xw-shop-empty").textContent = "Add the pieces you want: what they need shows here.";
    if (A.giftPanel) A.giftPanel($("xw-gifts"), $("xw-gifts-empty"), "craft", craftGiftIdeas, function (it) {
      const L = bag("craft"); L[it.c.slug] = (L[it.c.slug] || 0) + 1; save();
    }, "Nothing in your toolbox makes a piece your neighbors love or like yet.");
    // add pieces: learned cards not on the list, shown only once you type
    const q = ($("xw-search").value || "").trim().toLowerCase();
    const add = $("xw-add");
    const pool = !q ? [] : knownCards().filter(function (c) { return c.mats.length && !list()[c.slug] && c.name.toLowerCase().indexOf(q) !== -1; })
      .sort(function (a, b) { return a.name.localeCompare(b.name); });
    add.replaceChildren.apply(add, pool.map(function (c) {
      const li = A.el("li", "want-add-row");
      const b = A.el("button", "want-add-btn"); b.type = "button";
      b.appendChild(A.el("span", "want-tick"));
      b.appendChild(A.el("span", null, c.name));
      b.addEventListener("click", function () { bag("craft")[c.slug] = 1; save(); });
      li.appendChild(b);
      return li;
    }));
    $("xw-add-empty").hidden = pool.length > 0;
    $("xw-add-empty").className = q && knownCards().length ? "empty" : "hint";
    $("xw-add-empty").textContent = !knownCards().length ? "No learned cards yet. In Omnidex → Furniture → Inspo Cards, tick the cards you have."
      : q ? "No other learned card by that name." : "Type to find a piece.";
  }
  // Best craft → My toolbox: what you can craft from it, by sell price; an empty toolbox shows your best known pieces.
  function renderBestTB() {
    mountToolbox("best");
    renderToolbox();
    const any = haveAny(), rows = [];
    knownCards().forEach(function (c) {
      if (!c.mats.length || hiddenC(c)) return;
      const res = any ? allocC([{ slug: c.slug, c: 1 }]).rows[0] : null;
      if (res && res.short.length) return;
      rows.push({ c: c, res: res });
    });
    rows.sort(function (a, b) { return bySell(a.c, b.c); });
    $("bct-title").textContent = any ? "Best pieces from my toolbox" : "Your best known pieces";
    const ul = $("bct-list");
    const nodes = rows.slice(0, any ? 50 : 10).map(function (x) {
      return cardRow(x.c, { state: x.res ? "ok" : "", info: x.res ? sellText(x.c) + " · " + timesText(timesCraft(x.c)) : sellText(x.c),
        status: x.res ? craftStatus(x.res) : null, onX: function () { hideCard(x.c); }, onCooked: function () { craftedOne(x.c.slug); } });
    });
    ul.replaceChildren.apply(ul, nodes);
    $("bct-empty").hidden = nodes.length > 0;
    $("bct-empty").textContent = !knownCards().length ? "No learned cards yet. In Omnidex → Furniture → Inspo Cards, tick the cards you have." : "Nothing to craft with this toolbox yet: add more above.";
    renderHiddenC($("bct-hidden"));
  }
  // What you can craft right now from the toolbox (for the Toolbox bubble and Plan).
  function craftableNow() {
    if (!haveAny()) return [];
    return knownCards().filter(function (c) { return c.mats.length && !hiddenC(c) && !allocC([{ slug: c.slug, c: 1 }]).rows[0].short.length; }).sort(bySell);
  }
  function craftRows() {
    return craftableNow().map(function (c) {
      return cardRow(c, { state: "ok", info: sellText(c) + " · " + timesText(timesCraft(c)), status: craftStatus(allocC([{ slug: c.slug, c: 1 }]).rows[0]),
        onX: function () { hideCard(c); }, onCooked: function () { craftedOne(c.slug); } });
    });
  }
  function startCraft() {
    document.querySelectorAll("#craft-sub button").forEach(function (b) { b.addEventListener("click", function () { setXSub(b.dataset.xsub); }); });
    document.querySelectorAll("#bc-src button").forEach(function (b) {
      b.addEventListener("click", function () { bcSrc = b.dataset.src === "item" ? "item" : "toolbox"; keep("pp.bcsrc.v1", bcSrc); renderBest(); });
    });
    if ($("xw-search")) $("xw-search").addEventListener("input", renderXWant);
    if ($("xcan-q")) $("xcan-q").addEventListener("input", renderXHave);
    // Clear all: everything in the toolbox, picked flowers (shared with Dye) and crops (shared with the Cook basket) too.
    $("tb-clear").addEventListener("click", function () {
      allMats().forEach(function (m) { if (haveOf(m) != null) removeHave(m); });
      tbEdit = null; save();
    });
    $("xcan-jump").addEventListener("click", function () {
      const target = $("xcan").children.length ? $("xcan").previousElementSibling.previousElementSibling : $("xalmost-title");
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    A.onChange(function () { if (craftVisible()) renderCraft(); });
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
    startCraft();
    A.onChange(function () { renderBar(); if (bcVisible()) renderBest(); });
    document.addEventListener("click", function (e) { if (e.target.closest(".tabbar, [data-view], .catbar button")) setTimeout(renderBar, 0); });
    document.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; if (detailSlug) closeDetail(); else if (sheetOpen) closeSheet(); });
    document.addEventListener("click", function (e) { if (e.target.closest(".tabbar button, button[data-view], [data-go], .catbar button, #furn-mode button, #card-group button")) closeDetail(); });
    renderBar();
  }
  // Gather button: every material you pick up yourself (wood, ore, other), not flowers or crops (they have their own
  // places) nor creatures (the net logs those).
  function gatherMats() {
    const D2 = window.PP_DATA, critter = {};
    ["fish", "bugs", "shore"].forEach(function (k) { (D2[k] || []).forEach(function (r) { if (Array.isArray(r)) critter[r[0]] = 1; }); });
    return allMats().filter(function (m) { const k = matKind(m); return k !== 2 && k !== 3 && !critter[m] && !cropOf(m); })
      .map(function (m) { return { name: m, kind: KINDS[matKind(m)], rank: rarityRank(matInfo(m).rarity) }; })
      .sort(function (a, b) { return a.rank - b.rank || a.name.localeCompare(b.name); });
  }
  window.PPInspo = { isMat: function (name) { return allMats().indexOf(name) !== -1; }, haveOf: haveOf, gatherMats: gatherMats,
    setHave: function (name, n) { setCount(name, n); save(); },
    // Put a material back as it was (a number, Infinity = there but not counted, null = not in the toolbox).
    restoreHave: function (name, v) { removeHave(name); if (v === Infinity) addSome(name); else if (v) changeHave(name, v); save(); },
    addHave: function (name, d) { changeHave(name, d); save(); },
    matInfo: matInfo, render: render, counts: counts, ready: ready, missing: missing, openList: openList, onOwned: onOwned,
    renderBest: renderBest, renderBar: renderBar, renderCraft: renderCraft, openCraft: openCraft,
    craftableNow: craftableNow, craftRows: craftRows, craftedOne: craftedOne, hideCard: function (slug) { if (BYC[slug]) hideCard(BYC[slug]); },
    isHiddenCard: function (slug) { return !!BYC[slug] && hiddenC(BYC[slug]); }, canCraft: function (slug) { return haveAny() && !!BYC[slug] && !allocC([{ slug: slug, c: 1 }]).rows[0].short.length; },
    known: function () { return knownCards(); }, pieceGiftIdeas: pieceGiftIdeas, card: function (slug) { return BYC[slug] || null; }, sellOf: function (c) { return sellOf(c); },
    cardNamed: function (n) { return CARDS.filter(function (c) { return c.name === n; })[0] || null; },
    wantPiece: function (slug) { const L = bag("craft"); if (!L[slug]) { L[slug] = 1; save(); } }, wantedPieces: function () { return wantSlugs(); },
    matKind: function (n) { return KINDS[matKind(n)]; }, haveOf: haveOf, changeHave: function (n, d) { changeHave(n, d); save(); },
    shelf: function () { return Object.assign({}, A.settings.crafted || {}); },
    takeShelf: function (s) { takeShelf(s); save(); }, undoCraft: function (s) { undoCraft(s); }, putShelf: function (s) { const sh = bag("crafted"); sh[s] = (sh[s] || 0) + 1; save(); }, learned: learned, crafted: crafted, matInfo: matInfo, marker: marker, openDetail: openDetail,
    detailLines: function (slug) { const c = BYC[slug]; return c ? { mats: matsLine(c), source: sourceText(c) } : null; } };
  function ready2() { if (window.PPApp && window.PPFurniture && window.PPFurniture.pieces) start(); }
  if (window.PPApp) setTimeout(ready2, 0); else document.addEventListener("ppapp-ready", function () { setTimeout(ready2, 0); });
})();
