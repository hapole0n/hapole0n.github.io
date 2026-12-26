// A small Paint: a picture of colour numbers, tools that change it, and an undo list.

/** The 28 colours of the palette, dark row first. */
export const COLOURS = ["#000000", "#808080", "#800000", "#808000", "#008000", "#008080", "#000080", "#800080", "#808040", "#004040", "#0080ff", "#004080", "#4000ff", "#804000",
  "#ffffff", "#c0c0c0", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff", "#ffff80", "#00ff80", "#80ffff", "#8080ff", "#ff0080", "#ff8040"];
export const BLACK = 0, WHITE = 14;

export class Picture {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Uint8Array(w * h).fill(WHITE); this.old = []; }

  /** Call before every change that the visitor should be able to take back. */
  keep() { this.old.push(this.px.slice()); if (this.old.length > 60) this.old.shift(); }
  undo() { const p = this.old.pop(); if (p) this.px = p; return !!p; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : this.px[y * this.w + x]; }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.px[y * this.w + x] = c; }

  disc(x, y, r, c) { for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r + .4) this.set(x + i, y + j, c); }

  /** A line of any thickness, without gaps. */
  line(x0, y0, x1, y1, c, r = 0) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    for (let e = dx + dy; ;) {
      if (r) this.disc(x0, y0, r, c); else this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) return;
      const f = 2 * e;
      if (f >= dy) { e += dy; x0 += sx; }
      if (f <= dx) { e += dx; y0 += sy; }
    }
  }

  box(x0, y0, x1, y1, c) { this.line(x0, y0, x1, y0, c); this.line(x1, y0, x1, y1, c); this.line(x1, y1, x0, y1, c); this.line(x0, y1, x0, y0, c); }

  /** Pours a colour over everything of one colour that is connected. Row by row, so a big area is no problem. */
  fill(x, y, c) {
    const from = this.get(x, y), { w, h, px } = this;
    if (from < 0 || from === c) return 0;
    const todo = [[x, y]];
    let n = 0;
    while (todo.length) {
      let [a, b] = todo.pop();
      if (px[b * w + a] !== from) continue;
      while (a > 0 && px[b * w + a - 1] === from) a--;
      let up = false, down = false;
      for (; a < w && px[b * w + a] === from; a++) {
        px[b * w + a] = c;
        n++;
        if (b > 0) { const s = px[(b - 1) * w + a] === from; if (s && !up) todo.push([a, b - 1]); up = s; }
        if (b < h - 1) { const s = px[(b + 1) * w + a] === from; if (s && !down) todo.push([a, b + 1]); down = s; }
      }
    }
    return n;
  }

  /** Filled ellipse with a black border. A power above 2 makes it more and more like a box. */
  blob(cx, cy, rx, ry, c = WHITE, n = 2) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const f = (a, b) => (Math.abs(x - cx) / a) ** n + (Math.abs(y - cy) / b) ** n, out = f(rx, ry), inside = f(rx - 1.3, ry - 1.3);
      if (out <= 1) this.set(x, y, inside <= 1 ? c : BLACK);
    }
  }
}

/** The page of the colouring book: a capybara in a hot spring with an orange on its head. Every part is closed, so it can be filled. */
export function capybara(p) {
  const { w, h } = p;
  p.px.fill(WHITE);
  p.blob(26, 24, 12, 12); // sun
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; p.line(Math.round(26 + 15 * Math.cos(a)), Math.round(24 + 15 * Math.sin(a)), Math.round(26 + 20 * Math.cos(a)), Math.round(24 + 20 * Math.sin(a)), BLACK); }
  // hills
  let last;
  for (let x = 0; x < w; x++) { const y = Math.round(78 - 16 * Math.sin((x + 10) / 34) - 7 * Math.sin(x / 13)); if (last !== undefined) p.line(x - 1, last, x, y, BLACK); last = y; }
  // body, then the head in front of it
  p.blob(82, 100, 54, 38, WHITE, 2.4);
  p.blob(127, 52, 6, 7); // far ear
  p.blob(143, 78, 40, 25, WHITE, 3.4); // a head like a box
  for (let y = 70; y < 98; y++) for (let x = 100; x < 126; x++) if (p.get(x, y) === BLACK) p.set(x, y, WHITE); // no line between body and head
  p.blob(114, 55, 7, 8); // near ear
  p.blob(114, 56, 3.5, 4.5);
  for (let y = 54; y < 103; y++) p.set(Math.round(160 - 5 * Math.sin((y - 54) / 48 * Math.PI)), y, BLACK); // muzzle
  p.blob(176, 65, 4.5, 3.5, BLACK, 3); p.set(177, 63, WHITE); p.set(178, 63, WHITE); // nose
  p.line(181, 86, 172, 89, BLACK); p.line(172, 89, 164, 86, BLACK); // it is not impressed
  p.line(136, 67, 148, 67, BLACK); p.line(136, 68, 148, 68, BLACK); p.line(138, 69, 146, 69, BLACK); p.line(139, 70, 145, 70, BLACK); // half closed eye
  for (const [x, y] of [[166, 74], [172, 77], [167, 80], [177, 74]]) p.set(x, y, BLACK);
  for (const [x, y] of [[60, 80], [74, 74], [88, 84], [52, 94], [70, 92], [100, 78]]) p.line(x, y, x - 4, y + 5, BLACK); // fur
  p.blob(142, 42, 13, 12); // orange
  p.set(138, 37, BLACK); p.set(144, 40, BLACK); p.set(139, 45, BLACK);
  p.line(142, 31, 143, 26, BLACK); p.blob(151, 25, 7, 4); p.line(145, 25, 150, 25, BLACK);
  // water in front of everything, its edge is one closed line
  last = undefined;
  for (let x = 0; x < w; x++) {
    const y = Math.round(112 + 2.4 * Math.sin(x / 6) + 1.5 * Math.sin(x / 15));
    for (let j = y; j < h; j++) p.set(x, j, WHITE);
    if (last !== undefined) p.line(x - 1, last, x, y, BLACK);
    last = y;
  }
  for (const [x, y, l] of [[14, 126, 18], [60, 122, 26], [120, 128, 22], [168, 121, 18], [36, 138, 24], [96, 140, 20], [150, 139, 26]]) { p.line(x, y, x + l, y, BLACK); p.line(x + 4, y + 1, x + l - 5, y + 1, BLACK); }
  for (const x of [58, 86, 186]) for (let k = 0; k < 24; k++) p.set(Math.round(x + 3 * Math.sin(k / 3)), 60 - k - (x === 58 ? 8 : x === 86 ? 14 : 0), k % 6 < 4 ? BLACK : WHITE); // steam
}
