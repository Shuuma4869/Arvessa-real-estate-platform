# ARVESSA — không gian sống 360°

Dollhouse và tour dùng bốn bố trí minh họa cho 83 căn. Mỗi bố trí có bốn trạm. Bốn ảnh của tuyến ba phòng ngủ mở vẫn phục vụ đường dẫn cũ. Hai mươi panorama hiện hành dùng WebP 4.096 × 2.048 và lớp xem trước 1.536 × 768. Các PNG tại đây lưu lần sản xuất trước ở c182217. PNG trung gian mới được xuất vào `.cache/spatial/arch-experience/panorama/`.

Nguồn hình học: `residence-layout.ts` và `interior-model.ts`. Cùng dữ liệu phòng dùng cho SVG 2D, dollhouse và vị trí camera tour. Mặt bằng phân bổ diện tích minh họa theo diện tích căn; không phải hồ sơ bàn giao. phối cảnh kiến trúc ý tưởng trong gallery có vai trò moodboard, không được dùng thay panorama.

Tái tạo từ `apps/web` sau khi cài browser Playwright:

```sh
node scripts/render-tours.mjs
```

Script chạy renderer WebGL cô lập bằng Playwright, CubeCamera sáu hướng, chuyển cubemap sang sphere 2:1, lưu PNG và WebP. Không tải asset từ mạng. `catalog.json` ghi kích thước, camera, SHA-256, byte size và nguồn. Ghi đè các bản render có cùng tên khi chủ động chạy lại script.

Viewer thật có look-around chuột/chạm/phím, FOV zoom, hotspot đổi panorama, minimap, trước/sau, đặt lại và fullscreen. Không mô phỏng chuyển động đi bộ tự do. Trường hợp WebGL không có, mất context hoặc tải ảnh thất bại sẽ quay về mặt bằng 2D.


## Thư viện vật liệu và đồ rời

Ba loại căn dùng chung sofa GlamVelvetSofa của Eric Chadwick / Wayfair, LLC (CC BY 4.0). Bản web được giảm texture xuống 512 px và đổi sang WebP. Gỗ sồi, đá và vải dùng các bản đồ màu, độ nhám và pháp tuyến của Poly Haven (CC0). [Nguồn và giấy phép](../../apps/web/public/spatial-flagships/CREDITS.md)

Chạy `node design/spatial/prepare-interior-library.mjs` từ thư mục gốc sau khi khôi phục nguồn trong `assets.lock.json`. Cả renderer ngoại tuyến và dollhouse tải cùng thư viện. Riêng căn A0302 dùng tám điểm nhìn từ file Blender có tọa độ cửa được ghi riêng trong `a0302-tour.json`.
