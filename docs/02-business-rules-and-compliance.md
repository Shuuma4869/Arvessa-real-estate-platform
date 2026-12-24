# 02 · Quy Tắc Nghiệp Vụ & Khung Tuân Thủ Pháp Lý

Toàn bộ bất biến nghiệp vụ được triển khai và kiểm thử đơn vị tại `apps/web/src/domain/` và `apps/web/src/services/mocks/engine.ts`, tham chiếu trực tiếp bộ hồ sơ phân tích thiết kế doanh nghiệp ARVESSA.

## 1. Các bất biến nghiệp vụ không thương lượng

### A. Giỏ hàng & Giữ căn nguyên tử (`reservation.ts`)
- Mỗi căn hộ có tối đa **một** hồ sơ giữ/giao dịch đang hiệu lực tại cùng một thời điểm.
- Khoảng hiệu lực giữ căn là nửa mở `[bắt đầu, hết hạn)`. Khi đồng hồ chạm hoặc vượt `expiresAt`, yêu cầu gia hạn bị từ chối và căn được giải phóng một lần nếu không có tiền đang đối soát.
- Tối đa một lần gia hạn trước khi hết hạn, bắt buộc có lý do và phê duyệt độc lập từ `leader`/`manager`.
- Giữ căn tạm thời không thu tiền trực tiếp.

### B. Tách quyền & Phê duyệt độc lập (Maker-Checker)
- Kiểm tra độc lập bằng **ID nhân sự** (`requestedById !== actor.id`), không dựa đơn thuần vào tên vai trò.
- Bảng phân quyền phê duyệt:
  - **Gia hạn giữ căn (`extension`)**: `leader` / `manager` duyệt.
  - **Hoàn cọc (`refund`), Điều chỉnh / Đảo sổ cái (`adjustment` / `reverse-ledger`), Hoa hồng (`commission`)**: chỉ `finance` độc lập duyệt; tách riêng người duyệt và người xác nhận chi trả.
  - **Hợp đồng (`contract`)**: chỉ `legal` độc lập duyệt theo từng phiên bản bất biến (`version`). Mọi chỉnh sửa nội dung sinh bản nháp mới và vô hiệu hóa phê duyệt cũ.
  - **Quản trị (`admin`) & Nền tảng (`platform`)**: tuyệt đối không được duyệt chi tài chính hay hợp đồng.

### C. Quỹ số dư chung & Sổ cái bất biến (`receivables.ts`, QA Q-04)
- Toàn bộ số tiền dùng **số nguyên VND an toàn** (`Number.isSafeInteger`, không số âm, làm tròn half-up đúng 1 đồng).
- Một khoản thu đã xác nhận tài trợ chung cho cả **phân bổ kỳ thu** và **hoàn tiền**:

  $$\text{allocatedTotal} + \text{refundCommitted} \le \text{confirmedAmount}$$

- Mọi lệnh phân bổ hoặc hoàn tiền vượt số dư khả dụng dù chỉ **1 đồng** đều bị chặn với mã lỗi `422`.
- Sổ cái (`ledger`) chỉ thêm mới (`CREDIT`, `ALLOCATION`, `REFUND`, `REVERSAL`). Không sửa hoặc xóa bút toán gốc; điều chỉnh phải tạo bản `REVERSAL` tham chiếu `referenceId` và do nhân sự Tài chính khác thực hiện.

### D. Lịch thu 4 đợt & Cấn trừ cọc một lần (`receivables.ts`)
- Cơ cấu tiêu chuẩn: **30% / 40% / 25% / 5%**.
- Phần dư làm tròn số nguyên được bù vào Đợt 4 để bảo đảm tổng 4 đợt **khớp chính xác 100%** giá trị căn hộ.
- Khoản đặt cọc đã xác nhận được cấn trừ **một lần** vào Đợt 1.

### E. Quỹ hoa hồng bán hàng (`commission.ts`)
- Mặc định tính **100 bps (1%)** trên giá cơ sở hợp đồng đủ điều kiện.
- Chia **60% cho Tư vấn viên phụ trách / 40% cho Trưởng nhóm kinh doanh**; phần dư làm tròn đồng về người hưởng chính.
- Tách bạch trạng thái `ACCRUED` → `APPROVED` (Finance độc lập) → `PAID` (ghi mã chứng từ chi) → `CLAWBACK` (liên kết thu hồi nếu hủy sau chi).

### F. Bàn giao, tồn tại & bảo hành 24 tháng (`handover.ts`)
- Chỉ mở lịch bàn giao sau khi hợp đồng đạt trạng thái đã ký demo.
- Chặn hoàn tất bàn giao (`422`) nếu còn hạng mục tồn tại mức **Cao (HIGH)** chưa khắc phục.
- Hoàn tất bàn giao tự động kích hoạt mốc bảo hành mô phỏng **24 tháng**.

## 2. Khung thiết kế kiểm soát pháp lý Việt Nam

> **Cảnh báo:** Đây là các điều khiển thiết kế phần mềm phục vụ rà soát của pháp chế, không thay thế tư vấn pháp lý hoặc chứng nhận dự án đủ điều kiện mở bán.

| Căn cứ tham chiếu | Cơ chế kiểm soát trong hệ thống | Điểm kiểm thử |
|---|---|---|
| **Luật KDBĐS 29/2023/QH15** (Điều 23–25) | Bắt buộc hồ sơ dự án đầy đủ (`seller`, `type`, `scope`, `revision`, `effective`, `source`, `reviewer`, `disclosure`, `eligibility`). Với nhà ở hình thành trong tương lai do chủ đầu tư bán, tổng cọc tối đa **5%** giá trong thỏa thuận (`floor(price / 20)`). | `council.test.ts` kiểm đúng ngưỡng, vượt 1 đồng, thiếu hồ sơ và giá bằng 0. |
| **Luật 48/2026/QH16** (Điều 62–63) | Mốc chuyển tiếp hiệu lực **01/07/2027 00:00 (UTC+7)**. Từ mốc này trở đi, giao dịch cọc trên hồ sơ cũ bị giữ để rà soát chuyển tiếp. | `business-rules.test.ts` kiểm với đồng hồ mô phỏng `law-2027`. |
| **Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15** (Điều 9–10) | Không suy diễn đồng ý từ im lặng. Lưu mục đích, kênh (`email`, `sms`, `analytics`), phiên bản thông báo, cách ghi nhận, thời điểm và rút lại. Cung cấp hàng chờ **DSR** (`ACCESS`, `RECTIFY`, `RESTRICT`, `ERASURE`). | `business-rules.test.ts` chặn xóa (`FULFILLED`) khi khách còn hợp đồng hiệu lực, buộc chọn `RETAINED_BY_LAW`. |
