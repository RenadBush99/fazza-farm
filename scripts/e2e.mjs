/**
 * Walks the whole story in a real browser: create a farm, receive gifts as a
 * stranger, reload, share, remove, and try to break the rules.
 *
 *   npm run dev            (or: npm run build && npm start)
 *   BASE_URL=http://localhost:3000 npm run test:e2e
 *
 * NO_WEBGL=1 checks the same story on a device that cannot draw 3D.
 * SHOTS=dir  saves a picture of each step.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const need = (name) => {
  for (const root of [import.meta.url, `${execSync("npm root -g").toString().trim()}/`]) try { return createRequire(root)(name); } catch {}
  throw new Error(`Install ${name} first: npm i -D ${name}`);
};
const { chromium } = need("playwright");
const base = process.env.BASE_URL ?? "http://localhost:3000";
const flat = !!process.env.NO_WEBGL;
const phone = process.env.VIEW !== "desktop";
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

const browser = await chromium.launch({ args: flat ? ["--disable-gpu", "--disable-3d-apis"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const device = { viewport: phone ? { width: 390, height: 780 } : { width: 1280, height: 760 }, isMobile: phone, hasTouch: phone, reducedMotion: "reduce", locale: "ar-SA" };
const problems = [];
const open = async () => {
  const context = await browser.newContext({ ...device, extraHTTPHeaders: { "x-real-ip": `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.7` } });
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/WebGL|status of 4\d\d/.test(m.text()) && problems.push(m.text()));
  return page;
};
let n = 0;
const step = async (page, name) => {
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `sideways scrolling at: ${name}`);
  if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/${String(n++).padStart(2, "0")}.png` }); }
  console.log(`✓ ${name}`);
};
const id = `e2e-${Date.now().toString(36)}${Math.floor(Math.random() * 1e3)}`;
const q = "?quality=low";
const dialog = (page) => page.getByRole("dialog");
const gift = async (page, type, message, sender) => {
  await page.getByRole("button", { name: /أهدِ شجرة|ازرع شجرة/ }).click();
  await dialog(page).getByRole("radio", { name: type }).click();
  await dialog(page).getByRole("button", { name: /اخترت/ }).click();
  await page.getByLabel("كلمات الإهداء").fill(message);
  await page.getByLabel("من", { exact: true }).fill(sender);
  await page.getByRole("button", { name: "ازرعها الآن" }).click();
};

try {
  const owner = await open();
  await owner.goto(`${base}/create${q}`);
  await owner.getByLabel("اسمك").fill("رناد");
  await owner.getByLabel("رابط مزرعتك").fill(id);
  await owner.getByLabel("البريد").fill(`${id}@example.com`);
  await owner.getByLabel("كلمة المرور").fill("palm-grove-93");
  await step(owner, "create form");
  await owner.getByRole("button", { name: "افتح مزرعتي" }).click();
  await owner.waitForURL(`**/f/${id}**`);
  await dialog(owner).getByText("مزرعتك جاهزة").waitFor();
  await step(owner, "a new farm opens with its link");

  await owner.goto("about:blank"); // one garden at a time: CPU rendering cannot share
  const guest = await open();
  await guest.goto(`${base}/f/${id}${q}`);
  await guest.getByRole("heading", { name: "مزرعة رناد" }).waitFor();
  await step(guest, "a stranger can visit an empty farm");
  await guest.getByRole("button", { name: "أهدِ شجرة" }).click();
  await step(guest, "choosing a tree");
  await guest.getByRole("dialog").getByRole("button", { name: "إغلاق" }).click();
  await gift(guest, "برتقال", "إلى أختي رناد، كل برتقالة هنا ضحكة من ضحكاتك.", "نورة");
  await guest.getByText("نبتت هديتك").waitFor({ timeout: 40000 });
  await step(guest, "a stranger plants a gift");
  await guest.getByRole("button", { name: "اقرأ الإهداء" }).click();
  await dialog(guest).getByRole("heading", { name: "نورة" }).waitFor();
  await step(guest, "the dedication is readable");

  const farm = async () => (await guest.request.get(`${base}/api/farms/${id}/trees`)).json();
  const [tree] = (await farm()).trees;
  await guest.reload();
  await guest.getByRole("img", { name: /شجرة واحدة/ }).waitFor();
  await step(guest, "the tree survives a refresh");

  await guest.goto("about:blank");
  const friend = await open();
  await friend.goto(`${base}/f/${id}?tree=${tree.id}&quality=low`);
  await dialog(friend).getByText("كل برتقالة هنا ضحكة").waitFor();
  assert.equal(await friend.getByRole("button", { name: "إزالة هذه الشجرة" }).count(), 0, "visitors must not be offered removal");
  await step(friend, "a shared tree link opens its dedication");

  /* The rules, tested below the interface */
  const post = (data, headers = { origin: base }) => friend.request.post(`${base}/api/farms/${id}/trees`, { data, headers });
  let token = (await farm()).token;
  const valid = { type: "olive", sender: "سارة", message: "سلام لا ينتهي", token };
  assert.equal((await post(valid)).status(), 429, "instant submissions are refused");
  await friend.waitForTimeout(2600);
  assert.equal((await post(valid, { origin: "https://evil.example" })).status(), 403, "other sites cannot post");
  assert.equal((await post({ ...valid, website: "x" })).status(), 429, "honeypot");
  assert.equal((await post({ ...valid, type: "oak" })).status(), 422, "unknown species");
  assert.equal((await post({ ...valid, message: "زوروا www.spam.com" })).status(), 422, "links");
  assert.equal((await post({ ...valid, sender: "" })).status(), 422, "missing name");
  assert.equal((await post({ ...valid, token: "forged.token" })).status(), 409, "forged token");
  assert.equal((await post(valid)).status(), 201);
  assert.equal((await post(valid)).status(), 409, "the same words twice");
  const burst = await Promise.all(Array.from({ length: 8 }, (_, i) => post({ ...valid, spot: 0, message: `إهداء رقم ${"أبتثجحخد"[i]}` }).then((r) => r.status())));
  assert.deepEqual([burst.filter((s) => s === 201).length, burst.filter((s) => s === 429).length], [4, 4], `limit of five per visitor, got ${burst}`);
  const { trees } = await farm();
  assert.equal(trees.length, 6);
  for (const a of trees) for (const b of trees) assert.ok(a === b || Math.hypot(a.x - b.x, a.z - b.z) >= 3.09, "trees never overlap");
  console.log("✓ limits, validation and spacing hold");

  /* The owner */
  await friend.goto("about:blank");
  await owner.goto(`${base}/f/${id}?tree=${tree.id}&quality=low`);
  await owner.getByRole("button", { name: "إزالة هذه الشجرة" }).click();
  await owner.getByRole("button", { name: "أزلها" }).click();
  await owner.getByRole("img", { name: /٥ أشجار/ }).waitFor();
  await step(owner, "the owner can take a tree down");
  await owner.getByRole("button", { name: "شارك مزرعتك" }).click();
  await owner.getByRole("button", { name: "غيّر اسم المزرعة" }).click();
  await owner.getByLabel("اسم المزرعة على اللوحة").fill("بستان رناد");
  await owner.getByRole("button", { name: "احفظ" }).click();
  await owner.getByRole("heading", { name: "بستان رناد", exact: true }).waitFor();
  await step(owner, "the owner can rename the farm");
  await owner.getByRole("button", { name: "خروج" }).click();
  await owner.waitForURL(`${base}/`);
  await owner.goto(`${base}/login${q}`);
  await owner.getByLabel("البريد").fill(`${id}@example.com`);
  await owner.getByLabel("كلمة المرور").fill("wrong-password");
  await owner.getByRole("button", { name: "ادخل", exact: true }).click();
  await owner.getByText("غير صحيحة").waitFor();
  await owner.getByLabel("كلمة المرور").fill("palm-grove-93");
  await owner.getByRole("button", { name: "ادخل", exact: true }).click();
  await owner.waitForURL(`**/f/${id}`);
  await owner.getByRole("heading", { name: "بستان رناد", exact: true }).waitFor();
  await step(owner, "signing out and back in");

  /* Another person cannot touch this farm */
  await owner.goto("about:blank");
  const other = await open();
  await other.goto(`${base}/create${q}`);
  await other.getByLabel("اسمك").fill("سالم");
  await other.getByLabel("رابط مزرعتك").fill(id);
  await other.getByLabel("البريد").fill(`x${id}@example.com`);
  await other.getByLabel("كلمة المرور").fill("palm-grove-93");
  await other.getByRole("button", { name: "افتح مزرعتي" }).click();
  await other.getByText("محجوز").waitFor();
  await step(other, "a taken link is refused");
  await other.goto(`${base}/f/no-such-farm`);
  await other.getByText("لا مزرعة هنا").waitFor();
  await step(other, "a missing farm says so");

  assert.deepEqual(problems, [], "no errors in the console");
  console.log("\nAll good.");
} catch (e) {
  console.error("\n✗", e.message, problems);
  process.exitCode = 1;
} finally {
  await browser.close();
}
