// The book chapter and the talks, with one drawing of the idea.
import { el, img } from "../wm.js";
import { Pix, loop } from "../pix.js";

const W = 420, H = 168;

/** Control units of a car on one bus, a tester that asks them, and one value that does not follow the others. */
function drawing(p, t, words) {
  p.rect(0, 0, W, H, "#dfeef0");
  for (let y = 10; y < 136; y += 10) for (let x = 10 + (y % 20); x < W; x += 20) p.rect(x, y, 1, 1, "#b4cccc");
  p.rect(0, 136, W, H - 136, "#8c9494"); p.rect(0, 136, W, 1, "#000");
  // car
  const c = "#2f6fe0", d = "#1c4aa8";
  p.poly([[62, 78], [92, 48], [168, 48], [200, 78]], "#000"); p.poly([[65, 78], [94, 50], [166, 50], [196, 78]], c);
  p.poly([[74, 77], [97, 54], [126, 54], [126, 77]], "#bfe4ee"); p.poly([[132, 77], [132, 54], [163, 54], [186, 77]], "#bfe4ee");
  p.rect(20, 77, 222, 42, "#000"); p.rect(21, 78, 220, 40, c); p.rect(21, 108, 220, 10, d); p.rect(236, 86, 5, 8, "#ffe88a"); p.rect(21, 86, 4, 9, "#d02020");
  for (const x of [66, 196]) { p.disc(x, 120, 18, "#000"); p.disc(x, 120, 9, "#c0c0c0"); p.disc(x, 120, 3, "#404040"); }
  // units and the bus
  const units = [[212, 88, 0], [160, 96, 1], [112, 88, 2], [40, 92, 3]], bus = 103;
  p.line(34, bus, 226, bus, "#ffd21e", 0); p.line(34, bus + 1, 226, bus + 1, "#ffd21e", 0);
  units.forEach(([x, y, i]) => {
    p.rect(x - 9, y - 6, 19, 13, "#000"); p.rect(x - 8, y - 5, 17, 11, "#2f9e4c"); p.rect(x - 4, y - 3, 9, 7, "#101010");
    if (Math.floor(t * 2) % 4 === i) p.rect(x - 7, y - 4, 2, 2, "#fff");
    p.line(x, 32, x, y - 7, "#406060", 0, 2); p.text(words[i], x, 28, "#203030", '11px "Okna Small"', "center");
  });
  const k = (t * .5) % 1, src = units[Math.floor(t * .5) % 4]; // a value on its way to the tester
  p.line(160, bus + 2, 160, 130, "#404040"); p.line(160, 130, 262, 130, "#404040"); p.line(262, 130, 262, 100, "#404040"); p.line(262, 100, 280, 100, "#404040");
  const way = [[src[0], bus], [160, bus], [160, 130], [262, 130], [262, 100], [280, 100]], len = way.slice(1).map((b, i) => Math.abs(b[0] - way[i][0]) + Math.abs(b[1] - way[i][1]));
  let s = k * len.reduce((a, b) => a + b, 0), i = 0;
  while (i < len.length - 1 && s > len[i]) s -= len[i++];
  const f = len[i] ? s / len[i] : 0;
  p.rect(way[i][0] + (way[i + 1][0] - way[i][0]) * f - 2, way[i][1] + (way[i + 1][1] - way[i][1]) * f - 2, 5, 5, "#000");
  p.rect(way[i][0] + (way[i + 1][0] - way[i][0]) * f - 1, way[i][1] + (way[i + 1][1] - way[i][1]) * f - 1, 3, 3, "#ff8c1a");
  // tester
  p.rect(280, 16, 130, 116, "#000"); p.rect(281, 17, 128, 114, "#d23a30"); p.rect(286, 22, 118, 86, "#000"); p.scope(287, 23, 116, 84, 6, 6);
  const wave = (o, a, bad) => Array.from({ length: 58 }, (_, x) => a + 5 * Math.sin((x + t * 12) / 7 + o) + (bad && (x + Math.floor(t * 12)) % 60 > 34 && (x + Math.floor(t * 12)) % 60 < 44 ? 16 : 0));
  p.plot(289, 25, 112, 80, wave(0, 66), 0, 80, "#2ee66e"); p.plot(289, 25, 112, 80, wave(1, 44), 0, 80, "#7ad0ff"); p.plot(289, 25, 112, 80, wave(2, 14, true), 0, 80, "#ffe020");
  p.rect(292, 112, 22, 12, "#000"); p.rect(293, 113, 20, 10, "#c0c0c0"); p.disc(392, 118, 5, "#000"); p.disc(392, 118, 4, "#2ee66e");
  p.text(words[4], 345, 122, "#fff", '700 12px "Okna Sans"', "center");
  p.text(words[5], 8, 160, "#fff", '11px "Okna Small"');
}

export function openBook(ctx) {
  const { wm, t } = ctx, p = new Pix(W, H);
  p.c.setAttribute("role", "img");
  p.c.setAttribute("aria-label", t("bookAlt"));
  const paper = el("div", { class: "paper book" },
    el("h2", {}, t("bookHead")), el("p", {}, t("bookIdea")), el("div", { class: "down screen" }, p.c),
    el("p", { class: "cite" }, "Stanisław Mikołaj Słupski, ", el("b", {}, "Oleh Kropyva"), ", Sofiia Metelska, Valeryia Yurevich, Dawid Czerw: ", el("i", {}, "Alternatywna metoda diagnostyczna wykorzystująca moduły pokładowe jako miejsce niezbędnych parametrów eksploatacyjnych w przypadku trudnych usterek w samochodach"),
      ". ", t("in"), ": Problemy Współczesnej Inżynierii: wybrane zagadnienia z zakresu elektrotechniki stosowanej, ", t("editors"), " P. A. Mazurek, A. Kociubiński, J. Majcher, P. Z. Filipek, T. N. Kołtunowicz, M. Maciejewski, M. Duk, S. Styła. Lublin: Wydawnictwo KAPRINT, 2025, ", t("pp"), " 75-82, ISBN 978-83-943382-4-4."),
    el("p", {}, el("a", { class: "btn", href: "https://pub.pollub.pl/publication/34833/", target: "_blank", rel: "noopener" }, img("globe", true), t("bookLink"))),
    el("h2", {}, t("talks")),
    el("div", { class: "talk" }, el("img", { class: "smooth", src: "assets/photos/energetics.webp", alt: t("energeticsAlt"), loading: "lazy" }),
      el("div", {}, el("h3", {}, "ENERGETICS, Lublin"), el("p", {}, t("energetics")), el("h3", {}, "XV Symposium SNEiI, Lublin"), el("p", {}, t("sneii")))));
  const win = wm.open({ id: "book", title: t("book"), icon: "slides", w: 476, h: Math.min(452, wm.desk.offsetHeight - 6), x: 170, y: 6, body: el("div", { class: "down scroll frame" }, paper) });
  let time = 0;
  win.onclose = loop((dt) => { if (!ctx.calm()) time += dt; drawing(p, time, t("bookWords")); }, () => wm.visible(win), 15);
  return win;
}
