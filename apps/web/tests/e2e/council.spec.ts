import { expect, test, type Page } from "@playwright/test";
async function login(p: Page, role: string) {
  await p.goto("/sign-in");
  await p.getByLabel("Vai trò trình diễn").selectOption(role);
  await p.getByRole("button", { name: "Vào không gian demo" }).click();
  await expect(p.getByLabel("Chuyển vai trò demo")).toBeVisible();
}
test("V5 · nguồn phòng, xác nhận qua Sales và tra cứu đúng phiên bản sau đổi vai", async ({
  page: p,
}) => {
  test.setTimeout(100000);
  await login(p, "buyer");
  await p.goto("/appointments?property=A0302&room=kitchen&light=golden");
  await p.getByRole("button", { name: "Chọn lịch tham quan" }).click();
  await p
    .getByLabel("Ngày giờ tham quan")
    .fill(
      new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10) + "T13:15",
    );
  await p.getByRole("button", { name: "Lưu hồ sơ demo" }).dblclick();
  await p.getByRole("link", { name: "Xem lịch hẹn của tôi" }).click();
  await p.waitForURL(/appointments\?visit=/);
  const id = new URL(p.url()).searchParams.get("visit");
  expect(id).toBeTruthy();
  await expect(p.locator(".casebook")).toContainText("kitchen");
  await login(p, "sales");
  await p.goto("/crm/appointments?visit=" + id);
  await p.getByRole("row").filter({ hasText: id! }).getByRole("button").click();
  await p
    .getByRole("dialog")
    .getByLabel("Trạng thái")
    .selectOption("Đã xác nhận");
  await p.getByRole("button", { name: "Lưu hồ sơ demo" }).click();
  await expect(p.locator(".casebook")).toContainText("v2");
  for (const role of ["buyer", "manager"]) {
    await login(p, role);
    await p.goto(
      (role === "buyer" ? "/buyer" : "/crm") + "/appointments?visit=" + id,
    );
    await p.reload();
    await expect(p.locator(".casebook")).toContainText("v2");
    await expect(p.getByRole("row").filter({ hasText: id! })).toContainText(
      "Đã xác nhận",
    );
  }
});
test("V5 · tắt âm và mở lại mười lần, không chồng nguồn", async ({
  page: p,
}) => {
  test.setTimeout(90000);
  await p.addInitScript(() => {
    const contexts: AudioContext[] = [];
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor() {
        super();
        contexts.push(this);
      }
    };
    Object.defineProperty(window, "openSounds", {
      get: () => contexts.filter((c) => c.state !== "closed").length,
    });
  });
  await p.goto("/showroom?view=cinema");
  const count = () => p.evaluate(() => Reflect.get(window, "openSounds"));
  await expect(p.locator(".shore")).toBeVisible();
  expect(await count()).toBe(0);
  for (let i = 0; i < 10; i++) {
    await p.locator(".shore").getByLabel("Bật âm thanh", { exact: true }).click();
    await expect.poll(count).toBe(1);
    await p.locator(".shore").getByLabel("Tắt âm thanh", { exact: true }).click();
    await expect.poll(count).toBe(0);
  }
});
test("V5 · từ chối AudioContext giữ lựa chọn căn", async ({ page: p }) => {
  await p.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
  });
  await p.goto("/showroom?view=cinema&unit=A0302");
  await p.locator(".shore").getByLabel("Bật âm thanh", { exact: true }).click();
  await expect(p.locator(".shore")).toContainText("Không mở được");
  await expect(p.locator("main.cinema")).toHaveAttribute("data-unit", "A0302");
});

test("V5 · lọc hướng, giá và tầng cùng chọn đúng A0302", async ({page}) => {
  await page.goto("/projects/stillwater?tower=A&floor=3");
  await page.getByRole("combobox", { name: "Hướng căn", exact: true }).selectOption("Tây Bắc");
  await page.getByRole("combobox", { name: "Giá tối đa", exact: true }).selectOption("8");
  await expect(page.locator(".district-results [data-status]")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Giá tối đa", exact: true }).selectOption("10");
  await expect(page.locator(".district-results [data-status]")).toHaveCount(1);
  await page.locator(".district-results [data-status]").click();
  const link = page.getByRole("link",{name:/Mặt đứng A0302/});
  await expect(link).toHaveAttribute("href",/ceiling=10/);
  await page.reload();
  await expect(link).toBeVisible();
});

test("V5 · mẫu lệch tiền qua tải lại và đổi vai không cho xác nhận nhầm", async ({page}) => {
  await login(page, "admin");
  await page.locator(".rehearse summary").click();
  await page.getByRole("button",{name:"Nạp mẫu · Lệch 1 triệu đồng"}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(page.locator(".rehearse summary")).toContainText("Khoản chờ đối soát");
  await login(page, "finance");
  await page.goto("/crm/payments");
  await page.reload();
  await expect(page.getByText(/Báo về .*Chênh lệch/)).toBeVisible();
  await expect(page.getByRole("button",{name:"Đối soát: xác nhận"})).toBeDisabled();
  await expect(page.getByRole("button",{name:"Đối soát: thất bại"})).toBeEnabled();
});
test("V5 · A0302 đi trong mesh, trở lại và đổi phòng bằng sơ đồ", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/showroom?view=cinema&unit=A0302");
  await page.getByRole("button", {name:"Vào A0302"}).click();
  await page.getByRole("button", {name:"Đi bộ",exact:true}).click({timeout:60000});
  const model = page.locator(".apartment .flagship-model");
  await expect(model).toHaveAttribute("data-shell-visible","true",{timeout:30000});
  await expect(model.locator("canvas")).toBeFocused();
  const start = await model.getAttribute("data-camera");
  await page.keyboard.down("w");
  try {
    await expect.poll(()=>model.getAttribute("data-camera")).not.toBe(start);
  } finally {
    await page.keyboard.up("w");
  }
  await page.getByLabel("Điểm bắt đầu đi bộ").selectOption("kitchen");
  await expect(model).toHaveAttribute("data-camera",/^5\.42,1\.55,8\.15/,{timeout:25000});
  await page.setViewportSize({width:360,height:800});
  await page.getByRole("button",{name:"Tiến một bước"}).click();
  await expect(model).not.toHaveAttribute("data-camera",/^5\.42,1\.55,8\.15/);
  await page.keyboard.press("Escape");
  await expect(model).toHaveAttribute("data-shell-visible","false");
  await page.getByLabel("Chọn phòng để tham quan").selectOption("living");
  await expect(page.locator("canvas[data-room=living]")).toBeVisible({timeout:30000});
  await page.locator(".room-index summary").click();
  await page.getByRole("button", {name:"Tới Bếp & phòng ăn",exact:true}).click();
  await expect(page.locator("canvas[data-room=kitchen]")).toBeVisible({timeout:30000});
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("V5 · hoàn một phần sau đối soát giữ nguyên căn, Buyer thấy số còn lại", async ({page}) => {
  test.setTimeout(100000);
  await login(page, "buyer");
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
  await page.goto("/buyer/payments");
  await page.getByText("Yêu cầu hoàn demo", {exact:true}).first().click();
  await page.getByLabel("Số tiền đề nghị hoàn (VND)").first().fill("500000");
  await page.getByLabel("Lý do hoàn", {exact:true}).first().fill("Điều chỉnh khoản đã thu");
  await page.getByRole("button",{name:"Gửi đề nghị hoàn"}).click();
  await page.getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(page.getByText("Chờ duyệt hoàn", {exact:true}).first()).toBeVisible();
  await login(page, "finance_controller");
  const kind = "Hoàn tiền demo";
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
      name: "Phê duyệt yêu cầu",
    })
    .click();
  await page.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Chi tiết phê duyệt" })
      .locator(".badge")
      .first(),
  ).toContainText("Đã duyệt");
  await login(page, "finance");
  await page.goto("/crm/payments");
  await page.getByText("Ghi nhận kết quả hoàn demo",{exact:true}).click();
  await page.getByRole("button",{name:"Xác nhận đã hoàn mô phỏng"}).click();
  await page.getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(page.getByText(/Đã hoàn 500.000.*Còn lại/).first()).toBeVisible();
  await login(page, "buyer");
  await page.goto("/buyer/payments");
  await page.reload();
  await expect(page.getByText(/Đã hoàn 500.000.*Còn lại/).first()).toBeVisible();
  await page.goto("/properties/A0302");
  await expect(page.locator(".folio-identity h1")).toContainText("A0302");
  await expect(page.locator(".folio-identity .badge")).toHaveText("Đã đặt cọc");
  await expect(page.locator('a[href="/reserve/A0302"]')).toHaveCount(0);
});

test("V5 · chuyển cấp phiếu A0302, khách chỉ đọc được phản hồi công khai", async({page})=>{
  await login(page,"admin");
  await page.locator(".rehearse summary").click();
  await page.getByRole("button",{name:"Nạp mẫu · Phiếu hỗ trợ A0302"}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(page.locator(".rehearse summary")).toContainText("Phiếu hỗ trợ mẫu");
  await login(page,"support");
  await page.getByRole("link",{name:/Phiếu hỗ trợ quá hạn · 1/}).click();
  const open = () => page.getByRole("row").filter({hasText:"Tay nắm cửa"}).getByRole("button",{name:/Mở hồ sơ/}).click();
  await open();
  const note = page.getByLabel("Ghi chú hoặc lý do chuyển cấp");
  await page.getByText(/Trao đổi nội bộ/).click();
  await note.fill("Mã kỹ thuật KT77");
  await page.getByRole("button",{name:"Lưu ghi chú nội bộ"}).click();
  await expect(note).toHaveValue("");
  await note.fill("Cần đội sửa khóa KT77");
  await page.getByRole("button",{name:"Chuyển cho quản lý"}).click();
  await expect(page.getByRole("dialog")).toContainText("Đã chuyển yêu cầu đến quản lý");
  await login(page,"manager");
  await page.goto("/crm/support");
  await open();
  await page.getByText(/Trao đổi nội bộ/).click();
  await expect(page.getByRole("dialog")).toContainText("Mã kỹ thuật KT77");
  await login(page,"buyer");
  await page.goto("/buyer/support");
  await page.reload();
  await open();
  await expect(page.getByRole("dialog")).toContainText("Đã chuyển yêu cầu đến quản lý");
  await expect(page.locator("body")).not.toContainText("KT77");
  await expect(note).toHaveCount(0);
});

test("V5 · xuất bản rồi phục hồi nội dung thành phiên bản mới",async({page})=>{
  await login(page,"admin");
  await page.goto("/management/cms");
  const headline=page.getByLabel("Tiêu đề landing");
  const original=await headline.inputValue();
  await headline.fill("Bên bờ sông");
  await page.getByRole("button",{name:"Lưu cấu hình demo"}).click();
  await page.getByText("Đang hiển thị · Bản 2").waitFor();
  await page.getByText("Bản 1 · Bản gốc").click();
  await page.getByRole("button",{name:"Khôi phục nội dung bản 1"}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Xác nhận",exact:true}).click();
  await expect(headline).toHaveValue(original);
  await page.reload();
  await expect(page.getByText("Đang hiển thị · Bản 3")).toBeVisible();
  await expect(headline).toHaveValue(original);
});
