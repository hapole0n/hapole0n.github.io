// Opens every window and program in Chromium, on a desktop and on a phone, in both languages.
// An error on the page, a missing file, a window outside the screen or text that is cut off fails the test.
// SHOTS=folder saves a picture of every window. CHROME=path uses another browser. node tests/browser.mjs lock room: only these windows.
import { createReadStream, existsSync, mkdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { programs } from "./programs.browser.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const server = createServer((q, r) => {
  const path = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "")), file = path.endsWith("/") ? path + "index.html" : path;
  if (!existsSync(file) || statSync(file).isDirectory()) { r.writeHead(404).end(); return; }
  const size = statSync(file).size, part = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ""), type = TYPES[extname(file)] || "application/octet-stream"; // films ask for parts of a file
  const [from, to] = part ? [+part[1], part[2] ? +part[2] : size - 1] : [0, size - 1];
  r.writeHead(part ? 206 : 200, { "content-type": type, "accept-ranges": "bytes", "content-length": to - from + 1, ...(part ? { "content-range": `bytes ${from}-${to}/${size}` } : {}) });
  createReadStream(file, { start: from, end: to }).pipe(r);
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`, errors = [], shots = process.env.SHOTS, only = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const PAPERS = ["home", "projects", "programs", "hackathons", "photos", "book", "about", "contact"];
const DEVICES = { desktop: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"], executablePath: process.env.CHROME || undefined });
for (const [name, options] of Object.entries(DEVICES)) {
  for (const locale of ["en-US", "pl-PL"]) {
    const language = locale.slice(0, 2), here = `${name} ${language}`, context = await browser.newContext({ ...options, locale }), page = await context.newPage();
    let window = "start";
    const bad = (text) => errors.push(`${here} ${window}: ${text}`);
    page.on("pageerror", (e) => bad(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !m.location().url.startsWith("https://")) bad(m.text()); });
    page.on("response", (r) => { if (r.url().startsWith(url) && r.status() >= 400) bad(`${r.status()} ${r.url()}`); });
    await context.route(/^https:/, (r) => r.abort()); // the test does not need the network
    let bytes = 0;
    page.on("response", (r) => { bytes += +(r.headers()["content-length"] || 0); });
    const before = Date.now();
    await page.goto(url);
    await page.waitForFunction(() => window.cebularz && document.querySelector("video")?.currentTime > .2, null, { timeout: 15000 }).catch(() => bad("the first film does not play"));
    if (bytes > 2e6) bad(`first view: ${bytes} bytes`);
    console.log(here, `the first film plays after ${Date.now() - before} ms, ${Math.round(bytes / 1024)} KB`);
    const ids = await page.evaluate(() => [...cebularz.ctx.programs.map((p) => p[0]), ...cebularz.ctx.projects.slice(0, 40).map((p) => "project:" + p.id), ...cebularz.ctx.hackathons.map((h) => "hackathon:" + h.id)]);
    const list = [...PAPERS, ...ids].filter((x) => !only.length || only.includes(x));
    for (const app of list) {
      window = app;
      await page.evaluate((a) => { cebularz.wm.closeAll(); cebularz.run(a); }, app);
      await page.waitForTimeout(app.includes(":") ? 80 : 400);
      const state = await page.evaluate(() => {
        const w = cebularz.wm.active?.node, r = w?.getBoundingClientRect();
        // buttons, labels and status lines must show all of their text
        const cut = w ? [...w.querySelectorAll(".btn, .status span, .check, header span, h1, h2, .caption")].filter((n) => n.offsetParent && n.textContent && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 4)).map((n) => n.textContent) : [];
        return r && { box: [r.left, r.top, r.right, innerWidth].map(Math.round), cut };
      });
      if (!state) { bad("did not open"); continue; }
      if (state.box[0] < -1 || state.box[1] < -1 || state.box[2] > state.box[3] + 1) bad(`leaves the screen ${state.box}`);
      if (state.cut.length) bad(`text is cut: ${state.cut.join(" | ")}`);
      if (programs[app]) await programs[app](page, { name, language }).catch((e) => bad(e.message));
      if (shots) await page.screenshot({ path: join(shots, `${name}_${language}_${app.replace(/\W/g, "_")}.png`) });
    }
    if (!only.length) {
      window = "captions";
      const long = await page.evaluate(async () => { // every film: the sentence under it has two lines
        cebularz.wm.closeAll();
        cebularz.run("home");
        const win = cebularz.wm.wins.find((w) => w.id === "player"), out = [];
        for (const c of cebularz.ctx.clips) { win.load(c.id); await new Promise((r) => setTimeout(r, 15)); const n = win.node.querySelector(".caption"); if (n.scrollHeight > n.clientHeight + 1) out.push(c.id); }
        return out;
      });
      if (long.length) bad(`too long: ${long.join(", ")}`);
      window = "keyboard";
      await page.evaluate(() => cebularz.wm.closeAll());
      await page.focus(".shortcut[data-id=about]");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Escape");
      const back = await page.evaluate(() => [cebularz.wm.wins.length, document.activeElement.dataset.id]);
      if (back.join() !== "0,about") bad(`Enter and Escape: ${back}`);
    }
    console.log(here, list.length, "windows");
    await context.close();
  }
}
{ // whoever does not want movement gets a page that stands still
  const page = await (await browser.newContext({ ...DEVICES.desktop, reducedMotion: "reduce" })).newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.cebularz);
  await page.waitForTimeout(600);
  const still = await page.evaluate(() => [document.querySelector("video").paused, document.querySelectorAll(".typed p").length]);
  if (still.join() !== "true,5") errors.push(`reduced motion: ${still}`);
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("no errors");
