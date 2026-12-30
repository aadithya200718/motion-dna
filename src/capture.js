import { chromium } from 'playwright-core';
import { probe } from './probe.js';

async function launch(headless) {
  const attempts = [{ channel: 'chrome' }, { channel: 'msedge' }, {}];
  let last;
  for (const options of attempts) {
    try {
      return await chromium.launch({ headless, ...options });
    } catch (error) {
      last = error;
    }
  }
  throw new Error(`No usable browser. Install Chrome, or run: npx playwright-core install chromium\n${last.message.split('\n')[0]}`);
}

/** Loads the page, scrolls through it once, and returns the raw observations. */
export async function capture(url, { width = 1440, height = 900, settle = 1800, maxScroll = 12000, headless = true } = {}) {
  const browser = await launch(headless);
  try {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' });
    await page.addInitScript(probe);
    await page.goto(url, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(settle);
    await page.mouse.move(width / 2, height / 2);
    const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const distance = Math.min(total, maxScroll);
    for (let y = 0; y < distance; y += 120) {
      await page.mouse.wheel(0, 120);
      await page.waitForTimeout(45);
    }
    await page.waitForTimeout(settle);
    const raw = await page.evaluate(() => window.__motionDna());
    return { ...raw, viewport: { width, height }, scrolled: Math.max(0, distance), pageScroll: Math.max(0, total) };
  } finally {
    await browser.close();
  }
}
