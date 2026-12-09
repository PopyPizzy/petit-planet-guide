// Flower breeding tool: each flower's family tree, the path to a colour you want, what two parents grow,
// what you can breed next from your Omnidex, and how to lay out a bed. Pairs you find yourself are kept
// in settings.bpairs as [kind, grows, parent 1, parent 2].
(function () {
  "use strict";
  const GRADE = ["grey", "blue", "purple", "gold"];
  const TIER = ["Starter colours", "Blue (uncommon)", "Purple (rare)", "Gold (stellar)"];
  const STORE = "pp.breed.v1";
  let A = null, KINDS = [];
  const $ = function (id) { return document.getElementById(id); };
  let st = { mode: "flower", kind: null, want: null, p1: null, p2: null, open: null, more: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) { /* first time */ }
  function keep() { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* full */ } }

  // ---------- data ----------
  // KINDS: [{ kind, colours: [{ c, name, grade, pic }], pairs: [{ r, a, b, mine }] }]
  function build() {
    const P = window.PP_DATA.plants, B = window.PP_DATA.breeding || {};
    KINDS = (P.flowers || []).filter(function (g) { return B[g[0]] || g[1].some(function (e) { return e[0] > 0; }); }).map(function (g) {
      const kind = g[0];
      const colours = g[1].map(function (e) { return { c: e[1].replace(new RegExp(" " + kind + "$"), ""), name: e[1], grade: e[0] || 0, pic: e[2] }; });
      const pairs = (B[kind] || []).map(function (p) { return { r: p[0], a: p[1], b: p[2] }; });
      mine().forEach(function (m, i) { if (m[0] === kind) pairs.push({ r: m[1], a: m[2], b: m[3], mine: i }); });
      return { kind: kind, colours: colours, pairs: pairs };
    });
    if (!st.kind || !kindOf(st.kind)) st.kind = KINDS[0] && KINDS[0].kind;
  }
  function mine() { const m = A.settings.bpairs; return Array.isArray(m) ? m : []; }
  function kindOf(k) { return KINDS.find(function (x) { return x.kind === k; }); }
  function col(K, c) { return K.colours.find(function (x) { return x.c === c; }) || { c: c, name: c + " " + K.kind, grade: 0, pic: null }; }
  function has(name) { return !!(A.settings.plants && A.settings.plants[name]); }
  function pairKey(K, p) { return K.kind + ":" + p.r + ":" + p.a + ":" + p.b; }

  // Pairs you can plant now: you have both parents but not what they grow. Rarest result first.
  function next() {
    const out = [];
    KINDS.forEach(function (K) {
      K.pairs.forEach(function (p) {
        const r = col(K, p.r);
        if (has(col(K, p.a).name) && has(col(K, p.b).name) && !has(r.name)) out.push({ K: K, p: p, g: r.grade });
      });
    });
    return out.sort(function (x, y) { return y.g - x.g; });
  }
  // Every step from starter colours to `want`, parents first.
  function path(K, want) {
    const steps = [], seen = {};
    (function walk(c, depth) {
      if (seen[c] || depth > 8) return;
      seen[c] = 1;
      const p = K.pairs.find(function (x) { return x.r === c; });
      if (!p) { if (col(K, c).grade > 0) steps.push({ unknown: c }); return; }
      walk(p.a, depth + 1); walk(p.b, depth + 1);
      steps.push(p);
    })(want, 0);
    return steps;
  }

  // ---------- pieces ----------
  function pod(K, c, small) {
    const x = col(K, c), on = has(x.name);
    const box = A.el("span", "br-flower" + (on ? " on" : " miss") + (small ? " small" : ""));
    const p = A.el("span", "ppod g-" + GRADE[x.grade]);
    if (x.pic) {
      const img = A.el("img"); img.alt = ""; img.loading = "lazy"; img.decoding = "async";
      img.src = "img/plants/" + x.pic + ".webp";
      img.addEventListener("error", function () { img.replaceWith(A.icon("flower")); });
      p.appendChild(img);
    } else p.appendChild(A.icon("flower"));
    if (on) p.appendChild(A.el("span", "ptick", "✓"));
    box.appendChild(p);
    if (!small) box.appendChild(A.el("span", "plant-name", c));
    box.title = x.name + (on ? " (in your Omnidex)" : " (not in your Omnidex yet)");
    return box;
  }
  function cell(K, c) {
    const d = A.el("span", "br-cell" + (c ? "" : " br-free"));
    if (c) {
      const x = col(K, c);
      if (x.pic) { const img = A.el("img"); img.alt = c; img.src = "img/plants/" + x.pic + ".webp"; d.appendChild(img); }
      else d.appendChild(A.el("span", null, c[0]));
    }
    return d;
  }
  function grid(K, cells, n, label) {
    const w = A.el("div", "br-layout");
    const g = A.el("div", "br-grid n" + n);
    cells.forEach(function (c) { g.appendChild(cell(K, c)); });
    w.appendChild(g);
    w.appendChild(A.el("span", "br-lcap", label));
    return w;
  }
  // Two ways to plant a pair, both leaving empty tiles for the bud.
  function layouts(K, p) {
    const a = p.a, b = p.b, same = a === b;
    const box = A.el("div", "br-layouts");
    box.appendChild(grid(K, same ? [null, a, null, a, null, a, null, a, null] : [b, null, a, null, b, null, a, null, b], 3, "Diagonal: empty tile between each"));
    box.appendChild(grid(K, same ? [a, a, a, a] : [a, b, b, a], 2, "Block of 4: keep the tiles around it empty"));
    box.appendChild(A.el("p", "hint", (same ? "Plant " + a + " " + K.kind + " only." : a + " and " + b + " alternate.") +
      " Water every day; a bud can show up on any empty tile touching the pair, even diagonally."));
    return box;
  }
  function pairRow(K, p, opts) {
    opts = opts || {};
    const key = pairKey(K, p), open = opts.open != null ? opts.open : st.open === key;
    const wrap = A.el("div", "br-pairwrap" + (open ? " open" : "") + (opts.done ? " done" : ""));
    const row = A.el("button", "br-pair");
    row.type = "button";
    row.setAttribute("aria-expanded", open ? "true" : "false");
    row.appendChild(pod(K, p.a)); row.appendChild(A.el("span", "br-op", "+"));
    row.appendChild(pod(K, p.b)); row.appendChild(A.el("span", "br-op", "→"));
    row.appendChild(pod(K, p.r));
    if (opts.kindLabel) row.appendChild(A.el("span", "br-kind", K.kind));
    row.appendChild(A.el("span", "br-chev", open ? "−" : "+"));
    row.addEventListener("click", opts.onClick || function () { st.open = open ? null : key; keep(); render(); });
    wrap.appendChild(row);
    if (p.mine != null) {
      const tag = A.el("div", "br-mine");
      tag.appendChild(A.el("span", null, "Your pair"));
      const x = A.el("button", "linkish", "Remove");
      x.type = "button";
      x.addEventListener("click", function () { const m = mine().slice(); m.splice(p.mine, 1); A.settings.bpairs = m; A.saveSettings(); build(); render(); });
      tag.appendChild(x);
      wrap.appendChild(tag);
    }
    if (opts.note) wrap.appendChild(A.el("p", "hint br-note", opts.note));
    if (open) wrap.appendChild(opts.expand ? opts.expand() : layouts(K, p));
    return wrap;
  }
  function unknownRow(K, c) {
    const row = A.el("div", "br-pair br-unknown");
    row.appendChild(A.el("span", "br-q", "?")); row.appendChild(A.el("span", "br-op", "+"));
    row.appendChild(A.el("span", "br-q", "?")); row.appendChild(A.el("span", "br-op", "→"));
    row.appendChild(pod(K, c));
    return row;
  }
  function chips(list, cur, onPick, id) {
    const box = A.el("div", "plant-tabs br-chips");
    if (id) box.id = id;
    list.forEach(function (it) {
      const b = A.el("button", it.k === cur ? "active" : null);
      b.type = "button"; b.setAttribute("aria-pressed", it.k === cur ? "true" : "false");
      if (it.pic) { const img = A.el("img", "br-chipimg"); img.alt = ""; img.src = "img/plants/" + it.pic + ".webp"; b.appendChild(img); }
      b.appendChild(A.el("span", null, it.label));
      b.addEventListener("click", function () { onPick(it.k); });
      box.appendChild(b);
    });
    return box;
  }
  function colourChips(K, cur, onPick, filter) {
    return chips(K.colours.filter(filter || function () { return true; }).map(function (x) { return { k: x.c, label: x.c + (has(x.name) ? " ✓" : ""), pic: x.pic }; }), cur, onPick);
  }

  // ---------- sections ----------
  function nextPanel() {
    const box = A.el("div", "panel br-next");
    const n = next();
    const h = A.el("button", "br-nexthead");
    h.type = "button";
    h.setAttribute("aria-expanded", st.nextHide ? "false" : "true");
    h.appendChild(A.el("span", "wgsign", st.nextHide ? "+" : "−"));
    h.appendChild(A.el("span", "br-nexttitle", "Breed next"));
    h.appendChild(A.el("span", "count", String(n.length)));
    h.addEventListener("click", function () { st.nextHide = !st.nextHide; keep(); render(); });
    box.appendChild(h);
    if (st.nextHide) return box;
    if (!n.length) {
      box.appendChild(A.el("p", "hint", "Nothing to breed from what's in your Omnidex. Tick the flowers you have in Plants › Flowers, or pick a colour in \"I want…\" to see where to start."));
      return box;
    }
    box.appendChild(A.el("p", "hint", "You have both parents but not the flower they grow. Tap + for its family tree and how to plant it."));
    const show = st.more ? n : n.slice(0, 4);
    // + opens the flower's family tree and the plot pattern right under the pair; − closes it.
    show.forEach(function (x) {
      const key = pairKey(x.K, x.p), isOpen = st.nextOpen === key;
      box.appendChild(pairRow(x.K, x.p, { kindLabel: true, open: isOpen,
        onClick: function () { st.nextOpen = isOpen ? null : key; keep(); render(); },
        expand: function () {
          const d = A.el("div", "br-nextbox");
          d.appendChild(chart(x.K));
          d.appendChild(A.el("h3", "br-plot", "Plot pattern"));
          d.appendChild(layouts(x.K, x.p));
          return d;
        } }));
    });
    if (n.length > 4) {
      const m = A.el("button", "linkish br-more", st.more ? "Show fewer" : n.length - 4 + " more");
      m.type = "button";
      m.addEventListener("click", function () { st.more = !st.more; keep(); render(); });
      box.appendChild(m);
    }
    return box;
  }
  // ---------- the family tree, drawn like a breeding chart ----------
  // Rows of flowers; each pair is joined by a bracket with an arrow down to what it grows.
  // A colour sits in the row just above the first pair that needs it; starters (and colours needed
  // again further down) are repeated where a pair needs them, like a breeding chart does.
  function treeLayout(K) {
    const gen = {}, prod = {}, SL = new Map(), PX = new Map();
    K.colours.forEach(function (x) { if (x.grade === 0) gen[x.c] = 0; });
    for (let guard = 0, changed = true; changed && guard < 20; guard++) {
      changed = false;
      K.pairs.forEach(function (p) {
        if (gen[p.a] == null || gen[p.b] == null || p.a === p.r || p.b === p.r) return;
        const g = Math.max(gen[p.a], gen[p.b]) + 1;
        if (gen[p.r] == null || g < gen[p.r]) { gen[p.r] = g; prod[p.r] = p; changed = true; }
      });
    }
    const used = Object.keys(prod).map(function (c) { return prod[c]; });
    const row = {};
    Object.keys(prod).sort(function (x, y) { return gen[y] - gen[x]; }).forEach(function (c) {
      const kids = used.filter(function (p) { return p.a === c || p.b === c; });
      row[c] = kids.length ? Math.max(gen[c], Math.min.apply(null, kids.map(function (p) { return row[p.r]; })) - 1) : gen[c];
    });
    const maxRow = Math.max.apply(null, [0].concat(Object.keys(row).map(function (c) { return row[c]; })));
    const rows = [];
    const xOf = function (list, s) { return list.indexOf(s) - (list.length - 1) / 2; };
    for (let r = 0; r <= maxRow; r++) {
      const list = Object.keys(row).filter(function (c) { return row[c] === r; })
        .map(function (c) { return { c: c, from: prod[c], key: PX.get(prod[c]) }; })
        .sort(function (x, y) { return x.key - y.key; });
      const results = list.slice();
      const pending = used.filter(function (p) { return row[p.r] === r + 1; });
      pending.sort(function (x, y) {
        const ix = function (p) { const i = results.findIndex(function (s) { return s.c === p.a || s.c === p.b; }); return i < 0 ? 1e9 : i; };
        return ix(x) - ix(y);
      });
      pending.forEach(function (p) {
        const taken = [];
        const slots = [p.a, p.b].map(function (c) {
          const s = results.find(function (s) { return s.c === c && taken.indexOf(s) < 0; });
          if (s) { taken.push(s); return s; }
          return null;
        });
        [0, 1].forEach(function (i) {
          if (slots[i]) return;
          const partner = slots[1 - i];
          const s = { c: i ? p.b : p.a, from: null };
          if (partner) { let at = list.indexOf(partner) + 1; while (list[at] && list[at].extraOf === partner) at++; s.extraOf = partner; list.splice(at, 0, s); }
          else list.push(s);
          slots[i] = s;
        });
        SL.set(p, slots);
      });
      // Each parent uses the copy of its colour nearest its partner, so brackets don't cross.
      pending.forEach(function (p) {
        [0, 1].forEach(function (i) {
          const ps = SL.get(p), other = ps[1 - i], oi = list.indexOf(other);
          const cands = list.filter(function (s) { return s.c === ps[i].c && s !== other; });
          cands.sort(function (x, y) { return Math.abs(list.indexOf(x) - oi) - Math.abs(list.indexOf(y) - oi); });
          if (cands.length) ps[i] = cands[0];
        });
      });
      pending.forEach(function (p) { const ps = SL.get(p); PX.set(p, (xOf(list, ps[0]) + xOf(list, ps[1])) / 2); });
      rows.push(list);
    }
    return { rows: rows, pairs: used, slots: SL };
  }
  function drawLinks(wrap, svg, T) {
    const box = wrap.getBoundingClientRect();
    if (!box.width) return;
    let d = "";
    const level = {};
    const rel = function (el) { const r = el.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, top: r.top - box.top, bottom: r.bottom - box.top }; };
    T.pairs.forEach(function (p) {
      const ps = T.slots.get(p);
      if (!ps || !ps[0].el || !ps[1].el) return;
      const child = T.rows.reduce(function (f, list) { return f || list.find(function (s) { return s.from === p; }); }, null);
      if (!child || !child.el) return;
      const a = rel(ps[0].el), b = rel(ps[1].el), c = rel(child.pod);
      const lk = Math.round(a.bottom); level[lk] = (level[lk] || 0) + 1;
      const bar = Math.max(a.bottom, b.bottom) + 1 + level[lk] * 5, mid = (a.x + b.x) / 2, drop = c.top - 9;
      d += "M" + a.x + " " + (a.bottom + 1) + "V" + bar + "M" + b.x + " " + (b.bottom + 1) + "V" + bar + "M" + a.x + " " + bar + "H" + b.x;
      d += "M" + mid + " " + bar + "V" + drop + "H" + c.x + "V" + (c.top - 3);
      d += "M" + (c.x - 4) + " " + (c.top - 8) + "L" + c.x + " " + (c.top - 3) + "L" + (c.x + 4) + " " + (c.top - 8);
    });
    svg.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    svg.setAttribute("width", box.width); svg.setAttribute("height", box.height);
    svg.innerHTML = '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function toggleOwned(name) {
    if (!A.settings.plants || typeof A.settings.plants !== "object") A.settings.plants = {};
    if (A.settings.plants[name]) delete A.settings.plants[name]; else A.settings.plants[name] = 1;
    A.saveSettings();
    if (window.PPPlants) window.PPPlants.render();
    A.renderHome();
    render();
  }
  let redraws = [];
  function chart(K) {
    const T = treeLayout(K);
    const can = {};
    next().forEach(function (x) { if (x.K === K) can[x.p.r] = 1; });
    const sec = A.el("section", "plant-group br-chartbox");
    sec.appendChild(A.el("h3", "plant-group-head", K.kind));
    const wrap = A.el("div", "br-chart");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "br-links"); svg.setAttribute("aria-hidden", "true");
    wrap.appendChild(svg);
    T.rows.forEach(function (list) {
      const r = A.el("div", "br-row");
      list.forEach(function (s) {
        const x = col(K, s.c), on = has(x.name);
        const b = A.el("button", "br-node" + (can[s.c] && s.from ? " br-can" : ""));
        b.type = "button";
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.setAttribute("aria-label", x.name + (on ? ": in your Omnidex" : ": not yet") + ". Tap to change.");
        const f = pod(K, s.c);
        b.appendChild(f);
        b.addEventListener("click", function () { toggleOwned(x.name); });
        s.el = b; s.pod = f.firstChild;
        r.appendChild(b);
      });
      wrap.appendChild(r);
    });
    sec.appendChild(wrap);
    const legend = A.el("div", "br-legend");
    ["grey", "blue", "purple", "gold"].forEach(function (g, i) {
      const l = A.el("span", "br-leg"); l.appendChild(A.el("span", "br-dot g-" + g)); l.appendChild(document.createTextNode(["Common", "Uncommon", "Rare", "Stellar"][i])); legend.appendChild(l);
    });
    sec.appendChild(legend);
    sec.appendChild(A.el("p", "hint", "Tap a flower to tick it once it's in your Omnidex. Dotted green = you can breed it now."));
    const redraw = function () { drawLinks(wrap, svg, T); };
    redraws.push(redraw);
    requestAnimationFrame(redraw);
    return sec;
  }
  function treeView(K) {
    const box = A.el("div", "br-tree");
    box.appendChild(chart(K));
    const sec = A.el("section", "plant-group br-tier");
    sec.appendChild(A.el("h3", "plant-group-head", "How to plant each pair"));
    sec.appendChild(A.el("p", "hint", "Tap a pair for the bed layout."));
    for (let g = 1; g <= 3; g++) {
      K.colours.filter(function (x) { return x.grade === g; }).forEach(function (x) {
        const ps = K.pairs.filter(function (p) { return p.r === x.c; });
        if (!ps.length) sec.appendChild(unknownRow(K, x.c));
        ps.forEach(function (p) { sec.appendChild(pairRow(K, p)); });
      });
    }
    K.pairs.filter(function (p) { return !K.colours.some(function (x) { return x.c === p.r && x.grade > 0; }); }).forEach(function (p) { sec.appendChild(pairRow(K, p)); });
    box.appendChild(sec);
    return box;
  }
  function wantView(K) {
    const box = A.el("div");
    box.appendChild(A.el("p", "hint br-ask", "Which colour do you want?"));
    box.appendChild(colourChips(K, st.want, function (c) { st.want = c; st.open = null; keep(); render(); }, function (x) { return x.grade > 0; }));
    if (!st.want || !K.colours.some(function (x) { return x.c === st.want; })) return box;
    const steps = path(K, st.want);
    const sec = A.el("section", "plant-group br-steps");
    sec.appendChild(A.el("h3", "plant-group-head", "How to get " + st.want + " " + K.kind));
    if (has(col(K, st.want).name)) sec.appendChild(A.el("p", "hint", "✓ It's already in your Omnidex."));
    let n = 0;
    steps.forEach(function (p) {
      if (p.unknown) { sec.appendChild(A.el("p", "hint", "No known pair grows " + p.unknown + " " + K.kind + " yet.")); return; }
      n++;
      const got = has(col(K, p.r).name);
      sec.appendChild(A.el("div", "br-step", "Step " + n + (got ? " · you have " + p.r + " already" : "")));
      sec.appendChild(pairRow(K, p, { done: got }));
    });
    box.appendChild(sec);
    return box;
  }
  function parentsView(K) {
    const box = A.el("div");
    box.appendChild(A.el("p", "hint br-ask", "Parent 1"));
    box.appendChild(colourChips(K, st.p1, function (c) { st.p1 = c; st.open = null; keep(); render(); }));
    box.appendChild(A.el("p", "hint br-ask", "Parent 2"));
    box.appendChild(colourChips(K, st.p2, function (c) { st.p2 = c; st.open = null; keep(); render(); }));
    const ok = function (c) { return K.colours.some(function (x) { return x.c === c; }); };
    if (!ok(st.p1) || !ok(st.p2)) return box;
    const hits = K.pairs.filter(function (p) { return (p.a === st.p1 && p.b === st.p2) || (p.a === st.p2 && p.b === st.p1); });
    const sec = A.el("section", "plant-group br-steps");
    sec.appendChild(A.el("h3", "plant-group-head", st.p1 + " + " + st.p2));
    if (!hits.length) sec.appendChild(A.el("p", "hint", "No known pair: these two don't grow a new colour as far as we know. Found one? Add it below."));
    hits.forEach(function (p) { sec.appendChild(pairRow(K, p)); });
    box.appendChild(sec);
    return box;
  }
  function addPanel(K) {
    const box = A.el("details", "panel br-add");
    box.appendChild(A.el("summary", null, "+ Add a pair I found"));
    box.appendChild(A.el("p", "hint", "Saw a new colour grow in the game? Add it to the " + K.kind + " tree. It's saved with your other ticks."));
    function sel(label, filter) {
      const l = A.el("label", "br-field");
      l.appendChild(A.el("span", null, label));
      const s = A.el("select");
      K.colours.filter(filter || function () { return true; }).forEach(function (x) { const o = A.el("option", null, x.c); o.value = x.c; s.appendChild(o); });
      l.appendChild(s);
      box.appendChild(l);
      return s;
    }
    const a = sel("Parent 1"), b = sel("Parent 2"), r = sel("Grew", function (x) { return x.grade > 0; });
    const go = A.el("button", "br-save", "Add pair");
    go.type = "button";
    go.addEventListener("click", function () {
      if (r.value === a.value || r.value === b.value) { alert("The new colour has to be different from both parents."); return; }
      const m = mine().slice(); m.push([K.kind, r.value, a.value, b.value]);
      A.settings.bpairs = m; A.saveSettings(); build(); st.mode = "flower"; keep(); render();
    });
    box.appendChild(go);
    return box;
  }
  function rules() {
    const box = A.el("details", "panel br-rules");
    box.appendChild(A.el("summary", null, "How breeding works"));
    const ul = A.el("ul");
    [
      "Plant two flowers of the same kind touching each other, side by side or diagonally, with empty tiles around them.",
      "Water them every day. Up to 4 friends can water them too, and every watering raises the chance. Rain and snow water them, but friends still help.",
      "After the daily reset, a bud may appear on an empty tile touching the pair. Dig it up early and the pickup message tells you its colour.",
      "Each kind of flower grows at most 10 new flowers a day.",
      "Dig up new flowers so their tile is free again for the next day.",
      "Rare colours turn back into a common colour after a number of picks: blue after 7, purple after 6, gold after 5. To be safe, pick them at most 6, 5 or 4 times.",
      "Pod colour = rarity. They sell for 2 (grey), 12 (blue), 48 (purple) and 240 Dough (gold).",
      "Planted something in the wrong spot? Move it in the Planet Editor."
    ].forEach(function (t) { ul.appendChild(A.el("li", null, t)); });
    box.appendChild(ul);
    return box;
  }

  function render() {
    const root = $("br-root");
    if (!A || !root) return;
    if (!KINDS.length) build();
    const K = kindOf(st.kind);
    root.replaceChildren();
    redraws = [];
    const seg = A.el("div", "seg br-mode");
    [["flower", "Family tree"], ["want", "I want…"], ["parents", "Two parents"]].forEach(function (m) {
      const b = A.el("button", st.mode === m[0] ? "active" : null, m[1]);
      b.type = "button"; b.setAttribute("aria-pressed", st.mode === m[0] ? "true" : "false");
      b.addEventListener("click", function () { st.mode = m[0]; st.open = null; keep(); render(); });
      seg.appendChild(b);
    });
    root.appendChild(seg);
    root.appendChild(nextPanel());
    root.appendChild(chips(KINDS.map(function (x) {
      const n = x.colours.filter(function (c) { return has(c.name); }).length;
      return { k: x.kind, label: x.kind + " " + n + "/" + x.colours.length, pic: (x.colours.find(function (c) { return c.grade > 0; }) || x.colours[0]).pic };
    }), st.kind, function (k) { st.kind = k; st.want = null; st.p1 = null; st.p2 = null; st.open = null; keep(); render(); }, "br-kinds"));
    if (K) {
      root.appendChild(st.mode === "want" ? wantView(K) : st.mode === "parents" ? parentsView(K) : treeView(K));
      root.appendChild(addPanel(K));
    }
    root.appendChild(rules());
  }
  // Opens the tool on one pair (from Plan my day or Breed next).
  function open() { if (A) { A.showView("breed"); render(); } }

  function start() {
    A = window.PPApp;
    if (!window.PP_DATA.plants) return;
    build();
    render();
    A.onChange(function () { build(); if (!$("view-breed").hidden) render(); });
    window.addEventListener("resize", function () { if (!$("view-breed").hidden) redraws.forEach(function (f) { f(); }); });
    document.addEventListener("click", function (e) { if (e.target.closest('[data-tool="breed"], #plant-breed')) setTimeout(render, 0); });
  }
  window.PPBreed = { render: render, open: open, next: function () { if (!KINDS.length && A) build(); return next().map(function (x) { return { kind: x.K.kind, r: x.p.r, a: x.p.a, b: x.p.b, grade: x.g }; }); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
