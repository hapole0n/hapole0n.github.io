// Hears a drone: a spectrum, a comb of harmonics that is laid over it, and a decision that does not flicker.
// Written for this page as a teaching demo. It is not the code of DDDS.

export const RATE = 16000, SIZE = 2048, BINS = SIZE / 2, HZ = RATE / SIZE;

/** Fast Fourier transform in place, length a power of two. */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len;
    for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(a * k), s = Math.sin(a * k);
      for (let i = k; i < n; i += len) {
        const j = i + len / 2, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c;
        re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y;
      }
    }
  }
}

const WINDOW = Float64Array.from({ length: SIZE }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / SIZE));
/** Level in decibels of every frequency from 0 to 8 kHz, 7.8 Hz apart. */
export function spectrum(samples) {
  const re = Float64Array.from(samples, (v, i) => v * WINDOW[i]), im = new Float64Array(SIZE), out = new Float64Array(BINS);
  fft(re, im);
  for (let i = 0; i < BINS; i++) out[i] = 10 * Math.log10((re[i] * re[i] + im[i] * im[i]) / SIZE + 1e-9);
  return out;
}

/** What sticks out of its surroundings: the level minus the mean of the 24 neighbours on each side, from 0 to 24 dB. */
export function peaks(db) {
  const sum = new Float64Array(BINS + 1), out = new Float64Array(BINS), R = 24;
  for (let i = 0; i < BINS; i++) sum[i + 1] = sum[i] + db[i];
  for (let i = 0; i < BINS; i++) { const a = Math.max(0, i - R), b = Math.min(BINS, i + R + 1); out[i] = Math.max(0, Math.min(24, db[i] - (sum[b] - sum[a]) / (b - a))); }
  return out;
}

export const LOWEST = 90, HIGHEST = 320, FIRST = 3, LAST = 14;
/** Lays combs from 90 to 320 Hz over the peaks. Only the teeth 3 to 14 count: an engine of a car fades out before them, a rotor does not. */
export function comb(p) {
  let best = { f0: 0, score: 0 };
  const near = (hz) => { const i = hz / HZ, a = Math.floor(i); return a + 1 < BINS ? Math.max(p[a], p[a + 1]) : 0; };
  for (let f0 = LOWEST; f0 <= HIGHEST; f0 += 1) {
    let on = 0, off = 0, strong = 0;
    for (let h = FIRST; h <= LAST; h++) { const v = near(h * f0); on += v; off += near((h + .5) * f0); if (v > 5) strong++; }
    const score = (on - off) / (LAST - FIRST + 1) * strong / (LAST - FIRST + 1);
    if (score > best.score) best = { f0, score };
  }
  return best;
}

export const THRESHOLD = 2.9;
/** The alarm needs more than half a second above the threshold to come, and a second below it to go. */
export class Alarm {
  constructor() { this.level = 0; this.on = false; this.held = 0; }
  feed(score, dt) {
    this.level += (score - this.level) * Math.min(1, dt * 5);
    this.held = (this.level > THRESHOLD) !== this.on ? this.held + dt : 0;
    if (this.held > (this.on ? 1 : .5)) { this.on = !this.on; this.held = 0; }
    return this.on;
  }
}

/** Sounds that are computed: a drone with four rotors, wind and a passing car. */
export class Sounds {
  constructor(dice = Math.random) {
    this.dice = dice;
    this.t = 0;
    this.phase = [0, 0, 0, 0].map(() => dice() * 6);
    this.car = 0; this.low = 0; this.low2 = 0; this.road = 0; this.hiss = 0;
  }

  noise() { return this.dice() * 2 - 1; }

  /** n samples. levels: how loud each source is, 0 to 1. */
  next(n, levels) {
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = (this.t += 1 / RATE);
      let v = .002 * this.noise();
      if (levels.drone) {
        const f = 168 * (1 + .05 * Math.sin(t * .9) + .02 * Math.sin(t * 2.7));
        let d = 0;
        for (let r = 0; r < 4; r++) {
          this.phase[r] += 2 * Math.PI * f * (1 + .004 * (r - 1.5)) / RATE;
          for (let h = 1; h <= 16; h++) d += Math.sin(h * this.phase[r] + r) * (h % 2 ? .8 : 1) / h ** .75;
        }
        this.hiss += (this.noise() - this.hiss) * .5;
        v += levels.drone * (.022 * d + .03 * (this.noise() - this.hiss));
      }
      if (levels.wind) { // slow noise in gusts
        this.low += (this.noise() - this.low) * .03;
        this.low2 += (this.low - this.low2) * .08;
        v += levels.wind * 3.2 * this.low2 * (.55 + .45 * Math.sin(t * 1.1) * Math.sin(t * .37 + 1)) + levels.wind * .01 * this.noise();
      }
      if (levels.car) { // comes, passes and drives away, every eight seconds
        const u = (t % 8) - 4, close = 1 / (1 + u * u * .7), f = 58 * (1 - .06 * Math.tanh(u * 1.6));
        this.car += 2 * Math.PI * f / RATE;
        this.road += (this.noise() - this.road) * .2;
        let e = 0;
        for (let h = 1; h <= 9; h++) e += Math.sin(h * this.car) / h ** 1.6;
        v += levels.car * close * (.11 * e + .16 * this.road);
      }
      out[i] = v;
    }
    return out;
  }
}
