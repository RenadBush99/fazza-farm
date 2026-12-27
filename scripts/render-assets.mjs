/**
 * Photographs the real 3D scene into the still images the site ships:
 * tree portraits, the loading posters and the link-preview card.
 * Needs `npm run dev` running, plus `playwright` and `sharp` available.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const need = (name) => {
  for (const root of [import.meta.url, `${execSync("npm root -g").toString().trim()}/`]) {
    try {
      return createRequire(root)(name);
    } catch {}
  }
  throw new Error(`Install ${name} first: npm i -D ${name}`);
};
const { chromium } = need("playwright");
const sharp = need("sharp");
const only = process.argv[2];
mkdirSync("public/trees", { recursive: true });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

const trees = async () => {
  const page = await browser.newPage({ viewport: { width: 420, height: 420 } });
  for (const type of ["palm", "lemon", "orange", "olive", "mango"]) {
    await page.goto(`${base}/studio?type=${type}`);
    await page.waitForSelector("canvas");
    await page.waitForTimeout(1800);
    const shot = await page.screenshot({ omitBackground: true });
    const trimmed = await sharp(shot).trim({ threshold: 4 }).toBuffer();
    await sharp(trimmed).resize(320, 320, { fit: "contain", position: "bottom", background: "#0000" }).webp({ quality: 86 }).toFile(`public/trees/${type}.webp`);
  }
};

const scene = async (width, height, scale, save) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: "reduce" });
  await page.goto(`${base}/?quality=high`);
  await page.waitForFunction(() => [...document.querySelectorAll("canvas")].some((c) => getComputedStyle(c.closest(".touch-none")).opacity === "1"), null, { timeout: 90000 });
  await page.addStyleTag({ content: "main, nextjs-portal, picture { display: none !important }" });
  await page.waitForTimeout(1500);
  await save(sharp(await page.screenshot()));
  await page.close();
};

const jobs = {
  trees,
  wide: () => scene(1600, 900, 1, (s) => s.webp({ quality: 72 }).toFile("public/poster-wide.webp")),
  tall: () => scene(430, 860, 2, (s) => s.webp({ quality: 68 }).toFile("public/poster-tall.webp")),
  share: () => scene(1200, 630, 1, (s) => s.jpeg({ quality: 84, mozjpeg: true }).toFile("public/share.jpg")),
};
await Promise.all(Object.entries(jobs).filter(([k]) => !only || only.split(",").includes(k)).map(([, run]) => run()));
await browser.close();
