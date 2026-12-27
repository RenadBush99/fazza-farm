/**
 * Walks the site as a visitor would, on a phone and on a desktop.
 *   npm run build && npm start
 *   BASE_URL=http://localhost:3000 npm run test:e2e      (SHOTS=dir saves pictures)
 * Needs Playwright with Chromium. Nothing here contacts the store.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { ALL_OPPORTUNITIES, STORE, count, orchards } from "../src/content/opportunities.ts";

const need = (name) => {
  for (const root of [import.meta.url, `${execSync("npm root -g").toString().trim()}/`]) try { return createRequire(root)(name); } catch {}
  throw new Error(`Install ${name} first: npm i -D ${name}`);
};
const { chromium } = need("playwright");
const base = process.env.BASE_URL ?? "http://localhost:3000", shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const browser = await chromium.launch();
const all = orchards.flatMap((o) => o.items);

async function visit(name, device) {
  const context = await browser.newContext({ locale: "ar-SA", reducedMotion: "reduce", ...device });
  const page = await context.newPage(), problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
  await context.route((url) => !url.href.startsWith(base), (r) => r.fulfill({ contentType: "text/html", body: "store" }));
  const shot = async (part, options) => shots && page.screenshot({ path: `${shots}/${name}-${part}.png`, ...options });

  await page.goto(base, { waitUntil: "networkidle" });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "no sideways scrolling");
  await shot("hero");

  // Every link that leaves goes to the store or the association, in a new tab
  const links = await page.locator('a[href^="http"]').evaluateAll((list) => list.map((a) => ({ url: a.href, target: a.target, rel: a.rel })));
  for (const l of links) { assert.equal(l.target, "_blank", l.url); assert.match(l.rel, /noopener/); assert.ok(l.url.startsWith(STORE) || l.url === "https://www.fazzah.org/", l.url); }
  const cards = await page.locator("article a").evaluateAll((list) => list.map((a) => a.getAttribute("href")));
  assert.deepEqual(cards, all.map((i) => i.url), "one card per opportunity, each with its own address");
  assert.equal(cards.length, count);
  assert.ok(links.some((l) => l.url === ALL_OPPORTUNITIES));
  assert.equal(await page.locator("form, input, textarea").count(), 0, "the site collects nothing");

  // Fruit lead to their cards, and none sits on top of another
  const fruit = page.locator(".fruit");
  assert.equal(await fruit.count(), count);
  const boxes = await fruit.evaluateAll((list) => list.map((f) => { const b = f.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }));
  for (const [i, a] of boxes.entries()) {
    assert.ok(a[0] >= 0 && a[0] + a[2] <= device.viewport.width && a[2] > 43.9, `fruit ${i} is on the screen and big enough`);
    for (const b of boxes.slice(i + 1)) assert.ok(a[0] + a[2] <= b[0] || b[0] + b[2] <= a[0] || a[1] + a[3] <= b[1] || b[1] + b[3] <= a[1], `fruit ${i} overlaps another`);
  }
  await page.getByRole("button", { name: orchards[3].short }).click();
  assert.equal(await page.locator("article").count(), orchards[3].items.length, "choosing a section shows it alone");
  await page.getByRole("button", { name: "برنامج مرشد الطريق" }).click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator("article").count(), count, "a fruit opens every section again");
  const guide = await page.locator("#guide").boundingBox();
  assert.ok(guide.y >= 0 && guide.y < device.viewport.height, "and brings its card into view");
  await shot("card");
  const [tab] = await Promise.all([context.waitForEvent("page"), page.locator("#guide").click()]);
  assert.equal(tab.url(), all.find((i) => i.id === "guide").url, "pressing a card opens its page in the store");
  await tab.close();

  if (shots) {
    for (let y = 0, end = await page.evaluate(() => document.body.scrollHeight); y < end; y += 500) { await page.evaluate((to) => scrollTo(0, to), y); await page.waitForTimeout(60); }
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
    await shot("page", { fullPage: true });
  }
  await page.goto(`${base}/f/someone`); assert.equal(new URL(page.url()).pathname, "/", "old farm links lead home");
  assert.deepEqual(problems, [], "nothing complained");
  assert.equal((await page.goto(`${base}/nowhere`)).status(), 404);
  await shot("missing");
  console.log(`✓ ${name}`);
  await context.close();
}

const devices = {
  phone: { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true },
  "small-phone": { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 820, height: 1100 }, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1280, height: 720 } },
  desktop: { viewport: { width: 1440, height: 900 } },
};
try { await Promise.all(Object.entries(devices).map(([name, device]) => visit(name, device))); } finally { await browser.close(); }
