import { test, expect } from "@playwright/test";

test("flagship exterior loads a real GLB, rotates, and keeps inventory links", async ({
  page,
}, testInfo) => {
  // Software WebGL on hosted CI can take several seconds per drag frame.
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/spatial-review");
  await page.getByRole("button", { name: "Mô hình 3D", exact: true }).click();
  const model = page.getByTestId("flagship-model");
  await expect(model).toHaveAttribute("data-loaded", "true");
  await testInfo.attach("WebGL renderer", {
    body:
      (await model.locator("canvas").getAttribute("data-renderer")) ||
      "unavailable",
    contentType: "text/plain",
  });
  await testInfo.attach("GLB load time (traced test browser)", {
    body: (await model.getAttribute("data-load-ms")) || "unavailable",
    contentType: "text/plain",
  });
  await expect
    .poll(async () => Number(await model.getAttribute("data-triangles")))
    .toBeGreaterThan(10000);
  await expect(page.getByRole("button", { name: "Đo hiệu năng xoay" })).toHaveCount(0);
  const canvas = model.locator("canvas");
  await expect(canvas).toHaveAccessibleDescription(/phím mũi tên/);
  await canvas.focus();
  const start = await model.getAttribute("data-camera");
  await page.keyboard.press("ArrowRight");
  await expect(model).not.toHaveAttribute("data-camera", start || "");
  const rotated = await model.getAttribute("data-camera");
  await page.keyboard.press("=");
  await expect(model).not.toHaveAttribute("data-camera", rotated || "");
  await expect(canvas).toBeFocused();
  const before = await model.getAttribute("data-camera");
  const box = await model.boundingBox();
  if (!box) throw Error("Missing GLB viewport");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    box.x + box.width / 2 + 95,
    box.y + box.height / 2 + 20,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(model).not.toHaveAttribute("data-camera", before || "");
  await expect(model.locator("canvas")).toHaveAttribute(
    "data-render-scale",
    "1",
  );
  await page.getByLabel("Tháp", { exact: true }).selectOption("B");
  await page.getByLabel("Tầng", { exact: true }).selectOption("4");
  await page.getByRole("button", { name: /B0403/ }).click();
  await expect(
    page.getByRole("link", { name: "Khám phá căn B0403" }),
  ).toHaveAttribute("href", "/properties/B0403");
  expect(errors).toEqual([]);
});

test("A0302 GLB and floorplan retain room selection and recover context loss", async ({
  page,
}) => {
  await page.goto("/spatial-review");
  await page.getByRole("button", { name: /Residence A0302/ }).click();
  await page.getByRole("button", { name: "Mô hình 3D", exact: true }).click();
  const model = page.getByTestId("flagship-model");
  await expect(model).toHaveAttribute("data-loaded", "true");
  await page.getByRole("button", { name: "Phòng ngủ 2", exact: true }).click();
  await expect(page.getByTestId("flagship-selection")).toContainText(
    "Phòng ngủ 2",
  );
  await page.getByRole("button", { name: "Mặt bằng", exact: true }).click();
  await expect(
    page.getByLabel("Mặt bằng 2 phòng ngủ, 107 mét vuông"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mô hình 3D", exact: true }).click();
  await expect(model).toHaveAttribute("data-loaded", "true");
  await model
    .locator("canvas")
    .evaluate((c) =>
      c.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
    );
  await expect(
    page.getByRole("button", { name: "Thử lại", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await expect(model).toHaveAttribute("data-loaded", "true");
  await expect(
    page.getByRole("button", { name: "Thử lại", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Đi tới quy trình giữ căn" }),
  ).toHaveAttribute("href", "/reserve/A0302");
});

test("flagship panorama changes with keyboard and review remains usable on mobile", async ({
  page,
}) => {
  await page.goto("/spatial-review");
  await page.getByRole("button", { name: /Residence A0302/ }).click();
  await page.getByRole("button", { name: "Phòng ngủ 2", exact: true }).click();
  await page
    .getByRole("button", { name: "Tour căn hộ 360°", exact: true })
    .click();
  await expect(page.getByTestId("flagship-selection")).toContainText(
    "Phòng ngủ 2",
  );
  const canvas = page.locator(".flagship-tour canvas");
  await expect(canvas).toHaveAttribute("data-room", "bedroom-2");
  await expect(page.locator(".flagship-tour .tour-hotspot")).toHaveCount(2);
  await page.getByRole("button", { name: "Phòng khách", exact: true }).click();
  await expect(canvas).toHaveAttribute("data-room", "living");
  const before = await canvas.screenshot();
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(async () => Buffer.compare(before, await canvas.screenshot()))
    .not.toBe(0);
  await expect(page.locator(".flagship-tour .tour-hotspot")).toHaveCount(3);
  await page.getByRole("button", { name: "Phối cảnh", exact: true }).click();
  for (const width of [360, 390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("customer enters A0302 from the selected unit; measurements require review mode", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/spatial-review?view=model");
  await expect(page.getByTestId("flagship-model")).toHaveAttribute("data-loaded", "true");
  await expect(page.getByRole("button", { name: "Đo hiệu năng xoay" })).toHaveCount(0);
  await page.getByRole("button", { name: /Bước vào căn A0302/ }).click();
  await expect(page.getByTestId("flagship-model")).toHaveAttribute("data-loaded", "true");
  await page.getByRole("button", { name: "Phòng ngủ 2", exact: true }).click();
  await expect(page.getByTestId("flagship-selection")).toContainText("Phòng ngủ 2");
  await page.goto("/spatial-review?view=model&review=1");
  await expect(page.getByTestId("flagship-model")).toHaveAttribute("data-loaded", "true");
  await expect(page.getByRole("button", { name: "Đo hiệu năng xoay" })).toBeVisible();
});

test("showroom preserves the picked unit after reload and the room after going back", async ({ page }) => {
  await page.goto("/explorer?project=stillwater&unit=B0402&mode=2d");
  await page.getByRole("link", { name: "Xem căn trên sa bàn" }).click();
  await expect(page.getByTestId("flagship-selection")).toContainText("B0402");
  await expect(page.getByLabel("Tháp", { exact: true })).toHaveValue("B");
  await page.getByRole("button", { name: /B0403/ }).click();
  await page.reload();
  await expect(page.getByTestId("flagship-selection")).toContainText("B0403");
  await page.getByRole("button", { name: /Residence A0302/ }).click();
  await page.getByRole("button", { name: "Mặt bằng", exact: true }).click();
  await page.getByRole("button", { name: "Phòng ngủ 2", exact: true }).last().click();
  await page.reload();
  await expect(page.getByTestId("flagship-selection")).toContainText("Phòng ngủ 2");
  await expect(page.getByRole("button", { name: "Mặt bằng", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.goBack();
  await expect(page.getByTestId("flagship-selection")).toContainText("B0403");
  await expect(page.getByRole("button", { name: "Đo hiệu năng xoay" })).toHaveCount(0);
});

test("room deep link opens the matching residence drawing and survives refresh", async ({ page }) => {
  await page.goto("/showroom?scene=A0302&view=plan&room=bedroom-2");
  await page.getByRole("link", { name: /Xem hồ sơ căn A0302/ }).click();
  const experience = page.getByRole("region", { name: "Khám phá không gian căn A0302" });
  await expect(experience.getByRole("heading", { name: "Phòng ngủ 2" })).toBeVisible();
  await experience.locator(".room-navigation").getByRole("button", { name: /Phòng ngủ 1/ }).click();
  await page.reload();
  await expect(experience.getByRole("heading", { name: "Phòng ngủ 1" })).toBeVisible();
});

test("A0302 walk mode loads its enclosure on demand and recovers in the same room", async ({ page }) => {
  test.setTimeout(120_000);
  const requests: string[] = [];
  await page.route("**/A0302-shell.glb", async route => {
    requests.push(route.request().url());
    if (requests.length === 1) await route.abort();
    else await route.continue();
  });
  await page.goto("/showroom?scene=A0302&room=balcony&view=model");
  const model = page.getByTestId("flagship-model");
  const camera = page.getByLabel("Điểm nhìn");
  await expect(model).toHaveAttribute("data-loaded", "true", {timeout: 30000});
  expect(requests).toHaveLength(0);
  await camera.selectOption("walk");
  const retry = page.getByRole("button", { name: "Thử lại", exact: true });
  await expect(retry).toBeVisible();
  await camera.selectOption("perspective");
  await expect(retry).toBeHidden();
  await camera.selectOption("walk");
  await retry.click();
  await expect(model).toHaveAttribute("data-shell-visible", "true", {timeout: 30000});
  await expect(model).toHaveAttribute("data-walk-sky", "ready");
  await expect(model).toHaveAttribute("data-selection", "balcony");
  await camera.selectOption("room");
  await expect(model).toHaveAttribute("data-shell-visible", "false");
  await camera.selectOption("walk");
  await expect(model).toHaveAttribute("data-shell-visible", "true");
  expect(requests).toHaveLength(2);
});

test("L07 · mobile loads only the light exterior until the visitor enters A0302", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const assets: string[] = [];
  page.on("request", request => {
    if (request.url().endsWith(".glb")) assets.push(new URL(request.url()).pathname);
  });
  await page.goto("/showroom?view=cinema&unit=A0302");
  const tower = page.locator(".tower .flagship-model");
  await expect(tower).toHaveAttribute("data-loaded", "true", { timeout: 35000 });
  await expect(tower).toHaveAttribute("data-quality", "light");
  await expect(page.locator(".apartment .flagship-model")).toHaveCount(0);
  expect(assets).toContain("/spatial-flagships/Stillwater-light.glb");
  expect(assets.some(path => path.includes("/A0302"))).toBe(false);
  await page.getByRole("button", { name: "Vào A0302", exact: true }).click();
  await expect(page.locator("main.cinema")).toHaveAttribute("data-inside", "true", { timeout: 40000 });
  await expect(page.locator(".apartment .flagship-model")).toHaveAttribute("data-quality", "light");
  expect(assets).toContain("/spatial-flagships/A0302-light.glb");
});
