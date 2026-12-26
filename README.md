# ARVESSA — Hệ thống quản trị và điều hành kinh doanh bất động sản tích hợp và trực quan hóa 3D

![Next.js](https://img.shields.io/badge/Next.js-16.4.6-111418?style=flat-square&logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-111418?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-111418?style=flat-square&logo=typescript)
![Three.js](https://img.shields.io/badge/Three.js-WebGL%20%26%20HDRI-C6A15B?style=flat-square&logo=threedotjs)
![Vitest](https://img.shields.io/badge/Vitest-141%2B%20Unit%20Tests-15803D?style=flat-square&logo=vitest)
![Playwright](https://img.shields.io/badge/Playwright-Chromium%20%7C%20Firefox%20%7C%20WebKit-15803D?style=flat-square&logo=playwright)

![Deploy](https://img.shields.io/badge/Production-Vercel%20Live-111418?style=flat-square&logo=vercel)

**Architecture · Vision · Experience**

ARVESSA là nền tảng trình diễn và điều hành bất động sản cao cấp theo kiến trúc **Hexagonal (Ports & Adapters)**, kết hợp:

- **Showroom Kiến trúc 3D & Nội thất chuẩn Cycles/AgX (`/showroom`):** Mặt đứng 6 tầng travertine ven hồ khớp 1-1 với khối `Stillwater.glb`, hỗ trợ chuyển đổi **Tháp A / Tháp B**, tách bạch ba không gian **Chọn căn (T1–T6)**, **Tham quan căn mẫu** và **Sảnh đón**, thanh trượt Ngày ↔ Đêm, cầu 360° cho căn mẫu **A0302** và mô hình 3D WebGL dùng `THREE.AgXToneMapping` cùng bản đồ phản xạ nội thất render từ Blender Cycles (`a0302-room-probe.hdr`).
- **Sa bàn Tổng thể (`/explorer?mode=aerial`) & Mô hình khối 3D (`/explorer`):** Chế độ bản đồ ưu tiên không gian quan sát (khay lọc đóng mở trên desktop, bottom sheet 3 mức trên di động), 5 góc nhìn maquette độc lập, chọn căn hai chiều giữa sơ đồ và bảng lọc, la bàn hướng Bắc và 3 kiến trúc khối 3D khác biệt.
- **Hệ thống Quản trị & CRM 17 Vai trò Nghiệp vụ + 1 Vai Kỹ thuật (`/buyer/*`, `/crm/*`, `/management/*`):** Bàn điều hành và đối soát tinh gọn (số liệu `tabular-nums`, kỳ theo dõi rõ mẫu số, chênh lệch phải thu 500 triệu / thực nhận 480 triệu / thiếu 20 triệu), bàn làm việc kinh doanh có Saved Views (`Bảng` / `Kanban` / `Lịch`) và ngăn chi tiết bên phải không che danh sách, phân tách nhiệm vụ **Maker-Checker theo định danh cá nhân (`personId`)**, phân bổ & thu hồi giỏ đại lý cô lập, phiên bản bảng giá vượt hạn mức và **PDPL 91/2025**.
- **Nền tảng API v1 sẵn sàng ghép Backend (`/api/v1/*`):** Chuẩn hóa hợp đồng REST/OpenAPI và `Idempotency-Key` để kết nối trực tiếp PostgreSQL & JWT/RBAC server-side mà không phải viết lại tầng giao diện.

| Liên kết nhanh | Địa chỉ |
| --- | --- |
| **Môi trường Production** | https://arvessa-platform.vercel.app/ |
| **Kho mã nguồn GitHub** | https://github.com/Shuuma4869/Arvessa-real-estate-platform |
| **Nhánh phát triển chính** | `nguyen-trong-tuan/frontend-demo` (tích hợp định kỳ vào `main`) |
| **Kiểm tra API Gateway** | https://arvessa-platform.vercel.app/api/v1/health |

> **Phạm vi vận hành:** Phiên bản hiện tại là bản **mô phỏng vận hành toàn diện phía frontend** (`operational simulation`). Dữ liệu nghiệp vụ, tài khoản và giao dịch được lưu cục bộ trên trình duyệt (`localStorage` / `sessionStorage`) và không xử lý thanh toán hay gửi email/SMS thật.

---

## 1. Tổng quan nghiệp vụ & Quy mô danh mục

| Dự án | Vị trí | Kiến trúc đặc trưng | Tháp / Tầng / Quy mô | Phân khúc tầng điển hình |
| --- | --- | --- | --- | --- |
| **The Stillwater** | Thảo Điền · TP.HCM | Tháp đôi ven sông, đá travertine Ý & đồng xước | 2 tháp (A, B) · 6 tầng · **48 căn** | Garden Terrace, Park View, River Signature, River Corner, Sky Duplex, Crown Penthouse |
| **Cedar House** | Tây Hồ · Hà Nội | Biệt thự thấp tầng mái đua gỗ óc chó ôm sân thiền | 1 tháp (C) · 4 tầng · **16 căn** | Zen Garden Villa, Courtyard Suite, Courtyard Corner, Canopy Penthouse |
| **Horizon Bay** | Sơn Trà · Đà Nẵng | Tháp ven biển ban công sóng cong kính ngọc | 1 tháp (D) · 5 tầng · **20 căn** | Beach Terrace, Oceanfront Residence, Panoramic Wave, Ocean Crown Penthouse |

**Tuân thủ pháp lý & chuẩn nghiệp vụ tích hợp:**
- **Luật Kinh doanh Bất động sản 29/2023/QH15** và lộ trình **Luật 48/2026/QH15** (hỗ trợ kiểm thử mốc `02/07/2027` qua bộ điều khiển Đồng hồ mô phỏng).
- **Nghị định/Luật Bảo vệ Dữ liệu Cá nhân (PDPL 91/2025/QH15):** Quản lý chấp thuận tiếp thị theo phiên bản thông báo, tách biệt quyền chăm sóc giao dịch và quy trình xử lý yêu cầu chủ thể dữ liệu (DSR).
- **Kiểm soát nội bộ tài chính & pháp lý:** Giữ căn nguyên tử có đếm ngược hết hạn, kiểm soát hạn mức **Quỹ hoàn tiền dùng chung Q-04**, sổ cái bất biến chỉ ghi bút toán đảo, phân tách nhiệm vụ **Maker-Checker** (người tạo không tự phê duyệt).

---

## 2. Kiến trúc hệ thống

### 2.1 Kiến trúc phân lớp Hexagonal (Ports & Adapters)

```mermaid
flowchart TB
  subgraph UI["Tầng Trình diễn & Không gian 3D (Next.js App Router)"]
    PUB["Trang công khai: /, /discover, /projects/*, /properties/*, /compare, /finance, /journal"]
    SP["Showroom 3D, WebGL HDRI, Dollhouse 3D & Sa bàn River-Residence"]
    WS["Cổng 10 vai trò: /buyer/*, /crm/*, /management/*"]
  end

  subgraph GW["Application Gateway Port (src/services/contracts)"]
    IF["Gateway Interface & Command Envelope (Idempotency-Key + Correlation ID)"]
  end

  subgraph AD["Adapters (src/services/adapters & mocks)"]
    DEMO["Demo Local Engine (engine.ts + live-ops seed)"]
    HTTP["HTTP API Adapter (http-adapter.ts)"]
  end

  subgraph API["Next.js Route Handlers (Phase 4 API v1)"]
    REST["/api/v1/health · /projects · /properties · /commands"]
  end

  subgraph DOM["Pure Domain Modules (src/domain/*)"]
    RULES["inventory · reservation · receivables (Q-04) · commission (60/40) · handover · privacy · permissions · clock"]
  end

  PUB & SP & WS --> IF
  IF --> DEMO
  IF --> HTTP --> REST
  DEMO --> RULES
  REST -.-> DB[("PostgreSQL / Auth JWT (Giai đoạn Backend)")]
```

### 2.2 Pipeline Không gian 3D, CAD `1:50` & Đa phương tiện

```mermaid
flowchart LR
  SRC["Bộ ảnh 4K/QHD & HDRI (daylight, sunset)"] --> MEDIA["Media Pipeline (WebP QHD + Video Orbit 1080p MP4/VP9)"]
  MEDIA --> HERO["Cinematic Hero (Zoom-in + Glide đa góc)"]
  MEDIA --> SHOW["Signature Showroom (Tower -> Garden/River/PH -> Phối cảnh và 360° khi có ảnh cầu)"]
  MEDIA --> MP["River-Residence Masterplan (5 góc maquette + 3 mặt bằng studio)"]
  GLB["GLB + Meshopt + HDRI PMREM"] --> WEBGL["WebGL 3D Explorer & Dollhouse 3 gói vật liệu"]
  PLAN["residence-layout.ts (6 kiểu tầng)"] --> CAD["Bản vẽ CAD 1:50 (La bàn Bắc + Kích thước + Bảng diện tích + In PDF)"]
```

### 2.3 Chu trình giao dịch bất động sản End-to-End

```mermaid
sequenceDiagram
  actor KH as Khách hàng (Buyer)
  actor KD as Kinh doanh (Sales)
  actor TC as Tài chính (Finance)
  actor PC as Pháp chế (Legal)
  actor CS as CSKH (Support)

  KH->>KD: Khám phá 3D/CAD & đặt lịch tham quan
  KH->>TC: Yêu cầu giữ chỗ nguyên tử & đặt cọc mô phỏng
  TC-->>KH: Đối soát ghi có Quỹ Q-04 & cấn trừ Đợt 1/4
  TC->>KD: Ghi nhận hoa hồng 60/40 (accrued)
  PC->>PC: Soạn HĐMB v1 -> v2 (Maker-Checker duyệt độc lập)
  PC-->>KH: Ký kết & hoàn tất hợp đồng
  CS->>KH: Nghiệm thu bàn giao, theo dõi Snag & bảo hành
```

---

## 3. Hệ thống 17 vai trò nghiệp vụ (+ 1 vai kỹ thuật) & Ma trận phân quyền (RBAC)

Trang **`/sign-in`** được tổ chức ưu tiên di động (biểu mẫu hiển thị trước màn hình đầu), chia 3 thẻ rõ ràng (*Khách hàng*, *Nhân viên & Đối tác*, *Trải nghiệm 17 vai trò nghiệp vụ*) kèm danh mục vai trò theo nhóm có tìm kiếm và lối vào kỹ thuật tách biệt cho vận hành nền tảng (`TECH`).

| Mã | Vai trò | Nhóm nghiệp vụ | Không gian chính | Phạm vi nghiệp vụ & quyền kiểm soát |
| :---: | --- | --- | --- | --- |
| **R01** | Ban điều hành (CEO / GĐ dự án) | Điều hành | `/crm/*`, `/management/*` | Duyệt ngoại lệ chiết khấu vượt hạn mức R02 (> 500 triệu), xem tổng hợp 3 dự án |
| **R02** | Giám đốc kinh doanh | Điều hành KD | `/crm/*`, `/management/*` | Duyệt chính sách trong hạn mức ≤ 500 triệu, điều phối mục tiêu & giỏ hàng |
| **R03** | Trưởng nhóm kinh doanh | Kinh doanh | `/crm/*`, `/management/*` | Phân công lead theo nhóm, duyệt gia hạn giữ căn, kiểm soát SLA đội ngũ |
| **R04** | Chuyên viên kinh doanh | Kinh doanh | `/crm/*` | Bàn làm việc Saved Views (`Bảng`/`Kanban`/`Lịch`), ngăn chi tiết phải, giữ căn |
| **R05** | Marketing | Tăng trưởng | `/crm/*` | Soạn & gửi duyệt chiến dịch nội dung, quản lý nguồn và trạng thái opt-out |
| **R06** | Điều phối CRM | Vận hành CRM | `/crm/*` | Rà soát, gộp khách hàng trùng nguồn và bảo toàn dấu vết nguồn đầu tiên |
| **R07** | Quản lý sản phẩm & giá | Sản phẩm | `/crm/*`, `/management/*` | Tạo phiên bản bảng giá (v1, v2...) theo ngày hiệu lực, gửi Pháp chế kiểm tra |
| **R08** | Sales Admin / Điều phối giỏ | Vận hành GD | `/crm/*` | Mở giỏ & công bố phiên bản giá đã duyệt, điều phối lịch giữ căn |
| **R09** | Quản lý kênh đại lý | Đối tác | `/crm/*` | Phân bổ giỏ đại lý theo thời hạn, theo dõi hiệu suất và thu hồi giỏ tức thời |
| **R10** | Pháp chế & Tuân thủ | Pháp chế | `/crm/*`, `/management/*` | Rà soát điều kiện mở bán, soạn/so sánh HĐMB, xử lý DSR PDPL 91/2025 |
| **R11** | Kế toán giao dịch & công nợ | Tài chính | `/crm/*`, `/management/*` | Đối chiếu chứng từ thu, xử lý chênh lệch (500 tr vs 480 tr), sổ cái Q-04 |
| **R12** | Kiểm soát tài chính | Kiểm soát | `/crm/*`, `/management/*` | Phê duyệt độc lập hoàn tiền/chênh lệch, chặn tự duyệt theo `personId` |
| **R13** | CSKH & Bàn giao | Hậu mãi | `/crm/*` | Hộp thư SLA, nghiệm thu bàn giao, theo dõi tồn tại (snag) và bảo hành |
| **R14** | Quản trị Nhân sự | Tổ chức | `/management/teams` | Hồ sơ nhân sự, cơ cấu phòng ban/chi nhánh, bàn giao danh mục hồ sơ |
| **R15** | Quản trị CNTT doanh nghiệp | Quản trị hệ thống | `/crm/*`, `/management/*` | Cấp/thu hồi quyền tạm, cảnh báo xung đột SoD, nhật ký kiểm toán, CMS (không tự duyệt GD) |
| **R16** | Khách hàng (Buyer) | Bên ngoài | `/buyer/*` | Tách biệt lịch hẹn toàn tài khoản và tiến độ giao dịch theo từng mã căn |
| **R17** | Đại lý / Đối tác phân phối | Bên ngoài | `/crm/*` | Cổng đại lý cô lập: chỉ xem giỏ ủy quyền còn hiệu lực và đăng ký khách trong giỏ |
| **TECH** | Vận hành nền tảng (kỹ thuật) | Tách biệt | `/crm/*`, `/management/security` | Lối vào kỹ thuật riêng để kiểm tra sức khỏe API và trạng thái môi trường thử |

---

Bản mẫu Live Ops từ đăng nhập hoặc dashboard nằm trong sessionStorage của thẻ hiện tại. Đăng nhập thường tiếp tục tập dữ liệu đang chọn. Chọn **Về dữ liệu chính** trước khi thao tác trên dữ liệu chung. Lệnh đặt lại có xác nhận của Admin vẫn thay thế tập dữ liệu đang mở.

## 4. Bản đồ định tuyến & Hợp đồng API v1

### Định tuyến ứng dụng (Next.js App Router)

| Nhóm | Routes |
| --- | --- |
| **Tiếp thị & Thương hiệu** | `/`, `/projects`, `/about`, `/brand`, `/journal`, `/journal/[id]`, `/faq`, `/contact`, `/privacy`, `/terms`, `/deposit-policy` |
| **Khám phá & Tài chính** | `/discover`, `/projects/[id]`, `/properties/[id]`, `/compare`, `/finance`, `/appointments`, `/reserve/[id]` |
| **Không gian 3D / ArchViz** | `/showroom` (Signature + `?view=cinema`), `/explorer` (WebGL + `?mode=aerial`), `/spatial-review` |
| **Xác thực mô phỏng** | `/sign-in`, `/sign-up`, `/verify`, `/forgot-password`, `/reset-password` |
| **Không gian vai trò** | `/buyer/[module]`, `/crm/[module]`, `/management/[module]` |

### Nền tảng REST API v1 (`apps/web/src/app/api/v1/`)

| Method | Endpoint | Chức năng & Header hỗ trợ |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Kiểm tra tình trạng cổng API v4.0.0, năng lực Spatial/RBAC/PDPL và độ trễ |
| `GET` | `/api/v1/projects` | Trả về danh mục 3 dự án kèm tổng hợp tồn kho & chính sách đặt cọc |
| `GET` | `/api/v1/properties` | Hỗ trợ truy vấn lọc theo `projectId`, `tower`, `floor`, `beds`, `availability` |
| `POST` | `/api/v1/commands` | Xem trước lệnh mô phỏng trên seed mới. Mã yêu cầu chỉ áp dụng trong lần xử lý hiện tại. |

---

## 5. Thiết kế, Âm thanh & Tiêu chuẩn chất lượng

- **Hệ nhận diện:** Luminous Crystal Glass Header (trắng sáng trên Hero, Alabaster pha lê khi cuộn), **Obsidian `#111418`**, **Warm Alabaster `#F8F7F4`**, **Warm Ivory Limestone `#F8F5EE`**, **Burnished Champagne Gold `#C6A15B` / `#DFC080`**, **Warm Espresso Slate Footer `#171A21`**, **Emerald `#15803D`**.
- **Typography:** `Cormorant Garamond Variable` (display serif) kết hợp `Manrope Variable` (UI & số liệu tabular).
- **Âm thanh (`ArvessaSoundEngine` + `SoundBar`):** Tổng hợp bằng Web Audio API (UI, chuyển tầng, mở phòng 360°, thanh trượt nắng và âm thanh nền sảnh kiến trúc), giới hạn đa âm chống chồng tiếng.
- Giao diện hiện dùng tiếng Việt. Các nhãn tiếng Anh là thuật ngữ hoặc tên riêng.
- **Kiểm thử & Truy cập:** Kiểm tra một phần các tiêu chí WCAG bằng công cụ tự động (axe-core trên desktop & mobile `360px`/`390px`), `prefers-reduced-motion`, fallback WebGL an toàn sang bản vẽ CAD `1:50` điều khiển bằng bàn phím.

---

## 6. Cấu trúc thư mục

```text
Arvessa-real-estate-platform/
├── apps/web/
│   ├── public/
│   │   ├── brand/                 # Logo, monogram & favicon ARVESSA
│   │   ├── images/signature/      # Ảnh QHD 2560×1440 cho 3 dự án, maquette, mặt cắt & 360°
│   │   ├── media/                 # Video hero orbit 1080p MP4 & VP9 WebM
│   │   └── spatial-flagships/     # Mô hình GLB, HDRI bầu trời, tour panorama & textures PBR
│   ├── src/
│   │   ├── app/                   # App Router pages & /api/v1/* route handlers
│   │   ├── components/            # PublicShell, WorkspaceShell, BackButton, LuxurySelect, SoundBar
│   │   ├── design-system/         # Hệ thống token & stylesheet chính (flagship.css, tokens)
│   │   ├── domain/                # 17 module quy tắc nghiệp vụ thuần TypeScript
│   │   ├── features/              # Landing, Discovery, Showroom 3D, Masterplan, Auth, CRM, Management
│   │   ├── lib/                   # Media manifest, Visual assets, Brand, Sound & Council helpers
│   │   └── services/              # Hexagonal gateway, HTTP adapter, mock engine, seed & Zustand store
│   └── tests/                     # 120+ unit tests (Vitest) & 94+ E2E tests (Playwright)
├── assets/                        # Thư viện ảnh gốc & nguồn mô hình .blend
├── brand/                         # Quy chuẩn thương hiệu
├── design/                        # Định hướng thị giác & pipeline 3D
├── docs/                          # Bộ tài liệu kỹ thuật, nghiệp vụ & nghiệm thu
└── README.md
```

---

## 7. Cài đặt, Phát triển & CI/CD

```bash
cd apps/web
npm ci
npm run dev          # Phát triển cục bộ tại http://localhost:3000
npm run typecheck    # Kiểm tra kiểu TypeScript nghiêm ngặt
npm run lint         # Kiểm tra ESLint
npm test             # Bộ kiểm thử đơn vị Vitest (120+ bài)
npm run build        # Build bản sản xuất Next.js (Turbopack)
npm run test:e2e     # Kiểm thử E2E Playwright + axe-core WCAG
```

**Biến môi trường tùy chọn khi kết nối backend thật:**
- `NEXT_PUBLIC_ARVESSA_API_URL`: Địa chỉ cổng API backend (gốc kết thúc bằng `/api`, adapter nối `/v1`).
- `NEXT_PUBLIC_ARVESSA_API_MODE`: Đặt `http` cùng API_URL để chuyển từ Demo Local Engine sang `HttpGatewayAdapter`.

**Giới hạn tích hợp**

Mặc định để trống cả hai biến và dùng mock trên trình duyệt. Bốn route xem trước ở trên tách biệt với 13 đường nghiệp vụ của OpenAPI trong hồ sơ thiết kế. Preview commands dựng lại dữ liệu cho mỗi yêu cầu. Nhánh HTTP trả kết quả trực tiếp và chưa đồng bộ lại store. Endpoint `/api/v1/health` công bố `rbacRoles: 18` (`businessRoles: 17`, `technicalRoles: 1`). Live Ops trong thẻ luôn chạy cục bộ.

**Quy trình Git & CI/CD:** Mọi tính năng được phát triển trên `nguyen-trong-tuan/frontend-demo`, kiểm tra tự động qua GitHub Actions (`Frontend demo verification`: `typegen` → `typecheck` → `lint` → `unit` → `build` → **Chromium E2E** → **Firefox** → **WebKit**), sau đó merge `--no-ff` vào `main` để Vercel tự động triển khai production.

---

## 8. Lộ trình tích hợp Backend & BIM thực tế

1. **Tầng lưu trữ & Xác thực:** Kết nối PostgreSQL (`schema.sql`), di trú giao dịch nguyên tử / sổ cái Q-04 / audit log sang bảng quan hệ có constraint và JWT/RBAC server-side.
2. **Tích hợp thanh toán & thông báo:** Ghép cổng thanh toán sandbox (webhook ký số) và dịch vụ gửi email/SMS thật với hàng đợi retry.
3. **Nâng cấp BIM / ArchViz studio:** Xuất trực tiếp phim drone 4K 12s từ hồ sơ Revit/BIM thương mại, baked lightmap + Draco GLB và bộ chụp Matterport `2:1` 8K cho toàn bộ phòng mẫu.

---

## 9. Tài liệu dự án chi tiết

Xem mục lục tại [docs/README.md](docs/README.md):

1. [Kiến trúc hệ thống & Hexagonal Gateway](docs/01-system-architecture.md)
2. [Quy tắc nghiệp vụ & Tuân thủ pháp lý](docs/02-business-rules-and-compliance.md)
3. [Hệ thống thiết kế & Không gian 3D](docs/03-spatial-archviz-and-design-system.md)
4. [Cẩm nang vận hành 10 vai trò & Kịch bản trình diễn](docs/04-operations-roles-and-demo-playbook.md)
5. [Đảm bảo chất lượng, Hiệu năng & Triển khai](docs/05-qa-performance-and-deployment.md)
6. [Đặc tả tổng hợp BRD / SRS / FRS](docs/06-brd-srs-frs-specification.md)
7. [Biên bản rà soát & Nghiệm thu giao diện (MOM & UAT)](docs/07-meeting-minutes-and-signoff.md)
