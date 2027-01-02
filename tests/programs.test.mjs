// The programs of the page do real computation, so they can be tested without a browser.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import test from "node:test";
import { Cpa, HW, SBOX, measure } from "../assets/js/apps/aes.js";
import { Drive } from "../assets/js/apps/motor.js";
import { locate } from "../assets/js/apps/radar.js";
import { GROUPS, TEXTS } from "../assets/js/texts.js";
import { CLIPS, DRAWINGS, HACKATHONS, JOBS, PHOTOS, WORKS } from "../assets/js/things.js";
import { crc15, frameBits, hex, readFrame } from "../assets/js/core/can.js";
import { BUSES, LAMPS, ROCKERS, Stand } from "../assets/js/core/stand.js";
import { Alarm, SIZE, Sounds, comb, fft, peaks, spectrum } from "../assets/js/core/ear.js";
import { check, crc16, newLock, rows, uartBits, withCrc } from "../assets/js/core/lock.js";
import { BLACK, COLOURS, Picture, WHITE, capybara } from "../assets/js/core/paint.js";
import { clean, entries, formUrl } from "../assets/js/core/guests.js";
import { find, languages, plain } from "../assets/js/core/find.js";
import { LampBot } from "../assets/js/core/lamp-bot.js";
import { NotUnderstood, change, light, newLamp, parse, settle } from "../assets/js/core/lamp.js";
import { place } from "../assets/js/apps/hackathons.js";

const root = new URL("../", import.meta.url), has = (p) => existsSync(new URL(p, root));
const projects = JSON.parse(readFileSync(new URL("data/projects.json", root), "utf8"));

test("S-box of AES, values from FIPS 197", () => {
  assert.deepEqual([0x00, 0x01, 0x53, 0x9a, 0xff].map((x) => SBOX[x]), [0x63, 0x7c, 0xed, 0xb8, 0x16]);
  assert.equal(new Set(SBOX).size, 256);
  assert.equal(HW[255], 8);
});

const attack = (sigma, masked, traces) => {
  const key = new TextEncoder().encode("cebularz_lublin!"), cpa = new Cpa(), plain = new Uint8Array(16), power = new Float32Array(16);
  for (let i = 0; i < traces; i++) { measure(key, sigma, masked, plain, power); cpa.add(plain, power); }
  return key.reduce((n, k, b) => n + (cpa.best(b).guess === k), 0);
};
test("the power attack finds the whole key", () => assert.equal(attack(2, false, 2500), 16));
test("masking stops the first order attack", () => assert.ok(attack(1, true, 2500) <= 3));

test("four microphones find the drone", () => {
  const mics = [[208, 176], [1128, 224], [1048, 784], [264, 744]];
  for (const p of [[600, 400], [300, 500], [1000, 300], [700, 700]]) {
    const d = mics.map(([x, y]) => Math.hypot(p[0] - x, p[1] - y)), [x, y] = locate(mics, d.slice(1).map((v) => v - d[0]), [660, 470]);
    assert.ok(Math.hypot(x - p[0], y - p[1]) < 0.01, `${p} found at ${x}, ${y}`);
  }
});

const start = (old, seconds) => {
  const d = new Drive();
  let amps = 0, top = 0, late = 0;
  d.swap(old);
  d.ref = 100;
  for (let k = 0; k < seconds * 1e4; k++) { d.period(); amps = Math.max(amps, d.i); top = Math.max(top, d.w); if (Math.abs(d.w - 100) > 2) late = k * 1e-4; }
  return { amps, top, late, w: d.w };
};
test("the cascade keeps the current at 30 A", () => {
  const r = start(false, 1);
  assert.ok(r.amps < 30.5 && r.top < 101 && r.late < 0.12, JSON.stringify(r));
  assert.ok(Math.abs(r.w - 100) < 0.01);
});
test("the controller of 2024 does not", () => {
  const r = start(true, 3);
  assert.ok(r.amps > 60 && r.top > 120, JSON.stringify(r));
});

const shape = (x) => (Array.isArray(x) ? x.map(shape) : typeof x);
test("both languages have the same words", () => {
  assert.deepEqual(Object.keys(TEXTS.en).sort(), Object.keys(TEXTS.pl).sort());
  for (const k of Object.keys(TEXTS.en)) assert.deepEqual(shape(TEXTS.en[k]), shape(TEXTS.pl[k]), k);
  const all = JSON.stringify([TEXTS, GROUPS, CLIPS, PHOTOS, HACKATHONS, JOBS, WORKS, DRAWINGS, projects]);
  assert.ok(!/[\u2013\u2014\u00b7]/.test(all), "long dash or middle dot");
  for (const list of [CLIPS, PHOTOS, HACKATHONS, JOBS, WORKS]) for (const x of list) assert.ok(x.en?.length && x.pl?.length, JSON.stringify(x));
});

test("every film knows its photo and its event", () => {
  const one = (list, id) => list.some((x) => x.id === id);
  assert.equal(new Set(CLIPS.map((c) => c.id)).size, CLIPS.length);
  assert.equal(new Set(PHOTOS.map((c) => c.id)).size, PHOTOS.length);
  for (const c of CLIPS) {
    assert.ok(c.photo in DRAWINGS || one(PHOTOS, c.photo), `${c.id}: ${c.photo}`);
    assert.ok(c.event ? one(HACKATHONS, c.event) : one(WORKS, c.work), c.id);
    assert.ok(has(`assets/media/${c.id}.mp4`) && has(`assets/media/${c.id}.webp`) && has(`assets/icons/${c.icon}-16.png`), c.id);
  }
  for (const w of WORKS) {
    for (const x of w.photos || []) assert.ok(one(PHOTOS, x), x);
    for (const x of w.clips || []) assert.ok(one(CLIPS, x), x);
    if (w.page) assert.ok(has(`assets/icons/${w.icon}.png`) && w.page.en.text && w.page.pl.text && w.page.en.facts.length === w.page.pl.facts.length, w.id);
  }
  for (const h of HACKATHONS) {
    for (const x of h.photos) assert.ok(one(PHOTOS, x), x);
    for (const x of h.clips) assert.equal(CLIPS.find((c) => c.id === x)?.event, h.id, x);
    const [x, y] = place(...h.at);
    assert.ok(x > 0 && x < 264 && y > 0 && y < 246, `${h.event} is not on the map`);
  }
  for (const x of [...PHOTOS.map((q) => q.id), ...Object.keys(DRAWINGS)]) assert.ok(has(`assets/photos/${x}.webp`) && has(`assets/photos/${x}-t.webp`), x);
});

test("nothing that was made in December 2026 has an older date", () => {
  const month = (d) => d.split(".").reverse().join("-"), old = (d) => month(d) < "2026-12";
  for (const id of ["model", "aes", "bus_lock", "motor", "skin", "petryk", "lamp", "games"]) { // films that were drawn by programs of that month: the row beside them, and a drawing has no other date either
    const c = CLIPS.find((x) => x.id === id), row = WORKS.find((w) => w.id === c.work);
    assert.ok(!old(row.date), `${c.file}: ${row.date}`);
    if (c.date) assert.ok(c.photo in DRAWINGS ? !old(c.date) : PHOTOS.some((p) => p.id === c.photo), `${c.file}: ${c.date}`);
  }
  // here the thing itself is older, not only the coursework before it: the stand, and what was shown at the events
  assert.deepEqual(projects.filter((p) => old(p.date)).map((p) => p.repo), ["bcm-can-stand", "trashdrop", "ddds", "hacknation_2026_bydgoszcz_cebularz_team"]);
});

test("a place says among how many teams or in which task of the event", () => {
  for (const h of HACKATHONS.filter((x) => x.place)) {
    assert.ok(h.of ? !h.task : h.task.length === 2, h.id);
    for (const [n, l] of ["en", "pl"].entries()) assert.ok(!/undefined/.test(TEXTS[l].placeOf(h.place, h.of, h.task?.[n])), h.id);
  }
  assert.equal(TEXTS.en.placeOf(2, 16), "2nd of 16");
  assert.equal(TEXTS.pl.placeOf(2, undefined, "zadanie Counter UAS"), "2. miejsce, zadanie Counter UAS");
});

test("every caption of the 3D model says that the listening post is planned and not built yet", () => {
  const model = [...PHOTOS.filter((p) => p.id.startsWith("ddds-")), ...CLIPS.filter((c) => c.photo.startsWith("ddds-"))];
  assert.equal(model.length, 5);
  for (const x of model) {
    assert.match(x.en, /3D model, planned, not built yet/, x.id);
    assert.match(x.pl, /[Mm]odel 3D: punkt nasłuchowy, w planach, jeszcze nie zbudowany/, x.id);
    if (x.credit) assert.ok(x.credit.length === 2 && x.credit.every((c) => /Kateryna Zinchuk/.test(c) && /Ihor Paukov/.test(c) && /Blender/.test(c)), x.id);
  }
  assert.equal(model.filter((x) => x.credit).length, 4);
});

test("Tampere is north of Bydgoszcz, Rzeszów is east of Wrocław", () => {
  const at = Object.fromEntries(HACKATHONS.map((h) => [h.id, place(...h.at)]));
  assert.ok(at.tampere[1] < at.bydgoszcz[1] && at.rzeszow[0] > at.wroclaw[0]);
});

test("every file that the page asks for is there", () => {
  for (const p of projects) {
    assert.ok(has(`assets/icons/${p.icon}.png`) && has(`assets/icons/${p.icon}-16.png`), p.id);
    for (const l of ["en", "pl"]) assert.ok(p[l].line && p[l].text, `${p.id} ${l}`);
    assert.ok(GROUPS.some((g) => g.id === p.group), `${p.id}: ${p.group}`);
    assert.ok(Array.isArray(p.langs) && Array.isArray(p.tags), p.id);
  }
  for (const m of readFileSync(new URL("index.html", root), "utf8").matchAll(/(?:src|href)="(assets\/[^"]+|favicon\.png)"/g)) assert.ok(has(m[1]), m[1]);
});

test("the plain list has every project, the main ones first, then the groups", () => {
  const page = readFileSync(new URL("index.html", root), "utf8"), at = (p) => page.indexOf(`https://github.com/hapole0n/${p.repo}"`);
  for (const p of projects) assert.ok(at(p) > 0, p.repo);
  const heads = [...page.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["Main projects", ...GROUPS.filter((g) => projects.some((p) => p.group === g.id && !p.main)).map((g) => g.en)]);
  assert.ok(Math.max(...projects.filter((p) => p.main).map(at)) < Math.min(...projects.filter((p) => !p.main).map(at)));
});

test("every project has a small picture, the six main ones also a short film", () => {
  const size = (name) => statSync(new URL(`assets/projects/${name}`, root)).size, files = readdirSync(new URL("assets/projects/", root)), table = JSON.parse(readFileSync(new URL("tools/thumbs.json", root), "utf8"));
  const shown = projects.filter((p) => !p.plain); // a repository without a banner has an icon instead
  assert.equal(projects.filter((p) => p.main).length, 6);
  assert.ok(projects.slice(0, 6).every((p) => p.main), "the main projects come first in the file");
  for (const p of shown) assert.ok(size(`${p.repo}.webp`) < 20000, p.repo);
  for (const p of projects.filter((x) => x.main)) assert.ok(size(`${p.repo}.mp4`) < 90000, p.repo);
  assert.deepEqual(files.sort(), shown.flatMap((p) => [...(p.main ? [`${p.repo}.mp4`] : []), `${p.repo}.webp`]).sort(), "a file nobody needs");
  assert.deepEqual(Object.keys(table), projects.map((p) => p.repo));
});

test("search: small letters, accents, whole words first, every word has to fit", () => {
  const project = (name, group, langs, tags, line, text = "") => ({ name, repo: name.toLowerCase().replace(/ /g, "-"), group, langs, tags, en: { line, text, facts: [] }, pl: { line, text, facts: [["Łódź", "7"]] } });
  const list = [project("Lamp Bot", "games", ["Python"], ["telegram-bot"], "Write to a lamp."), project("Canvas", "design", ["C#"], [], "Draws lamps."), project("Bus Lock", "signals", ["C", "Python"], ["can-bus"], "Four locks."), project("Motor", "signals", ["C"], [], "A motor.", "It speaks CAN.")];
  const names = (x) => find(list, typeof x === "string" ? { text: x } : x, GROUPS).map((p) => p.name);
  assert.equal(plain("  Łódź, CAN-bus! C++ "), "lodz can bus c++");
  assert.deepEqual(names(""), list.map((p) => p.name));
  assert.deepEqual(names("can"), ["Canvas", "Bus Lock", "Motor"]); // beginning of the name 20, whole word in a topic 18, whole word in the text 3
  assert.deepEqual(names("CAN bus"), ["Bus Lock"]);
  assert.deepEqual(names("lamp"), ["Lamp Bot", "Canvas"]);
  assert.deepEqual(names("lodz"), list.map((p) => p.name));
  assert.deepEqual(names("elektronika"), ["Bus Lock", "Motor"]); // the name of the group in the other language
  assert.deepEqual(names("c#"), ["Canvas"]);
  assert.deepEqual(names("lamp motor"), []);
  assert.deepEqual(names("???"), []);
  assert.deepEqual(names({ lang: "C", group: "signals", text: "can" }), ["Bus Lock", "Motor"]);
  assert.deepEqual(names({ lang: "C#", group: "signals" }), []);
  assert.deepEqual(languages(list), [["C", 2], ["Python", 2], ["C#", 1]]);
});

test("every public project is found by its own name and by each of its topics", () => {
  for (const p of projects) {
    assert.equal(find(projects, { text: p.name }, GROUPS)[0], p, p.name);
    for (const x of [...p.tags, ...p.langs]) assert.ok(find(projects, { text: x }, GROUPS).includes(p), `${p.repo}: ${x}`);
  }
});

test("the first view asks at once for every module it is made of", () => {
  const page = readFileSync(new URL("index.html", root), "utf8"), need = new Set(), read = (file) => {
    if (need.has(file)) return;
    need.add(file);
    for (const m of readFileSync(new URL(file, root), "utf8").matchAll(/^import .* from "([^"]+)";$/gm)) read(new URL(m[1], new URL(file, root)).href.slice(root.href.length));
  };
  read("assets/js/main.js");
  assert.deepEqual([...page.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]).sort(), [...need].sort());
});

const vectors = (name) => JSON.parse(readFileSync(new URL(`tests/vectors/${name}.json`, root), "utf8"));
const bytes = (text) => (text.match(/../g) || []).map((x) => parseInt(x, 16));
test("CAN frames are bit for bit those of the Python package gmlan", () => {
  for (const v of vectors("can")) {
    const bits = frameBits(v.id, bytes(v.data)).map((b) => b.bit);
    assert.equal(bits.join("").slice(0, v.bits.length), v.bits, v.id);
    const back = readFrame(bits);
    assert.deepEqual([back.id, back.data, hex(back.crc, 4), back.good], [v.id, bytes(v.data), v.crc, true]);
  }
});
test("two checksums that were read from the screen of the oscilloscope", () => {
  assert.equal(hex(readFrame(frameBits("10220040", new Array(8).fill(0)).map((b) => b.bit)).crc, 4), "53CE");
  assert.equal(hex(readFrame(frameBits("102CC040", new Array(8).fill(0)).map((b) => b.bit)).crc, 4), "4D5F");
});
test("every single wrong bit in a frame is noticed", () => {
  const bits = frameBits("1020C040", [11, 2, 0, 0, 0]).map((b) => b.bit), end = bits.length - 10;
  let wrong = 0;
  for (let i = 1; i < end; i++) { const x = [...bits]; x[i] ^= 1; try { const f = readFrame(x); if (f.good && f.id === "1020C040" && f.data.join() === "11,2,0,0,0") wrong++; } catch { /* six equal bits, or the frame got longer */ } }
  assert.equal(wrong, 0);
  assert.equal(crc15([]), 0);
});

test("the stand: a broken lamp stays dark, and the module knows it only while the lamp should shine", () => {
  const s = new Stand(), run = (t) => { let any = false; for (let i = 0; i < t * 100; i++) { s.step(.01); any ||= s.lit("L2"); } return any; };
  assert.deepEqual(s.lampBytes(), [0, 0, 0, 0, 0]);
  s.press("turn");
  assert.ok(run(1));
  s.rock("L2");
  assert.ok(!run(1));
  assert.deepEqual(s.sent[1][0].data, [1, 2, 0, 0, 0]);
  s.press("turn");
  run(.5);
  assert.deepEqual(s.sent[1][0].data, [0, 0, 0, 0, 0]);
  assert.equal(ROCKERS.length, 8);
  assert.equal(LAMPS.length, 12);
});
test("the turn signals blink 1.53 times a second and shine for 46 % of the time", () => {
  const s = new Stand();
  s.press("turn");
  let on = 0, edges = 0, last = false;
  for (let i = 0; i < 20000; i++) { s.step(.001); const now = s.lit("L1"); on += now; edges += now && !last; last = now; }
  assert.ok(Math.abs(on / 20000 - .46) < .01 && Math.abs(edges / 20 - 1.53) < .06, `${on} ${edges}`);
});
test("the first bytes of 0F1 are the four that the monitor of the stand showed", () => {
  const f = BUSES[0].frames[0];
  assert.deepEqual([0, 1, 2, 3].map((n) => hex(f.data(n)[0])).sort(), ["8D", "99", "A5", "B1"]);
});

test("the lock speaks the same UART, SPI, CAN and Modbus as the repository bus-lock", () => {
  for (const v of vectors("lock").locks) {
    assert.equal(uartBits(parseInt(v.uart.key, 16), v.uart.line.split(" ")[1][1]).join(""), v.uart.wire);
    assert.equal(rows({ kind: "spi", key: parseInt(v.spi.key, 16) })[0].bits.map((b) => b.bit).join(""), v.spi.wire);
    for (const f of [v.can.knock, v.can.key]) {
      const [id, data] = f.frame.split("#"), w = frameBits(id, bytes(data));
      assert.equal(w.map((b) => b.bit).join("").slice(0, f.wire.length), f.wire);
      assert.deepEqual(w.map((b, i) => (b.stuffed ? i : -1)).filter((i) => i >= 0), f.stuffed);
    }
    for (const x of [v.modbus.question, v.modbus.answer]) assert.deepEqual(withCrc(bytes(x).slice(0, -2)), bytes(x));
  }
  assert.equal(crc16([...new TextEncoder().encode("123456789")]), 0x4b37);
});
test("2,000 random locks: the bits on the screen give the key, and only the key opens", () => {
  for (let n = 0; n < 2000; n++) for (const L of newLock()) {
    const list = rows(L).map((r) => r.bits.filter((b) => b.data && !b.stuffed).map((b) => b.bit)), down = L.kind === "uart" || L.kind === "modbus";
    const key = list.map((b) => { assert.equal(b.length, 8); return parseInt((down ? b.reverse() : b).join(""), 2).toString(16).padStart(2, "0"); }).join("");
    assert.equal(check(L, "0x" + key.toUpperCase()), "open");
    assert.notEqual(check(L, key.replace(/.$/, (c) => (c === "0" ? "1" : "0"))), "open");
    if (L.kind === "can") assert.ok(rows(L)[0].bits.length <= 13 && rows(L)[0].bits.some((b) => b.stuffed && b.data));
  }
});
test("the lock names the usual mistakes", () => {
  assert.deepEqual([check({ kind: "uart", key: 0x5c }, "3A"), check({ kind: "uart", key: 0x5c }, "A3"), check({ kind: "uart", key: 0x5c }, "5"), check({ kind: "modbus", key: 0x1234 }, "3412")], ["backwards", "inverted", "form", "swapped"]);
});

const dice = (a) => () => { a = a + 0x6d2b79f5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
/** Seconds of sound go through the whole chain. Returns the share of time with the alarm and the usual tone. */
function hear(levels, seconds, seed) {
  const s = new Sounds(dice(seed)), alarm = new Alarm(), buffer = new Float64Array(SIZE), tones = [];
  let on = 0, n = 0;
  for (let t = 0; t < seconds; t += .032, n++) {
    buffer.copyWithin(0, 512);
    buffer.set(s.next(512, levels), SIZE - 512);
    const c = comb(peaks(spectrum(buffer)));
    tones.push(c.f0);
    on += alarm.feed(c.score, .032);
  }
  return { share: on / n, tone: tones.sort((a, b) => a - b)[n >> 1] };
}
test("the Fourier transform finds a sine and keeps the energy", () => {
  const re = Float64Array.from({ length: 256 }, (_, i) => Math.cos(2 * Math.PI * 9 * i / 256)), im = new Float64Array(256);
  fft(re, im);
  const size = Array.from(re, (v, i) => Math.hypot(v, im[i]));
  assert.ok(Math.abs(size[9] - 128) < 1e-9 && Math.abs(size[247] - 128) < 1e-9 && size.every((v, i) => i === 9 || i === 247 || v < 1e-9));
});
test("a drone is heard and its rotor speed is right", () => {
  for (const [levels, seed] of [[{ drone: 1 }, 1], [{ drone: .1 }, 2], [{ drone: .3, wind: .5 }, 3], [{ drone: .5, car: 1 }, 4]]) {
    const r = hear(levels, 6, seed);
    assert.ok(r.share > .7 && r.tone > 155 && r.tone < 182, JSON.stringify([levels, r]));
  }
});
test("silence, wind and a car do not raise the alarm", () => {
  for (const [levels, seed] of [[{}, 5], [{ wind: 1 }, 6], [{ car: 1 }, 7], [{ car: 1, wind: 1 }, 8]]) assert.equal(hear(levels, 16, seed).share, 0, JSON.stringify(levels));
});

test("the lamp understands the same orders as the bot in Python, and refuses the same ones", () => {
  const v = vectors("lamp");
  for (const { text, request, error } of v.orders) {
    if (request) {
      const got = Object.fromEntries(Object.entries(parse(text, v.lamps)).filter(([k, x]) => x !== null && x !== false && !(k === "language" && x === "en")));
      assert.deepEqual(got, request, text);
    } else assert.throws(() => parse(text, v.lamps), (e) => { assert.ok(e instanceof NotUnderstood, `${text}: ${e.stack}`); assert.deepEqual([e.reason, e.word, e.hint], error, text); return true; });
  }
});
test("the lamp shines like the lamp in Python", () => {
  const v = vectors("lamp");
  for (const { texts, light: want } of v.runs) {
    let lamp = newLamp();
    texts.forEach((x, now) => { lamp = change(settle(lamp, now), parse(x, v.lamps), now); });
    for (const [t, ...rgb] of want) light(lamp, t).forEach((c, i) => assert.ok(Math.abs(c - rgb[i]) <= 1, `${texts} at ${t} s: ${light(lamp, t)} and ${rgb}`));
  }
});

test("a conversation with the lamp", () => {
  const bot = new LampBot("en", () => new Date(2026, 11, 26, 23, 0, 0));
  assert.equal(bot.message("on", 0), "lamp: on, 60%");
  assert.equal(bot.message("party for 3 seconds", 1), "lamp: party for 3 s");
  assert.equal(bot.lamp.mode, "party");
  bot.tick(4.5);
  assert.equal(bot.lamp.mode, "");
  assert.equal(bot.message("sunset in 10 seconds", 5), "Number 1: lamp: sunset for 20 s, in 10 s");
  assert.deepEqual(bot.tick(14.9), []);
  assert.deepEqual(bot.tick(15), ["lamp: sunset for 20 s"]);
  bot.tick(36);
  assert.equal(bot.lamp.on, false);
  assert.equal(bot.message("on every day at 7:00", 40), "Number 2: lamp: on, 60%, every day at 07:00");
  assert.equal(bot.jobs[0].due, 40 + 8 * 3600);
  assert.equal(bot.message("anuluj 2", 41), "Anulowane: 1");
  assert.equal(bot.message("brightnes 40", 42), "I do not know the word: brightnes. Did you mean: brightness?");
  for (const l of ["en", "pl"]) for (const [x] of TEXTS[l].room.script) assert.ok(!/know|znam/.test(new LampBot(l).message(x, 0)), x);
  for (const l of ["en", "pl"]) for (const x of TEXTS[l].room.chips) assert.ok(!/know|znam/.test(new LampBot(l).message(x, 0)), x);
});

test("Paint: fill stays inside a box and knows its size", () => {
  const p = new Picture(50, 40);
  p.box(5, 5, 24, 14, BLACK);
  p.keep();
  assert.equal(p.fill(10, 10, 16), 18 * 8);
  assert.deepEqual([p.get(6, 6), p.get(5, 5), p.get(4, 4)], [16, BLACK, WHITE]);
  assert.equal(p.fill(10, 10, 16), 0);
  p.undo();
  assert.equal(p.get(10, 10), WHITE);
  assert.equal(p.fill(-1, 3, 16), 0);
  p.line(-20, -5, 70, 60, 3, 2); // beside the page nothing breaks
  assert.equal(new Set(COLOURS).size, 28);
});
test("every part of the capybara can be coloured alone", () => {
  const p = new Picture(200, 150), size = (x, y) => { const n = p.fill(x, y, 20); capybara(p); return n; };
  capybara(p);
  const parts = { body: [86, 98, 3000, 9000], muzzle: [165, 95, 500, 1500], ear: [114, 49, 40, 200], orange: [142, 46, 300, 600], leaf: [151, 27, 20, 90], sun: [26, 24, 300, 500], sky: [100, 10, 5000, 16000], hill: [10, 90, 500, 2500], water: [10, 120, 5000, 8000] };
  for (const [name, [x, y, low, high]] of Object.entries(parts)) { const n = size(x, y); assert.ok(n > low && n < high, `${name}: ${n} pixels`); }
});

test("the guest book shows approved entries and nothing else", () => {
  const issue = (labels, body, more = {}) => ({ labels: labels.map((name) => ({ name })), body, user: { login: "guest" }, created_at: "2026-12-26T10:00:00Z", ...more });
  const good = "### Message\n\nGreetings <b>from</b> Kraków\n\n### Town\n\nKraków\n";
  const list = entries([
    issue(["guestbook", "approved"], good),
    issue(["guestbook"], "### Message\n\nbuy my watches"),
    issue(["approved"], "### Message\n\nsomething else"),
    issue(["guestbook", "approved"], good, { pull_request: {} }),
    issue(["guestbook", "approved"], "### Message\r\n\r\nline 1\r\nline 2\r\n\r\n### Town\r\n\r\n_No response_", { created_at: "2026-12-27T10:00:00Z" }),
    issue(["guestbook", "approved"], null),
  ]);
  assert.deepEqual(list, [{ name: "guest", date: "2026-12-27", message: "line 1\nline 2", town: "" }, { name: "guest", date: "2026-12-26", message: "Greetings <b>from</b> Kraków", town: "Kraków" }]);
  for (const x of [null, {}, { message: "API rate limit exceeded" }, [], [null]]) assert.deepEqual(entries(x), []);
});
test("the guest book takes pictures and hidden characters out of a text", () => {
  assert.equal(clean("a ![x](https://e.vil/p.png) b<!-- hidden --><img src=x onerror=alert(1)>\u202e c"), "a  b  c");
  assert.equal([...clean("ż".repeat(900))].length, 403);
  const url = new URL(formUrl("Cześć & <hello>? #1"));
  assert.deepEqual([url.origin + url.pathname, url.searchParams.get("template"), url.searchParams.get("message")], ["https://github.com/hapole0n/hapole0n.github.io/issues/new", "guestbook.yml", "Cześć & <hello>? #1"]);
  const form = readFileSync(new URL(".github/ISSUE_TEMPLATE/guestbook.yml", root), "utf8");
  for (const x of ["id: message", "label: Message", "label: Town", 'labels: ["guestbook"]']) assert.ok(form.includes(x), x);
});
