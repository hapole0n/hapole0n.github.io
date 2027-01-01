// The film window. Films are shown sharp; the button with 125 colours reduces them while they run, the way a video window looked in 1995.
import { el, img } from "../wm.js";
import { Pix, loop } from "../pix.js";

const W = 402, H = 273;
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

const glyph = { play: "M2 0h1v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-1z", pause: "M1 0h2v9h-2zM5 0h2v9h-2z", next: "M1 0h1v1h1v1h1v1h1v1h1V0h1v9h-1V5h-1v1h-1v1h-1v1h-1v1h-1z", back: "M7 0h-1v1h-1v1h-1v1h-1v1h-1V0h-1v9h1V5h1v1h1v1h1v1h1v1h1z" };
export const sign = (k) => el("span", { html: `<svg width="9" height="9" shape-rendering="crispEdges"><path d="${glyph[k]}"/></svg>`, style: { lineHeight: 0 } });
const thumb = () => matchMedia("(pointer: coarse)").matches; // larger buttons, see the end of desktop.css
/** Height of the player for a width: picture, title bar, buttons, two lines of text. */
export const playerHeight = (w) => Math.round((w - 12) * H / W) + (thumb() ? 111 : 91);

export function openPlayer(ctx, first = "bcm", place = {}) {
  const { wm, t, clips } = ctx;
  const old = wm.wins.find((v) => v.id === "player");
  if (old) { wm.open({ id: "player" }); return old; }
  const v = el("video", { muted: true, playsinline: true, preload: "auto", tabindex: "-1", "aria-hidden": "true" }), p = new Pix(W, H);
  v.muted = true;
  p.c.hidden = true;
  let i = -1, few = false, rounds = 0;
  const clock = el("span", { class: "mono clock" }, "00:00");
  const bar = el("input", { type: "range", min: "0", max: "1000", value: "0", class: "grow", style: { width: "40px" }, "aria-label": t("position") });
  const b = (name, on) => el("button", { class: "btn tool", "aria-label": t(name), title: t(name), onclick: on }, sign(name));
  const play = b("pause", () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
  const cap = el("div", { class: "caption" }, ""), more = el("button", { class: "btn", style: { flex: "none" } }, t("more"));
  const mode = el("button", { class: "btn", "aria-pressed": "false", title: t("colHint"), onclick: () => { few = !few; mode.classList.toggle("on", few); mode.setAttribute("aria-pressed", few); p.c.hidden = !few; draw(); } }, t("colFew"));
  const node = el("div", { class: "player" }, el("div", { class: "down screen" }, v, p.c), el("div", { class: "row", style: { gap: "3px" } }, b("back", () => load(i - 1)), play, b("next", () => load(i + 1)), bar, clock, mode), el("div", { class: "row under" }, cap, more));
  const w = Math.min(place.w ?? W + 12, wm.desk.offsetWidth);
  const win = wm.open({ id: "player", title: t("video"), icon: "player", w, h: place.h ?? playerHeight(w), x: place.x ?? 180, y: place.y ?? 12, body: node, calm: place.calm, keep: place.keep });
  const show = () => play.replaceChildren(sign(v.paused ? "play" : "pause"));
  v.addEventListener("play", show);
  v.addEventListener("pause", show);
  const draw = () => {
    if (!few || v.readyState < 2) return;
    p.g.drawImage(v, 0, 0, W, H);
    const d = p.g.getImageData(0, 0, W, H);
    reduce(d.data, W, H);
    p.g.putImageData(d, 0, 0);
  };
  function load(n) {
    i = (n + clips.length) % clips.length;
    const c = clips[i];
    rounds = 0;
    v.poster = `assets/media/${c.id}.webp`;
    v.src = `assets/media/${c.id}.mp4`;
    if (ctx.calm()) show(); else v.play().catch(() => {}).finally(show);
    win.rename(c.file, c.icon);
    cap.textContent = c[ctx.lang()];
    const target = c.event ? "hackathon:" + c.event : ctx.project(c.work) ? "project:" + ctx.project(c.work).id : [ctx.works.find((x) => x.id === c.work).app].find(ctx.has);
    more.hidden = !target;
    more.replaceChildren(img(c.event ? "globe" : ctx.project(c.work) ? "folder" : "joystick", true), c.event || ctx.project(c.work) ? t("more") : t("runDemo"));
    more.onclick = () => ctx.run(target);
    ctx.onclip?.(c, i);
  }
  v.addEventListener("playing", () => { new Image().src = `assets/media/${clips[(i + 1) % clips.length].id}.webp`; }); // the first frame of the next film, so nothing goes black in between. Not before this one runs
  bar.addEventListener("input", () => { v.currentTime = (bar.value / 1000) * (v.duration || 0); });
  v.addEventListener("ended", () => { // a short film runs twice, then comes the next one
    if (v.duration < 4.5 && ++rounds < 2) { v.currentTime = 0; v.play().catch(() => {}); } else load(i + 1);
  });
  v.addEventListener("seeked", draw);
  let covered = false;
  const stop = loop(() => {
    draw();
    if (v.readyState < 1) return;
    if (document.activeElement !== bar || !v.paused) bar.value = (v.currentTime / v.duration) * 1000 || 0;
    clock.textContent = "00:" + String(Math.floor(v.currentTime)).padStart(2, "0");
  }, () => wm.visible(win), 15);
  const guard = setInterval(() => { // a film that nobody can see stands still
    const seen = wm.visible(win);
    if (!seen && !v.paused) { covered = true; v.pause(); } else if (seen && covered) { covered = false; v.play().catch(() => {}); }
  }, 400);
  win.onclose = () => { stop(); clearInterval(guard); v.pause(); v.removeAttribute("src"); v.load(); };
  win.load = (id) => load(Math.max(0, clips.findIndex((c) => c.id === id)));
  win.show = load;
  win.test = { video: v, clip: () => clips[i].id };
  win.load(first);
  return win;
}
