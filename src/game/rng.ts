// mulberry32 シード可能な疑似乱数生成器

import type { RNG } from './state';

export class Mulberry32RNG implements RNG {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0; // 32bit unsigned int
  }

  next(): number {
    this.seed |= 0;
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(maxExclusive: number): number {
    return Math.floor(this.next() * maxExclusive);
  }

  getSeed(): number {
    return this.seed;
  }
}

export function createRNG(seed: number): RNG {
  return new Mulberry32RNG(seed);
}
