// Correlation power analysis of the first AES round, live. The attacker sees plaintexts and noisy power samples, never the key.
import { el } from "../wm.js";
import { Pix, loop, gauss } from "../pix.js";

export const SBOX = (() => { // from the definition: inverse in GF(2^8), then the affine map
  const s = new Uint8Array(256);
  let p = 1, q = 1;
  do {
    p = p ^ ((p << 1) & 255) ^ (p & 128 ? 0x1b : 0);
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255;
    if (q & 128) q ^= 9;
    const x = q ^ ((q << 1) | (q >> 7)) ^ ((q << 2) | (q >> 6)) ^ ((q << 3) | (q >> 5)) ^ ((q << 4) | (q >> 4));
    s[p] = (x ^ 0x63) & 255;
  } while (p !== 1);
  s[0] = 0x63;
  return s;
})();
export const HW = Uint8Array.from({ length: 256 }, (_, i) => { let n = 0; for (let v = i; v; v >>= 1) n += v & 1; return n; });

/** Running sums for 16 key bytes and 256 guesses each. */
export class Cpa {
  constructor() {
    this.n = 0;
    this.sx = new Float64Array(16); this.sxx = new Float64Array(16);
    this.sh = new Float64Array(4096); this.shh = new Float64Array(4096); this.shx = new Float64Array(4096);
  }

  add(plain, power) {
    this.n++;
    for (let b = 0; b < 16; b++) {
      const x = power[b], o = b << 8, p = plain[b];
      this.sx[b] += x; this.sxx[b] += x * x;
      for (let k = 0; k < 256; k++) { const h = HW[SBOX[p ^ k]]; this.sh[o + k] += h; this.shh[o + k] += h * h; this.shx[o + k] += h * x; }
    }
  }

  corr(b) {
    const n = this.n, o = b << 8, vx = n * this.sxx[b] - this.sx[b] ** 2, r = new Float32Array(256);
    if (n > 2) for (let k = 0; k < 256; k++) {
      const vh = n * this.shh[o + k] - this.sh[o + k] ** 2;
      r[k] = vh > 0 && vx > 0 ? (n * this.shx[o + k] - this.sh[o + k] * this.sx[b]) / Math.sqrt(vh * vx) : 0;
    }
    return r;
  }

  best(b) {
    const r = this.corr(b);
    let i = 0, second = 0;
    for (let k = 1; k < 256; k++) if (r[k] > r[i]) i = k;
    for (let k = 0; k < 256; k++) if (k !== i && r[k] > second) second = r[k];
    // the gap between the first and the second guess in units of the noise of a correlation (Fisher)
    const z = Math.sqrt(Math.max(0, this.n - 3)) * (Math.atanh(Math.min(.999, r[i])) - Math.atanh(Math.min(.999, second)));
    return { guess: i, r: r[i], sure: z > 3.2 };
  }
}

export function measure(key, sigma, masked, plain, power) {
  for (let b = 0; b < 16; b++) {
    plain[b] = Math.floor(Math.random() * 256);
    const m = masked ? Math.floor(Math.random() * 256) : 0;
    power[b] = HW[SBOX[plain[b] ^ key[b]] ^ m] + sigma * gauss();
  }
}

export function openAes(ctx) {
  const { wm, t } = ctx, W = 416, H1 = 74, H2 = 104;
  const a = new Pix(W, H1), c = new Pix(W, H2);
  const secret = el("input", { class: "field mono", maxlength: "16", value: "cebularz lublin!", size: "17", style: { width: "134px" }, "aria-label": t("aesKey"), spellcheck: "false", autocomplete: "off" });
  const noise = el("input", { type: "range", min: "2", max: "14", value: "6", "aria-label": t("aesNoise") });
  const mask = el("button", { class: "check", role: "checkbox", "aria-checked": "false", onclick: () => { masked = !masked; mask.setAttribute("aria-checked", masked); start(); } }, t("aesMask"));
  const cells = Array.from({ length: 16 }, () => el("span", {}, "?"));
  const node = el("div", { class: "demo", style: { gap: "4px" } },
    el("div", { class: "row", style: { flexWrap: "wrap" } }, el("span", {}, t("aesKey")), secret, el("button", { class: "btn", onclick: () => start() }, t("aesStart")), el("span", { class: "grow" })),
    el("div", { class: "down screen" }, a.c), el("div", { class: "down screen" }, c.c),
    el("div", { class: "row" }, el("span", {}, t("aesFound")), el("div", { class: "cells grow" }, cells)),
    el("div", { class: "row", style: { flexWrap: "wrap" } }, el("span", {}, t("aesNoise")), noise, mask));
  const info = el("span", { class: "thin mono" }, ""), msg = el("span", { class: "thin" }, "");
  const win = wm.open({ id: "aes", title: "power attack.exe", icon: "key", w: W + 12, fixed: true, x: 262, y: 14, body: node, status: ["", ""] });
  win.status.replaceChildren(info, msg);

  let key, cpa, masked = false, sigma = 1.5, sel = 0, hold = 0, trace = [];
  const plain = new Uint8Array(16), power = new Float64Array(16);
  function start() {
    const text = (secret.value + " ".repeat(16)).slice(0, 16);
    key = Uint8Array.from(text, (ch) => (ch.charCodeAt(0) < 256 ? ch.charCodeAt(0) : 63));
    cpa = new Cpa(); sel = 0; hold = 0;
  }
  start();
  noise.addEventListener("input", () => { sigma = noise.value / 4; start(); });
  secret.addEventListener("change", start);
  cells.forEach((s, i) => s.addEventListener("click", () => { sel = i; hold = 6; }));

  const update = (dt) => {
    const speed = cpa.n < 60 ? 1 : cpa.n < 300 ? 4 : 10;
    if (cpa.n < 20000) for (let i = 0; i < speed; i++) { measure(key, sigma, masked, plain, power); cpa.add(plain, power); }
    // a trace: clock ripple, sixteen S-box look ups, noise
    trace = [];
    for (let b = 0; b < 16; b++) for (let s = 0; s < 26; s++) {
      const spike = s > 4 && s < 9 ? power[b] * (s === 6 ? 1 : .55) : 0;
      trace.push(2.2 + 1.1 * Math.sin((s / 26) * 4 * Math.PI) + spike + .25 * gauss());
    }
    hold -= dt;
  };
  const draw = () => {
    a.scope(0, 0, W, H1, 16, 4);
    a.rect(sel * 26, 0, 26, H1, "#0e3440");
    a.plot(0, 4, W, H1 - 8, trace, 0, 12, "#ffe020");
    a.text(t("aesTrace"), 5, 12, "#8ab4b4", '11px "Okna Small"');
    let ok = 0, firstOpen = -1;
    for (let b = 0; b < 16; b++) {
      const v = cpa.best(b), ch = v.guess >= 33 && v.guess < 127 ? String.fromCharCode(v.guess) : v.guess === 32 ? "_" : v.guess.toString(16).padStart(2, "0");
      cells[b].textContent = cpa.n < 8 ? "?" : ch;
      cells[b].classList.toggle("ok", v.sure);
      if (v.sure) ok++; else if (firstOpen < 0) firstOpen = b;
    }
    if (hold <= 0) sel = firstOpen < 0 ? Math.floor(performance.now() / 900) % 16 : firstOpen;
    const r = cpa.corr(sel), best = cpa.best(sel), top = Math.max(.25, best.r * 1.15), lim = 4 / Math.sqrt(Math.max(16, cpa.n));
    c.rect(0, 0, W, H2, "#fff");
    const y0 = H2 - 16, k = (H2 - 34) / top, left = 40;
    c.line(left, y0, W - 8, y0, "#000"); c.line(left - 1, 14, left - 1, y0, "#000");
    c.line(left, y0 - lim * k, W - 8, y0 - lim * k, "#c0c0c0", 0, 3);
    for (let g = 0; g < 256; g++) { const h = Math.max(0, r[g]) * k, x = left + 2 + Math.floor(g * 1.4); if (g !== best.guess) c.rect(x, y0 - h, 1, h, "#8098c8"); }
    { const h = best.r * k, x = left + 2 + Math.floor(best.guess * 1.4); c.rect(x - 1, y0 - h, 3, h, best.sure ? "#109040" : "#d02020"); c.text("0x" + best.guess.toString(16).padStart(2, "0"), Math.min(W - 30, Math.max(left + 2, x - 10)), Math.max(12, y0 - h - 4), best.sure ? "#107030" : "#a01010", '700 12px "Okna Mono"'); }
    c.text(top.toFixed(2), left - 4, 20, "#000", '11px "Okna Small"', "right"); c.text("0", left - 4, y0 + 3, "#000", '11px "Okna Small"', "right");
    c.text(t("aesAxis") + " " + (sel + 1), left + 2, H2 - 3, "#404040", '11px "Okna Small"');
    info.textContent = `${t("aesTraces")} ${String(cpa.n).padStart(5)}`;
    msg.textContent = masked ? t("aesMasked") : ok === 16 ? t("aesDone") : `${t("aesBytes")} ${ok}/16`;
  };
  win.onclose = loop((dt) => { update(dt); draw(); }, () => wm.visible(win), 30);
  win.test = { state: () => ({ n: cpa.n, text: cells.map((s) => s.textContent).join(""), sure: cells.filter((s) => s.classList.contains("ok")).length }) };
  return win;
}
