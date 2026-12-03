import { expect, it } from "vitest";
import { useDemo } from "@/services/store";

it("rejects a queued action if the active actor changes before execution", async () => {
  const store = useDemo.getState();
  store.login("sales");
  const before = store.data.cms.headline;
  const pending = store.run({
    type: "cms",
    values: { headline: "Nội dung chờ gửi" },
  });
  store.login("admin");
  await expect(pending).rejects.toThrow("Phiên thao tác đã thay đổi");
  expect(useDemo.getState().data.cms.headline).toBe(before);
  await expect(
    store.run({ type: "cms", values: { headline: "Đã duyệt nội dung" } }),
  ).resolves.toBeDefined();
  expect(useDemo.getState().data.cms.headline).toBe("Đã duyệt nội dung");
  store.logout();
});
