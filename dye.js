// Hair dye: the shades you've unlocked on each hairstyle (Base colour and Highlights, 10 colour families × 6 shades),
// your Tags and bubbles, and which flowers to dye with for the family you want next.
// Kept in settings.hdye = { hairSlug: { b: { family: bitmask }, h: { ... } } }, settings.dyeTags and settings.fpicked
// (picked flowers you have, shared with the Craft toolbox; stems for breeding are separate, in Breed › My beds).
(function () {
  "use strict";
  const STORE = "pp.dye.v1";
  const SELL = [2, 12, 48, 240];
  const FAM_NAME = { white: "White", red: "Red", pink: "Pink", purple: "Purple", blue: "Blue", teal: "Teal", green: "Green", yellow: "Yellow", orange: "Orange", black: "Black" };
  let A = null, D = null, FL = null, HAIRS = [];
  let st = { hair: null, layer: "b", fam: null, all: false, more: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) { /* first time */ }
  function keep() { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* full */ } }
  function el(t, c, x) { return A.el(t, c, x); }

  // ---------- data ----------
  function build() {
    D = window.PP_DATA.dye;
    FL = {};
    ((window.PP_DATA.plants || {}).flowers || []).forEach(function (g) {
      g[1].forEach(function (v) { if (Array.isArray(v) && D.flowers[v[1]]) FL[v[1]] = { name: v[1], kind: g[0], grade: v[0] || 0, pic: v[2], cols: D.flowers[v[1]] }; });
    });
    const W = window.PP_DATA.wardrobe;
    HAIRS = W ? W.pieces.filter(function (p) { return p[2] === "hair"; }).map(function (p) { return { slug: p[0], name: p[1], start: p[6] === "From the start", pic: !!p[8] }; }) : [];
  }
  function mixOf(a, b) { if (a === b) return a; return D.mix[D.fams.indexOf(a)][D.fams.indexOf(b)]; }
  // What a flower dyes on its own: its colour, or (two-colour flowers, a guess) its two colours mixed.
  function alone(f) { return f.cols.length === 1 ? f.cols[0] : mixOf(f.cols[0], f.cols[1]); }
  function need(f) { return D.need[f.grade] || 30; }
  function stock() { if (!A.settings.fpicked || typeof A.settings.fpicked !== "object") A.settings.fpicked = {}; return A.settings.fpicked; }   // picked flowers (not the stems in My beds)
  function have(name) { return stock()[name] || 0; }
  function owned(h) { return h.start || !!(A.settings.wardrobe && A.settings.wardrobe[h.slug]); }
  function hairList() { return HAIRS.filter(function (h) { return st.all || owned(h); }); }
  function bag(slug, layer) {
    if (!A.settings.hdye || typeof A.settings.hdye !== "object") A.settings.hdye = {};
    const o = A.settings.hdye;
    if (!o[slug]) o[slug] = {};
    if (!o[slug][layer]) o[slug][layer] = {};
    return o[slug][layer];
  }
  function mask(slug, layer, fam) { const o = A.settings.hdye; return (o && o[slug] && o[slug][layer] && o[slug][layer][fam]) || 0; }
  function bits(m) { let n = 0; for (let i = 0; i < 6; i++) if (m & (1 << i)) n++; return n; }
  function count(slug, layer) { let n = 0; D.fams.forEach(function (f) { n += bits(mask(slug, layer, f)); }); return n; }
  // The shade you want, per hairstyle and layer (this device): { "slug|b": [family, index] }.
  function isWant(slug, layer, f, i) { const w = st.want && st.want[slug + "|" + layer]; return !!w && w[0] === f && w[1] === i; }
  function wantOf(slug, layer) { return (st.want && st.want[slug + "|" + layer]) || null; }
  function setWant(slug, layer, f, i) { if (!st.want) st.want = {}; const k = slug + "|" + layer; if (isWant(slug, layer, f, i)) delete st.want[k]; else st.want[k] = [f, i]; keep(); }
  function tags() { if (!A.settings.dyeTags || typeof A.settings.dyeTags !== "object") A.settings.dyeTags = {}; return A.settings.dyeTags; }
  function save() {
    A.saveSettings();
    if (window.PPWardrobe && !document.getElementById("view-wardrobe").hidden) window.PPWardrobe.render();
  }

  // ---------- the shades of one hairstyle ----------
  // Tap a shade to tick it; tap a family's name to plan it (when onPick is given).
  function tracker(slug, layer, onPick, rerender) {
    const box = el("div", "dy-grid");
    D.fams.forEach(function (f) {
      const m = mask(slug, layer, f);
      const row = el("div", "dy-row" + (onPick && st.fam === f ? " sel" : ""));
      const name = el(onPick ? "button" : "span", "dy-fam");
      if (onPick) { name.type = "button"; name.addEventListener("click", function () { onPick(f); }); name.title = "Plan a " + FAM_NAME[f] + " dye"; }
      const dot = el("span", "dy-dot"); dot.style.background = D.shades[f][0];
      name.appendChild(dot);
      name.appendChild(el("span", null, FAM_NAME[f]));
      row.appendChild(name);
      const sh = el("span", "dy-shades");
      D.shades[f].forEach(function (c, i) {
        const on = !!(m & (1 << i)), w = onPick && isWant(slug, layer, f, i);
        const b = el("button", "dy-shade" + (on ? " on" : "") + (w ? " want" : ""));
        b.type = "button";
        b.style.setProperty("--c", c);
        b.setAttribute("aria-pressed", (onPick ? w : on) ? "true" : "false");
        b.setAttribute("aria-label", FAM_NAME[f] + " shade " + (i + 1) + (on ? ": unlocked" : ": not yet") + (w ? ", the one you want" : "") + (onPick ? ". Tap to choose it, hold to mark it unlocked" : ""));
        if (on) b.appendChild(el("span", "dy-tick", "✓"));
        const flip = function () { const o = bag(slug, layer); o[f] = (o[f] || 0) ^ (1 << i); if (!o[f]) delete o[f]; save(); rerender(); };
        if (!onPick) b.addEventListener("click", flip);   // a hairstyle's card: just what you have
        else {
          // Dye page: tap = the shade you want (plans its colour), hold = unlocked or not.
          let timer = null, held = false;
          b.addEventListener("pointerdown", function () { held = false; b.classList.add("holding"); timer = setTimeout(function () { held = true; b.classList.remove("holding"); flip(); }, 600); });
          ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { b.addEventListener(ev, function () { clearTimeout(timer); b.classList.remove("holding"); }); });
          b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
          b.addEventListener("click", function () { if (held) { held = false; return; } setWant(slug, layer, f, i); if (st.fam !== f) onPick(f); else rerender(); });
        }
        sh.appendChild(b);
      });
      row.appendChild(sh);
      row.appendChild(el("span", "dy-n" + (bits(m) === 6 ? " full" : ""), bits(m) + "/6"));
      box.appendChild(row);
    });
    return box;
  }
  function layerSeg(cur, onSet) {
    const seg = el("div", "seg dy-layer");
    [["b", "Base colour"], ["h", "Highlights"]].forEach(function (x) {
      const b = el("button", cur === x[0] ? "active" : null, x[1]);
      b.type = "button"; b.setAttribute("aria-pressed", cur === x[0] ? "true" : "false");
      b.addEventListener("click", function () { onSet(x[0]); });
      seg.appendChild(b);
    });
    return seg;
  }

  // ---------- which flowers ----------
  // Every way to get family `fam`: one flower on its own, or two single-colour flowers that mix to it.
  // Ways you can dye now first, then the cheapest (Dough the flowers would have sold for).
  function ways(fam) {
    const out = [];
    const all = Object.keys(FL).map(function (k) { return FL[k]; });
    all.forEach(function (f) { if (alone(f) === fam) out.push([f]); });
    const singles = all.filter(function (f) { return f.cols.length === 1; });
    for (let i = 0; i < singles.length; i++) for (let j = i + 1; j < singles.length; j++) {
      const a = singles[i], b = singles[j];
      if (a.cols[0] !== b.cols[0] && mixOf(a.cols[0], b.cols[0]) === fam) out.push([a, b]);
    }
    return out.map(function (fs) {
      const short = fs.map(function (f) { return Math.max(0, need(f) - have(f.name)); });
      return { fs: fs, ok: short.every(function (s) { return !s; }), short: short, guess: fs.length === 1 && fs[0].cols.length > 1,
        cost: fs.reduce(function (s, f) { return s + need(f) * SELL[f.grade]; }, 0), missing: short.reduce(function (s, x) { return s + x; }, 0) };
    }).sort(function (a, b) {
      return (b.ok - a.ok) || (a.guess - b.guess) || (a.ok ? a.cost - b.cost : (a.missing ? 1 : 0) - (b.missing ? 1 : 0) || shortCost(a) - shortCost(b) || a.cost - b.cost);
    });
  }
  // For a way you can't make yet: how hard the missing flowers are (a starter colour is easy, a rare one needs breeding).
  function shortCost(w) { return w.fs.reduce(function (s, f, i) { return s + (w.short[i] ? [1, 10, 30, 100][f.grade] * w.short[i] : 0); }, 0); }
  function flowerPic(f) {
    const im = el("img", "dy-fpic"); im.alt = ""; im.loading = "lazy"; im.src = "img/plants/" + f.pic + ".webp";
    return im;
  }
  function colDots(f) {
    const s = el("span", "dy-cols");
    f.cols.forEach(function (c) { const d = el("span", "dy-dot sm"); d.style.background = D.shades[c][0]; d.title = FAM_NAME[c]; s.appendChild(d); });
    return s;
  }
  function wayCard(w) {
    const li = el("li", "dy-way" + (w.ok ? " ok" : ""));
    w.fs.forEach(function (f, i) {
      const row = el("div", "dy-wf");
      row.appendChild(flowerPic(f));
      const t = el("span", "dy-wname");
      t.appendChild(el("b", null, need(f) + " × " + f.name));
      t.appendChild(colDots(f));
      row.appendChild(t);
      row.appendChild(el("span", "dy-have" + (w.short[i] ? " short" : ""), have(f.name) + "/" + need(f)));
      li.appendChild(row);
      if (w.short[i]) {
        const s = el("div", "dy-short");
        s.appendChild(el("span", null, w.short[i] + " more " + f.name + ". "));
        if (f.grade > 0 && window.PPBreed && window.PPBreed.hasPairs(f.kind)) {
          const b = el("button", "dy-breed", "🌱 Breed it");
          b.type = "button";
          b.addEventListener("click", function () { window.PPBreed.openOrder(f.kind, f.name.replace(new RegExp(" " + f.kind + "$"), "")); });
          s.appendChild(b);
        } else s.appendChild(el("span", "hint", f.grade > 0 ? "No breeding pairs known yet." : "A starter colour: plant or pick more."));
        li.appendChild(s);
      }
    });
    li.appendChild(el("p", "dy-cost", (w.ok ? "Ready to dye · " : "") + "Flowers worth " + w.cost + " Dough" + (w.fs.length > 1 ? " · " + w.fs.map(function (f) { return FAM_NAME[f.cols[0]]; }).join(" + ") + " mixed" : "")));
    if (w.guess) li.appendChild(el("p", "hint", "Two-colour flower: assumed to mix its own two colours (not confirmed yet)."));
    return li;
  }
  function planPanel(slug, rerender) {
    const box = el("section", "panel dy-plan");
    const f = st.fam;
    if (!f) { box.appendChild(el("p", "empty", "Tap the shade you want above to plan its dye. Hold a shade to mark it unlocked (green ✓).")); return box; }
    const h = el("h3", "plant-group-head");
    const dot = el("span", "dy-dot"); dot.style.background = D.shades[f][0];
    h.appendChild(dot);
    h.appendChild(document.createTextNode(" " + FAM_NAME[f] + (st.layer === "h" ? " highlights" : " dye")));
    box.appendChild(h);
    const n = bits(mask(slug, st.layer, f));
    box.appendChild(el("p", "dy-chance" + (n === 6 ? " done" : ""), n === 6
      ? "All 6 shades unlocked: another dye only gives " + (st.layer === "h" ? "Whisper" : "5 Musing") + " Tags."
      : "Each dye gives 1 of the 6 shades at random (1 in 6 for the one you want). " + (n ? "You have " + n + " of 6, so " + (6 - n) + " in 6 chance of a new shade; a shade you have gives " + (st.layer === "h" ? "Whisper Tags." : "5 Musing Tags.") : "You have none yet, so any shade is new.")));
    // The shade you want: unlocked already, or a button for when the dye gives it.
    const w = wantOf(slug, st.layer);
    if (w && w[0] === f) {
      const got = !!(mask(slug, st.layer, f) & (1 << w[1]));
      const row = el("div", "dy-wantrow");
      const sw = el("span", "dy-shade want" + (got ? " on" : "")); sw.style.setProperty("--c", D.shades[f][w[1]]);
      if (got) sw.appendChild(el("span", "dy-tick", "✓"));
      row.appendChild(sw);
      row.appendChild(el("span", null, got ? "You already have the shade you want on this hairstyle." : "The shade you want."));
      if (!got) {
        const b = el("button", "btn small", "Got it ✓"); b.type = "button";
        b.addEventListener("click", function () { const o = bag(slug, st.layer); o[f] = (o[f] || 0) | (1 << w[1]); save(); rerender(); });
        row.appendChild(b);
      }
      box.appendChild(row);
    }
    // Enough Tags: choosing the shade beats any flower dye (sure to be new).
    const T0 = tags(), tagN = st.layer === "h" ? (T0.whisper || 0) : (T0.musing || 0), tagCost = st.layer === "h" ? 120 : 200;
    if (n < 6 && tagN >= tagCost) {
      const t = el("div", "dy-usetags");
      t.appendChild(el("b", null, "Use " + tagCost + " " + (st.layer === "h" ? "Whisper" : "Musing") + " Tags"));
      t.appendChild(el("span", null, "You have " + tagN + ": choose the shade you want, 1 in 1 chance to unlock it. No flowers needed."));
      box.appendChild(t);
    }
    if (st.layer === "h") {
      const sp = tags().spell || 0;
      box.appendChild(el("p", "dy-cost", "Highlights use 1 Spellbubble a dye: you have " + sp + ". Nimue's Salon at the Galactic Bazaar trades Spellbubbles for a gold-quality flower."));
      return box;
    }
    const every = ways(f);
    const found = function (w) { return w.fs.every(function (x) { return inDex(x.name) || have(x.name); }); };
    const all = st.unfound ? every : every.filter(found);
    if (!all.length && every.length) box.appendChild(el("p", "empty", "None of the flowers for " + FAM_NAME[f] + " are in your Omnidex yet."));
    const ul = el("ul", "dy-ways");
    (st.more ? all : all.slice(0, 4)).forEach(function (w) { ul.appendChild(wayCard(w)); });
    box.appendChild(ul);
    if (all.length > 4) {
      const m = el("button", "btn small light", st.more ? "Show fewer" : "Show all " + all.length + " ways");
      m.type = "button";
      m.addEventListener("click", function () { st.more = !st.more; keep(); rerender(); });
      box.appendChild(m);
    }
    if (every.length > every.filter(found).length) box.appendChild(unfoundBtn(rerender));
    return box;
  }
  function unfoundBtn(rerender) {
    const b = el("button", "linkish dy-unfound", st.unfound ? "Hide flowers I haven't found yet" : "Show flowers I haven't found yet");
    b.type = "button";
    b.addEventListener("click", function () { st.unfound = !st.unfound; keep(); rerender(); });
    return b;
  }

  // ---------- flowers you have, Tags and bubbles ----------
  function num(val, onSet, label) {
    const i = document.createElement("input");
    i.type = "number"; i.min = "0"; i.inputMode = "numeric"; i.className = "dy-num";
    i.value = val ? String(val) : ""; i.placeholder = "0";
    i.setAttribute("aria-label", label);
    i.addEventListener("change", function () { const v = parseInt(i.value, 10); onSet(isNaN(v) || v < 0 ? 0 : v); });
    return i;
  }
  // My flowers lists the ones in your Omnidex, plus (washed out) the ones you could breed next from them.
  // With a Base colour picked, only the flowers that can make that colour.
  function inDex(name) { return !!(A.settings.plants && A.settings.plants[name]); }
  function breedable() {
    const s = {};
    if (window.PPBreed && window.PPBreed.next) window.PPBreed.next().forEach(function (x) { s[x.r + " " + x.kind] = 1; });
    return s;
  }
  function stockPanel(rerender) {
    const box = el("details", "panel dy-stock");
    if (st.stockOpen) box.open = true;
    box.addEventListener("toggle", function () { st.stockOpen = box.open; keep(); });
    const n = Object.keys(stock()).filter(function (k) { return stock()[k] > 0 && FL[k]; }).length;
    const fam = st.layer === "b" ? st.fam : null;
    const rel = {};
    if (fam) ways(fam).forEach(function (w) { w.fs.forEach(function (f) { rel[f.name] = 1; }); });
    const bred = breedable();
    box.appendChild(el("summary", null, "My picked flowers" + (fam ? " for " + FAM_NAME[fam] : "") + (n ? " (" + n + " kinds)" : "")));
    box.appendChild(el("p", "hint", (fam ? "Only the flowers that can make " + FAM_NAME[fam] + ". " : "") +
      "Flowers in your Omnidex" + (st.unfound ? "; faded ones you could breed next" : "") + ". Picked flowers, shared with the Craft toolbox (stems you plant are separate, in Breed › My beds). A dye takes 30 grey, 3 blue, 2 purple or 1 gold flower (of each, with two kinds)."));
    const groups = D.fams.map(function (f) { return { k: f, t: FAM_NAME[f], fs: [] }; }).concat([{ k: "two", t: "Two colours", fs: [] }]);
    Object.keys(FL).forEach(function (k) {
      const x = FL[k];
      if (fam && !rel[k]) return;
      if (!inDex(k) && !have(k) && !(st.unfound && bred[k])) return;   // not found yet: only with "Show flowers I haven't found yet"
      (x.cols.length > 1 ? groups[groups.length - 1] : groups[D.fams.indexOf(x.cols[0])]).fs.push(x); });
    if (!groups.some(function (g) { return g.fs.length; })) box.appendChild(el("p", "empty", fam ? "None of the flowers for " + FAM_NAME[fam] + " are in your Omnidex yet. Tick them in Omnidex › Plants › Flowers." : "Tick the flowers you have in Omnidex › Plants › Flowers."));
    groups.forEach(function (g) {
      if (!g.fs.length) return;
      const head = el("h4", "dy-sgroup");
      if (g.k !== "two") { const d = el("span", "dy-dot sm"); d.style.background = D.shades[g.k][0]; head.appendChild(d); }
      head.appendChild(document.createTextNode(" " + g.t));
      box.appendChild(head);
      const ul = el("ul", "dy-slist");
      g.fs.sort(function (a, b) { return a.grade - b.grade || a.name.localeCompare(b.name); }).forEach(function (x) {
        const li = el("li", "dy-sitem g-" + ["grey", "blue", "purple", "gold"][x.grade] + (inDex(x.name) || have(x.name) ? "" : " faded"));
        if (!inDex(x.name) && !have(x.name)) li.title = "Not in your Omnidex yet: you could breed it next";
        li.appendChild(flowerPic(x));
        const t = el("span", "dy-sname", x.name);
        if (x.cols.length > 1) t.appendChild(colDots(x));
        li.appendChild(t);
        li.appendChild(num(have(x.name), function (v) { if (v) stock()[x.name] = v; else delete stock()[x.name]; save(); rerender(); }, "How many " + x.name + " you have"));
        ul.appendChild(li);
      });
      box.appendChild(ul);
    });
    box.appendChild(unfoundBtn(rerender));
    return box;
  }
  function tagsPanel(rerender) {
    const box = el("details", "panel dy-tags");
    if (st.tagsOpen) box.open = true;
    box.addEventListener("toggle", function () { st.tagsOpen = box.open; keep(); });
    const T = tags();
    box.appendChild(el("summary", null, "Tags & bubbles"));
    const rows = [
      ["musing", "Spellbound Musing Tags", function (v) { return v >= 200 ? "Enough to choose a Base shade (200)" : (200 - v) + " more to choose a Base shade. A Base shade you already have gives 5."; }],
      ["whisper", "Spellbound Whisper Tags", function (v) { return v >= 120 ? "Enough to choose a Highlights shade (120)" : (120 - v) + " more to choose a Highlights shade."; }],
      ["spell", "Spellbubbles", function () { return "1 a Highlights dye. Nimue's Salon (Galactic Bazaar) trades them for a gold-quality flower."; }],
      ["chroma", "Resplendent Chroma Bubbles", function () { return "Unlock a Resplendent colour (limited time) on any hairstyle. A rare bonus from Spellbubble dyes."; }],
      ["since", "Spellbubble dyes since your last Chroma Bubble", function (v) { return "A Chroma Bubble is guaranteed within 102: " + Math.max(0, 102 - v) + " to go at most."; }]
    ];
    const ul = el("ul", "dy-tlist");
    rows.forEach(function (r) {
      const li = el("li", "dy-titem");
      const t = el("span", "dy-tname");
      t.appendChild(el("b", null, r[1]));
      t.appendChild(el("span", "hint", r[2](T[r[0]] || 0)));
      li.appendChild(t);
      li.appendChild(num(T[r[0]] || 0, function (v) { if (v) T[r[0]] = v; else delete T[r[0]]; save(); rerender(); }, r[1]));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  // ---------- the Dye tab (in Flowers) ----------
  function view() {
    if (!D) build();
    const root = el("div", "dy-root");
    const rerender = function () { if (window.PPBreed) window.PPBreed.render(); };
    const list = hairList();
    if (!st.hair || !HAIRS.some(function (h) { return h.slug === st.hair; }) || (!st.all && !list.some(function (h) { return h.slug === st.hair; }))) st.hair = list[0] ? list[0].slug : null;
    const top = el("div", "panel dy-pick");
    // Hairstyles as pictures in a row you can scroll sideways; tap one to pick it.
    top.appendChild(el("span", "dy-hlabel", "Hairstyle"));
    const strip = el("div", "dy-hairs");
    list.forEach(function (h) {
      const on = h.slug === st.hair;
      const b = el("button", "dy-htile" + (on ? " on" : ""));
      b.type = "button";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      const pod = el("span", "dy-hpic");
      if (h.pic) { const im = el("img"); im.alt = ""; im.loading = "lazy"; im.src = "img/wardrobe/" + h.slug + ".webp"; pod.appendChild(im); }
      b.appendChild(pod);
      b.appendChild(el("span", "dy-hname", h.name));
      b.appendChild(el("span", "dy-hcount", (count(h.slug, "b") + count(h.slug, "h")) + "/120"));
      b.addEventListener("click", function () { st.hair = h.slug; keep(); rerender(); });
      strip.appendChild(b);
    });
    top.appendChild(strip);
    // keep the picked one in view
    setTimeout(function () { const s = strip.querySelector(".on"); if (s) strip.scrollLeft = s.offsetLeft - strip.clientWidth / 2 + s.clientWidth / 2; }, 0);
    const all = el("label", "dy-all");
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = !!st.all;
    cb.addEventListener("change", function () { st.all = cb.checked; keep(); rerender(); });
    all.appendChild(cb);
    all.appendChild(document.createTextNode(" Show all hairstyles (not only the ones you own)"));
    top.appendChild(all);
    root.appendChild(top);
    if (!st.hair) { root.appendChild(el("p", "empty", "Tick the hairstyles you own in Omnidex › Wardrobe › Hair.")); return root; }
    root.appendChild(layerSeg(st.layer, function (v) { st.layer = v; keep(); rerender(); }));
    const card = el("section", "panel");
    card.appendChild(el("p", "hint", "Tap a shade once it's unlocked on this hairstyle. Tap a colour's name to plan it."));
    card.appendChild(tracker(st.hair, st.layer, function (f) { st.fam = st.fam === f ? null : f; st.more = false; keep(); rerender(); }, rerender));
    root.appendChild(card);
    root.appendChild(planPanel(st.hair, rerender));
    root.appendChild(stockPanel(rerender));
    root.appendChild(tagsPanel(rerender));
    return root;
  }

  // ---------- from Wardrobe: one hairstyle's shades in a sheet ----------
  let sheetSlug = null, sheetLayer = "b";
  function badge(slug) {
    if (!D) build();
    const n = count(slug, "b") + count(slug, "h");
    const b = el("button", "dy-badge", "🎨 " + n + "/120");
    b.type = "button";
    b.setAttribute("aria-label", "Dyes unlocked on this hairstyle: " + n + " of 120");
    b.addEventListener("click", function (e) { e.stopPropagation(); sheet(slug); });
    return b;
  }
  function closeSheet() { sheetSlug = null; const s = document.getElementById("dye-sheet"); if (s) s.hidden = true; }
  function sheet(slug) {
    if (!D) build();
    sheetSlug = slug;
    const h = HAIRS.find(function (x) { return x.slug === slug; });
    let sh = document.getElementById("dye-sheet");
    if (!sh) { sh = el("div", "craft-sheet dye-sheet"); sh.id = "dye-sheet"; sh.setAttribute("role", "dialog"); document.body.appendChild(sh); }
    sh.setAttribute("aria-label", (h ? h.name : "Hairstyle") + " dyes");
    sh.hidden = false;
    sh.replaceChildren();
    const head = el("div", "cs-head");
    head.appendChild(el("h2", null, "🎨 " + (h ? h.name : "")));
    const x = el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", closeSheet);
    head.appendChild(x);
    sh.appendChild(head);
    const re = function () { sheet(slug); };
    sh.appendChild(layerSeg(sheetLayer, function (v) { sheetLayer = v; re(); }));
    sh.appendChild(tracker(slug, sheetLayer, null, re));
    const go = el("button", "btn", "Plan a dye with flowers");
    go.type = "button";
    go.addEventListener("click", function () {
      closeSheet();
      st.hair = slug; st.layer = sheetLayer; if (!owned(h)) st.all = true; keep();
      if (window.PPBreed) window.PPBreed.setTop("dye");
      A.showView("breed");
      if (window.PPBreed) window.PPBreed.render();
      window.scrollTo(0, 0);
    });
    sh.appendChild(go);
  }

  function start() {
    A = window.PPApp;
    if (!window.PP_DATA.dye) return;
    build();
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheetSlug) closeSheet(); });
  }
  window.PPDye = { view: view, badge: badge, sheet: sheet };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
