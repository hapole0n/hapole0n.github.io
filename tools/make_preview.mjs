// The picture for links in messengers and the film for the README, taken from the real page.
// node tools/make_preview.mjs FOLDER writes FOLDER/preview.png and FOLDER/tour/0000.png ... (12 a second)
// node tools/make_preview.mjs FOLDER preview writes only the picture
// node tools/make_preview.mjs FOLDER projects writes FOLDER/projects.png, the window with the projects
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const out = process.argv[2] || "/tmp/preview", port = 8790 + Math.floor(Math.random() * 900), root = new URL("..", import.meta.url).pathname;
mkdirSync(`${out}/tour`, { recursive: true });
const server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
try {
  await new Promise((r) => setTimeout(r, 700));
  const only = process.argv[3], page = await (await browser.newContext({ viewport: only === "projects" ? { width: 960, height: 640 } : { width: 960, height: 504 }, deviceScaleFactor: 2, locale: "en-US" })).newPage();
  const begin = async () => { // the first view, its film has just started
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction(() => window.cebularz && document.querySelector("video")?.currentTime > .3);
    await page.evaluate(() => document.querySelector(".balloon")?.remove());
  };
  await begin();
  if (only === "projects") {
    await page.evaluate(() => { cebularz.wm.closeAll(); return cebularz.run("projects").then(() => 0); });
    await page.waitForFunction(() => document.querySelectorAll(".finder .card video.on").length === 6 && [...document.querySelectorAll(".finder img")].every((n) => n.complete));
    await page.locator(".win.active").screenshot({ path: `${out}/projects.png` });
  } else {
  await page.waitForFunction(() => document.querySelector("video").currentTime > 6.6 && document.querySelector(".typed").textContent.endsWith(cebularz.ctx.t("pages")[0].at(-1))); // the text is typed, the first film still runs
  await page.screenshot({ path: `${out}/preview.png` });
  if (only !== "preview") {
  await begin();
  await page.evaluate(() => { const c = document.createElement("img"); c.id = "hand"; c.src = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="19" shape-rendering="crispEdges"><path d="M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H7v2h1v2h1v2H6v-2H5v-2H4v-1H3v1H2v1H1v1H0z"/><path fill="#fff" d="M1 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H6v3h1v2h1v2H7v-2H6v-2H5v-2H4v1H3v1H2v1H1z"/></svg>'); Object.assign(c.style, { position: "absolute", left: "0", top: "0", zIndex: 9999, pointerEvents: "none" }); document.getElementById("root").append(c); });
  let frame = 0, x = 300, y = 380;
  const hand = (a, b) => page.evaluate(([p, q]) => { const s = document.getElementById("hand").style; s.left = p + "px"; s.top = q + "px"; }, [a, b]);
  const shoot = async (seconds) => { for (let i = 0; i < seconds * 12; i++) { const t = Date.now(); await page.screenshot({ path: `${out}/tour/${String(frame++).padStart(4, "0")}.png` }); await new Promise((r) => setTimeout(r, Math.max(0, 83 - (Date.now() - t)))); } };
  const go = async (a, b) => { for (let i = 1; i <= 7; i++) { await hand(x + (a - x) * i / 7, y + (b - y) * i / 7); await shoot(1 / 12); } x = a; y = b; };
  const press = async (selector, n = 0) => { const r = await page.locator(selector).nth(n).boundingBox(); await go(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.click(x, y); };
  await hand(x, y);
  await shoot(3);
  await press(".shortcut[data-id=bcm]");
  await shoot(.8);
  await press(".spot", 0); await shoot(1);
  await press(".spot", 5); await shoot(1.6);
  await page.evaluate(() => cebularz.wm.close(cebularz.wm.active));
  await press(".shortcut[data-id=ear]");
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1500)));
  await shoot(3.2);
  await page.evaluate(() => cebularz.wm.close(cebularz.wm.active));
  await press(".shortcut[data-id=hackathons]"); await shoot(1);
  await press(".hacks .rows button", 6); await shoot(1.4);
  await page.evaluate(() => cebularz.wm.close(cebularz.wm.active));
  await press(".shortcut[data-id=paint]"); await shoot(.5);
  const c = await page.locator(".paint .screen canvas").boundingBox(), k = c.width / 200;
  for (const [colour, a, b] of [[13, 86, 98], [27, 142, 46], [10, 40, 125]]) { await press(".swatches button", colour); await go(c.x + a * k, c.y + b * k); await page.mouse.click(x, y); await shoot(.4); }
  await shoot(1);
  console.log(frame, "frames");
  }
  }
} finally {
  await browser.close();
  server.kill();
}
