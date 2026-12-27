import { test, expect, type Page } from "@playwright/test";
import { council } from "../../src/lib/council";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
async function login(page: Page, role = "buyer") {
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption(role);
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible();
}
async function deposit(page: Page) {
  await login(page);
  await page.goto("/reserve/A0302");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByLabel("Tôi đã đọc điều khoản demo").check();
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByLabel("Tôi xác nhận hồ sơ demo").check();
  await page.getByRole("button", { name: "Gửi yêu cầu giữ căn demo" }).click();
  await page.getByRole("button", { name: "Tiếp tục thanh toán demo" }).click();
  await page
    .getByLabel("Tôi hiểu và đồng ý điều khoản thanh toán mô phỏng.")
    .check();
  await page.getByRole("button", { name: "Gửi thanh toán demo" }).click();
  await expect(
    page.locator(".badge").filter({ hasText: "Đã xác nhận cọc demo" }).first(),
  ).toBeVisible();
}
async function approve(page: Page, kind: string, approved = true) {
  if (council) {
    const contract = kind === "Duyệt hợp đồng";
    await login(page, contract ? "legal" : "finance_controller");
    if (contract) {
      await page.goto("/crm/dashboard");
      await page.getByRole("button", { name: /Đổi nhân viên/ }).click();
      await expect(page.getByRole("button", { name: /Đổi nhân viên/ }))
        .toContainText("Lâm Ngọc");
    }
  } else {
    await login(page, "admin");
  }
  await page.goto("/management/approvals");
  await page
    .getByRole("row")
    .filter({ hasText: kind })
    .getByRole("button", { name: /Mở hồ sơ/ })
    .click();
  await page
    .getByLabel("Ý kiến phê duyệt / từ chối")
    .fill("Đã kiểm tra hồ sơ trình diễn");
  await page
    .getByRole("button", {
      name: approved ? "Phê duyệt yêu cầu" : "Từ chối yêu cầu",
    })
    .click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Chi tiết phê duyệt" })
      .locator(".badge")
      .first(),
  ).toContainText(approved ? "Đã duyệt" : "Từ chối");
}
test("deposit → legal version → independent approval → signed contract → buyer", async ({
  page,
}) => {
  await signFromDeposit(page);
});
async function requestFullRefund(page: Page) {
  if (!council) {
    await page.getByRole("button", { name: "Yêu cầu hoàn demo" }).click();
    return;
  }
  await page.getByText("Yêu cầu hoàn demo", { exact: true }).first().click();
  const amount = page.getByLabel("Số tiền đề nghị hoàn (VND)").first();
  await expect(amount).toHaveValue((await amount.getAttribute("max"))!);
  await page.getByLabel("Lý do hoàn", { exact: true }).first().fill("Đổi lựa chọn");
  await page.getByRole("button", { name: "Gửi đề nghị hoàn" }).click();
}

test("refund rejection then approval updates linked buyer payment and stock", async ({
  page,
}) => {
  await deposit(page);
  await page.goto("/buyer/payments");
  await requestFullRefund(page);
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(
    page.locator(".badge").filter({ hasText: "Chờ duyệt hoàn" }).first(),
  ).toBeVisible();
  await approve(page, "Hoàn tiền demo", false);
  await login(page);
  await page.goto("/buyer/payments");
  await requestFullRefund(page);
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(
    page.locator(".badge").filter({ hasText: "Chờ duyệt hoàn" }).first(),
  ).toBeVisible();
  await approve(page, "Hoàn tiền demo");
  if (council) {
    await login(page, "finance");
    await page.goto("/crm/dashboard");
    await page.getByRole("link",{name:/Đã duyệt, chờ chi · 1 hồ sơ/}).click();
    await expect(page.getByRole("combobox",{name:"Đối soát",exact:true})).toHaveValue("Đã duyệt, chờ chi");
    await page.getByText("Ghi nhận kết quả hoàn demo", { exact: true }).click();
    await page.getByRole("button", { name: "Xác nhận đã hoàn mô phỏng" }).click();
    await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
    await expect(page.getByText("0 / 1 giao dịch",{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Xóa bộ lọc"}).click();
    await expect(page.getByText("Đã hoàn mô phỏng", { exact: true }).first()).toBeVisible();
  }
  await login(page);
  await page.goto("/buyer/payments");
  await expect(
    page.locator(".badge").filter({ hasText: "Đã hoàn mô phỏng" }).first(),
  ).toBeVisible();
  await page.goto("/properties/A0302");
  await expect(
    page.locator(".badge").filter({ hasText: "Còn trống" }).first(),
  ).toBeVisible();
});
test("waitlist buyer → sales callback and project inventory extension", async ({
  page,
}) => {
  await login(page);
  await page.goto("/buyer/reservations");
  await page.getByRole("button", { name: "Thêm vào danh sách chờ" }).click();
  await expect(page.getByRole("table")).toContainText("Đang chờ");
  await login(page, "sales");
  await page.goto("/crm/reservations");
  await page.getByRole("button", { name: "Đánh dấu đã liên hệ" }).click();
  await expect(page.getByRole("table")).toContainText("Đã liên hệ demo");
  await login(page, "manager");
  await page.goto("/management/inventory");
  await page.getByLabel("Số tầng / tháp (chỉ thêm)").fill("7");
  await page.getByRole("button", { name: "Lưu cấu hình dự án demo" }).click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/explorer");
  await page.getByRole("button", { name: "Chế độ 2D" }).click();
  await page
    .getByRole("combobox", { name: "Tầng", exact: true })
    .selectOption("7");
  await expect(page.locator(".unit-tile")).toHaveCount(8);
});
test("public consultation creates CRM record and CMS updates landing", async ({
  page,
}) => {
  await page.goto("/contact");
  await page.getByLabel("Tên demo").fill("Khách Website QA");
  await page.getByLabel("Email demo").fill("websiteqa@example.test");
  await page
    .getByLabel("Bạn muốn tìm hiểu điều gì?")
    .fill("Tìm hiểu căn A0302");
  await page.getByRole("button", { name: "Lưu yêu cầu tư vấn demo" }).click();
  await expect(page.getByText("Đã ghi nhận trong demo.")).toBeVisible();
  await login(page, "crm_coordinator");
  await page.goto("/crm/leads");
  await expect(page.getByRole("table")).toContainText("Khách Website QA");
  await login(page, "admin");
  await page.goto("/management/cms");
  await page
    .getByLabel("Tiêu đề landing")
    .fill("Một góc nhìn mới. Một nhịp sống riêng.");
  await page.getByRole("button", { name: "Lưu cấu hình demo" }).click();
  await expect(page.locator(".toast")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Một góc nhìn mới.",
  );
  await page.goto("/crm/reports");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Xuất giỏ hàng CSV" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  const stream = await download.createReadStream();
  let csv = "";
  for await (const chunk of stream!) csv += chunk.toString();
  expect(csv).toContain("A0302");
});
test("signup validates password, verifies OTP, keeps profile but no password", async ({
  page,
}) => {
  await page.goto("/sign-up");
  await page.getByLabel("Họ và tên").fill("Khách Mới QA");
  await page.getByLabel("Email đăng nhập").fill("newqa@example.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.locator(".error-text")).toContainText("8 ký tự");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly123!");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await page.getByLabel("Mã xác minh").fill("123456");
  await page.getByRole("button", { name: "Xác minh và tiếp tục" }).click();
  await expect(page.locator(".error-text")).toContainText("chưa đúng");
  await page.getByLabel("Mã xác minh").fill("246810");
  await page.getByRole("button", { name: "Xác minh và tiếp tục" }).click();
  await expect(page).toHaveURL(/buyer\/dashboard/);
  await page.goto("/buyer/profile");
  await expect(
    page.getByRole("heading", { name: "Khách Mới QA" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    ),
  ).not.toContain("DemoOnly123!");
  await page.goto("/forgot-password");
  await page.getByRole("button", { name: /đặt lại mật khẩu/i }).click();
  await expect(page).toHaveURL(/reset-password/);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("ResetOnly123!");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page).toHaveURL(/verify/);
});
test("actual 3D pointer raycast selects a different unit and supports drag", async ({
  page,
}) => {
  await page.goto("/explorer");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible();
  const rect = (await canvas.boundingBox())!;
  let picked = false;
  for (const fx of [0.4, 0.5, 0.6, 0.3, 0.7]) {
    for (const fy of [0.4, 0.5, 0.6, 0.3]) {
      // Labels are now real buttons over the model. Probe visible glazing using
      // actual pointer coordinates, without waiting for a label to stop covering canvas.
      const x = rect.x + rect.width * fx,
        y = rect.y + rect.height * fy;
      if (
        await page.evaluate(
          ({ x, y }) => document.elementFromPoint(x, y)?.tagName !== "CANVAS",
          { x, y },
        )
      )
        continue;
      await page.mouse.click(x, y);
      const selection = await page
        .getByLabel("Chọn căn bằng bàn phím")
        .inputValue();
      if (selection && selection !== "A0302") {
        picked = true;
        break;
      }
    }
    if (picked) break;
  }
  expect(picked).toBe(true);
  await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(
    rect.x + rect.width * 0.65,
    rect.y + rect.height * 0.55,
    { steps: 12 },
  );
  await page.mouse.up();
  await expect(canvas).toHaveAttribute("data-render-scale", "1");
  await page.getByRole("button", { name: "Ban đêm" }).click();
  await expect(page.locator("canvas")).toBeVisible();
});
test("extended accessibility, responsive workspace and visual evidence", async ({
  page,
}) => {
  test.setTimeout(180000);
  await mkdir("../../docs/qa-evidence", { recursive: true });
  await mkdir("../../.cache/e2e", { recursive: true });
  const results: unknown[] = [];
  for (const path of [
    "/sign-up",
    "/discover",
    "/properties/A0302",
    "/explorer",
    "/contact",
  ]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    results.push({ path, violations: result.violations });
    expect
      .soft(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        path,
      )
      .toEqual([]);
  }
  await login(page, "manager");
  for (const path of ["/crm/leads", "/crm/pipeline", "/management/approvals"]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    results.push({ path, violations: result.violations });
    expect
      .soft(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        path,
      )
      .toEqual([]);
  }
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const path of ["/discover", "/crm/leads", "/management/inventory"]) {
      await page.goto(path);
      expect
        .soft(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          `${path}@${width}`,
        )
        .toBe(true);
    }
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const [path, name] of [
    ["/", "landing"],
    ["/crm/dashboard", "crm"],
    ["/explorer", "explorer"],
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    for (const img of await page.locator('img[loading="lazy"]').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveJSProperty("complete", true);
      expect(
        await img.evaluate((e) => (e as HTMLImageElement).naturalWidth),
      ).toBeGreaterThan(0);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    if (path === "/explorer")
      await expect(page.locator("canvas")).toBeVisible();
    await page.screenshot({
      path: `../../docs/qa-evidence/${name}.png`,
      fullPage: path !== "/crm/dashboard",
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.screenshot({
    path: "../../docs/qa-evidence/mobile.png",
    fullPage: true,
  });
  await writeFile(
    "../../.cache/e2e/axe-extended.json",
    JSON.stringify(results, null, 2),
  );
});

test("finance adjustment requires approval and updates buyer amount", async ({
  page,
}) => {
  await deposit(page);
  await login(page, "finance");
  await page.goto("/crm/payments");
  await page
    .getByRole("button", { name: "Đề nghị điều chỉnh cọc", exact: true })
    .click();
  await page.getByLabel("Số tiền cọc đề nghị (VND)").fill("150000000");
  await page.getByLabel("Lý do điều chỉnh").fill("Sửa số liệu nhập demo");
  await page.getByRole("button", { name: "Gửi đề nghị điều chỉnh" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await login(page, "manager");
  await approve(page, "Điều chỉnh cọc demo");
  await login(page);
  await page.goto("/buyer/payments");
  await expect(page.locator(".reservation-card h3")).toContainText(
    "150.000.000",
  );
});

test("preferences persist, dark contrast, sound opt-in and session expiry", async ({
  page,
}) => {
  await login(page, "admin");
  await page.goto("/crm/personal");
  await page.getByLabel("Màu giao diện").selectOption("dark");
  await expect(page.locator("[data-theme]")).toHaveAttribute(
    "data-theme",
    "dark",
  );
  await page.getByRole("button", { name: "Bật âm thanh", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Tắt âm thanh", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Giảm chuyển động", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Dùng chuyển động mặc định" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("[data-theme]")).toHaveAttribute(
    "data-theme",
    "dark",
  );
  await expect(
    page.getByRole("button", { name: "Tắt âm thanh", exact: true }),
  ).toBeVisible();
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    })),
  ).toEqual([]);
  await page.getByRole("button", { name: "Tắt âm thanh", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Bật âm thanh", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mô phỏng phiên hết hạn" }).click();
  await expect(
    page.getByRole("heading", { name: /phiên đăng nhập/ }),
  ).toBeVisible();
});

test("WebGL unavailable recovers to keyboard-operable 2D", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      if (
        kind === "webgl" ||
        kind === "webgl2" ||
        kind === "experimental-webgl"
      )
        return null;
      return Reflect.apply(original, this, [kind, ...args]);
    } as typeof original;
  });
  await page.goto("/explorer");
  await expect(page.locator(".unit-tile")).toHaveCount(48);
  await page.getByRole("button", { name: /B0402/ }).click();
  await expect(
    page.getByRole("link", { name: "Khám phá căn B0402" }),
  ).toBeVisible();
});
test("all 18 demo roles land in allowed areas", async ({ page }) => {
  for (const role of [
    "executive",
    "manager",
    "leader",
    "sales",
    "marketing",
    "crm_coordinator",
    "product_pricing",
    "sales_admin",
    "channel_manager",
    "legal",
    "finance",
    "finance_controller",
    "support",
    "hr",
    "admin",
    "buyer",
    "agency",
    "platform",
  ]) {
    await login(page, role);
    await expect(
      page.getByRole("heading", { level: 1, name: "Tổng quan" }),
    ).toBeVisible();
    if (role === "buyer")
      await expect(
        page
          .getByRole("navigation", { name: "Điều hướng workspace" })
          .getByRole("link", { name: "Bất động sản của tôi" }),
      ).toBeVisible();
    if (role === "legal")
      await expect(page.locator(".metric-grid")).toContainText("Đang rà soát");
    if (role === "finance")
      await expect(page.locator(".metric-grid")).toContainText("Chờ đối soát");
    if (role === "support")
      await expect(page.locator(".metric-grid")).toContainText("Tickets");
  }
});
test("Customer 360 presents the same deposit as Buyer Payments", async ({
  page,
}) => {
  await deposit(page);
  await login(page, "manager");
  await page.goto("/crm/customers");
  await page
    .getByRole("row")
    .filter({ hasText: "Minh Anh" })
    .getByRole("button", { name: /Mở hồ sơ/ })
    .click();
  const detail = page.getByRole("dialog");
  await expect(detail).toContainText("A0302");
  await expect(
    detail.locator(".badge").filter({ hasText: "Đã xác nhận cọc demo" }),
  ).toBeVisible();
  await expect(
    detail.locator(".badge").filter({ hasText: "Đã xác nhận demo" }),
  ).toBeVisible();
});

test("mobile buyer completes deposit and can use appointment dialog", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await deposit(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.goto("/buyer/appointments");
  await page
    .getByRole("button", { name: "Đặt lịch tham quan", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((e) => e.getBoundingClientRect().width <= innerWidth),
  ).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Đặt lịch tham quan", exact: true }),
  ).toBeFocused();
});

test("V5 · bản thay thế phải quay lại hàng phê duyệt trước khi ký",async({page})=>{
  test.skip(!council, "Phiên bản thay thế thuộc quy trình V5");
  test.setTimeout(90000);
  await deposit(page);
  await login(page,"legal");
  await page.goto("/crm/contracts");
  const open=()=>page.getByRole("button",{name:/Mở hồ sơ/}).click();
  const submit=async()=>{
    await page.getByRole("button",{name:"Gửi rà soát và phê duyệt"}).click();
    await expect(page.getByRole("dialog")).toContainText("Chờ duyệt");
    await approve(page,"Duyệt hợp đồng");
    await login(page,"legal");
    await page.goto("/crm/contracts");
    await open();
  };
  await page.getByRole("button",{name:"Tạo dự thảo"}).click();
  await open();
  await page.getByRole("button",{name:"Cập nhật checklist / phiên bản"}).click();
  await page.getByLabel("Mục đã kiểm tra, phân cách bằng dấu phẩy").fill("Hồ sơ khách hàng,Điều khoản dự án");
  await page.getByRole("button",{name:"Lưu hồ sơ demo"}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await open();
  await expect(page.getByLabel("Đối chiếu hồ sơ")).toContainText("Bản 2");
  await submit();
  await page.getByLabel("Lý do lập bản thay thế").fill("Bổ sung phụ lục bàn giao");
  await page.getByRole("button",{name:"Lập bản thay thế",exact:true}).click();
  await page.getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(page.getByLabel("Đối chiếu hồ sơ")).toContainText("Bản 3");
  await page.reload();
  await open();
  const sign=page.getByRole("button",{name:"Ký hợp đồng mô phỏng"});
  await expect(sign).toBeDisabled();
  await submit();
  await expect(sign).toBeEnabled();
});

async function signFromDeposit(page:Page) {
  await deposit(page);
  await login(page, "legal");
  await page.goto("/crm/contracts");
  await page.getByRole("button", { name: "Tạo dự thảo" }).click();
  await page.getByRole("button", { name: /Mở hồ sơ/ }).click();
  await page
    .getByRole("button", { name: "Cập nhật checklist / phiên bản" })
    .click();
  await page
    .getByLabel("Mục đã kiểm tra, phân cách bằng dấu phẩy")
    .fill("Hồ sơ khách hàng,Điều khoản dự án");
  await page.getByLabel("Nhận xét", { exact: true }).fill("Đủ hồ sơ demo");
  await page.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /Mở hồ sơ/ }).click();
  await page.getByRole("button", { name: "Gửi rà soát và phê duyệt" }).click();
  await expect(page.getByRole("dialog")).toContainText("Chờ duyệt");
  await approve(page, "Duyệt hợp đồng");
  await login(page, "legal");
  await page.goto("/crm/contracts");
  await page.getByRole("button", { name: /Mở hồ sơ/ }).click();
  await page.getByRole("button", { name: "Ký hợp đồng mô phỏng" }).click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(page.getByRole("dialog").first()).toContainText("Đã ký demo");
  await login(page);
  await page.goto("/buyer/contracts");
  await expect(page.getByRole("table")).toContainText("Đã ký demo");
  await page.goto("/properties/A0302");
  await expect(
    page.locator(".badge").filter({ hasText: "Đã bán" }).first(),
  ).toBeVisible();
}

test("L01 L02 L09 · reassignment, independent beneficiaries and delivery before scheduling",async({page})=>{
  test.setTimeout(110000);
  await login(page,"hr");
  await page.goto("/management/teams");
  await page.getByRole("button",{name:"Chuyển giao hồ sơ demo"}).click();
  await page.getByRole("button",{name:"Xác nhận",exact:true}).click();
  const dialog=page.getByRole("dialog");
  await expect(dialog).toHaveCount(0);
  await page.getByLabel("Tìm trong bảng").fill("Linh Trần");
  await page.getByRole("row").filter({hasText:"Linh Trần"}).getByRole("button",{name:/Mở hồ sơ/}).click();
  await dialog.locator("select").first().selectOption("leader");
  await dialog.getByRole("button",{name:"Lưu hồ sơ demo"}).click();
  await expect(dialog).toHaveCount(0);
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption("sales");
  const enter=page.getByRole("button",{name:"Vào không gian demo"});
  await enter.click();
  await expect(page.getByRole("alert").filter({hasText:/chọn một nhân viên/})).toBeVisible();
  await expect(page).toHaveURL(/sign-in/);
  await page.getByLabel("Nhân viên đăng nhập").selectOption("staff-sales-2");
  await enter.click();
  await expect(page.locator(".workspace-heading")).toBeVisible();
  await expect(page.getByRole("button",{name:/Đổi nhân viên/})).toContainText("Hà Mai");
  await signFromDeposit(page);
  await page.goto("/buyer/dashboard");
  await page.locator('.buyer-step[href*="#delivery"]').click();
  await expect(page.locator("#delivery")).toContainText("Chờ CSKH lập lịch");
  await page.locator("#delivery a").click();
  await expect(page.getByText(/Hỗ trợ bàn giao · Căn A0302 · HĐ-[0-9A-Z]+-\d+ · v2/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Tạo yêu cầu hỗ trợ"})).toBeEnabled();
  await login(page,"finance");
  await page.goto("/crm/payments");
  await expect(page.getByText("Chờ phân công",{exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Duyệt quỹ"})).toHaveCount(0);
  await page.locator('select[name="seller"]').selectOption("staff-sales-2");
  await page.locator('select[name="leader"]').selectOption("staff-leader");
  await page.getByRole("button",{name:"Lưu phân công"}).click();
  const row=page.locator(".installment-item").filter({hasText:"Quỹ 82.400.000"});
  await expect(row).toContainText("Hà Mai");
  await expect(row).toContainText("Quang Phạm");
  await page.getByRole("button",{name:"Duyệt quỹ"}).click();
  await expect(page.getByRole("button",{name:"Xác nhận chi"})).toBeDisabled();
  await page.goto("/crm/dashboard");
  await page.getByRole("button",{name:/Đổi nhân viên/}).click();
  await expect(page.getByRole("button",{name:/Đổi nhân viên/})).toContainText("Duy An");
  await page.goto("/crm/payments");
  await page.getByRole("button",{name:"Xác nhận chi"}).click();
  await expect(row).toContainText("Đã chi");
  await page.reload();
  await expect(row).toContainText("Đã chi");
});

test("L10 · frozen clock matches the early deposit decision",async({page})=>{
  await login(page,"legal");
  await page.locator(".ops-trigger").click();
  await page.getByRole("button",{name:"02/07/2027",exact:true}).click();
  await expect(page.locator(".ops-trigger")).toContainText("02/07/2027");
  await login(page);
  await page.goto("/reserve/A0302");
  await expect(page.getByText(/Có thể giữ căn, chưa thể thu cọc/)).toBeVisible();
  const next=page.getByRole("button",{name:"Tiếp tục",exact:true});
  await next.click();await next.click();
  await page.getByLabel("Tôi đã đọc điều khoản demo").check();
  await next.click();
  await page.getByLabel("Tôi xác nhận hồ sơ demo").check();
  await page.getByRole("button",{name:"Gửi yêu cầu giữ căn demo"}).click();
  await expect(page.locator(".countdown")).toContainText("15:00");
  await expect(page.getByRole("button",{name:"Tiếp tục thanh toán demo"})).toHaveCount(0);
});

test("L04 L05 · mobile lookup and return from a sample unit",async({page})=>{
  await page.setViewportSize({width:390,height:820});
  await page.goto("/discover");
  const q=page.getByPlaceholder("Ví dụ A0302, C0102…");
  await q.fill("A0302");await q.press("Enter");
  await expect(page.locator("#matching-homes")).toBeFocused();
  await expect(page.locator('#matching-homes a[href="/properties/A0302"]').first()).toBeInViewport();
  await page.goto("/showroom?unit=B0402&view=photo");
  await page.getByRole("button",{name:/Residence A0302/}).first().click();
  await expect(page.getByRole("link",{name:/Đặt lịch xem căn B0402/})).toHaveAttribute("href","/appointments?property=B0402");
  await page.getByRole("button",{name:/Trở lại căn B0402/}).click();
  await expect(page.getByRole("link",{name:"Khám phá căn B0402"})).toBeVisible();
});

test("L07 L12 · readable dark buyer journey and keyboard focus",async({page})=>{
  await page.setViewportSize({width:768,height:1024});
  await page.goto("/sign-in");
  await page.locator(".auth-liveops-btn").click();
  await page.getByRole("button",{name:"Chuyển sang giao diện tối"}).click();
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme","dark");
  for(const path of ["dashboard","properties","reservations"]){
    await page.goto("/buyer/"+path);
    await expect(page.locator(".workspace-heading")).toBeVisible();
    const scan=await new AxeBuilder({page}).withRules(["color-contrast"]).analyze();
    expect(scan.violations).toEqual([]);
  }
  await page.setViewportSize({width:390,height:820});
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeInViewport();
});
