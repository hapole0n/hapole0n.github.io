// A canvas with hard pixels: no antialiasing anywhere.
export class Pix {
  constructor(w, h, canvas) {
    this.c = canvas || document.createElement("canvas");
    this.c.width = w;
    this.c.height = h;
    this.w = w;
    this.h = h;
    this.g = this.c.getContext("2d", { willReadFrequently: true });
    this.g.imageSmoothingEnabled = false;
  }

  rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  frame(x, y, w, h, c) { this.rect(x, y, w, 1, c); this.rect(x, y + h - 1, w, 1, c); this.rect(x, y, 1, h, c); this.rect(x + w - 1, y, 1, h, c); }

  disc(x, y, r, c) {
    x = Math.round(x); y = Math.round(y);
    this.g.fillStyle = c;
    for (let j = -r; j <= r; j++) {
      const s = Math.floor(Math.sqrt((r + 0.35) ** 2 - j * j));
      this.g.fillRect(x - s, y + j, 2 * s + 1, 1);
    }
  }

  ring(x, y, r, c) {
    x = Math.round(x); y = Math.round(y);
    this.g.fillStyle = c;
    let a = r, b = 0, e = 1 - r;
    while (a >= b) {
      for (const [i, j] of [[a, b], [b, a], [-a, b], [-b, a], [a, -b], [b, -a], [-a, -b], [-b, -a]]) this.g.fillRect(x + i, y + j, 1, 1);
      b++;
      if (e < 0) e += 2 * b + 1; else { a--; e += 2 * (b - a) + 1; }
    }
  }

  line(x0, y0, x1, y1, c, r = 0, dash = 0) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy, n = 0;
    this.g.fillStyle = c;
    for (;;) {
      if (!dash || Math.floor(n / dash) % 2 === 0) { if (r) this.disc(x0, y0, r, c); else this.g.fillRect(x0, y0, 1, 1); }
      n++;
      if (x0 === x1 && y0 === y1) break;
      const f = 2 * e;
      if (f >= dy) { e += dy; x0 += sx; }
      if (f <= dx) { e += dx; y0 += sy; }
    }
  }

  poly(pts, c) {
    const ys = pts.map((p) => p[1]), lo = Math.floor(Math.min(...ys)), hi = Math.ceil(Math.max(...ys));
    this.g.fillStyle = c;
    for (let y = lo; y <= hi; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) this.g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1), 1);
    }
  }

  text(t, x, y, c = "#000", font = '12px "Okna Sans"', align = "left") {
    this.g.font = font;
    this.g.textBaseline = "alphabetic";
    this.g.textAlign = "left";
    const w = align === "left" ? 0 : this.g.measureText(t).width;
    this.g.fillStyle = c;
    this.g.fillText(t, Math.round(align === "center" ? x - w / 2 : align === "right" ? x - w : x), Math.round(y));
  }

  /** Polyline through values, one per column step. */
  plot(x, y, w, h, vals, lo, hi, c) {
    let px, py;
    vals.forEach((v, i) => {
      const a = x + (i * (w - 1)) / Math.max(1, vals.length - 1), b = y + h - 1 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * (h - 1);
      if (i) this.line(px, py, a, b, c);
      px = a; py = b;
    });
  }

  /** Oscilloscope background. */
  scope(x, y, w, h, nx = 10, ny = 6) {
    this.rect(x, y, w, h, "#061820");
    this.g.fillStyle = "#16424a";
    for (let i = 1; i < nx; i++) for (let j = y; j < y + h; j += 3) this.g.fillRect(x + Math.round((i * w) / nx), j, 1, 1);
    for (let i = 1; i < ny; i++) for (let j = x; j < x + w; j += 3) this.g.fillRect(j, y + Math.round((i * h) / ny), 1, 1);
  }
}

/** Runs fn(dt) every frame while alive() is true, at most fps times a second. */
export function loop(fn, alive, fps = 60) {
  let last = performance.now(), stop = false;
  const tick = (t) => {
    if (stop) return;
    requestAnimationFrame(tick);
    const dt = t - last;
    if (dt < 1000 / fps - 2) return;
    last = t;
    if (alive()) fn(Math.min(dt, 100) / 1000);
  };
  requestAnimationFrame(tick);
  return () => { stop = true; };
}

export const gauss = () => {
  let u = 0;
  while (!u) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
};
