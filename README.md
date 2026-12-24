<div align="center">

<img src="design/logo/arvessa-primary.svg" alt="ARVESSA — Architecture · Vision · Experience" width="320" />

### Nền Tảng Quản Trị Kinh Doanh Bất Động Sản Tích Hợp & Trực Quan Hóa Không Gian 3D

**Architecture · Vision · Experience**

[![Production Deployment](https://img.shields.io/badge/Vercel-Live_Production-102F28?style=flat-square&logo=vercel&logoColor=white)](https://arvessa-platform.vercel.app/)
[![GitHub Actions](https://img.shields.io/badge/CI-Frontend_Verified-123E34?style=flat-square&logo=githubactions&logoColor=white)](https://github.com/Shuuma4869/Arvessa-real-estate-platform/actions)
[![Next.js](https://img.shields.io/badge/Next.js-16.4.6-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-20232A?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0.3-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187.0_WebGL2-102F28?style=flat-square&logo=threedotjs)](https://threejs.org/)

[**Trải nghiệm trực tuyến**](https://arvessa-platform.vercel.app/) · [**Showroom 3D**](https://arvessa-platform.vercel.app/showroom?view=cinema&unit=A0302) · [**Tài liệu kiến trúc**](docs/README.md) · [**Kịch bản vận hành**](docs/04-operations-roles-and-demo-playbook.md)

</div>

---

## 1. Tổng quan điều hành (Executive Summary)

**ARVESSA** là nền tảng vận hành bất động sản cao cấp kết hợp liền mạch giữa **trải nghiệm trình diễn kiến trúc 3D thời gian thực** và **hệ thống CRM / Điều hành doanh nghiệp chuẩn Enterprise**. Thay vì tách rời website bán hàng khỏi phần mềm quản trị, ARVESSA hợp nhất bốn không gian làm việc trên cùng một hệ thiết kế (*Architectural Atelier*), một lõi quy tắc nghiệp vụ và một hợp đồng dịch vụ sẵn sàng tích hợp Backend & PostgreSQL:

| Không gian | Đối tượng | Năng lực cốt lõi |
|---|---|---|
| **Public Luxury Showcase** | Khách tham quan, Nhà đầu tư | Landing điện ảnh, Coverflow 3D chiều sâu, Khám phá & So sánh 84 căn, Masterplan 3D tương tác, Mặt bằng biên tập 2D, Dự toán khoản vay & lịch 4 đợt. |
| **Spatial 3D Showroom** | Khách mua & Tư vấn viên | Sa bàn 2 tháp The Stillwater tương tác thật, thẻ kính khói chọn tầng/căn, ánh sáng 3 thời điểm (`10:30`/`17:45`/`20:00`), cắt mái dollhouse & đi bộ A0302 tránh vật cản, Tour 360° với la bàn động. |
| **Buyer Portal (8 module)** | Khách hàng | Tiến trình giao dịch 7 bước, theo dõi lịch hẹn, giữ căn có đếm ngược, lịch thanh toán 4 đợt, hợp đồng, bàn giao & bảo hành 24 tháng, trung tâm quyền riêng tư PDPL 91/2025. |
| **Secure CRM & Management (22 module)** | 8 vai trò nội bộ | Leads, Customer 360°, Pipeline Kanban, Ma trận giỏ hàng, Đối soát tài chính & quỹ số dư chung (Q-04), Sổ cái bất biến & Hoa hồng 60/40, Phiên bản hợp đồng, Phê duyệt Maker-Checker, RBAC & Đa tổ chức (`Sandbox 02`). |

> **Trạng thái hiện tại:** Ứng dụng vận hành hoàn chỉnh ở tầng giao diện & mô phỏng nghiệp vụ phía trình duyệt (`Dữ liệu mô phỏng vận hành`) với kiến trúc cổng **Hexagonal Gateway** (`MockGatewayAdapter` + `HttpGatewayAdapter` ánh xạ OpenAPI 3.1) để sẵn sàng kết nối Backend API và cơ sở dữ liệu PostgreSQL 17 ở giai đoạn tiếp theo.

---

## 2. Kiến trúc hệ thống (Backend-Ready Architecture)

```mermaid
flowchart LR
  subgraph Client["ARVESSA Unified Web Platform (Next.js 16 + React 19)"]
    W1["Public & Spatial 3D"]
    W2["Buyer Portal"]
    W3["Secure CRM (14)"]
    W4["Management (8)"]
  end

  subgraph Domain["Enterprise Domain Engine"]
    R1["State Machines & Hold Atomicity"]
    R2["Maker-Checker & RBAC (9 Roles)"]
    R3["Shared Pool Ledger & Commission"]
    R4["Legal Gates (VN 29/2023, 48/2026, PDPL)"]
  end

  subgraph Gateway["Hexagonal Adapter Seam"]
    G1["MockGatewayAdapter (Active)"]
    G2["HttpGatewayAdapter (OpenAPI 3.1 Ready)"]
  end

  Client --> Domain --> Gateway
  Gateway -.-> Future["Phase 2: API Service + PostgreSQL 17"]
```

Chi tiết kiến trúc, sơ đồ và ánh xạ endpoint: xem [docs/01-system-architecture.md](docs/01-system-architecture.md).

---

## 3. Trải nghiệm Không gian 3D & Kiến trúc Số

- **The Stillwater Interactive Showroom (`/showroom`):** Hai tháp 6 tầng với bầu trời HDR căn theo góc nắng, phản xạ nước/kính thời gian thực, ánh đèn đô thị xa lúc chạng vạng và lớp tán cây LOD. Thẻ kính khói chọn tầng (`T6..T1`) đồng bộ trực tiếp với mã căn, giá và trạng thái giỏ hàng.
- **Căn mẫu flagship A0302 (107 m², 2 PN):** Chuyển cảnh cắt mái dollhouse, đi bộ góc nhìn thứ nhất với lưới va chạm 5 cm (WASD hoặc chạm sàn), lớp hoàn thiện nội thất `atelier-51` (`suite.glb`, phục hồi UV bàn trà) và **8 điểm Tour 360°** kèm la bàn góc nhìn thời gian thực.
- **Masterplan toàn khu (`/projects/stillwater?view=district#masterplan`):** Chuyển nhanh giữa `Toàn khu`, `Tháp A/B`, `Hướng Bắc`, `Bờ sông`; lọc theo tầng/hướng/giá/tình trạng và mở ngay hồ sơ hoặc showroom của căn được chọn.
- **Mặt bằng biên tập 2D & Dự toán tài chính (`/properties/A0302`):** Bản vẽ vector SVG phóng to/thu nhỏ, bật tắt nội thất/kích thước, tải SVG kèm bảng tính trả góp & tiến độ thanh toán 4 đợt tương tác tức thì.

---

## 4. Quy tắc Nghiệp vụ & Tuân thủ Pháp lý Doanh nghiệp

1. **Nguyên tử hóa giữ căn (`INV`/`SAL`):** Tối đa một quyền giữ hiệu lực trên mỗi căn, khoảng hiệu lực nửa mở `[start, expiresAt)`, tối đa một lần gia hạn trước hạn.
2. **Phê duyệt độc lập Maker-Checker (`APR`):** So sánh trực tiếp bằng ID người lập ≠ người duyệt; `admin` và `platform` tuyệt đối bị tách khỏi quyền duyệt hoàn tiền, điều chỉnh sổ cái và hợp đồng.
3. **Quỹ số dư chung & Sổ cái bất biến (`Q-04`):** Bảo đảm bất biến `allocatedTotal + refundCommitted <= confirmedAmount` với số nguyên VND chính xác; mọi điều chỉnh đều tạo bút toán `REVERSAL` tham chiếu bản gốc.
4. **Hoa hồng & Bàn giao (`COM`/`DEL`):** Quỹ hoa hồng 1% chia 60/40 tách bước trích lập, duyệt và chi trả; quy trình bàn giao theo danh sách snag và bảo hành 24 tháng.
5. **Khung kiểm soát pháp lý Việt Nam (thiết kế mô phỏng):**
   - **Luật KDBĐS 29/2023/QH15 (Điều 23–25):** Kiểm tra hồ sơ dự án và trần cọc `<= 5%` đối với nhà ở hình thành trong tương lai.
   - **Luật 48/2026/QH16 (Điều 62–63):** Cổng kiểm soát chuyển tiếp tại mốc **01/07/2027** (kiểm thử trực tiếp bằng đồng hồ mô phỏng trong header workspace).
   - **Luật BVDLCN 91/2025/QH15 (Điều 9–10):** Lịch sử đồng ý theo kênh/mục đích và hàng chờ yêu cầu chủ thể dữ liệu (DSR) có kiểm tra nghĩa vụ lưu trữ luật định.

Xem chi tiết tại [docs/02-business-rules-and-compliance.md](docs/02-business-rules-and-compliance.md).

---

## 5. Khởi chạy nhanh & Kiểm thử

**Yêu cầu:** Node.js `>= 22.12.0` và npm.

```powershell
git clone https://github.com/Shuuma4869/Arvessa-real-estate-platform.git ARVESSA
cd ARVESSA
npm --prefix apps/web ci
npm run dev
```

Mở **http://127.0.0.1:3000**.

### Lệnh kiểm tra chất lượng

```powershell
npm run typecheck    # TypeScript strict
npm run lint         # ESLint 9
npm test             # Vitest (120/120 unit & business-rule tests)
npm run build        # Production Next.js build
```

### Kiểm thử E2E trên Windows

Sau `npm run build`, mở production server ở cửa sổ riêng rồi chạy Playwright:

```powershell
# Terminal 1
npm --prefix apps/web run start -- --port 3050

# Terminal 2
$env:ARVESSA_TEST_PORT = '3050'
npm run test:e2e
Remove-Item Env:ARVESSA_TEST_PORT
```

### Tài khoản & Kịch bản **Live Ops**

- Vào `/sign-in`, chọn 1 trong **9 vai trò** (mật khẩu demo có thể để trống; OTP mô phỏng: **`246810`**).
- Đăng nhập **Quản trị công ty**, nhấn nút **Mô phỏng** trên thanh topbar → **Vận hành đầy đủ (Live Ops)** để nạp ngay toàn bộ dữ liệu liên hoàn (giữ căn `B0302`, chênh lệch tiền `C0102`, hợp đồng v2 + lịch 4 đợt + hoa hồng `B0401`, bàn giao & snag `A0204`, yêu cầu DSR, phiếu quá hạn SLA) trong khi **A0302 vẫn sẵn sàng cho 3D Showroom**.

---

## 6. Cấu trúc thư mục

```text
ARVESSA/
├── README.md
├── AGENTS.md                       # Hướng dẫn vận hành & định tuyến 23 skills
├── .agents/skills/                 # Bộ kỹ năng UI, 3D, Blender, Business Rules & Architecture
├── .github/workflows/frontend.yml  # CI tự động kiểm tra PR/push vào main
├── apps/web/
│   ├── public/                     # Brand SVG, Visual Library & Spatial GLB/WebP/HDR
│   ├── src/
│   │   ├── app/                    # 5 route groups: (public), (auth), (buyer), (crm), (management)
│   │   ├── components/             # Design system UI, shells, forms, modals, tables
│   │   ├── domain/                 # Pure enterprise business rules & state machines
│   │   ├── features/               # Public, Spatial 3D, Discovery, Buyer, CRM, Management
│   │   ├── lib/                    # Brand, clock hook, audio, visual manifests
│   │   └── services/               # Gateway contracts, HTTP adapter, mock engine & Zustand store
│   └── tests/                      # Vitest unit/business tests & Playwright E2E specs
├── brand/                          # Tài liệu định vị thương hiệu
├── design/                         # Hệ thống logo SVG & pipeline dựng cảnh không gian
└── docs/                           # Bộ tài liệu doanh nghiệp chuẩn (01–05)
```

---

## 7. Tài liệu & Lộ trình phát triển

- [docs/README.md](docs/README.md) — Cổng tra cứu tài liệu theo vai trò.
- [01 · Kiến trúc hệ thống](docs/01-system-architecture.md)
- [02 · Quy tắc nghiệp vụ & Pháp lý](docs/02-business-rules-and-compliance.md)
- [03 · Không gian 3D & Hệ thiết kế](docs/03-spatial-archviz-and-design-system.md)
- [04 · Vai trò & Kịch bản vận hành](docs/04-operations-roles-and-demo-playbook.md)
- [05 · Kiểm thử, Hiệu năng & Triển khai](docs/05-qa-performance-and-deployment.md)

**Lộ trình giai đoạn tiếp theo (Backend & Database):**
1. Triển khai API Modular Monolith khớp `HttpGatewayAdapter` và OpenAPI 3.1.
2. Kích hoạt PostgreSQL 17 (46 bảng, khóa hàng `FOR UPDATE`, `clock_timestamp()`, RLS đa tổ chức).
3. Tích hợp IdP (HttpOnly Session + MFA), cổng thanh toán sandbox có xác minh webhook, chữ ký điện tử và lưu trữ tài liệu có phiên bản.

---

## 8. Quy chế nhánh Git & Chủ sở hữu

- **Nhánh phát triển chính:** `nguyen-trong-tuan/frontend-demo`
- **Nhánh phát hành sản xuất (Vercel):** `main`
- Trên GitHub chỉ duy trì hai nhánh `main` và `nguyen-trong-tuan/frontend-demo`.
- **Chủ dự án:** Nguyễn Trọng Tuấn · **Repository:** [Shuuma4869/Arvessa-real-estate-platform](https://github.com/Shuuma4869/Arvessa-real-estate-platform)

> **Tuyên bố miễn trừ:** Dữ liệu, giá bán, hồ sơ pháp lý, giao dịch và tài liệu hợp đồng trong bản trình diễn này hoàn toàn là giả lập phục vụ nghiên cứu, đánh giá thiết kế và chuẩn bị kiến trúc tích hợp. Không sử dụng để nhận tiền hoặc xác lập giao dịch thực tế.
