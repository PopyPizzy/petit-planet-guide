// Light / dark / auto. The stylesheet is written with prefers-color-scheme blocks; to force a mode,
// those blocks are switched on ("all") or off ("not all"). Kept per device in localStorage pp.theme.
(function () {
  "use strict";
  const KEY = "pp.theme";
  const ORIG = "__ppOrigMedia";
  function rules(list, out) {
    for (const r of list) {
      if (r.media && r.cssRules && (r[ORIG] || /prefers-color-scheme/.test(r.media.mediaText))) out.push(r);
      if (r.cssRules) rules(r.cssRules, out);
    }
    return out;
  }
  function get() { try { return localStorage.getItem(KEY) || "auto"; } catch (e) { return "auto"; } }
  function apply() {
    const mode = get();
    for (const sh of document.styleSheets) {
      let list; try { list = sh.cssRules; } catch (e) { continue; }
      rules(list, []).forEach(function (r) {
        if (!r[ORIG]) r[ORIG] = r.media.mediaText;
        const o = r[ORIG];
        if (mode === "auto") r.media.mediaText = o;
        else {
          const dark = /prefers-color-scheme:\s*dark/.test(o);
          r.media.mediaText = (dark === (mode === "dark")) ? "all" : "not all";
        }
      });
    }
    // the phone's status bar colour
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      if (!m.dataset.media) m.dataset.media = m.getAttribute("media") || "";
      const dark = /dark/.test(m.dataset.media);
      if (mode === "auto") m.setAttribute("media", m.dataset.media);
      else m.setAttribute("media", dark === (mode === "dark") ? "all" : "not all");
    });
    document.documentElement.dataset.theme = mode;
    document.querySelectorAll("#set-theme button").forEach(function (b) {
      const on = b.dataset.theme === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function set(mode) { try { localStorage.setItem(KEY, mode); } catch (e) {} apply(); }
  window.PPTheme = { get: get, set: set, apply: apply };
  apply();
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("#set-theme button").forEach(function (b) { b.addEventListener("click", function () { set(b.dataset.theme); }); });
    apply();
  });
})();
