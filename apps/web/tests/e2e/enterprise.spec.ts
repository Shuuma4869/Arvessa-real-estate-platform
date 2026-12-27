import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, role: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Vai trò trình diễn").selectOption(role);
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible();
}

test("công việc cá nhân được hoàn tất và đồng bộ với danh sách CRM", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.goto("/crm/personal");
  await expect(
    page.getByRole("heading", { name: "Lịch tham quan sắp tới" }),
  ).toBeVisible();
  const task = "Chuẩn bị lịch tham quan cho Minh Anh";
  await page.getByRole("button", { name: "Xử lý", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Trạng thái").selectOption("Hoàn thành");
  await dialog.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByText("Bạn đã xử lý hết công việc được giao."),
  ).toBeVisible();
  await expect(page.getByText("Cập nhật · " + task)).toBeVisible();
  await page.getByRole("link", { name: "Xem công việc" }).click();
  await expect(page.getByRole("row").filter({ hasText: task })).toContainText(
    "Hoàn thành",
  );
});

test("quản trị chuyển giữa ma trận CRM và Management", async ({ page }) => {
  await signIn(page, "admin");
  await page.goto("/management/security");
  const matrix = page.locator(".permission-table");
  await expect(matrix.locator("tbody tr")).toHaveCount(14);
  await page.getByLabel("Không gian phân quyền").selectOption("management");
  await expect(matrix.locator("tbody tr")).toHaveCount(8);
  await expect(
    matrix.getByRole("rowheader", { name: "Thiết lập workspace" }),
  ).toBeVisible();
});

test("khách đổi giờ sau xác nhận, chuyên viên duyệt lại và khách nhận thông báo", async ({
  page,
}) => {
  await signIn(page, "buyer");
  await page.goto("/buyer/appointments");
  await page
    .getByRole("button", { name: /Mở hồ sơ/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  const date =
    new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10) + "T14:30";
  await dialog.getByLabel("Ngày giờ tham quan").fill(date);
  await dialog.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("row").filter({ hasText: "A0302" }),
  ).toContainText("Chờ xác nhận");
  await signIn(page, "sales");
  await page.goto("/crm/personal");
  await page.getByRole("button", { name: "Mở lịch hẹn" }).click();
  await dialog.getByLabel("Trạng thái").selectOption("Đã xác nhận");
  await dialog.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await expect(dialog).toHaveCount(0);
  await signIn(page, "buyer");
  await page.getByRole("button", { name: "Thông báo", exact: true }).click();
  await expect(
    dialog.getByText("Cập nhật · Lịch tham quan A0302").first(),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/buyer/appointments");
  await expect(
    page.getByRole("row").filter({ hasText: "A0302" }),
  ).toContainText("Đã xác nhận");
});

test("bàn giao lịch thay đổi cả dashboard và danh sách của chuyên viên", async ({
  page,
}) => {
  await signIn(page, "sales");
  await page.goto("/crm/dashboard");
  const upcoming = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Lịch hẹn sắp tới" }) });
  await expect(upcoming.getByText("Tham quan căn A0302")).toBeVisible();
  await signIn(page, "admin");
  await page.goto("/management/teams");
  await page.getByRole("button", { name: "Chuyển giao hồ sơ demo" }).click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await signIn(page, "manager");
  await page.goto("/crm/appointments");
  await expect(
    page.getByRole("row").filter({ hasText: "A0302" }),
  ).toContainText("Quang Phạm");
  await signIn(page, "sales");
  await page.goto("/crm/dashboard");
  await expect(
    upcoming.getByText("Chưa có lịch hẹn trong khoảng đã chọn"),
  ).toBeVisible();
  await expect(upcoming.getByText("Tham quan căn A0302")).toHaveCount(0);
  await upcoming.getByRole("link", { name: /Xem lịch/ }).click();
  await expect(page).toHaveURL(/\/crm\/appointments$/);
  await expect(page.getByRole("row").filter({ hasText: "A0302" })).toHaveCount(
    0,
  );
});

test("luồng quên mật khẩu xác minh mã và giữ hồ sơ khách sau tải lại", async ({
  page,
}) => {
  await page.goto("/forgot-password");
  await page.getByRole("button", { name: /đặt lại mật khẩu/i }).click();
  const password = page.getByLabel("Mật khẩu", { exact: true });
  await password.fill("short");
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  await expect(page.locator("form [role=alert]")).toContainText(
    "chữ hoa và số",
  );
  const demoPassword = "DemoOnly7X";
  await password.fill(demoPassword);
  await page.getByRole("button", { name: "Tiếp tục", exact: true }).click();
  const otp = page.getByLabel(/Mã xác minh/);
  await otp.fill("111111");
  await page.getByRole("button", { name: "Xác minh và tiếp tục" }).click();
  await expect(page.locator("form [role=alert]")).toContainText(
    "Mã demo chưa đúng",
  );
  await otp.fill("246810");
  await page.getByRole("button", { name: "Xác minh và tiếp tục" }).click();
  await expect(page).toHaveURL(/\/buyer\/dashboard$/);
  await page.reload();
  await expect(page.getByLabel("Chuyển vai trò demo")).toBeVisible();
  const storage = await page.evaluate(() =>
    JSON.stringify([localStorage, sessionStorage]),
  );
  expect(storage).not.toContain(demoPassword);
});

test("xuất báo cáo theo dự án và kỳ, lưu cấu hình quản trị qua lần tải lại", async ({
  page,
}) => {
  await signIn(page, "manager");
  await page.goto("/management/dashboard");
  await page.getByText("Tra cứu toàn kỳ · Tất cả dự án",{exact:true}).click();
  const stock = page.getByRole("link", { name: /Căn còn trống/ });
  const available = await stock.locator("strong").innerText();
  expect(Number(available)).toBeGreaterThan(0);
  await stock.click();
  await expect(page).toHaveURL(/\/management\/inventory$/);
  await page.goto("/crm/reports");
  await page.getByLabel("Dự án báo cáo").selectOption("stillwater");
  await page.getByLabel("Kỳ báo cáo giao dịch").selectOption("7");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Xuất giỏ hàng CSV" }).click(),
  ]);
  const file = await download.path();
  if (!file) throw new Error("Thiếu CSV báo cáo.");
  const records = (await readFile(file, "utf8")).trim().split(/\r?\n/).slice(1);
  expect(records).toHaveLength(48);
  expect(records.every((row) => row.includes("stillwater"))).toBe(true);
  await signIn(page, "admin");
  await page.goto("/management/settings");
  await page.getByLabel("Tên tổ chức demo").fill("ARVESSA Concierge");
  await page.getByRole("button", { name: "Lưu cấu hình demo" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Đã lưu" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Tên tổ chức demo")).toHaveValue(
    "ARVESSA Concierge",
  );
  await page.goto("/management/security");
  await expect(
    page
      .getByRole("row")
      .filter({ has: page.getByRole("cell", { name: "cms", exact: true }) })
      .first(),
  ).toContainText("Quản trị");
});

test("yêu cầu hỗ trợ đi từ khách sang chăm sóc rồi mở lại cùng hội thoại", async ({
  page,
}) => {
  const title = "Kiểm tra tủ bếp khi bàn giao";
  const row = page.getByRole("row").filter({ hasText: title });
  const dialog = page.getByRole("dialog");
  async function openTicket() {
    await row.getByRole("button", { name: /Mở hồ sơ/ }).click();
  }
  async function editStatus(status: string) {
    await dialog.getByRole("button", { name: /Cập nhật/ }).click();
    await dialog.getByLabel("Trạng thái").selectOption(status);
    await dialog.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
    await expect(row).toContainText(status);
  }
  await signIn(page, "buyer");
  await page.goto("/buyer/support");
  await page.getByRole("button", { name: "Tạo yêu cầu hỗ trợ" }).click();
  await expect(dialog.getByLabel("Trạng thái")).toHaveCount(0);
  await dialog.getByLabel("Tiêu đề").fill(title);
  await dialog.getByLabel("Nội dung yêu cầu").fill("Nhờ kiểm tra bản lề.");
  await dialog.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(row).toContainText("Mới");
  await signIn(page, "support");
  await page.goto("/crm/support");
  await openTicket();
  await dialog.getByLabel("Nội dung trả lời").fill("Đã kiểm tra hai bản lề.");
  await dialog.getByRole("button", { name: "Gửi vào hội thoại demo" }).click();
  await expect(dialog).toContainText("Đã kiểm tra hai bản lề.");
  await editStatus("Đã giải quyết");
  await signIn(page, "buyer");
  await page.goto("/buyer/support");
  await openTicket();
  await expect(dialog).toContainText("Đã kiểm tra hai bản lề.");
  await editStatus("Mở lại");
  await page.reload();
  await expect(row).toContainText("Mở lại");
});

test("bộ lọc lead mở lại đúng trạng thái sau tải lại và quay lại", async ({ page }) => {
  await signIn(page, "sales");
  await page.goto("/crm/leads");
  const status = page.getByLabel("Lọc trạng thái lead");
  await status.selectOption("Đã liên hệ");
  await page.getByRole("button", { name: "Lưu bộ lọc" }).click();
  const saved = page.getByRole("navigation", { name: "Bộ lọc lead đã lưu" });
  const filter = saved.getByRole("link", { name: "Đã liên hệ" });
  await expect(filter).toBeVisible();
  await status.selectOption("");
  await filter.click();
  await expect(status).toHaveValue("Đã liên hệ");
  await page.reload();
  await expect(status).toHaveValue("Đã liên hệ");
  await expect(filter).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("button", { name: "Lưu bộ lọc" })).toBeDisabled();
  await page.goBack();
  await expect(status).toHaveValue("");
});

test("buyer nhìn thấy căn vừa xem ở đầu lịch sử", async ({ page }) => {
  await signIn(page, "buyer");
  await page.goto("/buyer/profile");
  await page.getByRole("button", { name: "Bật lịch sử" }).click();
  await expect(page.getByRole("button", { name: "Tắt lịch sử" })).toBeVisible();
  for (const unit of ["A0302", "A0301", "A0302"]) {
    await page.goto(`/properties/${unit}`);
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem("arvessa.demo.v1") ?? "{}").recentlyViewed?.[0]
    )).toBe(unit);
  }
  await page.goto("/buyer/properties");
  await page.getByRole("button", { name: "Đã xem gần đây" }).click();
  await expect(page.locator(".property-card .property-meta").first()).toContainText("A0302");
  await expect(page.locator(".property-card .property-meta").nth(1)).toContainText("A0301");
});
