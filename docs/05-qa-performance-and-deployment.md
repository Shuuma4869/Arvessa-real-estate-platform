# 05 · Kiểm Thử, Hiệu Năng & Quy Trình Triển Khai

## 1. Chiến lược đảm bảo chất lượng đa tầng

| Tầng | Công cụ | Lệnh (chạy tại `D:\ARVESSA`) | Phạm vi |
|---|---|---|---|
| Kiểm tra kiểu tĩnh | TypeScript 6 (`strict`) | `npm run typecheck` | Toàn bộ `src/` và `tests/` |
| Phân tích mã nguồn | ESLint 9 + Next rules | `npm run lint` | Chất lượng React, Hooks, TS |
| Kiểm thử đơn vị & nghiệp vụ | Vitest 4 + Testing Library | `npm test` | **120 tests / 12 files** (domain, enterprise, council, business-rules, glazing, walk, residence, components) |
| Build sản phẩm | Next.js 16 Turbopack/SWC | `npm run build` | Xác nhận đóng gói SSR/Static sạch |
| Kiểm thử E2E & WCAG | Playwright + `@axe-core/playwright` | `npm run test:e2e` | Hành trình Buyer/CRM/Management, Spatial 3D, Responsive & Accessibility |

## 2. Ngân sách hiệu năng & 3D

- **Web Core Vitals mục tiêu:** `LCP ≤ 2.5 s`, `CLS ≤ 0.1`, phản hồi tương tác tức thì (`< 100 ms`).
- **Ngân sách 3D Showroom:**
  - Chuyển cảnh tách tầng desktop GPU: khung `p95 ≤ 16.7 ms` (60 FPS).
  - Độ trễ từ nhấn chọn căn đến khi ghim tương tác sẵn sàng: `≤ 2.5 s` (lạnh) / `≤ 1.5 s` (ấm).
  - Dung lượng GLB chính được kiểm soát dưới ngưỡng giới hạn nền tảng (tệp lớn nhất `Stillwater.glb` ~30.28 MB; tầng `light` chỉ 4.76–5.72 MB).
- **Mục tiêu khả năng tiếp cận** theo WCAG 2.1 AA, vùng chạm tối thiểu `44 × 44 CSS px` trên di động, điều hướng đầy đủ bằng bàn phím (`Tab`, `Enter`, `Escape`, phím mũi tên) và không phụ thuộc hoàn toàn vào màu sắc.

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
