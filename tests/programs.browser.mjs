// What a visitor does in every program. The keys are the names of the programs, browser.mjs calls them after the window is open.
import assert from "node:assert/strict";

const state = (page) => page.evaluate(() => cebularz.wm.active.test.state());

export const programs = {
  async hackathons(page) {
    await page.locator(".hacks .rows button[data-id=alien]").click();
    assert.equal(await page.evaluate(() => cebularz.wm.active.test.now()), "alien");
    await page.waitForFunction(() => document.querySelector(".detail .view img").naturalWidth > 500);
  },
  async bcm(page) {
    await page.locator(".spot").nth(0).click(); // turn signals
    await page.waitForFunction(() => cebularz.wm.active.test.state().lit.includes("L2"));
    await page.locator(".spot").nth(5).click(); // the switch of L2
    await page.waitForFunction(() => cebularz.wm.active.test.state().lit.includes("L1"));
    const s = await state(page);
    assert.deepEqual([s.lit.includes("L2"), s.lamps[1]], [false, 2]);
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
  async aes(page) {
    await page.waitForFunction(() => cebularz.wm.active.test.state().n > 20);
  },
  async motor(page) {
    assert.ok(await state(page));
  },
};
