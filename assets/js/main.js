import { Manager, el, img } from "./wm.js";
import { GROUPS, TEXTS } from "./texts.js";
import { CLIPS, CONTACTS, HACKATHONS, JOBS, PHOTOS, WORKS } from "./things.js";
import { Pix, loop } from "./pix.js";
import { openAbout, openContact, openPhotos, openPrograms } from "./apps/papers.js";
import { hint, openHome, places } from "./apps/home.js";
import { openHackathons } from "./apps/hackathons.js";
import { openBook } from "./apps/book.js";
import { openPlayer } from "./apps/player.js";

const store = { // the page also works where the browser refuses storage
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
const $ = (id) => document.getElementById(id);
const root = $("root"), desk = $("desk"), tasks = $("tasks");
document.documentElement.classList.add("js");

/** One pixel of 1995 is a whole number of real pixels, so letters stay sharp. */
function fit() {
  const dpr = window.devicePixelRatio || 1, w = window.innerWidth, touch = window.matchMedia("(pointer: coarse)").matches;
  const m = Math.max(1, Math.floor((w * dpr) / (w < 700 ? 340 : touch && w < 900 ? 600 : 900))), k = m / dpr;
  root.style.zoom = k;
  root.style.width = Math.floor(w / k) + "px";
  root.style.height = Math.floor(window.innerHeight / k) + "px";
  root.classList.toggle("small-screen", root.offsetWidth < 640);
}
fit();
let last = root.offsetWidth, ready = false;
window.addEventListener("resize", () => {
  fit();
  if (!ready) return; // the list of projects is still on its way, what follows does not exist yet
  if (last !== (last = root.offsetWidth) && wm.wins.every((w) => FIRST.includes(w.id))) home(); // the first view is laid out again, open windows of the visitor are not touched
  else wm.inside();
  icons();
});

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let lang = store.get("lang") || ((navigator.language || "").toLowerCase().startsWith("pl") ? "pl" : "en");
const t = (k) => TEXTS[lang][k];
const wm = new Manager(root, desk, tasks);
const projects = await fetch("data/projects.json").then((r) => r.json()).catch(() => []);
const FIRST = ["home", "player", "photo", "list"];

/** A program is fetched when somebody opens it for the first time, so the first view stays small. */
const load = (file, open) => (c, ...more) => import(`./apps/${file}.js`).then((m) => m[open](c, ...more), () => { hint(ctx, root, 158, 96, t("noNetwork")); });
const openProjects = load("projects", "openProjects"), openProject = load("projects", "openProject");
/** Every program of the page: id, icon, name under the shortcut, how to open it. */
const PROGRAMS = [
  ["bcm", "bcm", () => "bcm stand", load("bcm", "openBcm")], ["lock", "lock", () => "lock.exe", load("lock", "openLock")], ["ear", "wave", () => "drone ear", load("ear", "openEar")], ["room", "lamp", () => "room.exe", load("room", "openRoom")], ["paint", "paint", () => "Paint", load("paint", "openPaint")], ["guestbook", "guests", () => t("guestbook"), load("guestbook", "openGuestbook")],
  ["aes", "key", () => "power attack", load("aes", "openAes")], ["arm", "robot", () => "arm.exe", load("arm", "openArm")], ["radar", "radar", () => "drone radar", load("radar", "openRadar")], ["motor", "motor", () => "motor.exe", load("motor", "openMotor")],
  ["player", "player", () => t("video"), (c) => openPlayer(c)],
];
const ctx = {
  wm, t, run, projects, groups: GROUPS, clips: CLIPS, photos: PHOTOS, hackathons: HACKATHONS, contacts: CONTACTS, works: WORKS, jobs: JOBS, programs: PROGRAMS,
  lang: () => lang, calm: () => reduced.matches, has: (app) => PROGRAMS.some((p) => p[0] === app),
  /** The entry of data/projects.json, or nothing while the repository is not public. A work with a page of its own then has a window without a link. */
  project: (name) => {
    const work = WORKS.find((w) => w.id === name || w.repo === name), p = name && projects.find((x) => x.repo === name || x.id === name || work && x.repo === work.repo);
    return p || (work?.page ? { id: work.id, name: work.en[0], icon: work.icon, date: work.date, ...work.page } : undefined);
  },
  /** The credit under a picture, in the language of the page. */
  credit: (p) => (Array.isArray(p?.credit) ? p.credit[lang === "pl" ? 1 : 0] : p?.credit),
  player: () => null,
};
const PAPERS = {
  home: () => { home(); return wm.wins.find((w) => w.id === "home"); }, projects: () => openProjects(ctx), programs: () => openPrograms(ctx), hackathons: () => openHackathons(ctx), photos: () => openPhotos(ctx),
  contact: () => openContact(ctx), about: () => openAbout(ctx), book: () => openBook(ctx),
};
export function run(name) {
  menu(false);
  const [kind, id] = name.split(":");
  if (kind === "project") return ctx.project(id) ? openProject(ctx, id) : undefined;
  if (kind === "hackathon") return openHackathons(ctx, id);
  if (kind === "photo") return openPhotos(ctx, id);
  if (kind === "clip") { const w = openPlayer(ctx, id); w.load(id); return w; }
  if (kind === "group" || kind === "theme") return openProjects(ctx).then((w) => { w?.show(id); return w; }); // themes were the groups until version 2.1
  return (PAPERS[name] || PROGRAMS.find((p) => p[0] === name)?.[3])?.(ctx);
}

const LEFT = [["projects", "folder", () => t("projects")], ["hackathons", "globe", () => t("hackathons")], ["player", "player", () => t("video")], ["photos", "photos", () => t("photos")], ["book", "slides", () => t("bookShort")], ["about", "info", () => t("aboutTitle")],
  ["contact", "mail", () => t("contact")], ["programs", "joystick", () => t("demos")]];
/** Two columns: folders and papers on the left, programs on the right. What does not fit is in the start menu. */
function icons() {
  $("icons")?.remove();
  const phone = wm.small, H = desk.offsetHeight, box = el("div", { id: "icons" });
  const make = ([id, icon, name], x, y, link) => box.append(el("button", { class: "shortcut" + (link ? " link" : ""), "data-id": id, style: { left: x + "px", top: y + "px" }, onclick: () => run(id) }, img(icon), el("span", {}, name())));
  const right = PROGRAMS.filter((p) => p[0] !== "player");
  if (phone) {
    const top = places(root.offsetWidth, H, true).icons, per = Math.floor(root.offsetWidth / 77), all = [[LEFT[0], false], ...right.map((x) => [x, true]), ...LEFT.slice(1).filter((x) => x[0] !== "programs").map((x) => [x, false])], step = root.offsetWidth / per;
    Object.assign(box.style, { top: top + "px", overflowY: "auto", pointerEvents: "auto", touchAction: "pan-y" });
    all.forEach(([x, link], i) => make(x, Math.round((i % per) * step + (step - 74) / 2), 6 + Math.floor(i / per) * 62, link));
  } else {
    const rows = Math.max(3, Math.floor((H - 2) / 77)), step = Math.min(84, Math.floor((H - 6) / rows)), left = rows < LEFT.length ? LEFT : LEFT.slice(0, -1);
    left.slice(0, rows).forEach((x, i) => make(x, 1, 8 + i * step, false));
    right.slice(0, rows).forEach((x, i) => make(x, 75, 8 + i * step, true));
  }
  desk.prepend(box);
}
desk.addEventListener("keydown", (e) => { // arrows walk over the shortcuts
  const me = e.target.closest?.(".shortcut");
  if (!me || !e.key.startsWith("Arrow")) return;
  e.preventDefault();
  const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  const near = [...$("icons").children].map((n) => [n, n.offsetLeft - me.offsetLeft, n.offsetTop - me.offsetTop]).filter(([, a, b]) => a * dx + b * dy > 0).map(([n, a, b]) => [n, Math.abs(a) * (dx ? 1 : 4) + Math.abs(b) * (dy ? 1 : 4)]).sort((a, b) => a[1] - b[1])[0];
  near?.[0].focus();
});

function menu(open) {
  root.querySelectorAll(".startmenu, .popup").forEach((n) => n.remove());
  $("start").classList.toggle("on", !!open);
  if (!open) return;
  const item = (icon, text, fn, sub) => el("li", {}, el("button", { onclick: (e) => { e.stopPropagation(); if (sub) popup(e.currentTarget, sub()); else fn(); }, onpointerenter: (e) => { if (e.pointerType !== "mouse") return; if (sub) popup(e.currentTarget, sub()); else root.querySelector(".popup")?.remove(); } }, img(icon), text, sub ? el("i", { class: "more" }) : null));
  const list = el("ul", {},
    item("folder", t("projects"), null, () => [["computer", t("all"), () => run("projects")], ...GROUPS.filter((g) => projects.some((p) => p.group === g.id)).map((g) => ["folder", g[lang], () => run("group:" + g.id)])]),
    item("joystick", t("demos"), null, () => PROGRAMS.map(([id, icon, name]) => [icon, name(), () => run(id)])),
    el("li", { class: "line" }), item("globe", t("hackathons"), () => run("hackathons")), item("photos", t("photos"), () => run("photos")), item("slides", t("book"), () => run("book")), item("cebularz", "oleh.txt", () => run("home")), item("info", t("aboutTitle"), () => run("about")), item("mail", t("contact"), () => run("contact")),
    el("li", { class: "line" }), item("globe", t("language"), () => setLang(lang === "en" ? "pl" : "en")), item("power", t("shut"), shutdown));
  root.append(el("div", { class: "startmenu" }, el("div", { class: "side" }, "cebularz 26"), list));
}
function popup(near, rows) {
  root.querySelector(".popup")?.remove();
  const k = wm.scale, a = near.getBoundingClientRect(), r = root.getBoundingClientRect();
  const box = el("div", { class: "popup" }, el("ul", {}, rows.map(([icon, text, fn]) => el("li", {}, el("button", { onclick: fn }, img(icon, true), text)))));
  root.append(box);
  const left = (a.right - r.left) / k - 4, top = (a.top - r.top) / k - 3;
  box.style.left = Math.min(left, root.offsetWidth - box.offsetWidth - 2) + "px";
  box.style.top = Math.max(2, Math.min(top, root.offsetHeight - 30 - box.offsetHeight)) + "px";
}
$("start").addEventListener("click", (e) => { e.stopPropagation(); menu(!root.querySelector(".startmenu")); });
root.addEventListener("pointerdown", (e) => { if (!e.target.closest(".startmenu, .popup, #start")) menu(false); });
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !ctx.hold) { // during the start-up text it only skips the text
    if (root.querySelector(".startmenu")) menu(false); else if (wm.active) wm.close(wm.active);
  }
});

async function setLang(l) {
  lang = l;
  store.set("lang", l);
  document.documentElement.lang = l;
  menu(false);
  const open = wm.wins.map((w) => w.id);
  wm.closeAll();
  icons();
  tray();
  if (open.some((id) => FIRST.includes(id))) home();
  for (const id of open) if (!FIRST.includes(id)) await run(id);
}
function tray() {
  $("start").querySelector("span").textContent = t("start");
  $("tray").replaceChildren(...["en", "pl"].map((l) => el("button", { class: l === lang ? "on" : "", "aria-label": l === "en" ? "English" : "Polski", onclick: () => l !== lang && setLang(l) }, l.toUpperCase())), el("span", { id: "clock" }, ""));
  clock();
}
const clock = () => { const d = new Date(), c = $("clock"); if (c) c.textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
setInterval(clock, 5000);

function shutdown() {
  menu(false);
  wm.closeAll();
  const off = el("div", { id: "off", onclick: () => { off.remove(); home(); hello(); } }, el("div", {}, t("bye").split("\n").map((x) => el("div", {}, x))));
  root.append(off);
}

function saver() { // the first animation I wrote in Java in 2025 bounced from the edges like this
  if ($("saver")) return;
  const box = el("div", { id: "saver" }), w = root.offsetWidth, h = root.offsetHeight, p = new Pix(w, h), im = new Image();
  im.src = "assets/icons/cebularz.png";
  box.append(p.c);
  root.append(box);
  let x = 40, y = 30, vx = 70, vy = 52, corner = 0;
  const S = 64, stop = loop((dt) => {
    x += vx * dt; y += vy * dt;
    let hit = 0;
    if (x < 0 || x > w - S) { vx = -vx; x = Math.max(0, Math.min(w - S, x)); hit++; }
    if (y < 0 || y > h - S) { vy = -vy; y = Math.max(0, Math.min(h - S, y)); hit++; }
    if (hit === 2) corner++;
    p.rect(0, 0, w, h, "#000");
    if (im.complete) p.g.drawImage(im, Math.round(x), Math.round(y), S, S);
    if (corner) p.text(String(corner), w - 20, h - 10, "#404040");
  }, () => !document.hidden, 60);
  const end = () => { stop(); box.remove(); ["pointermove", "pointerdown", "keydown"].forEach((n) => window.removeEventListener(n, end)); idle(); };
  setTimeout(() => ["pointermove", "pointerdown", "keydown"].forEach((n) => window.addEventListener(n, end)), 400);
}
let timer;
function idle() { clearTimeout(timer); if (!reduced.matches) timer = setTimeout(saver, 150000); }
["pointermove", "pointerdown", "keydown", "wheel"].forEach((n) => window.addEventListener(n, idle, { passive: true }));

/** The part after #. A damaged address opens the desktop. */
const address = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ""; } };
function home() {
  const now = wm.wins.find((w) => w.id === "player")?.test.clip();
  for (const w of wm.wins.filter((x) => FIRST.includes(x.id))) wm.close(w);
  openHome(ctx, now || "bcm");
}
const visit = (h) => run(ctx.project(h)?.id === h ? "project:" + h : h);
function hello() {
  const h = address();
  if (h) visit(h);
  else if (wm.small) hint(ctx, root, 30, desk.querySelector("video").getBoundingClientRect().bottom / wm.scale - 4, t("hint"), true); // over the picture, the sentence and the buttons under it stay free
  else hint(ctx, root, 158, 96);
  idle();
}
window.addEventListener("hashchange", () => { const h = address(); if (h && ready) visit(h); });

async function boot() {
  let seen = false;
  try { seen = sessionStorage.getItem("seen") === "1"; sessionStorage.setItem("seen", "1"); } catch { /* no storage */ }
  if (seen || reduced.matches || location.hash || navigator.webdriver && !location.search.includes("boot")) return;
  const b = el("div", { id: "boot" });
  root.append(b);
  let skip = false;
  b.addEventListener("pointerdown", () => { skip = true; });
  window.addEventListener("keydown", () => { skip = true; }, { once: true });
  for (const line of t("boot")) {
    if (skip) break;
    b.append(line + "\n");
    await new Promise((r) => setTimeout(r, line ? 170 : 60));
  }
  if (!skip) await new Promise((r) => setTimeout(r, 350));
  b.remove();
}

document.documentElement.lang = lang;
await Promise.all(['12px "Okna Sans"', '50px "Jersey 10"', '16px "VT323"'].map((f) => document.fonts.load(f))).catch(() => {});
tray();
ctx.hold = true;
const text = boot(); // the start-up text lies over the desktop, the first film is loaded behind it
icons();
last = root.offsetWidth;
home();
ready = true;
await text;
ctx.hold = false;
const film = desk.querySelector("video");
if (film?.currentTime) film.currentTime = 0;
hello();
setTimeout(() => import("./apps/projects.js").catch(() => {}), 3000); // the window that most visitors open is there before the click
window.cebularz = { run, wm, ctx };
