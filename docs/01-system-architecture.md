# 01 · Kiến Trúc Hệ Thống & Sẵn Sàng Tích Hợp Backend

## 1. Tổng quan kiến trúc đa không gian (Unified Multi-Workspace Architecture)

ARVESSA được xây dựng như một ứng dụng Next.js 16 (App Router) + React 19 + TypeScript 6 duy nhất tại `apps/web/`, phục vụ đồng thời bốn không gian nghiệp vụ trên cùng một hệ thống thiết kế, một mô hình dữ liệu chuẩn và một lớp điều phối lệnh (Command Gateway):

```mermaid
flowchart TB
  subgraph UI["Tầng Giao Diện & Không Gian 3D (apps/web/src/features)"]
    PUB["Public Luxury Website\n(Landing · Discover · Project · Floorplan)"]
    SPAT["Spatial 3D Engine\n(Three.js WebGL2 · Showroom · 360° Live Tour)"]
    BUY["Buyer Portal\n(Stepper · Hold · Installments · Handover · PDPL)"]
    CRM["Secure CRM Workspace\n(14 Modules · Pipeline · Inventory · Finance · Legal)"]
    MGT["Management Console\n(8 Modules · Approvals · RBAC · CMS · Multi-Tenant)"]
  end

  subgraph CORE["Tầng Lõi Miền Nghiệp Vụ (apps/web/src/domain)"]
    DOM["State Machines · Maker-Checker · Legal Gates\nReceivables · Ledger Pool · Commission · Handover · PDPL"]
    CLK["Controlled Clock (effectiveNow)"]
  end

  subgraph GW["Tầng Cổng Dịch Vụ (Hexagonal Adapter Seam)"]
    ENV["CommandEnvelope\n(orgId · correlationId · idempotencyKey · expectedVersion)"]
    MOCK["MockGatewayAdapter\n(Local Deterministic Engine)"]
    HTTP["HttpGatewayAdapter\n(OpenAPI 3.1 REST Client)"]
  end

  subgraph FUTURE["Giai Đoạn Backend & Cơ Sở Dữ Liệu (Lộ Trình Tiếp Theo)"]
    API["Modular Monolith API\n(IdP · MFA · RBAC · Server Clock)"]
    PG["PostgreSQL 17\n(46 Tables · Row Locks · Immutable Ledger)"]
  end

  UI --> CORE
  CORE --> ENV
  ENV --> MOCK
  ENV -. "NEXT_PUBLIC_ARVESSA_API_MODE=http" .-> HTTP
  HTTP -.-> API
  API -.-> PG
```

## 2. Hợp đồng Cổng Dịch Vụ (Hexagonal Gateway Contract)

Tất cả thao tác ghi từ UI đi qua `apps/web/src/services/store.ts` theo hợp đồng `apps/web/src/services/contracts/gateway.ts`:

- **`CommandEnvelope<T>`**: đóng gói `organizationId`, `correlationId`, `idempotencyKey`, `expectedVersion` (tùy chọn), `actor` và `command`.
- **`ApiError` chuẩn hóa mã HTTP**:
  - `403 FORBIDDEN`: sai vai trò, sai chủ sở hữu, truy cập chéo tổ chức hoặc vi phạm Maker-Checker (tự duyệt).
  - `404 NOT_FOUND`: không tồn tại bản ghi trong phạm vi được phép xem.
  - `409 CONFLICT`: sai phiên bản (optimistic locking), xung đột giữ căn, bút toán đã đảo.
  - `422 UNPROCESSABLE`: vi phạm quy tắc nghiệp vụ (vượt trần cọc 5%, vượt số dư chung, thiếu hồ sơ pháp lý, sai số nguyên VND).
  - `503 UNAVAILABLE`: gián đoạn mạng/dịch vụ (có cờ `retryable: true` để thử lại bằng cùng `Idempotency-Key`).

### Chuyển đổi Mock → Backend API thực tế

| Chế độ | Biến môi trường | Bộ chuyển đổi |
|---|---|---|
| Trình diễn / Xem trước (mặc định) | Không cần cấu hình | `MockGatewayAdapter` + `localStorage`/`sessionStorage` |
| Xem trước hợp đồng HTTP | `NEXT_PUBLIC_ARVESSA_API_MODE=http` và `NEXT_PUBLIC_ARVESSA_API_URL=https://...` | `HttpGatewayAdapter` gửi `X-Organization-Id`, `X-Correlation-Id`, `Idempotency-Key`, `If-Match` |

## 3. Ánh xạ OpenAPI 3.1 tiêu biểu (`http-adapter.ts`)

| Command nội bộ | Method & Endpoint đề xuất | Ràng buộc chính phía Backend |
|---|---|---|
| `hold` | `POST /v1/reservations` | Khóa hàng tồn `FOR UPDATE`, 1 giữ hiệu lực / căn, `clock_timestamp()` |
| `reservation` | `POST /v1/reservations/:id/:action` | Gia hạn trước hạn tối đa 1 lần, không có tiền treo đối soát |
| `pay` | `POST /v1/deposits` | Kiểm hồ sơ pháp lý, trần cọc `<= 5%` với nhà ở tương lai |
| `reconcile` | `POST /v1/payments/:id/reconcile` | Khớp mã tham chiếu ngân hàng, khóa trùng sự kiện |
| `allocate` | `POST /v1/payments/:paymentId/allocations` | Ràng buộc quỹ số dư chung (Q-04) |
| `reverse-ledger` | `POST /v1/ledger/:entryId/reverse` | Sổ cái chỉ thêm mới, người lập ≠ người duyệt đảo |
| `refund` / `settle` | `POST /v1/refunds`, `/:id/settle` | Duyệt hoàn tách khỏi xác nhận chi hoàn và giải phóng căn |
| `commission` | `POST /v1/commissions/:id/:action` | Chia 60/40, tách duyệt quỹ và xác nhận chi |
| `handover` | `POST /v1/handovers/:id/:action` | Yêu cầu hợp đồng đã ký, chặn bàn giao nếu còn lỗi mức Cao |
| `privacy-request` | `POST /v1/privacy/requests/:id/:action` | Quản lý yêu cầu PDPL 91/2025 và lưu trữ bắt buộc |
| `approve` | `POST /v1/approvals/:id/decisions` | So sánh `requestedById !== actor.id` |
| `contract` | `POST /v1/contracts/:id/:action` | Phiên bản bất biến, sửa bản tạo draft mới và hủy duyệt cũ |

## 4. Tổ chức đa khách thuê (Multi-Tenant Isolation)

`DemoState` quản lý rõ `organizationId` (mặc định `arvessa-premier`) và fixture cô lập `sandbox-02` cho vai trò `platform`. Trong giai đoạn Backend, mọi bảng PostgreSQL sẽ áp dụng ràng buộc `organization_id` kết hợp Row-Level Security (RLS) và xác thực IdP qua HttpOnly Cookie + MFA cho vai trò đặc quyền.

## 5. Cấu trúc mã nguồn cốt lõi

```text
apps/web/src/
├── app/
│   ├── (public)/          # Trang chủ, Khám phá, Dự án, Chi tiết căn, Showroom 3D, So sánh, Tài chính
│   ├── (auth)/            # Đăng nhập demo, Đăng ký, OTP, Quên/Đặt lại mật khẩu
│   ├── (buyer)/           # Cổng khách hàng (8 module)
│   ├── (crm)/             # Không gian kinh doanh & vận hành (14 module)
│   └── (management)/      # Bảng điều hành doanh nghiệp (8 module)
├── components/            # Shell, UI nguyên tử, Biểu mẫu, Modal, Table, ArtImage
├── domain/                # Logic nghiệp vụ thuần (types, permissions, clock, receivables, commission, handover, privacy, council, reservation)
├── features/              # Module tính năng (marketing, discovery, spatial, buyer, reservation, crm, management, enterprise-panels)
└── services/
    ├── contracts/         # Command & Gateway interfaces
    ├── adapters/          # HttpGatewayAdapter & Factory
    ├── mocks/             # Seed dữ liệu & Deterministic Engine
    └── store.ts           # Unified Zustand store
```

Lệnh mặc định chạy trong trình duyệt. Chỉ cấu hình gốc URL đến /api khi thử hợp đồng. Bốn đường dẫn xem trước chưa lưu trạng thái liên yêu cầu và chưa thực thi toàn bộ 13 tác vụ trong tài liệu OpenAPI.
