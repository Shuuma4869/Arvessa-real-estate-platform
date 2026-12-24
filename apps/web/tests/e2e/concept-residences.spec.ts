import { test, expect } from "@playwright/test";

test("compact concept dollhouse loads the fitted kitchen and opens its matching panorama", async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/properties/A0103");
  const area = page.getByRole("region",{name:"Khám phá không gian căn A0103"});
  await area.getByRole("button",{name:"Kích thước", exact:true}).click();
  await expect(area.getByLabel("Chú giải mặt bằng")).toBeVisible();
  await area.getByRole("button",{name:"Dollhouse 3D",exact:true}).click();
  await expect(area.locator('canvas[data-furniture-ready="true"]')).toHaveAttribute("data-quality","light");
  expect(await page.evaluate(()=>performance.getEntriesByType("resource")
    .some(entry=>new URL(entry.name).pathname.endsWith("/light/kitchen-joinery.glb")))).toBe(true);
  await area.locator(".room-navigation").getByRole("button",{name:"Bếp & phòng ăn"}).click();
  await area.getByRole("button",{name:"Tour 360°",exact:true}).click();
  await expect(area.locator("canvas[data-room]")).toHaveAttribute("data-room","kitchen");
  await expect(area).toHaveAttribute("data-tour-asset","2br-gallery");
});
