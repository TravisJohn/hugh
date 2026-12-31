/* ML Field Guides: code shared by every guide page.
 * Classic script (not an ES module) so pages still work when opened from file://.
 * Provides DOM/format helpers, Viz (canvas plots and charts), createApp (theme, nav,
 * progress, code blocks, redraw-on-resize), initQuiz and startGuide. */
'use strict';

/* ---------- Tiny DOM + formatting helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = v => `${(v * 100).toFixed(0)}%`;
const fix = (v, d = 2) => Number(v).toFixed(d);

/** Wire a range input to its <output> and a change handler. */
function bindRange(id, fmt, onChange) {
  const input = document.getElementById(id);
  if (!input) throw new Error(`Missing range input #${id}`);
  const out = document.querySelector(`output[for="${id}"]`);
  const read = () => Number(input.value);
  const show = () => { if (out) out.textContent = fmt(read()); };
  input.addEventListener('input', () => { show(); onChange(read()); });
  show();
  return {
    get value() { return read(); },
    set value(v) { input.value = v; show(); },
  };
}
/** Wire a segmented button group; returns an accessor for the current value. */
function bindSeg(id, onChange) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing segmented control #${id}`);
  const buttons = $$('button[data-value]', el);
  let value = (buttons.find(b => b.classList.contains('on')) ?? buttons[0]).dataset.value;
  const paint = () => buttons.forEach(b => { const on = b.dataset.value === value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button[data-value]');
    if (!b || b.dataset.value === value) return;
    value = b.dataset.value;
    paint();
    onChange(value);
  });
  paint();
  return { get value() { return value; } };
}
/** Render a row of stat tiles: items = [{ k, v, tone }]. */
function renderStats(el, items) {
  el.innerHTML = items.map(s => `<div class="stat ${s.tone ?? ''}"><div class="k">${esc(s.k)}</div><div class="v">${esc(s.v)}</div></div>`).join('');
}

/* ---------- Viz: canvas plots, line charts and the SVG tree renderer ---------- */
const Viz = (() => {
  const CLUSTER_COUNT = 8; // matches the --k0 ... --k7 tokens in base.css
  const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  function hexToRgb(hex) {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const v = parseInt(h, 16);
    if (Number.isNaN(v)) throw new Error(`Expected a hex colour, got "${hex}"`);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  function colors() {
    return {
      c0: cssVar('--c0'), c1: cssVar('--c1'), ink: cssVar('--ink'), muted: cssVar('--muted'), line: cssVar('--line'),
      surface: cssVar('--surface'), surface2: cssVar('--surface-2'), surface3: cssVar('--surface-3'), accent: cssVar('--accent'),
      good: cssVar('--good'), bad: cssVar('--bad'),
      clusters: Array.from({ length: CLUSTER_COUNT }, (_, i) => cssVar(`--k${i}`)),
    };
  }
  const classColor = (c, k) => (k === 1 ? c.c1 : c.c0);
  /** Colour of cluster i in the fixed palette order; a negative label (noise, unassigned) is muted. */
  const clusterColor = (c, i) => (i < 0 ? c.muted : c.clusters[i % CLUSTER_COUNT]);
  const FAMILY = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const FONT = `11px ${FAMILY}`;

  /** Size the canvas for the device pixel ratio and return data<->pixel mappers. */
  function frame(canvas, { x = [0, 1], y = [0, 1], pad = 10 } = {}) {
    const p = typeof pad === 'number' ? { l: pad, r: pad, t: pad, b: pad } : pad;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const iw = Math.max(1, w - p.l - p.r), ih = Math.max(1, h - p.t - p.b);
    const f = {
      canvas, ctx, w, h, iw, ih, pad: p, x, y, colors: colors(),
      sx: v => p.l + ((v - x[0]) / (x[1] - x[0])) * iw,
      sy: v => p.t + (1 - (v - y[0]) / (y[1] - y[0])) * ih,
      ix: px => x[0] + ((px - p.l) / iw) * (x[1] - x[0]),
      iy: py => y[0] + (1 - (py - p.t) / ih) * (y[1] - y[0]),
    };
    canvas._frame = f;
    return f;
  }
  /** Convert a pointer event to data coordinates using the canvas's last frame. */
  function pointerToData(canvas, e) {
    const f = canvas._frame;
    if (!f) return null;
    const r = canvas.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    return { x: f.ix(px), y: f.iy(py), px, py, inside: px >= f.pad.l && px <= f.w - f.pad.r && py >= f.pad.t && py <= f.h - f.pad.b };
  }

  /**
   * Paint decision regions. probFn(x, y) returns P(class 1) in [0, 1].
   * Colour blends blue->orange; opacity grows with confidence, so 50/50 areas look washed out.
   */
  const offscreen = document.createElement('canvas');
  function drawRegions(f, probFn, { res = 100, smooth = false } = {}) {
    offscreen.width = res; offscreen.height = res;
    const octx = offscreen.getContext('2d');
    const img = octx.createImageData(res, res);
    const c0 = hexToRgb(f.colors.c0), c1 = hexToRgb(f.colors.c1);
    for (let j = 0; j < res; j++) {
      const yv = f.y[1] - ((j + 0.5) / res) * (f.y[1] - f.y[0]);
      for (let i = 0; i < res; i++) {
        const xv = f.x[0] + ((i + 0.5) / res) * (f.x[1] - f.x[0]);
        const raw = probFn(xv, yv);
        // A NaN would paint an invisible pixel; fail loudly so a broken model can't pass for a blank map.
        if (!Number.isFinite(raw)) throw new Error(`drawRegions: the probability at (${fix(xv, 3)}, ${fix(yv, 3)}) is ${raw}`);
        const p = clamp(raw, 0, 1);
        const k = (j * res + i) * 4;
        img.data[k] = c0[0] + (c1[0] - c0[0]) * p;
        img.data[k + 1] = c0[1] + (c1[1] - c0[1]) * p;
        img.data[k + 2] = c0[2] + (c1[2] - c0[2]) * p;
        img.data[k + 3] = 255 * (0.07 + 0.25 * Math.abs(2 * p - 1));
      }
    }
    octx.putImageData(img, 0, 0);
    f.ctx.save();
    f.ctx.imageSmoothingEnabled = smooth;
    f.ctx.drawImage(offscreen, f.pad.l, f.pad.t, f.iw, f.ih);
    f.ctx.restore();
  }
  /** Draw labelled points; `hollow(i)` marks test points as rings. */
  function drawPoints(f, X, y, { hollow = null, r = 4.5, emphasis = null } = {}) {
    const { ctx, colors: c } = f;
    for (let i = 0; i < X.length; i++) {
      const cx = f.sx(X[i][0]), cy = f.sy(X[i][1]), col = classColor(c, y[i]);
      const rr = emphasis ? emphasis(i) * r : r;
      if (rr <= 0) continue;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, 0, Math.PI * 2);
      if (hollow && hollow(i)) {
        ctx.fillStyle = c.surface; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke();
      } else {
        ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = c.surface; ctx.stroke();
      }
    }
  }

  /* --- Clusters: any number of groups, told apart by colour AND marker shape --- */
  const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'down', 'pentagon', 'hexagon', 'star'];
  /** Trace a marker of roughly equal visual weight centred on (x, y). */
  function shapePath(ctx, shape, x, y, r) {
    ctx.beginPath();
    if (shape === 'circle') { ctx.arc(x, y, r, 0, Math.PI * 2); return; }
    if (shape === 'square') { const s = r * 0.9; ctx.rect(x - s, y - s, 2 * s, 2 * s); return; }
    const polygon = (sides, size, turn = -Math.PI / 2) => {
      for (let i = 0; i < sides; i++) {
        const a = turn + (i / sides) * Math.PI * 2;
        if (i) ctx.lineTo(x + size * Math.cos(a), y + size * Math.sin(a)); else ctx.moveTo(x + size * Math.cos(a), y + size * Math.sin(a));
      }
      ctx.closePath();
    };
    if (shape === 'triangle') return polygon(3, r * 1.3);
    if (shape === 'down') return polygon(3, r * 1.3, Math.PI / 2);
    if (shape === 'diamond') return polygon(4, r * 1.25);
    if (shape === 'pentagon') return polygon(5, r * 1.1);
    if (shape === 'hexagon') return polygon(6, r * 1.05);
    if (shape === 'star') {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, size = i % 2 ? r * 0.6 : r * 1.35;
        if (i) ctx.lineTo(x + size * Math.cos(a), y + size * Math.sin(a)); else ctx.moveTo(x + size * Math.cos(a), y + size * Math.sin(a));
      }
      ctx.closePath();
      return;
    }
    throw new Error(`Unknown marker shape "${shape}"`);
  }
  const shapeFor = label => SHAPES[label % SHAPES.length];
  /**
   * Draw points coloured and shaped by cluster label. Negative labels (noise) are small muted
   * crosses. `hollow(i)` draws rings, `emphasis(i)` scales a point's size (0 hides it).
   */
  function drawClusterPoints(f, X, labels, { r = 4.5, hollow = null, emphasis = null } = {}) {
    const { ctx, colors: c } = f;
    for (let i = 0; i < X.length; i++) {
      const label = labels[i], rr = emphasis ? emphasis(i) * r : r;
      if (!Number.isInteger(label)) throw new Error(`drawClusterPoints: label ${label} of point ${i} is not an integer`);
      if (rr <= 0) continue;
      const x = f.sx(X[i][0]), y = f.sy(X[i][1]);
      if (label < 0) {
        ctx.strokeStyle = c.muted; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - rr * 0.8, y - rr * 0.8); ctx.lineTo(x + rr * 0.8, y + rr * 0.8);
        ctx.moveTo(x + rr * 0.8, y - rr * 0.8); ctx.lineTo(x - rr * 0.8, y + rr * 0.8);
        ctx.stroke();
        continue;
      }
      const col = clusterColor(c, label);
      shapePath(ctx, shapeFor(label), x, y, rr);
      if (hollow && hollow(i)) { ctx.fillStyle = c.surface; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); }
      else { ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = c.surface; ctx.stroke(); }
    }
  }
  /** Shade each spot by the cluster labelFn(x, y) assigns it; a negative label leaves it unshaded. */
  function drawLabelRegions(f, labelFn, { res = 80, alpha = 0.2 } = {}) {
    offscreen.width = res; offscreen.height = res;
    const octx = offscreen.getContext('2d');
    const img = octx.createImageData(res, res);
    const rgb = f.colors.clusters.map(hexToRgb);
    for (let j = 0; j < res; j++) {
      const yv = f.y[1] - ((j + 0.5) / res) * (f.y[1] - f.y[0]);
      for (let i = 0; i < res; i++) {
        const xv = f.x[0] + ((i + 0.5) / res) * (f.x[1] - f.x[0]);
        const label = labelFn(xv, yv);
        if (!Number.isInteger(label)) throw new Error(`drawLabelRegions: the label at (${fix(xv, 3)}, ${fix(yv, 3)}) is ${label}`);
        if (label < 0) continue;
        const [r, g, b] = rgb[label % CLUSTER_COUNT], k = (j * res + i) * 4;
        img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255 * alpha;
      }
    }
    octx.putImageData(img, 0, 0);
    f.ctx.save();
    f.ctx.imageSmoothingEnabled = false;
    f.ctx.drawImage(offscreen, f.pad.l, f.pad.t, f.iw, f.ih);
    f.ctx.restore();
  }

  /** Round-number ticks covering [a, b], with steps of 1, 2, 2.5 or 5 x 10^k. */
  function ticks(a, b, target = 5) {
    const raw = (b - a) / Math.max(1, target - 1);
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(m => m >= raw - 1e-12);
    const out = [];
    for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + 1e-9; v += step) out.push(Number(v.toFixed(10)));
    return out;
  }
  /**
   * Minimal line chart. series: [{ points: [[x, y]], color, label, dash, width }].
   * Also supports a vertical marker line and point markers. Returns the frame.
   */
  function lineChart(canvas, { series = [], x, y, xTicks, yTicks, xFmt = v => v, yFmt = v => v, xLabel = '', vline = null, markers = [] }) {
    const f = frame(canvas, { x, y, pad: { l: 44, r: 14, t: 24, b: 38 } });
    const { ctx, colors: c } = f;
    ctx.font = FONT;
    ctx.lineWidth = 1;
    for (const t of yTicks ?? ticks(y[0], y[1], 5)) {
      const py = Math.round(f.sy(t)) + 0.5;
      ctx.strokeStyle = c.line;
      ctx.beginPath(); ctx.moveTo(f.pad.l, py); ctx.lineTo(f.w - f.pad.r, py); ctx.stroke();
      ctx.fillStyle = c.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(yFmt(t), f.pad.l - 7, py);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = c.muted;
    for (const t of xTicks ?? ticks(x[0], x[1], 6)) ctx.fillText(xFmt(t), f.sx(t), f.h - f.pad.b + 7);
    if (xLabel) { ctx.textBaseline = 'bottom'; ctx.fillText(xLabel, f.pad.l + f.iw / 2, f.h - 1); }

    ctx.save();
    ctx.beginPath(); ctx.rect(f.pad.l, f.pad.t - 4, f.iw, f.ih + 8); ctx.clip();
    if (vline) {
      ctx.setLineDash([4, 4]); ctx.strokeStyle = vline.color ?? c.muted; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(f.sx(vline.x), f.pad.t); ctx.lineTo(f.sx(vline.x), f.h - f.pad.b); ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const s of series) {
      if (!s.points.length) continue;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.width ?? 2.2; ctx.lineJoin = 'round';
      ctx.setLineDash(s.dash ?? []);
      ctx.beginPath();
      s.points.forEach(([px, py], i) => (i ? ctx.lineTo(f.sx(px), f.sy(py)) : ctx.moveTo(f.sx(px), f.sy(py))));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const m of markers) {
      ctx.beginPath(); ctx.arc(f.sx(m.x), f.sy(m.y), m.r ?? 5, 0, Math.PI * 2);
      ctx.fillStyle = m.color; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = c.surface; ctx.stroke();
    }
    ctx.restore();

    // legend, right-aligned along the top
    let lx = f.w - f.pad.r;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    for (const s of [...series].reverse()) {
      if (!s.label) continue;
      ctx.fillStyle = c.muted; ctx.fillText(s.label, lx, 9);
      lx -= ctx.measureText(s.label).width + 6;
      ctx.strokeStyle = s.color; ctx.lineWidth = 2.5; ctx.setLineDash(s.dash ?? []);
      ctx.beginPath(); ctx.moveTo(lx - 14, 9); ctx.lineTo(lx, 9); ctx.stroke(); ctx.setLineDash([]);
      lx -= 30;
    }
    return f;
  }

  /* --- Data plots: axes with gridlines, scatter points, function curves, heat maps --- */
  /** Frame a canvas with gridlines, tick labels and axis titles. Returns the frame (data <-> pixel mappers). */
  function axes(canvas, { x, y, xLabel = '', yLabel = '', xFmt = v => v, yFmt = v => v, xTicks, yTicks }) {
    const f = frame(canvas, { x, y, pad: { l: 46, r: 12, t: yLabel ? 22 : 12, b: xLabel ? 38 : 24 } });
    const { ctx, colors: c } = f;
    ctx.font = FONT;
    ctx.lineWidth = 1;
    for (const t of yTicks ?? ticks(y[0], y[1], 5)) {
      const py = Math.round(f.sy(t)) + 0.5;
      ctx.strokeStyle = c.line;
      ctx.beginPath(); ctx.moveTo(f.pad.l, py); ctx.lineTo(f.w - f.pad.r, py); ctx.stroke();
      ctx.fillStyle = c.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(yFmt(t), f.pad.l - 7, py);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (const t of xTicks ?? ticks(x[0], x[1], 6)) {
      const px = Math.round(f.sx(t)) + 0.5;
      ctx.strokeStyle = c.line;
      ctx.beginPath(); ctx.moveTo(px, f.pad.t); ctx.lineTo(px, f.h - f.pad.b); ctx.stroke();
      ctx.fillStyle = c.muted; ctx.fillText(xFmt(t), px, f.h - f.pad.b + 6);
    }
    if (xLabel) { ctx.textBaseline = 'bottom'; ctx.fillText(xLabel, f.pad.l + f.iw / 2, f.h - 2); }
    if (yLabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(yLabel, 4, 3); }
    return f;
  }
  /** Run `draw` with drawing restricted to the plot area. */
  function clip(f, draw) {
    f.ctx.save();
    f.ctx.beginPath(); f.ctx.rect(f.pad.l, f.pad.t, f.iw, f.ih); f.ctx.clip();
    try { draw(); } finally { f.ctx.restore(); }
  }
  function scatter(f, xs, ys, { color, r = 4, hollow = false } = {}) {
    const { ctx, colors: c } = f;
    clip(f, () => {
      xs.forEach((x, i) => {
        ctx.beginPath(); ctx.arc(f.sx(x), f.sy(ys[i]), r, 0, Math.PI * 2);
        if (hollow) { ctx.lineWidth = 1.5; ctx.strokeStyle = color; ctx.stroke(); }
        else { ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = c.surface; ctx.stroke(); }
      });
    });
  }
  /** Plot y = fn(x) across the frame's x range; non-finite values break the line. */
  function curve(f, fn, { color, width = 2.5, dash = [], samples = 240 } = {}) {
    const { ctx } = f;
    clip(f, () => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.lineJoin = 'round';
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i <= samples; i++) {
        const x = f.x[0] + (i / samples) * (f.x[1] - f.x[0]);
        const y = fn(x);
        if (!Number.isFinite(y)) { pen = false; continue; }
        // Keep wild values (overfitted curves) inside canvas limits; the clip hides the overshoot.
        const py = clamp(f.sy(y), -1e4, 1e4);
        if (pen) ctx.lineTo(f.sx(x), py); else ctx.moveTo(f.sx(x), py);
        pen = true;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }
  function dot(f, x, y, { color, r = 5, ring = false } = {}) {
    const { ctx, colors: c } = f;
    clip(f, () => {
      ctx.beginPath(); ctx.arc(f.sx(x), f.sy(y), r, 0, Math.PI * 2);
      if (ring) { ctx.lineWidth = 2.5; ctx.strokeStyle = color; ctx.stroke(); }
      else { ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = c.surface; ctx.stroke(); }
    });
  }
  /** Shade the horizontal band y0..y1 (e.g. impossible values) with a soft tint. */
  function band(f, y0, y1, color, alpha = 0.12) {
    clip(f, () => {
      const top = f.sy(Math.max(y0, y1)), bottom = f.sy(Math.min(y0, y1));
      f.ctx.fillStyle = rgba(color, alpha);
      f.ctx.fillRect(f.pad.l, top, f.iw, bottom - top);
    });
  }
  function vline(f, x, { color, dash = [4, 4], width = 1.5 } = {}) {
    clip(f, () => {
      f.ctx.strokeStyle = color; f.ctx.lineWidth = width; f.ctx.setLineDash(dash);
      f.ctx.beginPath(); f.ctx.moveTo(f.sx(x), f.pad.t); f.ctx.lineTo(f.sx(x), f.h - f.pad.b); f.ctx.stroke();
      f.ctx.setLineDash([]);
    });
  }
  /**
   * Heat map of a surface such as a loss. Values are log-scaled and cut into bands, so the
   * band edges read as contour lines. Darker = lower value, or higher with `highIsDark`.
   */
  const heatCanvas = document.createElement('canvas');
  function heatmap(f, fn, { res = 72, bands = 12, highIsDark = false, color = null } = {}) {
    const vals = new Float64Array(res * res);
    let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < res; j++) {
      const yv = f.y[1] - ((j + 0.5) / res) * (f.y[1] - f.y[0]);
      for (let i = 0; i < res; i++) {
        const xv = f.x[0] + ((i + 0.5) / res) * (f.x[1] - f.x[0]), v = fn(xv, yv);
        if (!Number.isFinite(v)) throw new Error(`heatmap: the value at (${fix(xv, 3)}, ${fix(yv, 3)}) is ${v}`);
        vals[j * res + i] = v;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    const eps = (hi - lo) * 1e-3 || 1;
    const logLo = Math.log(eps), logHi = Math.log(hi - lo + eps);
    const [r, g, b] = hexToRgb(color ?? f.colors.accent);
    heatCanvas.width = res; heatCanvas.height = res;
    const octx = heatCanvas.getContext('2d');
    const img = octx.createImageData(res, res);
    for (let k = 0; k < vals.length; k++) {
      const t = (Math.log(vals[k] - lo + eps) - logLo) / (logHi - logLo);
      const level = Math.min(bands - 1, Math.floor(t * bands));
      const strength = highIsDark ? (level + 1) / bands : 1 - level / bands;
      img.data[k * 4] = r; img.data[k * 4 + 1] = g; img.data[k * 4 + 2] = b;
      img.data[k * 4 + 3] = 255 * (0.04 + 0.62 * strength ** 1.6) * (level % 2 ? 1 : 0.86);
    }
    octx.putImageData(img, 0, 0);
    f.ctx.save();
    f.ctx.imageSmoothingEnabled = false;
    f.ctx.drawImage(heatCanvas, f.pad.l, f.pad.t, f.iw, f.ih);
    f.ctx.restore();
  }
  /** Polyline through data points [[x, y]], clipped to the plot. */
  function polyline(f, pts, { color, width = 2 } = {}) {
    clip(f, () => {
      f.ctx.strokeStyle = color; f.ctx.lineWidth = width; f.ctx.lineJoin = 'round';
      f.ctx.beginPath();
      pts.forEach(([x, y], i) => {
        const px = clamp(f.sx(x), -1e4, 1e4), py = clamp(f.sy(y), -1e4, 1e4);
        if (i) f.ctx.lineTo(px, py); else f.ctx.moveTo(px, py);
      });
      f.ctx.stroke();
    });
  }
  /* --- Marks: a query cross, links from a point to others, rings and closed outlines --- */
  /** A cross with a halo so it reads on any background. */
  function cross(f, [x, y], { color = f.colors.ink, size = 7 } = {}) {
    const { ctx } = f, px = f.sx(x), py = f.sy(y);
    ctx.lineCap = 'round';
    for (const [col, w] of [[f.colors.surface, 5.5], [color, 2.4]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(px - size, py - size); ctx.lineTo(px + size, py + size);
      ctx.moveTo(px + size, py - size); ctx.lineTo(px - size, py + size);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  function links(f, q, pts, color) {
    clip(f, () => {
      f.ctx.strokeStyle = color; f.ctx.lineWidth = 1.3;
      f.ctx.beginPath();
      for (const p of pts) { f.ctx.moveTo(f.sx(q[0]), f.sy(q[1])); f.ctx.lineTo(f.sx(p[0]), f.sy(p[1])); }
      f.ctx.stroke();
    });
  }
  function ring(f, [x, y], color, r = 8, width = 2) {
    f.ctx.beginPath(); f.ctx.arc(f.sx(x), f.sy(y), r, 0, Math.PI * 2);
    f.ctx.strokeStyle = color; f.ctx.lineWidth = width; f.ctx.stroke();
  }
  /** A closed, lightly filled outline through data points. */
  function outline(f, pts, color, { dash = [], fill = 0.08 } = {}) {
    clip(f, () => {
      const { ctx } = f;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(f.sx(x), f.sy(y)) : ctx.moveTo(f.sx(x), f.sy(y))));
      ctx.closePath();
      if (fill) { ctx.fillStyle = rgba(color, fill); ctx.fill(); }
      ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke(); ctx.setLineDash([]);
    });
  }
  /** [min, max] of values, padded by a fraction of the range. */
  function extent(values, pad = 0.08) {
    const lo = Math.min(...values), hi = Math.max(...values), span = hi - lo || 1;
    return [lo - span * pad, hi + span * pad];
  }
  return {
    colors, rgba, hexToRgb, classColor, frame, pointerToData, drawRegions, drawPoints, ticks, lineChart, FONT, FAMILY,
    CLUSTER_COUNT, SHAPES, clusterColor, shapeFor, shapePath, drawClusterPoints, drawLabelRegions,
    cross, links, ring, outline,
    axes, clip, scatter, curve, dot, band, vline, heatmap, polyline, extent,
  };
})();

/* ---------- Demo helpers: caching, grids sampled once per cell, pointer input ---------- */
/** Cache a function of one key (k, a mode name...) so slider moves reuse earlier work. */
function memo(fn) {
  const cache = new Map();
  return key => {
    if (!cache.has(key)) cache.set(key, fn(key));
    return cache.get(key);
  };
}

/* ---------- Grids: evaluate a model once per cell, redraw from the cache ---------- */
/** fn(x, y) at the centre of every cell of a res × res grid, top row first (the order Viz.drawRegions and Viz.heatmap sample in). */
function sampleGrid(fn, { res, x = [0, 1], y = [0, 1] }) {
  const out = new Array(res * res);
  for (let j = 0; j < res; j++) {
    const yv = y[1] - ((j + 0.5) / res) * (y[1] - y[0]);
    for (let i = 0; i < res; i++) out[j * res + i] = fn(x[0] + ((i + 0.5) / res) * (x[1] - x[0]), yv);
  }
  return out;
}
/** Turn a sampled grid back into a function of (x, y) by looking up the cell. */
function gridLookup(values, { res, x = [0, 1], y = [0, 1] }) {
  return (xv, yv) => {
    const i = clamp(Math.floor(((xv - x[0]) / (x[1] - x[0])) * res), 0, res - 1);
    const j = clamp(Math.floor(((y[1] - yv) / (y[1] - y[0])) * res), 0, res - 1);
    return values[j * res + i];
  };
}
const precompute = (fn, opts) => gridLookup(sampleGrid(fn, opts), opts);

/* ---------- Pointer input ---------- */
/** Report clicks (and drags, with `drag`) on a canvas as data coordinates kept inside the plot. */
function trackPointer(canvas, onPoint, { drag = false } = {}) {
  let down = false;
  const emit = e => {
    const p = Viz.pointerToData(canvas, e), f = canvas._frame;
    if (!p || !f) return;
    onPoint([clamp(p.x, f.x[0], f.x[1]), clamp(p.y, f.y[0], f.y[1])]);
  };
  canvas.addEventListener('pointerdown', e => {
    down = drag;
    if (drag) canvas.setPointerCapture(e.pointerId);
    emit(e);
  });
  canvas.addEventListener('pointermove', e => { if (down) emit(e); });
  const stop = () => { down = false; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
}
/** Index of the point drawn closest to the pointer, or -1 if none is within maxPx pixels. */
function nearestOnScreen(f, X, p, maxPx = 22) {
  let best = -1, bestD = maxPx;
  X.forEach((r, i) => {
    const d = Math.hypot(f.sx(r[0]) - p.px, f.sy(r[1]) - p.py);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

/* ---------- App: theme, navigation, progress, code blocks, redraw-on-resize ---------- */
/** The theme is shared by the whole series so it carries across pages. */
const THEME_KEY = 'concepts.theme';

/**
 * Create the shell for one guide. Storage keys are namespaced per guide
 * (e.g. "trees.progress"); the landing page reads the same keys to show progress.
 */
function createApp({ progressKey, quizKey }) {
  if (!progressKey || !quizKey) throw new Error('createApp needs a progressKey and a quizKey');
  const KEYS = { theme: THEME_KEY, progress: progressKey, quiz: quizKey };
  const redrawers = [];
  const store = {
    get(key, fallback) {
      try { const raw = localStorage.getItem(key); return raw == null ? fallback : JSON.parse(raw); }
      catch (err) { console.warn(`Could not read "${key}" from localStorage; using default.`, err); return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); }
      catch (err) { console.warn(`Could not save "${key}" to localStorage.`, err); }
    },
  };
  const onRedraw = fn => { redrawers.push(fn); };
  function redrawAll() {
    for (const fn of redrawers) {
      try { fn(); } catch (err) { console.error('A redraw failed:', err); }
    }
  }

  const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : prefersDark(); };
  function initTheme() {
    const saved = store.get(KEYS.theme, null);
    if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
    const btn = $('#theme-toggle');
    const label = () => { btn.textContent = isDark() ? 'Light theme' : 'Dark theme'; };
    btn.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      store.set(KEYS.theme, next);
      label();
      redrawAll();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { label(); redrawAll(); });
    label();
  }

  let sections = [];
  function initNav() {
    sections = $$('main section[data-nav]');
    $('#nav-list').innerHTML = sections.map((s, i) =>
      `<li><a href="#${s.id}" data-target="${s.id}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(s.dataset.nav)}</span><span class="chk" aria-hidden="true"></span></a></li>`).join('');
    const links = new Map($$('#nav-list a').map(a => [a.dataset.target, a]));
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach(a => a.classList.remove('active'));
        links.get(e.target.id)?.classList.add('active');
      }
    }, { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach(s => observer.observe(s));

    const sidebar = $('#sidebar'), toggle = $('#menu-toggle');
    toggle.addEventListener('click', () => {
      const open = sidebar.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
    $('#nav-list').addEventListener('click', e => {
      if (e.target.closest('a')) { sidebar.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  function initProgress() {
    const done = new Set(store.get(KEYS.progress, []));
    const paint = () => {
      sections.forEach(s => {
        const isDone = done.has(s.id);
        $(`#nav-list a[data-target="${s.id}"]`)?.classList.toggle('done', isDone);
        const btn = $('.done-btn', s);
        if (btn) { btn.classList.toggle('is-done', isDone); btn.textContent = isDone ? 'Understood ✓' : 'Mark as understood'; }
      });
      const n = sections.filter(s => done.has(s.id)).length;
      $('#progress-fill').style.width = `${(n / sections.length) * 100}%`;
      $('#progress-text').textContent = n === sections.length ? 'All sections understood. Nicely done!' : `${n} of ${sections.length} sections understood`;
    };
    sections.forEach(s => {
      $('.done-btn', s)?.addEventListener('click', () => {
        if (done.has(s.id)) done.delete(s.id); else done.add(s.id);
        store.set(KEYS.progress, [...done]);
        paint();
      });
    });
    paint();
  }

  /** Very small Python highlighter: comments, strings, keywords, numbers. */
  function highlightPython(src) {
    const re = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|\b(from|import|as|def|return|for|in|if|else|elif|True|False|None|with|lambda|print|class|and|or|not)\b|\b(\d+(?:\.\d+)?)\b/g;
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      const cls = m[1] ? 'com' : m[2] ? 'str' : m[3] ? 'kw' : 'num';
      out += `<span class="${cls}">${esc(m[0])}</span>`;
      last = re.lastIndex;
    }
    return out + esc(src.slice(last));
  }
  function initCode() {
    $$('pre.code').forEach(pre => {
      const code = $('code', pre);
      const raw = code.textContent;
      code.innerHTML = highlightPython(raw);
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'copy-btn'; btn.textContent = 'Copy';
      btn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(raw);
          btn.textContent = 'Copied';
        } catch (err) {
          console.warn('Clipboard not available; select the code manually.', err);
          const range = document.createRange(); range.selectNodeContents(code);
          const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
          btn.textContent = 'Selected: press Ctrl+C';
        }
        setTimeout(() => { btn.textContent = 'Copy'; }, 1800);
      });
      pre.parentElement.appendChild(btn);
    });
  }

  function init() {
    initTheme();
    initNav();
    initProgress();
    initCode();
    let timer = null;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(redrawAll, 120); });
  }
  return { init, onRedraw, redrawAll, store, KEYS };
}

/* ---------- Quiz: multiple-choice self-check, best score saved per guide ---------- */
/** items: [{ q, options, answer, why }]. Expects #quiz-list, #quiz-score and #quiz-reset in the page. */
function initQuiz(app, items) {
  const list = $('#quiz-list'), scoreEl = $('#quiz-score');
  const passMark = Math.ceil(items.length * 0.8);
  let answers = new Array(items.length).fill(null);
  function cardHTML(qi) {
    const item = items[qi], chosen = answers[qi];
    const opts = item.options.map((o, oi) => {
      let cls = 'q-opt';
      if (chosen != null && oi === item.answer) cls += ' right';
      else if (chosen === oi) cls += ' wrong';
      return `<button type="button" class="${cls}" data-q="${qi}" data-o="${oi}"${chosen != null ? ' disabled' : ''}>${esc(o)}</button>`;
    }).join('');
    const explain = chosen == null ? '' : `<p class="q-explain"><b>${chosen === item.answer ? 'Correct.' : 'Not quite.'}</b> ${esc(item.why)}</p>`;
    return `<div class="q" data-card="${qi}"><h4><span>Q${qi + 1}</span>${esc(item.q)}</h4><div class="q-opts">${opts}</div>${explain}</div>`;
  }
  function paintScore() {
    const answered = answers.filter(a => a != null).length;
    const correct = answers.filter((a, i) => a === items[i].answer).length;
    let best = app.store.get(app.KEYS.quiz, null);
    if (answered === items.length && (best == null || correct > best)) { best = correct; app.store.set(app.KEYS.quiz, best); }
    const bestText = best == null ? '' : ` · best ever ${best}/${items.length}`;
    scoreEl.textContent = answered === items.length
      ? `Final score: ${correct} / ${items.length}${correct >= passMark ? '. You have the fundamentals down.' : '. Revisit the sections behind the misses.'}${bestText}`
      : `Score: ${correct} of ${answered} answered (${items.length} questions)${bestText}`;
  }
  function renderAll() { list.innerHTML = items.map((_, i) => cardHTML(i)).join(''); paintScore(); }
  list.addEventListener('click', e => {
    const b = e.target.closest('.q-opt');
    if (!b || b.disabled) return;
    const qi = Number(b.dataset.q);
    answers[qi] = Number(b.dataset.o);
    $(`[data-card="${qi}"]`, list).outerHTML = cardHTML(qi);
    paintScore();
  });
  $('#quiz-reset').addEventListener('click', () => { answers = new Array(items.length).fill(null); renderAll(); });
  renderAll();
}

/** Start the shell, then each section controller. One failing demo must not take the page down. */
function startGuide(app, controllers) {
  document.addEventListener('DOMContentLoaded', () => {
    app.init();
    for (const init of controllers) {
      try { init(); } catch (err) { console.error(`Section controller ${init.name} failed to start:`, err); }
    }
  });
}
