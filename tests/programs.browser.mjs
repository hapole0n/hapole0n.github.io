// What a visitor does in every program. The keys are the names of the programs, browser.mjs calls them after the window is open.
import assert from "node:assert/strict";

const state = (page) => page.evaluate(() => cebularz.wm.active.test.state());

export const programs = {
  async hackathons(page) {
    await page.locator(".hacks .rows button[data-id=alien]").click();
    assert.equal(await page.evaluate(() => cebularz.wm.active.test.now()), "alien");
    await page.waitForFunction(() => document.querySelector(".detail .view img").naturalWidth > 500);
  },
  async "project:ddds"(page, { name, language }) {
    const window = page.locator(".win.active"), captions = await window.locator("figcaption").allTextContents();
    assert.equal(captions.length, 2);
    for (const c of captions) assert.match(c, language === "pl" ? /punkt nasłuchowy, w planach, jeszcze nie zbudowany/ : /3D model, planned, not built yet/);
    assert.match(await window.textContent(), /Kateryna Zinchuk.*Ihor Paukov/s);
    const links = () => page.locator('.win.active a[href="https://github.com/hapole0n/ddds"]').count(), known = await page.evaluate(() => cebularz.ctx.projects.some((p) => p.repo === "ddds"));
    assert.equal(await links(), known ? 1 : 0);
    if (!known) { // one entry in data/projects.json switches the link on
      await page.evaluate(() => {
        const p = { id: "ddds", repo: "ddds", name: "DDDS", icon: "radar", themes: ["product"], date: "06.2026", app: null, clip: null, banner: "assets/photos/ddds-post.webp", en: { line: "-", text: "-", facts: [] }, pl: { line: "-", text: "-", facts: [] } };
        cebularz.wm.closeAll();
        cebularz.ctx.projects.push(p);
        cebularz.run("project:ddds");
      });
      assert.equal(await links(), 1);
      assert.equal(await page.locator(".win.active figcaption").count(), 2);
      await page.evaluate(() => { cebularz.wm.closeAll(); cebularz.ctx.projects.pop(); cebularz.run("project:ddds"); });
    }
    await page.locator(".win.active figure button").nth(1).click(); // the exploded view opens large, its words can be read
    await page.waitForFunction(() => document.querySelector(".photos.large .pic img")?.getBoundingClientRect().width >= 755);
    if (name === "phone") { // and what does not fit can be reached
      const far = await page.evaluate(() => { const v = document.querySelector(".photos.large .view"); v.scrollLeft = 1e5; return v.scrollLeft > 200; });
      assert.ok(far, "the large picture cannot be scrolled");
    }
    await page.locator(".photos .row .btn").nth(2).click(); // back to the usual size
    assert.ok(await page.evaluate(() => { const p = document.querySelector(".photos .pic img").getBoundingClientRect(), v = document.querySelector(".photos .view").getBoundingClientRect(); return p.width <= v.width && p.height <= v.height; }), "the picture is larger than its window");
    await page.evaluate(() => { cebularz.wm.closeAll(); cebularz.run("project:ddds"); });
  },
  async bcm(page) {
    await page.locator(".spot").nth(0).click(); // turn signals
    await page.waitForFunction(() => cebularz.wm.active.test.state().lit.includes("L2"));
    await page.locator(".spot").nth(5).click(); // the switch of L2
    await page.waitForFunction(() => cebularz.wm.active.test.state().lit.includes("L1") && cebularz.wm.active.test.state().lamps[1] === 2);
    const s = await state(page);
    assert.deepEqual([s.lit.includes("L2"), s.lamps[1], ...s.scope], [false, 2, 1, 2]); // the oscilloscope has the same bytes
    assert.match(s.text, /L2/);
  },
  async lock(page) {
    await page.locator(".lock .field").fill("00");
    await page.locator(".lock form .btn").nth(0).click();
    assert.equal((await state(page)).level, 0);
    for (let level = 0; level < 4; level++) { // read the bits as a visitor does, with taps
      const taps = await page.evaluate(() => [...document.querySelectorAll(".lock button.bit")].length);
      assert.ok(taps >= 8);
      if (level === 3) break;
      const L = await page.evaluate((k) => cebularz.wm.active.test.lock()[k], level);
      await page.locator(".lock button.bit").first().click();
      await page.locator(".lock .field").fill(L.key.toString(16).padStart(2, "0"));
      await page.keyboard.press("Enter");
      assert.equal((await state(page)).level, level + 1);
    }
    await page.locator(".lock form .btn").nth(2).click(); // solve it for me
    await page.waitForFunction(() => cebularz.wm.active.test.state().over, null, { timeout: 15000 });
  },
  async ear(page) {
    await page.evaluate(() => cebularz.wm.active.test.set(12));
    await page.waitForFunction(() => cebularz.wm.active.test.state().alarm, null, { timeout: 15000 });
    await page.locator(".ear .check").nth(0).click(); // the drone is gone
    await page.waitForFunction(() => !cebularz.wm.active.test.state().alarm, null, { timeout: 15000 });
    await page.locator(".ear .btn").click(); // Chromium has a microphone for tests that beeps
    await page.waitForFunction(() => cebularz.wm.active.test.state().mic);
    await page.waitForTimeout(300);
    await page.locator(".ear .btn").click();
    assert.equal((await state(page)).mic, false);
    await page.locator(".ear .check").nth(0).click();
    await page.waitForFunction(() => cebularz.wm.active.test.state().alarm, null, { timeout: 15000 });
  },
  async room(page) {
    await page.locator(".room .field").fill("#00ff00");
    await page.keyboard.press("Enter");
    const s = await state(page);
    assert.ok(s.light[1] > 100 && s.light[0] === 0, JSON.stringify(s));
    assert.match(s.last, /#00ff00/);
    await page.waitForFunction(() => { const c = document.querySelector(".room canvas"), d = c.getContext("2d").getImageData(196, 60, 1, 1).data; return d[1] > d[0] + 50; }); // the shade is green
    await page.locator(".chips .btn").nth(8).click();
    assert.equal((await state(page)).jobs, 1);
  },
  async paint(page) {
    const at = (x, y) => page.evaluate(([a, b]) => cebularz.wm.active.test.at(a, b), [x, y]);
    const box = await page.locator(".paint .screen canvas").boundingBox(), k = box.width / 200, spot = (x, y) => [box.x + (x + .5) * k, box.y + (y + .5) * k];
    await page.mouse.click(...spot(86, 98)); // the body becomes brown
    assert.equal(await at(86, 98), 13);
    await page.locator(".toolbtn").nth(4).click();
    await page.mouse.move(...spot(20, 60)); await page.mouse.down(); await page.mouse.move(...spot(60, 40), { steps: 4 }); await page.mouse.up();
    assert.deepEqual([await at(20, 50), await at(60, 50), await at(40, 60)], [13, 13, 13]);
    await page.keyboard.press("Control+z");
    assert.equal(await at(20, 50), 14);
    const file = page.waitForEvent("download");
    await page.locator(".win.active .menu button").nth(3).click();
    assert.equal((await file).suggestedFilename(), "capybara.png");
    for (const [colour, x, y] of [[27, 142, 46], [17, 26, 24], [10, 10, 120], [24, 100, 10], [8, 10, 90], [27, 165, 95], [4, 151, 27]]) { await page.locator(".toolbtn").nth(2).click(); await page.locator(".swatches button").nth(colour).click(); await page.mouse.click(...spot(x, y)); }
  },
  async guestbook(page) {
    assert.match(await page.locator(".guests .open").textContent(), /public/); // an entry is visible to everybody at once, the window has to say so
    await page.waitForFunction(() => /GitHub/.test(cebularz.wm.active.test.state().text)); // the test has no network, the window says so
    const labels = [{ name: "guestbook" }, { name: "approved" }], answer = [{ labels, user: { login: "capybara" }, created_at: "2026-12-26T08:00:00Z", body: "### Message\n\nWarm water, good page. <img src=x onerror=window.bad=1><b>5 oranges</b>\n\n### Town\n\nWrocław" },
      { labels: labels.slice(0, 1), user: { login: "spam" }, created_at: "2026-12-26T09:00:00Z", body: "### Message\n\nbuy" }];
    const api = /^https:\/\/api\.github\.com/;
    await page.context().route(api, (r) => r.fulfill({ json: answer }));
    await page.evaluate(() => cebularz.wm.active.test.forget());
    const s = await state(page);
    assert.equal(s.items, 1);
    assert.match(s.text, /<b>5 oranges<\/b>/); // text, not HTML
    assert.ok(!s.text.includes("buy") && !(await page.evaluate(() => window.bad)));
    await page.context().unroute(api);
  },
  async aes(page) {
    await page.waitForFunction(() => cebularz.wm.active.test.state().n > 20);
  },
  async motor(page) {
    assert.ok(await state(page));
  },
};
