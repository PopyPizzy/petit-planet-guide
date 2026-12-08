// Google Drive save: keeps one file (pp-save.json) in the hidden app folder of the player's own Google Drive.
// The app can only see that folder, never the rest of the Drive. Nothing goes to any other server.
// Google's sign-in script is only loaded once the player has chosen "Save to Google Drive".
(function () {
  "use strict";

  // OAuth client ID from Google Cloud (Web application; authorised origin https://popypizzy.github.io).
  // Leave empty to hide the feature.
  const GOOGLE_CLIENT_ID = "178701031855-m6uf4a94idio7bddg0jhm5f3kpulvnu6.apps.googleusercontent.com";

  const SCOPE = "https://www.googleapis.com/auth/drive.appdata";
  const FILE = "pp-save.json";
  const STORE = "pp.cloud.v1"; // { linked, lastRemote, dirty, localAt, lastSync }
  const API = "https://www.googleapis.com/drive/v3/files";
  const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";

  const $ = function (id) { return document.getElementById(id); };
  function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  let st = load();
  function keep() { localStorage.setItem(STORE, JSON.stringify(st)); }

  let token = null, tokenUntil = 0, tokenClient = null, gisLoading = null, busy = false, pushTimer = null, applying = false, armed = false;

  function haveToken() { return token && Date.now() < tokenUntil - 60000; }
  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisLoading) return gisLoading;
    gisLoading = new Promise(function (ok, fail) {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = function () { ok(); };
      s.onerror = function () { gisLoading = null; fail(new Error("Couldn't reach Google. Check your connection.")); };
      document.head.appendChild(s);
    });
    return gisLoading;
  }
  // Must run from a tap (Google opens a small sign-in window).
  function getToken(firstTime) {
    if (haveToken()) return Promise.resolve(token);
    return loadGis().then(function () {
      return new Promise(function (ok, fail) {
        tokenClient = google.accounts.oauth2.initTokenClient({
          client_id: GOOGLE_CLIENT_ID,
          scope: SCOPE,
          callback: function (r) {
            if (r.error) { fail(new Error(r.error === "access_denied" ? "Google sign-in was cancelled." : "Google sign-in failed.")); return; }
            token = r.access_token;
            tokenUntil = Date.now() + (Number(r.expires_in) || 3600) * 1000;
            ok(token);
          },
          error_callback: function (err) {
            fail(new Error(err && err.type === "popup_failed_to_open"
              ? "The Google sign-in window was blocked. Try again, or allow pop-ups for this site."
              : "Google sign-in was closed."));
          }
        });
        tokenClient.requestAccessToken({ prompt: firstTime ? "consent" : "" });
      });
    });
  }
  function api(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ Authorization: "Bearer " + token }, opts.headers || {});
    return fetch(url, opts).then(function (r) {
      if (r.status === 401) { token = null; armFirstTap(); throw new Error("Google sign-in expired. It renews at your next tap."); }
      if (!r.ok) throw new Error("Google Drive error (" + r.status + ").");
      return r.status === 204 ? null : r.json();
    });
  }
  function findFile() {
    const q = encodeURIComponent("name='" + FILE + "'");
    return api(API + "?spaces=appDataFolder&q=" + q + "&fields=files(id,modifiedTime)")
      .then(function (r) { return (r.files || [])[0] || null; });
  }
  function readFile(id) { return api(API + "/" + id + "?alt=media"); }
  function writeFile(id, data) {
    const body = JSON.stringify(data);
    if (id) return api(UPLOAD + "/" + id + "?uploadType=media&fields=id,modifiedTime",
      { method: "PATCH", headers: { "Content-Type": "application/json" }, body: body });
    const boundary = "pp" + Math.random().toString(36).slice(2);
    const meta = JSON.stringify({ name: FILE, parents: ["appDataFolder"] });
    const multipart = "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + meta +
      "\r\n--" + boundary + "\r\nContent-Type: application/json\r\n\r\n" + body + "\r\n--" + boundary + "--";
    return api(UPLOAD + "?uploadType=multipart&fields=id,modifiedTime",
      { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + boundary }, body: multipart });
  }

  function payload() {
    const d = window.PPApp.snapshot();
    d.savedAt = st.localAt || Date.now();
    return d;
  }
  function push(file) {
    return writeFile(file && file.id, payload()).then(function (f) {
      st.lastRemote = f.modifiedTime; st.dirty = false; st.lastSync = Date.now(); keep();
      return "Saved to Google Drive.";
    });
  }
  function pull(file) {
    return readFile(file.id).then(function (data) {
      applying = true;
      try { window.PPApp.apply(data); } finally { applying = false; }   // a change that came from Drive, not from you
      st.lastRemote = file.modifiedTime; st.dirty = false; st.localAt = data.savedAt || Date.now(); st.lastSync = Date.now(); keep();
      return "Loaded your save from Google Drive.";
    });
  }
  // Newest wins. First link on a device: ask which copy to keep if Drive already has one.
  function sync(firstTime) {
    if (busy) return Promise.resolve();
    busy = true; render("Syncing…");
    return getToken(firstTime).then(findFile).then(function (file) {
      if (!file) return push(null);
      if (!st.lastRemote) {
        return readFile(file.id).then(function (data) {
          const when = data.savedAt ? new Date(data.savedAt).toLocaleString() : "an earlier date";
          const useDrive = window.confirm("Your Google Drive already has a save (" + CATS_COUNT(data) + " entries, " + when +
            ").\n\nOK: use the Drive save on this device.\nCancel: replace it with this device's progress (" + window.PPApp.count() + " entries).");
          return useDrive ? pull(file) : push(file);
        });
      }
      const remoteChanged = file.modifiedTime !== st.lastRemote;
      if (remoteChanged && !st.dirty) return pull(file);
      if (!remoteChanged && st.dirty) return push(file);
      if (!remoteChanged) { st.lastSync = Date.now(); keep(); return "Up to date."; }
      // both changed: compare when each was last edited
      return readFile(file.id).then(function (data) {
        return (data.savedAt || 0) > (st.localAt || 0) ? pull(file) : push(file);
      });
    }).then(function (msg) {
      st.linked = true; keep(); busy = false; render(msg);
    }, function (e) {
      busy = false; render(e.message || "Sync failed.");
    });
  }
  function CATS_COUNT(data) {
    let n = 0; Object.keys(data.caught || {}).forEach(function (k) { n += (data.caught[k] || []).length; }); return n;
  }
  function disconnect() {
    if (token && window.google && google.accounts) google.accounts.oauth2.revoke(token, function () {});
    token = null; st = {}; keep(); render("Disconnected. Your progress stays on this phone; the Drive copy stays in your Google account.");
  }
  function removeCloud() {
    if (!window.confirm("Delete your save from Google Drive? Your progress on this phone is not touched.")) return;
    busy = true; render("Deleting…");
    getToken(false).then(findFile).then(function (f) {
      return f ? api(API + "/" + f.id, { method: "DELETE" }) : null;
    }).then(function () {
      if (window.google && google.accounts) google.accounts.oauth2.revoke(token, function () {});
      token = null; st = {}; keep(); busy = false; render("Your Google Drive save was deleted.");
    }, function (e) { busy = false; render(e.message || "Couldn't delete it."); });
  }

  // While signed in (about an hour), changes are saved by themselves a few seconds later.
  function onLocalChange() {
    if (!st.linked || applying) return;
    st.dirty = true; st.localAt = Date.now(); keep();
    if (!haveToken()) { render(); armFirstTap(); return; }
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { sync(false); }, 4000);
  }

  function render(msg) {
    const box = $("cloud");
    if (!box) return;
    const linked = !!st.linked;
    $("cloud-link").hidden = linked;
    $("cloud-linked").hidden = !linked;
    if (linked) {
      const t = st.lastSync ? new Date(st.lastSync).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "never";
      $("cloud-state").textContent = (st.dirty ? "Changes not saved yet · " : "") + "Last sync: " + t;
    }
    if (msg !== undefined) $("cloud-msg").textContent = msg;
    const hint = $("backup-hint");
    if (hint) hint.textContent = linked
      ? "Your checkmarks and settings are saved in this browser and in your Google Drive. On a new device, choose Save to Google Drive to get them back."
      : "Your checkmarks and settings are saved in this browser only. Save to Google Drive or export a backup before clearing your browser data or changing device.";
    document.querySelectorAll("#cloud button").forEach(function (b) { b.disabled = busy; });
  }

  // Google only renews the sign-in from a tap, so the first tap anywhere after opening the app does it
  // (its window flashes for a moment, nothing to type), then syncs. The tap still does what you tapped.
  function armFirstTap() {
    if (armed || !st.linked) return;
    armed = true;
    loadGis().catch(function () {});   // ready before the tap, so the sign-in window isn't blocked
    document.addEventListener("click", function onTap() {
      armed = false;
      document.removeEventListener("click", onTap, true);
      if (st.linked && !haveToken()) sync(false);
    }, true);
  }

  function start() {
    if (!GOOGLE_CLIENT_ID || !$("cloud")) return;
    $("cloud").hidden = false;
    $("cloud-link").querySelector("button").addEventListener("click", function () { sync(true); });
    $("cloud-sync").addEventListener("click", function () { sync(false); });
    $("cloud-off").addEventListener("click", disconnect);
    $("cloud-delete").addEventListener("click", removeCloud);
    window.PPApp.onChange(onLocalChange);
    // Coming back to the app: pick up changes made on another device (or wait for the next tap if signed out).
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState !== "visible" || !st.linked) return;
      if (haveToken()) sync(false); else armFirstTap();
    });
    if (st.linked) armFirstTap();
    render(st.linked ? "Your progress syncs at your first tap." : "");
  }
  if (window.PPApp) start(); else document.addEventListener("ppapp-ready", start);
})();
