// Where is the sound? Four microphones, differences of arrival times, a position found by least squares.
import { el } from "../wm.js";
import { Pix, loop, gauss } from "../pix.js";

const W = 330, H = 236, M = 4; // one pixel is four metres
const MICS = [[52, 44], [282, 56], [262, 196], [66, 186]];

/** Gauss-Newton on the differences of distance to the first microphone. Positions in metres. */
export function locate(mics, diffs, start) {
  let [x, y] = start;
  for (let it = 0; it < 30; it++) {
    let a = 1e-6, b = 0, c = 1e-6, p = 0, q = 0;
    const d0 = Math.hypot(x - mics[0][0], y - mics[0][1]) || 1e-6;
    for (let i = 1; i < mics.length; i++) {
      const d = Math.hypot(x - mics[i][0], y - mics[i][1]) || 1e-6;
      const jx = (x - mics[i][0]) / d - (x - mics[0][0]) / d0, jy = (y - mics[i][1]) / d - (y - mics[0][1]) / d0, e = diffs[i - 1] - (d - d0);
      a += jx * jx; b += jx * jy; c += jy * jy; p += jx * e; q += jy * e;
    }
    const det = a * c - b * b;
    if (Math.abs(det) < 1e-9) break;
    let sx = (c * p - b * q) / det, sy = (a * q - b * p) / det;
    const s = Math.hypot(sx, sy);
    if (s > 60) { sx *= 60 / s; sy *= 60 / s; }
    x += sx; y += sy;
    if (s < 0.01) break;
  }
  return [x, y];
}

class Hum { // a drone in the loudspeaker: blade frequency and harmonics, only after a click
  constructor() {
    const A = window.AudioContext || window.webkitAudioContext;
    this.ac = new A();
    this.out = this.ac.createGain();
    this.out.gain.value = 0;
    this.out.connect(this.ac.destination);
    this.osc = [1, 2, 3, 4, 6].map((n, i) => {
      const o = this.ac.createOscillator(), g = this.ac.createGain();
      o.type = i ? "triangle" : "sawtooth"; o.frequency.value = 148 * n * (1 + i * .0013); g.gain.value = .5 / n;
      o.connect(g); g.connect(this.out); o.start();
      return [o, n];
    });
  }

  set(level, wobble) {
    this.out.gain.setTargetAtTime(level * .09, this.ac.currentTime, .05);
    for (const [o, n] of this.osc) o.frequency.setTargetAtTime(148 * n * (1 + wobble * .03), this.ac.currentTime, .08);
  }

  stop() { this.ac.close(); }
}

export function openRadar(ctx) {
  const { wm, t } = ctx, p = new Pix(W, H), sp = new Pix(W, 40);
  const err = el("input", { type: "range", min: "0", max: "20", value: "4", "aria-label": t("radarNoise") });
  let hum = null, ms = 4;
  const snd = el("button", { class: "check", role: "checkbox", "aria-checked": "false", onclick: () => {
    if (hum) { hum.stop(); hum = null; } else hum = new Hum();
    snd.setAttribute("aria-checked", !!hum);
  } }, t("radarSound"));
  const node = el("div", { class: "demo", style: { gap: "4px" } }, el("div", { class: "down screen" }, p.c), el("div", { class: "down screen" }, sp.c),
    el("div", { class: "row", style: { flexWrap: "wrap" } }, el("span", {}, t("radarNoise")), err, snd));
  const s1 = el("span", { class: "thin mono" }, ""), s2 = el("span", { class: "thin" }, t("radarHint"));
  const win = wm.open({ id: "radar", title: "drone radar.exe", icon: "radar", w: W + 12, fixed: true, x: 420, y: 24, body: node, status: ["", ""] });
  win.status.replaceChildren(s1, s2);
  const errText = el("span", { class: "mono" }, "4 ms");
  err.after(errText);
  err.addEventListener("input", () => { ms = +err.value; errText.textContent = `${ms} ms`; });

  const drone = { x: 150, y: 90 }, est = { x: 165 * M, y: 118 * M }, trail = [];
  let ptr = null, miss = 0, time = 0, fixes = 0, sweep = 0, last = 0, diffs = [0, 0, 0];
  p.c.addEventListener("pointerdown", (e) => { p.c.setPointerCapture(e.pointerId); ptr = wm.local(e, p.c); });
  p.c.addEventListener("pointermove", (e) => { if (ptr) ptr = wm.local(e, p.c); });
  p.c.addEventListener("pointerup", () => { ptr = null; time = Math.atan2(drone.y - 118, drone.x - 165); });

  const mics = MICS.map(([x, y]) => [x * M, y * M]);
  const update = (dt) => {
    time += dt * .35; sweep += dt * 1.6;
    if (ptr) { drone.x += (Math.max(4, Math.min(W - 4, ptr[0])) - drone.x) * .25; drone.y += (Math.max(4, Math.min(H - 4, ptr[1])) - drone.y) * .25; }
    else { const tx = 165 + 118 * Math.cos(time), ty = 118 + 82 * Math.sin(time * 1.31); drone.x += (tx - drone.x) * .03; drone.y += (ty - drone.y) * .03; }
    if ((last += dt) > .1) {
      last = 0; fixes++;
      const d = mics.map(([x, y]) => Math.hypot(drone.x * M - x, drone.y * M - y) + 0.343 * ms * gauss());
      diffs = d.slice(1).map((v) => v - d[0]);
      const [x, y] = locate(mics, diffs, [est.x, est.y]);
      if (Number.isFinite(x) && Math.abs(x) < 4000 && Math.abs(y) < 4000) { est.x = x; est.y = y; } else { est.x = 165 * M; est.y = 118 * M; }
      miss = Math.hypot(est.x - drone.x * M, est.y - drone.y * M);
      trail.push([est.x / M, est.y / M]);
      if (trail.length > 60) trail.shift();
    }
    if (hum) hum.set(Math.min(1, 26 / Math.min(...MICS.map(([x, y]) => 8 + Math.hypot(drone.x - x, drone.y - y)))) * 2.2, Math.sin(time * 9));
  };
  const draw = () => {
    p.rect(0, 0, W, H, "#04201c");
    p.g.fillStyle = "#0b3b32";
    for (let x = 25; x < W; x += 25) for (let y = 0; y < H; y += 3) p.g.fillRect(x, y, 1, 1);
    for (let y = 25; y < H; y += 25) for (let x = 0; x < W; x += 3) p.g.fillRect(x, y, 1, 1);
    // curves of equal difference of arrival time, one for each pair
    const cols = ["#1c8a6c", "#2a6fa8", "#8a6a1c"];
    for (let i = 1; i < 4; i++) {
      p.g.fillStyle = cols[i - 1];
      const [ax, ay] = MICS[0], [bx, by] = MICS[i], want = diffs[i - 1] / M;
      for (let y = 0; y < H; y += 1) for (let x = (y % 2); x < W; x += 2) {
        const f = Math.hypot(x - bx, y - by) - Math.hypot(x - ax, y - ay) - want;
        if (f > -.75 && f < .75) p.g.fillRect(x, y, 1, 1);
      }
    }
    MICS.forEach(([x, y], i) => {
      const r = (sweep * 24 + i * 9) % 30;
      p.ring(x, y, Math.round(r), "#116a4c");
      p.rect(x - 3, y - 3, 7, 7, "#000"); p.rect(x - 2, y - 2, 5, 5, "#2ee66e"); p.text(String(i + 1), x + 6, y - 3, "#7ff0a8", '11px "Okna Small"');
    });
    trail.forEach(([x, y], i) => p.rect(x, y, 1, 1, i > 36 ? "#ff8080" : "#803030"));
    const [ex, ey] = [est.x / M, est.y / M], [dx, dy] = [Math.round(drone.x), Math.round(drone.y)];
    p.frame(Math.round(ex) - 9, Math.round(ey) - 9, 19, 19, "#ff4040");
    p.line(dx - 6, dy - 4, dx + 6, dy + 4, "#e0e0e0"); p.line(dx - 6, dy + 4, dx + 6, dy - 4, "#e0e0e0"); p.rect(dx - 2, dy - 1, 5, 3, "#fff");
    const f = Math.floor(sweep * 12) % 2;
    for (const [a, b] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) p.rect(dx + a - (f ? 3 : 1), dy + b, f ? 7 : 3, 1, "#ffe020");
    // spectrum of microphone nearest to the drone
    const near = Math.min(...MICS.map(([x, y]) => Math.hypot(drone.x - x, drone.y - y))), lvl = Math.min(1, 40 / (near + 12));
    sp.scope(0, 0, W, 40, 12, 4);
    for (let x = 1; x < W; x += 3) {
      const hz = x * 5, k = hz / 148, n = Math.round(k), peak = n > 0 && Math.abs(k - n) < .06 ? 34 * lvl / Math.sqrt(n) : 0;
      const h = Math.max(2 + Math.random() * 4, peak * (.8 + .2 * Math.random()));
      sp.rect(x, 39 - h, 2, h, peak > 4 ? "#2ee66e" : "#1c6a5a");
    }
    sp.text(t("radarSpec"), 5, 11, "#8ab4b4", '11px "Okna Small"');
    s1.textContent = `${t("radarErr")} ${miss.toFixed(1).padStart(5)} m`;
  };
  const stop = loop((dt) => { update(dt); draw(); }, () => wm.visible(win), 30);
  win.onclose = () => { stop(); if (hum) hum.stop(); };
  win.test = { state: () => ({ drone: { ...drone }, est: { x: est.x / M, y: est.y / M }, fixes }) };
  return win;
}
