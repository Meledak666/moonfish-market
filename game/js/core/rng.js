// core/rng.js — deterministic seeded randomness (mulberry32).
// Same seed, same lake: ?seed=1234 replays a night exactly, which is how the
// screenshots and playtests stay honest and repeatable.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // weighted pick over [{weight, ...}] using a key function
    weighted(items, weightOf) {
      let total = 0;
      for (const it of items) total += weightOf(it);
      let roll = next() * total;
      for (const it of items) {
        roll -= weightOf(it);
        if (roll <= 0) return it;
      }
      return items[items.length - 1];
    },
  };
}

export function seedFromUrl() {
  const raw = new URLSearchParams(location.search).get("seed");
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.floor(n) : 20261214;
}
