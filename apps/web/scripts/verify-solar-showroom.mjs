import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const out = path.join(root, "docs/solar-architecture/evidence/walkthrough");
const work = path.join(root, ".agent-work/solar-recordings");
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(root, ".agent-work/browsers");
const { chromium } = await import("playwright");
const port = process.env.ARVESSA_TEST_PORT || "3095";
assert.match(port, /^\d+$/);
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  baseURL: "http://127.0.0.1:" + port,
  viewport: { width: 1440, height: 960 },
  recordVideo: { dir: work, size: { width: 960, height: 640 } },
});
const page = await context.newPage();
// Camera endpoints for the A0302 bay in the registered Stillwater scene.
const expectedEyes = {
  perspective: "56.00,34.00,93.00", aerial: "60.00,80.00,70.00",
  plate: "62.00,53.00,98.00", arrival: "-18.00,7.00,49.00",
  courtyard: "11.00,18.00,48.00", tower: "8.25,27.00,47.80",
  facade: "-9.75,11.35,56.80", floor: "8.25,13.35,47.80",
};
const cameras = {};
const lighting = {};
const model = page.getByTestId("flagship-model");
async function capture(name) {
  const buffer = await page.locator(".flagship-workspace").screenshot({ animations: "disabled" });
  await sharp(buffer).resize({width: 1200, withoutEnlargement: true}).webp({quality: 85}).toFile(path.join(out, name + ".webp"));
}
try {
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption("buyer");
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await page.getByLabel("Chuyển vai trò demo").waitFor();
  await page.goto("/showroom?unit=A0101&view=model");
  await model.locator('canvas').waitFor();
  await page.waitForSelector('[data-testid="flagship-model"][data-loaded="true"]');
  await model.scrollIntoViewIfNeeded();
  await page.getByLabel("Tầng", {exact: true}).selectOption("3");
  await page.locator(".flagship-unit-list button").filter({hasText: "A0302"}).click();
  await page.waitForSelector('[data-selection="A0302"]');
  const points = page.getByLabel("Điểm nhìn");
  for (const preset of await points.locator("option").evaluateAll(options => options.map(option => option.value))) {
    await points.selectOption(preset);
    await page.waitForFunction(expected => (new URL(location.href).searchParams.get("camera") || "perspective") === expected, preset);
    await page.waitForFunction(eye => document.querySelector('[data-testid="flagship-model"]')?.dataset.camera === eye, expectedEyes[preset], { timeout: 45000 });
    cameras[preset] = await model.getAttribute("data-camera");
    assert.equal(await model.getAttribute("data-selection"), "A0302");
  }
  assert.equal(new Set(Object.values(cameras)).size, 8, JSON.stringify(cameras));
  for (const period of ["morning", "midday", "golden", "evening"]) {
    await page.getByLabel("Ánh sáng").selectOption(period);
    await page.waitForSelector('[data-daylight="' + period + '"]');
    await capture(period);
    lighting[period] = await model.getAttribute("data-camera");
  }
  assert.equal(new Set(Object.values(lighting)).size, 1);
  await page.getByRole("button", {name:/Bước vào căn A0302/}).click();
  await page.waitForSelector('[data-testid="flagship-model"][data-loaded="true"]');
  await page.locator(".flagship-room-list button").filter({hasText:"Phòng khách"}).click();
  await capture("living-selection");
  await page.locator(".flagship-room-preview").click();
  await page.waitForURL(/view=tour/);
  await page.locator(".flagship-stage canvas[data-room=living][data-panorama-width]").waitFor();
  await capture("living-tour");
  const room = new URL(page.url()).searchParams.get("room");
  await page.getByRole("link", {name: /Xem hồ sơ căn A0302/}).click();
  await page.locator("canvas[data-room=living][data-panorama-width]").waitFor();
  await page.locator('a[href="/appointments?property=A0302"]').click();
  await page.getByRole("button", {name:"Chọn lịch tham quan"}).click();
  await page.getByRole("dialog").waitFor();
  const appointment = new URL(page.url()).searchParams.get("property");
  assert.equal(appointment, "A0302");
  await writeFile(path.join(out, "interaction.json"), JSON.stringify({
    browser: browser.version(), cameras, lighting, room, appointment
  }, null, 2) + "\n");
  await context.close();
  await page.video().saveAs(path.join(out, "showroom.webm"));
} finally {
  await browser.close();
}
