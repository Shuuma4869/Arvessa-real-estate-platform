# Hợp đồng tích hợp đề xuất

Trình duyệt hiện gọi [store](../../apps/web/src/services/store.ts) → [engine](../../apps/web/src/services/mocks/engine.ts). Chưa có HTTP adapter hoặc máy chủ V5. Ví dụ dưới đây là hợp đồng đề xuất, không phải nhật ký HTTP.

## Xác nhận lịch

`POST /v1/appointments/visit-1/confirm`. Chủ thể lấy từ phiên trên máy chủ. Dự án, nhóm và người phụ trách phải khớp dữ liệu lưu. Không lấy vai trò từ payload.

```json
{
  "organizationId":"arvessa-demo",
  "projectId":"stillwater",
  "action":"confirm",
  "recordId":"visit-1",
  "expectedVersion":1,
  "idempotencyKey":"visit-1-confirm-once",
  "correlationId":"tour-24",
  "payload":{}
}
```

```json
{"appointmentId":"visit-1","version":2,"status":"Đã xác nhận","event":"AppointmentConfirmed","correlationId":"tour-24"}
```

Buyer gửi yêu cầu tạo phiên bản 1. Sales được giao xác nhận phiên bản 2. Support còn giữ phiên bản 1 phải nhận 409 và đọc lại. Ràng buộc duy nhất trên nhân viên hoặc khách và thời điểm đã chuẩn hóa. Đổi lịch phải kiểm tra trước khi bỏ giờ cũ.

| Lệnh mock | Nguồn và giới hạn | Hậu điều kiện |
|---|---|---|
| save appointments | Customer → Appointment → Property → Project. Buyer chỉ của mình, Sales chỉ được giao. revision trong biểu mẫu. | visits lưu phiên bản, giờ, người nhận, căn, vai trò và tình trạng. |
| quote, answer | Sales đã hoàn thành lịch, giá từ Property. Buyer chỉ trả lời bản mới nhất. | Lưu giá, hiệu lực 24 giờ mô phỏng, quyết định. Giữ căn đối chiếu lại. |
| hold, pay, reconcile | Reservation nối căn và Buyer, Payment thuộc Reservation. Kiểm giá, hạn, hồ sơ giả lập và số tiền. | Giữ tạm, chờ xử lý hoặc ghi nhận. Khoản tới trễ bị chặn xác nhận. |
| refund, approve, settle | Approval nối Payment qua recordId. Finance phải khác ID người đề nghị khi duyệt. | Duyệt giữ nguyên tồn kho. Chỉ thành công khi xác nhận đã hoàn. |
| file, choice, support-access | Legal cập nhật tình huống mẫu. Buyer ghi lựa chọn của mình. Platform đề nghị, Admin quyết định. | Không được thay pháp nhân hoặc ID người duyệt từ biểu mẫu. |

## Phần phải triển khai phía dịch vụ

403 thiếu quyền, 404 không tìm thấy trong phạm vi, 409 sai phiên bản hoặc xung đột, 422 sai điều kiện. Lỗi mạng đọc lại bằng khóa cũ trước khi thử lại. Mock mới có một phần mã lỗi và khóa, chưa có correlation ID xuyên suốt, chưa kiểm đầy đủ payload khác dùng lại cùng khóa. Web Locks và localStorage chỉ dùng trình diễn. Dịch vụ thật phải giữ giờ chuẩn, cách ly tổ chức, kiểm quyền đọc và ghi từng trường, xử lý đồng thời, nhật ký bất biến, nhận kết quả từ nhà cung cấp, lưu tệp, ký và xác thực.
