# ARVESSA — Nền tảng Bất động sản Cao cấp & Không gian 3D Tương tác

**Architecture · Vision · Experience**

ARVESSA là nền tảng trình diễn bất động sản cao cấp kết hợp **Showroom kiến trúc 3D tương tác** (phối cảnh ngày/đêm, mặt cắt căn hộ, Penthouse, góc nhìn 360° & sa bàn WebGL Three.js), **động cơ âm thanh không gian Web Audio** và **hệ thống CRM & điều hành doanh nghiệp 9 vai trò** theo chuẩn kiến trúc Hexagonal. Toàn bộ luồng nghiệp vụ vận hành theo mô hình mô phỏng có kiểm soát (operational simulation) trên trình duyệt, sẵn sàng kết nối trực tiếp với Backend API và cơ sở dữ liệu quan hệ mà không cần tái cấu trúc tầng giao diện.

- **Môi trường triển khai:** https://arvessa-platform.vercel.app/
- **Kho mã nguồn:** https://github.com/Shuuma4869/Arvessa-real-estate-platform
- **Nhánh phát triển chính:** `nguyen-trong-tuan/frontend-demo` (tích hợp định kỳ vào `main`)

---

## 1. Kiến trúc hệ thống & Công nghệ

| Tầng | Công nghệ & Chuẩn thiết kế | Trách nhiệm chính |
| --- | --- | --- |
| **Giao diện & Định tuyến** | Next.js 16.4.6 (App Router, Turbopack), React 19, TypeScript | Thanh điều hướng kính mờ cố định, BackButton toàn cục, LuxurySelect chuyển động mượt, Landing Page biên tập đầy đủ |
| **Hệ thống thiết kế** | Obsidian `#111418` · Warm Alabaster `#F8F7F4` · Champagne `#C6A15B` · Bright Pearlescent Coverflow | Kính mờ đa lớp (smoked & luminous glass), tương phản WCAG 2.1 AA, sáng/tối đồng bộ |
| **Không gian 3D & Media** | QHD/4K WebP, Video Orbit `2560×1440`, Three.js `SphereGeometry` 360°, WebGL `high` | Mặt đứng tháp chọn tầng, mặt cắt ngày/đêm mượt, 3 ảnh Arrival 4K riêng biệt, tổng mặt bằng River-Residence & CAD 1:50 |
| **Backend-Ready API v1** | `/api/v1/health`, `/api/v1/projects`, `/api/v1/properties`, `/api/v1/commands` | Chuẩn hóa hợp đồng REST/OpenAPI và header idempotency sẵn sàng kết nối PostgreSQL |
| **Âm thanh không gian** | Web Audio API (`ArvessaSoundEngine` + `SoundBar`) | Hợp âm phản hồi UI/Spatial/Outcome, giới hạn đa âm, slider âm lượng & âm thanh nền sảnh kiến trúc |
| **Nghiệp vụ & Miền dữ liệu** | Pure TypeScript Domain Modules (`apps/web/src/domain/*`) | Giữ căn nguyên tử, maker-checker, quỹ số dư chung Q-04, lịch 4 đợt, hoa hồng 60/40, bàn giao, PDPL |
| **Cổng tích hợp (Hexagonal)** | `gateway.ts` + `http-adapter.ts` + `store.ts` | Tách biệt hoàn toàn UI với tầng dữ liệu mô phỏng / HTTP API tương lai |
| **Kiểm thử & Đảm bảo chất lượng** | Vitest (120 unit tests), Playwright E2E, axe-core WCAG | Kiểm chứng quy tắc nghiệp vụ, tương thích đa trình duyệt, GitHub Actions CI & khả năng tiếp cận |

### Sơ đồ phân lớp ứng dụng

```text
Public / Video Hero / Showroom 3D / Masterplan / Buyer Portal / CRM / Management
                                    │
                                    ▼
                     Application Gateway Interface (gateway.ts)
                       ├── Demo Local Engine (mặc định, có kịch bản Live Ops)
                       └── HTTP API Adapter (http-adapter.ts, sẵn sàng kết nối REST/OpenAPI)
                                    │
                                    ▼
      Domain Rules: clock · receivables · commission · handover · privacy · council
```

---

## 2. Trải nghiệm thị giác, Âm thanh & Không gian 3D

- **Bảng màu doanh nghiệp sang trọng:** Kết hợp **Obsidian (`#111418`)**, **Warm Alabaster (`#F8F7F4`)**, **Pure White (`#FFFFFF`)**, điểm nhấn **Burnished Champagne Gold (`#C6A15B` / `#DFC080`)** và **Emerald (`#15803D`)**, tạo chiều sâu kiến trúc rõ ràng và độ tương phản đạt chuẩn WCAG 2.1 AA.
- **Trang chủ điện ảnh (`/`)**:
  - Header kính mờ tối dạng viên thuốc tích hợp thanh điều khiển âm thanh **`SoundBar`**.
  - Mở màn toàn màn hình với video kiến trúc xoay tròn lặp mượt (`stillwater-hero-orbit.{mp4,webm}`), điểm chạm kiến trúc tương tác và bộ chuyển chương *Kiến trúc / Không gian / Tiện ích*.
  - Kết trang trọn vẹn với mục **07 (Ba góc nhìn & chuẩn mực vận hành)**, **08 (FAQ tương tác & Biểu mẫu tư vấn đồng bộ CRM)**, **09 (Thư mời Obsidian)** và **Footer 12 cột**.
- **Signature Showroom 3D (`/showroom`)**:
  - **Residences (Tháp 9B):** Rê chuột/chọn tầng trực tiếp trên mặt đứng hoàng hôn, hiển thị thẻ kính chọn tầng.
  - **Cutaway Day ↔ Night:** Thanh trượt chuyển đổi thời gian ngày/đêm khớp điểm ảnh kèm ghim phòng `01–06` mở chế độ **360° Live View** (kéo xoay ngang, phím mũi tên, la bàn SVG).
  - **Penthouse PH 20 & Arrival:** Mặt cắt tầng mái hồ bơi spa và sảnh đón hoàng hôn 3 góc nhìn.
  - **Chuyển nhanh WebGL GLB:** Mở trực tiếp `/showroom?view=cinema&unit=A0302` để đi bộ trong căn hộ và điều chỉnh 4 khung giờ nắng thời gian thực.
- **Tổng mặt bằng trên cao (`/explorer?mode=aerial`)**: Thanh lọc kính mờ bên trái, huy hiệu tháp A/B, góc nhìn đa hướng và nút chuyển đổi 1 chạm sang mô hình khối 3D WebGL (`/explorer`).

---

## 3. Chín vai trò nghiệp vụ & Executive Dashboards

Trang **Đăng nhập (`/sign-in`)** sử dụng bối cảnh sảnh Arrival kèm thanh thông số và **danh bạ truy cập nhanh 9 vai trò**. Mỗi vai trò sở hữu **sidebar Obsidian** phân nhóm rõ ràng và **Executive Deck trực quan bằng SVG** riêng biệt:

| Vai trò | Không gian | Chức năng & Trực quan hóa trọng tâm |
| --- | --- | --- |
| **Buyer** (Khách hàng) | `/buyer/*` | Thẻ căn hộ nổi bật + vòng tròn tiến độ SVG, hành trình 7 bước, đặt cọc, 4 đợt thanh toán & PDPL |
| **Sales** (Kinh doanh) | `/crm/*` | Biểu đồ phễu chuyển đổi SVG, quản lý lead, Kanban cơ hội, bảng hàng tháp và lịch xem |
| **Leader** (Trưởng nhóm) | `/crm/*`, `/management/*` | Biểu đồ tải công việc theo nhân sự, giám sát SLA đội ngũ, phê duyệt cấp nhóm |
| **Support** (CSKH) | `/crm/*` | Đồng hồ SLA dạng vòng tròn SVG, hàng đợi hỗ trợ cảnh báo quá hạn, theo dõi tồn tại bàn giao |
| **Legal** (Pháp chế) | `/crm/*`, `/management/*` | Ma trận tuân thủ (Luật 29/2023, 48/2026 & PDPL 91/2025), so sánh diff hợp đồng |
| **Finance** (Tài chính) | `/crm/*`, `/management/*` | Biểu đồ đối soát thu/hoàn **Quỹ số dư chung Q-04**, sổ cái bất biến & hoa hồng 60/40 |
| **Manager** (Điều hành) | `/crm/*`, `/management/*` | Thanh phân bổ tồn kho đa dự án, 4 KPI điều hành, phê duyệt giá/trạng thái, xuất CSV |
| **Admin** (Quản trị) | `/crm/*`, `/management/*` | Bảng quản trị 9 vai trò RBAC, phiên bản CMS, đồng hồ mô phỏng & nạp kịch bản **Live Ops** |
| **Platform** (Nền tảng) | `/crm/*` | Sơ đồ cấu trúc đa tenant (`arvessa-premier` & `sandbox-02`), hỗ trợ kỹ thuật tạm thời |

> **Chú ý phạm vi:** Hệ thống đang ở pha **trình diễn vận hành phía frontend**. Mọi dữ liệu tài chính, pháp lý và tài khoản là dữ liệu mô phỏng lưu trên trình duyệt; không xử lý thanh toán thật và không thay thế kiểm soát bảo mật server-side.

---

## 4. Tuân thủ & Quy tắc nghiệp vụ cốt lõi

- **Luật Kinh doanh Bất động sản 29/2023/QH15** và lộ trình **Luật 48/2026/QH15** (hỗ trợ kiểm thử mốc `02/07/2027` qua bộ điều khiển đồng hồ mô phỏng).
- **Bảo vệ dữ liệu cá nhân (PDPL 91/2025/QH15):** Quản lý đồng ý tiếp thị theo phiên bản thông báo, tách biệt quyền chăm sóc giao dịch, hàng đợi xử lý yêu cầu chủ thể dữ liệu (DSR).
- **Toàn vẹn giao dịch:** Giữ căn nguyên tử, kiểm soát hạn mức quỹ hoàn tiền dùng chung (Q-04), bất biến sổ cái tài chính (reversal-only), kiểm soát **Maker-Checker**.

---

## 5. Cấu trúc thư mục

```text
Arvessa-real-estate-platform/
├── apps/web/                   # Ứng dụng Next.js chính, domain logic, services, 3D, audio & tests
├── assets/                     # Thư viện phối cảnh và tư liệu tham chiếu
├── brand/                      # Quy chuẩn nhận diện thương hiệu ARVESSA
├── design/                     # Bảng định hướng thị giác và script pipeline không gian 3D
├── docs/                       # Bộ tài liệu kỹ thuật, BRD/SRS/FRS, SOP và biên bản nghiệm thu
└── README.md                   # Tài liệu tổng quan dự án
```

---

## 6. Cài đặt & Kiểm thử

```bash
cd apps/web
npm ci
npm run dev          # Môi trường phát triển cục bộ
npm run typecheck    # Kiểm tra kiểu TypeScript
npm run lint         # Kiểm tra ESLint
npm test             # Chạy 120 bài kiểm thử đơn vị (Vitest)
npm run build        # Đóng gói bản sản xuất Next.js
npm run test:e2e     # Chạy kiểm thử đầu-cuối Playwright & WCAG
```

---

## 7. Tài liệu dự án chi tiết

Xem danh mục đầy đủ tại [docs/README.md](docs/README.md):

1. [Kiến trúc hệ thống & Hexagonal Gateway](docs/01-system-architecture.md)
2. [Quy tắc nghiệp vụ & Tuân thủ pháp lý](docs/02-business-rules-and-compliance.md)
3. [Hệ thống thiết kế & Không gian 3D](docs/03-spatial-archviz-and-design-system.md)
4. [Cẩm nang vận hành 9 vai trò & Kịch bản trình diễn](docs/04-operations-roles-and-demo-playbook.md)
5. [Đảm bảo chất lượng, Hiệu năng & Triển khai](docs/05-qa-performance-and-deployment.md)
6. [Đặc tả tổng hợp BRD / SRS / FRS](docs/06-brd-srs-frs-specification.md)
7. [Biên bản rà soát & Nghiệm thu giao diện (MOM & UAT)](docs/07-meeting-minutes-and-signoff.md)
