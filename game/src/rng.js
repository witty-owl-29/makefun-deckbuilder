// rng.js — deterministic seeded random number generation for Lantern River.
// Every run, map, reward offer and enemy intent derives from one seed so a
// voyage can be replayed exactly and screenshots can be staged.

export function hashSeedText(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed) {
  let state = (typeof seed === 'number' ? seed >>> 0 : hashSeedText(seed)) || 2654435769;
  function nextFloat() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state = state >>> 0;
    return state / 4294967296;
  }
  function nextInt(minInclusive, maxInclusive) {
    const span = maxInclusive - minInclusive + 1;
    return minInclusive + Math.floor(nextFloat() * span);
  }
  function pick(list) {
    return list[Math.floor(nextFloat() * list.length)];
  }
  function chance(probability) {
    return nextFloat() < probability;
  }
  function shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(nextFloat() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
  function weightedPick(entries) {
    let total = 0;
    for (const e of entries) total += e.weight;
    let roll = nextFloat() * total;
    for (const e of entries) {
      roll -= e.weight;
      if (roll <= 0) return e.value;
    }
    return entries[entries.length - 1].value;
  }
  return { nextFloat, nextInt, pick, chance, shuffle, weightedPick, getState: () => state };
}

export function deriveRng(seed, streamName) {
  return createRng(hashSeedText(String(seed) + '::' + streamName));
}
