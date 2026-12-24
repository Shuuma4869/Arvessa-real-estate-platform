import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";

const CAPTURE_DIR = process.env.ARVESSA_CAPTURE_DIR;

async function capture(page: Page, filename: string) {
  if (CAPTURE_DIR) {
    await page.screenshot({ path: path.join(CAPTURE_DIR, filename) });
  }
}

test.describe("ARVESSA Enterprise Upgrade E2E & Visual Verification", () => {
  test("Landing page renders cleanly at 1440px with zero overflow", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1500);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    await capture(page, "landing-1440.png");
  });

  test("Showroom 3D HUD polish, glass card, solar bar & mobile responsiveness", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/showroom?view=cinema&unit=A0302", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".tower-glass-card")).toBeVisible({ timeout: 20000 });
    await expect(page.locator(".solar-label", { hasText: "10:30" })).toBeVisible();
    await expect(page.locator(".solar-label", { hasText: "17:45" })).toBeVisible();
    await expect(page.locator(".solar-label", { hasText: "20:00" })).toBeVisible();

    // Verify separated spec line and context caption (no concatenation)
    const specText = await page.locator(".cinema-spec-line").textContent();
    expect(specText).toContain("107 m²");
    expect(specText).not.toContain("minh họa");
    await expect(page.locator(".context-caption")).toContainText("minh họa");

    // Toggle scene-options quality popover
    await page.locator(".scene-options").click();
    await expect(page.locator("#showroom-quality-select")).toBeVisible();
    await page.locator(".scene-options").click();
    await expect(page.locator("#showroom-quality-select")).toBeHidden();

    await page.waitForTimeout(1500);
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(desktopOverflow).toBe(false);
    await capture(page, "showroom-tower-1440.png");

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobileOverflow).toBe(false);
    await capture(page, "showroom-mobile-390.png");
  });

  test("Property Detail renders valuation calculator, 4-installment schedule & passes axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/properties/A0302", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".valuation-card")).toBeVisible();
    await expect(page.locator(".installment-item")).toHaveCount(4);

    // Adjust slider and verify loan updates
    await page.locator(".valuation-card input[type='range']").fill("50");
    await expect(page.locator(".valuation-card")).toContainText("50%");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(serious, JSON.stringify(serious.map((v) => ({ id: v.id, nodes: v.nodes.length })))).toHaveLength(0);

    await page.locator(".valuation-card").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await capture(page, "property-detail-1440.png");
  });

  test("Live-Ops preset populates Buyer Stepper, Finance Pool, Handover & PDPL DSR", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
    await page.getByLabel("Vai trò trình diễn").selectOption("admin");
    await page.getByRole("button", { name: "Vào không gian demo" }).click();
    await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible({ timeout: 15000 });

    // Load live-ops via topbar ops popover
    await page.locator(".ops-trigger").click();
    await expect(page.locator(".ops-panel")).toBeVisible();
    await page.getByRole("button", { name: /Vận hành đầy đủ \(Live Ops\)/i }).click();
    await page.waitForTimeout(800);

    // Switch to Buyer via role select
    await page.getByLabel("Chuyển vai trò demo").selectOption("buyer");
    await expect(page).toHaveURL(/\/buyer\/dashboard/);
    await expect(page.locator(".buyer-stepper")).toBeVisible();
    await expect(page.locator(".buyer-step")).toHaveCount(7);

    const buyerAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const buyerSerious = buyerAxe.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(buyerSerious, JSON.stringify(buyerSerious.map((v) => v.id))).toHaveLength(0);
    await capture(page, "buyer-liveops-1440.png");

    // Check Buyer profile PDPL DSR submission
    await page.goto("/buyer/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Yêu cầu chủ thể dữ liệu")).toBeVisible();
    await page.getByLabel("Lý do yêu cầu PDPL").fill("Kiểm thử trích xuất dữ liệu PDPL");
    await page.getByRole("button", { name: "Gửi yêu cầu" }).click();
    await expect(page.getByText("Kiểm thử trích xuất dữ liệu PDPL")).toBeVisible();

    // Check Finance payments pool meter & immutable ledger
    await page.getByLabel("Chuyển vai trò demo").selectOption("finance");
    await expect(page).toHaveURL(/\/crm\/dashboard/);
    await page.goto("/crm/payments", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".pool-meter").first()).toBeVisible();
    await expect(page.getByText(/Sổ cái bất biến/i)).toBeVisible();
    await expect(page.getByText(/Hoa hồng bán hàng/i)).toBeVisible();

    const financeAxe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const financeSerious = financeAxe.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(financeSerious, JSON.stringify(financeSerious.map((v) => v.id))).toHaveLength(0);
    await capture(page, "finance-liveops-1440.png");

    // Check Legal contracts handover & snag panel
    await page.getByLabel("Chuyển vai trò demo").selectOption("legal");
    await page.goto("/crm/contracts", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Bàn giao & danh sách tồn tại")).toBeVisible();
  });
});
