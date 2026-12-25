import { expect, test, type Page } from "@playwright/test";
const cinema = "/showroom?view=cinema";
test("Liên kết sai không mượn nội thất hoặc lịch A0302", async ({ page }) => {
  for (const query of [
    "&unit=UNKNOWN",
    "&unit=A0302&tower=B",
    "&unit=B0402&room=living",
    "&unit=A0302&room=unknown",
  ]) {
    await page.goto(cinema + query);
    await expect(
      page.getByRole("heading", { name: "Không thể mở lựa chọn này" }),
    ).toBeVisible();
    await expect(
      page.locator(
        "canvas,main a[href*='appointments'],a[href*='appointments?property=']",
      ),
    ).toHaveCount(0);
  }
});
test("Phòng khách từ liên kết chia sẻ giữ nguyên căn khi đặt và hủy", async ({
  page,
}) => {
  await page.goto(cinema + "&unit=A0302&room=living");
  await page.getByRole("link", { name: "Đặt lịch xem căn A0302" }).click();
  await expect(page).toHaveURL(/appointments\?property=A0302/);
  await page.getByRole("link", { name: /Đăng nhập demo để đặt lịch/ }).click();
  await page.getByLabel("Vai trò trình diễn").selectOption("buyer");
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await page.getByRole("button", { name: "Chọn lịch tham quan" }).click();
  await expect(
    page.getByRole("combobox", { name: "Căn quan tâm" }),
  ).toHaveValue("A0302");
  const original = await visits(page);
  await page.keyboard.press("Escape");
  expect(await visits(page)).toEqual(original);
  await page.getByRole("link", { name: "Trở lại phòng của căn A0302" }).click();
  await expect(page.locator("dialog canvas")).toHaveAttribute(
    "data-room",
    "living",
  );
});

async function visits(page: Page) {
  return page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("arvessa.demo.v1")!).appointments as {
        id: string;
        propertyId: string;
        date: string;
        customerId: string;
        status: string;
        staff: string;
      }[],
  );
}
test("Lịch từ panorama giữ ID khi gửi hai lần, thử lại và chuyển vai trò", async ({
  page,
}) => {
  await page.goto(cinema + "&unit=A0302&room=bedroom-1");
  await page.getByRole("link", { name: "Đặt lịch xem căn A0302" }).click();
  await page.getByRole("link", { name: /Đăng nhập demo để đặt lịch/ }).click();
  await page.getByRole("button", { name: "Vào không gian demo" }).click();
  await page.getByRole("button", { name: "Chọn lịch tham quan" }).click();
  const before = await visits(page);
  const date =
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10) + "T15:15";
  await page.getByLabel("Ngày giờ tham quan").fill(date);
  const save = page.getByRole("button", { name: "Lưu hồ sơ demo" });
  await save.dblclick();
  const link = page.getByRole("link", { name: "Xem lịch hẹn của tôi" });
  await expect(link).toBeVisible();
  const after = await visits(page);
  expect(after).toHaveLength(before.length + 1);
  const event = after.find((a) => !before.some((v) => v.id === a.id))!;
  expect(event).toMatchObject({
    propertyId: "A0302",
    customerId: "buyer-demo",
    staff: "staff-sales",
    date: date + ":00+07:00",
    status: "Chờ xác nhận",
  });
  await page.getByRole("button", { name: "Đặt thêm lịch hẹn" }).click();
  await page.getByLabel("Ngày giờ tham quan").fill(date);
  await save.click();
  await expect(page.getByRole("dialog")).toContainText("Trùng lịch");
  await page.keyboard.press("Escape");
  await link.click();
  const row = page.getByRole("row").filter({ hasText: event.id });
  for (const scope of ["buyer", "crm"]) {
    if (scope === "crm") {
      await page.goto("/sign-in");
      await page.getByLabel("Vai trò trình diễn").selectOption("sales");
      await page.getByRole("button", { name: "Vào không gian demo" }).click();
      await page.waitForURL("**/crm/dashboard");
      await page.goto("/crm/appointments");
    }
    await expect(row).toHaveCount(1);
    for (const field of [
      "The Stillwater",
      "A0302",
      "15:15",
      "UTC+7",
      "Chờ xác nhận",
    ])
      await expect(row).toContainText(field);
    expect(await visits(page)).toEqual(after);
  }
});
test("Không video, không tự đổi đích khi dừng 15 giây ở từng cấp", async ({
  page,
}) => {
  test.setTimeout(120000);
  const media: string[] = [];
  await page.route(/\.(mp4|webm)(\?|$)/, (route) => {
    media.push(route.request().url());
    return route.abort();
  });
  await page.goto(cinema);
  await expect(page.locator(".tower .flagship-model")).toHaveAttribute(
    "data-loaded",
    "true",
    { timeout: 30000 },
  );
  const main = page.locator("main.cinema");
  await expect(main).toHaveAttribute("data-unit", "");
  const idle = async () => {
    const url = page.url();
    await page.waitForTimeout(15000);
    expect(page.url()).toBe(url);
    await expect(main.locator("video")).toHaveCount(0);
  };
  await idle();
  await page.getByLabel("Tháp", { exact: true }).selectOption("A");
  await page.getByLabel("Tầng", { exact: true }).selectOption("3");
  await page.getByLabel("Căn hộ", { exact: true }).selectOption("A0302");
  await expect(main).toHaveAttribute("data-stage", "outside");
  await page.getByRole("button", { name: "Vào A0302" }).click();
  await expect(main).toHaveAttribute("data-inside", "true", { timeout: 30000 });
  await idle();
  const pin = page.locator('.apartment button[data-anchor="living"]');
  await pin.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".room-card button:last-child")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".room-card")).toHaveCount(0);
  await expect(pin).toBeFocused();
  await page.getByLabel("Chọn phòng để tham quan").selectOption("living");
  const pano = page.locator("dialog canvas");
  await expect(pano).toHaveAttribute("data-room", "living");
  const yaw = await pano.getAttribute("data-yaw");
  await idle();
  await expect(pano).toHaveAttribute("data-yaw", yaw!);
  await pano.focus();
  await page.keyboard.press("ArrowRight");
  await expect(pano).not.toHaveAttribute("data-yaw", yaw!);
  await page.getByLabel("Đổi phòng").selectOption("bedroom-1");
  await expect(pano).toHaveAttribute("data-room", "bedroom-1");
  await page.goBack();
  await expect(main).toHaveAttribute("data-inside", "true");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(media).toEqual([]);
});
test("Chọn B0402 khi A0302 đang tải, kết quả cũ không ghi đè căn B", async ({
  page,
}) => {
  test.setTimeout(90000);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(/A0302(-light|-balanced)?\.glb/, async (route) => {
    await gate;
    await route.continue().catch(() => {});
  });
  await page.goto(cinema);
  const request = page.waitForRequest(/A0302(-light|-balanced)?\.glb/);
  await page.getByRole("button", { name: "Vào A0302" }).click();
  await request;
  try {
    await page.getByLabel("Tháp", { exact: true }).selectOption("B");
    await page.getByLabel("Tầng", { exact: true }).selectOption("4");
    await page.getByLabel("Căn hộ", { exact: true }).selectOption("B0402");
  } finally {
    release();
  }
  await expect(page.locator(".tower .flagship-model")).toHaveAttribute(
    "data-selection",
    "B0402",
    { timeout: 30000 },
  );
  await expect(page.locator(".apartment")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /Khám phá B0402/ }),
  ).toHaveAttribute("href", "/properties/B0402");
});
test("Ảnh cầu lỗi vẫn xem đúng mặt bằng, thử lại và đặt lịch", async ({
  page,
}) => {
  // Simulate both the current capture and the legacy fallback being offline.
  await page.route("**/atelier-51/visit-kitchen.webp", route => route.fulfill({ status: 404 }), { times: 1 });
  await page.route(
    "**/A0302-kitchen-360.webp",
    (route) => route.fulfill({ status: 404 }),
    { times: 1 },
  );
  await page.goto(cinema + "&unit=A0302&room=kitchen");
  const d = page.getByRole("dialog");
  await expect(d.getByRole("link", { name: "Mặt bằng A0302" })).toHaveAttribute(
    "href",
    /room=kitchen/,
  );
  await d.getByRole("button", { name: "Thử lại" }).click();
  await expect(d.locator("canvas")).toHaveAttribute("data-room", "kitchen");
  await expect(
    d.getByRole("link", { name: "Đặt lịch xem căn A0302" }),
  ).toHaveAttribute("href", /room=kitchen/);
});
test("Không WebGL vẫn mở đúng hồ sơ và lịch", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    });
  });
  await page.goto(cinema + "&unit=B0402");
  await expect(
    page.getByRole("link", { name: "Đặt lịch xem căn B0402" }),
  ).toHaveAttribute("href", "/appointments?property=B0402");
  await expect(page.locator(".cinema-failure a").first()).toHaveAttribute(
    "href",
    /B0402/,
  );
});

test("Không tự gán căn cho yêu cầu theo dự án hoặc mã không rõ", async ({
  page,
}) => {
  await page.goto("/contact?property=UNKNOWN");
  await expect(
    page.getByRole("link", { name: "Chọn lại căn →" }),
  ).toBeVisible();
  for (const query of [
    "?project=stillwater",
    "?property=A0302&property=B0402",
    "?property=B0402&room=living",
  ]) {
    await page.goto("/appointments" + query);
    await expect(page.getByLabel("Căn muốn tham quan")).toHaveValue("");
    await expect(page.getByText("Đăng nhập demo để đặt lịch")).toHaveCount(0);
  }
  await page.getByLabel("Căn muốn tham quan").selectOption("B0402");
  await expect(page.getByText(/Căn B0402 · Giờ Việt Nam/)).toBeVisible();
});
