/* ML Field Guides: seeded randomness shared by every guide engine. Classic script (works from file://). */
'use strict';

/* ---------- Rand: seedable randomness so every demo is reproducible ---------- */
const Rand = (() => {
  /** Mulberry32 PRNG. Returns a function producing floats in [0, 1). */
  function createRng(seed = 1) {
    let a = seed | 0;
    return function rng() {
      a = (a + 0x6D2B79F5) | 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Standard normal sample via the Box-Muller transform. */
  function gaussian(rng) {
    let u = 0;
    while (u === 0) u = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
  }
  const range = n => Array.from({ length: n }, (_, i) => i);
  const int = (rng, n) => Math.floor(rng() * n);
  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = int(rng, i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const sampleWithoutReplacement = (n, k, rng) => shuffle(range(n), rng).slice(0, k);
  /** Draw n indices with replacement; the never-drawn ones are "out-of-bag". */
  function bootstrap(n, rng) {
    const indices = new Array(n);
    const inBag = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const j = int(rng, n); indices[i] = j; inBag[j] = 1; }
    const oob = [];
    for (let i = 0; i < n; i++) if (!inBag[i]) oob.push(i);
    return { indices, oob };
  }
  return { createRng, gaussian, range, int, shuffle, sampleWithoutReplacement, bootstrap };
})();
