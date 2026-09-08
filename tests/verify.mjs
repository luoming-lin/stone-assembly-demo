import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");

const baseUrl = "http://127.0.0.1:4173/";
const output = new URL("../artifacts/", import.meta.url);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
});
const results = [];

const importPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await importPage.goto(baseUrl, { waitUntil: "networkidle" });
await importPage.locator("#glb-import").setInputFiles("models/1-01-clear-quartz-variation-1.glb");
await importPage.locator(".bead-card").nth(5).waitFor();
results.push({
  viewport: "local-import",
  cards: await importPage.locator(".bead-card").count(),
  count: await importPage.locator("#bead-count").innerText(),
  status: await importPage.locator("#load-status").innerText(),
});
await importPage.close();

const rotationPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const rotationErrors = [];
rotationPage.on("pageerror", (error) => rotationErrors.push(error.message));
await rotationPage.goto(baseUrl, { waitUntil: "networkidle" });
for (let index = 0; index < 5; index += 1) await rotationPage.locator(".bead-card").nth(index).click();
await rotationPage.waitForTimeout(1800);
await rotationPage.getByRole("button", { name: "Clear glass" }).click();
const canvasBox = await rotationPage.locator("#scene").boundingBox();
await rotationPage.mouse.move(canvasBox.x + canvasBox.width * .5, canvasBox.y + canvasBox.height * .42);
await rotationPage.mouse.down();
await rotationPage.mouse.move(canvasBox.x + canvasBox.width * .78, canvasBox.y + canvasBox.height * .42, { steps: 16 });
await rotationPage.mouse.up();
await rotationPage.waitForTimeout(700);
await rotationPage.screenshot({ path: fileURLToPath(new URL("glass-rotated.png", output)), fullPage: true });
results.push({ viewport: "glass-rotated", count: await rotationPage.locator("#bead-count").innerText(), errors: rotationErrors });
await rotationPage.close();

for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
]) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.locator(".bead-card").first().waitFor();
  const cards = page.locator(".bead-card");
  for (let repeat = 0; repeat < 2; repeat += 1) {
    for (let index = 0; index < 5; index += 1) await cards.nth(index).click();
  }
  await page.waitForTimeout(2300);
  await page.getByRole("button", { name: "Walnut" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForTimeout(900);

  const screenshotPath = new URL(`${viewport.name}.png`, output);
  await page.screenshot({ path: fileURLToPath(screenshotPath), fullPage: true });
  const canvasPath = new URL(`${viewport.name}-canvas.png`, output);
  await page.locator("#scene").screenshot({ path: fileURLToPath(canvasPath) });
  const stats = await sharp(fileURLToPath(canvasPath)).stats();
  const channelSpread = stats.channels.slice(0, 3).reduce((sum, channel) => sum + channel.stdev, 0);

  const boxes = await page.locator(".topbar, .catalog-panel").evaluateAll((nodes) => nodes.map((node) => {
    const rect = node.getBoundingClientRect();
    return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  }));
  const withinViewport = boxes.every((box) => box.left >= -1 && box.right <= viewport.width + 1 && box.top >= -1 && box.bottom <= viewport.height + 1);

  results.push({
    viewport: viewport.name,
    cards: await cards.count(),
    count: await page.locator("#bead-count").innerText(),
    designName: await page.locator("#design-name").innerText(),
    total: await page.locator("#estimated-total").innerText(),
    saved: await page.evaluate(() => JSON.parse(localStorage.getItem("stone-assembly-designs") ?? "[]").length),
    canvasChannelSpread: Number(channelSpread.toFixed(2)),
    withinViewport,
    errors,
  });
  await page.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
