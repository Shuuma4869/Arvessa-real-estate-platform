import AxeBuilder from "@axe-core/playwright";
import { test,expect,type Page } from "@playwright/test";
async function login(page:Page, role:string){
 await page.goto("/sign-in");
 await page.getByLabel("Vai trò trình diễn",{exact:true}).selectOption(role);
 await page.getByRole("button",{name:"Vào không gian demo"}).click();
 await expect(page.locator(".workspace-heading")).toBeVisible();
}
test("AG04/09/18 · direct B0604, keyboard menu and tower placement",async({page})=>{
 await page.goto("/showroom?sample=B0604");
 const panel=page.locator(".sig-floor-card");
 await expect(panel).toContainText("B0604");
 for(const tower of ["A","B"]){
   await page.getByRole("button",{name:"Tháp "+tower,exact:true}).click();
   await expect.poll(()=>panel.evaluate((el)=>{
     const p=el.getBoundingClientRect(),t=document.querySelector(".sig-floor-overlay")!.getBoundingClientRect();
     return p.right<=t.left?"A":p.left>=t.right?"B":"blocked";
   })).toBe(tower);
 }
 await page.locator(".sig-open-cutaway-btn").click();
 const trigger=page.locator(".sig-dropdown-btn");
 await expect(trigger).toContainText("B0604");
 await trigger.click();
 await page.keyboard.press("Escape");
 await expect(trigger).toBeFocused();
 await expect(trigger).toHaveAttribute("aria-expanded","false");
 await page.locator(".sig-room-pin").first().click();
 await expect(page.getByRole("dialog")).toContainText("B0604");
 await expect(page.getByRole("dialog")).not.toContainText("A0604");
 await expect(page.getByRole("dialog").locator("a[href*='appointments']")).toHaveAttribute("href",/B0604/);
});
test("AG01/02/03 · scope and preparer guard",async({page})=>{
 await login(page,"finance_controller");
 const desk=page.locator(".md-desk");
 await expect(desk).toContainText("480.000.000");
 await expect(desk.getByRole("button",{name:"Kiểm soát xác nhận độc lập"})).toHaveCount(0);
 await desk.getByLabel("Phạm vi dự án").selectOption("horizon");
 await expect(desk).not.toContainText("A0204");
 await expect(desk).toContainText("Không có chứng từ");
 await page.reload();
 await expect(desk.getByLabel("Phạm vi dự án")).toHaveValue("horizon");
 await desk.getByRole("button",{name:"Xóa bộ lọc"}).click();
 await expect(desk).toContainText("A0204");
});
test("AG17 · keyboard-only lookup",async({page})=>{
 await login(page,"sales");
 await page.keyboard.press("Control+k");
 await expect(page.getByLabel("Tìm chức năng hoặc mã căn",{exact:true})).toBeFocused();
 await page.keyboard.type("A0302");
 await page.keyboard.press("Enter");
 await expect(page).toHaveURL(/properties\/A0302/);
});
test("AG06/15 · outside office hours never creates a booking",async({page})=>{
 await login(page,"buyer");
 await page.goto("/appointments?property=B0604");
 await page.getByRole("button",{name:"Chọn lịch tham quan"}).click();
 const dialog=page.getByRole("dialog");
 const date=new Date(Date.now()+86400000*3).toISOString().slice(0,10);
 await dialog.locator("input[type=datetime-local]").fill(date+"T02:30");
 await dialog.locator("button[type=submit]").click();
 await expect(dialog).toContainText("Chọn giờ bắt đầu từ 08:30");
 await expect(dialog.getByText("Kết quả / phản hồi")).toHaveCount(0);
});

test("AG23 · dark sales tabs and visible showroom labels at 360px", async ({page}) => {
  await page.setViewportSize({width:360,height:800});
  await page.goto("/showroom");
  await expect(page.locator(".sig-floor-band.is-active")).toHaveAccessibleName(/Tầng 3 · A0302.*Căn mẫu 3D/);
  const labels = await new AxeBuilder({page}).withRules(["label-content-name-mismatch"]).analyze();
  expect(labels.violations).toEqual([]);
  await login(page,"sales");
  await page.getByRole("button",{name:"Chuyển sang giao diện tối"}).click();
  const tabs = page.locator(".tw-view-tabs [role=tab]");
  await tabs.first().focus();
  for (const [key, index] of [["ArrowRight",1],["End",2],["ArrowRight",0],["ArrowLeft",2],["Home",0]] as const) {
    await page.keyboard.press(key);
    await expect(tabs.nth(index)).toBeFocused();
    await expect(tabs.nth(index)).toHaveAttribute("aria-selected","true");
  }
  const contrast = await new AxeBuilder({page}).include(".tw-view-bar").withRules(["color-contrast"]).analyze();
  expect(contrast.violations).toEqual([]);
});
