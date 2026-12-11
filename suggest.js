// "Suggested for today" at the top of Cook › I want and Craft › I want, from the objectives picked in Plan my day.
// Nothing is added on its own: + Add puts it on the list, ✕ hides it until tomorrow (settings.sugX = { day, keys }).
(function () {
  "use strict";
  let A = null;
  function el(tag, cls, text) { return A.el(tag, cls, text); }
  function dayKey() { return window.PPHome && window.PPHome.dayKey ? window.PPHome.dayKey() : new Date().toISOString().slice(0, 10); }
  function objs() { return window.PPItinerary && window.PPItinerary.objectives ? window.PPItinerary.objectives() : []; }
  function dismissed() {
    let d = A.settings.sugX;
    if (!d || d.day !== dayKey()) d = A.settings.sugX = { day: dayKey(), keys: [] };
    return d;
  }
  const FOOD = { "Drink": "Drink", "Dessert": "Dessert", "Stew": "Stew", "Grilled Dish": "Grilled Dish" };
  function fam(e) { return e.replace(/ I{1,3}$/, ""); }
  function fx(r) { return (window.PP_DATA.dishFx || {})[r.name] || null; }
  function residents() { return window.PPNeighbors ? window.PPNeighbors.residents() : []; }
  function openVignettes() {
    const V = window.PP_DATA.vignettes, done = A.settings.vignettes || {};
    return V ? V.vignettes.filter(function (v) { return !done[v[0]]; }) : [];
  }

  // ---------- Cook ----------
  function cookIdeas(o) {
    const out = [], K = window.PP_DATA.dishKind || {};
    const pool = A.learnedRecipes().filter(function (r) { return !r.feast && !r.mystery && !(A.isHiddenDish && A.isHiddenDish(r)); });
    const add = function (r, why) { if (r && !out.some(function (x) { return x.name === r.name; })) out.push({ key: "cook:" + r.name, name: r.name, why: why }); };
    o.forEach(function (k) {
      if (k === "dough" && window.PPSale && window.PPSale.dishValue) {
        pool.map(function (r) { const v = window.PPSale.dishValue(r); return { r: r, v: v ? v.v : null }; }).filter(function (x) { return x.v != null; })
          .sort(function (a, b) { return b.v - a.v; }).slice(0, 3).forEach(function (x) { add(x.r, "Sells for about " + x.v + " Dough"); });
      }
      if (k === "social") residents().forEach(function (n) {
        pool.forEach(function (r) { if ((n.loved || []).indexOf(r.name) !== -1) add(r, n.name + " loves it"); });
        pool.filter(function (r) { return K[r.name] && (n.liked || []).indexOf(K[r.name]) !== -1; }).slice(0, 1)
          .forEach(function (r) { add(r, n.name + " likes " + K[r.name].toLowerCase() + "s"); });
      });
      if (k === "collect") openVignettes().forEach(function (v) {
        v[5].forEach(function (it) {
          const kind = FOOD[it[0]];
          if (!kind && it[0] !== "Any Food") return;
          const r = pool.filter(function (x) { return it[0] === "Any Food" || K[x.name] === kind; })[0];
          if (r) add(r, "For the " + v[1] + " Vignette (" + it[0] + ")");
        });
      });
      if (k === "islets") {
        const best = function (fams) {
          let b = null;
          pool.forEach(function (r) { const f = fx(r); if (!f) return; const e = f[1].filter(function (x) { return fams.indexOf(fam(x)) !== -1; })[0]; if (e && (!b || e > b.e || (e === b.e && (f[0] || 0) > b.s))) b = { r: r, e: e, s: f[0] || 0 }; });
          return b;
        };
        const lf = best(["Lightfoot"]);
        if (lf) add(lf.r, lf.e + " for the islets");
        const st = pool.filter(function (r) { const f = fx(r); return f && f[0] != null; }).sort(function (a, b) { return fx(b)[0] - fx(a)[0]; })[0];
        if (st) add(st, "Strength +" + fx(st)[0]);
      }
      if (k === "farm") pool.filter(function (r) { const f = fx(r); return f && f[1].some(function (e) { return ["Power Spread", "Quick Tilling"].indexOf(fam(e)) !== -1; }); })
        .sort(function (a, b) { return (fx(b)[0] || 0) - (fx(a)[0] || 0); }).slice(0, 2)
        .forEach(function (r) { add(r, fx(r)[1].join(", ") + " for farming"); });
    });
    const want = A.wantedDishes ? A.wantedDishes() : [];
    return out.filter(function (x) { return want.indexOf(x.name) === -1; });
  }

  // ---------- Craft ----------
  function craftIdeas(o) {
    const IC = window.PPInspo;
    if (!IC || !IC.known) return [];
    const out = [], known = IC.known().filter(function (c) { return c.mats.length && !IC.isHiddenCard(c.slug); });
    const add = function (c, why) { if (c && !out.some(function (x) { return x.slug === c.slug; })) out.push({ key: "craft:" + c.slug, slug: c.slug, name: c.name, why: why }); };
    const bySell = function (a, b) { return (IC.sellOf(b) || 0) - (IC.sellOf(a) || 0); };
    o.forEach(function (k) {
      if (k === "dough") known.slice().sort(bySell).slice(0, 3).forEach(function (c) { add(c, "Sells for " + (IC.sellOf(c) || "?") + " Dough"); });
      if (k === "social") residents().forEach(function (n) {
        (n.loved || []).forEach(function (name) { const c = known.filter(function (x) { return x.name === name; })[0]; if (c) add(c, n.name + " loves it"); });
      });
      if (k === "collect") {
        openVignettes().forEach(function (v) {
          v[5].forEach(function (it) { const c = known.filter(function (x) { return x.name === it[0]; })[0]; if (c && !(window.PPFurniture && window.PPFurniture.owned(c.slug))) add(c, "For the " + v[1] + " Vignette"); });
        });
        known.filter(function (c) { return !IC.crafted(c.slug); }).sort(bySell).slice(0, 3).forEach(function (c) { add(c, "Not crafted yet (Omnidex)"); });
      }
      if (k === "farm") known.filter(function (c) { return c.mats.some(function (m) { const t = IC.matKind(m[0]); return t === "Crops" || t === "Flowers"; }); })
        .sort(bySell).slice(0, 3).forEach(function (c) { add(c, "Uses " + c.mats.filter(function (m) { const t = IC.matKind(m[0]); return t === "Crops" || t === "Flowers"; }).map(function (m) { return m[0]; }).join(", ")); });
    });
    const want = IC.wantedPieces ? IC.wantedPieces() : [];
    return out.filter(function (x) { return want.indexOf(x.slug) === -1; });
  }

  function render(kind, host) {
    if (!A || !host) return;
    host.replaceChildren();
    const o = objs();
    if (!o.length) return;
    const gone = dismissed().keys;
    const ideas = (kind === "cook" ? cookIdeas(o) : craftIdeas(o)).filter(function (x) { return gone.indexOf(x.key) === -1; }).slice(0, 6);
    if (!ideas.length) return;
    const box = el("div", "panel sug-panel");
    box.appendChild(el("h2", null, "✨ Suggested for today"));
    box.appendChild(el("p", "hint", "From today's objectives in Plan my day. Nothing is added unless you tap + Add."));
    const ul = el("ul", "sug-list");
    ideas.forEach(function (x) {
      const li = el("li", "sug-row");
      const t = el("span", "sug-t");
      t.appendChild(el("b", null, x.name));
      t.appendChild(el("span", "sug-why", x.why));
      li.appendChild(t);
      li.appendChild(A.smallBtn("+ Add", "Add " + x.name + " to the list", function () {
        if (kind === "cook") A.wantDish(x.name); else window.PPInspo.wantPiece(x.slug);
      }, "sug-add"));
      li.appendChild(A.smallBtn("✕", "Not today", function () { dismissed().keys.push(x.key); A.saveSettings(); render(kind, host); }, "want-x"));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    host.appendChild(box);
  }

  function start() { A = window.PPApp; }
  window.PPSuggest = { render: render, cookIdeas: function () { return A ? cookIdeas(objs()) : []; }, craftIdeas: function () { return A ? craftIdeas(objs()) : []; } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
