// bcm stand.exe: the panel of my thesis, a monitor of both buses and an oscilloscope that draws a frame bit by bit.
import { el } from "../wm.js";
import { Pix, loop } from "../pix.js";
import { frameBits, fromBits, hex } from "../core/can.js";
import { BUSES, BUTTONS, LAMPS, ROCKERS, Stand } from "../core/stand.js";

const W = 378, H = 238, SW = 378, SH = 128;
const PLACES = { L9: [130, 24], L5: [116, 44], L1: [144, 44], L10: [204, 24], L6: [218, 44], L2: [190, 44], L3: [130, 88], L7: [116, 108], L11: [144, 108], L4: [204, 88], L8: [218, 108], L12: [190, 108] };
const COLOURS = { turn: ["#ffb000", "#7a5410"], position: ["#fff2b0", "#8a8470"], dipped: ["#ffffff", "#9aa4b0"], stop: ["#ff2a1a", "#701812"] };
const button = (i) => [258 + i * 32, 181], rocker = (i) => [126 + i * 32, 214];
const FIELDS = { SOF: "#ff8080", ID: "#ffd21e", CTRL: "#8aa0a8", DLC: "#7ad0ff", CRC: "#ff9ce0", ACK: "#ff8080", END: "#506870" };

function drawPanel(p, s, traffic) {
  p.rect(0, 0, W, H, "#4c4650");
  p.rect(3, 3, W - 6, H - 6, "#000"); p.rect(4, 4, W - 8, H - 8, "#f0e8d2"); p.rect(4, 4, W - 8, 1, "#fff"); p.rect(4, H - 5, W - 8, 1, "#b8ac90");
  const small = '11px "Okna Small"';
  // 230 V switch and 12 V breaker
  for (const [x, w, c] of [[12, 42, "#1c4aa8"], [56, 34, "#d02020"]]) {
    p.rect(x, 12, w, 62, "#8a8a84"); p.rect(x + 1, 13, w - 2, 60, "#f8f8f4"); p.rect(x + 5, 22, w - 10, 38, "#707880"); p.rect(x + 6, 23, w - 12, 36, "#c8d0d4");
    p.rect(x + 10, 30, w - 20, 16, "#404448"); p.rect(x + 12, 32, w - 24, 8, c);
  }
  // power supplies
  for (const [x, y, w, h, v] of [[14, 90, 60, 36, "5 V"], [14, 142, 86, 56, "12 V"]]) {
    p.rect(x, y, w, h, "#404040"); p.rect(x + 1, y + 1, w - 2, h - 2, "#c4c8cc");
    for (let j = y + 4; j < y + h - 13; j += 4) for (let i = x + 4 + (j % 8 ? 2 : 0); i < x + w - 12; i += 4) p.rect(i, j, 2, 2, "#60666c");
    p.rect(x + w - 9, y + 3, 6, h - 6, "#1c7a3c"); p.rect(x + 3, y + h - 11, 22, 8, "#ffd21e"); p.text(v, x + 28, y + h - 3, "#202020", small); p.rect(x + w - 14, y + h - 7, 3, 3, "#2ee66e");
  }
  // the module from the car
  p.rect(254, 14, 110, 74, "#0c3018"); p.rect(255, 15, 108, 72, "#2c7a44");
  p.rect(255, 18, 22, 66, "#808488"); for (let y = 21; y < 82; y += 5) { p.rect(258, y, 6, 3, "#303030"); p.rect(268, y, 6, 3, "#303030"); }
  p.rect(303, 34, 30, 24, "#101010"); for (let k = 0; k < 6; k++) { p.rect(308 + k * 4, 31, 2, 3, "#d8d8d8"); p.rect(308 + k * 4, 58, 2, 3, "#d8d8d8"); p.rect(300, 36 + k * 4, 3, 2, "#d8d8d8"); p.rect(333, 36 + k * 4, 3, 2, "#d8d8d8"); }
  for (const [x, y, w, h, c] of [[284, 20, 14, 10, "#e8dcb8"], [284, 66, 14, 14, "#e8dcb8"], [340, 22, 16, 8, "#101010"], [340, 66, 14, 12, "#101010"], [312, 70, 12, 8, "#101010"], [344, 40, 8, 14, "#b0b4b8"]]) { p.rect(x, y, w, h, "#0c3018"); p.rect(x + 1, y + 1, w - 2, h - 2, c); }
  p.text("BCM", 319, 50, "#a0a0a0", small, "center");
  // screen
  p.rect(250, 92, 116, 66, "#101010"); p.rect(254, 96, 108, 58, "#1440c0"); p.rect(254, 96, 108, 7, "#e8f0ff");
  for (let r = 0; r < 8; r++) { const lit = traffic[r % 2] > 0 && (s.time * 9 + r * 3 | 0) % 5 === 0; for (const [x, w] of [[257, 14], [276, 6], [288, 8 + (r * 7) % 22], [326, 28]]) p.rect(x, 106 + r * 6, w, 3, lit ? "#fff" : "#7ab4ff"); }
  // interfaces and the computer
  for (const [x, k] of [[114, 0], [140, 1]]) { p.line(x + 8, 146, x + 8, 156, "#a02020"); p.rect(x, 128, 18, 20, "#081848"); p.rect(x + 1, 129, 16, 18, "#2050c0"); p.rect(x + 4, 132, 9, 6, "#101010"); p.rect(x + 11, 141, 4, 4, traffic[k] > 0 ? "#ff3020" : "#601010"); }
  p.rect(110, 156, 56, 34, "#0c3018"); p.rect(111, 157, 54, 32, "#2c7a44"); p.disc(132, 173, 10, "#101010"); p.disc(132, 173, 3, "#808080");
  for (let k = 0; k < 4; k++) { const a = s.time * 14 + k * Math.PI / 2; p.line(132 + 3 * Math.cos(a), 173 + 3 * Math.sin(a), 132 + 9 * Math.cos(a + .5), 173 + 9 * Math.sin(a + .5), "#606060"); }
  for (const y of [159, 170, 181]) p.rect(152, y, 12, 7, "#c0c4c8");
  p.line(110, 180, 104, 204, "#303030"); for (const x of [98, 110]) { p.disc(x, 216, 5, "#606060"); p.disc(x, 216, 3, "#d8d8d8"); p.disc(x, 216, 1, "#202020"); }
  p.line(166, 172, 176, 172, "#d02020"); p.line(176, 172, 176, 140, "#d02020"); p.line(176, 140, 250, 140, "#d02020");
  // lamps
  for (const { name, kind } of LAMPS) {
    const [x, y] = PLACES[name], on = s.lit(name), [hot, cold] = COLOURS[kind];
    if (on) { for (const [r, c] of [[12, "#f8e8b8"], [10, kind === "stop" ? "#ffc0a8" : "#ffe9a0"]]) p.disc(x, y, r, c); }
    p.disc(x, y, 8, "#606468"); p.disc(x, y, 7, "#d4d8dc"); p.disc(x, y, 5, on ? hot : cold); if (on) p.disc(x, y, 2, "#fff"); else p.rect(x - 2, y - 3, 2, 2, "#e0e0e0");
    if (s.broken.has(name)) { p.line(x - 6, y - 6, x + 6, y + 6, "#d02020", 1); p.line(x - 6, y + 6, x + 6, y - 6, "#d02020", 1); }
    const side = { L5: -1, L7: -1, L1: 0, L2: 0, L11: 0, L12: 0 }[name] ?? 1;
    p.text(name, x + 11 * side, side ? y + 4 : y + 19, "#404040", small, ["right", "center", "left"][side + 1]);
  }
  // buttons and rockers
  BUTTONS.forEach((k, i) => { const [x, y] = button(i), on = s.on.has(k); p.disc(x, y, 8, "#202020"); p.disc(x, y, 6, on ? "#ff5040" : "#a01810"); if (!on) p.disc(x - 1, y - 1, 3, "#d04030"); p.text("SW" + (i + 1), x, y - 11, "#404040", small, "center"); });
  ROCKERS.forEach((name, i) => {
    const [x, y] = rocker(i), broken = s.broken.has(name);
    p.rect(x - 8, y - 9, 17, 27, "#000"); p.rect(x - 6, y - 7, 13, 23, "#701010"); p.rect(x - 6, broken ? y + 4 : y - 7, 13, 12, "#e03020"); p.rect(x - 6, broken ? y + 4 : y - 7, 13, 2, "#ff9080");
    p.rect(x, y - 4, 1, 5, broken ? "#a05050" : "#fff"); p.ring(x, y + 10, 2, broken ? "#fff" : "#a05050");
    p.text(name, x, y - 12, "#404040", small, "center");
  });
}

export function openBcm(ctx) {
  const { wm, t } = ctx, words = t("bcm"), s = new Stand();
  const p = new Pix(W, H), o = new Pix(SW, SH);
  const spot = (x, y, w, h, name, act) => el("button", { class: "spot", "aria-label": name, title: name, "aria-pressed": "false", style: { left: (x - w / 2) / W * 100 + "%", top: (y - h / 2) / H * 100 + "%", width: w / W * 100 + "%", height: h / H * 100 + "%" }, onclick: (e) => { act(); e.currentTarget.setAttribute("aria-pressed", e.currentTarget.getAttribute("aria-pressed") !== "true"); touched = pressed = true; tell(); } });
  let touched = false, pressed = false;
  const spots = [...BUTTONS.map((k, i) => { const [x, y] = button(i); return spot(x, y - 5, 32, 28, words.buttons[i], () => s.press(k)); }), ...ROCKERS.map((name, i) => { const [x, y] = rocker(i); return spot(x, y + 2, 32, 40, `${words.breaks} ${name}`, () => s.rock(name)); })];
  const panel = el("div", { class: "down screen panel" }, p.c, spots);
  const keys = el("div", { class: "row wrap keys" }, BUTTONS.map((k, i) => el("button", { class: "btn", onclick: () => spots[i].click() }, `SW${i + 1} ${words.buttons[i]}`)));
  const cells = [], table = el("div", { class: "monitor down" }, BUSES.map((bus, b) => [
    el("div", { class: "bus" }, `${bus.name} (${bus.port}, ${bus.rate} bps)`),
    bus.frames.map((f, i) => {
      const bytes = f.data(0, s).map(() => el("i", {}, "00")), row = el("button", { onclick: () => pick(b, i), title: words.about[f.about] }, el("b", {}, f.id), el("span", {}, `[${bytes.length}]`), el("span", { class: "bytes" }, bytes), el("small", {}, words.about[f.about]));
      cells.push({ b, i, row, bytes, old: [], at: [] });
      return row;
    })]));
  const say = el("p", { class: "say" }, ""), info = el("div", { class: "scopeinfo mono" }, "");
  o.c.setAttribute("role", "img");
  o.c.setAttribute("aria-label", words.scope);
  const body = el("div", { class: "bcm scroll" }, el("div", { class: "col" }, panel, keys, say, el("p", { class: "fine" }, words.fine)), el("div", { class: "col" }, table, el("div", { class: "down screen" }, o.c), info));
  const win = wm.open({ id: "bcm", title: "bcm stand.exe", icon: "bcm", w: 782, h: Math.min(424, wm.desk.offsetHeight - 2), x: 90, y: 2, body });

  let sel = [1, 0], bits = [], shown = 0, wait = 0, hover = -1;
  const catchFrame = () => { const [b, i] = sel; bits = frameBits(BUSES[b].frames[i].id, s.sent[b][i].data); shown = 0; wait = 1.6; };
  function pick(b, i) { sel = [b, i]; for (const c of cells) c.row.classList.toggle("on", c.b === b && c.i === i); catchFrame(); }
  function tell() {
    const off = s.faults(), hidden = [...s.broken].filter((x) => !off.includes(x));
    say.textContent = !touched ? words.start : off.length ? words.fault(off.join(", ")) : hidden.length ? words.silent(hidden.join(", ")) : s.on.size ? words.works : words.idle;
  }
  o.c.addEventListener("pointermove", (e) => { hover = Math.floor((wm.local(e, o.c)[0] - 5) / step()); });
  o.c.addEventListener("pointerleave", () => { hover = -1; });
  const step = () => Math.max(2, Math.min(6, (SW - 10) / bits.length));

  const traffic = [0, 0];
  const update = (dt) => {
    traffic[0] -= dt; traffic[1] -= dt;
    for (const [b, i] of s.step(dt)) {
      traffic[b] = .06;
      const c = cells.find((x) => x.b === b && x.i === i), data = s.sent[b][i].data;
      data.forEach((v, k) => { if (c.old[k] !== v) { c.bytes[k].textContent = hex(v); c.at[k] = s.time; } });
      c.old = [...data];
      if (pressed && b === 1 && i === 0) { pressed = false; if (sel.join() === "1,0") catchFrame(); } // the scope shows the answer to a button at once
    }
    for (const c of cells) { const data = s.sent[c.b][c.i].data; c.bytes.forEach((n, k) => n.classList.toggle("set", c.b ? data[k] > 0 : s.time - c.at[k] < .1)); }
    if (shown < bits.length) shown = Math.min(bits.length, shown + dt * (ctx.calm() ? 1e4 : 90)); else if ((wait -= dt) < 0) catchFrame();
  };
  const scope = () => {
    const bus = BUSES[sel[0]], frame = bus.frames[sel[1]], k = step(), top = 22, high = SH - 46;
    o.scope(0, 0, SW, SH - 14, 12, 6);
    // the low speed bus has one wire: 0 V and 4 V. The high speed bus has two: 2.5 V, or 3.5 V and 1.5 V
    const volts = (v) => top + high - (v / 4.4) * high, wires = sel[0] ? [["#ffe020", (b) => (b ? 0 : 4)]] : [["#ffe020", (b) => (b ? 2.5 : 3.5)], ["#2ee66e", (b) => (b ? 2.5 : 1.5)]];
    for (const [colour, level] of wires) {
      let y = volts(level(1));
      for (let i = 0; i < Math.floor(shown); i++) {
        const x = Math.round(5 + i * k), x1 = Math.round(5 + (i + 1) * k), n = volts(level(bits[i].bit));
        if (Math.abs(n - y) > 1) o.line(x, y, x, n, colour);
        o.line(x, n, x1, n, bits[i].stuffed ? "#ff5040" : colour);
        y = n;
      }
    }
    for (let i = 0; i < Math.floor(shown); i++) { // the fields under the wave
      const x = Math.round(5 + i * k), x1 = Math.round(5 + (i + 1) * k), f = bits[i].field, c = FIELDS[f] || (f.charCodeAt(1) % 2 ? "#9ad08c" : "#5fae58");
      o.rect(x, SH - 13, x1 - x, 13, bits[i].stuffed ? "#d02020" : c);
    }
    let a = 0;
    for (let i = 1; i <= Math.floor(shown); i++) if (i === Math.floor(shown) || bits[i].field !== bits[a].field) {
      const wide = (i - a) * k, f = bits[a].field, name = f[0] === "D" && f !== "DLC" ? hex(fromBits(bits.slice(a, i).filter((b) => !b.stuffed).map((b) => b.bit))) : f;
      if (i < shown && wide > name.length * 7 && f !== "END") o.text(name, 5 + a * k + wide / 2, SH - 3, "#000", '11px "Okna Small"', "center");
      a = i;
    }
    const ms = bits.length / bus.rate * 1000;
    o.text(sel[0] ? words.oneWire : words.twoWires, 6, 12, "#8ab4b4", '11px "Okna Small"');
    o.text(`${(ms / 12 * 1000).toFixed(ms > 1 ? 0 : 1)} us/div`, SW - 6, 12, "#8ab4b4", '11px "Okna Small"', "right");
    if (hover >= 0 && hover < shown && bits[hover]) {
      const x = Math.round(5 + hover * k), b = bits[hover];
      o.frame(x - 1, top - 4, Math.max(4, Math.round(k) + 2), high + 8, "#fff");
      info.textContent = `bit ${hover + 1}: ${b.bit}, ${b.stuffed ? words.stuffed : words.fields[b.field] || `${words.fields.D} ${+b.field.slice(1) + 1}`}`;
    } else info.textContent = `${frame.id}  ${bits.filter((b) => b.stuffed).length} ${words.stuffs}  CRC ${hex(fromBits(bits.filter((b) => b.field === "CRC" && !b.stuffed).map((b) => b.bit)), 4)}  ${ms < 1 ? Math.round(ms * 1000) + " us" : ms.toFixed(2) + " ms"}`;
  };
  pick(1, 0);
  tell();
  win.onclose = loop((dt) => { update(dt); drawPanel(p, s, traffic); scope(); keys.childNodes.forEach((n, i) => n.classList.toggle("on", s.on.has(BUTTONS[i]))); }, () => wm.visible(win), 30);
  win.test = { state: () => ({ lit: LAMPS.filter((l) => s.lit(l.name)).map((l) => l.name), lamps: s.sent[1][0].data, text: say.textContent, bits: bits.length, scope: [0, 1].map((k) => fromBits(bits.filter((x) => x.field === "D" + k && !x.stuffed).map((x) => x.bit))) }) };
  return win;
}
