// Floating bubbles, bottom right, on every screen:
//   Plan    — while you've picked an objective today (opens your plan),
//   Basket  — while your Cook basket can make something (badge: how many dishes),
//   Toolbox — while your toolbox can craft something (badge: how many pieces).
// Each opens a panel over the screen you're on. "Hide bubble" hides it until the app is next opened;
// the tool shows a "Show bubble" button meanwhile. My planet has a switch for each (settings.bubbles).
(function () {
  "use strict";
  let A = null, open = null, back = [];
  const hidden = {};
  const $ = function (id) { return document.getElementById(id); };
  const KIND = {
    plan: { title: "Plan my day", tool: "Plan my day", img: null, ico: "sparkle" },
    basket: { title: "My basket", tool: "Cook", img: "icons/nav-cook.png" },
    toolbox: { title: "My toolbox", tool: "Craft", img: "icons/nav-craft.png" }
  };
  function on(k) { const b = A.settings.bubbles || {}; return b[k] !== false; }
  function count(k) {
    if (k === "plan") return window.PPItinerary && window.PPItinerary.active && window.PPItinerary.active() ? 1 : 0;
    if (k === "basket") return A.cookableNow ? A.cookableNow().length : 0;
    if (k === "toolbox") return window.PPInspo && window.PPInspo.craftableNow ? window.PPInspo.craftableNow().length : 0;
    return 0;
  }
  function el(tag, cls, text) { return A.el(tag, cls, text); }

  // ---------- the bubbles ----------
  function renderBubbles() {
    let host = $("bubbles");
    if (!host) { host = el("div", "bubbles"); host.id = "bubbles"; document.body.appendChild(host); }
    host.replaceChildren();
    ["plan", "basket", "toolbox"].forEach(function (k) {
      const n = count(k);
      if (!on(k) || hidden[k] || !n) return;
      const b = el("button", "bubble b-" + k + (open === k ? " on" : ""));
      b.type = "button";
      b.setAttribute("aria-label", KIND[k].title + (k === "plan" ? "" : ": " + n + (k === "basket" ? " dishes to cook" : " pieces to craft")));
      b.title = KIND[k].title;
      if (KIND[k].img) { const im = el("img"); im.src = KIND[k].img; im.alt = ""; b.appendChild(im); }
      else b.appendChild(A.icon(KIND[k].ico));
      if (k !== "plan") b.appendChild(el("span", "bub-n", String(n)));
      b.addEventListener("click", function () { if (open === k) close(); else openSheet(k); });
      host.appendChild(b);
    });
  }
  // "Show bubble" in the tool while it's hidden.
  function renderShowButtons() {
    [["plan", "view-itin"], ["basket", "have-view"], ["toolbox", "xhave-view"]].forEach(function (x) {
      const k = x[0], view = $(x[1]);
      if (!view) return;
      let b = view.querySelector(":scope > .bub-show");
      const want = on(k) && hidden[k] && count(k) > 0;
      if (!want) { if (b) b.remove(); return; }
      if (!b) {
        b = el("button", "btn small light bub-show", "Show the " + KIND[k].title.replace(/^My /, "") + " bubble");
        b.type = "button";
        b.addEventListener("click", function () { hidden[k] = false; refresh(); });
        view.insertBefore(b, view.firstChild);
      }
    });
  }

  // ---------- the panel ----------
  function sheet() {
    let sh = $("bub-sheet");
    if (!sh) {
      sh = el("div", "craft-sheet bub-sheet"); sh.id = "bub-sheet"; sh.setAttribute("role", "dialog");
      document.body.appendChild(sh);
    }
    return sh;
  }
  // Borrow a panel from its tool while the sheet is open; it goes back when the sheet closes.
  function borrow(id, into) {
    const n = $(id);
    if (!n) return;
    back.push([n, n.parentNode, n.nextSibling]);
    into.appendChild(n);
  }
  function giveBack() {
    back.reverse().forEach(function (b) { if (b[1]) b[1].insertBefore(b[0], b[2] && b[2].parentNode === b[1] ? b[2] : null); });
    back = [];
  }
  function openSheet(k) {
    close(true);
    open = k;
    const sh = sheet();
    sh.hidden = false;
    sh.setAttribute("aria-label", KIND[k].title);
    sh.replaceChildren();
    const head = el("div", "cs-head");
    head.appendChild(el("h2", null, KIND[k].title));
    const x = el("button", "cs-close", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
    x.addEventListener("click", function () { close(); });
    head.appendChild(x);
    sh.appendChild(head);
    const tools = el("div", "bub-tools");
    tools.appendChild(A.smallBtn("Hide bubble", "Hide this bubble until you next open the app", function () { hidden[k] = true; close(); }));
    tools.appendChild(A.smallBtn("Open " + KIND[k].tool + " ›", null, function () {
      close();
      if (k === "plan") A.showView("itin");
      else if (k === "basket") { if (A.openCook) A.openCook("have"); }
      else if (window.PPInspo) window.PPInspo.openCraft("have");
    }));
    sh.appendChild(tools);
    const body = el("div", "bub-body");
    sh.appendChild(body);
    if (k === "plan") { borrow("itin-body", body); if (window.PPItinerary) window.PPItinerary.render(); }
    else {
      borrow(k === "basket" ? "basket-panel" : "toolbox-panel", body);
      body.appendChild(el("h3", "section-title", k === "basket" ? "You can cook" : "You can craft"));
      const ul = el("ol", "want-list"); ul.id = "bub-rows";
      body.appendChild(ul);
      fillRows();
    }
    renderBubbles();
  }
  function fillRows() {
    const ul = $("bub-rows");
    if (!ul || !open || open === "plan") return;
    const rows = open === "basket" ? (A.cookRows ? A.cookRows() : []) : (window.PPInspo && window.PPInspo.craftRows ? window.PPInspo.craftRows() : []);
    ul.replaceChildren.apply(ul, rows);
    if (!rows.length) ul.appendChild(el("li", "empty", open === "basket" ? "Nothing left to cook with this basket." : "Nothing left to craft with this toolbox."));
  }
  function close(quiet) {
    const sh = $("bub-sheet");
    if (sh) sh.hidden = true;
    giveBack();
    const was = open;
    open = null;
    if (!quiet) {
      renderBubbles();
      if (was === "plan" && window.PPItinerary) window.PPItinerary.render();
    }
  }

  let busy = false;
  function refresh() {
    if (!A || busy) return;
    busy = true;
    try {
      renderBubbles();
      renderShowButtons();
      fillRows();
    } finally { busy = false; }
  }

  function start() {
    A = window.PPApp;
    // Opening another screen from inside a panel closes the panel first.
    const show = A.showView;
    A.showView = function (n) { if (open) close(); return show.apply(this, arguments); };
    [["plan", "set-bub-plan"], ["basket", "set-bub-basket"], ["toolbox", "set-bub-toolbox"]].forEach(function (x) {
      const c = $(x[1]);
      if (!c) return;
      c.checked = on(x[0]);
      c.addEventListener("change", function () {
        if (!A.settings.bubbles || typeof A.settings.bubbles !== "object") A.settings.bubbles = {};
        A.settings.bubbles[x[0]] = c.checked;
        A.saveSettings();
        if (!c.checked && open === x[0]) close();
        refresh();
      });
    });
    // Going somewhere else closes the panel (its borrowed parts go home first).
    document.addEventListener("click", function (e) {
      if (open && !e.target.closest("#bub-sheet") && e.target.closest(".tabbar button, #tools-switch button, button[data-view], #hd-plantab")) close();
      setTimeout(refresh, 0);
    }, true);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) close(); });
    A.onChange(function () {
      [["plan", "set-bub-plan"], ["basket", "set-bub-basket"], ["toolbox", "set-bub-toolbox"]].forEach(function (x) { const c = $(x[1]); if (c) c.checked = on(x[0]); });
      refresh();
    });
    setTimeout(refresh, 300);
  }
  window.PPBubbles = { refresh: refresh, isOpen: function (k) { return open === k; }, open: openSheet, close: close };
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
