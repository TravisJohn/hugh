/* ML Field Guides: machine-learning basics shared by every guide engine.
 * Classic script (works from file://); needs shared/rand.js first.
 * Pure and DOM-free, so tests/ml-core.test.js can run it in Node. */
'use strict';

const Core = (() => {
  /* ---------- Statistics ---------- */
  const sum = arr => { let s = 0; for (const v of arr) s += v; return s; };
  const mean = arr => (arr.length ? sum(arr) / arr.length : 0);
  /** Population standard deviation (divides by n, like scikit-learn's StandardScaler). */
  const std = arr => { const m = mean(arr); return Math.sqrt(mean(arr.map(v => (v - m) ** 2))); };
  const column = (X, j) => X.map(r => r[j]);

  /* ---------- Scaling ---------- */
  /** Learn per-feature mean and standard deviation; transform to z-scores. Constant columns are left centred. */
  function standardScaler(X) {
    const p = X[0].length;
    const means = Array.from({ length: p }, (_, j) => mean(column(X, j)));
    const stds = Array.from({ length: p }, (_, j) => std(column(X, j)) || 1);
    return {
      means, stds,
      transform: rows => rows.map(r => r.map((v, j) => (v - means[j]) / stds[j])),
      inverseColumn: (v, j) => v * stds[j] + means[j],
    };
  }
  /** Learn per-feature min and max; transform into [0, 1]. Constant columns map to 0. */
  function minMaxScaler(X) {
    const p = X[0].length;
    const mins = Array.from({ length: p }, (_, j) => Math.min(...column(X, j)));
    const ranges = Array.from({ length: p }, (_, j) => (Math.max(...column(X, j)) - mins[j]) || 1);
    return { mins, ranges, transform: rows => rows.map(r => r.map((v, j) => (v - mins[j]) / ranges[j])) };
  }

  /* ---------- Metrics ---------- */
  function accuracy(yTrue, yPred) {
    if (!yTrue.length) return 0;
    let c = 0;
    for (let i = 0; i < yTrue.length; i++) if (yTrue[i] === yPred[i]) c++;
    return c / yTrue.length;
  }
  function meanSquaredError(yTrue, yPred) {
    if (!yTrue.length) return 0;
    let s = 0;
    for (let i = 0; i < yTrue.length; i++) s += (yTrue[i] - yPred[i]) ** 2;
    return s / yTrue.length;
  }

  /** Shuffle rows into train and test sets; also returns the row indices of each. */
  function trainTestSplit(X, y, testFraction = 0.3, rng = Math.random) {
    const order = Rand.shuffle(Rand.range(y.length), rng);
    const nTest = Math.round(y.length * testFraction);
    const test = order.slice(0, nTest), train = order.slice(nTest);
    return {
      train, test,
      Xtrain: train.map(i => X[i]), ytrain: train.map(i => y[i]),
      Xtest: test.map(i => X[i]), ytest: test.map(i => y[i]),
    };
  }

  /* ---------- Distances: how far apart two points are ---------- */
  const distances = (() => {
    /**
     * Both points must be vectors of the same length. Without this check a bad input (a number,
     * or a point with a missing feature) silently yields 0 or NaN and the demo draws nonsense.
     */
    function sameShape(a, b) {
      if (!(a?.length >= 0) || a.length !== b?.length) {
        throw new Error(`Cannot measure a distance between ${shapeOf(a)} and ${shapeOf(b)}: both must be points with the same number of values`);
      }
    }
    const shapeOf = v => (v?.length >= 0 ? `a point with ${v.length} values` : `${typeof v} ${v}`);
    /** Squared Euclidean distance: what k-means and Ward linkage minimise (and cheaper, with no square root). */
    function sqEuclidean(a, b) { sameShape(a, b); let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return s; }
    const euclidean = (a, b) => Math.sqrt(sqEuclidean(a, b));
    function manhattan(a, b) { sameShape(a, b); let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s; }
    function chebyshev(a, b) { sameShape(a, b); let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; }
    /** The general family: p = 1 is Manhattan, p = 2 Euclidean, p = ∞ Chebyshev. */
    function minkowski(a, b, p) {
      if (!(p >= 1)) throw new Error(`Minkowski needs p ≥ 1 to be a distance, got ${p}`);
      if (p === Infinity) return chebyshev(a, b);
      sameShape(a, b);
      let s = 0;
      for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]) ** p;
      return s ** (1 / p);
    }
    /** 1 − cosine similarity: compares directions and ignores length. A zero vector has no direction, so it counts as unrelated (1). */
    function cosine(a, b) {
      sameShape(a, b);
      let dot = 0, na = 0, nb = 0;
      for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
      if (na === 0 || nb === 0) return 1;
      return 1 - dot / Math.sqrt(na * nb);
    }
    const NAMED = { euclidean, manhattan, chebyshev, cosine };
    /** A distance function by name; 'minkowski' needs p. */
    function get(metric = 'euclidean', p = 2) {
      if (metric === 'minkowski') return (a, b) => minkowski(a, b, p);
      if (!NAMED[metric]) throw new Error(`Unknown metric "${metric}"`);
      return NAMED[metric];
    }
    /**
     * Outline of the 2D "circle" of radius r under the Minkowski p-distance: every direction,
     * rescaled to length r in that distance. p = 1 gives a diamond, 2 a circle, ∞ a square.
     */
    function unitBall(p, r = 1, steps = 160) {
      return Array.from({ length: steps + 1 }, (_, i) => {
        const t = (i / steps) * 2 * Math.PI, v = [Math.cos(t), Math.sin(t)];
        const len = minkowski(v, [0, 0], p);
        return [(v[0] / len) * r, (v[1] / len) * r];
      });
    }
    return { euclidean, sqEuclidean, manhattan, chebyshev, minkowski, cosine, get, unitBall };
  })();

  /* ---------- Seeded 2D toy datasets, all scaled into the unit square, labels 0/1 ---------- */
  const datasets = (() => {
    const { createRng, gaussian } = Rand;
    const clamp01 = v => Math.min(0.99, Math.max(0.01, v));
    const pack = pts => ({ X: pts.map(p => [clamp01(p[0]), clamp01(p[1])]), y: pts.map(p => p[2]) });

    function blobs({ n = 120, seed = 1, spread = 0.11 } = {}) {
      const rng = createRng(seed), centres = [[0.32, 0.36], [0.68, 0.64]], pts = [];
      for (let i = 0; i < n; i++) {
        const c = i % 2;
        pts.push([centres[c][0] + gaussian(rng) * spread, centres[c][1] + gaussian(rng) * spread, c]);
      }
      return pack(pts);
    }
    function moons({ n = 160, seed = 1, noise = 0.18 } = {}) {
      const rng = createRng(seed), pts = [];
      for (let i = 0; i < n; i++) {
        const c = i % 2, t = rng() * Math.PI;
        let px = c === 0 ? Math.cos(t) : 1 - Math.cos(t);
        let py = c === 0 ? Math.sin(t) : 0.5 - Math.sin(t);
        px += gaussian(rng) * noise;
        py += gaussian(rng) * noise;
        // raw moons live in x in [-1, 2], y in [-0.5, 1]; map into the unit square
        pts.push([0.08 + ((px + 1) / 3) * 0.84, 0.15 + ((py + 0.5) / 1.5) * 0.7, c]);
      }
      return pack(pts);
    }
    function circles({ n = 160, seed = 1, noise = 0.045 } = {}) {
      const rng = createRng(seed), pts = [];
      for (let i = 0; i < n; i++) {
        const c = i % 2, a = rng() * 2 * Math.PI, r = (c === 0 ? 0.17 : 0.36) + gaussian(rng) * noise;
        pts.push([0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a), c]);
      }
      return pack(pts);
    }
    function xor({ n = 160, seed = 1, noise = 0.02 } = {}) {
      const rng = createRng(seed), pts = [];
      for (let i = 0; i < n; i++) {
        const x = 0.04 + rng() * 0.92, y = 0.04 + rng() * 0.92;
        const c = (x > 0.5) !== (y > 0.5) ? 1 : 0;
        pts.push([x + gaussian(rng) * noise, y + gaussian(rng) * noise, c]);
      }
      return pack(pts);
    }
    function diagonal({ n = 160, seed = 1 } = {}) {
      const rng = createRng(seed), pts = [];
      for (let i = 0; i < n; i++) {
        const x = 0.03 + rng() * 0.94, y = 0.03 + rng() * 0.94;
        pts.push([x, y, y > x ? 1 : 0]);
      }
      return pack(pts);
    }
    const presets = { blobs, moons, circles, xor, diagonal };
    function make(name, opts) {
      if (!presets[name]) throw new Error(`Unknown dataset: ${name}`);
      return presets[name](opts);
    }
    /** Copy of binary labels with round(frac * n) of them flipped. */
    function flipLabels(y, frac, rng) {
      const out = y.slice();
      const k = Math.round(frac * y.length);
      for (const i of Rand.sampleWithoutReplacement(y.length, k, rng)) out[i] = 1 - out[i];
      return out;
    }
    return { blobs, moons, circles, xor, diagonal, presets, make, flipLabels };
  })();

  return { sum, mean, std, column, standardScaler, minMaxScaler, accuracy, meanSquaredError, trainTestSplit, distances, datasets };
})();
