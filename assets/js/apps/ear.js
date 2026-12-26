// drone ear.exe: a live spectrogram, a comb of harmonics and an alarm. Listens to computed sounds or, after a click, to the microphone.
import { el, img } from "../wm.js";
import { Pix, loop } from "../pix.js";
import { Alarm, HZ, RATE, SIZE, Sounds, THRESHOLD, FIRST, LAST, comb, peaks, spectrum } from "../core/ear.js";

const W = 378, H = 134, C = 80, TOP = 4000, SMALL = '11px "Okna Small"'; // up to 4 kHz
const HEAT = Array.from({ length: 64 }, (_, i) => { // black, violet, red, yellow, white
  const stops = [[0, 0, 8], [60, 12, 110], [170, 30, 110], [240, 90, 50], [255, 200, 60], [255, 255, 230]], x = i / 63 * 5, k = Math.min(4, Math.floor(x));
  return stops[k].map((v, c) => Math.round(v + (stops[k + 1][c] - v) * (x - k)));
});

/** The microphone, as pieces of 2048 samples at 16 kHz. Nothing is stored, nothing leaves the browser. */
async function microphone() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  const ac = new (window.AudioContext || window.webkitAudioContext)(), node = ac.createAnalyser();
  node.fftSize = 8192;
  ac.createMediaStreamSource(stream).connect(node); // not connected to the loudspeaker
  const raw = new Float32Array(node.fftSize), k = ac.sampleRate / RATE;
  return {
    read(out) {
      node.getFloatTimeDomainData(raw);
      const start = raw.length - Math.floor(SIZE * k);
      for (let i = 0; i < SIZE; i++) { let s = 0, n = 0; for (let j = Math.floor(start + i * k); j < start + (i + 1) * k && j < raw.length; j++) { s += raw[Math.max(0, j)]; n++; } out[i] = n ? s / n : 0; }
    },
    stop() { stream.getTracks().forEach((x) => x.stop()); ac.close(); },
  };
}

export function openEar(ctx) {
  const { wm, t } = ctx, words = t("ear"), p = new Pix(W, H), c = new Pix(W, C);
  const sounds = new Sounds(), alarm = new Alarm(), buffer = new Float64Array(SIZE), on = { drone: true, wind: true, car: false };
  let mic = null, asking = false, distance = 240, auto = true, time = 0, now = { f0: 0, score: 0 }, levels = peaks(new Float64Array(SIZE / 2));
  const check = (k) => { const b = el("button", { class: "check", role: "checkbox", "aria-checked": String(on[k]), onclick: () => { on[k] = !on[k]; b.setAttribute("aria-checked", on[k]); } }, words[k]); return b; };
  const slider = el("input", { type: "range", min: "10", max: "300", value: "240", class: "grow", "aria-label": words.distance }), far = el("span", { class: "mono", style: { width: "44px" } }, "");
  slider.addEventListener("input", () => { auto = false; distance = +slider.value; });
  const button = el("button", { class: "btn", onclick: async () => {
    if (mic) { mic.stop(); mic = null; } else if (!asking) {
      asking = true;
      try { mic = await microphone(); note.textContent = words.privacy; } catch { note.textContent = words.refused; }
      asking = false;
      if (!wm.wins.includes(win)) { mic?.stop(); mic = null; return; }
    }
    label.textContent = mic ? words.stop : words.mic;
    built.hidden = !!mic;
  } }, img("wave", true)), label = el("span", {}, words.mic), note = el("p", {}, words.privacy);
  button.append(label);
  const built = el("div", { class: "built" }, el("div", { class: "row wrap", style: { columnGap: "14px" } }, check("drone"), check("wind"), check("car")), el("div", { class: "row" }, el("span", {}, words.distance), slider, far));
  const lamp = el("div", { class: "alarm down" }, ""), meter = el("i", {});
  const node = el("div", { class: "ear scroll" }, el("div", { class: "down screen" }, p.c), el("div", { class: "down screen" }, c.c),
    el("div", { class: "row" }, lamp, el("div", { class: "meter down", title: words.threshold }, meter, el("b", {}))), built, el("div", { class: "row wrap" }, button), note, el("p", { class: "fine" }, words.fine));
  const win = wm.open({ id: "ear", title: "drone ear.exe", icon: "wave", w: W + 20, h: Math.min(wm.desk.offsetHeight - 2, 468), x: 250, y: 4, body: node });
  p.c.setAttribute("role", "img"); p.c.setAttribute("aria-label", words.spectrogram);
  c.c.setAttribute("role", "img"); c.c.setAttribute("aria-label", words.comb);
  p.rect(0, 0, W, H, "#000008");

  const column = p.g.createImageData(2, H);
  const listen = (dt) => {
    if (mic) mic.read(buffer);
    else {
      const n = Math.min(1600, Math.round(dt * RATE)), x = sounds.next(n, { drone: on.drone ? 10 / distance : 0, wind: on.wind ? .5 : 0, car: on.car ? 1 : 0 });
      buffer.copyWithin(0, n);
      buffer.set(x, SIZE - n);
    }
    const db = spectrum(buffer);
    levels = peaks(db);
    now = comb(levels);
    alarm.feed(now.score, dt);
    // the picture moves two pixels to the left, a new column comes on the right
    p.g.drawImage(p.c, -2, 0);
    for (let y = 0; y < H; y++) {
      const i = Math.round((1 - y / H) * TOP / HZ), v = Math.max(db[i], db[i + 1] ?? -90), heat = HEAT[Math.max(0, Math.min(63, Math.round((v + 62) * 1.15)))];
      for (let x = 0; x < 2; x++) { const o = (y * 2 + x) * 4; [column.data[o], column.data[o + 1], column.data[o + 2]] = heat; column.data[o + 3] = 255; }
    }
    p.g.putImageData(column, W - 2, 0);
  };
  const draw = () => {
    c.scope(0, 0, W, C, 8, 4);
    const X = (hz) => Math.round(hz / TOP * W);
    if (now.score > THRESHOLD * .7) for (let h = 1; h <= LAST; h++) { // the teeth of the comb
      const x = X(h * now.f0);
      c.rect(x - 1, 14, 3, C - 26, h < FIRST ? "#1c3a40" : alarm.on ? "#5c1c20" : "#3c4a20");
    }
    for (let x = 0; x < W; x++) {
      const i = Math.floor(x / W * TOP / HZ), v = Math.max(levels[i], levels[i + 1]) / 24 * (C - 26);
      if (v > 1) c.rect(x, C - 12 - v, 1, v, v > (C - 26) * .28 ? "#ffe020" : "#2a8a7a");
    }
    c.rect(0, C - 12, W, 12, "#0a2830");
    for (let k = 1; k < 4; k++) c.text(`${k} kHz`, X(k * 1000), C - 2, "#8ab4b4", SMALL, "center");
    c.text(words.comb, 5, 11, "#8ab4b4", SMALL);
    lamp.textContent = alarm.on ? words.alarm(now.f0) : words.quiet;
    lamp.classList.toggle("on", alarm.on);
    meter.style.width = Math.min(100, alarm.level / 12 * 100) + "%";
    far.textContent = `${Math.round(distance)} m`;
    if (auto) slider.value = distance;
  };
  let last = 0;
  win.onclose = loop((dt) => {
    time += dt;
    if (auto) distance = 157 + 142 * Math.cos(time * .55 + .4); // it comes and flies away until somebody takes the slider
    if (!ctx.calm() || time - last > .5) { last = time; listen(ctx.calm() ? .1 : dt); draw(); }
  }, () => wm.visible(win), 30);
  const stop = win.onclose;
  win.onclose = () => { stop(); mic?.stop(); };
  win.test = { state: () => ({ alarm: alarm.on, f0: now.f0, score: alarm.level, mic: !!mic, note: note.textContent }), set: (d) => { auto = false; distance = d; } };
  return win;
}
