# Các luồng giao dịch trong trình diễn

Frontend dùng chung [store](../../apps/web/src/services/store.ts), [lệnh](../../apps/web/src/services/contracts/commands.ts) và [xử lý](../../apps/web/src/services/mocks/engine.ts). Dữ liệu tổng hợp trong trình duyệt, VND nguyên, hiển thị giờ Việt Nam. Các lệnh thử không gửi thông báo và không thu tiền.

| Nghiệp vụ | V4 → V5 | Điều kiện và giới hạn |
|---|---|---|
| Lịch | Chờ xác nhận → Đã xác nhận → Đã check-in → Đã hoàn thành | Ghi nguồn căn, góc, nhân viên và phiên bản. Sales, Support sửa theo bản mới. Cũ trả 409. Buyer và Manager truy theo mã lịch. Chưa có hợp nhất lead có xem trước. |
| Báo giá | Bổ sung báo giá theo mẫu lịch đã hoàn thành | Kiểm nhân viên, giá, hạn và chấp thuận lúc giữ. Không yêu cầu mọi khách có báo giá từ trước. Chưa tách các khoản phí. |
| Giữ | TEMPORARILY_HELD, EXTENSION_REQUESTED giữ nguyên | Người lập không tự duyệt. Duyệt khi còn hạn thêm 10 phút. Khoá trình duyệt nếu có Web Locks. Chưa có đảm bảo giữa các thiết bị. |
| Cọc | PAYMENT_PENDING → PAYMENT_VERIFICATION hoặc DEPOSIT_CONFIRMED | Kiểm mẫu pháp lý, chính sách, giá, tổng tiền và hạn. Thiếu hồ sơ chặn thu. Khoản lệch chưa được khớp, Finance có thể ghi nhận thất bại. Khoản đến muộn cần quy trình ngoại lệ riêng. |
| Điều chỉnh | Chờ duyệt → hai nhân viên Finance khác ID | Kiểm lại điều kiện tại lúc duyệt. Không đổi số tiền sau khi bắt đầu hợp đồng. Còn thiếu sổ bút toán đảo độc lập. |
| Hoàn | REFUND_REQUESTED → REFUND_APPROVED → REFUNDED | V4 từng giải phóng ngay khi duyệt. V5 khóa hợp đồng và giữ căn đến xác nhận kết quả. Nếu từ chối thì trở lại CONFIRMED. Có hoàn một phần trước hợp đồng. Chưa đối soát ngân hàng. |
| Hợp đồng | CONTRACT_PENDING → CONTRACT_COMPLETED | Bản nháp, checklist, gửi duyệt, pháp chế khác ID duyệt, ký mô phỏng. Chưa đủ quản lý nội dung bất biến, chữ ký, lịch nghĩa vụ, bàn giao và bảo hành. |
| Hỗ trợ | Phiếu và chuỗi phản hồi dùng chung | Có phiếu mẫu ban công A0302. Chưa đủ bằng chứng SLA, chuyển cấp và tái mở. |
| Quản trị | Platform → yêu cầu → Admin cấp 15 phút hoặc thu hồi | Không cấp quyền giao dịch. Chưa có fixture tổ chức thứ hai hoặc xác thực máy chủ. |

Dữ liệu `arvessa.demo.v1` vẫn ở phiên bản 1. Khi đọc bản cũ có thể thêm nhân viên và `councilVersion=1`. Không suy đồng ý tiếp thị hoặc xác nhận pháp lý từ việc di trú. Khi thử chuyển phiên bản dùng hai origin riêng, giữ bản cũ nguyên trạng. Tắt cờ V5 không chuyển ngược các lệnh đã ghi. Chưa có cơ chế hạ phiên bản dữ liệu giao dịch an toàn. Xem [hợp đồng dự kiến](API-CONTRACTS.md) và [giới hạn pháp lý](LEGAL-CONTROLS.md).

## Đối chiếu số tiền

Tại mục thanh toán của Buyer, mở **Yêu cầu hoàn demo**. Trước hợp đồng, chọn số tiền VND nguyên dương trong số dư hiện tại và nêu lý do. Finance mở phê duyệt, kiểm mã và số tiền, sau đó vào giao dịch ghi nhận kết quả. Không ghi nhận số âm, số lẻ, khoản vượt số dư hoặc mã duyệt cũ. Khoản chờ hoàn vẫn nằm trong tổng đã thu. Ghi thất bại phải nêu lý do, không đổi số dư. Gửi lại cần đề nghị mới. Sau khi hoàn một phần không điều chỉnh ngược khoản cọc gốc. Chỉ giải phóng căn khi hoàn hết và không có hồ sơ khác chiếm căn.

Tổng còn lại bằng tiền xác nhận ban đầu trừ các dòng hoàn thành công. [Công thức](../../apps/web/src/domain/payment-balance.ts) dùng chung trong báo cáo và dashboard. Mã giao dịch kết quả gắn với mã duyệt. Số tiền gốc còn ở biên nhận. Chưa hỗ trợ chuyển đổi lệnh hoàn cũ không có mã duyệt và số dư đã chốt. Không tự suy diễn lệnh cũ.
