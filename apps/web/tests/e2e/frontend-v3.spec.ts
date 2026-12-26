import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("Stillwater → A0302 → phòng khách → lịch Buyer và CRM", async ({
  page,
}) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(18000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("link", { name: "Khám phá dự án", exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await page.getByRole("link", { name: "The Stillwater", exact: true }).first().click();
  await page.getByRole("link", { name: /Chọn căn trên tổng mặt bằng/ }).click();
  const site = page.locator("#masterplan");
  await site
    .getByRole("combobox", { name: "Tầng", exact: true })
    .selectOption("3");
  await site
    .locator(".district-results button")
    .filter({ hasText: "A0302" })
    .click();
  await expect(site.locator(".district-unit select")).toHaveValue("A0302");
  await site.getByRole("button", { name: "Khám phá tổng thể 3D" }).click();
  await expect(site.locator("canvas")).toHaveAttribute(
    "data-architecture",
    "estuary-court",
    { timeout: 30000 },
  );
  await site.getByLabel("Góc nhìn khu đất").selectOption("north");
  await site.getByRole("button", { name: "Đặt lại camera" }).click();
  await expect(site.getByLabel("Góc nhìn khu đất")).toHaveValue("aerial");
  await site.getByRole("link", { name: /Xem căn trên sa bàn/ }).click();
  const model = page.getByTestId("flagship-model");
  await expect(model).toHaveAttribute("data-loaded", "true", {
    timeout: 30000,
  });
  await expect(page.getByTestId("flagship-selection")).toContainText("A0302");
  await page.getByRole("button", { name: /Bước vào căn A0302/ }).click();
  await expect(page).toHaveURL(/scene=A0302/);
  await expect(model).toHaveAttribute("data-loaded", "true", {
    timeout: 30000,
  });
  await page
    .getByRole("button", { name: "Vào Phòng khách từ mô hình" })
    .click();
  await expect(page.locator(".flagship-tour canvas")).toHaveAttribute(
    "data-room",
    "living",
  );
  await page.getByRole("link", { name: /Đặt lịch xem căn/ }).click();
  await page.getByRole("link", { name: /Đăng nhập demo để đặt lịch/ }).click();
  await page.getByLabel("Vai trò trình diễn").selectOption("buyer");
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await page.getByRole("button", { name: "Chọn lịch tham quan" }).click();
  await expect(
    page.getByRole("combobox", { name: "Căn quan tâm" }),
  ).toHaveValue("A0302");
  const date =
    new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10) + "T14:30";
  await page.getByLabel("Ngày giờ tham quan").fill(date);
  await page.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await page.getByRole("link", { name: "Xem lịch hẹn của tôi" }).click();
  const visits = page.getByRole("row").filter({ hasText: "A0302" });
  if (process.env.NEXT_PUBLIC_ARVESSA_V5 !== "0") {
    await page.waitForURL("**/buyer/appointments?visit=*");
    const saved = new URL(page.url()).searchParams.get("visit")!;
    expect(saved).toBeTruthy();
    await expect(visits).toHaveCount(1);
    await expect(visits).toContainText(saved);
    await page.getByRole("button", { name: "Xem tất cả lịch" }).click();
  }
  await expect(visits).toHaveCount(2);
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption("manager");
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible();
  await page.goto("/crm/appointments");
  await expect(visits).toHaveCount(2);
  expect(errors).toEqual([]);
});
test("Bản vẽ xuất độc lập và đăng ký tư vấn đúng căn", async ({ page }) => {
  await page.goto("/properties/A0302");
  const event = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải mặt bằng SVG" }).click();
  const file = await event;
  expect(file.suggestedFilename()).toBe("ARVESSA-A0302.svg");
  const svg = await readFile(await file.path(), "utf8");
  expect(svg).toContain("Phòng khách");
  expect(svg).not.toContain("localhost");
  expect(svg).not.toContain("127.0.0.1");
  await page.goto("/properties/B0402");
  await page.getByRole("link", { name: "Đăng ký tư vấn" }).click();
  await expect(page.getByText(/Tư vấn căn B0402/)).toBeVisible();
  const submit = page.getByRole("button", { name: "Lưu yêu cầu tư vấn demo" });
  await submit.click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "email hợp lệ",
  );
  await page.getByLabel("Tên demo").fill("Phạm Đăng Khoa");
  await page.getByLabel("Email demo").fill("khoa@example.test");
  await page.getByLabel("Bạn muốn tìm hiểu điều gì?").fill("Hướng ban công");
  await submit.click();
  await expect(page.getByText("Đã ghi nhận trong demo.")).toBeVisible();
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption("manager");
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible();
  await page.goto("/crm/leads");
  await page.getByLabel("Tìm trong bảng").fill("pham dang khoa");
  await expect(page.getByRole("table")).toContainText("Phạm Đăng Khoa");
});

test("quay về từ tour giữ mô hình trong khung nhìn và gỡ ảnh chờ sau khi tải GLB", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/showroom?scene=A0302&view=tour&room=living&unit=A0302");
  await expect(page.locator(".flagship-tour canvas")).toHaveAttribute(
    "data-room",
    "living",
  );
  const back = page.getByRole("button", { name: /Về mô hình căn/ });
  await back.evaluate((e) =>
    e.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/A0302(-balanced|-light)?\.glb$/, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await back.click();
    await expect(
      page.locator('.flagship-loading[data-preview="A0302"]'),
    ).toBeVisible();
    await expect(page.getByTestId("flagship-model")).toBeInViewport({
      ratio: 0.7,
    });
  } finally {
    release();
  }
  const model = page.getByTestId("flagship-model");
  await expect(model).toHaveAttribute("data-loaded", "true", {
    timeout: 30000,
  });
  await expect(page.locator(".flagship-loading")).toHaveCount(0);
  await page.getByRole("button", { name: /Về sa bàn/ }).click();
  await expect(model.locator("canvas")).toHaveAttribute(
    "aria-label",
    /Stillwater/,
    { timeout: 30000 },
  );
  await expect(model).toBeInViewport({ ratio: 0.7 });
});

test("Trình diễn A0302 · mở từ tháp, đổi sáng, xem phòng và trở lại", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/showroom?view=cinema");
  const cinema = page.locator("main.cinema");
  await expect(cinema).toHaveAttribute("data-motion", "reduced");
  await expect(cinema.getByText("Tự trình diễn")).toHaveCount(0);
  const visit = cinema.getByRole("button", { name: "Vào A0302" });
  await visit.click({ timeout: 30000 });
  await expect(cinema).toHaveAttribute("data-inside", "true", {
    timeout: 30000,
  });
  await cinema.getByRole("button", { name: "Ban ngày" }).click();
  await expect(cinema.locator(".apartment .flagship-model")).toHaveAttribute(
    "data-daylight",
    "midday",
  );
  await cinema.getByLabel("Chọn phòng để tham quan").selectOption("kitchen");
  await expect(cinema.locator("dialog canvas")).toHaveAttribute(
    "data-room",
    "kitchen",
    { timeout: 15000 },
  );
  await page.keyboard.press("Escape");
  await expect(cinema.getByRole("dialog")).toHaveCount(0);
  await cinema.getByText("Về tháp").click();
  await expect(visit).toBeEnabled();
  await expect(cinema.locator(".apartment")).toHaveCount(0);
});
