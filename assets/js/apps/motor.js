// A DC motor with an H bridge. The controllers have the gains of motor-control-labs, the model is averaged over one period of the bridge.
import { el } from "../wm.js";
import { Pix, loop } from "../pix.js";

const RA = 2.581, LA = 0.028, K = 0.77564, J = 0.02215, B = 0.002953, TF = 0.5161, VDC = 230, T = 1e-4, SLOW = 5;

export class Drive {
  constructor() { this.i = this.w = this.th = this.duty = this.next = this.want = this.ref = this.set = this.load = 0; this.sw = this.si = 0; this.n = 0; this.old = false; }

  swap(old) { this.old = old; this.sw = old ? this.duty : this.i; this.si = this.duty; this.set = this.w; }

  /** One period of the bridge, 100 microseconds. */
  period() {
    if (this.old) { // laboratory 8: the speed controller sets the duty and does not know its limits
      const e = this.ref - this.w;
      this.next = Math.max(0, Math.min(1, 0.1 * e + this.sw));
      this.sw += 1 * T * e;
      this.want = 0;
    } else {
      if (this.n++ % 10 === 0) {
        this.set += (this.ref - this.set) * (1e-3 / 4.2e-3);
        const e = this.set - this.w, u = 17.848 * e + this.sw, v = Math.max(-30, Math.min(30, u));
        if (u === v || u > v !== e > 0) this.sw += 5.5776 * e;
        this.want = v;
      }
      const e = this.want - this.i, u = 0.4058 * e + this.si, v = Math.max(-1, Math.min(1, u));
      if (u === v || u > v !== e > 0) this.si += 0.0037406 * e;
      this.next = v;
    }
    for (let s = 0; s < 4; s++) {
      const h = T / 4, v = this.duty * VDC, i0 = this.i;
      this.i += h * (v - RA * this.i - K * this.w) / LA;
      if (this.old && this.i < 0) this.i = 0; // two transistors: the current cannot turn round
      const tq = K * (i0 + this.i) / 2 - B * this.w;
      const hold = TF + this.load, w0 = this.w;
      if (w0 === 0 && Math.abs(tq) <= hold) { /* friction and brake hold the shaft */ } else this.w += h * (tq - (w0 > 0 || (w0 === 0 && tq > 0) ? hold : -hold)) / J;
      if (w0 * this.w < 0) this.w = 0;
      this.th += h * this.w;
    }
    this.duty = this.next;
  }
}

function motor(p, cx, cy, angle, amps, brake) {
  const R = 34;
  for (const s of [-1, 1]) { p.rect(cx + s * (brake ? 69 : 80) - 7, cy - 24, 15, 49, "#000"); p.rect(cx + s * (brake ? 69 : 80) - 6, cy - 23, 13, 47, brake ? "#e23a30" : "#68707c"); }
  p.disc(cx, cy, R + 26, "#000"); p.disc(cx, cy, R + 25, "#68707c"); p.disc(cx, cy, R + 19, "#000"); p.disc(cx, cy, R + 18, "#343c48");
  for (const s of [-1, 1]) {
    const x = cx + (s < 0 ? -(R + 19) : R + 3);
    for (const y of [-19, 14]) { p.rect(x + 1, cy + y, 15, 6, "#000"); p.rect(x + 2, cy + y + 1, 13, 4, "#c47622"); }
    p.rect(x, cy - 13, 17, 27, "#000"); p.rect(x + 1, cy - 12, 15, 25, "#969ea8");
    p.text(s < 0 ? "N" : "S", x + 9, cy + 5, s < 0 ? "#e23a30" : "#000080", '700 12px "Okna Sans"', "center");
  }
  p.disc(cx, cy, R, "#000"); p.disc(cx, cy, R - 1, "#969ea8");
  for (let k = 0; k < 10; k++) {
    const a = angle + k * Math.PI / 5, x = cx + (R - 8) * Math.cos(a), y = cy - (R - 8) * Math.sin(a), left = Math.cos(a) < 0;
    const live = Math.abs(amps) > 1, hot = live && (amps > 0) === left;
    p.disc(x, y, 5, "#000"); p.disc(x, y, 4, !live ? "#786854" : hot ? "#e23a30" : "#3478e6");
    if (live && hot) { p.line(x - 2, y - 2, x + 2, y + 2, "#fff"); p.line(x - 2, y + 2, x + 2, y - 2, "#fff"); } else if (live) p.rect(x - 1, y - 1, 3, 3, "#fff");
  }
  p.disc(cx, cy, 13, "#000"); p.disc(cx, cy, 12, "#c47622");
  for (let k = 0; k < 10; k++) { const a = angle + (k + .5) * Math.PI / 5; p.line(cx + 6 * Math.cos(a), cy - 6 * Math.sin(a), cx + 12 * Math.cos(a), cy - 12 * Math.sin(a), "#000"); }
  p.disc(cx, cy, 5, "#000"); p.disc(cx, cy, 4, "#dfdfdf"); p.line(cx, cy, cx + 4 * Math.cos(angle), cy - 4 * Math.sin(angle), "#e23a30");
  for (const s of [-1, 1]) p.rect(cx - 3, cy + s * 17 - 3, 7, 7, "#202020");
}

function gauge(p, x, y, w, h, value, top, unit) {
  p.rect(x, y, w, h, "#808080"); p.rect(x + 1, y + 1, w - 1, h - 1, "#fff"); p.frame(x + 1, y + 1, w - 2, h - 2, "#000");
  const cx = x + w / 2, cy = y + h - 18, r = h - 24;
  for (let k = -4; k <= 4; k++) { const a = Math.PI / 2 - k / 4 * 1.15, q = k % 4 ? 3 : 5; p.line(cx + r * Math.cos(a), cy - r * Math.sin(a), cx + (r - q) * Math.cos(a), cy - (r - q) * Math.sin(a), "#000"); }
  const a = Math.PI / 2 - Math.max(-1, Math.min(1, value / top)) * 1.15;
  p.line(cx, cy, cx + (r - 6) * Math.cos(a), cy - (r - 6) * Math.sin(a), "#d02020"); p.rect(cx - 2, cy - 1, 5, 4, "#000");
  p.text(`${Math.round(value) || 0} ${unit}`, cx, y + h - 5, "#000", '11px "Okna Small"', "center");
}

export function openMotor(ctx) {
  const { wm, t } = ctx, W = 366, top = new Pix(W, 128), sc = new Pix(W, 118), d = new Drive();
  const speed = el("input", { type: "range", min: "-150", max: "150", step: "5", value: "0", "aria-label": t("motorSpeed") });
  const value = el("span", { class: "mono" }, "0 rad/s");
  let hand = false, loaded = false, clock = 0;
  const take = () => { hand = true; hint.textContent = t(d.old ? "motorOldHint" : "motorNewHint"); };
  const brake = el("button", { class: "check", role: "checkbox", "aria-checked": "false", onclick: () => { take(); loaded = !loaded; brake.setAttribute("aria-checked", loaded); } }, t("motorLoad"));
  const old = el("button", { class: "check", role: "checkbox", "aria-checked": "false", onclick: () => { d.swap(!d.old); if (!hand) clock = last = d.old ? 2.59 : 0; old.setAttribute("aria-checked", d.old); speed.min = d.old ? "0" : "-150"; if (hand) take(); peak = 0; } }, t("motorOld"));
  speed.addEventListener("input", () => { take(); d.ref = +speed.value; value.textContent = `${speed.value} rad/s`; peak = 0; });
  const node = el("div", { class: "demo", style: { gap: "4px" } }, top.c, el("div", { class: "down screen" }, sc.c),
    el("div", { class: "row", style: { flexWrap: "wrap" } }, el("span", {}, t("motorSpeed")), speed, value), el("div", { class: "row", style: { flexWrap: "wrap" } }, brake, old));
  const s1 = el("span", { class: "thin mono" }, ""), hint = el("span", { class: "thin" }, t("motorHint"));
  const win = wm.open({ id: "motor", title: "motor.exe", icon: "motor", w: W + 12, fixed: true, x: 300, y: 18, body: node, status: ["", ""] });
  win.status.replaceChildren(s1, hint);
  const LEN = 330, SPAN = 1.6, log = [];
  let peak = 0, carry = 0, column = 0, last = 0;
  const update = (dt) => {
    clock += dt / SLOW;
    if (!hand) { // a program until somebody takes the slider
      const c = clock % (d.old ? 2.6 : 2.2);
      if (d.old && c < last) { d.w = d.i = d.sw = d.duty = d.next = 0; peak = 0; }
      last = c;
      d.ref = c < .1 ? 0 : d.old || c < 1.1 ? 100 : c < 1.7 ? -100 : 0;
      loaded = !d.old && c > .5 && c < .8;
      speed.value = d.ref; value.textContent = `${d.ref} rad/s`; brake.setAttribute("aria-checked", loaded);
    }
    d.load = loaded ? 12 : 0;
    carry += dt / SLOW / T;
    for (; carry >= 1; carry--) {
      d.period();
      peak = Math.max(peak, Math.abs(d.i));
      column += T;
      if (column >= SPAN / LEN) { column = 0; log.push([d.ref, d.w, d.i]); if (log.length > LEN) log.shift(); }
    }
  };
  const draw = () => {
    top.rect(0, 0, W, 128, "#c0c0c0");
    motor(top, 92, 63, d.th / 4, d.i, loaded);
    gauge(top, 188, 2, 87, 62, d.w, 200, "rad/s");
    gauge(top, 279, 2, 87, 62, d.i, d.old ? 90 : 40, "A");
    const rows = d.old ? [[t("motorAsk"), `${(100 * d.next).toFixed(0)} %`]] : [[t("motorAskI"), `${d.want.toFixed(1)} A`], [t("motorAsk"), `${(100 * d.next).toFixed(0)} %`]];
    rows.push([t("motorPeak"), `${peak.toFixed(0)} A`]);
    rows.forEach(([a, b], i) => { top.text(a, 190, 80 + i * 16, "#000", '11px "Okna Small"'); top.text(b, W - 2, 80 + i * 16, i === rows.length - 1 && peak > 31 ? "#d02020" : "#000080", '700 12px "Okna Sans"', "right"); });
    sc.scope(0, 0, W, 118, 8, 6);
    const X = W - LEN, map = (v, lo, hi, y, h) => y + h - 1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (h - 1);
    const m = d.old ? 90 : 34;
    for (const [v, lo, hi, y, h, c] of [[100, -160, 260, 2, 72, "#2ee66e"], [0, -160, 260, 2, 72, "#2ee66e"], [-100, -160, 260, 2, 72, "#2ee66e"], [d.old ? 80 : 30, -m, m, 78, 38, "#ffb000"], [0, -m, m, 78, 38, "#ffb000"]]) {
      const q = map(v, lo, hi, y, h);
      sc.text(String(v), X - 5, q + 4, c, '11px "Okna Small"', "right"); sc.rect(X - 3, q, 3, 1, c);
    }
    const line = (k, lo, hi, y, h, c, r = 0) => { let px, py; log.forEach((s, i) => { const x = X + i, q = map(s[k], lo, hi, y, h); if (i) { sc.line(px, py, x, q, c); if (r) sc.line(px, py + 1, x, q + 1, c); } px = x; py = q; }); };
    line(0, -160, 260, 2, 72, "#78aaff"); line(1, -160, 260, 2, 72, "#2ee66e", 1); line(2, -m, m, 78, 38, "#ffb000", 1);
    s1.textContent = `1 : ${SLOW}`;
  };
  const stop = loop((dt) => { update(dt); draw(); }, () => wm.visible(win), 30);
  win.onclose = stop;
  win.test = { state: () => ({ w: d.w, i: d.i, ref: d.ref, peak, old: d.old, n: log.length }), drive: d };
  return win;
}
