import { expect, test } from "@playwright/test";

const selected = "/showroom?view=cinema&unit=A0302";
test.setTimeout(110000);

test("A0302 · qua ban công, đi bộ, đổi điểm và giữ phòng khi đặt lịch", async ({page}) => {
  await page.route("**/*.mp4*", route => route.abort());
  await page.goto(selected);
  const main = page.locator("main.cinema");
  const room = page.locator(".apartment .flagship-model");
  await page.getByRole("button",{name:"Vào phòng khách",exact:true}).click();
  await expect(main).toHaveAttribute("data-inside","true",{timeout:60000});
  await expect(room).toHaveAttribute("data-shell-visible","true");
  await expect(room).toHaveAttribute("data-camera",/^3\.62,1\.55,8\.18/);
  await expect(room.locator("canvas")).toBeFocused();
  if (process.env.ARVESSA_BROWSER === "chrome" &&
      !(await room.locator("canvas").getAttribute("data-renderer"))?.includes("SwiftShader")) {
    await expect(room).toHaveAttribute("data-approach","1.000");
    await expect(room).toHaveAttribute("data-contact","baked");
  }
  await page.getByRole("button",{name:"Tiến một bước"}).click();
  await expect(room).not.toHaveAttribute("data-camera",/^3\.62,1\.55,8\.18/);
  await page.getByRole("button",{name:"Xem 360° tại điểm"}).click();
  await expect(page.locator('canvas[data-room="living"]')).toBeVisible({timeout:30000});
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByLabel("Điểm bắt đầu đi bộ").selectOption("kitchen");
  await expect(room.locator("canvas")).toHaveAttribute("data-transfer", /0\.[0-9]+/);
  await expect(room).toHaveAttribute("data-camera",/^5\.42,1\.55,8\.15/,{timeout:25000});
  await expect(page.locator("main.cinema header a[href*='appointments']")).toHaveAttribute("href",/property=A0302.*room=kitchen/);
  await page.getByRole("button",{name:"Chạng vạng",exact:true}).click();
  await expect(room).toHaveAttribute("data-sun-blend","1",{timeout:25000});
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Về tháp",exact:true}).click();
  await expect(main).toHaveAttribute("data-stage","outside");
  await expect(main).toHaveAttribute("data-unit","A0302");
  await expect(page.locator(".tower [data-inset]")).toHaveCount(0);
});

test("Hủy trong khi chờ vỏ căn không tự đưa khách vào sau khi tải xong",async ({page})=>{
  let resume!: () => void;
  const barrier = new Promise<void>(resolve=>{resume=resolve});
  await page.route("**/A0302-shell.glb",async route=>{await barrier;await route.continue()});
  await page.goto(selected);
  const quick=page.getByRole("button",{name:"Vào phòng khách",exact:true});
  const shell=page.waitForRequest("**/A0302-shell.glb",{timeout:60000});
  await quick.click();
  try {
    await shell;
    await page.getByRole("button",{name:"Hủy",exact:true}).click();
    await expect(quick).toBeVisible();
  } finally { resume(); }
  await expect(page.locator("main.cinema")).toHaveAttribute("data-stage","outside");
  await page.emulateMedia({reducedMotion:"reduce"});
  await quick.click();
  await expect(page.locator("main.cinema")).toHaveAttribute("data-inside","true",{timeout:60000});
  await expect(page.locator(".tower [data-progress]")).toHaveCount(0);
});


test("A0302 · đổi hai phòng tắm, xoay tại chỗ và trở lại phòng khách", async ({page}) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/\.(mp4|webm)/, route => route.abort());
  await page.goto(selected + "&level=home&walk=bath-1&light=golden");
  const model = page.locator(".apartment .flagship-model");
  await expect(model).toHaveAttribute("data-shell-visible", "true", {timeout:60000});
  const station = page.getByLabel("Điểm bắt đầu đi bộ");
  for (const [id, eye] of [["bath-1","9.17,1.48,1.20"],["bath-2","9.18,1.48,3.16"]]) {
    await station.selectOption(id);
    await expect(model).toHaveAttribute("data-camera", eye);
    const before = await model.getAttribute("data-target");
    const canvas = model.locator("canvas");
    const rect = (await canvas.boundingBox())!;
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 64, y, {steps: 8});
    await page.mouse.up();
    await expect(model).not.toHaveAttribute("data-target", before!);
    await expect(model).toHaveAttribute("data-camera", eye);
    expect(await canvas.evaluate((c: HTMLCanvasElement) => c.getContext("webgl2")?.isContextLost())).toBe(false);
  }
  await station.selectOption("living");
  await expect(model).toHaveAttribute("data-camera", "4.65,1.55,5.90");
  expect(errors).toEqual([]);
});
