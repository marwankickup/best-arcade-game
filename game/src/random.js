// A small seeded random source (mulberry32) so a fixed seed always plays the
// same game: the screenshot scenes and the play-tests are reproducible.

/** A random source: next() in [0, 1), range(a, b), pick(array), chance(p). */
export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + next() * (b - a),
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
    chance: (p) => next() < p,
    /** Start the sequence over from a seed (the screenshot scenes replay a run). */
    reseed: (s) => {
      state = (s >>> 0) || 0x9e3779b9;
    },
  };
}
