// Opens every window and program in Chromium, on a desktop and on a phone, in both languages.
// An error on the page, a missing file, a window outside the screen or text that is cut off fails the test.
// SHOTS=folder saves a picture of every window. CHROME=path uses another browser.
// node tests/browser.mjs lock room: only these windows, phone or desktop, en or pl: only there. The other parts have names too: screens, forty, start.
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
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
const url = `http://127.0.0.1:${server.address().port}/`, errors = { list: [], push(x) { this.list.push(x); console.error("ERROR", x); } }, shots = process.env.SHOTS, args = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
const PAPERS = ["home", "projects", "programs", "hackathons", "photos", "book", "about", "contact"];
const DEVICES = { desktop: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
const PARTS = ["screens", "forty", "start"], chosen = (all) => (all.some((x) => args.includes(x)) ? all.filter((x) => args.includes(x)) : all);
const languages = chosen(["en", "pl"]).map((x) => ({ en: "en-US", pl: "pl-PL" })[x]), devices = chosen(Object.keys(DEVICES)).map((x) => [x, DEVICES[x]]), only = args.filter((x) => !(x in DEVICES) && x !== "en" && x !== "pl");
const part = (name) => !args.length || only.includes(name), windows = !only.length || only.some((x) => !PARTS.includes(x));
/** Runs in the page: the name and the buttons of the project in front that lie below the edge of its window. A phone scrolls to the buttons. */
const below = () => { const w = cebularz.wm.active, edge = w.body.getBoundingClientRect().bottom; return [...w.node.querySelectorAll(cebularz.wm.small ? "h2" : "h2, .row .btn")].filter((n) => n.getBoundingClientRect().bottom > edge).map((n) => n.textContent); };
/** Runs in the page: the photo of the 3D model has the words "3D model: planned, not built yet" at 120 to 500 and 618 to 664 of its 1200 x 675 pixels. They are whole wherever it is shown. */
const labels = () => [...document.querySelectorAll('img[src$="ddds-box.webp"]')].filter((n) => n.offsetWidth).flatMap((n) => {
  const look = getComputedStyle(n), [x, y] = look.objectPosition.split(" ").map((v) => parseFloat(v) / 100), w = n.offsetWidth, h = n.offsetHeight;
  const k = Math[look.objectFit === "cover" ? "max" : "min"](w / 1200, h / 675), left = (1200 * k - w) * x, top = (675 * k - h) * y;
  return 120 * k < left || 500 * k > left + w || 618 * k < top || 664 * k > top + h ? [`the label of the 3D model is cut: ${w} x ${h}`] : [];
});
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"], executablePath: process.env.CHROME || undefined });
if (windows) for (const [name, options] of devices) {
  for (const locale of languages) {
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
    const list = [...new Set([...PAPERS, ...ids, "project:ddds", "photo:ddds-exploded"])].filter((x) => !only.length || only.includes(x));
    for (const app of list) {
      window = app;
      await page.evaluate((a) => { cebularz.wm.closeAll(); return Promise.resolve(cebularz.run(a)).then(() => 0); }, app); // programs are fetched when they are opened
      await page.waitForTimeout(app.includes(":") ? 80 : 400);
      const state = await page.evaluate(() => {
        const w = cebularz.wm.active?.node, r = w?.getBoundingClientRect();
        // buttons, labels and status lines must show all of their text
        const cut = w ? [...w.querySelectorAll(".btn, .status span, .check, .tree button, header span, h1, h2, h3, .card b, .line b, .caption")].filter((n) => n.offsetParent && n.textContent && (n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 4)).map((n) => n.textContent) : [];
        return r && { box: [r.left, r.top, r.right, innerWidth].map(Math.round), cut };
      });
      if (!state) { bad("did not open"); continue; }
      if (state.box[0] < -1 || state.box[1] < -1 || state.box[2] > state.box[3] + 1) bad(`leaves the screen ${state.box}`);
      if (state.cut.length) bad(`text is cut: ${state.cut.join(" | ")}`);
      const low = app.startsWith("project:") ? await page.evaluate(below) : [];
      if (low.length) bad(`below the edge of the window: ${low.join(" | ")}`);
      for (const x of await page.evaluate(labels)) bad(x);
      if (programs[app]) await programs[app](page, { name, language }).catch((e) => bad(e.message));
      if (shots) await page.screenshot({ path: join(shots, `${name}_${language}_${app.replace(/\W/g, "_")}.png`) });
    }
    if (!only.length) {
      window = "captions";
      const long = await page.evaluate(async () => { // every film: the sentence under it has two lines
        cebularz.wm.closeAll();
        cebularz.run("home");
        const win = cebularz.wm.wins.find((w) => w.id === "player"), out = [];
        for (const c of cebularz.ctx.clips) { win.load(c.id); await new Promise((r) => setTimeout(r, 15)); const n = win.node.querySelector(".caption"); if (n.scrollHeight > n.clientHeight + 1) out.push(c.id); const b = win.node.querySelector(".under .btn"); if (b.hidden && b.offsetParent) out.push(c.id + " has a button that goes nowhere"); }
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
if (part("screens")) { // the first view on many screens: nothing is cut, nothing lies outside
  for (const [width, height, deviceScaleFactor, touch] of [[960, 500, 1, false], [1366, 650, 1, false], [1440, 790, 2, false], [1920, 970, 1, false], [2560, 1300, 1, false], [768, 1024, 2, true], [1024, 700, 2, true], [360, 640, 3, true], [412, 860, 2.6, true]].filter((x) => devices.some(([name]) => (name === "phone") === x[3]))) {
    for (const locale of languages) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, isMobile: touch, hasTouch: touch, locale }), page = await context.newPage(), here = `${width} x ${height} ${locale}`;
      await page.goto(url);
      await page.waitForFunction(() => window.cebularz);
      await page.waitForTimeout(500);
      const wrong = await page.evaluate(() => {
        const out = [], box = (n) => n.getBoundingClientRect(), shown = cebularz.wm.wins.map((w) => box(w.node)), page = document.querySelector(".oleh");
        for (const r of shown) if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push("a window leaves the screen");
        shown.forEach((a, i) => shown.slice(i + 1).forEach((b) => { if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push("two windows overlap"); }));
        const note = document.querySelector(".balloon")?.getBoundingClientRect(), film = box(document.querySelector("video"));
        if (!note) out.push("no yellow hint"); else if (note.bottom > film.bottom) out.push("the yellow hint covers the buttons or the sentence under the film");
        const line = parseFloat(getComputedStyle(document.querySelector(".typed")).lineHeight), free = page.clientHeight - document.querySelector(".typed").offsetTop + page.offsetTop;
        if (free < 5 * line) out.push(`no room for five lines: ${free} of ${5 * line}`);
        for (const l of cebularz.ctx.t("pages").flat()) { const s = document.createElement("span"); s.textContent = "> " + l; document.querySelector(".typed").append(s); if (s.offsetWidth > page.clientWidth - 18) out.push("too long: " + l); s.remove(); }
        const icons = [...document.querySelectorAll(".shortcut")].map(box).filter((r) => r.top < innerHeight - 60);
        if (icons.length < 8) out.push(`only ${icons.length} icons`);
        return out;
      });
      const rows = await page.evaluate(() => { // both lists, every row
        const out = [];
        for (const id of ["bcm", "spectacles", "model"]) { cebularz.ctx.player()?.win.load(id); for (const n of document.querySelectorAll(".rows span, .rows b")) if (n.scrollWidth > n.clientWidth + 1) out.push("cut: " + n.textContent); }
        const status = cebularz.wm.wins.find((w) => w.id === "photo")?.status.lastChild; // the 3D model: the words that it is only planned have to be there
        if (status && (status.scrollWidth > status.clientWidth + 1 || !/planned|w planach/.test(status.textContent))) out.push("status of the photo: " + status.textContent);
        if (document.querySelector("button.shot > img")?.src.endsWith("ddds-box.webp") === false) out.push("another photo stands beside the film of the 3D model");
        return out;
      });
      for (const x of [...wrong, ...rows, ...await page.evaluate(labels)]) errors.push(`${here}: ${x}`);
      if (shots) await page.screenshot({ path: join(shots, `first_${width}_${locale.slice(0, 2)}.png`) });
      await context.close();
    }
  }
  console.log("first view on every screen");
}
if (part("forty")) { // forty projects: the main ones first, nothing is cut, and a picture is fetched only when its place comes into view
  const real = JSON.parse(readFileSync(join(root, "data/projects.json"), "utf8")), many = [...real], groups = ["robots", "vision", "signals", "power", "security", "games", "design"];
  for (let i = 0; many.length < 40; i++) { const p = real[6 + i % (real.length - 6)]; many.push({ ...p, main: undefined, id: `copy-${i}-${p.id}`, repo: `copy-${i}-${p.repo}`, group: groups[i % 7] }); }
  for (const [name, options] of devices) for (const locale of languages) {
    const context = await browser.newContext({ ...options, locale }), page = await context.newPage(), here = `40 projects, ${name} ${locale}`, pictures = new Set(), films = new Set();
    page.on("pageerror", (e) => errors.push(`${here}: ${e.message}`));
    await context.route(/^https:/, (r) => r.abort());
    await page.route("**/data/projects.json", (r) => r.fulfill({ json: many }));
    await page.route("**/assets/projects/*", (r) => {
      const file = r.request().url().split("/").at(-1);
      (file.endsWith("mp4") ? films : pictures).add(file);
      return r.fulfill({ path: join(root, "assets/projects", file.replace(/^copy-\d+-/, "")), contentType: TYPES[extname(file)] });
    });
    await page.goto(url);
    await page.waitForFunction(() => window.cebularz);
    if (pictures.size) errors.push(`${here}: the first view loads small pictures`);
    await page.evaluate(() => { cebularz.wm.closeAll(); return cebularz.run("projects").then(() => 0); });
    await page.waitForTimeout(700);
    const first = pictures.size, state = await page.evaluate(() => {
      const list = document.querySelector(".finder .list"), box = (n) => n.getBoundingClientRect(), view = box(list), items = [...list.querySelectorAll(".card, .line")], small = innerWidth < 700;
      return { items: items.length, cards: items.slice(0, 6).filter((n) => n.matches(".card") && box(n).bottom <= view.bottom).length, wide: list.scrollWidth - list.clientWidth, low: Math.round(Math.min(...items.map((n) => box(n).height))), small,
        seen: items.filter((n) => box(n).top < view.bottom + 70).length, cut: [...document.querySelectorAll(".finder h3 span, .finder .tree button, .finder b")].filter((n) => n.offsetParent && n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent) };
    });
    if (state.items !== 40) errors.push(`${here}: ${state.items} in the window`);
    if (state.cards !== 6) errors.push(`${here}: only ${state.cards} main projects are in view at once`);
    if (state.wide > 0) errors.push(`${here}: wider than the window by ${state.wide}`);
    if (state.small && state.low < 44) errors.push(`${here}: a row of ${state.low} pixels is too low for a thumb`);
    if (state.cut.length) errors.push(`${here}: cut: ${state.cut.join(" | ")}`);
    if (first > state.seen || first < 6) errors.push(`${here}: ${first} pictures loaded, ${state.seen} in view`);
    if (shots) await page.screenshot({ path: join(shots, `forty_${name}_${locale.slice(0, 2)}.png`) });
    for (let k = 0; k < 60; k++) if (await page.evaluate(() => { const l = document.querySelector(".finder .list"), y = l.scrollTop; l.scrollTop += l.clientHeight * .7; return l.scrollTop === y; })) break; else await page.waitForTimeout(60);
    await page.waitForTimeout(300);
    if (pictures.size !== 40) errors.push(`${here}: ${pictures.size} pictures after scrolling to the end`);
    if (films.size > 6) errors.push(`${here}: ${films.size} films`);
    if (shots) await page.screenshot({ path: join(shots, `forty_end_${name}_${locale.slice(0, 2)}.png`) });
    if (name === "desktop") { // a laptop that shows everything 1.25 times larger has the lowest desktop, the buttons of every project are in view there too
      await page.setViewportSize({ width: 960, height: 456 });
      for (const p of real) {
        const low = await page.evaluate((id) => { cebularz.wm.closeAll(); return cebularz.run("project:" + id).then(() => 0); }, p.id).then(() => page.evaluate(below));
        if (low.length) errors.push(`${here}, low screen: ${p.id}: ${low.join(" | ")}`);
      }
    }
    console.log(here, `${first} pictures at first, ${pictures.size} after scrolling to the end, ${films.size} films`);
    await context.close();
  }
}
if (part("start")) { // the size changes while the list of projects is still on its way, as on a phone that hides its address bar
  for (const [device, from, to] of [["phone", [390, 660], [390, 780]], ["phone", [780, 390], [390, 780]], ["desktop", [900, 600], [1280, 720]]]) {
    const size = ([width, height]) => ({ width, height }), page = await (await browser.newContext({ ...DEVICES[device], viewport: size(from) })).newPage(), here = `slow list, ${from} to ${to}`;
    page.on("pageerror", (e) => errors.push(`${here}: ${e.message}`));
    let send;
    const late = new Promise((r) => { send = r; });
    await page.route("**/data/projects.json", async (r) => { await late; await r.continue(); });
    await page.goto(url, { waitUntil: "commit" });
    await page.waitForFunction(() => document.documentElement.classList.contains("js"));
    await page.setViewportSize(size(to));
    await page.waitForTimeout(200);
    send();
    await page.waitForFunction(() => window.cebularz, null, { timeout: 8000 }).catch(() => errors.push(`${here}: the page did not start`));
    const wrong = await page.evaluate(() => {
      const box = (n) => n.getBoundingClientRect(), all = cebularz.wm.wins.map((w) => box(w.node)), right = Math.max(...all.map((r) => r.right)), icons = document.querySelectorAll(".shortcut").length;
      return all.length < 2 || icons < 10 || Math.abs(right - innerWidth) > 12 || all.some((r) => r.bottom > innerHeight + 1) ? `${all.length} windows up to ${Math.round(right)} of ${innerWidth}, ${icons} icons` : "";
    }).catch((e) => e.message);
    if (wrong) errors.push(`${here}: ${wrong}`);
    await page.context().close();
  }
}
if (part("start")) { // a damaged address still opens the desktop
  const page = await (await browser.newContext(DEVICES.desktop)).newPage();
  page.on("pageerror", (e) => errors.push(`damaged address: ${e.message}`));
  await page.goto(url + "#%E0%A4%A");
  await page.waitForFunction(() => window.cebularz?.wm.wins.length === 4, null, { timeout: 8000 }).catch(() => errors.push("damaged address: no desktop"));
}
if (part("start")) for (const [width, height] of [[1280, 720], [600, 700]]) { // Escape skips the start-up text and closes nothing behind it
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage(), here = `Escape during the start-up text, ${width} x ${height}`;
  page.on("pageerror", (e) => errors.push(`${here}: ${e.message}`));
  await page.addInitScript(() => new MutationObserver((_, me) => { // pressed inside the page as soon as the first film lies behind the text, a slow computer is not too late
    if (!document.querySelector("#boot") || !document.querySelector("#desk video")) return;
    me.disconnect();
    window.before = document.querySelectorAll(".win").length;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  }).observe(document, { childList: true, subtree: true }));
  await page.goto(url + "?boot");
  await page.waitForFunction(() => window.cebularz, null, { timeout: 8000 }).catch(() => errors.push(`${here}: the page did not start`));
  const [before, after, text] = await page.evaluate(() => [window.before, document.querySelectorAll(".win").length, document.querySelectorAll("#boot").length]);
  if (!before || before !== after || text) errors.push(`${here}: ${before} windows before, ${after} after, ${text} texts left`);
  await page.context().close();
}
if (part("start")) for (const [width, height, options] of [[1280, 720, DEVICES.desktop], [390, 780, DEVICES.phone], [780, 390, DEVICES.phone]]) for (const locale of languages) { // the start menu is on the screen from its first to its last entry, also on a phone on its side
  const page = await (await browser.newContext({ ...options, viewport: { width, height }, locale })).newPage(), here = `start menu, ${width} x ${height} ${locale}`;
  await page.goto(url);
  await page.waitForFunction(() => window.cebularz);
  await page.locator("#start").click();
  const [top, bottom, ...lines] = await page.evaluate(() => { const r = document.querySelector(".startmenu").getBoundingClientRect(); return [r.top, r.bottom, ...[...document.querySelectorAll(".startmenu li.line")].map((n) => n.offsetHeight)]; });
  if (top < 0 || bottom > height) errors.push(`${here}: from ${top} to ${bottom}`);
  if (lines.length !== 2 || Math.max(...lines) > 4) errors.push(`${here}: the two separators are ${lines} pixels high`);
  if (shots) await page.screenshot({ path: join(shots, `start_${width}_${locale.slice(0, 2)}.png`) });
  await page.context().close();
}
if (part("start")) for (const [name, options] of devices) { // without JavaScript there is a plain list, and it can be scrolled to its end
  const page = await (await browser.newContext({ ...options, javaScriptEnabled: false })).newPage();
  await page.goto(url);
  await page.mouse.move(200, 300);
  let y = 0, end = 1e9;
  for (let i = 0; i < 30 && y < end - 2; i++) { await page.mouse.wheel(0, 1000); await page.waitForTimeout(50); [y, end] = await page.evaluate(() => [scrollY + innerHeight, document.documentElement.scrollHeight]); }
  if (y < end - 2 || end < 2 * options.viewport.height) errors.push(`no JavaScript, ${name}: the list of ${end} pixels stops at ${y}`);
  if (shots) await page.screenshot({ path: join(shots, `plain_${name}.png`) });
  await page.context().close();
}
if (part("start")) { // whoever does not want movement gets a page that stands still
  const page = await (await browser.newContext({ ...DEVICES.desktop, reducedMotion: "reduce" })).newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.cebularz);
  await page.waitForTimeout(600);
  const still = await page.evaluate(() => [document.querySelector("video").paused, document.querySelectorAll(".typed p").length]);
  if (still.join() !== "true,5") errors.push(`reduced motion: ${still}`);
  await page.evaluate(() => cebularz.run("projects").then(() => 0));
  await page.waitForTimeout(700);
  if (await page.locator(".finder video").count()) errors.push("reduced motion: films in the window of the projects");
}
await browser.close();
server.close();
if (errors.list.length) { console.error(errors.list.length, "errors"); process.exit(1); }
console.log("no errors");
