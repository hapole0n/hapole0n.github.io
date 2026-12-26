// Opens every window and program in Chromium, on a desktop and on a phone, in both languages. Any error on the page fails the test.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const server = createServer((q, r) => {
  const path = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "")), file = path.endsWith("/") ? path + "index.html" : path;
  if (!existsSync(file) || statSync(file).isDirectory()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  createReadStream(file).pipe(r);
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`, errors = [];
const APPS = ["welcome", "projects", "hackathons", "photos", "contact", "about", "arm", "aes", "radar", "motor", "player"];
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"], executablePath: process.env.CHROME || undefined });
for (const [name, options] of [["desktop", { viewport: { width: 1280, height: 720 } }], ["phone", { viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
  for (const language of ["en-US", "pl-PL"]) {
    const page = await (await browser.newContext({ ...options, locale: language })).newPage();
    page.on("pageerror", (e) => errors.push(`${name} ${language}: ${e.message}`));
    page.on("response", (r) => { if (r.url().startsWith(url) && r.status() >= 400) errors.push(`${name}: ${r.status()} ${r.url()}`); });
    await page.goto(url);
    await page.waitForFunction(() => window.cebularz);
    const ids = await page.evaluate(() => cebularz.ctx.projects.map((p) => "project:" + p.id));
    for (const app of [...APPS, ...ids]) {
      await page.evaluate((a) => { cebularz.wm.closeAll(); cebularz.run(a); }, app);
      await page.waitForTimeout(app.includes(":") ? 60 : 350);
      const box = await page.evaluate(() => { const w = cebularz.wm.active?.node, r = w?.getBoundingClientRect(); return r && [r.left, r.top, r.right, window.innerWidth]; });
      if (!box) errors.push(`${name} ${language}: ${app} did not open`);
      else if (box[0] < -1 || box[1] < -1 || box[2] > box[3] + 1) errors.push(`${name} ${language}: ${app} leaves the screen ${box.map(Math.round)}`);
    }
    console.log(name, language, APPS.length + ids.length, "windows");
    await page.close();
  }
}
await browser.close();
server.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
