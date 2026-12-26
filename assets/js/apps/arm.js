// A small sorting cell: two link arm, a belt with bottles, cans and paper, three bins. Works alone until somebody takes the controls.
import { el } from "../wm.js";
import { Pix, loop } from "../pix.js";

const W = 440, H = 238, TABLE = 190, BASE = 208, SHOULDER = TABLE - 34, L1 = 112, L2 = 104, GRIP = 24;
const KINDS = ["bottle", "can", "paper"];
const BINS = { bottle: 314, can: 358, paper: 402 };

function drawItem(p, kind, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (kind === "bottle") {
    p.rect(x - 5, y - 17, 10, 17, "#000"); p.rect(x - 4, y - 16, 8, 15, "#46c8b4"); p.rect(x - 3, y - 15, 2, 13, "#c8fff4");
    p.rect(x - 3, y - 23, 6, 6, "#000"); p.rect(x - 2, y - 22, 4, 5, "#46c8b4"); p.rect(x - 3, y - 25, 6, 3, "#1052ce"); p.rect(x - 4, y - 11, 8, 5, "#fff");
  } else if (kind === "can") {
    p.rect(x - 6, y - 15, 12, 15, "#000"); p.rect(x - 5, y - 14, 10, 13, "#d02020"); p.rect(x - 4, y - 13, 2, 11, "#ff9c9c"); p.rect(x - 5, y - 14, 10, 2, "#dfdfdf"); p.rect(x - 5, y - 3, 10, 2, "#c0c0c0");
  } else {
    p.disc(x, y - 7, 7, "#000"); p.disc(x, y - 7, 6, "#f4f4ec"); p.line(x - 4, y - 9, x + 1, y - 5, "#a0a0a0"); p.line(x + 1, y - 5, x + 4, y - 10, "#a0a0a0"); p.line(x - 2, y - 3, x + 1, y - 5, "#c0c0c0");
  }
}

export function openArm(ctx) {
  const { wm, t } = ctx;
  const p = new Pix(W, H);
  const score = el("span", { class: "thin mono" }, ""), mode = el("span", { class: "thin" }, "");
  const node = el("div", { class: "demo" }, el("div", { class: "down screen" }, p.c));
  const win = wm.open({ id: "arm", title: "arm.exe", icon: "robot", w: W + 12, fixed: true, x: 300, y: 40, body: node, status: ["", ""] });
  win.status.replaceChildren(score, mode);

  let items = [], held = null, manual = 0, closed = 0, sorted = 0, wrong = 0, next = 0, step = 0;
  const tip = { x: BASE - 40, y: TABLE - 90 }, aim = { x: BASE - 40, y: TABLE - 90 }, ptr = { x: 0, y: 0, down: false };
  const want = { x: aim.x, y: aim.y, grab: false };

  const on = (type, f) => p.c.addEventListener(type, f);
  const take = (e) => { [ptr.x, ptr.y] = wm.local(e, p.c); manual = 5; };
  on("pointermove", (e) => { if (e.pointerType === "mouse" || ptr.down) take(e); });
  on("pointerdown", (e) => { take(e); ptr.down = true; p.c.setPointerCapture(e.pointerId); });
  on("pointerup", () => { ptr.down = false; });
  on("pointercancel", () => { ptr.down = false; });

  const pilot = () => { // the arm works by itself: above, down, close, up, over the bin, open
    const it = held || items.filter((i) => i.rest && i.x > BASE - 168).sort((a, b) => b.x - a.x)[0];
    const near = (x, y, d = 3) => Math.hypot(tip.x - x, tip.y - y) < d;
    if (!held) {
      if (!it) { want.x = BASE - 70; want.y = TABLE - 80; want.grab = false; step = 0; return; }
      if (step === 0) { want.x = it.x; want.y = TABLE - 62; want.grab = false; if (near(want.x, want.y)) step = 1; }
      else if (step === 1) { want.x = it.x; want.y = TABLE - 9; if (near(want.x, want.y, 2)) step = 2; }
      else { want.grab = true; if (closed > 0.95 && !held) step = 0; }
    } else {
      want.grab = true;
      const bx = BINS[held.kind];
      if (step < 3) { want.x = tip.x; want.y = TABLE - 104; if (tip.y < TABLE - 96) step = 3; }
      else if (step === 3) { want.x = bx; want.y = TABLE - 78; if (near(bx, want.y, 4)) step = 4; }
      else { want.grab = false; }
    }
  };

  const update = (dt) => {
    if ((next -= dt) < 0 && items.length < 5) { items.push({ kind: KINDS[Math.floor(Math.random() * 3)], x: -10, y: TABLE, v: 0, rest: false, belt: true }); next = 2.2; }
    if (manual > 0) { manual -= dt; want.x = ptr.x; want.y = ptr.y; want.grab = ptr.down; step = held ? 3 : 0; } else pilot();
    const wx = Math.max(24, Math.min(W - 14, want.x)), wy = Math.max(30, Math.min(TABLE - 7, want.y));
    const sp = (manual > 0 ? 460 : 230) * dt, dx = wx - tip.x, dy = wy - tip.y, d = Math.hypot(dx, dy);
    if (d > 0.1) { tip.x += dx * Math.min(1, sp / d); tip.y += dy * Math.min(1, sp / d); }
    // the wrist stays above the tip, inside the reach of both links
    let ax = tip.x - BASE, ay = tip.y - GRIP - SHOULDER, r = Math.hypot(ax, ay);
    const lim = Math.min(L1 + L2 - 3, Math.max(34, r));
    if (r !== lim) { tip.x = BASE + (ax * lim) / r; tip.y = Math.min(TABLE - 7, SHOULDER + (ay * lim) / r + GRIP); }
    closed = Math.max(0, Math.min(1, closed + (want.grab ? 6 : -6) * dt));
    if (want.grab && closed > 0.6 && !held) {
      const it = items.find((i) => i.rest && Math.abs(i.x - tip.x) < 9 && Math.abs(i.y - 9 - tip.y) < 13);
      if (it) { held = it; it.rest = false; it.belt = false; }
    }
    if (held && closed < 0.5) { held.v = 0; held.fall = true; held = null; step = 0; }
    items.sort((a, b) => b.x - a.x);
    let limit = BASE - 48;
    for (const i of items) {
      if (i === held) { i.x = tip.x; i.y = tip.y + 9; continue; }
      if (i.fall) {
        i.v += 700 * dt; i.y += i.v * dt;
        const bin = KINDS.find((k) => Math.abs(BINS[k] - i.x) < 19);
        if (bin && i.y > TABLE + 14) { i.gone = true; if (bin === i.kind) sorted++; else wrong++; }
        else if (!bin && i.y >= TABLE) { i.y = TABLE; i.fall = false; i.rest = true; i.belt = i.x < BASE - 30; if (!i.belt) i.gone = true; }
        continue;
      }
      if (i.belt) { const x = Math.min(limit, i.x + 26 * dt); i.rest = i.x > 20; i.x = Math.max(i.x, x); limit = Math.min(limit, i.x) - 22; }
    }
    items = items.filter((i) => !i.gone);
  };

  let time = 0;
  const draw = () => {
    p.rect(0, 0, W, H, "#9cc8c8");
    for (let y = 8; y < TABLE; y += 16) for (let x = (y / 8) % 2 ? 0 : 16; x < W; x += 32) p.rect(x, y, 1, 1, "#7fb2b2");
    p.rect(0, TABLE, 290, H - TABLE, "#707070"); p.rect(0, TABLE, 290, 1, "#000"); p.rect(0, TABLE + 1, 290, 5, "#303030");
    const s = Math.floor(time * 26) % 16; // belt
    for (let x = -16 + s; x < BASE - 34; x += 16) p.rect(Math.max(0, x), TABLE + 2, x < 0 ? 8 + x : 8, 3, "#8a8a8a");
    p.rect(BASE - 34, TABLE + 1, 324 - BASE, 5, "#e8e8e8");
    p.rect(0, H - 14, W, 14, "#505050"); p.rect(0, H - 14, W, 1, "#000");
    for (const x of [20, 150, 262]) { p.rect(x, TABLE + 6, 10, H - TABLE - 20, "#404040"); p.rect(x + 1, TABLE + 6, 2, H - TABLE - 20, "#909090"); }
    for (const i of items) if (i !== held && !(i.fall && i.y > TABLE - 6)) drawItem(p, i.kind, i.x, i.y);
    // arm
    const wx = tip.x, wy = tip.y - GRIP, dx = wx - BASE, dy = wy - SHOULDER, d = Math.min(L1 + L2 - 1, Math.hypot(dx, dy));
    const a = Math.atan2(dy, dx), b = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
    const q = dx < 0 ? a + b : a - b, ex = BASE + L1 * Math.cos(q), ey = SHOULDER + L1 * Math.sin(q);
    p.rect(BASE - 20, TABLE - 10, 40, 10, "#000"); p.rect(BASE - 19, TABLE - 9, 38, 8, "#808080"); p.rect(BASE - 19, TABLE - 9, 38, 1, "#dfdfdf");
    p.rect(BASE - 8, SHOULDER, 16, 25, "#000"); p.rect(BASE - 7, SHOULDER, 14, 25, "#a0a0a0"); p.rect(BASE - 6, SHOULDER, 2, 25, "#dfdfdf");
    p.line(BASE, SHOULDER, ex, ey, "#000", 6); p.line(BASE, SHOULDER, ex, ey, "#c0c0c0", 5); p.line(BASE - 2, SHOULDER - 2, ex - 2, ey - 2, "#f0f0f0");
    p.line(ex, ey, wx, wy, "#000", 5); p.line(ex, ey, wx, wy, "#bee228", 4); p.line(ex - 1, ey - 2, wx - 1, wy - 2, "#e8ff80");
    for (const [x, y, r] of [[BASE, SHOULDER, 8], [ex, ey, 7], [wx, wy, 5]]) { p.disc(x, y, r, "#000"); p.disc(x, y, r - 1, "#fff"); p.disc(x, y, 2, "#404040"); }
    const o = Math.round(10 - closed * (held ? 3 : 7));
    p.rect(wx - 11, wy + 5, 23, 5, "#000"); p.rect(wx - 10, wy + 6, 21, 3, "#606060");
    if (held) drawItem(p, held.kind, held.x, held.y);
    for (const k of [-1, 1]) { const x = Math.round(wx + k * o); p.rect(x - 1, wy + 9, 3, GRIP - 7, "#000"); p.rect(x - k, wy + 9, 1, GRIP - 7, "#c0c0c0"); }
    // bins in front of everything that falls into them
    for (const i of items) if (i.fall && i.y > TABLE - 6) drawItem(p, i.kind, i.x, i.y);
    for (const k of KINDS) {
      const x = BINS[k], c = { bottle: "#f2c21a", can: "#2f6fe0", paper: "#2f9e4c" }[k];
      p.poly([[x - 21, TABLE + 4], [x + 20, TABLE + 4], [x + 16, H - 15], [x - 17, H - 15]], "#000");
      p.poly([[x - 19, TABLE + 6], [x + 18, TABLE + 6], [x + 14, H - 16], [x - 15, H - 16]], c);
      p.rect(x - 22, TABLE + 1, 44, 5, "#000"); p.rect(x - 21, TABLE + 2, 42, 3, "#fff");
      p.g.save(); p.g.beginPath(); p.g.rect(x - 12, TABLE + 7, 24, 24); p.g.clip(); drawItem(p, k, x, TABLE + 30); p.g.restore();
    }
    // the aim, drawn like in the glasses: a green ball and two yellow marks
    if (manual > 0) {
      const g = 9 - closed * 5;
      p.ring(want.x, want.y, 5, "#108040"); p.disc(want.x, want.y, 3, "#2ee66e");
      p.rect(want.x - g - 2, want.y - 1, 3, 3, "#ffe020"); p.rect(want.x + g, want.y - 1, 3, 3, "#ffe020");
    }
    p.text("TRASH DROP", 12, 20, "#2f6f6f", '700 15px "Okna Lead"');
    score.textContent = `${t("sorted")} ${sorted}   ${t("wrong")} ${wrong}`;
    mode.textContent = manual > 0 ? t("armManual") : t("armAuto");
  };
  win.onclose = loop((dt) => { time += dt; update(dt); draw(); }, () => wm.visible(win));
  win.test = { state: () => ({ sorted, wrong, items: items.length, tip: { ...tip } }) };
  return win;
}
