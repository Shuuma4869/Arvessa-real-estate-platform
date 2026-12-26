# 05 · Kiểm Thử, Hiệu Năng & Quy Trình Triển Khai

## 1. Chiến lược đảm bảo chất lượng đa tầng

| Tầng | Công cụ | Lệnh (chạy tại `D:\ARVESSA`) | Phạm vi |
|---|---|---|---|
| Kiểm tra kiểu tĩnh | TypeScript 6 (`strict`) | `npm run typecheck` | Toàn bộ `src/` và `tests/` |
| Phân tích mã nguồn | ESLint 9 + Next rules | `npm run lint` | Chất lượng React, Hooks, TS |
| Kiểm thử đơn vị & nghiệp vụ | Vitest 4 + Testing Library | `npm test` | **132 tests / 14 files** (domain, enterprise, council, business-rules, glazing, walk, residence, components) |
| Build sản phẩm | Next.js 16 Turbopack/SWC | `npm run build` | Xác nhận đóng gói SSR/Static sạch |
| Kiểm thử E2E & WCAG | Playwright + `@axe-core/playwright` | `npm run test:e2e` | Hành trình Buyer/CRM/Management, Spatial 3D, Responsive & Accessibility |

## 2. Ngân sách hiệu năng & 3D

- **Web Core Vitals mục tiêu:** `LCP ≤ 2.5 s`, `CLS ≤ 0.1`, phản hồi tương tác tức thì (`< 100 ms`).
- **Ngân sách 3D Showroom:**
  - Chuyển cảnh tách tầng desktop GPU: khung `p95 ≤ 16.7 ms` (60 FPS).
  - Độ trễ từ nhấn chọn căn đến khi ghim tương tác sẵn sàng: `≤ 2.5 s` (lạnh) / `≤ 1.5 s` (ấm).
  - Dung lượng GLB chính được kiểm soát dưới ngưỡng giới hạn nền tảng (tệp lớn nhất `Stillwater.glb` ~30.28 MB; tầng `light` chỉ 4.76–5.72 MB).
- **Mục tiêu khả năng tiếp cận** theo WCAG 2.1 AA, vùng chạm tối thiểu `44 × 44 CSS px` trên di động, điều hướng đầy đủ bằng bàn phím (`Tab`, `Enter`, `Escape`, phím mũi tên) và không phụ thuộc hoàn toàn vào màu sắc.

### Đo lại L11 và L07

- Chạy `npm run test:e2e -- performance.spec.ts` trong `apps/web`. Hồ sơ ghi URL, TTFB, dung lượng HTML truyền qua mạng, FCP, LCP và CLS cho ba ngữ cảnh mới mỗi cấu hình. So sánh cả lượt đầu và lượt kế tiếp. Giữ ngưỡng cho từng lượt. Cấu hình Next.js nhúng CSS để trình duyệt có thể vẽ trước khi tải xong các gói JS. Theo dõi thêm kích thước HTML do CSS có thể lặp trên nhiều trang.
- Chạy `npm run test:e2e -- photoreal.spec.ts`. Trên màn hình dưới 768 px, chế độ tự động ưu tiên GLB nhẹ. Chỉ nạp trước nội thất A0302 trên máy tính có kết nối phù hợp. Khi dùng SwiftShader ở chế độ tự động, kéo sa bàn sẽ tạm giảm chi tiết, khôi phục khi dừng. Kiểm tra lại ảnh tĩnh, vùng chọn căn, phím mũi tên, + và −. Chế độ đi trong căn có điều khiển riêng.
- Mở `/spatial-review?review=1`, chọn Mô hình 3D, chọn 60 giây rồi Đo hiệu năng xoay. Bài đo tự xoay giữ mô hình đầy đủ của mức chất lượng đã chọn. Đo riêng thao tác kéo thật. Ghi tên renderer, thiết bị, kích thước, mức chất lượng, p95, số khung, bộ nhớ và lỗi. Không quy đổi số liệu dựng bằng phần mềm sang FPS trên GPU thật.
- Dùng trình đọc màn hình trên thiết bị đích để thử thanh tìm, lỗi biểu mẫu, bảng duyệt, điều khiển mô hình và trả tiêu điểm sau khi đóng hộp thoại. Kết quả kiểm tra cây trợ năng không thay cho nghe đọc và ký nghiệm thu.

## 3. Quy trình nhánh Git & Triển khai Vercel

- **Hai nhánh duy nhất tồn tại trên GitHub (`origin`):**
  1. `nguyen-trong-tuan/frontend-demo` — Nhánh chính phát triển & nâng cấp liên tục.
  2. `main` — Nhánh phát hành sản xuất, tự động kích hoạt build và triển khai trên Vercel (`https://arvessa-platform.vercel.app/`).
- **Luồng phát hành chuẩn:**
  1. Phát triển và kiểm thử xanh trên `nguyen-trong-tuan/frontend-demo`.
  2. Push `origin nguyen-trong-tuan/frontend-demo`.
  3. Merge sạch vào `main` (`git merge --no-ff nguyen-trong-tuan/frontend-demo`).
  4. Push `origin main` và xác minh deployment `READY` trên Vercel.
  5. Quay lại `nguyen-trong-tuan/frontend-demo` cho đợt nâng cấp tiếp theo.
- **GitHub Actions CI:** Workflow `.github/workflows/frontend.yml` tự động chạy `typegen`, `typecheck`, `lint`, `test`, `build` và Playwright (Chromium, Firefox, WebKit) cho mọi push/PR vào `main`.

## Kiểm tra bản demo trên tên miền phát hành

Phiên bản giao diện có 10 vai, bao gồm Nhân sự. Giá trị rbacRoles bằng 9 tại đường dẫn xem trước v1 là phạm vi mô phỏng cũ. Bài kiểm thử đăng nhập phải đi qua đủ mười vai của frontend. Các thay đổi không yêu cầu dịch vụ hoặc cơ sở dữ liệu.

1. Dùng hồ sơ trình duyệt mới. Chuyển giao công việc trước khi đổi vai nhân sự. Kiểm tra người dùng mới, phiên đã hết hiệu lực và tình huống không còn nhân viên hợp lệ.
2. Ký A0302 sau điều chuyển. Nếu người phụ trách không phải chuyên viên hợp lệ, vào Tài chính, chọn chuyên viên và trưởng nhóm cùng nhóm. Xác nhận mã hai người khác nhau. Duyệt và ghi nhận chi bằng hai nhân viên Tài chính riêng biệt. Không thay đổi hồ sơ đã chi.
3. Mở Bàn giao trước khi lên lịch. Tạo phiếu từ liên kết và đối chiếu mã hợp đồng. Duyệt đề nghị hoàn ở giao dịch chưa ký, đối chiếu hai hàng đợi và số dư.
4. So sánh giao diện sáng và tối ở cùng chiều rộng. Kiểm tra điều hướng phím, phóng to 200%, căn mẫu, quay lại căn đang chọn và đồng hồ ở bốn mốc. Đo ba lượt LCP, CLS cho mỗi cấu hình bằng bộ nhớ đệm mới, tách kết quả CI khỏi kết quả trên tên miền.
5. Nghiệm thu riêng với người dùng từng vai, NVDA hoặc VoiceOver, Pixel 7 và RTX 3060. Quay cảnh 60 giây ở 1080p, ghi thời gian khung hình và bộ nhớ. Lưu mã commit, thiết bị, trình duyệt, dữ liệu mẫu và trạng thái thực tế cho từng ca. Kết quả tự động không thay cho xác nhận này.
