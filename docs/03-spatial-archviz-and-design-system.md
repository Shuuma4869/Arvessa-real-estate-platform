# 03 · Trực Quan Hóa Không Gian 3D & Hệ Thống Thiết Kế

## 1. Hệ nhận diện thương hiệu *Architectural Aperture*

- **Tên thương hiệu:** ARVESSA
- **Khẩu hiệu:** *Architecture · Vision · Experience*
- **Triết lý màu sắc:**

| Token / Vai trò | Mã màu | Ứng dụng |
|---|---|---|
| **Ivory Canvas** | `#F6F2E9` | Nền trang công khai, bảng số liệu và văn bản sáng |
| **Deep Forest** | `#102F28` | Chữ tiêu đề chính, thanh điều khiển, sidebar active indicator |
| **Pine Action** | `#123E34` | Nút hành động chính, thanh tiến độ, trạng thái đạt |
| **Burnished Bronze** | `#AE8555` | Điểm nhấn trang trí, bước hiện tại, đường kẻ kiến trúc |
| **Smoked Glass** | `rgba(14, 30, 29, 0.78)` + `blur(16–20px)` | HUD showroom, thẻ xem nhanh tháp và bảng lọc masterplan |

- **Typography:**
  - Tiêu đề trưng bày: **Cormorant Garamond Variable** (hỗ trợ đầy đủ dấu tiếng Việt).
  - Giao diện & số liệu: **Manrope Variable** kết hợp `font-variant-numeric: tabular-nums` trên toàn bộ giá tiền, diện tích, tỷ lệ và mốc thời gian.

## 2. Kiến trúc Spatial 3D WebGL2 (`apps/web/src/features/spatial/`)

| Thành phần | Tệp chính | Năng lực nổi bật |
|---|---|---|
| **Showroom 3D Flagship** | `residence-cinema.tsx`, `flagship-canvas.tsx`, `flagship-flight.ts` | Hai tháp The Stillwater tương tác thật, thẻ kính khói chọn tầng/căn (`T6..T1`), thanh thời điểm ánh sáng (`10:30` / `17:45` / `20:00`), menu chất lượng gọn nhẹ (`Tự động` / `Nhẹ` / `Cân bằng` / `Chi tiết cao`). |
| **Đường chân trời & Ánh sáng** | `estuary-horizon.ts`, `stillwater-garden.ts`, `directional-visibility.ts` | Phản xạ HDR căn hướng nắng theo từng preset, sương mờ khí quyển theo giờ, ánh đèn đô thị xa ở chế độ chạng vạng, tán cây ven sông theo tầng LOD và trường che khuất ánh sáng bake sẵn (`*.bin`). |
| **Cắt mái Dollhouse & Đi bộ A0302** | `flagship-canvas.tsx`, `walk-controls.ts`, `table-uv.ts` | Mô hình nội thất A0302 (107 m², 2 PN) với lớp hoàn thiện `atelier-51` (`suite.glb` / `suite-lite.glb`), phục hồi UV bàn trà (`A0302-table-v1-*.bin`), va chạm tránh đồ đạc theo lưới 5 cm, hỗ trợ WASD và chạm sàn. |
| **Tour 360° Live View** | `panorama-canvas.tsx` | Ảnh cầu equirectangular 2:1, la bàn SVG động kèm góc xoay số thực (`°`), gợi ý tương tác tự ẩn, chuyển 8 điểm nhìn qua ghim đánh số và sơ đồ nhỏ. |
| **Interactive Masterplan** | `building-canvas.tsx`, `project-visuals.tsx` | Phối cảnh toàn khu với thanh chuyển góc máy nhanh (`Toàn khu`, `Tháp A/B`, `Hướng Bắc`, `Bờ sông`), bộ lọc hướng/giá/tầng đồng bộ với nhãn tháp và thẻ mặt bằng mini. |
| **Mặt bằng biên tập 2D & Dự toán** | `residence-plan.tsx`, `valuation-card.tsx` | Bản vẽ SVG động có zoom/pan, bật/tắt nội thất & kích thước, tải SVG, cùng bảng dự toán khoản vay & lịch thanh toán 4 đợt tương tác tức thì. |

## 3. Phân tầng chất lượng & Khả năng phục hồi

- Tự động phát hiện thiết bị yếu / `saveData` / software rasterizer (SwiftShader) để chọn tier `light` và DPR phù hợp (`1.0–1.5`).
- Dọn dẹp triệt để geometries, materials, textures, audio nodes và listeners khi unmount nhằm tránh rò rỉ VRAM hoặc mất WebGL context.
- Luôn hỗ trợ phương án **2D list & floorplan fallback** và tôn trọng `prefers-reduced-motion`.

## 4. Nguồn gốc & Bản quyền tài sản

- **Mô hình GLB & Cảnh 3D:** Dẫn xuất từ hai cảnh nguồn Blender dự án được bảo quản ngoại tuyến (`assets/spatial-sources/`, không đẩy lên GitHub/Vercel do kích thước > 300 MB/tệp) kết hợp lớp hoàn thiện `atelier-51/` phục vụ runtime web.
- **Bầu trời HDR:** Sử dụng tài sản CC0 từ Poly Haven (`spruit-sunrise.hdr`, `belfast_sunset_puresky`, `kloofendal_48d_partly_cloudy_puresky`) đã chuẩn hóa hướng nắng và độ phân giải.
- **Thư viện ảnh thương mại:** Tách biệt hoàn toàn khỏi ảnh render WebGL và tài liệu tham chiếu riêng tư (`ARVESSA_REFERENCES/Tham_chieu/`). Ảnh minh họa được ghi chú rõ không phải ảnh hiện trạng công trình.
- **Âm thanh môi trường:** Tổng hợp hoàn toàn bằng Web Audio API sau khi người dùng chủ động bật (`mặc định tắt`), không sử dụng file nhạc có bản quyền bên thứ ba.
