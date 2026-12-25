# 03 · Trực Quan Hóa Không Gian 3D & Hệ Thống Thiết Kế

## 1. Hệ nhận diện thương hiệu *Architectural Aperture*

- **Tên thương hiệu:** ARVESSA
- **Khẩu hiệu:** *Architecture · Vision · Experience*
- **Hệ màu Luminous Pearl · Coastal Emerald · Midnight Sapphire:**

| Token / Vai trò | Mã màu | Ứng dụng |
| --- | --- | --- |
| **Pearl Canvas** | `#F4F7FA` | Nền trang công khai, lớp lưới khí quyển sáng |
| **Midnight Sapphire** | `#0A242C` | Chữ tiêu đề chính, nền tối điện ảnh, điểm neo chiều sâu |
| **Coastal Emerald** | `#0D7A7F` | Nút hành động chính, chỉ báo bước hiện tại, viền tiêu điểm |
| **Sapphire Accent** | `#2A8FC4` | Biểu đồ đối chiếu, trạng thái đã cọc, điểm nhấn dữ liệu |
| **Champagne Hairline** | `#C9A461` | Điểm nhấn viền mảnh tiết chế |
| **Refractive Glass (Light)** | `rgba(255, 255, 255, 0.74)` + `blur(22px) saturate(180%)` | Header nổi, topbar taskbar, sidebar, thẻ KPI và bộ lọc |
| **Refractive Glass (Dark)** | `rgba(10, 26, 36, 0.62)` + `blur(22px) saturate(185%)` | HUD showroom 3D, Tower Glass Card, thanh thời điểm nắng |

- **Typography:**
  - Tiêu đề trưng bày: **Cormorant Garamond Variable** (hỗ trợ đầy đủ dấu tiếng Việt).
  - Giao diện & số liệu: **Manrope Variable** kết hợp `font-variant-numeric: tabular-nums` trên toàn bộ giá tiền, diện tích, tỷ lệ và mốc thời gian.

## 2. Kiến trúc Spatial 3D WebGL2 (`apps/web/src/features/spatial/`)

| Thành phần | Tệp chính | Năng lực nổi bật |
| --- | --- | --- |
| **Showroom 3D Flagship** | `residence-cinema.tsx`, `flagship-canvas.tsx`, `flagship-flight.ts` | Hai tháp The Stillwater tương tác thật, thẻ kính Tower Glass Card chọn tầng/căn (`T6..T1`), thanh thời điểm ánh sáng (`10:30` / `17:45` / `20:00`), menu chất lượng gọn nhẹ. |
| **Đường chân trời & Ánh sáng** | `estuary-horizon.ts`, `stillwater-garden.ts`, `solar-presets.ts` | Bầu trời ven biển xanh trong, mặt nước phản xạ Fresnel ngọc bích, tán cây xanh tự nhiên (`0x4d7458`), 4 preset nắng cân bằng độ sáng và tương phản. |
| **Cắt lớp Dollhouse & Đi bộ A0302** | `flagship-canvas.tsx`, `walk-controls.ts`, `table-uv.ts` | Mô hình nội thất A0302 (107 m², 2 PN) trên nền studio twilight sapphire sâu (`#122332`), va chạm tránh đồ đạc lưới 5 cm, hỗ trợ WASD và chạm sàn. |
| **Tour 360° Live View** | `panorama-canvas.tsx` | Ảnh cầu equirectangular 2:1, la bàn SVG động kèm góc xoay số thực (`°`), chuyển 8 điểm nhìn qua ghim đánh số và sơ đồ nhỏ. |
| **Interactive Masterplan** | `building-canvas.tsx`, `project-visuals.tsx` | Phối cảnh toàn khu với thanh chuyển góc máy nhanh, bộ lọc hướng/giá/tầng đồng bộ với nhãn tháp và thẻ mặt bằng mini. |
| **Mặt bằng biên tập 2D & Dự toán** | `residence-plan.tsx`, `valuation-card.tsx` | Bản vẽ SVG động có zoom/pan, tải SVG, cùng bảng dự toán khoản vay & lịch thanh toán 4 đợt tương tác tức thì. |

## 3. Phân tầng chất lượng & Khả năng phục hồi

- Tự động phát hiện thiết bị yếu / `saveData` / software rasterizer để chọn tier `light` và DPR phù hợp (`1.0–1.5`).
- Dọn dẹp triệt để geometries, materials, textures, audio nodes và listeners khi unmount nhằm tránh rò rỉ VRAM hoặc mất WebGL context.
- Luôn hỗ trợ phương án **2D list & floorplan fallback** và tôn trọng `prefers-reduced-motion`.

## 4. Nguồn gốc & Bản quyền tài sản

- **Mô hình GLB & Cảnh 3D:** Dẫn xuất từ hai cảnh nguồn Blender dự án được bảo quản ngoại tuyến (`assets/spatial-sources/`, không đẩy lên GitHub/Vercel do kích thước lớn).
- **Bầu trời HDR:** Sử dụng tài sản CC0 từ Poly Haven (`spruit-sunrise.hdr`, `belfast_sunset_puresky`, `kloofendal_48d_partly_cloudy_puresky`) đã chuẩn hóa hướng nắng và độ phân giải.
- **Thư viện phối cảnh thương mại:** Tách biệt hoàn toàn khỏi ảnh render WebGL và tài liệu tham chiếu nội bộ. Ảnh minh họa được ghi chú rõ không phải ảnh hiện trạng công trình.
- **Âm thanh môi trường:** Tổng hợp bằng Web Audio API sau khi người dùng chủ động bật (`mặc định tắt`).
