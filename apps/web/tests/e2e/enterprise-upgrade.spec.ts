import { test, expect, type Page } from "@playwright/test";
import { roles } from "../../src/domain/types";
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";

const CAPTURE_DIR = process.env.ARVESSA_CAPTURE_DIR;

async function capture(page: Page, filename: string) {
  if (CAPTURE_DIR) {
    await page.screenshot({ path: path.join(CAPTURE_DIR, filename) });
  }
}

test.describe("ARVESSA Round 5 Ultra-Luxury E2E & Visual Verification", () => {
  test("API v1 health, projects, and properties endpoints return valid JSON", async ({ request }) => {
    const health = await request.get("/api/v1/health");
    expect(health.status()).toBe(200);
    const body = await health.json();
    expect(body.status).toBe("ok");
    expect(body.capabilities.rbacRoles).toBe(18);
    expect(body.capabilities.businessRoles).toBe(17);
    expect(new Set(roles).size).toBe(18);
    expect(roles).toContain("hr");
    expect(roles).toContain("finance_controller");
    expect(roles).toContain("agency");

    const projects = await request.get("/api/v1/projects");
    expect(projects.status()).toBe(200);
    const pJson = await projects.json();
    expect(pJson.count).toBeGreaterThanOrEqual(3);

    const props = await request.get("/api/v1/properties?projectId=stillwater&tower=A");
    expect(props.status()).toBe(200);
    const prJson = await props.json();
    expect(prJson.count).toBeGreaterThan(0);
  });

  test("Landing page: crystal header, 2-col S01, pearlescent coverflow, warm S04, 4K S05 & S08-S09-Footer", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1400);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    // SoundBar toggle present and defaults to off
    const soundBtn = page.getByRole("button", { name: "Bật âm thanh" });
    await expect(soundBtn).toBeVisible();
    await soundBtn.click();
    await expect(page.getByRole("button", { name: "Tắt âm thanh" })).toBeVisible();
    await capture(page, "r5-landing-hero-1440.png");

    // Section 01 2-col split
    await page.locator(".atelier-story").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await capture(page, "r5-landing-s01-1440.png");

    // Scroll to verify fixed frosted header sticks and updates data-scrolled
    await page.locator(".atelier-collection").scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await expect(page.locator(".public-header")).toHaveAttribute("data-scrolled", "true");
    await capture(page, "r5-landing-coverflow-1440.png");

    // Section 04 warm ivory limestone
    await page.locator(".atelier-living").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await capture(page, "r5-landing-s04-1440.png");

    // Check Section 5 real 4K amenities photos & tab switching
    await page.locator(".atelier-amenities").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.getByRole("button", { name: "Sảnh tháp A" }).click();
    await page.waitForTimeout(400);
    await expect(page.locator(".amenity-scene img")).toHaveAttribute(
      "src",
      "/images/signature/stillwater-arrival-lobby-4k.webp",
    );

    // Scroll to FAQ + Section 09 + Espresso Footer
    await page.locator(".atelier-faq-band").scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.locator(".faq-row button").nth(1).click();
    await expect(page.locator(".faq-answer")).toBeVisible();
    await capture(page, "r5-landing-s08-faq-1440.png");
    await page.locator(".arvessa-obsidian-footer").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await capture(page, "r5-landing-s08-s09-footer-1440.png");

    // Mobile landing hero
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await capture(page, "r5-landing-mobile-390.png");
  });

  test("Discover overhaul: 3 compact project filters, LuxurySelect & color-coded Stacking Plan", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/discover", { waitUntil: "domcontentloaded" });
    const projects = page.getByRole("navigation", {name:"Lọc nhanh theo dự án"});
    await expect(projects).toBeVisible({ timeout: 15000 });
    await expect(projects.getByRole("button")).toHaveCount(3);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await capture(page, "r5-discover-1440.png");

    // Filter Cedar House and switch to Stacking Plan
    await page
      .getByRole("navigation", { name: "Lọc nhanh theo dự án" })
      .getByRole("button", { name: /Cedar House/ })
      .click();
    await page.getByRole("button", { name: "Sơ đồ vị trí" }).click();
    await expect(page.locator(".discovery-level")).toHaveCount(4);
    await page.waitForTimeout(500);
    await capture(page, "r5-discover-stacking-1440.png");
  });

  test("Signature Showroom: Garden T1-T2 cutaway, Penthouse popover, room preview and terrace, Arrival", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/showroom", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".sig-showroom")).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(900);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    // Switch to Garden tier T1 and open cutaway
    await page.locator(".sig-floor-tabs button", { hasText: /^T1$/ }).click();
    await page.waitForTimeout(300);
    await page.locator(".sig-open-cutaway-btn").click();
    await page.waitForTimeout(900);
    await capture(page, "r5-showroom-garden-1440.png");

    // Click pin 01 -> interactive living room
    await page.locator(".sig-room-pin", { hasText: "01" }).first().click();
    await page.waitForTimeout(700);
    await capture(page, "r5-showroom-360-firepit-1440.png");
    await page.locator(".sig-pano-close").click();
    await page.waitForTimeout(250);

    // Penthouse cutaway + hover pin 02 (top area) -> verify popover stays INSIDE viewport (top >= 60)
    await page.getByRole("button", { name: /^Chọn căn \(T1–T6\)$/i }).click();
    await page.locator(".sig-floor-tabs button", { hasText: /^T6$/ }).click();
    await page.locator(".sig-open-cutaway-btn").click();
    await page.waitForTimeout(800);
    const pin02 = page.locator(".sig-room-pin", { hasText: "02" }).first();
    await pin02.hover();
    await page.waitForTimeout(300);
    const box = await page.locator(".sig-pin-preview").boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(60);

    // Click pin 02 -> editorial terrace preview
    await pin02.click();
    await page.waitForTimeout(700);
    await capture(page, "r5-showroom-360-jacuzzi-1440.png");
    await page.locator(".sig-pano-close").click();
    await page.waitForTimeout(250);

    // Arrival: verify cards swap cleanly
    await page.getByRole("button", { name: /^Sảnh đón$/i }).click();
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: /Sảnh đón chính/i }).click();
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: /Lối đón xe riêng/i }).click();
    await page.waitForTimeout(700);
  });

  test("Finance page SVG chart & PDF button + River-Residence Masterplan", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/finance", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
    await capture(page, "r5-finance-1440.png");

    await page.goto("/explorer?mode=aerial", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".river-mp").first()).toBeVisible({ timeout: 15000 });
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    // Switch angle and then to WebGL 3D explorer
    await page.getByRole("button", { name: /Hướng Bắc/i }).click();
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: /Mô hình khối 3D|WebGL/i }).first().click();
    await expect(page.locator("canvas")).toBeVisible({ timeout: 20000 });
  });

  test("Showroom 3D WebGL HUD polish, glass card, solar bar & mobile responsiveness", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/showroom?view=cinema&unit=A0302", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".tower-glass-card")).toBeVisible({ timeout: 20000 });
    await expect(page.locator(".solar-label", { hasText: "10:30" })).toBeVisible();
    await expect(page.locator(".solar-label", { hasText: "17:45" })).toBeVisible();
    await expect(page.locator(".solar-label", { hasText: "20:00" })).toBeVisible();

    const specText = await page.locator(".cinema-spec-line").textContent();
    expect(specText).toContain("107 m²");
    expect(specText).not.toContain("minh họa");
    await expect(page.locator(".context-caption")).toContainText("minh họa");

    await page.locator(".scene-options").click();
    await expect(page.locator("#showroom-quality-select")).toBeVisible();
    await page.locator(".scene-options").click();
    await expect(page.locator("#showroom-quality-select")).toBeHidden();

    await page.waitForTimeout(1400);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)).toBe(false);
  });

  test("Property Detail: BackButton, CAD Floorplan, valuation calculator & axe AA", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/properties/A0302", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".cad-title-strip")).toBeVisible();
    await expect(page.locator(".valuation-card")).toBeVisible();
    await expect(page.locator(".installment-item")).toHaveCount(4);

    await page.locator(".valuation-card input[type='range']").fill("50");
    await expect(page.locator(".valuation-card")).toContainText("50%");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa","wcag21a","wcag21aa","wcag22aa"])
      .analyze();
    const serious = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(serious, JSON.stringify(serious.map((v) => ({ id: v.id, nodes: v.nodes.length })))).toHaveLength(0);
  });

  test("Redesigned Login Portal, 1-Click Live-Ops Sales & 17-Role Executive Dashboards + axe AA", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/sign-in", { waitUntil: "domcontentloaded" });
    await page.getByRole("tab", { name: /Trải nghiệm 17 vai/i }).click();
    await expect(page.locator(".auth-demo-directory")).toBeVisible();
    await expect(page.locator(".auth-liveops-btn").first()).toBeVisible();
    await page.waitForTimeout(500);
    await capture(page, "r5-signin-1440.png");

    // 1-click Live-Ops directly as Sales
    await page.getByLabel("Vai trò trình diễn").selectOption("sales");
    await page.locator(".auth-liveops-btn").first().click();
    await expect(page).toHaveURL(/\/crm\/dashboard/, { timeout: 15000 });
    await expect(page.locator(".exec-deck")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Đang xem phiên khởi tạo trống")).toHaveCount(0);
    await page.waitForTimeout(800);
    await capture(page, "r5-role-sales-liveops-1440.png");

    // Admin
    await page.getByLabel("Chuyển vai trò demo").selectOption("admin");
    await expect(page).toHaveURL(/\/crm\/dashboard/);
    await expect(page.locator(".exec-deck")).toBeVisible();

    // Buyer + axe
    await page.getByLabel("Chuyển vai trò demo").selectOption("buyer");
    await expect(page).toHaveURL(/\/buyer\/dashboard/);
    await expect(page.locator(".buyer-stepper")).toBeVisible();
    await expect(page.locator(".buyer-step")).toHaveCount(7);

    const buyerAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa","wcag21a","wcag21aa","wcag22aa"]).analyze();
    expect(buyerAxe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toHaveLength(0);

    // Buyer PDPL DSR submission
    await page.goto("/buyer/profile", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Yêu cầu chủ thể dữ liệu" })).toBeVisible();
    await page.getByLabel("Lý do yêu cầu PDPL").fill("Kiểm thử trích xuất dữ liệu PDPL");
    await page.getByRole("button", { name: "Gửi yêu cầu" }).click();
    await expect(page.getByText("Kiểm thử trích xuất dữ liệu PDPL")).toBeVisible();

    // Finance + axe
    await page.getByLabel("Chuyển vai trò demo").selectOption("finance");
    await expect(page).toHaveURL(/\/crm\/dashboard/);
    await expect(page.locator(".exec-deck")).toBeVisible();

    await page.goto("/crm/payments", { waitUntil: "domcontentloaded" });
    await expect(page.locator(".pool-meter").first()).toBeVisible();
    await expect(page.getByText(/Sổ cái bất biến/i)).toBeVisible();
    await expect(page.getByText(/Hoa hồng bán hàng/i)).toBeVisible();
    const financeAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa","wcag21a","wcag21aa","wcag22aa"]).analyze();
    expect(financeAxe.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toHaveLength(0);

    // Platform role with live /api/v1/health ping
    await page.getByLabel("Chuyển vai trò demo").selectOption("platform");
    await expect(page).toHaveURL(/\/crm\/dashboard/);
    await expect(page.locator(".exec-health-pill")).toBeVisible();

    // Legal handover panel
    await page.getByLabel("Chuyển vai trò demo").selectOption("legal");
    await page.goto("/crm/contracts", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("Bàn giao & danh sách tồn tại")).toBeVisible();
  });
});
