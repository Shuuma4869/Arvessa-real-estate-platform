import { test, expect, type Page } from "@playwright/test";
async function live(page: Page, role: string) {
  await page.goto("/sign-in");
  await page
    .getByLabel("Vai trò trình diễn", { exact: true })
    .selectOption(role);
  await page.locator(".auth-liveops-btn").first().click();
  await expect(page.locator(".workspace-heading")).toBeVisible();
}
test("06,10,25 · separate tab data and reachable mobile search", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.waitForFunction(() => localStorage.getItem("arvessa.demo.v1"));
  const baseline = await page.evaluate(() =>
    localStorage.getItem("arvessa.demo.v1"),
  );
  await live(page, "sales");
  for (const width of [320, 360, 390, 414, 768, 844]) {
    await page.setViewportSize({ width, height: width === 844 ? 390 : 844 });
    await page.locator(".search-trigger").click({ timeout: 3000 });
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.reload();
  await page.getByText("Về dữ liệu chính", { exact: true }).click();
  await expect(page.getByText("Đang xem phiên khởi tạo trống")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("arvessa.demo.v1")),
  ).toBe(baseline);
  await page.getByRole("button", { name: "Nạp Live Ops" }).click();
  await expect(
    page.getByText("Về dữ liệu chính", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("arvessa.demo.v1")),
  ).toBe(baseline);
});
test("01,07,08,09,21 · choose one transaction, handle DSR then handover", async ({
  page,
}) => {
  await live(page, "buyer");
  const selector = page.getByLabel("Hồ sơ đang xem");
  const b = await selector
    .locator("option", { hasText: "B0401" })
    .getAttribute("value");
  await selector.selectOption(b!);
  await expect(page.locator(".exec-buyer")).toContainText("B0401");
  await page.locator(".buyer-step").nth(4).click();
  await expect(page).toHaveURL(/payments.*record=/);
  await expect(page.locator("main")).toContainText("B0401");
  await expect(page.locator("main")).not.toContainText("A0204");
  await page.goto("/buyer/payments");
  await expect(page.getByText("Lịch thanh toán của tôi")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /Sổ cái bất biến|Hoa hồng bán hàng|Đảo bút toán/,
  );
  await page.goto("/buyer/profile");
  await page.getByLabel("Lý do yêu cầu PDPL").fill("Thử hai hồ sơ");
  await page.getByRole("button", { name: "Gửi yêu cầu" }).click();
  await expect(page.getByText("Thử hai hồ sơ")).toBeVisible();
  await page.getByLabel("Chuyển vai trò demo").selectOption("legal");
  await page.waitForURL("**/crm/dashboard");
  await page.goto("/crm/contracts");
  const notes = page.getByLabel(/Ghi chú giải quyết PDPL/);
  await expect(notes).toHaveCount(2);
  await notes.first().fill("Rà soát độc lập");
  await expect(notes.last()).toHaveValue("");
  await page
    .locator("#privacy")
    .getByRole("button", { name: "Hoàn tất" })
    .first()
    .click();
  await expect(notes).toHaveCount(1);
  await expect(notes.first()).toHaveValue("");
  await page.getByLabel("Chuyển vai trò demo").selectOption("support");
  await page.waitForURL("**/crm/dashboard");
  await page.goto("/crm/support");
  await expect(page.locator("#delivery")).toContainText("A0204");
  await page.getByLabel("Mức độ", { exact: true }).selectOption("HIGH");
  await page.getByLabel("Mô tả tồn tại").fill("Kiểm tra cửa");
  await page.getByRole("button", { name: "Thêm tồn tại" }).click();
  await expect(page.locator("#delivery")).toContainText("Kiểm tra cửa");
});
test("11,13,34 · direct navigation, compare and closed project", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/compare");
  await page.getByRole("button", { name: /So sánh mẫu/ }).click();
  await expect(page.getByRole("table")).toContainText("A0303");
  await page.reload();
  await expect(page.getByRole("table")).toContainText("A0302");
  await page.goto("/properties/D0101");
  await expect(page.getByText(/Chưa mở giữ căn/)).toBeVisible();
  await expect(page.locator('a[href^="/reserve/"]')).toHaveCount(0);
  expect(errors).toEqual([]);
  for (const prefix of ["projects", "properties", "journal", "reserve"])
    expect((await page.goto("/" + prefix + "/nonexistent"))?.status()).toBe(
      404,
    );
});
test("14–16 · penthouse never borrows A0302 and unavailable WebGL returns to room", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...args: unknown[]) {
        return kind.includes("webgl")
          ? null
          : Reflect.apply(original, this, [kind, ...args]);
      },
    });
  });
  await page.goto("/showroom");
  await page.locator(".sig-floor-tabs button", { hasText: /^T6$/ }).click();
  await page.locator(".sig-open-cutaway-btn").click();
  const pin = page.locator(".sig-room-pin").nth(1);
  await pin.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(/Jacuzzi/i);
  await expect(page.locator(".sig-pano-mode-btn")).toHaveCount(0);
  for (const key of ["Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    expect(
      await dialog.evaluate((el) => el.contains(document.activeElement)),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(pin).toBeFocused();
  await page.goto("/showroom");
  await page.locator(".sig-floor-tabs button", { hasText: "T3" }).click();
  await page.locator(".sig-open-cutaway-btn").click();
  await page.locator(".sig-room-pin").first().click();
  await page.locator(".sig-pano-mode-btn").click();
  await expect(dialog.getByRole("status")).toContainText("Không tải được");
  await expect(dialog).toContainText("Phòng khách");
});
test("N01–N11 · responsive layout non-overlap, dark parity, HR deck, and formatted filters", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 667 });
  await page.goto("/");
  const ctaBoxes = await page.locator(".arrival-links a").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, width: r.width };
    }),
  );
  expect(ctaBoxes.length).toBeGreaterThanOrEqual(2);
  for (const box of ctaBoxes) {
    expect(box.right).toBeLessThanOrEqual(320.5);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/showroom");
  await expect(page).toHaveTitle(/^Phòng trưng bày The Stillwater \| ARVESSA$/);
  await expect(
    page.getByRole("link", { name: /Mở mô hình 3D WebGL/i }),
  ).toBeVisible();
  await page.locator(".sig-open-cutaway-btn").click();
  await expect(page.locator(".sig-back-pill")).toBeVisible();
  const showroomBoxes = await page.evaluate(() => ({
    bar: document.querySelector(".sig-topbar")!.getBoundingClientRect(),
    back: document.querySelector(".sig-back-pill")!.getBoundingClientRect(),
    dd: document.querySelector(".sig-floor-dropdown")!.getBoundingClientRect(),
  }));
  expect(showroomBoxes.back.top).toBeGreaterThanOrEqual(
    showroomBoxes.bar.bottom - 1,
  );
  expect(showroomBoxes.dd.top).toBeGreaterThanOrEqual(
    showroomBoxes.bar.bottom - 1,
  );

  await page.goto("/about");
  const aboutBoxes = await page.evaluate(() => ({
    header: document.querySelector(".public-header")!.getBoundingClientRect(),
    eyebrow: document
      .querySelector(".public-article .eyebrow")!
      .getBoundingClientRect(),
  }));
  expect(aboutBoxes.eyebrow.top).toBeGreaterThanOrEqual(
    aboutBoxes.header.bottom - 1,
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/appointments?property=B0402&light=golden");
  const apptBoxes = await page.evaluate(() => {
    const primary = document
      .querySelector(".editorial-split .actions .button")!
      .getBoundingClientRect();
    const other = document
      .querySelector(".editorial-split .actions .underlined-link")!
      .getBoundingClientRect();
    return { primary, other };
  });
  const separated =
    apptBoxes.primary.right <= apptBoxes.other.left + 1 ||
    apptBoxes.other.right <= apptBoxes.primary.left + 1 ||
    apptBoxes.primary.bottom <= apptBoxes.other.top + 1;
  expect(separated).toBe(true);

  await page.goto("/discover?projectId=cedar&availability=AVAILABLE&minPrice=8");
  const chips = page.locator(".r5-filter-chips");
  await expect(chips).toContainText("Cedar House");
  await expect(chips).toContainText("Còn trống");
  await expect(chips).toContainText("8 tỷ");
  await expect(chips).not.toContainText("AVAILABLE");

  await live(page, "hr");
  await expect(page.locator(".metric-grid .metric")).toHaveCount(4);
  await expect(
    page.getByRole("heading", { name: "Cơ cấu theo phòng ban" }),
  ).toBeVisible();

  await page.getByLabel("Chuyển vai trò demo").selectOption("admin");
  await page.waitForURL("**/crm/dashboard");
  await page.getByRole("button", { name: "Chuyển sang giao diện tối" }).click();
  await expect(page.locator('[data-theme="dark"]')).toHaveCount(1);
  const eyebrowBg = await page
    .locator(".dashboard-welcome .eyebrow")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(eyebrowBg).toBe("rgba(0, 0, 0, 0)");

  await page.goto("/management/cms");
  await expect(
    page.locator('.workspace-main .panel img[alt="ARVESSA"]').first(),
  ).toHaveAttribute("src", /arvessa-primary-inverse\.svg/);

  await page.getByLabel("Chuyển vai trò demo").selectOption("platform");
  await expect(page.locator(".exec-matrix-item small").first()).toBeVisible();
  const matrixSmallBg = await page
    .locator(".exec-matrix-item small")
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(matrixSmallBg).toBe("rgba(0, 0, 0, 0)");
});
