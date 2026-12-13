// Deterministic Mulberry32 PRNG and seeded shuffling utilities for Solarium.

export function hashSeed(input) {
  if (typeof input === 'number' && Number.isFinite(input)) {
    return (Math.abs(Math.floor(input)) >>> 0) || 0x9e3779b9;
  }
  const text = String(input ?? 'SOLARIUM-77');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x9e3779b9;
}

export function createRunSeed(queryString = '') {
  const params = new URLSearchParams(queryString);
  const raw = params.get('seed');
  if (raw !== null && raw.trim() !== '') {
    const asNum = Number(raw);
    if (Number.isFinite(asNum)) return Math.abs(Math.floor(asNum)) || 77;
    return hashSeed(raw.trim());
  }
  return ((Date.now() ^ (Math.floor(Math.random() * 0xffffffff))) >>> 0) % 899999 + 100000;
}

export class SeededRng {
  constructor(seed) {
    this.initialSeed = hashSeed(seed);
    this.state = this.initialSeed;
  }

  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  pick(list) {
    if (!list || list.length === 0) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }

  shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  fork(salt) {
    return new SeededRng((this.initialSeed ^ hashSeed(salt) ^ this.state) >>> 0);
  }
}
