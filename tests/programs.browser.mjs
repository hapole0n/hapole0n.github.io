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
  async aes(page) {
    await page.waitForFunction(() => cebularz.wm.active.test.state().n > 20);
  },
  async motor(page) {
    assert.ok(await state(page));
  },
};
