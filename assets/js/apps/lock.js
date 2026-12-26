// lock.exe: UART, SPI, CAN and Modbus. Read the bits from the wave, type the byte, the next level opens.
import { el } from "../wm.js";
import { Pix, loop, gauss } from "../pix.js";
import { hex } from "../core/can.js";
import { check, crc16, newLock, rows } from "../core/lock.js";

const W = 378, CELL = 28, SMALL = '11px "Okna Small"';
const NAMES = ["UART", "SPI", "CAN", "Modbus"];

/** A padlock, 26 x 34. turn: 0 closed, 1 open. */
function padlock(p, x, y, turn, now) {
  const up = Math.round(turn * 6), c = turn ? "#2ee66e" : now ? "#ffd21e" : "#a0a0a0", d = turn ? "#109040" : now ? "#c89010" : "#707070";
  p.rect(x + 5, y + 2 - up, 16, 3, "#000"); p.rect(x + 4, y + 4 - up, 5, 13, "#000"); p.rect(x + 17, y + 4 - up, 5, turn ? 7 : 13, "#000");
  p.rect(x + 6, y + 3 - up, 14, 2, "#d8dce0"); p.rect(x + 5, y + 5 - up, 3, 12, "#d8dce0"); p.rect(x + 18, y + 5 - up, 3, turn ? 5 : 12, "#b0b4b8");
  p.rect(x, y + 15, 26, 19, "#000"); p.rect(x + 1, y + 16, 24, 17, c); p.rect(x + 1, y + 29, 24, 4, d); p.rect(x + 1, y + 16, 24, 1, "#fff"); p.disc(x + 13, y + 23, 2, "#000"); p.rect(x + 12, y + 24, 3, 5, "#000");
}

export function openLock(ctx) {
  const { wm, t } = ctx, words = t("lock"), top = new Pix(W, 62);
  let lock, level, clean, marks, over, played, hint, solving = 0, turn = [0, 0, 0, 0];
  const stage = el("div", { class: "waves" }), about = el("p", {}, ""), order = el("div", { class: "mono order" }, ""), answer = el("p", { class: "answer", role: "status" }, "");
  const field = el("input", { class: "field mono", size: "6", maxlength: "6", "aria-label": words.code, autocomplete: "off", autocapitalize: "characters", spellcheck: "false" });
  const open = el("button", { class: "btn" }, words.open), help = el("button", { class: "btn" }, words.hint), solve = el("button", { class: "btn" }, words.solve), again = el("button", { class: "btn" }, words.again);
  const node = el("div", { class: "lock scroll" }, el("div", { class: "down screen" }, top.c), about, stage, order,
    el("form", { class: "row wrap", onsubmit: (e) => { e.preventDefault(); if (!over) test(field.value); } }, el("label", { class: "row" }, words.code, field), open, help, solve, again), answer);
  const win = wm.open({ id: "lock", title: "lock.exe", icon: "lock", w: W + 20, h: Math.min(wm.desk.offsetHeight - 2, 466), x: 170, y: 2, body: node });
  top.c.setAttribute("role", "img");
  top.c.setAttribute("aria-label", words.locks);

  function start() { lock = newLock(); level = 0; clean = true; over = false; played = 0; turn = [0, 0, 0, 0]; answer.textContent = ""; show(); }

  function show() {
    const L = lock[level], list = rows(L);
    hint = 0;
    solving = 0;
    marks = list.map((r) => r.bits.map(() => ""));
    field.value = "";
    about.textContent = words.about[level](L);
    stage.replaceChildren(...list.map((r, k) => {
      const lines = L.kind === "spi" ? 3 : L.kind === "can" ? 2 : 1, h = L.kind === "spi" ? 112 : L.kind === "can" ? 92 : 74, p = new Pix(W, h);
      const left = Math.round((W - r.bits.length * CELL) / 2);
      wave(p, L, r.bits, left, h, lines, k);
      const cells = r.bits.map((b, i) => (b.data ? el("button", { type: "button", class: "bit", "aria-label": `${words.bit} ${i + 1}`, onclick: () => mark(k, i) }, "?") : el("span", { class: "bit" }, words.names[b.name] || b.name)));
      return el("div", { class: "wave" }, el("div", { class: "down screen" }, p.c), el("div", { class: "bits", style: { gridTemplateColumns: `repeat(${r.bits.length}, 1fr)`, marginLeft: (left / W) * 100 + "%", width: ((r.bits.length * CELL) / W) * 100 + "%" } }, cells));
    }));
    [open, help, solve, field].forEach((n) => { n.disabled = false; });
    read();
  }

  /** The voltages, with a little noise. */
  function wave(p, L, bits, left, h, lines, k) {
    p.scope(0, 0, W, h, 13, 6);
    for (let i = 0; i <= bits.length; i++) for (let y = 14; y < h - 4; y += 4) p.rect(left + i * CELL, y, 1, 1, "#4a7078");
    const line = (level01, y0, y1, colour) => { // level01(x): 0 to 1
      let last;
      for (let x = 2; x < W - 2; x++) { const y = Math.round(y1 + (y0 - y1) * level01(x) + gauss() * .7); if (last !== undefined) p.line(x - 1, last, x, y, colour); last = y; }
    };
    const at = (x) => Math.floor((x - left) / CELL), bit = (x, rest) => bits[at(x)]?.bit ?? rest;
    const soft = (f) => (x) => (f(x) * 2 + f(x - 1) + f(x + 1)) / 4; // an edge takes some time
    if (L.kind === "spi") {
      const cpol = L.mode >> 1, cpha = L.mode & 1, row = 32;
      line(soft((x) => (at(x) >= 0 && at(x) < 8 ? 0 : 1)), 18, 34, "#7ad0ff");
      line(soft((x) => { const i = at(x); if (i < 0 || i > 7) return cpol; const second = (x - left) % CELL >= CELL / 2; return second === !cpha ? 1 - cpol : cpol; }), 18 + row, 34 + row, "#ffe020");
      line(soft((x) => bit(x, 0)), 18 + 2 * row, 34 + 2 * row, "#2ee66e");
      ["CS", "CLK", "DATA"].forEach((n, i) => p.text(n, 4, 12 + i * row + (i ? 2 : 0), ["#7ad0ff", "#ffe020", "#2ee66e"][i], SMALL));
    } else if (L.kind === "can") {
      const v = (x) => bits[at(x)]?.bit ?? bits[at(x) < 0 ? 0 : bits.length - 1].bit; // the frame goes on on both sides
      line(soft((x) => (v(x) ? .5 : 1)), 20, 82, "#ffe020");
      line(soft((x) => (v(x) ? .5 : 0)), 20, 82, "#2ee66e");
      p.text("CAN H", 4, 12, "#ffe020", SMALL); p.text("CAN L", 40, 12, "#2ee66e", SMALL);
    } else {
      line(soft((x) => bit(x, 1)), 20, h - 10, "#ffe020");
      p.text(L.kind === "modbus" ? words.halves[k] : "3.3 V", 4, 12, "#8ab4b4", SMALL);
    }
  }

  const cell = (k, i) => stage.children[k].querySelector(".bits").children[i];
  function mark(k, i, value) {
    const next = lock[level].kind === "can" ? { "": "0", 0: "1", 1: "x", x: "" } : { "": "0", 0: "1", 1: "" };
    marks[k][i] = value ?? next[marks[k][i]];
    const c = cell(k, i);
    c.textContent = marks[k][i] || "?";
    c.className = "bit" + (marks[k][i] ? " set" : "") + (marks[k][i] === "x" ? " out" : "");
    read();
  }

  /** The marked bits in the order in which a number is written, highest first. */
  function read() {
    const L = lock[level], down = L.kind === "uart" || L.kind === "modbus";
    const parts = rows(L).map((r, k) => { const b = r.bits.map((x, i) => (x.data ? marks[k][i] || "?" : null)).filter((x) => x !== null && x !== "x"); if (down) b.reverse(); return b.join("").replace(/(.{4})(?=.)/g, "$1 "); });
    order.textContent = `${down ? words.lowFirst : words.highFirst} ${parts.join("  ")}`;
    return parts;
  }

  function test(text) {
    const result = check(lock[level], text);
    answer.classList.toggle("good", result === "open");
    if (result !== "open") { answer.textContent = words.wrong[result]; field.select(); return; }
    turn[level] = .01;
    const L = lock[level], key = hex(L.key, L.kind === "modbus" ? 4 : 2);
    if (level < 3) {
      level++;
      show();
      answer.textContent = `KEY=${key}; ${words.next(NAMES[level])}`;
    } else {
      over = true;
      solving = 0;
      [open, help, solve, field].forEach((n) => { n.disabled = true; });
      const c = crc16(L.frame.slice(0, 5));
      answer.textContent = `KEY=${key}, CRC ${hex(c & 255)} ${hex(c >> 8)}. ${clean ? words.won(Math.round(played)) : words.helped}`;
    }
  }

  help.addEventListener("click", () => {
    const L = lock[level], list = rows(L);
    hint = Math.min(hint + 1, 3);
    clean = clean && hint < 3;
    answer.classList.remove("good");
    answer.textContent = words.hints[L.kind][Math.min(hint, 2) - 1];
    if (hint === 3) { // the first half of the bits
      list.forEach((r, k) => r.bits.forEach((b, i) => { if (b.data && i < r.bits.length / 2) mark(k, i, b.stuffed ? "x" : String(b.bit)); }));
      answer.textContent = words.half;
    }
  });
  solve.addEventListener("click", () => { clean = false; solving = .01; answer.textContent = ""; [open, help, solve].forEach((n) => { n.disabled = true; }); });
  again.addEventListener("click", start);

  const update = (dt) => {
    if (!over) played += dt;
    turn = turn.map((v) => (v ? Math.min(1, v + dt * 4) : 0));
    if (!solving) return;
    solving += dt * (ctx.calm() ? 100 : 7);
    const todo = rows(lock[level]).flatMap((r, k) => r.bits.map((b, i) => ({ ...b, k, i })).filter((b) => b.data));
    for (const b of todo.slice(0, Math.floor(solving))) { const want = b.stuffed ? "x" : String(b.bit); if (marks[b.k][b.i] !== want) mark(b.k, b.i, want); }
    if (solving > todo.length + 1) field.value = hex(lock[level].key, lock[level].kind === "modbus" ? 4 : 2);
    if (solving > todo.length + 6) test(field.value);
  };
  const draw = () => {
    top.rect(0, 0, W, 62, "#008080");
    top.rect(0, 0, W, 1, "#40a0a0");
    NAMES.forEach((n, i) => { const x = 34 + i * 92; padlock(top, x, 10, turn[i], i === level && !over); top.text(`${i + 1} ${n}`, x + 13, 57, i === level && !over ? "#ffff80" : "#fff", SMALL, "center"); if (i < 3) top.line(x + 34, 30, x + 82, 30, turn[i] ? "#2ee66e" : "#005858", 1); });
  };
  start();
  win.onclose = loop((dt) => { update(dt); draw(); }, () => wm.visible(win), 20);
  win.test = { state: () => ({ level, over, open: turn.filter(Boolean).length, text: answer.textContent, order: order.textContent }), lock: () => lock };
  return win;
}
