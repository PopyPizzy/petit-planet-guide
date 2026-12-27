// Bag screenshot reader (v269): finds the item circles in a screenshot of the game's bag, reads each count with the
// game's own digit shapes, and tells which item it is by comparing the icon with the app's pictures (plus pictures cut
// from real bag screenshots, plus the ones you taught it). No library: plain canvas pixels. Used by bagimport.js.
(function () {
  "use strict";
  const BG = [229, 225, 203];   // the bag panel's cream
  const G = 32;                 // icons are compared at 32 x 32

  // ---------- small helpers ----------
  // PIL-style resample (triangle filter, widened when shrinking) of a w x h box at (x0, y0) of an RGBA image,
  // to dw x dh, nch channels out (3 = RGB as floats, 1 = the first channel).
  function resample(src, sw, sh, x0, y0, w, h, dw, dh, nch) {
    function weights(n, inSize, off, limit) {
      const scale = inSize / n, ss = Math.max(scale, 1), sup = ss, out = [];
      for (let i = 0; i < n; i++) {
        const c = (i + 0.5) * scale;
        const lo = Math.max(Math.floor(c - sup + 0.5), 0), hi = Math.min(Math.floor(c + sup + 0.5), inSize);
        const idx = [], wt = []; let tot = 0;
        for (let j = lo; j < hi; j++) { const x = (j - c + 0.5) / ss; const v = Math.abs(x) < 1 ? 1 - Math.abs(x) : 0; if (v > 0) { idx.push(Math.min(limit - 1, Math.max(0, j + off))); wt.push(v); tot += v; } }
        for (let k = 0; k < wt.length; k++) wt[k] /= tot || 1;
        out.push([idx, wt]);
      }
      return out;
    }
    const wx = weights(dw, w, x0, sw), wy = weights(dh, h, y0, sh);
    const tmp = new Float32Array(h * dw * nch);   // horizontal pass, rows y0..y0+h
    for (let y = 0; y < h; y++) {
      const row = Math.min(sh - 1, Math.max(0, y + y0)) * sw;
      for (let x = 0; x < dw; x++) {
        const iw = wx[x];
        for (let c = 0; c < nch; c++) {
          let s = 0;
          for (let k = 0; k < iw[0].length; k++) s += src[(row + iw[0][k]) * 4 + c] * iw[1][k];
          tmp[(y * dw + x) * nch + c] = s;
        }
      }
    }
    const out = new Float32Array(dw * dh * nch);
    for (let y = 0; y < dh; y++) {
      const iw = wy[y];
      for (let x = 0; x < dw; x++) for (let c = 0; c < nch; c++) {
        let s = 0;
        for (let k = 0; k < iw[0].length; k++) s += tmp[((iw[0][k] - y0) * dw + x) * nch + c] * iw[1][k];
        out[(y * dw + x) * nch + c] = s;
      }
    }
    return out;
  }
  // 4-connected groups of true cells in a w x h mask: a list of index arrays.
  function groups(mask, w, h) {
    const lab = new Int32Array(w * h), out = [], q = new Int32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      if (!mask[i] || lab[i]) continue;
      const n = out.length + 1; let qh = 0, qt = 0; q[qt++] = i; lab[i] = n; const cells = [];
      while (qh < qt) {
        const p = q[qh++]; cells.push(p);
        const x = p % w, y = (p - x) / w;
        if (x > 0 && mask[p - 1] && !lab[p - 1]) { lab[p - 1] = n; q[qt++] = p - 1; }
        if (x < w - 1 && mask[p + 1] && !lab[p + 1]) { lab[p + 1] = n; q[qt++] = p + 1; }
        if (y > 0 && mask[p - w] && !lab[p - w]) { lab[p - w] = n; q[qt++] = p - w; }
        if (y < h - 1 && mask[p + w] && !lab[p + w]) { lab[p + w] = n; q[qt++] = p + w; }
      }
      out.push(cells);
    }
    return out;
  }
  function pct(arr, p) { const s = Array.from(arr).sort(function (a, b) { return a - b; }); const k = (s.length - 1) * p / 100, f = Math.floor(k), c = Math.min(s.length - 1, f + 1); return s[f] + (s[c] - s[f]) * (k - f); }

  // ---------- 1. The circles ----------
  function panelBox(px, w, h) {
    const cnt = new Float32Array(w), y0 = Math.floor(h * 0.15), y1 = Math.floor(h * 0.85);
    for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (Math.abs(px[i] - BG[0]) + Math.abs(px[i + 1] - BG[1]) + Math.abs(px[i + 2] - BG[2]) < 18) cnt[x]++;
    }
    let a = -1, b = -1;
    for (let x = Math.ceil(w * 0.45); x < w; x++) if (cnt[x] / (y1 - y0) > 0.35) { if (a < 0) a = x; b = x; }
    return a < 0 ? null : [a, b];
  }
  function circles(px, w, h) {
    const s = h / 1080, pb = panelBox(px, w, h);
    if (!pb) return [];
    const x0 = pb[0], x1 = pb[1], hw = Math.ceil((x1 - x0) / 2), hh = Math.ceil(h / 2);
    const m = new Uint8Array(hw * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) {
      const i = ((y * 2) * w + x0 + x * 2) * 4;
      m[y * hw + x] = Math.abs(px[i] - BG[0]) + Math.abs(px[i + 1] - BG[1]) + Math.abs(px[i + 2] - BG[2]) > 30 ? 1 : 0;
    }
    const R = 44 * s, out = [];
    groups(m, hw, hh).forEach(function (cells) {
      if (cells.length < R * R * 1.2 / 4) return;
      const tally = new Map();
      const col = function (p) { const x = p % hw, y = (p - x) / hw; return ((y * 2) * w + x0 + x * 2) * 4; };
      cells.forEach(function (p) { const i = col(p); const k = Math.floor(px[i] / 12) * 10000 + Math.floor(px[i + 1] / 12) * 100 + Math.floor(px[i + 2] / 12); tally.set(k, (tally.get(k) || 0) + 1); });
      let bk = 0, bn = -1; tally.forEach(function (n, k) { if (n > bn) { bn = n; bk = k; } });
      const c = [Math.floor(bk / 10000) * 12 + 6, Math.floor(bk / 100) % 100 * 12 + 6, bk % 100 * 12 + 6];
      let n = 0, ya = 1e9, yb = -1, xa = 1e9, xb = -1;
      cells.forEach(function (p) {
        const i = col(p);
        if (Math.abs(px[i] - c[0]) + Math.abs(px[i + 1] - c[1]) + Math.abs(px[i + 2] - c[2]) >= 40) return;
        n++; const x = (p % hw) * 2, y = ((p - p % hw) / hw) * 2;
        if (y < ya) ya = y; if (y > yb) yb = y; if (x < xa) xa = x; if (x > xb) xb = x;
      });
      if (n < R * R * 0.8 / 4) return;
      const rr = ((yb - ya) + (xb - xa)) / 4;
      if (!(R * 0.75 < rr && rr < R * 1.25)) return;
      out.push({ cx: (xa + xb) / 2 + x0, cy: (ya + yb) / 2, r: rr, col: c, full: yb - ya > 1.7 * R && xb - xa > 1.7 * R });
    });
    return grid(out, s);
  }
  // Only bag slots: rows of 2+ circles, at most 4, evenly spaced (drops the coin, tab and filter buttons).
  function grid(cs, s) {
    const rows = [];
    cs.slice().sort(function (a, b) { return a.cy - b.cy; }).forEach(function (c) {
      const last = rows[rows.length - 1];
      if (last && Math.abs(last[last.length - 1].cy - c.cy) < 35 * s) last.push(c); else rows.push([c]);
    });
    const keep = [], pitch = 105 * s;
    rows.forEach(function (r) {
      r.sort(function (a, b) { return a.cx - b.cx; });
      if (r.length < 2) return;
      const run = [r[0]];
      for (let i = 1; i < r.length; i++) { if (r[i].cx - run[run.length - 1].cx < 1.35 * pitch && run.length < 4) run.push(r[i]); else break; }
      if (run.length >= 2 || (keep.length && Math.abs(run[0].cx - keep[keep.length - 1].cx) < 3 * pitch)) run.forEach(function (c) { keep.push(c); });
    });
    return keep;
  }

  // ---------- 2. The count ----------
  // At a fixed place (lower right of the circle): scale so r = 60, threshold between the dark digits and their
  // cream halo, keep the right-aligned run of digit-sized shapes.
  function glyphs(px, w, h, c) {
    const r = c.r, x0 = Math.floor(c.cx - 0.25 * r), x1 = Math.floor(c.cx + 1.08 * r), y0 = Math.floor(c.cy + 0.30 * r), y1 = Math.floor(c.cy + 0.82 * r);
    const k = 60 / r, bw = Math.max(1, Math.floor((x1 - x0) * k)), bh = Math.max(1, Math.floor((y1 - y0) * k)), R = 60;
    const sub = resample(px, w, h, x0, y0, x1 - x0, y1 - y0, bw, bh, 3);
    const lum = new Float32Array(bw * bh), sat = new Float32Array(bw * bh);
    for (let i = 0; i < bw * bh; i++) {
      const a = Math.round(sub[i * 3]), b = Math.round(sub[i * 3 + 1]), d = Math.round(sub[i * 3 + 2]);
      lum[i] = (a * 299 + b * 587 + d * 114) / 1000; sat[i] = Math.max(a, b, d) - Math.min(a, b, d);
    }
    // levels from the right 60 % of the band, where the digits are (a dark picture on the left mustn't set them)
    const right = []; for (let y = 0; y < bh; y++) for (let x = Math.floor(bw * 0.4); x < bw; x++) right.push(lum[y * bw + x]);
    const lo = pct(right, 3), hi = pct(right, 97);
    if (!(hi - lo > 80 && lo < 125)) return [];
    const T = (lo + hi) / 2 - 0.06 * (hi - lo), m = new Uint8Array(bw * bh);
    for (let i = 0; i < bw * bh; i++) m[i] = lum[i] < T && sat[i] < 70 ? 1 : 0;
    function box(cells) { let xa = 1e9, xb = -1, ya = 1e9, yb = -1; cells.forEach(function (p) { const x = p % bw, y = (p - x) / bw; if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y; }); return { xa: xa, xb: xb + 1, ya: ya, yb: yb + 1, cells: cells }; }
    let gl = groups(m, bw, bh).map(box).filter(function (g) { const hg = g.yb - g.ya, wd = g.xb - g.xa; return 0.24 * R < hg && hg < 0.45 * R && wd < 0.34 * R && g.cells.length > 10; });
    if (!gl.length) return [];
    // Second pass inside the text line only (cuts the icon's outline off a digit it touches); join a digit broken in two.
    const ref = gl.reduce(function (a, b) { return b.xb > a.xb ? b : a; }), lh = ref.yb - ref.ya;
    const m2 = new Uint8Array(bw * bh);
    for (let y = ref.ya; y < ref.yb; y++) for (let x = 0; x < bw; x++) m2[y * bw + x] = m[y * bw + x];
    const parts = groups(m2, bw, bh).filter(function (g) { return g.length > 4; }).map(box).sort(function (a, b) { return a.xa - b.xa; });
    const merged = [];
    parts.forEach(function (p) {
      const q = merged[merged.length - 1];
      if (q) { const ov = Math.min(q.xb - 1, p.xb - 1) - Math.max(q.xa, p.xa); if (ov > 0.6 * Math.min(q.xb - 1 - q.xa, p.xb - 1 - p.xa)) { merged[merged.length - 1] = box(q.cells.concat(p.cells)); return; } }
      merged.push(p);
    });
    gl = merged.filter(function (g) { return g.yb - g.ya >= 0.8 * lh && g.xb - g.xa <= 0.34 * R && g.cells.length > 10; });
    if (!gl.length) return [];
    gl.sort(function (a, b) { return a.xa - b.xa; });
    const run = [gl[gl.length - 1]];
    for (let i = gl.length - 2; i >= 0; i--) {
      const p = run[0], g = gl[i];
      if (p.xa - g.xb < 0.2 * R && Math.abs(p.yb - g.yb) < 0.08 * R && Math.abs((p.yb - p.ya) - (g.yb - g.ya)) < 0.1 * R) run.unshift(g); else break;
    }
    if (run[run.length - 1].xb < bw * 0.55) return [];   // not at the right: part of the picture, not a count
    return run.slice(-3).map(function (g) {
      const gw = g.xb - g.xa, gh = g.yb - g.ya, a = new Uint8ClampedArray(gw * gh * 4);
      g.cells.forEach(function (p) { const x = p % bw - g.xa, y = (p - p % bw) / bw - g.ya; a[(y * gw + x) * 4] = 255; });
      return { a: a, w: gw, h: gh };
    });
  }
  function holes(g) {
    const W = g.w + 2, H = g.h + 2, m = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? 1 : g.a[((y - 1) * g.w + x - 1) * 4] ? 0 : 1;
    return groups(m, W, H).filter(function (cs) { return cs.length >= 3 && !cs.some(function (p) { const x = p % W, y = (p - x) / W; return x === 0 || y === 0 || x === W - 1 || y === H - 1; }); }).length;
  }
  function digit(g, T) {
    const v = resample(g.a, g.w, g.h, 0, 0, g.w, g.h, 12, 18, 1), f = new Float32Array(217);
    for (let i = 0; i < 216; i++) f[i] = v[i] / 255;
    f[216] = Math.min(g.w / g.h, 1) * 2;
    const ds = Object.keys(T).map(function (d) { let s = 0; const t = T[d]; for (let i = 0; i < 217; i++) s += (f[i] - t[i]) * (f[i] - t[i]); return [Math.sqrt(s / 217), d]; }).sort(function (a, b) { return a[0] - b[0]; });
    if (ds[0][0] > 0.45 || ds[1][0] - ds[0][0] < 0.04) return null;
    let d = ds[0][1]; const ho = holes(g);
    if ("368".indexOf(d) !== -1) d = ho >= 2 ? "8" : ho === 1 ? "6" : "3";
    if (d === "0" && ho === 0) return null;
    return d;
  }
  // { n, sure }: no number on the circle = 1 (the game shows none for one).
  function count(px, w, h, c, T) {
    const gl = glyphs(px, w, h, c);
    if (!gl.length) return { n: 1, sure: true };
    let s = "", sure = true;
    gl.forEach(function (g) { const d = digit(g, T); if (d == null) sure = false; else s += d; });
    const n = s ? parseInt(s, 10) : null;
    if (n == null || n < 1 || n > 999) return { n: null, sure: false };
    return { n: n, sure: sure };
  }

  // ---------- 3. Which item ----------
  const ZONE = [], INNER = [];
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const yy = y / G + 0.5 / G, xx = x / G + 0.5 / G;
    // inside the circle, minus the count (lower right), the quality sparkles (upper left) and the NEW badge (upper right)
    if ((yy - 0.5) * (yy - 0.5) + (xx - 0.5) * (xx - 0.5) < 0.2 && !(yy > 0.6 && xx > 0.52) && !(yy < 0.25 && xx < 0.3) && !(yy < 0.22 && xx > 0.55)) ZONE.push(y * G + x);
    if ((yy - 0.53) * (yy - 0.53) + (xx - 0.5) * (xx - 0.5) < 0.17 * 0.17) INNER.push(y * G + x);   // a seed bag's picture
  }
  function cellIcon(px, w, h, c) {
    const r = c.r * 0.95, x0 = Math.floor(c.cx - r), y0 = Math.floor(c.cy - r), x1 = Math.floor(c.cx + r), y1 = Math.floor(c.cy + r);
    return resample(px, w, h, x0, y0, x1 - x0, y1 - y0, G, G, 3);
  }
  // A reference: one or more RGBA layouts of P x P (P = G + 2 * pad) and the offsets to try.
  const P = G + 4;
  function score(v, col, ref, zone) {
    let best = 1e9;
    const pad = ref.pad, sz = G + 2 * pad;
    ref.vs.forEach(function (a) {
      ref.off.forEach(function (o) {
        let s = 0;
        for (let k = 0; k < zone.length; k++) {
          const p = zone[k], x = p % G, y = (p - x) / G;
          const j = ((y + pad - o[1]) * sz + (x + pad - o[0])) * 4, al = a[j + 3] / 255;
          s += Math.abs(a[j] * al + col[0] * (1 - al) - v[p * 3]) + Math.abs(a[j + 1] * al + col[1] * (1 - al) - v[p * 3 + 1]) + Math.abs(a[j + 2] * al + col[2] * (1 - al) - v[p * 3 + 2]);
          if (s > best * zone.length) break;
        }
        s /= zone.length;
        if (s < best) best = s;
      });
    });
    return best;
  }
  const OFF2 = [], OFF1 = [];
  [-2, 0, 2].forEach(function (dx) { [-2, 0, 2].forEach(function (dy) { OFF2.push([dx, dy]); }); });
  [-1, 0, 1].forEach(function (dx) { [-1, 0, 1].forEach(function (dy) { OFF1.push([dx, dy]); }); });
  // An app picture (transparent PNG / WebP): cropped to what's drawn, centred, at 5 sizes.
  function pictureRef(img) {
    const c = document.createElement("canvas"), W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    c.width = W; c.height = H; const x = c.getContext("2d"); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, W, H).data;
    let xa = W, xb = -1, ya = H, yb = -1;
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3] > 0) { if (i < xa) xa = i; if (i > xb) xb = i; if (y < ya) ya = y; if (y > yb) yb = y; }
    if (xb < 0) return null;
    const bw = xb - xa + 1, bh = yb - ya + 1, m = Math.max(bw, bh);
    const vs = [0.62, 0.7, 0.78, 0.86, 0.94].map(function (s) {
      const n = Math.floor(G * s), o = Math.floor((G - n) / 2) + 2;
      // the square around the drawing, resampled to n x n (premultiplied, so transparent edges stay clean)
      const sq = new Uint8ClampedArray(m * m * 4), ox = Math.floor((m - bw) / 2), oy = Math.floor((m - bh) / 2);
      for (let y = 0; y < bh; y++) for (let i = 0; i < bw; i++) {
        const si = ((y + ya) * W + i + xa) * 4, di = ((y + oy) * m + i + ox) * 4, al = d[si + 3] / 255;
        sq[di] = d[si] * al; sq[di + 1] = d[si + 1] * al; sq[di + 2] = d[si + 2] * al; sq[di + 3] = d[si + 3];
      }
      const rgb = resample(sq, m, m, 0, 0, m, m, n, n, 4);
      const a = new Uint8ClampedArray(P * P * 4);
      for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) {
        const si = (y * n + i) * 4, di = ((y + o) * P + i + o) * 4, al = rgb[si + 3];
        a[di] = al > 0 ? rgb[si] * 255 / al : 0; a[di + 1] = al > 0 ? rgb[si + 1] * 255 / al : 0; a[di + 2] = al > 0 ? rgb[si + 2] * 255 / al : 0; a[di + 3] = al;
      }
      return a;
    });
    return { vs: vs, off: OFF2, pad: 2 };
  }
  // A 32 x 32 RGBA cut from a bag screenshot (alpha = not the circle's colour).
  function cutRef(rgba) {
    const a = new Uint8ClampedArray((G + 2) * (G + 2) * 4);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) for (let c = 0; c < 4; c++) a[((y + 1) * (G + 2) + x + 1) * 4 + c] = rgba[(y * G + x) * 4 + c];
    return { vs: [a], off: OFF1, pad: 1 };
  }
  // The icon of a found circle as a 32 x 32 RGBA, ready to keep as a taught reference.
  function cutOf(v, col) {
    const a = new Uint8ClampedArray(G * G * 4);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const p = y * G + x, yy = y / G + 0.5 / G - 0.5, xx = x / G + 0.5 / G - 0.5;
      const d = Math.abs(v[p * 3] - col[0]) + Math.abs(v[p * 3 + 1] - col[1]) + Math.abs(v[p * 3 + 2] - col[2]);
      a[p * 4] = v[p * 3]; a[p * 4 + 1] = v[p * 3 + 1]; a[p * 4 + 2] = v[p * 3 + 2];
      a[p * 4 + 3] = yy * yy + xx * xx > 0.23 ? 0 : Math.max(0, Math.min(1, (d - 30) / 40)) * 255;
    }
    return a;
  }
  // The circle's colour: 0 grey, 1 blue, 2 purple, 3 gold (the item's quality / rarity).
  function tierOf(col) {
    const mx = Math.max(col[0], col[1], col[2]), mn = Math.min(col[0], col[1], col[2]);
    if (mx - mn < 16) return 0;                                   // grey (198,198,198) / (198,210,198)
    if (col[2] > col[1] && col[0] > col[1]) return 2;             // purple (150,138,162)
    if (col[0] > col[2] && col[1] > col[2]) return 3;             // gold (210,174,78)
    return 1;                                                     // blue (138,186,186)
  }
  const ACCEPT = 55, MARGIN = 8;
  // refs: [{ name, ref, seed? }]. Returns { name, sure, score, alts: [names] }.
  function identify(v, col, refs) {
    const best = {};
    refs.forEach(function (r) { const s = score(v, col, r.ref, ZONE); if (best[r.name] == null || s < best[r.name]) best[r.name] = s; });
    const o = Object.keys(best).map(function (n) { return [best[n], n]; }).sort(function (a, b) { return a[0] - b[0]; });
    if (!o.length) return { name: null, sure: false, alts: [] };
    let name = o[0][1], sure = o[0][0] < ACCEPT && o[1] && o[1][0] - o[0][0] > MARGIN;
    const alts = o.slice(0, 4).map(function (x) { return x[1]; }).filter(function (n) { return n !== "_"; });
    // Crop seed bags only differ by the small picture in the middle: settle them on that.
    if (/ seeds$/.test(name) && o[0][0] < 80) {
      const sd = {};
      refs.forEach(function (r) { if (!/ seeds$/.test(r.name)) return; const s = score(v, col, r.ref, INNER); if (sd[r.name] == null || s < sd[r.name]) sd[r.name] = s; });
      const q = Object.keys(sd).map(function (n) { return [sd[n], n]; }).sort(function (a, b) { return a[0] - b[0]; });
      name = q[0][1]; sure = q[0][0] < 45 && (!q[1] || q[1][0] - q[0][0] > 5);
      return { name: name, sure: sure, score: q[0][0], alts: q.slice(0, 4).map(function (x) { return x[1]; }) };
    }
    return { name: name, sure: !!sure, score: o[0][0], alts: alts };
  }


  // ---------- Petal colours (for "which flower plant?": the likely flowers first) ----------
  // A hue histogram of the coloured, non-green pixels, plus how much white: [17] unit vector.
  function petalsOf(rgb, keep, n) {
    const f = new Float32Array(17);
    for (let i = 0; i < n; i++) {
      if (!keep(i)) continue;
      const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx ? (mx - mn) * 255 / mx : 0;
      let h = 0;
      if (mx > mn) { h = mx === r ? (g - b) / (mx - mn) : mx === g ? 2 + (b - r) / (mx - mn) : 4 + (r - g) / (mx - mn); h = ((h / 6) % 1 + 1) % 1 * 255; }
      if (h > 40 && h < 120 && sat > 60) continue;   // leaves and stems
      if (sat > 55) f[Math.min(15, Math.floor(h / 16))]++; else if (mx > 170) f[16]++;
    }
    let t = 0; for (let i = 0; i < 17; i++) { f[i] = Math.sqrt(f[i]); t += f[i] * f[i]; }
    t = Math.sqrt(t) || 1; for (let i = 0; i < 17; i++) f[i] /= t;
    return f;
  }
  function cellPetals(v, col) {
    return petalsOf(v, function (p) {
      const x = p % G, y = (p - x) / G, yy = y / G + 0.5 / G, xx = x / G + 0.5 / G;
      if ((yy - 0.5) * (yy - 0.5) + (xx - 0.5) * (xx - 0.5) > 0.2 || (yy > 0.6 && xx > 0.52)) return false;
      return Math.abs(v[p * 3] - col[0]) + Math.abs(v[p * 3 + 1] - col[1]) + Math.abs(v[p * 3 + 2] - col[2]) > 45;
    }, G * G);
  }
  function picturePetals(img) {
    const c = document.createElement("canvas"); c.width = c.height = 48;
    const x = c.getContext("2d"); x.drawImage(img, 0, 0, 48, 48);
    const d = x.getImageData(0, 0, 48, 48).data, rgb = new Float32Array(48 * 48 * 3);
    for (let i = 0; i < 48 * 48; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; }
    return petalsOf(rgb, function (i) { return d[i * 4 + 3] > 128; }, 48 * 48);
  }

  // ---------- Read one screenshot ----------
  // img: an <img> or ImageBitmap. Returns [{ c, n, sureN, name, sure, tier, v, col }], in bag order.
  // Which bag tab is open: the dark-filled round button in the column right of the grid (2340 x 1080 phone and
  // 1920 x 1080 PC alike): 0 Consumables, 1 Crops & Materials, 2 Creatures, 3 Clothing, 4 Furniture, 5 the last one.
  function tabOf(px, w, h) {
    const x0 = Math.max(0, Math.floor(w - 0.2 * h)), x1 = Math.floor(w - 0.06 * h), c = new Float32Array(h);
    for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      if (Math.abs(px[i] - 89) < 24 && Math.abs(px[i + 1] - 75) < 24 && Math.abs(px[i + 2] - 56) < 24) c[y]++;
    }
    const k = Math.max(1, Math.round(h * 0.06)), y0 = Math.floor(h * 0.2), y1 = Math.floor(h * 0.85);
    let best = -1, by = -1, run = 0;
    for (let y = 0; y < h; y++) { run += c[y] - (y >= k ? c[y - k] : 0); if (y - (k >> 1) >= y0 && y - (k >> 1) < y1 && run > best) { best = run; by = y - (k >> 1); } }
    if (best / k < 0.02 * h) return null;
    const t = Math.round((by / h * 1080 - 290) / 100);
    return t >= 0 && t <= 5 ? t : null;
  }
  function pixels(img) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
    if (H <= W) return { px: x.getImageData(0, 0, W, H).data, w: W, h: H, src: cv };
    // a portrait screenshot: the game is landscape, so turn it
    const cv2 = document.createElement("canvas"); cv2.width = H; cv2.height = W;
    const x2 = cv2.getContext("2d", { willReadFrequently: true }); x2.translate(H, 0); x2.rotate(Math.PI / 2); x2.drawImage(img, 0, 0);
    return { px: x2.getImageData(0, 0, H, W).data, w: H, h: W, src: cv2 };
  }
  // A blueprint card (cream square with a drawing) rather than a dish: lots of near-white in the middle.
  function isCard(v) {
    let n = 0;
    for (let y = 6; y < 26; y++) for (let x = 6; x < 26; x++) { const i = (y * G + x) * 3; if (v[i] > 225 && v[i + 1] > 215 && v[i + 2] > 185 && v[i] - v[i + 2] < 50) n++; }
    return n > 80;
  }
  function read(img, refs) {
    const P0 = img.px ? img : pixels(img), px = P0.px, w = P0.w, h = P0.h, src = P0.src;
    const T = window.PP_DATA.bagref.digits;
    return circles(px, w, h).filter(function (c) { return c.full; }).map(function (c) {
      const k = count(px, w, h, c, T), v = cellIcon(px, w, h, c), id = identify(v, c.col, refs);
      const th = document.createElement("canvas"); th.width = th.height = 72;
      th.getContext("2d").drawImage(src, c.cx - c.r * 1.02, c.cy - c.r * 1.02, c.r * 2.04, c.r * 2.04, 0, 0, 72, 72);
      return { c: c, n: k.n, sureN: k.sure, name: id.name, sure: id.sure, alts: id.alts, score: id.score, tier: tierOf(c.col), v: v, col: c.col, thumb: th.toDataURL("image/jpeg", 0.85) };
    });
  }
  window.PPBagRead = { read: read, pixels: pixels, tab: function (p) { return tabOf(p.px, p.w, p.h); }, isCard: isCard, identify: identify, matches: function (v, col, ref) { return score(v, col, ref, ZONE) < ACCEPT - 15; }, cellPetals: cellPetals, picturePetals: picturePetals, pictureRef: pictureRef, cutRef: cutRef, cutOf: cutOf, G: G };
})();
