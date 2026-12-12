// Starsea travel: zone maps drawn like the game's, what each islet holds, your ticks, and who to take along.
// Ticks live in settings.starsea (see seaState in app.js): Docked and Wandering Star stay, Surprise box clears daily.
(function () {
  "use strict";
  let A = null;
  const SS = window.PP_STARSEA;
  let sel = null; // selected islet name
  function el(tag, cls, text) { return A.el(tag, cls, text); }
  function zones() { return SS.zones.filter(function (z) { return A.zoneOpen(z); }); }
  function zone() {
    const s = A.seaState(), list = zones();
    let z = list.filter(function (x) { return x.id === s.zone; })[0];
    if (!z) z = list.filter(function (x) { return x.id === (A.settings.galaxy === "taffeh" ? "t31" : "h83"); })[0] || list[0];
    return z;
  }
  function key(z, i) { return z.id + ":" + i.n; }
  function boxes() {
    const s = A.seaState();
    if (s.box.day !== A.serverDay()) { s.box = { day: A.serverDay(), done: {} }; }
    return s.box.done;
  }
  function save() { A.saveSettings(); render(); }

  // ---------- creatures ----------
  let INDEX = null; // name -> category
  function catOf(name) {
    if (!INDEX) {
      INDEX = {};
      ["fish", "bugs", "shore"].forEach(function (k) { (window.PP_DATA[k] || []).forEach(function (r) { INDEX[r[0]] = k; }); });
    }
    return INDEX[name] || null;
  }
  // Specialties that are plants: picture and whether it's in your Omnidex. A group name ("Bellflowers") uses
  // its first pictured colour and counts as registered once any colour is.
  let PIDX = null;
  function plantOf(name) {
    if (!PIDX) {
      PIDX = {};
      const P = window.PP_DATA.plants || {};
      Object.keys(P).forEach(function (k) {
        P[k].forEach(function (g) {
          if (Array.isArray(g[1])) {
            const vs = g[1].filter(Array.isArray), pic = (vs.filter(function (v) { return v[2]; })[0] || [])[2] || null;
            vs.forEach(function (v) { PIDX[v[1]] = { pic: v[2] || pic, names: [v[1]] }; });
            const plural = g[0] + (/s$/.test(g[0]) ? "" : "s");
            const grp = { pic: pic, names: vs.map(function (v) { return v[1]; }) };
            if (!PIDX[plural]) PIDX[plural] = grp;
            if (!PIDX[g[0]]) PIDX[g[0]] = grp;
          } else PIDX[g[0]] = { pic: g[1] || null, names: [g[0]] };
        });
      });
    }
    return PIDX[name] || null;
  }
  function caught(name) { const c = catOf(name); return !!(c && A.caught[c] && A.caught[c].has(name)); }

  // ---------- companions ----------
  const JOB = { mining: "mining", wood: "woodcutting", fishing: "fishing", bugs: "bug catching", beach: "beachcombing", harvest: "harvesting" };
  const CAT_JOB = { bugs: "bugs", fish: "fishing", shore: "beach" };
  const PTS = { E: 3, A: 2, S: -4 };
  function jobs(i) {
    const main = SS.types[i.t].job, out = main ? [main] : [];
    i.c.forEach(function (n) { const j = CAT_JOB[catOf(n)]; if (j && out.indexOf(j) === -1) out.push(j); });
    return { main: main || out[0], all: out };
  }
  // The 2 residents best at this islet's work; nobody who struggles with its main job.
  function companions(i) {
    const NB = window.PPNeighbors;
    if (!NB || !NB.residents) return [];
    const j = jobs(i);
    return NB.residents().map(function (n) {
      const t = n.talents || {};
      if (t[j.main] === "S") return null;
      let sc = 0; const good = [];
      j.all.forEach(function (k) {
        const p = PTS[t[k]] || 0;
        sc += k === j.main ? 2 * p : p;
        if (t[k] === "E" || t[k] === "A") good.push(JOB[k]);
      });
      return sc > 0 ? { n: n, sc: sc, good: good } : null;
    }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 2);
  }
  function companionText(i) {
    const c = companions(i);
    if (!c.length) return null;
    return "Take " + c.map(function (x) { return x.n.name; }).join(" and ");
  }

  // ---------- render ----------
  function render() {
    const root = document.getElementById("sea-root");
    if (!root || !A) return;
    root.textContent = "";
    const s = A.seaState(), z = zone(), done = boxes();
    const lateOn = A.lateOpen(z.id, true);
    const shown = z.islets.filter(function (i) { return !i.late || lateOn; });
    if (sel && !shown.some(function (i) { return i.n === sel; })) sel = null;

    // zone picker
    const pick = el("div", "sea-zones");
    zones().forEach(function (x) {
      const b = el("button", "sea-zone" + (x.id === z.id ? " on" : ""));
      b.type = "button";
      // a seasonal zone: its snowflake badge before the name (white circle, blue flake when selected)
      const sz = x.seasonal && (A.seasons || []).filter(function (q) { return q.zone === x.id; })[0];
      if (sz) {
        const bi = el("img", "sea-zbadge"); bi.alt = ""; bi.title = sz.name;
        bi.src = x.id === z.id && sz.iconOn ? sz.iconOn : sz.icon;
        b.appendChild(bi);
      }
      b.appendChild(document.createTextNode(x.short));
      b.addEventListener("click", function () { s.zone = x.id; sel = null; save(); });
      pick.appendChild(b);
    });
    root.appendChild(pick);

    const panel = el("div", "panel sea-panel");
    panel.appendChild(el("h2", null, z.label));
    const first = z.islets.filter(function (i) { return !i.late; }), dockedFirst = first.filter(function (i) { return s.docked[key(z, i)]; }).length;
    const stars = shown.filter(function (i) { return s.star[key(z, i)]; }).length, bx = shown.filter(function (i) { return done[key(z, i)]; }).length;
    panel.appendChild(el("p", "sea-sum", "Docked " + shown.filter(function (i) { return s.docked[key(z, i)]; }).length + "/" + shown.length +
      " · Wandering Stars " + stars + "/" + shown.length + " · Surprise boxes today " + bx + "/" + shown.length));
    if (!lateOn) panel.appendChild(el("p", "hint", "4 more islets appear once you've docked at all 8 (" + dockedFirst + "/8). Tick Docked on each islet you've been to."));

    // map
    const map = el("div", "sea-map");
    map.style.backgroundImage = "url(" + z.map + ")";
    map.style.aspectRatio = String(z.ratio);
    shown.forEach(function (i) {
      const k = key(z, i), b = el("button", "sea-isl" + (s.docked[k] ? " docked" : "") + (s.star[k] ? " starred" : "") + (sel === i.n ? " sel" : ""));
      b.type = "button";
      b.style.left = i.pos[0] + "%"; b.style.top = i.pos[1] + "%";
      b.setAttribute("aria-label", i.n);
      b.title = i.n;
      if (s.docked[k]) { const im = el("img"); im.src = "icons/isl-" + i.t + ".png"; im.alt = ""; b.appendChild(im); }
      else b.appendChild(el("span", "sea-q", "?"));
      if (done[k]) { const m = el("img", "sea-mk box"); m.src = "icons/tick-box.png"; m.alt = ""; b.appendChild(m); }
      b.addEventListener("click", function () { sel = sel === i.n ? null : i.n; render(); if (sel) { const d = document.getElementById("sea-detail"); if (d) d.scrollIntoView({ behavior: "smooth", block: "nearest" }); } });
      map.appendChild(b);
    });
    panel.appendChild(map);
    panel.appendChild(el("p", "hint", sel ? "" : "Tap an islet to see what's there."));
    root.appendChild(panel);

    const i = shown.filter(function (x) { return x.n === sel; })[0];
    if (i) root.appendChild(detail(z, i));
  }

  function tick(label, on, fn, cls) {
    const b = el("button", "sea-tick " + cls + (on ? " on" : ""));
    b.type = "button";
    b.title = label;
    b.setAttribute("aria-label", label);
    const im = el("img"); im.alt = ""; im.src = "icons/tick-" + cls + (on ? "" : "-off") + ".png";
    b.appendChild(im);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.addEventListener("click", fn);
    return b;
  }

  // A picture like the Omnidex: in colour once registered, a shadow until then.
  function tile(name, src, on, fn) {
    const b = el(fn ? "button" : "div", "sea-tile" + (on ? " got" : " shadow"));
    if (fn) { b.type = "button"; b.title = name + (on ? ": registered, tap to untick" : ": tap when caught"); b.addEventListener("click", fn); }
    else b.title = name;
    const pic = el("span", "sea-pic");
    if (src) { const im = el("img"); im.src = src; im.alt = ""; im.loading = "lazy"; pic.appendChild(im); }
    else pic.appendChild(el("span", "sea-nopic", on ? name.charAt(0) : "?"));
    b.appendChild(pic);
    b.appendChild(el("span", "sea-tname", name));
    return b;
  }
  function detail(z, i) {
    const s = A.seaState(), k = key(z, i), done = boxes();
    const d = el("div", "panel sea-detail");
    d.id = "sea-detail";
    const h = el("div", "sea-head");
    const docked = !!s.docked[k];   // before your first visit only the name shows: no spoilers
    if (docked) { const im = el("img"); im.src = "icons/isl-" + i.t + ".png"; im.alt = ""; h.appendChild(im); }
    const ht = el("div");
    ht.appendChild(el("h2", null, i.n));
    if (docked) ht.appendChild(el("p", "sea-type", SS.types[i.t].label + (i.night ? " · night islet" : "") + (i.late ? " · appears after the first 8" : "")));
    h.appendChild(ht);
    d.appendChild(h);
    if (i.guess && docked) d.appendChild(el("p", "hint", "This islet shares its symbol with another one: which of the two sits here isn't confirmed yet."));

    const tk = el("div", "sea-ticks");
    tk.appendChild(tick("Docked", !!s.docked[k], function () { if (s.docked[k]) delete s.docked[k]; else s.docked[k] = 1; save(); }, "dock"));
    if (!docked) {
      d.appendChild(tk);
      d.appendChild(el("p", "hint", "Islet info stays hidden until you have docked here once. Tick Docked after your first visit."));
      return d;
    }
    tk.appendChild(tick("Wandering Star", !!s.star[k], function () { if (s.star[k]) delete s.star[k]; else s.star[k] = 1; save(); }, "star"));
    tk.appendChild(tick("Surprise box today", !!done[k], function () { if (done[k]) delete done[k]; else done[k] = 1; save(); }, "box"));
    d.appendChild(tk);

    // companions
    const c = companions(i), cs = el("div", "nb-sec");
    cs.appendChild(el("h3", null, "Take along"));
    if (c.length) {
      c.forEach(function (x) {
        const p = el("p", "sea-comp");
        p.appendChild(el("b", null, x.n.name));
        p.appendChild(document.createTextNode(x.good.length ? " is better at " + x.good.join(" and ") : ""));
        cs.appendChild(p);
      });
    } else cs.appendChild(el("p", "hint", (window.PPNeighbors && window.PPNeighbors.residents().length) ? "None of your residents is good at this islet's work." : "Neighbors who live on your planet can come along: tick them as residents in Neighbors."));
    d.appendChild(cs);

    // specialties
    const sp = el("div", "nb-sec");
    sp.appendChild(el("h3", null, "Local specialties"));
    const row = el("div", "sea-grid");
    i.spec.forEach(function (x) {
      const p = plantOf(x), own = !!(p && p.names.some(function (n) { return A.settings.plants && A.settings.plants[n]; }));
      const ore = { "Stone": 1, "Quartz": 1, "Iron Ore": 1, "Goldflux Ore": 1 }[x] ? "icons/spec-" + x.toLowerCase().replace(/ /g, "-") + ".png" : null;
      row.appendChild(tile(x, p && p.pic ? "img/plants/" + p.pic + ".webp" : ore, p ? own : true, null));
    });
    sp.appendChild(row);
    d.appendChild(sp);

    // creatures
    const cr = el("div", "nb-sec");
    const top = el("div", "sea-crhead");
    const left = i.c.filter(function (n) { return catOf(n) && !caught(n); }).length;
    top.appendChild(el("h3", null, "Creatures (" + left + " to catch)"));
    const sw = el("label", "sea-hide");
    const cb = el("input"); cb.type = "checkbox"; cb.checked = !!s.hide;
    cb.addEventListener("change", function () { s.hide = cb.checked; save(); });
    sw.appendChild(cb); sw.appendChild(document.createTextNode(" Hide caught"));
    top.appendChild(sw);
    cr.appendChild(top);
    const groups = [["bugs", "Insects"], ["fish", "Fish"], ["shore", "Shore-dwellers"]];
    groups.forEach(function (g) {
      const names = i.c.filter(function (n) { return catOf(n) === g[0] && !(s.hide && caught(n)); });
      if (!names.length) return;
      cr.appendChild(el("p", "sea-cat", g[1]));
      const r = el("div", "sea-grid");
      names.forEach(function (n) {
        const on = caught(n);
        r.appendChild(tile(n, A.artUrl({ cat: g[0], name: n }), on, function () { A.setCaught({ cat: g[0], name: n }, !on); render(); }));
      });
      cr.appendChild(r);
    });
    if (s.hide && !left) cr.appendChild(el("p", "hint", "You've caught everything here."));
    d.appendChild(cr);
    return d;
  }

  function init() {
    A = window.PPApp;
    if (!A || !SS) return;
    render();
    document.addEventListener("click", function (e) {
      const b = e.target.closest && e.target.closest('#tools-switch button[data-tool="sea"]');
      if (b) render();
    });
  }
  // The plants growing on a zone's islets that are not in your Omnidex yet.
  function zonePlants(zid) {
    const z = SS.zones.filter(function (x) { return x.id === zid; })[0], out = [];
    if (!z) return out;
    z.islets.forEach(function (i) { (i.spec || []).forEach(function (x) {
      const p = plantOf(x);
      if (!p || out.indexOf(x) !== -1) return;
      if (!p.names.some(function (n) { return A.settings.plants && A.settings.plants[n]; })) out.push(x);
    }); });
    return out;
  }
  window.PPStarsea = { render: function () { render(); }, companions: companions, companionText: companionText, zonePlants: zonePlants, islets: function () {
    const out = [];
    SS.zones.forEach(function (z) { z.islets.forEach(function (i) { out.push({ z: z, i: i }); }); });
    return out;
  } };
  if (window.PPApp) init(); else document.addEventListener("ppapp-ready", init);
})();
