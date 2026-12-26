// The programs of the page do real computation, so they can be tested without a browser.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { Cpa, HW, SBOX, measure } from "../assets/js/apps/aes.js";
import { Drive } from "../assets/js/apps/motor.js";
import { locate } from "../assets/js/apps/radar.js";
import { TEXTS, THEMES } from "../assets/js/texts.js";
import { CLIPS, DRAWINGS, HACKATHONS, JOBS, PHOTOS, WORKS } from "../assets/js/things.js";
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
  const all = JSON.stringify([TEXTS, THEMES, CLIPS, PHOTOS, HACKATHONS, JOBS, WORKS, DRAWINGS, projects]);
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
  for (const h of HACKATHONS) {
    for (const x of h.photos) assert.ok(one(PHOTOS, x), x);
    for (const x of h.clips) assert.equal(CLIPS.find((c) => c.id === x)?.event, h.id, x);
    const [x, y] = place(...h.at);
    assert.ok(x > 0 && x < 264 && y > 0 && y < 246, `${h.event} is not on the map`);
  }
  for (const x of [...PHOTOS.map((q) => q.id), ...Object.keys(DRAWINGS)]) assert.ok(has(`assets/photos/${x}.webp`) && has(`assets/photos/${x}-t.webp`), x);
});

test("Tampere is north of Bydgoszcz, Rzeszów is east of Wrocław", () => {
  const at = Object.fromEntries(HACKATHONS.map((h) => [h.id, place(...h.at)]));
  assert.ok(at.tampere[1] < at.bydgoszcz[1] && at.rzeszow[0] > at.wroclaw[0]);
});

test("every file that the page asks for is there", () => {
  for (const p of projects) {
    assert.ok(has(`assets/icons/${p.icon}.png`) && has(`assets/icons/${p.icon}-16.png`), p.id);
    for (const l of ["en", "pl"]) assert.ok(p[l].line && p[l].text, `${p.id} ${l}`);
    for (const t of p.themes) assert.ok(THEMES.some((x) => x.id === t), `${p.id}: ${t}`);
  }
  for (const m of readFileSync(new URL("index.html", root), "utf8").matchAll(/(?:src|href)="(assets\/[^"]+|favicon\.png)"/g)) assert.ok(has(m[1]), m[1]);
});

test("the plain list has every project", () => {
  const page = readFileSync(new URL("index.html", root), "utf8");
  for (const p of projects) assert.ok(page.includes(`https://github.com/hapole0n/${p.repo}"`), p.repo);
});
