# 03 · Trực Quan Hóa Không Gian 3D, Âm Thanh & Hệ Thống Thiết Kế

## 1. Hệ nhận diện thương hiệu *Architectural Aperture*

- **Tên thương hiệu:** ARVESSA
- **Khẩu hiệu:** *Architecture · Vision · Experience*
- **Hệ màu Obsidian · Warm Alabaster · Burnished Champagne Gold · Emerald:**

| Token / Vai trò | Mã màu | Ứng dụng |
| --- | --- | --- |
| **Obsidian** | `#111418` | Sidebar điều hành, header nổi, footer 12 cột, nút hành động chính, sân khấu tối |
| **Deep Void** | `#0C0F12` | Nền Showroom 3D toàn màn hình, chế độ tối, gradient đáy sân khấu video |
| **Warm Alabaster** | `#F8F7F4` | Nền trang sáng, bề mặt thẻ nội dung và bảng điều hành |
| **Pure White** | `#FFFFFF` | Thẻ KPI, thẻ phân tích và biểu mẫu tương tác |
| **Champagne Gold** | `#C6A15B` / `#DFC080` | Điểm nhấn viền mảnh, chỉ báo bước đang hoạt động, biểu tượng nền tối |
| **Champagne Text (WCAG AA)** | `#7C5E24` | Nhãn phụ eyebrow và liên kết điểm nhấn trên nền sáng (tương phản ≥ 5.8:1) |
| **Emerald** | `#15803D` | Trạng thái căn còn trống, xác nhận giao dịch và chỉ báo SLA đạt |
| **Smoked Glass (Dark)** | `rgba(14, 17, 22, 0.72)` + `blur(22px) saturate(160%)` | HUD Showroom 3D, thẻ chọn tầng, thanh điều khiển video và cửa sổ 360° |

- **Typography:**
  - Tiêu đề trưng bày: **Cormorant Garamond Variable** (hỗ trợ đầy đủ dấu tiếng Việt).
  - Giao diện & số liệu: **Manrope Variable** kết hợp `font-variant-numeric: tabular-nums` trên toàn bộ giá tiền, diện tích, tỷ lệ và mốc thời gian.

## 2. Kiến trúc Spatial 3D, Video Hero & Audio (`apps/web/src/features/spatial/`, `src/lib/`)

| Thành phần | Tệp chính | Năng lực nổi bật |
| --- | --- | --- |
| **Orbital Hero Video** | `cinematic-hero.tsx`, `cinematic-media.tsx`, `media-manifest.ts` | Video kiến trúc xoay tròn lặp mượt (`stillwater-hero-orbit.mp4` 2.47 MB @ `2560×1440` / `.webm` `1920×1080`) với poster QHD sắc nét. |
| **Signature Showroom 3D** | `signature-showroom.tsx`, `signature-pano-modal.tsx` | 4 chế độ (`Residences`, `Cutaway` ngày/đêm mượt không artifact, `Penthouse A0604 tầng 6` popover chống cắt khung, `Arrival` 3 ảnh phối cảnh). Chỉ các phòng có ảnh cầu tương ứng ở A0302 mới bật 360° `THREE.SphereGeometry`. |
| **WebGL GLB High-Detail** | `residence-cinema.tsx`, `flagship-canvas.tsx`, `walk-controls.ts` | Tự động dựng hình mức **`high`** trên thiết bị có GPU (không bắt người dùng chọn thủ công); tự giảm tải trên SwiftShader/saveData. |
| **Bản vẽ kỹ thuật CAD** | `residence-plan.tsx`, `plan-sheet.css` | Khung tên bản vẽ tỷ lệ `1:50`, la bàn Bắc, kích thước mặc định hiển thị và bảng thống kê diện tích phòng tương tác. |
| **Tổng mặt bằng River View** | `district-masterplan.tsx`, `explorer.tsx` | Toàn màn hình không bị chồng header, thanh lọc `LuxurySelect` kính mờ, 5 góc nhìn maquette và nút chuyển 1 chạm sang WebGL. |
| **Động cơ âm thanh Web Audio** | `src/lib/sound.ts`, `src/components/sound-bar.tsx` | `ArvessaSoundEngine` có bộ nén động, giới hạn đa âm (5), cooldown chống ồn, hợp âm UI/Spatial/Outcome và âm thanh nền sảnh kiến trúc (mặc định tắt). |

## 3. Phân tầng chất lượng & Khả năng phục hồi

- Tự động phát hiện thiết bị yếu / `saveData` / software rasterizer (SwiftShader) để cân chỉnh tốc độ bước di chuyển và DPR hợp lý (`1.0–1.5`).
- Dọn dẹp triệt để geometries, materials, textures, audio nodes và listeners khi unmount.
- Luôn hỗ trợ phương án **2D list & floorplan fallback** và tôn trọng `prefers-reduced-motion`.
