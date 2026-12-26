// The orders of the lamp bot. The same grammar, lamp and answers as in the repository telegram-lamp-bot, tested with vectors made by it.
//   request = { filler } [ lamp name ] action { clause }
//   clause  = "in" time | "at" clock | "every day" | "for" time | "over" time

const table = (rows) => Object.fromEntries(rows.flatMap(([words, value]) => words.split(" ").map((w) => [w, value])));

/** Colour of a hot body, approximation of T. Helland, good between 1000 and 12000 K. */
export function kelvin(temperature) {
  const t = Math.min(Math.max(temperature, 1000), 12000) / 100;
  const red = t <= 66 ? 255 : 329.7 * (t - 60) ** -.1332, green = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * (t - 60) ** -.0755;
  const blue = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  return [red, green, blue].map((c) => Math.round(Math.min(Math.max(c, 0), 255)));
}
export const WARM = [255, 179, 71];
export const UNITS = table([["s sec secs second seconds sek sekunda sekunde sekundy sekund", 1], ["m min mins minute minutes minuta minuty minut", 60], ["h hour hours godz godzina godzine godziny godzin", 3600]]);
export const COLOURS = table([["white bialy biala bialo", [255, 255, 255]], ["warm cieply ciepla cieplo", WARM], ["cold cool zimny zimna zimno", kelvin(7500)], ["red czerwony czerwona czerwono", [255, 0, 0]], ["green zielony zielona zielono", [0, 255, 0]],
  ["blue niebieski niebieska niebiesko", [0, 110, 255]], ["yellow zolty zolta zolto", [255, 210, 0]], ["orange pomaranczowy pomaranczowa", [255, 120, 0]], ["purple violet fioletowy fioletowa", [150, 40, 255]], ["pink rozowy rozowa", [255, 80, 160]]]);
export const EFFECTS = table([["party impreza", "party"], ["fire candle ogien swieca kominek", "fire"], ["rainbow tecza", "rainbow"], ["breathe oddech", "breathe"], ["sunset zachod", "sunset"], ["sunrise wschod", "sunrise"]]);
export const SIMPLE = table([["on wlacz wlaczyc zapal swiec", "on"], ["off out wylacz wylaczyc zgas", "off"], ["brighter jasniej lighter", "brighter"], ["darker ciemniej dimmer", "darker"], ["status stan", "status"], ["list plan jobs lista", "list"], ["cancel anuluj", "cancel"],
  ["help pomoc start menu", "help"], ["whoami kimjestem", "whoami"]]);
const CLAUSES = { ...table([["in za", "in"], ["at o", "at"], ["for na", "for"], ["over within w przeciagu", "over"], ["daily codziennie", "daily"]]), przez: "through" }; // "przez" is a slow change with a brightness and a length with everything else
const ALL = new Set("all everything wszystko wszystkie".split(" "));
const FILLER = new Set(("turn switch set make the lamp light lights please to it a an of brightness colour color effect mode by and "
  + "lampa lampe lampy swiatlo swiatla ustaw zrob prosze do jasnosc kolor efekt tryb sie slonca i").split(" "));
const ENGLISH = new Set("white warm cold cool red green blue yellow orange purple violet pink".split(" "));
const POLISH = new Set([...Object.keys(COLOURS).filter((w) => !ENGLISH.has(w)), ...("wlacz wlaczyc zapal swiec wylacz wylaczyc zgas jasniej ciemniej stan lista anuluj pomoc kimjestem za o na przez w "
  + "przeciagu codziennie wszystko wszystkie lampa lampe lampy swiatlo swiatla ustaw zrob prosze jasnosc kolor efekt impreza ogien swieca kominek tecza oddech zachod wschod slonca minut minuty godzin godziny godzine sekund").split(" ")]);
const TOKEN = /#[0-9a-f]+|\d+:\d\d|\d+(?:[.,]\d+)?|[%+-]|[a-z_]+|\S/gu;
const LETTERS = { ą: "a", ć: "c", ę: "e", ł: "l", ń: "n", ó: "o", ś: "s", ź: "z", ż: "z" };
const LONGEST = 30 * 86400;
const even = (x) => (x % 1 === .5 ? 2 * Math.round(x / 2) : Math.round(x)); // halves go to the even number, as in Python
const has = (o, k) => Object.hasOwn(o, k);

export const plain = (text) => text.toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => LETTERS[c]);

/** The text does not fit the grammar. reason is a key of the answers, word the place where it stopped, hint the nearest known word. */
export class NotUnderstood extends Error {
  constructor(reason, word = "", hint = "") { super(reason); Object.assign(this, { reason, word: String(word), hint }); }
}

/** Similarity of two words, 0 to 1, by the longest common pieces, as difflib of Python does it. */
export function ratio(a, b) {
  const same = (a, b) => {
    let best = 0, x = 0, y = 0;
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { let k = 0; while (i + k < a.length && j + k < b.length && a[i + k] === b[j + k]) k++; if (k > best) { best = k; x = i; y = j; } }
    return best ? best + same(a.slice(0, x), b.slice(0, y)) + same(a.slice(x + best), b.slice(y + best)) : 0;
  };
  return 2 * same(a, b) / (a.length + b.length);
}

/** Reads one order. Returns { action, value, lamp, delay, clock, daily, duration, fade, level, language }, times in seconds. */
export function parse(input, lamps = []) {
  let text = plain(input.slice(0, 200)).trim();
  if (text.startsWith("/")) text = text.replace(/^\/(\w+)@\w+/, "/$1").slice(1);
  text = text.replaceAll("half an hour", "30 min").replaceAll("pol godziny", "30 min").replaceAll("every day", "daily");
  const words = text.match(TOKEN) || [], names = new Map(lamps.map((l) => [plain(l), l])), found = {}, number = /^\d+(?:[.,]\d+)?$/;
  if (!words.length) throw new NotUnderstood("empty");
  let at = 0, action = null;
  const peek = (n = 0) => words[at + n] ?? "", take = () => words[at++], float = (w) => parseFloat(w.replace(",", "."));
  const isUnit = (w) => has(UNITS, w);
  const num = (what, low, high) => {
    if (!number.test(peek())) throw new NotUnderstood("number", peek() || what);
    const v = float(take());
    if (v < low || v > high) throw new NotUnderstood("range", `${what} ${low}-${high}`);
    return v;
  };
  const time = () => {
    let total = 0;
    while (number.test(peek()) && isUnit(peek(1))) total += float(take()) * UNITS[take()];
    if (total <= 0 || total > LONGEST) throw new NotUnderstood("time", peek());
    return total;
  };
  const act = (name, value = null) => {
    if (action && ["colour", "effect"].includes(action[0]) && name === "brightness" && !("level" in found)) found.level = value;
    else if (action?.[0] === "brightness" && ["colour", "effect"].includes(name)) { found.level = action[1]; action = [name, value]; } else if (action && !(action[0] === "on" && ["brightness", "colour", "effect"].includes(name))) throw new NotUnderstood("twice", words[at - 1]);
    else action = [name, value];
  };
  if (words.some((w) => POLISH.has(w))) found.language = "pl";
  while (at < words.length) {
    const word = peek(), kind = has(CLAUSES, word) ? CLAUSES[word] : null;
    if (kind === "daily") { take(); found.daily = true; } else if (kind === "at" && /^\d+:\d\d$/.test(peek(1))) {
      take();
      const [h, m] = take().split(":").map(Number);
      if (h > 23 || m > 59) throw new NotUnderstood("clock", `${h}:${String(m).padStart(2, "0")}`);
      found.clock = [h, m];
    } else if (["in", "for", "over", "through"].includes(kind) && at + 1 < words.length && isUnit(peek(2))) {
      take();
      const name = { in: "delay", for: "duration", over: "fade", through: "through" }[kind];
      if (name in found) throw new NotUnderstood("twice", word);
      found[name] = time();
    } else if (names.has(word)) { take(); found.lamp = names.get(word); } else if (has(SIMPLE, word)) {
      take();
      const name = SIMPLE[word];
      if (name === "brighter" || name === "darker") { const step = /^\d+$/.test(peek()) ? num("step", 1, 100) : 10; act("step", name === "brighter" ? step : -step); } else if (name === "cancel") act("cancel", ALL.has(peek()) ? (take(), "all") : Math.trunc(num("number", 1, 1e6)));
      else act(name);
    } else if (has(COLOURS, word)) { take(); act("colour", COLOURS[word]); } else if (has(EFFECTS, word)) { take(); act("effect", EFFECTS[word]); } else if (word.startsWith("#")) {
      take();
      if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(word)) throw new NotUnderstood("hex", word);
      const code = word.length === 7 ? word.slice(1) : [...word.slice(1)].map((c) => c + c).join("");
      act("colour", [0, 2, 4].map((i) => parseInt(code.slice(i, i + 2), 16)));
    } else if (number.test(word)) { // a number without a word in front of it: three channels, a temperature or a percentage
      if ([0, 1, 2].every((i) => /^\d+$/.test(peek(i))) && !isUnit(peek(3))) act("colour", [0, 1, 2].map(() => num("channel", 0, 255)));
      else if (["k", "kelvin"].includes(peek(1))) { const v = num("kelvin", 1000, 12000); take(); act("colour", kelvin(v)); } else if (isUnit(peek(1))) throw new NotUnderstood("clause", `${peek()} ${peek(1)}`);
      else { act("brightness", even(num("percent", 0, 100))); if (peek() === "%") take(); }
    } else if (FILLER.has(word) || word === "%" || (kind && (names.has(peek(1)) || FILLER.has(peek(1)) || /^\d+$/.test(peek(1))))) take();
    else {
      const near = [...Object.keys(SIMPLE), ...Object.keys(COLOURS), ...Object.keys(EFFECTS), ...FILLER, ...names.keys()].filter((w) => w.length > 2).map((w) => [ratio(w, word), w]).filter((x) => x[0] >= .7).sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? 1 : -1))[0];
      throw new NotUnderstood("word", word, near?.[1] || "");
    }
  }
  if (!action) throw new NotUnderstood("no action", words[0]);
  if ("through" in found) {
    const name = ["brightness", "off"].includes(action[0]) ? "fade" : "duration";
    if (name in found) throw new NotUnderstood("twice", "przez");
    found[name] = found.through;
    delete found.through;
  }
  if (found.daily && !found.clock) throw new NotUnderstood("daily");
  if ("delay" in found && found.clock) throw new NotUnderstood("twice", "in, at");
  if ("fade" in found && !["brightness", "on", "off"].includes(action[0])) throw new NotUnderstood("fade");
  return { action: action[0], value: action[1], lamp: null, delay: null, clock: null, daily: false, duration: null, fade: null, level: null, language: "en", ...found };
}

const corner = (i, seed) => { const x = Math.sin((i + seed * 57) * 127.1) * 43758.5453; return x - Math.floor(x); };
const wander = (t, seed = 0) => { const i = Math.floor(t); let f = t - i; f = f * f * (3 - 2 * f); return corner(i, seed) * (1 - f) + corner(i + 1, seed) * f; };
const hue = (h) => [5, 3, 1].map((n) => { const k = (n + h * 6) % 6; return 1 - Math.max(0, Math.min(k, 4 - k, 1)); }); // full saturation

/** A lamp that is a plain object: { on, brightness, rgb, mode, since, until, fade, back }. Every change gives a new one. */
export const newLamp = () => ({ on: false, brightness: 60, rgb: [255, 255, 255], mode: "", since: 0, until: null, fade: null, back: null });

/** Ends what is over: a temporary state goes back to the one before it, a sunset ends in the dark, a fade arrives. */
export function settle(lamp, now) {
  if (lamp.until !== null && now >= lamp.until) {
    if (lamp.back) return settle(lamp.back, now);
    lamp = { ...lamp, mode: "", until: null, on: lamp.on && lamp.mode !== "sunset" };
  }
  if (lamp.fade && now >= lamp.fade.since + lamp.fade.seconds) lamp = { ...lamp, fade: null, on: lamp.on && lamp.fade.end > 0 };
  return lamp;
}

export function level(lamp, now) {
  lamp = settle(lamp, now);
  if (!lamp.on) return 0;
  const f = lamp.fade;
  return (f ? f.start + (f.end - f.start) * Math.min(Math.max((now - f.since) / f.seconds, 0), 1) : lamp.brightness) / 100;
}

/** Colour that leaves the bulb at this moment. */
export function light(lamp, now) {
  lamp = settle(lamp, now);
  if (!lamp.on) return [0, 0, 0];
  let v = level(lamp, now), c = lamp.rgb.map((x) => x / 255);
  const t = now - lamp.since;
  if (lamp.mode === "party") c = hue(wander(Math.floor(t * 2), 3));
  else if (lamp.mode === "rainbow") c = hue(t / 12 % 1);
  else if (lamp.mode === "breathe") v *= .15 + .85 * (.5 - .5 * Math.cos(2 * Math.PI * t / 5));
  else if (lamp.mode === "fire") { const flame = .55 + .45 * (.6 * wander(t * 5) + .4 * wander(t * 13, 1)); c = [1, .32 + .25 * flame, .06]; v *= flame; } else if (lamp.mode === "sunset" || lamp.mode === "sunrise") {
    let x = Math.min(Math.max(t / ((lamp.until || lamp.since + 1800) - lamp.since), 0), 1);
    if (lamp.mode === "sunset") x = 1 - x;
    c = kelvin(1000 + 4000 * x).map((k) => k / 255);
    v *= x ** 1.5;
  }
  return c.map((x) => Math.round(255 * x * v));
}

/** The lamp after an order. */
export function change(old, r, now) {
  if (r.duration && !["sunset", "sunrise"].includes(r.value)) return { ...change(old, { ...r, duration: null }, now), until: now + r.duration, back: old.back || old };
  if (old.back) old = { ...old, back: null, until: null };
  const from = old.on ? level(old, now) * 100 : 0, fade = (end) => ({ start: from, end, since: now, seconds: r.fade });
  if (r.action === "on") { const l = { ...old, on: true, mode: "", until: null, brightness: old.brightness || 60, fade: null }; return r.fade ? { ...l, fade: fade(l.brightness) } : l; }
  if (r.action === "off") return r.fade && old.on ? { ...old, fade: fade(0) } : { ...old, on: false, mode: "", until: null, fade: null };
  if (r.action === "brightness" || r.action === "step") {
    const target = r.action === "brightness" ? r.value : Math.min(Math.max(old.brightness + r.value, 1), 100);
    if (!target) return change(old, { ...r, action: "off" }, now);
    const l = { ...old, on: true, brightness: target, fade: null };
    return r.fade ? { ...l, fade: fade(target) } : l;
  }
  if (r.action === "colour") return { ...old, on: true, rgb: r.value, mode: "", until: null, brightness: r.level || old.brightness };
  const until = ["sunset", "sunrise"].includes(r.value) ? now + (r.duration || 1800) : null;
  return { ...old, on: true, mode: r.value, since: now, until, fade: null, brightness: r.level || old.brightness };
}
