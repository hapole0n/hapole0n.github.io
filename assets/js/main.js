import { Manager, el, img } from "./wm.js";
import { CLIPS, CONTACTS, HACKATHONS, PHOTOS, TEXTS, THEMES } from "./texts.js";
import { Pix, loop } from "./pix.js";
import { openAbout, openContact, openHackathons, openPhotos, openProject, openProjects, openWelcome } from "./apps/papers.js";
import { openArm } from "./apps/arm.js";
import { openAes } from "./apps/aes.js";
import { openRadar } from "./apps/radar.js";
import { openMotor } from "./apps/motor.js";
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
  const dpr = window.devicePixelRatio || 1, w = window.innerWidth, phone = w < 700;
  const m = Math.max(1, Math.floor((w * dpr) / (phone ? 340 : 900))), k = m / dpr;
  root.style.zoom = k;
  root.style.width = Math.floor(w / k) + "px";
  root.style.height = Math.floor(window.innerHeight / k) + "px";
}
fit();
window.addEventListener("resize", () => { fit(); icons(); });

let lang = store.get("lang") || ((navigator.language || "").toLowerCase().startsWith("pl") ? "pl" : "en");
const t = (k) => TEXTS[lang][k];
const wm = new Manager(root, desk, tasks);
const projects = await fetch("data/projects.json").then((r) => r.json());
const ctx = { wm, t, run, projects, themes: THEMES, clips: CLIPS, photos: PHOTOS, hackathons: HACKATHONS, contacts: CONTACTS, lang: () => lang };

const APPS = {
  welcome: () => openWelcome(ctx), projects: () => openProjects(ctx), hackathons: () => openHackathons(ctx), photos: () => openPhotos(ctx), contact: () => openContact(ctx),
  about: () => openAbout(ctx), arm: () => openArm(ctx), aes: () => openAes(ctx), radar: () => openRadar(ctx), motor: () => openMotor(ctx), player: () => openPlayer(ctx),
};
export function run(name) {
  menu(false);
  if (name.startsWith("project:")) return openProject(ctx, name.slice(8));
  if (name.startsWith("clip:")) { const w = openPlayer(ctx, name.slice(5)); w.load(name.slice(5)); return w; }
  if (name.startsWith("theme:")) { const w = openProjects(ctx); w.show(name.slice(6)); return w; }
  return APPS[name]?.();
}

const SHORT = [["projects", "folder", () => t("projects")], ["project:trashdrop"], ["project:bcm-can-stand"], ["project:aes128-power-attack"], ["project:bus-lock"], ["project:npz-zmiany-skorne"], ["project:kropka"],
  ["arm", "robot", () => "arm.exe"], ["aes", "key", () => "power attack"], ["radar", "radar", () => "drone radar"], ["motor", "motor", () => "motor.exe"], ["player", "player", () => t("video")], ["photos", "photos", () => t("photos")],
  ["hackathons", "notepad", () => "hackathons.txt"], ["about", "info", () => t("aboutTitle")], ["contact", "mail", () => t("contact")]];
function icons() {
  desk.querySelectorAll(".shortcut").forEach((n) => n.remove());
  const phone = root.offsetWidth < 640, rows = Math.max(3, Math.floor((desk.offsetHeight - 6) / 68)), per = Math.floor(root.offsetWidth / 78);
  SHORT.filter(([id]) => !id.startsWith("project:") || projects.some((x) => "project:" + x.id === id)).forEach(([id, icon, name], i) => {
    const p = projects.find((x) => "project:" + x.id === id);
    const col = phone ? i % per : Math.floor(i / rows), row = phone ? Math.floor(i / per) : i % rows;
    desk.prepend(el("button", { class: "shortcut", style: { left: 6 + col * 78 + "px", top: (phone ? 306 : 8) + row * 68 + "px" }, onclick: () => run(id) }, img(p ? p.icon : icon), el("span", {}, p ? p.short || p.name : name())));
  });
}

function menu(open) {
  root.querySelectorAll(".startmenu, .popup").forEach((n) => n.remove());
  $("start").classList.toggle("on", !!open);
  if (!open) return;
  const item = (icon, text, fn, sub) => el("li", {}, el("button", { onclick: (e) => { e.stopPropagation(); if (sub) popup(e.currentTarget, sub()); else fn(); }, onpointerenter: (e) => { if (e.pointerType !== "mouse") return; if (sub) popup(e.currentTarget, sub()); else root.querySelector(".popup")?.remove(); } }, img(icon), text, sub ? el("i", { class: "more" }) : null));
  const list = el("ul", {},
    item("folder", t("projects"), null, () => [["computer", t("all"), () => run("projects")], ...THEMES.map((x) => ["folder", x[lang], () => run("theme:" + x.id)])]),
    item("joystick", t("demos"), null, () => [["robot", "arm.exe", () => run("arm")], ["key", "power attack.exe", () => run("aes")], ["radar", "drone radar.exe", () => run("radar")], ["motor", "motor.exe", () => run("motor")], ["player", t("video"), () => run("player")]]),
    el("li", { class: "line" }), item("notepad", t("hackathons"), () => run("hackathons")), item("photos", t("photos"), () => run("photos")), item("info", t("aboutTitle"), () => run("about")), item("mail", t("contact"), () => run("contact")),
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
  if (e.key === "Escape") { if (root.querySelector(".startmenu")) menu(false); else if (wm.active) wm.close(wm.active); }
});

function setLang(l) {
  lang = l;
  store.set("lang", l);
  document.documentElement.lang = l;
  menu(false);
  const open = wm.wins.map((w) => w.id);
  wm.closeAll();
  icons();
  tray();
  open.forEach((id) => run(id));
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
  const off = el("div", { id: "off", onclick: () => { off.remove(); hello(); } }, el("div", {}, t("bye").split("\n").map((x) => el("div", {}, x))));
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
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function idle() { clearTimeout(timer); if (!calm) timer = setTimeout(saver, 150000); }
["pointermove", "pointerdown", "keydown", "wheel"].forEach((n) => window.addEventListener(n, idle, { passive: true }));

function hello() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (root.offsetWidth >= 900) {
    openWelcome(ctx);
    if (!h) { const w = openPlayer(ctx, "arm"); w.node.style.left = root.offsetWidth - w.node.offsetWidth - 14 + "px"; w.node.style.top = "24px"; }
  } else if (!h) openWelcome(ctx);
  if (h) run(projects.some((p) => p.id === h) ? "project:" + h : h);
  idle();
}
window.addEventListener("hashchange", () => { const h = decodeURIComponent(location.hash.slice(1)); if (h) run(projects.some((p) => p.id === h) ? "project:" + h : h); });

async function boot() {
  let seen = false;
  try { seen = sessionStorage.getItem("seen") === "1"; sessionStorage.setItem("seen", "1"); } catch { /* no storage */ }
  if (seen || calm || location.hash || navigator.webdriver && !location.search.includes("boot")) return;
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
await document.fonts.load('12px "Okna Sans"').catch(() => {});
icons();
tray();
await boot();
hello();
window.cebularz = { run, wm, ctx };
