// Paint: pencil, brush, fill, line, box, eraser, 28 colours, undo, save. It opens with a capybara that wants to be coloured.
import { el } from "../wm.js";
import { BLACK, COLOURS, Picture, WHITE, capybara } from "../core/paint.js";

const W = 200, H = 150, TOOLS = ["pencil", "brush", "fill", "line", "box", "eraser"];
const DRAWN = { // 16 x 16 pictures of the tools, one letter is one colour
  pencil: ["............kk..", "...........krrk.", "..........kykrk.", ".........kyyykk.", "........kyyyk...", ".......kyyyk....", "......kyyyk.....", ".....kyyyk......", "....kyyyk.......", "...kwyyk........", "...kwwk.........", "...kkk..........", "...k............"],
  brush: ["............kk..", "...........kook.", "..........kook..", ".........kook...", "........kook....", ".......kook.....", "......kwwk......", ".....kwwk.......", "....kbbk........", "...kbbbk........", "..kbbbk.........", "..kkkk..........", "kkk............."],
  fill: [".....kk.........", "....k..k........", "....k.kwk.......", "....kkwwwk......", "....kwkwwwk.....", "...kwwwkwwwk....", "..kwwwwwwwwwk.b.", ".kwwwwwwwwwkbbb.", "..kwwwwwwwk.bbb.", "...kwwwwwk..bbb.", "....kwwwk....b..", ".....kwk........", "......k........."],
  line: ["................", "kk..............", ".kk.............", "..kk............", "...kk...........", "....kk..........", ".....kk.........", "......kk........", ".......kk.......", "........kk......", ".........kk.....", "..........kk....", "...........kk..."],
  box: ["................", "................", ".kkkkkkkkkkkkkk.", ".k............k.", ".k............k.", ".k............k.", ".k............k.", ".k............k.", ".k............k.", ".k............k.", ".k............k.", ".kkkkkkkkkkkkkk."],
  eraser: ["................", "................", "......kkkkkkkk..", ".....kppppppkk..", "....kppppppkpk..", "...kppppppkppk..", "..kkkkkkkkpppk..", "..kwwwwwwkppk...", "..kwwwwwwkpk....", "..kwwwwwwkk.....", "..kkkkkkkk......"],
};
const INK = { k: "#000", r: "#e04040", y: "#ffd21e", o: "#c08040", w: "#fff", b: "#2f6fe0", p: "#ff9cc0" };
function toolIcon(name) {
  const c = el("canvas", { width: 16, height: 16 }), g = c.getContext("2d");
  DRAWN[name].forEach((row, y) => [...row].forEach((k, x) => { if (INK[k]) { g.fillStyle = INK[k]; g.fillRect(x, y + 1, 1, 1); } }));
  return c;
}

export function openPaint(ctx) {
  const { wm, t } = ctx, words = t("paint"), pic = new Picture(W, H), rgb = COLOURS.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const c = el("canvas", { width: W, height: H, "aria-label": words.canvas, role: "img" }), g = c.getContext("2d"), data = g.createImageData(W, H);
  let tool = "fill", colour = 13, second = WHITE, from = null, last = null, ink = BLACK;
  const show = () => { pic.px.forEach((v, i) => { const [r, a, b] = rgb[v]; data.data[4 * i] = r; data.data[4 * i + 1] = a; data.data[4 * i + 2] = b; data.data[4 * i + 3] = 255; }); g.putImageData(data, 0, 0); };
  const buttons = TOOLS.map((k) => el("button", { class: "up toolbtn", title: words[k], "aria-label": words[k], onclick: () => pick(k) }, toolIcon(k)));
  const chosen = el("div", { class: "chosen down" }, el("i", {}), el("b", {}));
  const swatches = COLOURS.map((k, i) => el("button", { class: "down", style: { background: k }, "aria-label": `${words.colour} ${k}`, onclick: () => { colour = i; paint(); }, oncontextmenu: (e) => { e.preventDefault(); second = i; paint(); } }));
  const place = el("span", { class: "thin mono" }, ""), hint = el("span", { class: "thin" }, "");
  const pick = (k) => { tool = k; buttons.forEach((b, i) => { b.classList.toggle("on", TOOLS[i] === k); b.setAttribute("aria-pressed", TOOLS[i] === k); }); hint.textContent = words.about[k]; };
  const paint = () => { chosen.children[0].style.background = COLOURS[second]; chosen.children[1].style.background = COLOURS[colour]; };
  const undo = () => { if (pic.undo()) show(); };
  const save = () => { // four times larger, so that other programs do not blur the pixels
    const big = el("canvas", { width: W * 4, height: H * 4 }), b = big.getContext("2d");
    b.imageSmoothingEnabled = false;
    b.drawImage(c, 0, 0, W * 4, H * 4);
    big.toBlob((blob) => { const a = el("a", { href: URL.createObjectURL(blob), download: "capybara.png" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); hint.textContent = words.saved; });
  };
  const body = el("div", { class: "paint" }, el("div", { class: "row easel" }, el("div", { class: "tools" }, buttons), el("div", { class: "down screen" }, c)), el("div", { class: "row" }, chosen, el("div", { class: "swatches" }, swatches)));
  const win = wm.open({ id: "paint", title: words.title, icon: "paint", w: 470, x: 160, y: 8, fixed: true, body, status: ["", ""],
    menu: [[words.undo, undo], [words.capybara, () => { pic.keep(); capybara(pic); show(); }], [words.blank, () => { pic.keep(); pic.px.fill(WHITE); show(); }], [words.save, save]] });
  win.status.replaceChildren(place, hint);

  const at = (e) => wm.local(e, c).map(Math.floor);
  const stroke = (a, b) => { const r = { pencil: 0, brush: 2, eraser: 4 }[tool]; pic.line(...a, ...b, tool === "eraser" ? WHITE : ink, r); };
  let base = null;
  c.addEventListener("contextmenu", (e) => e.preventDefault());
  c.addEventListener("pointerdown", (e) => {
    c.setPointerCapture(e.pointerId);
    from = last = at(e);
    ink = e.button === 2 ? second : colour;
    pic.keep();
    if (tool === "fill") { pic.fill(...from, ink); from = null; } else if (tool === "line" || tool === "box") base = pic.px.slice(); else stroke(from, from);
    show();
  });
  c.addEventListener("pointermove", (e) => {
    const p = at(e);
    place.textContent = `${p[0]},${p[1]}`;
    if (!from) return;
    if (base) { pic.px = base.slice(); pic[tool](...from, ...p, ink); } else { stroke(last, p); last = p; }
    show();
  });
  const stop = () => { from = base = null; };
  c.addEventListener("pointerup", stop);
  c.addEventListener("pointercancel", stop);
  win.node.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); } });
  capybara(pic);
  pick("fill");
  paint();
  show();
  win.test = { state: () => ({ tool, colour, undo: pic.old.length, px: (x, y) => pic.get(x, y) }), at: (x, y) => pic.get(x, y) };
  return win;
}
