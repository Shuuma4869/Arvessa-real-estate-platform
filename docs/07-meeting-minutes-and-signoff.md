> Biểu mẫu lịch sử. Trạng thái ký duyệt phiên bản frontend hiện tại còn mở. Xem ARVESSA_DOCUMENTATION/Frontend_Recovery/README.md trong workspace nghiệm thu.

# 07. Biên bản Cuộc họp Rà soát & Nghiệm thu Giao diện (MOM & UAT Sign-off)

**Mã biểu mẫu:** ARV-MOM-007  
**Dự án:** Nền tảng Bất động sản Cao cấp ARVESSA  
**Giai đoạn:** Đợt 3 — Obsidian · Alabaster · Champagne Gold, Showroom 3D, Âm thanh & 9 Vai trò

---

## I. Thông tin cuộc họp

| Hạng mục | Nội dung |
| --- | --- |
| **Chủ đề** | Rà soát nâng cấp hệ thống thị giác Đợt 3, video hero xoay tròn, Showroom 3D chuẩn tham chiếu, động cơ âm thanh, 9 vai trò và chuẩn hóa hồ sơ tài liệu |
| **Ngày họp** | 25/12/2026 |
| **Hình thức** | Trực tuyến / Phòng họp dự án |
| **Người chủ trì** | Quản lý Dự án ARVESSA |
| **Thành phần tham dự** | Đại diện Sản phẩm, Kiến trúc sư Hệ thống, Nhóm Frontend & 3D, Nhóm BA/QA |

---

## II. Nội dung đã rà soát

1. **Hệ thống thị giác Obsidian · Warm Alabaster · Champagne Gold:** Đã thay thế hoàn toàn bảng màu xanh nhợt cũ sang hệ màu tối sang trọng, kính mờ tối (smoked glass) trên các sân khấu kiến trúc và đặt mục tiêu tương phản chữ theo WCAG 2.1 AA.
2. **Landing Page Video Hero & Kết trang:** Mở màn toàn màn hình với video kiến trúc xoay tròn lặp mượt (`stillwater-hero-orbit.{mp4,webm}`), hoàn thiện mục 07 (3 góc nhìn), 08 (FAQ tương tác & biểu mẫu CRM), 09 (thư mời Obsidian) và Footer 12 cột.
3. **Showroom 3D, Tổng mặt bằng & Âm thanh:** Hoàn thiện `/showroom` (tháp 9B, mặt cắt ngày ↔ đêm khớp điểm ảnh, Penthouse PH 20, sảnh Arrival, 360° Live View + la bàn SVG), `/explorer?mode=aerial`, giữ nguyên chế độ WebGL GLB và bổ sung `ArvessaSoundEngine` + `SoundBar`.
4. **Đăng nhập & 9 vai trò Executive Dashboards:** Sidebar Obsidian phân nhóm rõ ràng, trang đăng nhập sảnh Arrival kèm danh bạ 9 vai trò và biểu đồ SVG riêng biệt cho từng vai trò.
5. **Hồ sơ tài liệu & Kho mã nguồn:** Chuẩn hóa bộ hồ sơ `ARVESSA_DOCUMENTATION` theo bố cục `PTTKPM_Kinetiq` (BRD, SRS, FRS, RTM, Báo cáo nghiệm thu, Mẫu biên bản họp tái sử dụng `.docx`, thư mục `Diagrams/` duy nhất).
6. **Kiểm tra tự động & Triển khai:** Sửa lỗi timeout SwiftShader trên Ubuntu CI; duy trì 02 nhánh chuẩn trên GitHub (`main` và `nguyen-trong-tuan/frontend-demo`), triển khai sản xuất trên Vercel tại https://arvessa-platform.vercel.app/.

---

## III. Bảng kiểm nghiệm thu (UAT Checklist)

| STT | Hạng mục kiểm tra | Tiêu chí đạt | Trạng thái | Ghi chú |
| --- | --- | --- | --- | --- |
| 1 | `typecheck` & `lint` | Không lỗi kiểu dữ liệu, không lỗi ESLint | ☐ Đạt / ☐ Cần sửa | Ghi mã commit khi ký |
| 2 | Unit tests (Vitest) | 100% pass (≥ 120 bài kiểm thử) | ☐ Đạt / ☐ Cần sửa | |
| 3 | Build sản xuất (Next.js) | Biên dịch thành công không cảnh báo nghiêm trọng | ☐ Đạt / ☐ Cần sửa | |
| 4 | Kiểm thử E2E & WCAG | Đạt toàn bộ luồng, 0 lỗi critical/serious axe-core | ☐ Đạt / ☐ Cần sửa | |
| 5 | GitHub Actions CI | `Frontend demo verification` đạt trạng thái `success` trên `main` | ☐ Đạt / ☐ Cần sửa | |
| 6 | Triển khai Vercel Production | Trạng thái `READY`, truy cập HTTP 200 | ☐ Đạt / ☐ Cần sửa | |

---

## IV. Quyết định & Kế hoạch tiếp theo

- **Kết luận:** Đề xuất phát hành bản trình diễn Đợt 3, chờ xác nhận chữ ký. sử dụng biểu mẫu tái sử dụng `06_Mau_Bien_Ban_Cuoc_Hop_ARVESSA.docx` cho các phiên rà soát tiếp theo.
- **Kế hoạch Giai đoạn 4:** Render panorama equirectangular 360° thực từ Blender/Unreal, video drone kiến trúc 4K thực, kết nối Backend API (`openapi.json`), PostgreSQL (`schema.sql`) và xác thực SSO/JWT server-side.

---

## V. Chữ ký xác nhận

| Vai trò | Họ và tên | Chữ ký | Ngày ký |
| --- | --- | --- | --- |
| Quản lý Dự án | ________________________ | ______________ | __/__/2026 |
| Trưởng nhóm Kỹ thuật | ________________________ | ______________ | __/__/2026 |
| Đại diện Nghiệp vụ (BA) | ________________________ | ______________ | __/__/2026 |
| Trưởng nhóm Kiểm thử (QA) | ________________________ | ______________ | __/__/2026 |
