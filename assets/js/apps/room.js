// room.exe: write to the lamp like to the Telegram bot and look at the room.
import { el } from "../wm.js";
import { loop } from "../pix.js";
import { light } from "../core/lamp.js";
import { LampBot } from "../core/lamp-bot.js";

const W = 260, H = 160;
const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.drawImage(im, 0, 0); ok(g.getImageData(0, 0, W, H).data); }; im.onerror = no; im.src = src; });

export function openRoom(ctx) {
  const { wm, t, lang } = ctx, words = t("room"), bot = new LampBot(lang());
  const c = el("canvas", { width: W, height: H, role: "img", "aria-label": words.room }), g = c.getContext("2d");
  const chat = el("div", { class: "chat down scroll", role: "log" }), field = el("input", { class: "field grow", placeholder: words.write, "aria-label": words.write, maxlength: "200", autocomplete: "off", spellcheck: "false" });
  const chips = el("div", { class: "row wrap chips" }, words.chips.map((x) => el("button", { type: "button", class: "btn", onclick: () => mine(x) }, x)));
  const body = el("div", { class: "room scroll" }, el("div", { class: "down screen" }, c), el("div", { class: "talkbox" }, chat, el("form", { class: "row", onsubmit: (e) => { e.preventDefault(); if (field.value.trim()) mine(field.value.trim()); field.value = ""; } }, field, el("button", { class: "btn" }, words.send)), chips));
  const wide = wm.desk.offsetWidth >= 800, win = wm.open({ id: "room", title: "room.exe", icon: "lamp", w: wide ? 790 : 540, h: wide ? 348 : Math.min(wm.desk.offsetHeight - 4, 560), x: 100, y: 30, body, status: [words.same, words.privacy] });
  if (!wide) body.classList.add("tall");

  const add = (who, text) => { chat.append(el("div", { class: who }, text)); while (chat.children.length > 60) chat.firstChild.remove(); chat.scrollTop = 1e6; };
  let now = 0, script = [...words.script], wait = 1.2;
  const send = (text) => { add("me", text); add("bot", bot.message(text, now) ?? words.help); };
  function mine(text) { script = []; send(text); } // the visitor takes over

  let room, maps, out, shown = "";
  Promise.all([load("assets/room.png"), load("assets/light.png")]).then(([a, b]) => { room = a; maps = b; out = g.createImageData(W, H); shown = ""; }).catch(() => {});
  const night = [70 / 130, 84 / 130, 1];
  const draw = (rgb) => { // the same sum as in telegram-lamp-bot: light that is always there and the light of the lamp
    if (!room || shown === (shown = rgb.join())) return;
    for (let i = 0; i < room.length; i += 4) {
      const lamp = maps[i] / 255, always = maps[i + 1] / 255, shade = maps[i + 2] > 127, glass = always > .99;
      for (let k = 0; k < 3; k++) {
        const l = rgb[k] / 255, b = room[i + k];
        let v = b * ((glass ? 1 : always * night[k]) + 1.25 * lamp * l);
        if (shade) v = Math.max(v, b * (.25 + 1.1 * l) + 25.5 * l);
        out.data[i + k] = v;
      }
      out.data[i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    if (Math.max(...rgb) > 150) { g.fillStyle = "#1c7a3c"; g.fillRect(144, 98, 3, 2); g.fillRect(149, 98, 3, 2); g.fillStyle = "#000"; g.fillRect(145, 98, 1, 2); g.fillRect(150, 98, 1, 2); } // bright light wakes the cat
  };
  win.onclose = loop((dt) => {
    now += dt;
    if (script.length && (wait -= dt) < 0) { const [text, pause] = script.shift(); send(text); wait = pause; }
    for (const text of bot.tick(now)) add("bot", text);
    draw(light(bot.lamp, now).map((v, i, all) => (ctx.calm() && ["party", "fire", "rainbow"].includes(bot.lamp.mode) ? Math.max(...all) : v)));
  }, () => wm.visible(win), 20);
  win.test = { state: () => ({ light: light(bot.lamp, now), last: chat.lastChild?.textContent, lamp: bot.lamp, jobs: bot.jobs.length }) };
  return win;
}
