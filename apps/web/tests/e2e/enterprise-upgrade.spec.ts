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
  test("Landing page hero video, SoundBar, closing sections & Obsidian footer", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1600);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);

    // SoundBar toggle present and defaults to off
    const soundBtn = page.getByRole("button", { name: "Bật âm thanh" });
    await expect(soundBtn).toBeVisible();
    await soundBtn.click();
    await expect(page.getByRole("button", { name: "Tắt âm thanh" })).toBeVisible();
    await capture(page, "r3-landing-hero-1440.png");

    // Scroll to FAQ + Invitation + Footer closing
    await page.locator(".atelier-perspectives").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await capture(page, "r3-landing-perspectives-1440.png");

    await page.locator(".atelier-faq-band").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await page.locator(".faq-row button").nth(1).click();
    await expect(page.locator(".faq-answer")).toBeVisible();

    await page.locator(".arvessa-obsidian-footer").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await capture(page, "r3-landing-footer-1440.png");

    // Mobile landing hero
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobileOverflow).toBe(false);
    await capture(page, "r3-landing-mobile-390.png");
  });

  test("Signature Showroom: Tower 9B, Cutaway Day/Night, Penthouse PH 20, Arrival & 360° modal", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/showroom", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".sig-showroom")).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(900);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    await capture(page, "r3-showroom-tower-1440.png");

    // Open cutaway day
    await page.getByRole("button", { name: /Mở mặt cắt/i }).click();
    await page.waitForTimeout(700);
    await capture(page, "r3-showroom-cutaway-day-1440.png");

    // Drag time slider to night (value 100)
    const slider = page.locator(".sig-showroom input[type='range']").first();
    if (await slider.count()) {
      await slider.fill("100");
      await slider.dispatchEvent("input");
      await page.waitForTimeout(500);
      await capture(page, "r3-showroom-cutaway-night-1440.png");
    }

    // Open 360° modal via room pin 01
    const pinBtn = page.locator(".sig-room-pin").first();
    if (await pinBtn.count()) {
      await pinBtn.click();
      await page.waitForTimeout(500);
      await capture(page, "r3-showroom-360-1440.png");
      const closeBtn = page.locator(".sig-pano-close");
      if (await closeBtn.count()) await closeBtn.click();
      await page.waitForTimeout(250);
    }

    // Penthouse mode
    await page.getByRole("button", { name: /^PENTHOUSE$/i }).click();
    await page.waitForTimeout(600);
    await capture(page, "r3-showroom-penthouse-1440.png");

    // Arrival mode
    await page.getByRole("button", { name: /^ARRIVAL$/i }).click();
    await page.waitForTimeout(600);
    await capture(page, "r3-showroom-arrival-1440.png");
  });

  test("Aerial Masterplan (/explorer?mode=aerial) filters & WebGL switch", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/explorer?mode=aerial", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".river-mp").first()).toBeVisible({
      timeout: 15000,
    });
    await page.waitForTimeout(700);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
    await capture(page, "r3-masterplan-aerial-1440.png");

    // Switch to WebGL 3D explorer
    await page.getByRole("button", { name: /Mô hình khối 3D|WebGL/i }).first().click();
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });
  });

  test("Showroom 3D WebGL HUD polish, glass card, solar bar & mobile responsiveness", async ({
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
    await capture(page, "r3-webgl-tower-1440.png");

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(800);
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(mobileOverflow).toBe(false);
    await capture(page, "r3-webgl-mobile-390.png");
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
    await capture(page, "r3-property-detail-1440.png");
  });

  test("Sign-in Arrival stage, Live-Ops preset & 9-Role Executive Dashboards + axe", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".auth-telemetry-strip")).toBeVisible();
    await page.waitForTimeout(600);
    await capture(page, "r3-signin-1440.png");

    await page.getByLabel("Vai trò trình diễn").selectOption("admin");
    await page.getByRole("button", { name: "Vào không gian demo" }).click();
    await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".exec-deck")).toBeVisible();
    await capture(page, "r3-role-admin-1440.png");

    // Load live-ops via topbar ops popover
    await page.locator(".ops-trigger").click();
    await expect(page.locator(".ops-panel")).toBeVisible();
    await page.getByRole("button", { name: /Vận hành đầy đủ \(Live Ops\)/i }).click();
    await page.waitForTimeout(800);

    // Switch to Sales dashboard
    await page.getByLabel("Chuyển vai trò demo").selectOption("sales");
    await expect(page).toHaveURL(/\/crm\/dashboard/);
    await expect(page.locator(".exec-deck")).toBeVisible();
    await capture(page, "r3-role-sales-1440.png");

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
    await capture(page, "r3-role-buyer-1440.png");

    // Check Buyer profile PDPL DSR submission
    await page.goto("/buyer/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Yêu cầu chủ thể dữ liệu")).toBeVisible();
    await page.getByLabel("Lý do yêu cầu PDPL").fill("Kiểm thử trích xuất dữ liệu PDPL");
    await page.getByRole("button", { name: "Gửi yêu cầu" }).click();
    await expect(page.getByText("Kiểm thử trích xuất dữ liệu PDPL")).toBeVisible();

    // Check Finance dashboard & payments pool meter & immutable ledger
    await page.getByLabel("Chuyển vai trò demo").selectOption("finance");
    await expect(page).toHaveURL(/\/crm\/dashboard/);
    await expect(page.locator(".exec-deck")).toBeVisible();
    await capture(page, "r3-role-finance-1440.png");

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

    // Check Dark Mode visual capture on Finance dashboard
    await page.goto("/crm/dashboard", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    await page.waitForTimeout(400);
    await capture(page, "r3-role-finance-dark-1440.png");
    await page.evaluate(() => document.documentElement.removeAttribute("data-theme"));

    // Check Legal contracts handover & snag panel
    await page.getByLabel("Chuyển vai trò demo").selectOption("legal");
    await page.goto("/crm/contracts", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Bàn giao & danh sách tồn tại")).toBeVisible();
  });
});
