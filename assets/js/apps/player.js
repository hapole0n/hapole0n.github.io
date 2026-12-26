// Plays small films and reduces them to 125 colours while they run, the way a video window looked in 1995.
import { el } from "../wm.js";
import { Pix, loop } from "../pix.js";

const W = 336, H = 252;
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const STEP = 51; // six levels
const LUT = new Uint8Array(64 * 256); // threshold and value to the output level
for (let i = 0; i < 64; i++) for (let v = 0; v < 256; v++) LUT[i * 256 + v] = Math.min(255, Math.floor((v + ((BAYER[i] + .5) / 64) * STEP) / STEP) * STEP);

export function reduce(data, w, h) {
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const o = ((y & 7) * 8 + (x & 7)) * 256;
    data[i] = LUT[o + data[i]]; data[i + 1] = LUT[o + data[i + 1]]; data[i + 2] = LUT[o + data[i + 2]];
  }
}

const glyph = { play: "M2 0h1v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-1z", pause: "M1 0h2v9h-2zM5 0h2v9h-2z", next: "M1 0h1v1h1v1h1v1h1v1h1V0h1v9h-1V5h-1v1h-1v1h-1v1h-1v1h-1z" };
const sign = (k) => el("span", { html: `<svg width="9" height="9" shape-rendering="crispEdges"><path d="${glyph[k]}"/></svg>`, style: { lineHeight: 0 } });

export function openPlayer(ctx, first = "arm") {
  const { wm, t, clips } = ctx;
  const p = new Pix(W, H), v = el("video", { muted: true, playsinline: true, preload: "auto" });
  v.muted = true;
  let i = Math.max(0, clips.findIndex((c) => c.id === first)), full = false;
  const clock = el("span", { class: "mono", style: { background: "#000", color: "#2ee66e", padding: "2px 5px", boxShadow: "inset 1px 1px #808080" } }, "00:00");
  const bar = el("input", { type: "range", min: "0", max: "1000", value: "0", style: { flex: "1", width: "60px" }, "aria-label": t("position") });
  const play = el("button", { class: "btn", style: { padding: "4px 6px" }, "aria-label": t("play") }, sign("pause"));
  const next = el("button", { class: "btn", style: { padding: "4px 6px" }, "aria-label": t("next"), onclick: () => load(i + 1) }, sign("next"));
  const cap = el("div", { style: { minHeight: "30px", padding: "2px 2px 0" } }, "");
  const mode = el("button", { class: "btn", onclick: () => { full = !full; mode.textContent = full ? t("colMany") : t("colFew"); draw(); } }, t("colFew"));
  const node = el("div", { class: "demo", style: { gap: "4px" } }, el("div", { class: "down screen" }, p.c), el("div", { class: "row", style: { gap: "4px" } }, play, next, bar, clock), cap,
    el("div", { class: "row" }, mode, el("span", { class: "grow" })));
  const win = wm.open({ id: "player", title: "video", icon: "player", w: W + 12, fixed: true, x: 590, y: 12, body: node });
  const show = () => play.replaceChildren(sign(v.paused ? "play" : "pause"));
  const draw = () => {
    if (v.readyState < 2) return;
    p.g.drawImage(v, 0, 0, W, H);
    if (!full) { const d = p.g.getImageData(0, 0, W, H); reduce(d.data, W, H); p.g.putImageData(d, 0, 0); }
  };
  function load(n) {
    i = (n + clips.length) % clips.length;
    const c = clips[i];
    const poster = new Image();
    poster.onload = () => { if (v.readyState < 2) p.g.drawImage(poster, 0, 0, W, H); };
    poster.src = `assets/media/${c.id}.png`;
    v.src = `assets/media/${c.id}.mp4`;
    v.play().catch(() => {}).finally(show);
    win.node.querySelector("header span").textContent = c.file;
    win.task.querySelector("span").textContent = c.file;
    cap.textContent = c[ctx.lang()];
  }
  play.addEventListener("click", () => { if (v.paused) v.play(); else v.pause(); show(); });
  bar.addEventListener("input", () => { v.currentTime = (bar.value / 1000) * (v.duration || 0); setTimeout(draw, 60); });
  v.addEventListener("ended", () => load(i + 1));
  v.addEventListener("seeked", draw);
  const stop = loop(() => {
    if (v.paused || v.readyState < 2) return;
    draw();
    bar.value = (v.currentTime / v.duration) * 1000 || 0;
    clock.textContent = "00:" + String(Math.floor(v.currentTime)).padStart(2, "0");
  }, () => wm.visible(win), 15);
  win.onclose = () => { stop(); v.pause(); v.removeAttribute("src"); v.load(); };
  win.load = (id) => load(clips.findIndex((c) => c.id === id));
  load(i);
  return win;
}
