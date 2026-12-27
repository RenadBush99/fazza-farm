/**
 * Paints every illustration on the site into public/art.
 *   node scripts/art/render.mjs            everything
 *   node scripts/art/render.mjs card       only names that start with "card"
 * Needs Node 22.18 or later and Playwright with Chromium; sharp comes with Next.js.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { singleFruit, tree, valley } from "./farm.mjs";
import { cards } from "./cards.mjs";
import { orchards } from "../../src/content/opportunities.ts";

const need = (name) => {
  for (const root of [import.meta.url, `${execSync("npm root -g").toString().trim()}/`]) try { return createRequire(root)(name); } catch {}
  throw new Error(`Install ${name} first: npm i -D ${name}`);
};
const { chromium } = need("playwright");
const out = new URL("../../public/art/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const wide = { w: 2000, h: 1180, horizon: 830, houseAt: [1040, 932], houseSize: 0.8, sun: [1130, 640], palms: [[1440, 960, 190, 0.06], [1545, 990, 240, -0.05], [965, 940, 170, -0.08], [1890, 1040, 270, -0.08], [1730, 960, 190, 0.06]], stream: { from: [1310, 928], to: [1190, 1190], bend: 40, width: 230 } };
const tall = { w: 1000, h: 1500, horizon: 980, houseAt: [650, 1090], houseSize: 0.8, sun: [500, 850], palms: [[90, 1110, 260, 0.02], [205, 1140, 200, -0.05], [940, 1180, 280, -0.02]], stream: { from: [560, 1090], to: [420, 1510], bend: 30, width: 200 } };
const grove = { w: 2000, h: 900, horizon: 420, houseAt: [840, 560], houseSize: 0.9, sun: [1000, 300], palms: [[120, 760, 520, 0.06], [330, 700, 360, -0.05], [560, 640, 240, 0.05], [1460, 640, 250, -0.05], [1680, 710, 380, 0.05], [1880, 780, 540, -0.07]], stream: { from: [990, 556], to: [1000, 910], bend: 20, width: 230 } };
const jobs = {
  "valley-wide": () => [2000, 1180, valley(wide), 74],
  "valley-tall": () => [1000, 1500, valley(tall), 72],
  grove: () => [2000, 900, valley(grove), 72],
  tree: () => [1300, 1240, tree(), 78],
  ...Object.fromEntries(["orange", "lemon", "fig", "pomegranate"].map((k) => [`fruit-${k}`, () => [240, 300, singleFruit(k), 84]])),
  ...Object.fromEntries(Object.entries(cards).map(([k, draw]) => [`card-${k}`, () => [800, 880, draw(), 76]])),
};
const only = process.argv[2] ?? "";
const browser = await chromium.launch();
const todo = Object.entries(jobs).filter(([k]) => k.startsWith(only));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job; (job = todo.shift()); ) {
    const [name, make] = job, [width, height, svg, quality] = make();
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<body style="margin:0;background:transparent">${svg.replace("<svg ", '<svg style="display:block" ')}`);
    const png = await page.screenshot({ omitBackground: true, timeout: 90000 });
    await page.close();
    const info = await sharp(png).webp({ quality, alphaQuality: 86, effort: 6 }).toFile(`${out}${name}.webp`);
    console.log(name, `${Math.round(info.size / 1024)}KB`);
  }
}));
await browser.close();

// The picture shown when a link to the site is shared: the hero, with its fruit on the tree
if (!only) {
  const w = 640, h = Math.round((w * 1240) / 1300), left = 40, top = 630 - h + 6, size = 56;
  const fruit = await Promise.all(orchards.flatMap((o) => o.items.map(async ({ at: [x, y] }) => ({ input: await sharp(`${out}fruit-${o.fruit}.webp`).resize(size).toBuffer(), left: Math.round(left + x * w - size / 2), top: Math.round(top + y * h) }))));
  const tree = await sharp(`${out}tree.webp`).resize(w).extract({ left: 0, top: 0, width: w, height: 630 - top }).toBuffer();
  const back = await sharp(`${out}valley-wide.webp`).resize(1200).toBuffer({ resolveWithObject: true });
  await sharp(await sharp(back.data).extract({ left: 0, top: back.info.height - 630, width: 1200, height: 630 }).toBuffer()).composite([{ input: tree, left, top }, ...fruit]).jpeg({ quality: 84 }).toFile(new URL("../../public/share.jpg", import.meta.url).pathname);
}
