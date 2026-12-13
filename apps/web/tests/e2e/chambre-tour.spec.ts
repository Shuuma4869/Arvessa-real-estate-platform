import { expect, test } from "@playwright/test";

test("the mobile A0302 bedroom tour loads its registered 4K image on zoom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const detailPath = "/spatial-flagships/tour/hires/A0302-bedroom-1-360.webp";
  const detailRequests: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname === detailPath) detailRequests.push(request.url());
  });
  await page.goto("/properties/A0302?view=tour&room=bedroom-1#residence");
  const tour = page.locator(".residence-experience");
  const camera = tour.locator('canvas[data-room="bedroom-1"]');
  await expect(camera).toHaveAttribute("data-panorama-width", "2048");
  expect(detailRequests).toHaveLength(0);
  const zoom = tour.getByRole("button", { name: "Phóng to góc nhìn", exact: true });
  await zoom.click();
  await zoom.click();
  await expect(camera).toHaveAttribute("data-panorama-width", "4096");
  expect(detailRequests).toHaveLength(1);
});
