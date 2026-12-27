import { test, expect, type Page } from "@playwright/test";

async function demoSignIn(page: Page, role: string) {
  await page.goto("/sign-in");
  await page
    .getByLabel("Vai trò trình diễn", { exact: true })
    .selectOption(role);
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await expect(page.locator(".workspace-heading")).toBeVisible();
}

test("P0.3 & P2.1 · mobile-first /sign-in, /projects directory, map-first aerial, 6-story showroom", async ({
  page,
}) => {
  // 1. Mobile /sign-in must place email & submit above 844px fold
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
  const emailBox = await page.locator('input[type="email"]').first().boundingBox();
  const submitBox = await page.locator('button[type="submit"]').first().boundingBox();
  expect(emailBox).not.toBeNull();
  expect(submitBox).not.toBeNull();
  expect(emailBox!.y + emailBox!.height).toBeLessThan(844);
  expect(submitBox!.y + submitBox!.height).toBeLessThan(844);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);

  // 2. /explorer?mode=aerial on mobile 390x844 has zero button clipping
  await page.goto("/explorer?mode=aerial", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".river-mp")).toBeVisible({ timeout: 15000 });
  const topButtons = await page
    .locator(".river-topbar button, .river-topbar a")
    .evaluateAll((els) =>
      els
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => el.getBoundingClientRect().right),
    );
  for (const right of topButtons) {
    expect(right).toBeLessThanOrEqual(390.5);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBe(true);

  // 3. Desktop /projects equal comparison & /showroom 6-story Tower A/B switch
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".project-dir-card")).toHaveCount(3);
  await expect(page.locator("main")).toContainText("The Stillwater");
  await expect(page.locator("main")).toContainText("Cedar House");
  await expect(page.locator("main")).toContainText("Horizon Bay");

  await page.goto("/showroom", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".sig-bg-plate").first()).toHaveAttribute(
    "src",
    /stillwater-hero-landscape\.webp/,
  );
  await page.getByRole("button", { name: "Tháp B", exact: true }).click();
  await expect(page.locator(".sig-floor-card")).toContainText("B0302");
  await expect(page.locator(".sig-floor-card")).toContainText("Mặt bằng 2D");
});

test("P1.1 & P1.2 · Twenty saved views/drawer, Midday 500M/480M/20M variance, E01/E08 workflows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });

  // Twenty CRM Sales Desk: Saved views above fold + Table/Kanban/Calendar + non-blocking right drawer
  await demoSignIn(page, "sales");
  const viewBarBox = await page.locator(".tw-view-bar").first().boundingBox();
  expect(viewBarBox).not.toBeNull();
  expect(viewBarBox!.y).toBeLessThan(460);
  await page.getByRole("tab", { name: /Kanban/i }).click();
  await expect(page.locator(".tw-kanban-row")).toBeVisible();
  await page.getByRole("tab", { name: /Lịch/i }).click();
  await expect(page.locator(".tw-timeline-list")).toBeVisible();
  await page.getByRole("tab", { name: /Bảng/i }).click();
  await page.locator(".tw-inline-open").first().click();
  await expect(page.locator(".tw-side-drawer")).toBeVisible();

  // Midday Finance & Controller: KPIs above fold + 500M due vs 480M received = 20M variance
  await page.getByLabel("Chuyển vai trò demo").selectOption("finance");
  const kpiTop = await page.locator(".md-kpi-grid").first().boundingBox();
  expect(kpiTop).not.toBeNull();
  expect(kpiTop!.y).toBeLessThan(460);
  await expect(page.locator(".md-desk")).toContainText("500.000.000");
  await expect(page.locator(".md-desk")).toContainText("480.000.000");
  await expect(page.locator(".md-desk")).toContainText("20.000.000");
  await page.getByRole("button", { name: /Xác nhận 1 phần/i }).click();
  await expect(page.locator(".md-feedback")).toContainText(/480|một phần|xác nhận|thiếu/i);

  // Independent R12 Finance Controller approves variance
  await page.getByLabel("Chuyển vai trò demo").selectOption("finance_controller");
  await page.getByRole("button", { name: /Kiểm soát xác nhận độc lập/i }).click();
  await expect(page.locator(".md-feedback")).toContainText(/Kiểm soát tài chính|xác nhận/i);

  // R01 Executive approves B0402 650M discount (> R02 500M limit), then R08 Sales Admin publishes
  await page.getByLabel("Chuyển vai trò demo").selectOption("executive");
  await expect(page.locator(".md-desk")).toContainText("B0402");
  await page.getByRole("button", { name: "Phê duyệt giá", exact: true }).first().click();
  await expect(page.locator(".md-feedback")).toContainText(/Đã duyệt giá mới căn B0402/i);

  await page.getByLabel("Chuyển vai trò demo").selectOption("sales_admin");
  await page
    .locator("tr", { hasText: "B0402" })
    .getByRole("button", { name: /Mở giỏ & áp dụng giá/i })
    .click();
  await expect(page.locator(".md-feedback")).toContainText(/Đã áp dụng giá.*B0402/i);

  // R17 Agency isolated portal: allocation table shows only Saigon Premier, NOT Westlake/C0201
  await page.getByLabel("Chuyển vai trò demo").selectOption("agency");
  await expect(page.locator(".md-desk table")).toContainText("B0201");
  await expect(page.locator(".md-desk table")).not.toContainText("Westlake");
  await expect(page.locator(".md-desk")).not.toContainText("C0201");
  await expect(page.getByLabel("Chọn căn thuộc giỏ đại lý").locator("option")).toHaveCount(4);
  await expect(page.getByRole("button",{name:"Đăng ký khách vào giỏ"})).toBeDisabled();
});
