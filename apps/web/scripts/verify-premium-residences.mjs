/** Capture the buyer route, real WebGL models and in-browser fullscreen tour. */
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
const root = fileURLToPath(new URL("../../../", import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(
  root,
  ".agent-work/browsers",
);
const { chromium } = await import("@playwright/test");
const base = process.env.ARVESSA_TEST_URL || "http://127.0.0.1:3063";
const output = path.join(root, "docs/premium-upgrade/evidence/residences");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  args: process.platform === "win32" ? ["--use-angle=d3d11"] : [],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 960 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const report = {
  browser: browser.version(),
  archetypes: [],
  fullscreen: [],
  errors,
};
const snap = async (locator, file) =>
  locator.screenshot({ path: path.join(output, file), quality: 87 });
try {
  await page.goto(base);
  await page.waitForFunction(() => localStorage.getItem("arvessa.demo.v1"));
  const units = await page.evaluate(
    () => JSON.parse(localStorage.getItem("arvessa.demo.v1")).properties,
  );
  const subjects = [
    ["one-bedroom", (p) => p.beds === 1 && p.baths === 1],
    [
      "two-bedroom-open",
      (p) =>
        p.beds === 2 &&
        p.baths === 2 &&
        p.id !== "A0302" &&
        !(p.view === "Sông" && p.direction === "Đông Nam"),
    ],
    [
      "two-bedroom-gallery",
      (p) =>
        p.beds === 2 &&
        p.baths === 2 &&
        p.view === "Sông" &&
        p.direction === "Đông Nam" &&
        p.id !== "A0302",
    ],
    [
      "three-bedroom-terrace",
      (p) => p.beds === 3 && p.baths === 2 && p.type === "Penthouse",
    ],
  ];
  for (const [name, match] of subjects) {
    const unit = units.find(match);
    assert(unit, name);
    await page.goto(base + "/properties/" + unit.id);
    const region = page.locator(".residence-experience");
    const mode = (label) =>
      region.getByRole("button", { name: label, exact: true });
    await mode("Dollhouse 3D").click();
    const canvas = region.locator('canvas[data-furniture-ready="true"]');
    await canvas.waitFor({ timeout: 60000 });
    const geometry = await canvas.evaluate((c) => ({ ...c.dataset }));
    await snap(region.locator(".residence-stage"), name + "-dollhouse.jpg");
    await mode("Tour 360°").click();
    const pano = region.locator('canvas[data-room="living"]');
    await pano.waitFor();
    await mode("Toàn màn hình").click();
    await page.waitForFunction(() => !!document.fullscreenElement);
    await region.locator('canvas[data-panorama-width="4096"]').waitFor();
    await mode("Phóng to góc nhìn").click();
    await region.locator('canvas[data-fov="60"]').waitFor();
    await mode("Phóng to góc nhìn").click();
    await region.locator('canvas[data-fov="48"]').waitFor();
    if (name === "two-bedroom-gallery") {
      await snap(page, "gallery-living-fullscreen-zoom.jpg");
      report.fullscreen.push({
        unit: unit.id,
        mode: "browser-native",
        width: 4096,
        fov: 48,
      });
    }
    await mode("Thu màn hình").click();
    await region
      .locator(".room-navigation")
      .getByRole("button", { name: "Phòng ngủ 1" })
      .click();
    await region.locator('canvas[data-room="bedroom-1"]').waitFor();
    await region.locator('canvas[data-panorama-width="4096"]').waitFor();
    await page.waitForTimeout(400);
    await snap(region.locator(".residence-view"), name + "-bedroom.jpg");
    report.archetypes.push({ name, property: unit.id, geometry });
    console.log(name, unit.id);
  }
  await page.goto(base + "/properties/A0302");
  const region = page.locator(".residence-experience");
  const mode = (label) =>
    region.getByRole("button", { name: label, exact: true });
  await mode("Kích thước").click();
  await snap(region.locator(".residence-stage"), "a0302-sheet-desktop.jpg");
  await mode("Tour 360°").click();
  await region.locator('canvas[data-room="living"]').waitFor();
  await mode("Toàn màn hình").click();
  await page.waitForFunction(() => !!document.fullscreenElement);
  await mode("Phóng to góc nhìn").click();
  await mode("Phóng to góc nhìn").click();
  await region.locator('canvas[data-fov="48"]').waitFor();
  const hiresRooms = JSON.parse(
    await readFile(
      path.join(
        root,
        "apps/web/public/spatial-flagships/tour/hires/rooms.json",
      ),
      "utf8",
    ),
  );
  if (hiresRooms.includes("living"))
    await region
      .locator('canvas[data-room="living"][data-panorama-width="4096"]')
      .waitFor();
  await page.waitForTimeout(400);
  const exact = await region
    .locator("canvas")
    .evaluate((c) => ({ ...c.dataset }));
  await snap(page, "a0302-fullscreen-zoom.jpg");
  report.fullscreen.push({
    unit: "A0302",
    mode: "browser-native",
    width: Number(exact.panoramaWidth),
    fov: 48,
  });
  await mode("Phòng tiếp theo").click();
  await region.locator('canvas[data-room="kitchen"]').waitFor();
  await mode("Thu màn hình").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await mode("Mặt bằng 2D").click();
  await snap(region.locator(".residence-view"), "a0302-sheet-mobile.jpg");
  await mode("Tour 360°").click();
  await region.locator('canvas[data-room="kitchen"]').waitFor();
  await mode("Toàn màn hình").click();
  await page.waitForFunction(() => !!document.fullscreenElement);
  const bounds = await region.locator(".residence-minimap").boundingBox();
  assert(
    bounds && bounds.y + bounds.height <= 844,
    "Minimap clipped in portrait fullscreen",
  );
  await snap(page, "a0302-fullscreen-mobile.jpg");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  report.fullscreen.push({
    unit: "A0302",
    mode: "browser-native",
    viewport: [390, 844],
    minimapBounds: bounds,
  });
  assert.deepEqual(errors, []);
  await writeFile(
    path.join(output, "archetype-interactions.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
} finally {
  await browser.close();
}
