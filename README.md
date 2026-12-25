# ARVESSA — Nền tảng Bất động sản Cao cấp & Không gian 3D Tương tác

**Architecture · Vision · Experience**

ARVESSA là nền tảng trình diễn bất động sản cao cấp kết hợp **trải nghiệm không gian kiến trúc 3D tương tác theo thời gian thực** (Three.js / WebGL) với **hệ thống CRM & điều hành doanh nghiệp 9 vai trò** theo chuẩn kiến trúc Hexagonal. Toàn bộ luồng nghiệp vụ vận hành theo mô hình mô phỏng có kiểm soát (operational simulation) trên trình duyệt, sẵn sàng kết nối trực tiếp với Backend API và cơ sở dữ liệu quan hệ mà không cần tái cấu trúc tầng giao diện.

- **Môi trường triển khai:** https://arvessa-platform.vercel.app/
- **Kho mã nguồn:** https://github.com/Shuuma4869/Arvessa-real-estate-platform
- **Nhánh phát triển chính:** `nguyen-trong-tuan/frontend-demo` (tích hợp định kỳ vào `main`)

---

## 1. Kiến trúc hệ thống & Công nghệ

| Tầng | Công nghệ & Chuẩn thiết kế | Trách nhiệm chính |
| --- | --- | --- |
| **Giao diện & Định tuyến** | Next.js 16.4.6 (App Router, Turbopack), React 19, TypeScript | Trang công khai, Showroom 3D, Cổng khách hàng, CRM và Console quản trị |
| **Hệ thống thiết kế** | CSS Tokens, Luminous Pearl / Coastal Emerald / Midnight Sapphire, Glassmorphism | Thanh tác vụ kính mờ đa lớp, bề mặt có chiều sâu, chế độ sáng/tối đồng bộ, WCAG 2.1 AA |
| **Không gian 3D & Tour 360°** | Three.js, WebGL2, GLB/Meshopt, HDR Environment, Custom Fresnel Shader | Sa bàn toàn khu The Stillwater, cắt lớp nội thất A0302, 4 khung giờ nắng, dạo bước & tour 360° |
| **Nghiệp vụ & Miền dữ liệu** | Pure TypeScript Domain Modules (`apps/web/src/domain/*`) | Giữ căn nguyên tử, maker-checker, quỹ số dư chung Q-04, lịch 4 đợt, hoa hồng 60/40, bàn giao, PDPL |
| **Cổng tích hợp (Hexagonal)** | `gateway.ts` + `http-adapter.ts` + `store.ts` | Tách biệt hoàn toàn UI với tầng dữ liệu mô phỏng / HTTP API tương lai |
| **Kiểm thử & Đảm bảo chất lượng** | Vitest (120 unit tests), Playwright E2E, axe-core WCAG | Kiểm chứng quy tắc nghiệp vụ, tương thích đa trình duyệt và khả năng tiếp cận |

### Sơ đồ phân lớp ứng dụng

```text
Public / Showroom 3D / Buyer Portal / CRM / Management Console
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

## 2. Trải nghiệm thị giác & Không gian 3D

- **Bảng màu & chiều sâu thị giác:** Loại bỏ hoàn toàn tông nâu/be trầm; chuyển sang **Pearl Mist** (`#f4f7fa`), **Coastal Emerald** (`#0d7a7f`), **Midnight Sapphire** (`#0a242c`), điểm nhấn mảnh Champagne (`#c9a461`) và hệ thống **Glassmorphism đa lớp** (`backdrop-filter: blur(22px) saturate(180%)`, viền sáng specular và bóng đổ phân tầng).
- **Trang chủ & Khám phá:** Header kính nổi dạng viên thuốc, Hero điện ảnh với chuyển cảnh góc nhìn và điểm chạm kiến trúc, thanh tìm kiếm kính nổi, **3D Coverflow** tuyển chọn dự án/căn hộ, bộ lọc thông minh dạng lưới / danh sách / sơ đồ tầng.
- **Showroom 3D The Stillwater & Căn mẫu A0302:**
  - 4 chế độ ánh sáng mặt trời chân thực (*Buổi sáng, Giữa ngày, Hoàng hôn, Chạng vạng*) với bầu trời ven biển xanh trong, mặt nước phản xạ Fresnel và tán cây xanh tự nhiên.
  - Thẻ kính **Tower Glass Card** bên phải hiển thị mã căn, tầng, diện tích, tình trạng giao dịch và bộ chọn tầng nhanh.
  - Chế độ cắt lớp mặt bằng **A0302 Cutaway**, đi bộ bên trong căn hộ và **Tour 360°** kèm la bàn định hướng.
- **Hồ sơ căn hộ & Dự toán tài chính:** Bảng tính khoản vay linh hoạt theo tỷ lệ trả trước/thời hạn/lãi suất và tiến độ thanh toán chuẩn 4 đợt có cấn trừ cọc đúng 1 lần.

---

## 3. Chín vai trò nghiệp vụ doanh nghiệp

| Vai trò | Không gian | Chức năng trọng tâm |
| --- | --- | --- |
| **Buyer** (Khách hàng) | `/buyer/*` | Tiến trình giao dịch 7 bước, đặt lịch xem, báo giá, giữ căn, đặt cọc, tiến độ 4 đợt, bàn giao & quyền dữ liệu PDPL |
| **Sales** (Kinh doanh) | `/crm/*` | Quản lý lead, Kanban cơ hội kèm tổng giá trị từng giai đoạn, sơ đồ tồn kho theo tháp kèm chú giải trạng thái, lịch xem |
| **Leader** (Trưởng nhóm) | `/crm/*`, `/management/*` | Giám sát tải công việc & SLA đội ngũ, phê duyệt cấp nhóm, chuyển giao hồ sơ an toàn |
| **Support** (CSKH) | `/crm/*` | Hàng đợi phiếu hỗ trợ cảnh báo quá hạn SLA, tách ghi chú nội bộ và phản hồi khách, theo dõi tồn tại bàn giao |
| **Legal** (Pháp chế) | `/crm/*`, `/management/*` | Ma trận hồ sơ pháp lý (Luật 29/2023 & 48/2026), so sánh diff phiên bản hợp đồng, duyệt độc lập, xử lý DSR PDPL |
| **Finance** (Tài chính) | `/crm/*`, `/management/*` | Đối soát biến động, biểu đồ **Quỹ số dư chung Q-04**, sổ cái bất biến có đảo bút toán maker-checker, hoa hồng 60/40 |
| **Manager** (Điều hành) | `/crm/*`, `/management/*` | 4 KPI điều hành, phân tích tồn kho & phễu chuyển đổi, phê duyệt giá/trạng thái, xuất CSV |
| **Admin** (Quản trị) | `/crm/*`, `/management/*` | Phân quyền 9 vai trò, quản lý & khôi phục phiên bản CMS, điều khiển đồng hồ mô phỏng & nạp kịch bản **Live Ops** |
| **Platform** (Nền tảng) | `/crm/*` | Giám sát workspace chính & `sandbox-02` độc lập, cơ chế yêu cầu/thu hồi quyền hỗ trợ kỹ thuật 15 phút |

> **Chú ý phạm vi:** Hệ thống đang ở pha **trình diễn vận hành phía frontend**. Mọi dữ liệu tài chính, pháp lý và tài khoản là dữ liệu mô phỏng lưu trên trình duyệt; không xử lý thanh toán thật và không thay thế kiểm soát bảo mật server-side.

---

## 4. Tuân thủ & Quy tắc nghiệp vụ cốt lõi

- **Luật Kinh doanh Bất động sản 29/2023/QH15** và lộ trình **Luật 48/2026/QH15** (hỗ trợ kiểm thử mốc `02/07/2027` qua bộ điều khiển đồng hồ mô phỏng).
- **Bảo vệ dữ liệu cá nhân (PDPL 91/2025/QH15):** Quản lý đồng ý tiếp thị theo phiên bản thông báo, tách biệt quyền chăm sóc giao dịch, hàng đợi xử lý yêu cầu chủ thể dữ liệu (DSR).
- **Toàn vẹn giao dịch:** Giữ căn nguyên tử, kiểm soát hạn mức quỹ hoàn tiền dùng chung (QA Q-04), bất biến sổ cái tài chính (reversal-only), kiểm soát **Maker-Checker** (người lập không được tự duyệt hoặc tự đảo bút toán).

---

## 5. Cấu trúc thư mục

```text
Arvessa-real-estate-platform/
├── apps/web/                   # Ứng dụng Next.js chính, domain logic, services, 3D & tests
├── assets/                     # Thư viện phối cảnh và tư liệu tour 360° (không chứa file nguồn .blend)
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
3. [Hệ thống thiết kế Glassmorphism & Không gian 3D](docs/03-spatial-archviz-and-design-system.md)
4. [Cẩm nang vận hành 9 vai trò & Kịch bản trình diễn](docs/04-operations-roles-and-demo-playbook.md)
5. [Đảm bảo chất lượng, Hiệu năng & Triển khai](docs/05-qa-performance-and-deployment.md)
6. [Đặc tả tổng hợp BRD / SRS / FRS](docs/06-brd-srs-frs-specification.md)
7. [Biên bản rà soát & Nghiệm thu giao diện (MOM & UAT)](docs/07-meeting-minutes-and-signoff.md)

---

*© 2026 ARVESSA — Bản trình diễn doanh nghiệp.*
