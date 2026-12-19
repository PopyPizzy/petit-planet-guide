// Neighbors: who you've met, who lives on your planet, Bond, Journey counters, Keepsakes (paid in Archiboos),
// birthdays, gifts, and the Luca effects they bring. Shown on its own page, on Home and in My planet.
(function () {
  "use strict";
  const N = window.PP_NEIGHBORS;
  let A = null;
  if (!N) return;
  const $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) { return A.el(tag, cls, text); }
  function btn(cls, text, label, onClick) {
    const b = el("button", cls, text);
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", onClick);
    return b;
  }

  // ---------- saved state ----------
  // settings.nb = { archiboos, quirky (Winter Quirky Archiboos), people: { slug: { met, lives, bond, keep, j: { gifts, requests, chats, islet, own } } } }
  function st() {
    const s = A.settings;
    if (!s.nb || typeof s.nb !== "object") {
      s.nb = { archiboos: 0, people: {} };
    }
    if (!s.nb.people) s.nb.people = {};
    if (typeof s.nb.archiboos !== "number") s.nb.archiboos = 0;
    if (typeof s.nb.quirky !== "number") s.nb.quirky = 0;
    // v230: a seasonal Neighbor's step 1 costs Winter Quirky Archiboos, so meeting them no longer ticks it.
    // Undo that old automatic tick once (a step 1 claimed by hand looks the same; it's one tap to claim again).
    if (!s.nb.q1) {
      s.nb.q1 = true;
      N.list.forEach(function (n) { const x = s.nb.people[n.slug]; if (x && x.keep === 1 && A.seasonOf("neighbor", n.slug)) x.keep = 0; });
    }
    return s.nb;
  }
  function P(slug) {
    const p = st().people;
    if (!p[slug]) p[slug] = { met: false, lives: false, bond: 1, keep: 0, j: {} };
    const x = p[slug];
    if (!x.j) x.j = {};
    if (typeof x.bond !== "number") x.bond = 1;
    if (typeof x.keep !== "number") x.keep = 0;
    return x;
  }
  // Keepsake step i+1 is paid in Archiboos, except a seasonal Neighbor's step 1: Winter Quirky Archiboos.
  // A regular Neighbor's step 1 comes free when you meet them; a seasonal one's has to be bought.
  function costKind(n, i) { return i === 0 && seasonOf(n) ? "quirky" : "archiboo"; }
  function freeSteps(n) { return seasonOf(n) ? 0 : 1; }
  function wallet(kind) { return kind === "quirky" ? "quirky" : "archiboos"; }
  function canPay(n, i) { const c = n.cost && n.cost[i]; return !!c && st()[wallet(costKind(n, i))] >= c; }
  function costTag(n, i) {
    const c = n.cost && n.cost[i], k = costKind(n, i), t = el("span", "nb-cost");
    t.appendChild(document.createTextNode(c ? String(c) : "?"));
    t.appendChild(cur(k));
    if (c && k === "quirky") t.title = c + " Winter Quirky Archiboos";
    return t;
  }
  function save() { A.saveSettings(); renderAll(); if (window.PPHome && window.PPHome.renderSeason) window.PPHome.renderSeason(); }
  const residents = function () { return N.list.filter(function (n) { return P(n.slug).lives; }); };
  const metList = function () { return N.list.filter(function (n) { return P(n.slug).met; }); };
  function spaces() { const l = A.settings.luca || 0; return 5 + [17, 24, 28, 31].filter(function (x) { return x <= l; }).length; }

  // ---------- small pieces ----------
  const CUR = { flower: "icons/cur-flower.png", sprout: "icons/cur-sprout.png", coin: "icons/cur-coin.png", archiboo: "icons/cur-archiboo.png", quirky: "icons/cur-quirky-winter.png" };
  const CUR_NAME = { flower: "", sprout: "Lucasprouts", coin: "coins", archiboo: "Archiboos", quirky: "Winter Quirky Archiboos" };
  function cur(kind) {
    const i = el("img", "nb-cur"); i.src = CUR[kind]; i.alt = CUR_NAME[kind] || ""; return i;
  }
  function amount(n, kind) {
    const s = el("span", "nb-amt");
    s.appendChild(document.createTextNode(n));
    if (CUR[kind]) s.appendChild(cur(kind));
    return s;
  }
  // A portrait; tapping it (anywhere but on its own card) opens that neighbor's card on the Neighbors page.
  function face(n, cls, noLink) {
    const i = el("img", "nb-face" + (cls ? " " + cls : ""));
    i.src = "img/neighbors/" + n.slug + ".png"; i.alt = ""; i.loading = "lazy";
    if (!noLink) {
      i.classList.add("nb-link");
      i.title = "Open " + n.name + "'s card";
      i.addEventListener("click", function (e) { e.stopPropagation(); e.preventDefault(); openCard(n.slug); });
    }
    return i;
  }
  function openCard(slug) {
    open = slug;
    A.showView("neighbors");
    renderPage();
    requestAnimationFrame(function () {
      const c = document.getElementById("nb-card-" + slug);
      if (c) c.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }
  function stepper(label, value, min, max, onStep) {
    const w = el("span", "nb-step");
    w.appendChild(btn(null, "−", label + " down", function () { onStep(-1); })).disabled = value <= min;
    w.appendChild(el("b", null, String(value)));
    w.appendChild(btn(null, "+", label + " up", function () { onStep(1); })).disabled = max != null && value >= max;
    return w;
  }
  function tick(label, on, onTap, disabled) {
    const b = btn("nb-tick" + (on ? " on" : ""), null, null, onTap);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.disabled = !!disabled;
    b.appendChild(el("span", "hd-box", on ? "✓" : ""));
    b.appendChild(el("span", null, label));
    return b;
  }
  // ---------- seasonal neighbors ----------
  // To invite one after their season: meet them twice in the Starsea (p.sea, 0-2) and reach Bond Lv. 2 before it ends.
  // their wardrobe: a shirt on its hanger in a dark circle, "+" bottom right (the rings take the card colour)
  const WARDROBE_SVG = '<svg viewBox="0 0 54 54" width="54" height="54" aria-hidden="true">' +
    '<circle class="w-dark" cx="24" cy="28" r="21"/>' +
    '<path class="w-hook" stroke-width="2.4" stroke-linecap="round" d="M21.2 14.6a2.8 2.8 0 1 1 2.8 2.8v3.2M24 20.6 14 25.6M24 20.6l10 5"/>' +
    '<path class="w-light" d="M18.5 22.2Q24 25.6 29.5 22.2L37.2 26.1Q38.8 27 38.3 28.7L36.9 33.2Q36.4 34.6 34.9 34.2L32.8 33.5V42.4Q32.8 44.6 30.6 44.6H17.4Q15.2 44.6 15.2 42.4V33.5L13.1 34.2Q11.6 34.6 11.1 33.2L9.7 28.7Q9.2 27 10.8 26.1Z"/>' +
    '<path class="w-ring" stroke-width="7.5" stroke-linecap="round" d="M44 40v9M39.5 44.5h9"/>' +
    '<path class="w-plus" stroke-width="3.4" stroke-linecap="round" d="M44 40v9M39.5 44.5h9"/></svg>';
  function seasonOf(n) { return A.seasonOf("neighbor", n.slug); }
  function seasonNeeds(n) {
    const p = P(n.slug), out = [];
    const sea = Math.min(2, p.sea || 0);
    if (sea < 2) out.push(sea ? "meet once more in the Starsea" : "meet twice in the Starsea");
    if (!p.met || p.bond < 2) out.push("reach Bond Lv. 2");
    return out;
  }
  function seasonLost(n) { const z = seasonOf(n); return !!z && A.seasonEnded(z) && !P(n.slug).lives && seasonNeeds(n).length > 0; }
  function fmtDate(ms) { return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  // What's left to do this season, for Home and Plan my day: [{ n, z, needs, daysLeft }]
  function seasonSteps() {
    const z = A.seasonNow();
    if (!z) return [];
    return N.list.filter(function (n) { return seasonOf(n) === z && !P(n.slug).lives; }).map(function (n) {
      return { n: n, z: z, needs: seasonNeeds(n), daysLeft: Math.max(0, Math.ceil((z.endMs - Date.now()) / 86400000)) };
    }).filter(function (x) { return x.needs.length; });
  }
  function seasonSec(n) {
    const z = seasonOf(n), p = P(n.slug), sec = el("div", "nb-sec");
    const h = el("div", "nb-row");
    const t = el("h3", "nb-season");
    t.appendChild(A.seasonBadge(z));
    t.appendChild(document.createTextNode(z.short + " neighbor"));
    h.appendChild(t);
    sec.appendChild(h);
    const needs = seasonNeeds(n);
    if (A.seasonEnded(z)) {
      sec.appendChild(el("p", "nb-next", p.lives ? "Lives on your planet." : needs.length ? "Can't be met any more: " + z.name + " has ended." : "You can still invite " + n.name + "."));
      return sec;
    }
    sec.appendChild(el("p", "hint", "To invite " + n.name + " after " + z.name + ", do both before " + fmtDate(z.endMs) + "."));
    const row = el("div", "nb-row");
    row.appendChild(el("span", null, "Met in the Starsea"));
    row.appendChild(stepper("Met in the Starsea", Math.min(2, p.sea || 0), 0, 2, function (d) {
      p.sea = Math.max(0, Math.min(2, (p.sea || 0) + d));
      if (p.sea && !p.met) { p.met = true; if (!p.keep) p.keep = freeSteps(n); }
      save();
    }));
    sec.appendChild(row);
    sec.appendChild(el("p", "nb-line", (p.met && p.bond >= 2 ? "✓" : "–") + " Bond Lv. 2" + (p.met ? " (now Lv. " + p.bond + ")" : "")));
    if (!needs.length) sec.appendChild(el("p", "nb-next", "✓ You can invite " + n.name + " after the season."));
    return sec;
  }
  function keepReward(n, i) {
    const k = N.keepsakes[i];
    if (k[0] === "item") return el("span", null, "Their own furniture piece");
    if (k[0] === "reaction") return el("span", null, "A Reaction");
    if (k[0] === "luca") return el("span", null, n.luca && n.luca[0] ? "Luca effect: " + n.luca[0] : "Their Luca effect");
    return amount(k[0], k[1] === "coin0" ? "" : k[1]);
  }

  // ---------- birthdays ----------
  // NiaDB gives "MM-DD"; days until the next one (0 = today).
  function daysTo(md) {
    const m = /^(\d\d)-(\d\d)$/.exec(md || "");
    if (!m) return null;
    const now = new Date(); now.setHours(0, 0, 0, 0);
    let d = new Date(now.getFullYear(), +m[1] - 1, +m[2]);
    if (d < now) d = new Date(now.getFullYear() + 1, +m[1] - 1, +m[2]);
    return Math.round((d - now) / 86400000);
  }
  function soonBirthdays() {
    return metList().map(function (n) { return { n: n, d: daysTo(n.birthday) }; })
      .filter(function (x) { return x.d !== null && x.d <= 3; })
      .sort(function (a, b) { return a.d - b.d; });
  }
  function bdayText(x) {
    return x.n.name + "'s birthday " + (x.d === 0 ? "is today!" : x.d === 1 ? "is tomorrow" : "in " + x.d + " days");
  }

  // ---------- the Neighbors page ----------
  let open = null;   // the expanded Neighbor
  function renderPage() {
    const root = $("nb-root");
    if (!root) return;
    root.replaceChildren();
    const s = st();

    // Archiboos and the head count
    const top = el("div", "panel nb-top");
    const counter = function (kind, one) {
      const key = wallet(kind), ar = el("div", "nb-arch");
      ar.appendChild(cur(kind));
      ar.appendChild(el("span", "nb-arch-label", CUR_NAME[kind]));
      const inp = el("input", "nb-arch-in");
      inp.type = "number"; inp.min = "0"; inp.inputMode = "numeric"; inp.value = s[key];
      inp.setAttribute("aria-label", CUR_NAME[kind] + " you have");
      inp.addEventListener("change", function () { s[key] = Math.max(0, parseInt(inp.value, 10) || 0); save(); });
      const w = el("span", "nb-step");
      w.appendChild(btn(null, "−", "One " + one + " less", function () { s[key] = Math.max(0, s[key] - 1); save(); }));
      w.appendChild(inp);
      w.appendChild(btn(null, "+", "One " + one + " more", function () { s[key] += 1; save(); }));
      ar.appendChild(w);
      top.appendChild(ar);
    };
    counter("archiboo", "Archiboo");
    const seasonal = N.list.some(function (n) { return seasonOf(n); });
    if (seasonal) counter("quirky", "Winter Quirky Archiboo");
    top.appendChild(el("p", "hint", "Archiboos pay for Keepsakes" + (seasonal ? "; a seasonal Neighbor's first step takes Winter Quirky Archiboos" : "") + ". Steps you can afford light up."));
    top.appendChild(el("p", "nb-counts", "Residents " + residents().length + "/" + spaces() + " · Met " + metList().length + "/" + N.list.length));
    root.appendChild(top);

    // residents first, then met, then not met yet
    const order = N.list.slice().sort(function (a, b) {
      const r = function (n) { const p = P(n.slug); return p.lives ? 0 : p.met ? 1 : 2; };
      return r(a) - r(b);
    });
    let lastGroup = -1;
    order.forEach(function (n) {
      const p = P(n.slug), g = p.lives ? 0 : p.met ? 1 : 2;
      if (g !== lastGroup) {
        const gt = el("h2", "section-title nb-group", ["Living on my planet", "Met", "Not met yet"][g]);
        gt.insertBefore(A.icon("sparkle"), gt.firstChild);
        root.appendChild(gt);
        lastGroup = g;
      }
      root.appendChild(card(n));
    });
  }

  function card(n) {
    const p = P(n.slug), s = st(), isOpen = open === n.slug;
    const c = el("div", "panel nb-card" + (p.met ? "" : " unmet") + (isOpen ? " open" : ""));
    c.id = "nb-card-" + n.slug;
    const head = btn("nb-head", null, null, function () { open = isOpen ? null : n.slug; renderPage(); });
    head.setAttribute("aria-expanded", isOpen ? "true" : "false");
    head.appendChild(face(n, null, true));
    const id = el("span", "nb-id");
    const nm = el("span", "nb-name", n.name + " ");
    if (seasonOf(n)) nm.appendChild(A.seasonBadge(seasonOf(n)));
    id.appendChild(nm);
    const sub = [];
    const sz = seasonOf(n);
    if (sz && seasonLost(n)) sub.push("Can't be met any more");
    else if (p.met) sub.push("Bond Lv. " + p.bond + " · " + (N.bondTitle[p.bond] || ""));
    else sub.push("Not met yet");
    if (n.galaxy) sub.push(n.galaxy.charAt(0).toUpperCase() + n.galaxy.slice(1));
    id.appendChild(el("span", "nb-sub", sub.join(" · ")));
    head.appendChild(id);
    // the next Keepsake you can afford is worth a nudge even when the card is closed
    if (p.met && p.keep < 11 && canPay(n, p.keep)) head.appendChild(el("span", "nb-badge", "Keepsake ✓"));
    head.appendChild(el("span", "nb-chev", isOpen ? "▴" : "▾"));
    c.appendChild(head);
    // their own wardrobe: the shirt-on-hanger icon, top right; labelled when open
    if (p.met && window.PPWardrobe && window.PPWardrobe.nbCount) {
      const wc = window.PPWardrobe.nbCount(n.slug);
      if (wc.total) {
        c.classList.add("has-nbw");
        const wb = btn("nb-wbtn", null, n.name + "'s wardrobe: " + wc.n + " of " + wc.total + " pieces", function () { window.PPWardrobe.openFor(n.slug, n.name); });
        const ico = el("span", "nb-wico");
        ico.innerHTML = WARDROBE_SVG;
        wb.appendChild(ico);
        if (isOpen) {
          wb.classList.add("lab");
          wb.prepend(el("span", "nb-wlab", "Their wardrobe" + (wc.n ? " " + wc.n + "/" + wc.total : "")));
        }
        c.appendChild(wb);
      }
    }
    if (!isOpen) return c;

    const body = el("div", "nb-body");
    // Met / lives here
    const ticks = el("div", "nb-ticks");
    ticks.appendChild(tick("Met", p.met, function () {
      p.met = !p.met; if (!p.met) p.lives = false; if (p.met && !p.keep) p.keep = freeSteps(n); save();
    }));
    const full = !p.lives && residents().length >= spaces();
    ticks.appendChild(tick("Lives on my planet", p.lives, function () { p.lives = !p.lives; if (p.lives) p.met = true; save(); }, full));
    body.appendChild(ticks);
    if (full) body.appendChild(el("p", "hint", "Your planet is full (" + spaces() + " spaces). More at Luca Arbor Lv. 17, 24, 28 and 31."));
    if (n.birthday) {
      const d = daysTo(n.birthday);
      body.appendChild(el("p", "nb-line", "🎂 Birthday " + fmtDay(n.birthday) + (d <= 3 ? " — " + (d === 0 ? "today!" : "in " + d + " day" + (d > 1 ? "s" : "")) : "")));
    }
    if (seasonOf(n)) body.appendChild(seasonSec(n));
    if (!p.met) { c.appendChild(body); return c; }

    // Bond
    const bond = el("div", "nb-sec");
    const bh = el("div", "nb-row");
    bh.appendChild(el("h3", null, "Bond"));
    bh.appendChild(el("span", "nb-title", N.bondTitle[p.bond] || ""));
    bh.appendChild(stepper("Bond level", p.bond, 1, N.bondMax, function (d) { p.bond = Math.min(N.bondMax, Math.max(1, p.bond + d)); save(); }));
    bond.appendChild(bh);
    if (p.bond < N.bondMax) bond.appendChild(el("p", "nb-next", "Lv. " + (p.bond + 1) + ": " + N.bondUnlock[p.bond + 1]));
    else bond.appendChild(el("p", "nb-next", "Top Bond reached ✦"));
    body.appendChild(bond);

    // Journey
    const jr = el("div", "nb-sec");
    jr.appendChild(el("h3", null, "Journey"));
    const branches = N.journey.concat(n.own ? [{ key: "own", label: n.own.label, task: n.own.task, titles: n.own.titles, steps: n.own.steps, ico: n.slug }] : []);
    jr.appendChild(sky(n, p, branches));
    const all = el("details", "nb-all");
    all.appendChild(el("summary", null, "All Journey steps"));
    const ul = el("ul", "nb-steps");
    branches.forEach(function (b) {
      const v = p.j[b.key] || 0;
      b.steps.forEach(function (x) {
        const li = el("li", v >= x[0] ? "done" : null);
        li.appendChild(el("span", null, (v >= x[0] ? "✓ " : "") + b.label + " " + x[0]));
        if (x[1]) li.appendChild(amount(x[1], x[2]));
        ul.appendChild(li);
      });
    });
    all.appendChild(ul);
    jr.appendChild(all);
    body.appendChild(jr);

    // Keepsakes
    const ks = el("div", "nb-sec");
    const kh = el("div", "nb-row");
    kh.appendChild(el("h3", null, "Keepsakes"));
    kh.appendChild(el("span", "nb-title", p.keep + "/11"));
    ks.appendChild(kh);
    if (p.keep < 11) {
      const cost = n.cost && n.cost[p.keep], key = wallet(costKind(n, p.keep));
      const can = canPay(n, p.keep);
      const nx = el("div", "nb-keep" + (can ? " can" : ""));
      const t = el("span", "nb-kt");
      t.appendChild(el("b", null, "Step " + (p.keep + 1) + ": "));
      t.appendChild(keepReward(n, p.keep));
      nx.appendChild(t);
      nx.appendChild(costTag(n, p.keep));
      nx.appendChild(btn("btn small", "Claimed", "Mark step " + (p.keep + 1) + " as claimed", function () {
        if (cost) s[key] = Math.max(0, s[key] - cost);
        p.keep += 1; save();
      }));
      ks.appendChild(nx);
      if (can) ks.appendChild(el("p", "nb-next", "You have enough " + CUR_NAME[costKind(n, p.keep)] + " for this one."));
    } else ks.appendChild(el("p", "nb-next", "All Keepsakes claimed ✦"));
    if (p.keep > freeSteps(n)) ks.appendChild(btn("linkish", "Undo last step", "Undo the last Keepsake step", function () {
      p.keep -= 1;
      const back = n.cost && n.cost[p.keep];
      if (back) s[wallet(costKind(n, p.keep))] += back;
      save();
    }));
    const ka = el("details", "nb-all");
    ka.appendChild(el("summary", null, "All 11 steps"));
    const kl = el("ul", "nb-steps");
    N.keepsakes.forEach(function (k, i) {
      const li = el("li", i < p.keep ? "done" : null);
      li.appendChild(el("span", null, (i < p.keep ? "✓ " : "") + (i + 1) + ". "));
      li.appendChild(keepReward(n, i));
      if (i >= freeSteps(n)) li.appendChild(costTag(n, i));
      kl.appendChild(li);
    });
    ka.appendChild(kl);
    ks.appendChild(ka);
    if (n.luca) ks.appendChild(el("p", "hint", "Step 11 — " + (n.luca[0] ? n.luca[0] + ": " : "") + n.luca[1]));
    body.appendChild(ks);

    // Talents: how good they are at each islet job (Expert, Enthusiast, Struggles); no mention = not listed
    if (n.talents && Object.keys(n.talents).length) {
      const tl = el("div", "nb-sec");
      tl.appendChild(el("h3", null, "Talents"));
      const row = el("div", "nb-chips");
      TALENT_ORDER.forEach(function (k) {
        const v = n.talents[k];
        if (!v) return;
        row.appendChild(el("span", "nb-chip tal-" + v, TALENT_ICON[k] + " " + TALENT_NAME[k] + " " + TALENT_LEVEL[v]));
      });
      tl.appendChild(row);
      body.appendChild(tl);
    }

    // Gifts
    const gf = el("div", "nb-sec");
    gf.appendChild(el("h3", null, "Gifts"));
    if (n.loved.length || n.liked.length) gf.appendChild(giftIdeas(n));
    if (!n.loved.length && !n.liked.length) gf.appendChild(el("p", "hint", "Gift lists are on their way from NiaDB."));
    if (n.loved.length) {
      const p2 = el("p", "nb-gifts");
      p2.appendChild(el("b", null, "Loves: "));
      n.loved.forEach(function (name, i) {
        if (i) p2.appendChild(document.createTextNode(", "));
        p2.appendChild(document.createTextNode(name));
      });
      gf.appendChild(p2);
    }
    // Likes and dislikes are kinds of things (colours, styles, dish types), shown as chips
    [["Likes", n.liked, ""], ["Dislikes", n.disliked || [], " no"]].forEach(function (g) {
      if (!g[1].length) return;
      const row = el("div", "nb-chips");
      row.appendChild(el("b", null, g[0]));
      g[1].forEach(function (x) { row.appendChild(el("span", "nb-chip" + g[2], x)); });
      gf.appendChild(row);
    });
    if (n.bff && window.PPWardrobe) gf.appendChild(btn("btn small light", "BFF Outfit in the Wardrobe", null, function () { window.PPWardrobe.open(n.bff); }));
    body.appendChild(gf);

    c.appendChild(body);
    return c;
  }
  // ---------- gift ideas on the card: one dish, one craft, one item as it is ----------
  // Each line: the best idea first (something they love, else something they like; what you can make now first).
  // ✕ shows the next one; skips are kept for the day in settings.giftX, like Cook › I want.
  const COLOURS = ["Black", "White", "Red", "Orange", "Yellow", "Green", "Teal", "Blue", "Purple", "Pink", "Brown", "Grey", "Gold"];
  const ITEM_TYPE = {
    "Dress": function (p) { return p.type === "onepiece" && /Dress|Gown|Nightgown|Robe|Qipao|Hanfu/.test(p.name); },
    "Headwear": function (p) { return /Hat|Cap\b|Beret|Hood|Crown|Headband|Helmet|Beanie|Bonnet|Hairpin|Hair Clip|Tiara|Headdress|Bandana/.test(p.name); },
    "Glasses": function (p) { return /Glasses|Spectacles|Goggles|Monocle/.test(p.name); }
  };
  const FURN_TYPE = { "Bathtub": /Bathtub|Bath Tub/, "Fridge": /Fridge|Refrigerator/, "Plushie": /Plush/, "Water Feature": /Fountain|Pond|Waterfall|Aquarium/,
    "Farm Decor": /Scarecrow|Haystack|Hay Bale|Windmill|Wheelbarrow|Farm/, "Street Decor": /Streetlamp|Street Lamp|Signpost|Mailbox|Street/ };
  function colourLike(text, liked, disliked) {
    const words = COLOURS.filter(function (c) { return new RegExp("\\b" + c + "\\b").test(text); });
    if (words.some(function (c) { return disliked.indexOf(c) !== -1; })) return false;
    if (words.length > 1 && liked.indexOf("Multicolor") !== -1) return "Multicolor";
    return words.filter(function (c) { return liked.indexOf(c) !== -1; })[0] || null;
  }
  // Things you give as they are: Omnidex creatures and plants you've registered, clothes you own, furniture you own that isn't crafted.
  function itemGiftIdeas(n) {
    const loved = n.loved || [], liked = n.liked || [], dis = n.disliked || [], out = [], seen = {};
    const add = function (name, love, cat, from) { if (seen[name]) return; seen[name] = 1; out.push({ name: name, love: love, cat: cat, info: from }); };
    // Plants (crops, fruit, flowers, wild plants, mushrooms) registered in the Omnidex
    const reg = A.settings.plants || {}, PL = window.PP_DATA.plants || {};
    const fruit = (PL.fruit || []).map(function (e) { return e[0]; });
    const flowers = []; (PL.flowers || []).forEach(function (g) { g[1].forEach(function (e) { flowers.push(e[1]); }); });
    Object.keys(reg).forEach(function (name) {
      if (!reg[name] || /^\?\?\?/.test(name)) return;
      if (loved.indexOf(name) !== -1) { add(name, true, null, "in your Omnidex"); return; }
      if (fruit.indexOf(name) !== -1 && liked.indexOf("Tree Fruit") !== -1 && !/Bamboo|Cactus/.test(name)) add(name, false, "Tree Fruit", "fruit in your Omnidex");
      else if (/Bamboo/.test(name) && liked.indexOf("Bamboo") !== -1) add(name, false, "Bamboo", "in your Omnidex");
      else if (flowers.indexOf(name) !== -1) {
        const c = colourLike(name, liked, dis);
        if (liked.indexOf("Flower") !== -1 && c !== false) add(name, false, "Flower", "flower in your Omnidex");
        else if (c) add(name, false, c, "flower in your Omnidex");
      }
    });
    // Creatures caught
    const D = A.data, C = A.caught;
    [["fish", "Aquatic Creature"], ["bugs", null], ["shore", "Shore-Dweller"]].forEach(function (k) {
      if (!D[k[0]] || !C[k[0]] || (k[1] && dis.indexOf(k[1]) !== -1)) return;
      D[k[0]].forEach(function (it) {
        if (!C[k[0]].has(it.name)) return;
        if (loved.indexOf(it.name) !== -1) add(it.name, true, null, "caught");
        else if (k[1] && liked.indexOf(k[1]) !== -1) add(it.name, false, k[1], "caught");
        else if (k[0] === "bugs" && liked.indexOf("Beetle") !== -1 && /Beetle|Kabuto/.test(it.name)) add(it.name, false, "Beetle", "caught");
      });
    });
    // Furniture you own that has no craft recipe
    const F = window.PPFurniture;
    if (F && F.pieces) F.pieces().forEach(function (p) {
      if (p.craft || !F.owned(p.slug) || p.sub === "Crafting Tables") return; // those can't be gifted
      if (loved.indexOf(p.name) !== -1) { add(p.name, true, null, "furniture you own"); return; }
      const k = Object.keys(FURN_TYPE).filter(function (x) { return liked.indexOf(x) !== -1 && FURN_TYPE[x].test(p.name + " " + (p.sub || "")); })[0];
      if (k && dis.indexOf(k) === -1) add(p.name, false, k, "furniture you own");
    });
    // Clothes you own (not your starting outfit's basics: those count as owned for everyone)
    const W = window.PPWardrobe;
    if (W && W.pieces) W.pieces().forEach(function (p) {
      if (!A.settings.wardrobe || !A.settings.wardrobe[p.slug]) return;
      if (loved.indexOf(p.name) !== -1) { add(p.name, true, null, "clothes you own"); return; }
      const c = colourLike(p.color || "", liked, dis);
      if (c === false) return;
      const k = Object.keys(ITEM_TYPE).filter(function (x) { return liked.indexOf(x) !== -1 && ITEM_TYPE[x](p); })[0];
      if (k || c) add(p.name, false, k || c, "clothes you own");
    });
    return out.sort(function (a, b) { return (b.love ? 1 : 0) - (a.love ? 1 : 0); });
  }
  const GIFT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 10.2h7.1v10.3H6.2A2.2 2.2 0 0 1 4 18.3Zm8.9 0H20v8.1a2.2 2.2 0 0 1-2.2 2.2h-4.9ZM3 7.6A1.6 1.6 0 0 1 4.6 6h14.8A1.6 1.6 0 0 1 21 7.6v.9a.9.9 0 0 1-.9.9H3.9a.9.9 0 0 1-.9-.9ZM12 6c-1.3-2.6-3.4-3.6-4.8-3a1.8 1.8 0 0 0-.2 3Zm0 0c1.3-2.6 3.4-3.6 4.8-3a1.8 1.8 0 0 1 .2 3Z"/></svg>';
  // 48h rest: a gift given to a Neighbor isn't suggested to them again the next two game days.
  // settings.giftLog = { slug: { "dish:Name": "YYYY-MM-DD" } }
  function dayNo(k) { return Math.round(Date.parse(k + "T00:00:00Z") / 86400000); }
  function resting(slug, id) {
    const L = A.settings.giftLog, k = L && L[slug] && L[slug][id];
    if (!k) return false;
    const d = dayNo(today().day) - dayNo(k);
    return d >= 1 && d <= 2;
  }
  function logGift(slug, id, on) {
    if (!id) return;
    const L = A.settings.giftLog = A.settings.giftLog || {}, m = L[slug] = L[slug] || {}, now = dayNo(today().day);
    Object.keys(m).forEach(function (x) { if (now - dayNo(m[x]) > 2) delete m[x]; });
    if (on) m[id] = today().day; else delete m[id];
  }
  // [key, label, ideas, empty text, add (or null), add label, already on the list?, what Gift takes out of your inventory]
  // Ideas resting after a recent gift are left out (today's gift stays, so it can be undone).
  function ideaLines(n) {
    const IC = window.PPInspo, dd = today(), given = dd.idea ? dd.idea[n.slug] : null;
    const lines = [
      ["dish", "Dish", A.dishGiftIdeas ? A.dishGiftIdeas(n) : [], "No recipe you've learned makes a dish " + n.name + " loves or likes yet.",
        function (it) { if (A.wantDish) A.wantDish(it.name); }, "Add to Cook › Plan a dish",
        function (it) { return A.wantedDishes ? A.wantedDishes().indexOf(it.name) !== -1 : false; },
        function (it) { const m = A.madeNames ? A.madeNames() : {}; return m[it.name] ? { kind: "dish", key: it.name } : it.ready ? { kind: "cook", key: it.name } : false; }],
      ["craft", "Craft", IC && IC.pieceGiftIdeas ? IC.pieceGiftIdeas(n) : [], "No Inspo Card you own makes something " + n.name + " loves or likes yet.",
        function (it) { if (IC.wantPiece) IC.wantPiece(it.c.slug); }, "Add to Craft › Plan a piece",
        function (it) { return IC.wantedPieces ? IC.wantedPieces().indexOf(it.c.slug) !== -1 : false; },
        function (it) { const sh = IC.shelf ? IC.shelf() : {}; return sh[it.c.slug] > 0 ? { kind: "piece", key: it.c.slug } : it.ready ? { kind: "craft", key: it.c.slug } : false; }],
      ["item", "Item", itemGiftIdeas(n), "Nothing in your Omnidex, wardrobe or furniture that " + n.name + " loves or likes yet.", null, null, null,
        function (it) { return A.basketHas && A.basketHas(it.name) ? { kind: "basket", key: it.name } : null; }]
    ];
    lines.forEach(function (L) { const before = L[2].length; L[2] = L[2].filter(function (x) { const id = L[0] + ":" + x.name; return id === given || !resting(n.slug, id); }); if (before && !L[2].length) L[3] = "Given recently: suggested again after 2 days."; });
    return lines;
  }
  function skips() {
    const day = window.PPHome && window.PPHome.dayKey ? window.PPHome.dayKey() : "";
    let gx = A.settings.giftX;
    if (!gx || gx.day !== day) gx = A.settings.giftX = { day: day, x: {} };
    return gx;
  }
  function giftIdeas(n) {
    const box = el("div", "nb-ideas" + (n.galaxy ? " g-" + n.galaxy : ""));
    const gx = skips(), lines = ideaLines(n);
    // One gift a day: once given, only the idea you gave stays ticked (tap it to undo); the others wait for tomorrow.
    const done = gifted(n.slug), dd = today(), given = done && dd.idea ? dd.idea[n.slug] : null;
    if (done) {
      const msg = el("p", "nb-idea-done", "✓ Gift given today" + (given ? ": " + given.slice(given.indexOf(":") + 1) : "") + ". One gift a day. ");
      if (!given) msg.appendChild(btn("linkish", "Undo", "Undo today's gift to " + n.name, function () { setGift(n.slug, false); }));
      box.appendChild(msg);
    }
    lines.forEach(function (L) {
      const key = "card-" + L[0] + ":" + n.slug, all = L[2];
      let skip = gx.x[key] || 0;
      if (skip >= all.length) skip = 0;
      let it = all[skip];
      // the idea you gave today stays on its line
      if (given && given.indexOf(L[0] + ":") === 0) all.forEach(function (x) { if (L[0] + ":" + x.name === given) it = x; });
      const row = el("div", "nb-idea" + (it && it.ready ? " ready" : ""));
      row.appendChild(el("span", "nb-idea-k", L[1]));
      const t = el("span", "gift-t");
      if (!it) { t.appendChild(el("span", "gift-why", L[3])); row.appendChild(t); box.appendChild(row); return; }
      t.appendChild(el("b", null, it.name));
      t.appendChild(el("span", "gift-why", (it.love ? "♥ Loves it" : "Likes " + it.cat) + (it.info ? " · " + it.info : "")));
      row.appendChild(t);
      if (L[4]) {
        const on = L[6](it);
        const ab = btn("btn small" + (on ? " light" : ""), on ? "Added ✓" : "+ Add", L[5] + ": " + it.name, function () { L[4](it); A.saveSettings(); box.replaceWith(giftIdeas(n)); });
        ab.disabled = on;
        row.appendChild(ab);
      }
      // Gift: ticks today's gift for this Neighbor (counts in their Journey). A dish or piece already made is taken
      // out; otherwise it's cooked or crafted now, taking the ingredients or materials (undo puts them back).
      const id = L[0] + ":" + it.name, mine = done && given === id, take = L[7](it);
      const gb = btn("nb-giftbtn" + (mine ? " on" : ""), null, mine ? "Undo today's gift to " + n.name : "Give " + it.name + " to " + n.name, function () {
        if (mine) setGift(n.slug, false); else if (!done && take !== false) setGift(n.slug, true, take, id);
      });
      gb.setAttribute("aria-pressed", mine ? "true" : "false");
      if ((done && !mine) || (!done && take === false)) {
        gb.disabled = true;
        gb.title = done ? "One gift a day: already given today" : L[0] === "dish" ? "Not enough in your basket to cook it" : "Not enough in your toolbox to craft it";
      }
      gb.innerHTML = GIFT_SVG;
      row.appendChild(gb);
      if (all.length > 1) row.appendChild(btn("gift-x", "✕", "Show the next " + L[1].toLowerCase() + " for " + n.name, function () {
        gx.x[key] = (skip + 1) % all.length; A.saveSettings(); box.replaceWith(giftIdeas(n));
      }));
      box.appendChild(row);
    });
    return box;
  }
  const TALENT_ORDER = ["mining", "wood", "fishing", "bugs", "beach", "harvest"];
  const TALENT_NAME = { mining: "Mining", wood: "Woodcutting", fishing: "Fishing", bugs: "Bug catching", beach: "Beachcombing", harvest: "Harvesting" };
  const TALENT_ICON = { mining: "⛏", wood: "🪓", fishing: "🎣", bugs: "🦋", beach: "🐚", harvest: "🌾" };
  const TALENT_LEVEL = { E: "Expert", A: "Enthusiast", S: "Struggles" };
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // Journey drawn like the game's constellation: a centre star, one branch per counter, a star per step
  // (lit once reached). Tapping a star shows its title, task, reward and the counter with −/+.
  const ANGLE = { islet: -115, chats: -35, requests: 35, gifts: 125, own: 180 };
  // Folded: the centre star and one icon per branch, with a diamond per lit step. Tap a branch to unfold
  // its steps (tap again to fold). A finished branch is radiant (rainbow); the centre too once all are.
  let skyOpen = null; // "slug:branch"
  let skyPick = null; // "slug:branch:step" or "slug:met"
  const skyView = {}; // last zoom per Neighbor, so a change animates from it
  function sky(n, p, branches) {
    const wrap = el("div", "nb-skywrap");
    const box = el("div", "nb-sky");
    // The sky's contents sit on a "world" layer that zooms: in when folded, out (towards the branch) when one unfolds.
    const world = el("div", "nb-world");
    box.appendChild(world);
    [[14, 22, 0], [82, 16, 1.3], [90, 70, 2.1], [22, 80, .7], [60, 88, 1.7], [8, 50, 2.6]].forEach(function (s) {
      const tw = el("span", "nb-twinkle"); tw.style.left = s[0] + "%"; tw.style.top = s[1] + "%"; tw.style.animationDelay = s[2] + "s";
      box.appendChild(tw);
    });
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true");
    world.appendChild(svg);
    function line(x1, y1, x2, y2, lit) {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
      if (lit) l.setAttribute("class", "lit");
      svg.appendChild(l);
    }
    function icon(b) { const i = el("img"); i.src = "icons/jr-" + (b.ico || b.key) + ".png"; i.alt = ""; return i; }
    const done = function (b) { return (p.j[b.key] || 0) >= b.steps[b.steps.length - 1][0]; };
    const allDone = !!p.met && branches.every(done);
    const centre = btn("nb-star" + (allDone ? " radiant" : "") + (skyPick === n.slug + ":met" ? " sel" : ""), "★", "A Chance Encounter",
      function () { skyPick = n.slug + ":met"; renderPage(); });
    world.appendChild(centre);
    let openB = null;
    branches.forEach(function (b) {
      const v = p.j[b.key] || 0;
      const a0 = (ANGLE[b.key] != null ? ANGLE[b.key] : 90) * Math.PI / 180;
      const hx = 50 + Math.cos(a0) * 24, hy = 50 + Math.sin(a0) * 24;
      const lit = b.steps.filter(function (x) { return v >= x[0]; }).length;
      const isOpen = skyOpen === n.slug + ":" + b.key;
      line(50, 50, hx, hy, lit > 0);
      // Tap a step: tick it (and every step before it). Tap the last lit step again: untick it.
      function tapStep(i) {
        const x = b.steps[i], cur = p.j[b.key] || 0, on = cur >= x[0], id = n.slug + ":" + b.key + ":" + i;
        const last = on && (i === b.steps.length - 1 || cur < b.steps[i + 1][0]);
        if (!on) p.j[b.key] = x[0];
        else if (last && skyPick === id) p.j[b.key] = i ? b.steps[i - 1][0] : 0;
        skyPick = id;
        if (p.j[b.key] !== cur) save(); else renderPage();
      }
      // The branch's own icon is its first step: folded, a tap unfolds the branch; unfolded, it works like the other steps.
      const hub = btn("nb-node hub" + (lit ? " lit" : "") + (done(b) ? " radiant" : "") + (isOpen ? " open" : ""), null,
        (isOpen ? (b.titles && b.titles[0] || b.label + " " + b.steps[0][0]) + (lit ? ", lit" : ", tap to tick")
          : b.label + ": " + lit + " of " + b.steps.length + " steps lit, tap to unfold"),
        function () {
          if (isOpen) { tapStep(0); return; }
          skyOpen = n.slug + ":" + b.key; skyPick = n.slug + ":" + b.key + ":0";
          renderPage();
        });
      hub.style.left = hx + "%"; hub.style.top = hy + "%";
      hub.appendChild(icon(b));
      const dia = el("span", "nb-dia");
      b.steps.forEach(function (x, k) { dia.appendChild(el("i", k < lit ? "on" : null, "✦")); });
      hub.appendChild(dia);
      world.appendChild(hub);
      if (!isOpen) return;
      openB = { b: b, nodes: [{ id: n.slug + ":" + b.key + ":0", node: hub, i: 0, on: lit > 0 }], a0: a0 };
      let px = hx, py = hy;
      const len = b.steps.length - 1;
      b.steps.forEach(function (x, i) {
        if (!i) return;
        const k = i - 1;
        const off = (k - (len - 1) / 2) * (len > 3 ? 0.3 : 0.42);
        const r = k % 2 ? 44 : 37;
        const cx = Math.max(6, Math.min(94, 50 + Math.cos(a0 + off) * r));
        const cy = Math.max(6, Math.min(94, 50 + Math.sin(a0 + off) * r));
        const on = v >= x[0];
        line(px, py, cx, cy, on);
        px = cx; py = cy;
        const id = n.slug + ":" + b.key + ":" + i;
        const s = btn("nb-node step" + (on ? " lit" : "") + (done(b) ? " radiant" : ""), null,
          (b.titles && b.titles[i] || b.label + " " + x[0]) + (on ? ", lit" : ", tap to tick"), function () { tapStep(i); });
        s.style.left = cx + "%"; s.style.top = cy + "%";
        s.appendChild(icon(b));
        world.appendChild(s);
        openB.nodes.push({ id: id, node: s, i: i, on: on });
      });
    });
    // Tap the empty sky to fold the open branch.
    box.addEventListener("click", function (e) {
      if (!skyOpen || e.target.closest("button")) return;
      skyOpen = null; skyPick = null; renderPage();
    });
    wrap.appendChild(box);
    // Zoom: folded = close up on the centre; unfolded = further out, slid towards the open branch.
    const target = openB
      ? "scale(1.2) translate(" + (-Math.cos(openB.a0) * 16).toFixed(2) + "%, " + (-Math.sin(openB.a0) * 16).toFixed(2) + "%)"
      : "scale(1.6)";
    const prev = skyView[n.slug] || target;
    world.style.transform = prev;
    skyView[n.slug] = target;
    if (prev !== target) world.classList.add("anim");
    if (prev !== target) requestAnimationFrame(function () { requestAnimationFrame(function () { world.style.transform = target; }); });
    const info = el("div", "nb-skyinfo");
    wrap.appendChild(info);
    if (skyPick === n.slug + ":met" || !openB) {
      if (skyPick === n.slug + ":met" || !openB) {
        if (skyPick === n.slug + ":met") {
          info.appendChild(el("b", "nb-skyt", "A Chance Encounter"));
          info.appendChild(el("span", "nb-skytask", "Meet " + n.name + " for the first time"));
          info.appendChild(el("span", "nb-skyc", p.met ? "Lit ✓" : "Not met yet"));
        } else {
          const nDone = branches.filter(done).length;
          info.appendChild(el("span", "nb-skytask", allDone ? "Every branch is radiant ✦" : "Tap a branch to unfold its steps."));
          info.appendChild(el("span", "nb-skyall", nDone + " of " + branches.length + " branches complete"));
        }
        return wrap;
      }
    }
    // An unfolded branch: the tapped step, or its first unlit one.
    const b = openB.b, v = p.j[b.key] || 0;
    let pk = openB.nodes.filter(function (q) { return q.id === skyPick; })[0]
      || openB.nodes.filter(function (q) { return !q.on; })[0] || openB.nodes[openB.nodes.length - 1];
    pk.node.classList.add("sel");
    const x = b.steps[pk.i];
    const t = b.titles && b.titles[pk.i];
    if (t) info.appendChild(el("b", "nb-skyt", t));
    info.appendChild(el("span", "nb-skytask", (b.task || b.label + " {n}").replace("{n}", x[0]).replace("{name}", n.name)));
    const rw = el("span", "nb-skyrw");
    if (x[1]) { rw.appendChild(document.createTextNode("Reward ")); rw.appendChild(amount(x[1], x[2])); }
    else rw.textContent = "Reward not known yet";
    info.appendChild(rw);
    const row = el("div", "nb-row");
    row.appendChild(el("span", "nb-skyc", Math.min(v, x[0]) + "/" + x[0] + (v >= x[0] ? " ✓" : "")));
    row.appendChild(stepper(b.label, v, 0, null, function (d) { p.j[b.key] = Math.max(0, v + d); save(); }));
    info.appendChild(row);
    if (v > x[0]) info.appendChild(el("span", "nb-skyall", b.label + ": " + v + " so far"));
    info.appendChild(el("span", "nb-skyall", "Tap a step to tick it · tap the empty sky to fold"));
    return wrap;
  }
  function fmtDay(md) { const m = /^(\d\d)-(\d\d)$/.exec(md); return m ? +m[2] + " " + MONTHS[+m[1] - 1] : md; }
  // Something you can make (a learned recipe) or have caught / grown.
  // ---------- Home panel ----------
  function renderHome() {
    const box = $("home-nb");
    if (!box) return;
    box.replaceChildren();
    const head = el("div", "hd-head");
    head.appendChild(el("h2", null, "Neighbors"));
    head.appendChild(el("span", "count", "Residents " + residents().length + "/" + spaces() + " · Met " + metList().length + "/" + N.list.length));
    box.appendChild(head);
    const row = btn("nb-faces", null, "Open Neighbors", function () { A.showView("neighbors"); });
    residents().forEach(function (n) {
      const f = el("span", "nb-fw");
      f.appendChild(face(n));
      f.appendChild(el("span", null, n.name));
      row.appendChild(f);
    });
    for (let i = residents().length; i < spaces(); i++) row.appendChild(el("span", "nb-fw empty", ""));
    box.appendChild(row);
    soonBirthdays().forEach(function (x) { box.appendChild(el("p", "nb-bday", "🎂 " + bdayText(x))); });
  }

  // ---------- My planet: Luca effects ----------
  function renderPlanet() {
    const box = $("set-nb-luca");
    if (!box) return;
    box.replaceChildren();
    const ul = el("ul", "nb-luca");
    N.list.filter(function (n) { return n.luca; }).forEach(function (n) {
      const got = P(n.slug).keep >= 11;
      const li = el("li", got ? "got" : null);
      li.appendChild(face(n));
      const t = el("span", null);
      t.appendChild(el("b", null, (got ? "✓ " : "") + (n.luca[0] || n.name + "'s Luca")));
      t.appendChild(el("span", "hint", " " + n.luca[1] + " From " + n.name + "'s last Keepsake."));
      li.appendChild(t);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  }

  // ---------- daily "Chat with and gift neighbors" ----------
  // settings.nbDay = { day, chat: [slug], gift: [slug] }; each tick also counts in that Neighbor's Journey.
  function today() {
    const k = window.PPHome && window.PPHome.dayKey ? window.PPHome.dayKey() : new Date().toISOString().slice(0, 10);
    let d = A.settings.nbDay;
    if (!d || d.day !== k) d = A.settings.nbDay = { day: k, chat: [], gift: [] };
    return d;
  }
  function dailyDone() {
    const d = today(), r = residents();
    return r.length > 0 && r.every(function (n) { return d.chat.indexOf(n.slug) !== -1 && d.gift.indexOf(n.slug) !== -1; });
  }
  // ---------- gifts from your inventory ----------
  // Everything you have that a neighbour loves (named) or likes (a kind: Stew, Wood…): dishes made, crafted pieces,
  // basket items and toolbox materials. Loved first.
  function giftables(n) {
    const out = [], K = window.PP_DATA.dishKind || {}, IC = window.PPInspo;
    const liked = n.liked || [], loved = n.loved || [];
    const add = function (kind, key, label, love) { if (!out.some(function (x) { return x.kind === kind && x.key === key; })) out.push({ kind: kind, key: key, label: label, love: love }); };
    const made = A.madeNames ? A.madeNames() : {};
    Object.keys(made).forEach(function (d) {
      if (loved.indexOf(d) !== -1) add("dish", d, d + " (made ×" + made[d] + ")", true);
      else if (K[d] && liked.indexOf(K[d]) !== -1) add("dish", d, d + " (made ×" + made[d] + ")", false);
    });
    if (IC && IC.shelf) {
      const sh = IC.shelf();
      Object.keys(sh).forEach(function (sl) { const c = IC.card(sl); if (c && sh[sl] > 0 && loved.indexOf(c.name) !== -1) add("piece", sl, c.name + " (crafted ×" + sh[sl] + ")", true); });
    }
    loved.forEach(function (name) {
      if (A.basketHas && A.basketHas(name)) add("basket", name, name + " (in your basket)", true);
      else if (IC && IC.haveOf && IC.haveOf(name) != null) add("mat", name, name + " (in your toolbox)", true);
    });
    if (IC && IC.known && liked.indexOf("Wood") !== -1) {
      const seen = {};
      IC.known().forEach(function (c) { c.mats.forEach(function (m) { if (!seen[m[0]] && IC.matKind(m[0]) === "Wood" && IC.haveOf(m[0]) != null) { seen[m[0]] = 1; add("mat", m[0], m[0] + " (in your toolbox)", false); } }); });
    }
    return out.sort(function (a, b) { return (b.love ? 1 : 0) - (a.love ? 1 : 0); });
  }
  // Take it out of the inventory; what comes back gives it back when the gift is unticked.
  function takeGift(it) {
    const IC = window.PPInspo;
    if (it.kind === "dish") return { kind: "dish", rec: A.takeMade(it.key) };
    // From a card's gift ideas: cook or craft it now (takes the ingredients or materials), then give it
    if (it.kind === "cook") { A.cookDish(it.key); return { kind: "cooked", rec: A.takeMade(it.key) }; }
    if (it.kind === "craft") { IC.craftedOne(it.key); IC.takeShelf(it.key); return { kind: "crafted", key: it.key }; }
    if (it.kind === "piece") { IC.takeShelf(it.key); return { kind: "piece", key: it.key }; }
    if (it.kind === "basket") return { kind: "basket", rec: A.basketTake(it.key) };
    if (it.kind === "mat") { const h = IC.haveOf(it.key); if (h != null && h !== Infinity) { IC.changeHave(it.key, -1); return { kind: "mat", key: it.key }; } }
    return null;
  }
  function giveBack(g) {
    const IC = window.PPInspo;
    if (!g) return;
    if (g.kind === "dish") A.putMade(g.rec);
    else if (g.kind === "cooked") { if (g.rec) { A.putMade(g.rec); A.undoMade(g.rec.n); } }
    else if (g.kind === "crafted") { IC.putShelf(g.key); IC.undoCraft(g.key); }
    else if (g.kind === "piece") IC.putShelf(g.key);
    else if (g.kind === "basket") A.basketPut(g.rec);
    else if (g.kind === "mat") IC.changeHave(g.key, 1);
  }
  function gifted(slug) { return today().gift.indexOf(slug) !== -1; }
  // Tick or untick a neighbour's gift. Ticking asks what you gave when you have more than one thing they'd like.
  function setGift(slug, on, it, idea) {
    const d = today(), p = P(slug);
    if (!d.gave) d.gave = {};
    if (!d.idea) d.idea = {};
    if (on && !gifted(slug)) { d.gift.push(slug); p.j.gifts = (p.j.gifts || 0) + 1; if (it) d.gave[slug] = takeGift(it); if (idea) { d.idea[slug] = idea; logGift(slug, idea, true); } }
    if (!on && gifted(slug)) { d.gift = d.gift.filter(function (x) { return x !== slug; }); p.j.gifts = Math.max(0, (p.j.gifts || 0) - 1); giveBack(d.gave[slug]); delete d.gave[slug]; logGift(slug, d.idea[slug], false); delete d.idea[slug]; }
    A.saveSettings();
    renderPage();
  }
  const TAKE_INFO = { dish: "made", piece: "crafted", basket: "in your basket", cook: "cooked now from your basket", craft: "crafted now from your toolbox" };
  function giftTap(n, anchor, after) {
    if (gifted(n.slug)) { setGift(n.slug, false); after(); return; }
    // the chooser: the card's ideas you can give now (one per line), then what you hold, then Something else
    const old = anchor.querySelector(".gift-pick");
    if (old) { old.remove(); return; }
    const opts = [], gx = skips();
    ideaLines(n).forEach(function (L) {
      let skip = gx.x["card-" + L[0] + ":" + n.slug] || 0;
      if (skip >= L[2].length) skip = 0;
      // the first idea from the one shown on the card that can be given now
      for (let i = 0; i < L[2].length; i++) {
        const it = L[2][(skip + i) % L[2].length], take = L[7](it);
        if (take === false) continue;
        opts.push({ id: L[0] + ":" + it.name, take: take, love: it.love, label: L[1] + ": " + it.name + " (" + (take && TAKE_INFO[take.kind] || (take ? it.info : "not in your basket: only ticked")) + ")" });
        break;
      }
    });
    const IC = window.PPInspo;
    giftables(n).forEach(function (g) {
      const nm = g.kind === "piece" ? (IC.card(g.key) || {}).name : g.key;
      const id = (g.kind === "dish" ? "dish:" : g.kind === "piece" ? "craft:" : "item:") + nm;
      if (resting(n.slug, id) || opts.some(function (o) { return o.id === id; })) return;
      opts.push({ id: id, take: g, love: g.love, label: g.label });
    });
    const box = el("div", "gift-pick");
    box.appendChild(el("div", "gift-q", "What did you give " + n.name + "?"));
    opts.concat([{ other: true, label: "Something else" }]).forEach(function (o) {
      box.appendChild(btn("gift-opt" + (o.love ? " love" : ""), (o.love ? "♥ " : "") + o.label, null, function () {
        if (o.other) setGift(n.slug, true, null); else setGift(n.slug, true, o.take, o.id);
        after();
      }));
    });
    anchor.appendChild(box);
  }
  // A "Gift" tick for one neighbour, for Plan.
  function giftButton(slug, anchor, after) {
    const n = residents().filter(function (x) { return x.slug === slug; })[0];
    if (!n) return document.createTextNode("");
    return tick("Gift", gifted(slug), function () { giftTap(n, anchor, after || function () {}); });
  }

  // Fills `box` with one row per resident; onChange(allDone) runs after each tick.
  function dailyList(box, onChange) {
    const d = today();
    residents().forEach(function (n) {
      const row = el("div", "nb-drow");
      row.appendChild(face(n, "small"));
      row.appendChild(el("span", "nb-dn", n.name));
      [["chat", "chats", "Chat"], ["gift", "gifts", "Gift"]].forEach(function (k) {
        const on = d[k[0]].indexOf(n.slug) !== -1;
        const b = tick(k[2], on, function () {
          if (k[0] === "gift") { giftTap(n, row, function () { onChange(dailyDone()); }); return; }
          const p = P(n.slug);
          if (on) { d[k[0]] = d[k[0]].filter(function (x) { return x !== n.slug; }); p.j[k[1]] = Math.max(0, (p.j[k[1]] || 0) - 1); }
          else { d[k[0]].push(n.slug); p.j[k[1]] = (p.j[k[1]] || 0) + 1; }
          A.saveSettings();
          renderPage();
          onChange(dailyDone());
        });
        row.appendChild(b);
      });
      box.appendChild(row);
    });
  }

  function renderAll() { renderPage(); renderHome(); renderPlanet(); }

  function start() {
    A = window.PPApp;
    st();
    renderAll();
    if (A.refreshGifts) A.refreshGifts();   // Cook › I want was drawn before the neighbors were ready
  }
  window.PPNeighbors = { render: renderAll, residents: residents, face: function (n, cls) { return face(n, cls); }, openCard: openCard, dailyList: dailyList, dailyDone: dailyDone, giftButton: giftButton, giftables: giftables,
    birthdays: function () { return soonBirthdays().map(bdayText); }, journey: function (slug) { return P(slug).j; },
    state: function (slug) { return P(slug); }, seasonSteps: function () { return A ? seasonSteps() : []; }, people: function () { return N.list.map(function (n) { return { n: n, p: P(n.slug) }; }); } };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
