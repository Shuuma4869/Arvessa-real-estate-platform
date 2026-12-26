# 04 · Vai Trò, Tuyến Đường & Kịch Bản Vận Hành Mẫu

## 1. Ma trận 10 vai trò doanh nghiệp

Mật khẩu demo có thể để trống. Mã OTP mô phỏng cho luồng đăng ký/khôi phục là **`246810`**.

| Vai trò | Email mẫu | Phạm vi truy cập chính | Quyền phê duyệt đặc biệt |
|---|---|---|---|
| **Khách hàng (`buyer`)** | `minhanh@example.test` | Buyer Portal (8 module) | Quản lý đồng ý PDPL & gửi yêu cầu DSR |
| **Chuyên viên KD (`sales`)** | `staff-sales` / `staff-sales-2` | CRM (leads, customers, pipeline, inventory, appointments, reservations, tasks) | Lập báo giá & đề nghị giữ căn |
| **Trưởng nhóm (`leader`)** | `staff-leader` | CRM + Reports + Management (`teams`, `approvals`) | Duyệt gia hạn giữ căn, điều phối nhóm |
| **CSKH (`support`)** | `staff-support` | CRM (`customers`, `appointments`, `support`, `tasks`) | Ghi chú nội bộ, chuyển cấp SLA, bàn giao/snag |
| **Pháp chế (`legal`)** | `staff-legal` / `staff-legal-2` | CRM (`contracts`, `customers`, `tasks`) + Management (`approvals`, `finance`) | Duyệt hợp đồng độc lập theo phiên bản, rà soát PDPL |
| **Tài chính (`finance`)** | `staff-finance` / `staff-finance-2` | CRM (`payments`, `customers`, `reports`) + Management (`approvals`, `finance`) | Đối soát, đảo sổ cái độc lập, duyệt hoàn & hoa hồng |
| **Giám đốc KD (`manager`)** | `staff-manager` | Toàn bộ 14 module CRM & 8 module Management | Giám sát KPI, tồn kho, chuyển giao, xử lý leo thang |
| **Nhân sự (`hr`)** | `staff-hr` | Tổng quan và `/management/teams` | Bàn giao trước khi thay đổi chi nhánh và kiểm lịch sử hiệu lực |
| **Quản trị công ty (`admin`)** | `staff-admin` | CRM & Management (CMS, Security, Settings) | Cấp/thu hồi quyền hỗ trợ kỹ thuật, nạp kịch bản mẫu |
| **Quản trị nền tảng (`platform`)** | `staff-platform` | Dashboard kỹ thuật, `security`, `personal` | Vận hành Sandbox 02 cô lập (không đọc hồ sơ giao dịch) |

## 2. Kịch bản điều hành **Live Ops** (12 phút)

Chọn Live Ops trên trang đăng nhập. Dùng cùng thẻ để chuyển vai. Dữ liệu chính vẫn được giữ. Bộ dữ liệu này giữ **căn A0302 ở trạng thái Còn trống** để trình diễn 3D mượt mà đồng thời tạo sẵn luồng nghiệp vụ sống trên các căn khác:

1. **Khách & Showroom 3D (Phút 0–3):** Mở `/showroom?view=cinema&unit=A0302` → thử thanh thời điểm `10:30 / 17:45 / 20:00`, thẻ kính chọn tầng `T6..T1`, mở mặt cắt 3D → bước vào phòng khách → mở tour 360° kiểm tra la bàn sống → đặt lịch xem căn.
2. **Buyer Portal (Phút 3–5):** Chuyển vai `Khách hàng` → xem **Buyer Transaction Stepper 7 bước** trên `/buyer/dashboard`, tiến độ 4 đợt ở `/buyer/payments`, hồ sơ bàn giao `A0204` ở `/buyer/contracts` và gửi yêu cầu PDPL ở `/buyer/profile`.
3. **Sales & Leader (Phút 5–7):** Xem `B0302` đang giữ có đồng hồ đếm ngược, Kanban cơ hội `opp-1..opp-3`, giỏ hàng 84 căn với nút **Mở Showroom 3D** trực tiếp.
4. **Finance — Quỹ số dư chung Q-04 & Hoa hồng (Phút 7–9):** Vào `/crm/payments` xem `C0102` lệch 1.500.000 ₫ chờ đối soát và `A0204` với biểu đồ quỹ số dư chung (100 triệu đã cấn trừ Đợt 1). Thử đổi sang nhân viên Tài chính thứ 2 (`Đổi nhân viên`) để thực hiện **Đảo bút toán** độc lập và **Duyệt/Chi hoa hồng 60/40**.
5. **Legal & Support (Phút 9–10):** Kiểm tra hợp đồng `B0401` phiên bản 2 có đối chiếu thay đổi, bàn giao căn `A0204` có snag mức Cao/Trung bình/Thấp và phiếu hỗ trợ quá hạn SLA.
6. **Admin, Platform & Đồng hồ mô phỏng (Phút 10–12):** Thử chuyển đồng hồ mô phỏng sang **`02/07/2027`** để chứng kiến cổng kiểm soát chuyển tiếp Luật 48/2026, và chuyển vai `Platform` để kiểm chứng cô lập tổ chức `Sandbox 02`.

7. **Nhân sự** mở Đội ngũ, chọn nhân sự cùng nhóm đủ quyền nhận. Xác nhận bàn giao trước khi sửa chi nhánh. Mở lịch sử để kiểm tra người thao tác và thời điểm có hiệu lực.
