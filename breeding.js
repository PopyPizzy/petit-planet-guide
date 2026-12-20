// Flower breeding tool: each flower's family tree, the path to a colour you want, what two parents grow,
// what you can breed next from your Omnidex, and how to lay out a bed. Pairs you find yourself are kept
// in settings.bpairs as [kind, grows, parent 1, parent 2].
(function () {
  "use strict";
  const GRADE = ["grey", "blue", "purple", "gold"];
  const TIER = ["Starter colours", "Blue (uncommon)", "Purple (rare)", "Gold (stellar)"];
  const STORE = "pp.breed.v1";
  let A = null, KINDS = [], ALL = null;
  const $ = function (id) { return document.getElementById(id); };
  let st = { mode: "flower", kind: null, want: null, p1: null, p2: null, open: null, more: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) { /* first time */ }
  // Planting: Crops (grow.js) | Breed flowers (Tree and My beds) | Dyes (dye.js).
  if (st.mode !== "beds") st.mode = "flower";
  if (st.top !== "dye" && st.top !== "breed") st.top = "crops";
  function keep() { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* full */ } }

  // ---------- data ----------
  // KINDS: [{ kind, colours: [{ c, name, grade, pic }], pairs: [{ r, a, b, mine }] }]
  // A clear call-out with a button to Omnidex › Plants › Flowers, where flowers are ticked.
  function omniLink(text) {
    const d = A.el("div", "br-omni");
    d.appendChild(A.el("p", null, text));
    const b = A.el("button", "btn small", "Open Omnidex › Flowers"); b.type = "button";
    b.addEventListener("click", function () { if (window.PPPlants) window.PPPlants.open("flowers"); });
    d.appendChild(b);
    return d;
  }
  function build() {
    const P = window.PP_DATA.plants, B = window.PP_DATA.breeding || {};
    // A flower with no known pairs yet (Petunia) stays out of the Tree until someone finds them.
    KINDS = (P.flowers || []).filter(function (g) { return B[g[0]] || mine().some(function (m) { return m[0] === g[0]; }); }).map(function (g) {
      const kind = g[0];
      const colours = g[1].map(function (e) { return { c: e[1].replace(new RegExp(" " + kind + "$"), ""), name: e[1], grade: e[0] || 0, pic: e[2] }; });
      const pairs = (B[kind] || []).map(function (p) { return { r: p[0], a: p[1], b: p[2] }; });
      mine().forEach(function (m, i) { if (m[0] === kind) pairs.push({ r: m[1], a: m[2], b: m[3], mine: i }); });
      return { kind: kind, colours: colours, pairs: pairs };
    });
    // "All": every flower at once, colours by their full name (e.g. "White Lily").
    ALL = { kind: "All", all: true, kinds: KINDS, colours: [], pairs: [] };
    KINDS.forEach(function (K) {
      K.colours.forEach(function (x) { ALL.colours.push({ c: x.name, name: x.name, grade: x.grade, pic: x.pic, kind: K.kind }); });
      K.pairs.forEach(function (p) { ALL.pairs.push({ r: p.r + " " + K.kind, a: p.a + " " + K.kind, b: p.b + " " + K.kind, mine: p.mine }); });
    });
    if (!Array.isArray(st.kinds)) st.kinds = st.kind === "All" ? KINDS.map(function (x) { return x.kind; }) : [st.kind || (KINDS[0] && KINDS[0].kind)];
    st.kinds = st.kinds.filter(function (k) { return KINDS.some(function (x) { return x.kind === k; }); });
  }
  function mine() { const m = A.settings.bpairs; return Array.isArray(m) ? m : []; }
  // Several flowers at once: like "All", colours by their full name.
  const COMBO = {};
  function combo(names) {
    const key = names.join(" + ");
    if (COMBO[key]) return COMBO[key];
    const C = { kind: key, all: true, kinds: [], colours: [], pairs: [] };
    KINDS.forEach(function (K) {
      if (names.indexOf(K.kind) < 0) return;
      C.kinds.push(K);
      K.colours.forEach(function (x) { C.colours.push({ c: x.name, name: x.name, grade: x.grade, pic: x.pic, kind: K.kind }); });
      K.pairs.forEach(function (p) { C.pairs.push({ r: p.r + " " + K.kind, a: p.a + " " + K.kind, b: p.b + " " + K.kind, mine: p.mine }); });
    });
    return (COMBO[key] = C);
  }
  function kindOf(k) {
    if (k === "All") return ALL;
    if (k && k.indexOf(" + ") > 0) return combo(k.split(" + "));
    return KINDS.find(function (x) { return x.kind === k; });
  }
  function curK() {
    const ks = st.kinds || [];
    if (!ks.length) return null;
    if (ks.length === KINDS.length && KINDS.length > 1) return ALL;
    if (ks.length === 1) return kindOf(ks[0]);
    return combo(KINDS.map(function (x) { return x.kind; }).filter(function (k) { return ks.indexOf(k) >= 0; }));
  }
  function fl(K, c) { return K.all ? c : c + " " + K.kind; }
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
    box.appendChild(A.el("p", "hint", (same ? "Plant " + fl(K, a) + " only." : a + " and " + b + " alternate.") +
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
      const on = typeof cur === "function" ? cur(it.k) : it.k === cur;
      const b = A.el("button", on ? "active" : null);
      b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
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
      box.appendChild(omniLink("Nothing to breed from what's in your Omnidex. Tick the flowers you have, or plan a hair dye in Dye: it tells you which colours to breed."));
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
    if (K.all) { K.kinds.forEach(function (k) { box.appendChild(chart(k)); }); return box; }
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
    sec.appendChild(A.el("h3", "plant-group-head", "How to get " + fl(K, st.want)));
    if (has(col(K, st.want).name)) sec.appendChild(A.el("p", "hint", "✓ It's already in your Omnidex."));
    let n = 0;
    steps.forEach(function (p) {
      if (p.unknown) { sec.appendChild(A.el("p", "hint", "No known pair grows " + fl(K, p.unknown) + " yet.")); return; }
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
  // ---------- My beds: flowers you have, bed layouts, and beds you're running ----------
  // settings.bstock = { "White Lily": 6, ... } (stems you own to plant; picked flowers are settings.fpicked, for Dye and Craft); settings.beds = [{ id, kind, w, h, cells, start, log }].
  // A bud grows on an empty tile touching both parents of a pair (diagonals count); every touching pair counts.
  const CAP = 10; // new flowers per kind per day
  function stock() { if (!A.settings.bstock || typeof A.settings.bstock !== "object") A.settings.bstock = {}; return A.settings.bstock; }
  function haveN(K, c) { return stock()[col(K, c).name] || 0; }
  function setHave(K, c, n) { const s = stock(), nm = col(K, c).name; if (n > 0) s[nm] = n; else delete s[nm]; A.saveSettings(); }
  function beds() { if (!Array.isArray(A.settings.beds)) A.settings.beds = []; return A.settings.beds; }
  function producer(K, c) { return K.pairs.find(function (p) { return p.r === c; }); }

  // Checkerboard: flowers on every other tile, parent 1 on even rows, parent 2 on odd rows.
  // Every empty tile inside then touches both parents.
  function checker(w, h, p) {
    const g = new Array(w * h).fill(null);
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) if ((i + j) % 2 === 0) g[i * w + j] = i % 2 === 0 ? p.a : p.b;
    return g;
  }
  // Blocks of 4 (a b / b a), each with its own ring of empty tiles: 8 bud tiles per block, and no empty
  // tile touches two different pairs. The bed is as big as the blocks need.
  function putBlock(g, w, r, c, p) { g[r * w + c] = p.a; g[r * w + c + 1] = p.b; g[(r + 1) * w + c] = p.b; g[(r + 1) * w + c + 1] = p.a; }
  function blocks(list) {
    const k = list.length, cols = Math.ceil(Math.sqrt(k)), rows = Math.ceil(k / cols), w = cols * 4, h = rows * 4;
    const g = new Array(w * h).fill(null);
    list.forEach(function (p, n) { putBlock(g, w, 1 + 4 * Math.floor(n / cols), 1 + 4 * (n % cols), p); });
    return { w: w, h: h, g: g };
  }
  // The smallest checkerboard with at least `want` bud tiles for pair p.
  function checkerFor(K, p, want) {
    let best = null;
    for (let h = 2; h <= 14; h++) for (let w = h; w <= 14; w++) {
      [[w, h], [h, w]].forEach(function (d) {
        const g = checker(d[0], d[1], p), n = buds(K, d[0], d[1], g).filter(function (b) { return b === p.r; }).length;
        if (n < want) return;
        const cost = g.filter(Boolean).length;
        if (!best || cost < best.cost || (cost === best.cost && Math.abs(d[0] - d[1]) < Math.abs(best.w - best.h))) best = { w: d[0], h: d[1], g: g, cost: cost };
      });
    }
    return best;
  }
  // What can grow on each empty tile: a colour, "?" when two different pairs touch it, or null.
  function buds(K, w, h, g) {
    return g.map(function (cell, k) {
      if (cell) return null;
      const i = Math.floor(k / w), j = k % w, n = {};
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const y = i + di, x = j + dj;
        if (y < 0 || x < 0 || y >= h || x >= w) continue;
        const c = g[y * w + x]; if (c) n[c] = (n[c] || 0) + 1;
      }
      const rs = [];
      K.pairs.forEach(function (p) { if (p.a === p.b ? n[p.a] >= 2 : n[p.a] && n[p.b]) if (rs.indexOf(p.r) < 0) rs.push(p.r); });
      return rs.length === 1 ? rs[0] : rs.length ? "?" : null;
    });
  }
  // The layout with the most bud tiles from the parents you have (blocks of 4, or a checkerboard).
  function mostFrom(K, p, have) {
    const same = p.a === p.b, k = same ? Math.floor(have.a / 4) : Math.min(Math.floor(have.a / 2), Math.floor(have.b / 2));
    let best = null;
    const consider = function (L) {
      const n = buds(K, L.w, L.h, L.g).filter(function (b) { return b === p.r; }).length, cost = L.g.filter(Boolean).length;
      if (n && (!best || n > best.n || (n === best.n && cost < best.cost))) best = { w: L.w, h: L.h, g: L.g, n: n, cost: cost };
    };
    if (k > 0) { const list = []; for (let i = 0; i < Math.min(k, 64); i++) list.push(p); consider(blocks(list)); }
    for (let h = 2; h <= 14; h++) for (let w = 2; w <= 14; w++) {
      const g = checker(w, h, p), ca = g.filter(function (c) { return c === p.a; }).length, cb = g.filter(function (c) { return c === p.b; }).length;
      if (same ? ca > have.a : ca > have.a || cb > have.b) continue;
      consider({ w: w, h: h, g: g });
    }
    return best;
  }
  // sel: the colours wanted, when they don't come from this page's own choice (one bed per species of a mixed page).
  function plan(K, sel) {
    const m = st.bmode === "one" ? "order" : st.bmode || "variety";
    const src = st.bsrc || "have";
    const PICK = sel ? sel.pick : (st.pick && st.pick[K.kind]) || {};
    const ORD = sel ? sel.order : (st.order && st.order[K.kind]) || {};
    const picked = m !== "order" ? [] : src === "have" ? Object.keys(PICK)
      : Object.keys(ORD).filter(function (c) { return ORD[c] > 0; });
    if (picked.length === 1) {
      // One colour only: the best layout for it (a checkerboard can beat blocks).
      const p = producer(K, picked[0]);
      if (!p) return { g: null, note: "Tick the colours you want." };
      if (src === "have") {
        const best = mostFrom(K, p, { a: haveN(K, p.a), b: haveN(K, p.b) });
        return best || { g: null, note: "Not enough parents: add the " + fl(K, p.a) + (p.a === p.b ? "" : " and " + fl(K, p.b)) + " you have in My stems (below)." };
      }
      // Whichever needs fewer parents: a checkerboard, or blocks of 4 (8 bud tiles each).
      const want = ORD[picked[0]], b = checkerFor(K, p, want), list = [];
      for (let n = Math.ceil(want / 8); n > 0; n--) list.push(p);
      const bl = blocks(list);
      if (!b || bl.g.filter(Boolean).length <= b.cost) return bl;
      return b;
    }
    if (m === "order" && src === "have") {
      // Your parents shared between the colours you picked, one block at a time in turn.
      const pick = PICK, left = {};
      K.colours.forEach(function (x) { left[x.c] = haveN(K, x.c); });
      const ps = Object.keys(pick).map(function (c) { return producer(K, c); }).filter(Boolean);
      if (!ps.length) return { g: null, note: "Tick the colours you want." };
      const list = [];
      for (let added = true; added && list.length < 64;) {
        added = false;
        ps.forEach(function (p) {
          const need = {}; need[p.a] = (need[p.a] || 0) + 2; need[p.b] = (need[p.b] || 0) + 2;
          if (Object.keys(need).some(function (c) { return left[c] < need[c]; })) return;
          Object.keys(need).forEach(function (c) { left[c] -= need[c]; });
          list.push(p); added = true;
        });
      }
      if (!list.length) return { g: null, note: "Not enough parents for these colours: add the stems you have in My stems (below). A block needs 2 of each parent." };
      return blocks(list);
    }
    if (m === "order") {
      const ord = ORD;
      const list = [];
      Object.keys(ord).forEach(function (c) { const p = producer(K, c); if (p && ord[c] > 0) for (let n = Math.ceil(ord[c] / 8); n > 0; n--) list.push(p); });
      if (!list.length) return { g: null, note: "Add the colours you want and how many." };
      return blocks(list);
    }
    // Most new colours: one block per pair you have the parents for and whose colour you're missing, rarest first.
    const left = {};
    K.colours.forEach(function (x) { left[x.c] = haveN(K, x.c); });
    // Colours a bed you already run can grow aren't suggested again.
    const growing = {};
    beds().forEach(function (b) {
      if (b.kind !== K.kind || !Array.isArray(b.cells)) return;
      buds(K, b.w, b.h, b.cells).forEach(function (c) { if (c && c !== "?") growing[c] = 1; });
    });
    const list = K.pairs.filter(function (p) { return !has(col(K, p.r).name) && !growing[p.r]; })
      .sort(function (x, y) { return col(K, y.r).grade - col(K, x.r).grade; })
      .filter(function (p) {
        const need = {}; need[p.a] = (need[p.a] || 0) + 2; need[p.b] = (need[p.b] || 0) + 2;
        if (Object.keys(need).some(function (c) { return left[c] < need[c]; })) return false;
        Object.keys(need).forEach(function (c) { left[c] -= need[c]; });
        return true;
      });
    if (!list.length) return { g: null, note: "No pair to plant: add the flowers you have below (2 of each parent per pair), or every colour they grow is already in your Omnidex or growing in your beds." };
    return blocks(list);
  }
  function bedGrid(K, w, h, g, bs) {
    const d = A.el("div", "br-bed");
    d.style.gridTemplateColumns = "repeat(" + w + ", minmax(0, 30px))";
    g.forEach(function (c, k) {
      const cell = A.el("span", "br-bcell" + (c ? " fl" : bs[k] ? " bud" : ""));
      const show = c || (bs[k] && bs[k] !== "?" ? bs[k] : null);
      if (show) { const x = col(K, show); if (x.pic) { const img = A.el("img"); img.alt = show; img.src = "img/plants/" + x.pic + ".webp"; cell.appendChild(img); } }
      else if (bs[k] === "?") cell.appendChild(A.el("span", null, "?"));
      cell.title = c ? fl(K, c) : bs[k] ? (bs[k] === "?" ? "Two different pairs touch this tile" : "A " + bs[k] + " bud can grow here") : "Empty";
      d.appendChild(cell);
    });
    return d;
  }
  function tally(list) { const t = {}; list.forEach(function (c) { if (c) t[c] = (t[c] || 0) + 1; }); return t; }
  function stepper(val, onSet, label) {
    const s = A.el("span", "br-step2");
    const m = A.el("button", "br-sbtn", "−"); m.type = "button"; m.setAttribute("aria-label", "Less " + label);
    // The number can be typed too: it's kept when you leave the box or press Enter.
    const v = A.el("input", "br-num");
    v.type = "text"; v.inputMode = "numeric"; v.value = String(val); v.setAttribute("aria-label", label);
    v.addEventListener("focus", function () { v.select(); });
    v.addEventListener("keydown", function (e) { if (e.key === "Enter") v.blur(); });
    v.addEventListener("change", function () {
      const n = parseInt(v.value.replace(/[^0-9]/g, ""), 10);
      if (isNaN(n) || n === val) { v.value = String(val); return; }
      onSet(n);
    });
    const p = A.el("button", "br-sbtn", "+"); p.type = "button"; p.setAttribute("aria-label", "More " + label);
    m.addEventListener("click", function () { if (val > 0) onSet(val - 1); });
    p.addEventListener("click", function () { onSet(val + 1); });
    s.appendChild(m); s.appendChild(v); s.appendChild(p);
    return s;
  }
  function stockPanel(K) {
    const box = A.el("details", "panel br-stock");
    if (st.stockOpen) box.open = true;
    box.addEventListener("toggle", function () { st.stockOpen = box.open; keep(); });
    const n = K.colours.reduce(function (s, x) { return s + haveN(K, x.c); }, 0);
    box.appendChild(A.el("summary", null, "My " + (K.all ? "" : K.kind + " ") + "stems (" + n + ")"));
    box.appendChild(A.el("p", "hint", "Stems you have to plant in beds: they can't be picked or spent. Picked flowers (for dyes and crafts) are counted apart, in Dye and the Craft toolbox."));
    const go = A.el("button", "br-golink", "Missing a colour? Tick it in Omnidex › Flowers"); go.type = "button";
    go.prepend(A.icon("flower"));
    go.addEventListener("click", function () { if (window.PPPlants) window.PPPlants.open("flowers"); });
    box.appendChild(go);
    let lastK = null;
    // Only colours registered in your Omnidex (or ones you already have stems of).
    const shown = K.colours.filter(function (x) { const nm = col(K, x.c).name; return (A.settings.plants && A.settings.plants[nm]) || haveN(K, x.c) > 0; });
    if (!shown.length) box.appendChild(omniLink("No flowers registered in your Omnidex yet: tick the ones you have first."));
    shown.forEach(function (x) {
      if (K.all && x.kind !== lastK) { lastK = x.kind; box.appendChild(A.el("div", "br-khead", x.kind)); }
      const row = A.el("div", "br-srow");
      row.appendChild(pod(K, x.c, true));
      row.appendChild(A.el("span", "br-sname", x.c));
      row.appendChild(stepper(haveN(K, x.c), function (v) { setHave(K, x.c, v); }, x.c));
      box.appendChild(row);
    });
    return box;
  }
  function planPanel(K) {
    const box = A.el("section", "plant-group br-planbox");
    box.appendChild(A.el("h3", "plant-group-head", "Plan a " + (K.all ? "mixed" : K.kind) + " bed"));
    const seg = A.el("div", "seg br-bmode");
    if (st.bmode === "one") st.bmode = "order";
    [["variety", "Most new colours"], ["order", "My order"]].forEach(function (m) {
      const on = (st.bmode || "variety") === m[0];
      const b = A.el("button", on ? "active" : null, m[1]);
      b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
      b.addEventListener("click", function () { st.bmode = m[0]; keep(); render(); });
      seg.appendChild(b);
    });
    box.appendChild(seg);
    const mode = st.bmode || "variety";
    const src = st.bsrc || "have";
    if (mode !== "variety") {
      const s2 = A.el("div", "seg br-src");
      s2.appendChild(A.el("span", "br-srclab", "Based on"));
      [["have", "My stems"], ["want", "How many I want"]].forEach(function (m) {
        const b = A.el("button", src === m[0] ? "active" : null, m[1]);
        b.type = "button"; b.setAttribute("aria-pressed", src === m[0] ? "true" : "false");
        b.addEventListener("click", function () { st.bsrc = m[0]; keep(); render(); });
        s2.appendChild(b);
      });
      box.appendChild(s2);
    }
    if (mode === "order") {
      box.appendChild(A.el("p", "hint br-ask", src === "want" ? "How many of each do you want?" : "Which colours do you want? Your parents are shared between them."));
      st.order = st.order || {}; st.pick = st.pick || {};
      const ord = st.order[K.kind] = st.order[K.kind] || {};
      const pick = st.pick[K.kind] = st.pick[K.kind] || {};
      let lastK = null;
      K.colours.filter(function (x) { return !!producer(K, x.c); }).forEach(function (x) {
        if (K.all && x.kind !== lastK) { lastK = x.kind; box.appendChild(A.el("div", "br-khead", x.kind)); }
        const row = A.el("div", "br-srow");
        row.appendChild(pod(K, x.c, true));
        row.appendChild(A.el("span", "br-sname", x.c));
        if (src === "want") row.appendChild(stepper(ord[x.c] || 0, function (v) { if (v) ord[x.c] = v; else delete ord[x.c]; keep(); render(); }, x.c));
        else {
          const on = !!pick[x.c], tg = A.el("button", "br-pick" + (on ? " on" : ""), on ? "✓" : "");
          tg.type = "button"; tg.setAttribute("aria-pressed", on ? "true" : "false"); tg.setAttribute("aria-label", "Want " + x.c);
          tg.addEventListener("click", function () { if (on) delete pick[x.c]; else pick[x.c] = 1; keep(); render(); });
          row.appendChild(tg);
        }
        box.appendChild(row);
      });
    } else box.appendChild(A.el("p", "hint", "Uses the flowers you have (below): a block of 4 for every pair you have the parents for and whose colour you're missing."));
    // Several flowers at once: one bed mixing them, or one bed per species (the default).
    const split = K.all && K.kinds.length > 1 && st.bsplit !== "single";
    if (K.all && K.kinds.length > 1) {
      const s3 = A.el("div", "seg br-split");
      [["species", "One bed per species"], ["single", "Single bed"]].forEach(function (m) {
        const on = (st.bsplit || "species") === m[0];
        const b = A.el("button", on ? "active" : null, m[1]);
        b.type = "button"; b.setAttribute("aria-pressed", on ? "true" : "false");
        b.addEventListener("click", function () { st.bsplit = m[0]; keep(); render(); });
        s3.appendChild(b);
      });
      box.appendChild(s3);
    }
    // Start beds as suggested, or start one and open it in the editor to change the suggestion.
    function startBeds(list2, edit) {
      const list = beds();
      let id = null;
      list2.forEach(function (x, i) {
        id = (Date.now() + i).toString(36);
        list.push({ id: id, kind: x.K.kind, w: x.P.w, h: x.P.h, cells: x.P.g.slice(), start: Date.now(), log: {} });
      });
      A.settings.beds = list;
      if (edit) { st.bedEdit = id; st.bedOpen = null; keep(); }
      A.saveSettings(); render();
      setTimeout(function () {
        const c = edit ? document.querySelector(".br-edit") : document.querySelector(".br-mybeds");
        if (c) window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - (edit ? 120 : 70), behavior: "smooth" });
      }, 60);
    }
    function showBed(Kb, P, title) {
      // The species stands out above its bed; the bed size is a quiet line under it.
      if (title) box.appendChild(A.el("p", "br-bsize", title));
      const bs = buds(Kb, P.w, P.h, P.g);
      box.appendChild(A.el("div", "br-khead", "Bed: " + P.w + " × " + P.h + " tiles"));
      box.appendChild(bedGrid(Kb, P.w, P.h, P.g, bs));
      box.appendChild(summary(Kb, P.g, bs, true));
      const acts = A.el("div", "br-acts");
      const ed = A.el("button", "br-save light", "Edit this bed");
      ed.type = "button";
      ed.addEventListener("click", function () { startBeds([{ K: Kb, P: P }], true); });
      const go = A.el("button", "br-save", "Start this bed");
      go.type = "button";
      go.addEventListener("click", function () { startBeds([{ K: Kb, P: P }], false); });
      acts.appendChild(ed); acts.appendChild(go);
      box.appendChild(acts);
    }
    if (split) {
      // Each species planned on its own page's terms, from the colours picked here (full names → that species' colours).
      const pickAll = (st.pick && st.pick[K.kind]) || {}, ordAll = (st.order && st.order[K.kind]) || {};
      const done = [];
      K.kinds.forEach(function (S) {
        const sel = { pick: {}, order: {} };
        S.colours.forEach(function (x) {
          if (pickAll[x.name]) sel.pick[x.c] = pickAll[x.name];
          if (ordAll[x.name]) sel.order[x.c] = ordAll[x.name];
        });
        const P = plan(S, sel);
        if (P.g) done.push({ K: S, P: P });
      });
      if (!done.length) { const P0 = plan(K); box.appendChild(A.el("p", "hint br-warn", P0.note || "Nothing to plant yet.")); return box; }
      done.forEach(function (x) { showBed(x.K, x.P, x.K.kind); });
      if (done.length > 1) {
        const acts = A.el("div", "br-acts");
        const all = A.el("button", "br-save", "Start all " + done.length + " beds");
        all.type = "button";
        all.addEventListener("click", function () { startBeds(done, false); });
        acts.appendChild(all);
        box.appendChild(acts);
      }
      return box;
    }
    const P = plan(K);
    if (P.note) box.appendChild(A.el("p", "hint br-warn", P.note));
    if (!P.g) return box;
    showBed(K, P, null);
    return box;
  }
  function summary(K, g, bs, withStock) {
    const d = A.el("div", "br-sum");
    const need = tally(g), grow = tally(bs.filter(function (b) { return b && b !== "?"; }));
    const pl = A.el("p", null);
    pl.appendChild(A.el("b", null, "Plant: "));
    pl.appendChild(document.createTextNode(Object.keys(need).map(function (c) {
      if (!withStock) return c + " ×" + need[c];
      const hv = haveN(K, c), short = need[c] - hv;
      return c + " ×" + need[c] + " (you have " + hv + (short > 0 ? ", " + short + " short" : "") + ")";
    }).join(" · ")));
    d.appendChild(pl);
    const gr = A.el("p", null);
    gr.appendChild(A.el("b", null, "Bud tiles: "));
    gr.appendChild(document.createTextNode(Object.keys(grow).map(function (c) { return c + " " + grow[c]; }).join(" · ") || "none"));
    d.appendChild(gr);
    if (bs.indexOf("?") >= 0) d.appendChild(A.el("p", "hint", "? = touches two different pairs: either could grow there."));
    d.appendChild(A.el("p", "hint", (K.all ? "At most " + CAP + " new flowers of each kind a day" : "At most " + CAP + " new " + K.kind + " a day") + ", however many bud tiles."));
    return d;
  }
  // ---------- Editing a bed by hand, like a Grow field: tap or drag to plant a colour or empty a tile ----------
  function resizeBed(b, w, h) {
    const cells = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push(x < b.w && y < b.h ? b.cells[y * b.w + x] || null : null);
    b.w = w; b.h = h; b.cells = cells;
  }
  // Undo for the bed editor: one stack per bed, kept while the app is open.
  const bedUndo = {};
  function bedSnap(b) { return JSON.stringify({ w: b.w, h: b.h, cells: b.cells }); }
  function bedEditor(K, b) {
    const box = A.el("div", "br-edit");
    const uk = b.id || b.start || "bed", stack = bedUndo[uk] || (bedUndo[uk] = []);
    const undo = A.el("button", "btn small light br-undo", "↶ Undo"); undo.type = "button";
    undo.disabled = !stack.length;
    undo.setAttribute("aria-label", "Undo the last change to this bed");
    undo.addEventListener("click", function () { const p = stack.pop(); if (!p) return; const o = JSON.parse(p); b.w = o.w; b.h = o.h; b.cells = o.cells; A.saveSettings(); render(); });
    box.undo = undo;   // goes in the bed's top line
    // Size
    const size = A.el("div", "br-esize");
    [["Width", "w"], ["Height", "h"]].forEach(function (d) {
      const l = A.el("span", "br-elab", d[0]);
      size.appendChild(l);
      size.appendChild(stepper(b[d[1]], function (v) {
        v = Math.max(1, Math.min(14, v));
        stack.push(bedSnap(b)); resizeBed(b, d[1] === "w" ? v : b.w, d[1] === "h" ? v : b.h); A.saveSettings(); render();
      }, d[0].toLowerCase()));
    });
    box.appendChild(size);
    // Brush: registered colours, colours already in the bed, and Empty
    const used = {}; b.cells.forEach(function (c) { if (c) used[c] = 1; });
    const cols = K.colours.filter(function (x) { return has(col(K, x.c).name) || used[x.c] || haveN(K, x.c) > 0; });
    if (st.brush !== "" && (st.brush == null || !cols.some(function (x) { return x.c === st.brush; }))) st.brush = cols.length ? cols[0].c : "";
    const pal = A.el("div", "br-pal");
    function brushBtn(c) {
      const btn = A.el("button", "br-brush" + (st.brush === c ? " on" : ""));
      btn.type = "button"; btn.setAttribute("aria-pressed", st.brush === c ? "true" : "false");
      if (c) { btn.appendChild(pod(K, c, true)); btn.appendChild(A.el("span", null, c)); btn.title = fl(K, c); }
      else { btn.appendChild(A.el("span", "br-erase", "✕")); btn.appendChild(A.el("span", null, "Empty")); }
      btn.addEventListener("click", function () { st.brush = c; keep(); render(); });
      pal.appendChild(btn);
    }
    cols.forEach(function (x) { brushBtn(x.c); });
    brushBtn("");
    box.appendChild(pal);
    if (!cols.length) box.appendChild(A.el("p", "hint", "Tick the colours you have in Plants (Omnidex) to plant them here."));
    box.appendChild(A.el("p", "hint", "Tap or drag over tiles to plant " + (st.brush ? fl(K, st.brush) : "nothing (empties them)") + ". Buds show where new flowers can grow."));
    // Grid
    const grid = bedGrid(K, b.w, b.h, b.cells, buds(K, b.w, b.h, b.cells));
    grid.classList.add("editing");
    grid.querySelectorAll(".br-bcell").forEach(function (c, k) { c.dataset.k = k; });
    let painting = false, changed = false, lastK = null;
    const cellEls = grid.querySelectorAll(".br-bcell");
    function paint(t) {
      const cell = t && t.closest && t.closest(".br-bcell");
      if (!cell || !grid.contains(cell)) return;
      const k = Number(cell.dataset.k);
      // A fast drag skips tiles: fill the straight line from the last one.
      if (lastK != null && lastK !== k) {
        const x0 = lastK % b.w, y0 = Math.floor(lastK / b.w), x1 = k % b.w, y1 = Math.floor(k / b.w), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let i = 1; i < n; i++) setCell(Math.round(y0 + (y1 - y0) * i / n) * b.w + Math.round(x0 + (x1 - x0) * i / n));
      }
      lastK = k;
      setCell(k);
    }
    function setCell(k) {
      const cell = cellEls[k], v = st.brush || null;
      if (b.cells[k] === v) return;
      b.cells[k] = v; changed = true;
      refresh();
    }
    // Redraw every tile (flowers and bud tiles) and the totals while painting, without rebuilding the editor.
    let sumEl = null;
    function refresh() {
      const bs = buds(K, b.w, b.h, b.cells), fresh = bedGrid(K, b.w, b.h, b.cells, bs).children;
      Array.prototype.forEach.call(cellEls, function (c, k) {
        const n = fresh[k];
        if (c.className === n.className && c.title === n.title) return;
        c.className = n.className; c.title = n.title; c.replaceChildren.apply(c, Array.from(n.childNodes));
      });
      const ns = summary(K, b.cells, bs, true);
      if (sumEl) sumEl.replaceWith(ns);
      sumEl = ns;
    }
    let before = null;
    grid.addEventListener("pointerdown", function (e) { painting = true; changed = false; lastK = null; before = bedSnap(b); e.preventDefault(); try { grid.setPointerCapture(e.pointerId); } catch (x) {} paint(e.target); });
    grid.addEventListener("pointermove", function (e) { if (painting) paint(document.elementFromPoint(e.clientX, e.clientY)); });
    function end() { if (!painting) return; painting = false; if (changed) { stack.push(before); if (stack.length > 40) stack.shift(); A.saveSettings(); render(); } }
    grid.addEventListener("pointerup", end);
    grid.addEventListener("pointercancel", end);
    box.appendChild(grid);
    sumEl = summary(K, b.cells, buds(K, b.w, b.h, b.cells), true);
    box.appendChild(sumEl);
    return box;
  }
  function dayOf(b) { const s = new Date(b.start), n = new Date(); s.setHours(0, 0, 0, 0); n.setHours(0, 0, 0, 0); return Math.round((n - s) / 86400000) + 1; }
  function myBeds() {
    const list = beds();
    const box = A.el("section", "plant-group br-mybeds");
    box.appendChild(A.el("h3", "plant-group-head", "My beds" + (list.length ? " (" + list.length + ")" : "")));
    const K0 = curK();
    if (K0) {
      const add = A.el("button", "linkish br-addbed", "+ Add a bed I planted");
      add.type = "button";
      add.addEventListener("click", function () {
        const nb = { id: Date.now().toString(36), kind: K0.kind, w: 5, h: 5, cells: [], start: Date.now(), log: {} };
        resizeBed(nb, 5, 5);
        A.settings.beds = beds().concat([nb]); st.bedEdit = nb.id; st.bedOpen = null; A.saveSettings(); keep(); render();
      });
      box.appendChild(add);
    }
    if (!list.length) { box.appendChild(A.el("p", "hint", "No bed running. Plan one below and tap \"Start this bed\", or add one you planted and draw it.")); return box; }
    list.forEach(function (b, i) {
      const K = kindOf(b.kind);
      if (!K) return;
      const card = A.el("div", "br-bedcard");
      const head = A.el("div", "br-bedhead");
      head.appendChild(A.el("b", null, "Bed " + (i + 1) + " · " + (b.kind === "All" ? "Mixed" : b.kind)));
      head.appendChild(A.el("span", "count", "day " + dayOf(b) + " · " + b.w + "×" + b.h));
      card.appendChild(head);
      const bs = buds(K, b.w, b.h, b.cells);
      const open = st.bedOpen === b.id;
      const t = A.el("button", "linkish", open ? "Hide layout" : "Show layout");
      t.type = "button";
      t.addEventListener("click", function () { st.bedOpen = open ? null : b.id; keep(); render(); });
      const editing = st.bedEdit === b.id;
      const e = A.el("button", "linkish", editing ? "Done editing" : "Edit layout");
      e.type = "button";
      e.addEventListener("click", function () { st.bedEdit = editing ? null : b.id; if (!editing) st.bedOpen = null; keep(); render(); });
      const links = A.el("div", "br-blinks");
      if (!editing) links.appendChild(t);
      links.appendChild(e);
      card.appendChild(links);
      if (editing) { const ed = bedEditor(K, b); head.appendChild(ed.undo); card.appendChild(ed); }
      else if (open) { card.appendChild(bedGrid(K, b.w, b.h, b.cells, bs)); card.appendChild(summary(K, b.cells, bs, false)); }
      card.appendChild(A.el("p", "hint", "Log what grew today:"));
      Object.keys(tally(bs.filter(function (x) { return x && x !== "?"; }))).forEach(function (c) {
        const row = A.el("div", "br-srow");
        row.appendChild(pod(K, c, true));
        row.appendChild(A.el("span", "br-sname", c + " · " + (b.log[c] || 0) + " grown"));
        row.appendChild(stepper(b.log[c] || 0, function (v) {
          const d = v - (b.log[c] || 0);
          if (v) b.log[c] = v; else delete b.log[c];
          const nm = col(K, c).name, s = stock();
          s[nm] = Math.max(0, (s[nm] || 0) + d); if (!s[nm]) delete s[nm];
          if (d > 0) { if (!A.settings.plants || typeof A.settings.plants !== "object") A.settings.plants = {}; A.settings.plants[nm] = 1; if (window.PPPlants) window.PPPlants.render(); }
          A.saveSettings(); A.renderHome(); render();
        }, c));
        card.appendChild(row);
      });
      const clr = A.el("button", "linkish br-clear", "Clear this bed");
      clr.type = "button";
      clr.addEventListener("click", function () {
        if (!confirm("Clear bed " + (i + 1) + "? What it grew stays in your flowers and Omnidex.")) return;
        A.settings.beds = beds().filter(function (x) { return x.id !== b.id; }); A.saveSettings(); render();
      });
      card.appendChild(clr);
      box.appendChild(card);
    });
    return box;
  }
  function bedsView(K) {
    const box = A.el("div", "br-beds");
    box.appendChild(myBeds());
    box.appendChild(planPanel(K));
    box.appendChild(stockPanel(K));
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
    const K = curK();
    root.replaceChildren();
    redraws = [];
    const top = A.el("div", "seg br-top");
    [["crops", "Crops"], ["breed", "Breed flowers"], ["dye", "Dyes"]].forEach(function (m) {
      const b = A.el("button", st.top === m[0] ? "active" : null, m[1]);
      b.type = "button"; b.setAttribute("aria-pressed", st.top === m[0] ? "true" : "false");
      b.addEventListener("click", function () { st.top = m[0]; keep(); render(); });
      top.appendChild(b);
    });
    root.appendChild(top);
    // Crops is What to grow: its page sits in the Planting view under these tabs.
    const crops = st.top === "crops";
    $("grow-view").hidden = !crops;
    $("br-credit").hidden = st.top !== "breed";
    if (crops) {
      if (window.PPGrow && window.PPGrow.render) window.PPGrow.render();
      return;
    }
    if (st.top === "dye") {
      if (window.PPDye) root.appendChild(window.PPDye.view());
      return;
    }
    const seg = A.el("div", "seg br-mode");
    [["flower", "Tree"], ["beds", "My beds"]].forEach(function (m) {
      const b = A.el("button", st.mode === m[0] ? "active" : null, m[1]);
      b.type = "button"; b.setAttribute("aria-pressed", st.mode === m[0] ? "true" : "false");
      b.addEventListener("click", function () { st.mode = m[0]; st.open = null; keep(); render(); });
      seg.appendChild(b);
    });
    root.appendChild(seg);
    root.appendChild(nextPanel());
    root.appendChild(chips([{ k: "All", label: "All " + ALL.colours.filter(function (c) { return has(c.name); }).length + "/" + ALL.colours.length }].concat(KINDS.map(function (x) {
      const n = x.colours.filter(function (c) { return has(c.name); }).length;
      return { k: x.kind, label: x.kind + " " + n + "/" + x.colours.length, pic: (x.colours.find(function (c) { return c.grade > 0; }) || x.colours[0]).pic };
    })), function (k) { return k === "All" ? st.kinds.length === KINDS.length : st.kinds.indexOf(k) >= 0; }, function (k) {
      // Tap to select, tap again to unselect; All selects every flower (tap again to clear).
      if (k === "All") st.kinds = st.kinds.length === KINDS.length ? [] : KINDS.map(function (x) { return x.kind; });
      else if (st.kinds.indexOf(k) >= 0) st.kinds = st.kinds.filter(function (x) { return x !== k; });
      else st.kinds = st.kinds.concat(k);
      st.want = null; st.p1 = null; st.p2 = null; st.open = null; keep(); render();
    }, "br-kinds"));
    if (!K) root.appendChild(A.el("p", "empty", "Pick one or more flowers above."));
    if (K) {
      root.appendChild(st.mode === "beds" ? bedsView(K) : treeView(K));
      if (st.mode !== "beds" && !K.all) root.appendChild(addPanel(K));
    }
    root.appendChild(rules());
  }
  // Opens the tool on one pair (from Plan my day or Breed next).
  function open() { if (A) { st.top = "breed"; keep(); A.showView("breed"); render(); } }

  function start() {
    A = window.PPApp;
    if (!window.PP_DATA.plants) return;
    build();
    render();
    A.onChange(function () { build(); if (!$("view-breed").hidden) render(); });
    document.addEventListener("ppview", function (e) { if (e.detail === "breed") { build(); render(); } });   // back arrow or links: never show a stale page
    window.addEventListener("resize", function () { if (!$("view-breed").hidden) redraws.forEach(function (f) { f(); }); });
    document.addEventListener("click", function (e) { if (e.target.closest('[data-tool="breed"], #plant-breed')) setTimeout(render, 0); });
  }
  // From Dye: the Tree of one flower, to breed a colour you're short of.
  function openTree(kind) { st.top = "breed"; st.mode = "flower"; st.kinds = [kind]; st.open = null; keep(); open(); window.scrollTo(0, 0); }
  // From Dye's "Breed it": My beds › My order › My stems, with that one colour picked.
  function openOrder(kind, colour) {
    st.top = "breed"; st.mode = "beds"; st.kinds = [kind]; st.bmode = "order"; st.bsrc = "have";
    st.pick = st.pick || {}; st.pick[kind] = {}; st.pick[kind][colour] = 1; st.open = null; keep();
    if (A) { A.showView("breed"); render(); }
    setTimeout(function () { const c = document.querySelector(".br-bmode"); if (c) window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - 90, behavior: "smooth" }); }, 60);
  }
  function setTop(t) { st.top = t; keep(); }
  // Planting › Crops (What to grow), from Plan my day, Home and the Farming level card.
  function openCrops() { st.top = "crops"; keep(); if (A) { A.showView("breed"); render(); } window.scrollTo(0, 0); }
  window.PPBreed = { render: render, open: open, openCrops: openCrops, openTree: openTree, openOrder: openOrder, setTop: setTop, stock: function () { return stock(); }, hasPairs: function (kind) { if (!KINDS.length && A) build(); return KINDS.some(function (k) { return k.kind === kind; }); },
    beds: function () { return A ? beds().map(function (b, i) { return { n: i + 1, id: b.id, kind: b.kind, day: dayOf(b) }; }) : []; },
    openBeds: function () { st.mode = "beds"; keep(); open(); }, next: function () { if (!KINDS.length && A) build(); return next().map(function (x) { return { kind: x.K.kind, r: x.p.r, a: x.p.a, b: x.p.b, grade: x.g }; }); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
