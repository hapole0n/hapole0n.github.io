// How long the first visit takes on a phone: 390 x 780, a processor four times slower, 1.6 Mbit/s and 150 ms to the server.
// node tests/speed.mjs [rounds] [another folder with an older version ...]  The versions take turns, the middle value of every column counts.
// paint: the first thing is visible, desktop: shortcuts and windows, film: it runs, all in ms. before: KB until the desktop, KB: of the whole first view.
// "start-up text" is the first visit as a person sees it, "without" is every later one.
import { execFileSync } from "node:child_process";
import { createHash, X509Certificate } from "node:crypto";
import { createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createSecureServer } from "node:http2";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const ZIP = /html|javascript|css|json/, [rounds = "5", ...others] = process.argv.slice(2), folders = [...others.map((x) => resolve(x)), fileURLToPath(new URL("..", import.meta.url))];

// a certificate for this one run, only this browser accepts it
const folder = mkdtempSync(join(tmpdir(), "speed-")), pem = (name) => join(folder, name);
execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "2", "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost", "-keyout", pem("key"), "-out", pem("cert")], { stdio: "ignore" });
const key = readFileSync(pem("key")), cert = readFileSync(pem("cert")), pin = createHash("sha256").update(new X509Certificate(cert).publicKey.export({ type: "spki", format: "der" })).digest("base64");
rmSync(folder, { recursive: true });

/** Like GitHub Pages: HTTP/2, text is compressed, films come in parts. */
function serve(root) {
  const packed = new Map();
  return createSecureServer({ key, cert }, (q, r) => {
    const path = join(root, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).replace(/^(\.\.[/\\])+/, "")), file = path.endsWith("/") ? path + "index.html" : path;
    if (!existsSync(file) || statSync(file).isDirectory()) { r.writeHead(404).end(); return; }
    const type = TYPES[extname(file)] || "application/octet-stream";
    if (ZIP.test(type)) {
      if (!packed.has(file)) packed.set(file, gzipSync(readFileSync(file)));
      const body = packed.get(file);
      r.writeHead(200, { "content-type": type, "content-encoding": "gzip", "content-length": body.length }).end(body);
      return;
    }
    const size = statSync(file).size, part = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ""), [from, to] = part ? [+part[1], part[2] ? +part[2] : size - 1] : [0, size - 1];
    r.writeHead(part ? 206 : 200, { "content-type": type, "accept-ranges": "bytes", "content-length": to - from + 1, ...(part ? { "content-range": `bytes ${from}-${to}/${size}` } : {}) });
    createReadStream(file, { start: from, end: to }).pipe(r);
  }).listen(0);
}

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", `--ignore-certificate-errors-spki-list=${pin}`], executablePath: process.env.CHROME || undefined });
async function visit(url) {
  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: "en-US", ignoreHTTPSErrors: true }), page = await context.newPage(), cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const open = new Map(), bytes = () => done + [...open.values()].reduce((a, b) => a + b, 0); // a film is never finished, its parts count as they come
  let done = 0, before = 0, requests = 0;
  cdp.on("Network.dataReceived", (e) => open.set(e.requestId, (open.get(e.requestId) || 0) + e.dataLength));
  cdp.on("Network.loadingFinished", (e) => { open.delete(e.requestId); done += e.encodedDataLength; });
  cdp.on("Network.requestWillBeSent", () => { requests++; });
  await page.addInitScript(() => {
    const look = () => {
      const free = !document.querySelector("#boot");
      if (!window.t1 && free && document.querySelector("#icons .shortcut") && document.querySelector(".win")) window.t1 = performance.now();
      if (window.t1 && free && document.querySelector("video")?.currentTime > .05) { window.t2 = performance.now(); return; }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForFunction(() => window.t1, null, { timeout: 60000 });
  before = bytes();
  await page.waitForFunction(() => window.t2, null, { timeout: 60000 });
  const [paint, desk, film] = await page.evaluate(() => [performance.getEntriesByName("first-contentful-paint")[0]?.startTime || 0, window.t1, window.t2]);
  for (let last = -1, n = 0; last !== bytes() && n < 20; n++) { last = bytes(); await page.waitForTimeout(800); }
  await context.close();
  return { paint, desktop: desk, film, before: before / 1024, KB: bytes() / 1024, requests };
}
const servers = folders.map(serve), runs = {}, middle = (list) => Math.round(list.sort((a, b) => a - b)[Math.floor(list.length / 2)]);
for (let n = 0; n < +rounds; n++) for (const [i, server] of servers.entries()) for (const [mode, query] of [["start-up text", "?boot"], ["without", ""]]) (runs[`${folders[i].replace(/\/$/, "").split("/").at(-1)}, ${mode}`] ??= []).push(await visit(`https://localhost:${server.address().port}/${query}`));
console.table(Object.fromEntries(Object.entries(runs).map(([name, list]) => [name, Object.fromEntries(Object.keys(list[0]).map((k) => [k, middle(list.map((r) => r[k]))]))])));
await browser.close();
servers.forEach((s) => s.close());
