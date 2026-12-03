# Nghiệm thu showroom trên điện thoại thật

**Trạng thái ngày 03/12/2026 · Chờ thiết bị.** Máy Windows thử nghiệm chưa nhận diện iPhone hoặc Android trong danh sách thiết bị đang kết nối. Máy cũng chưa có công cụ `adb` hoặc `idevice_id`. Các kết quả có nhãn `mobile-emulation` trong `evidence/realtime/runtime.json` dùng GPU Radeon của máy Windows.

## Chuẩn bị

Mở bản production từ cùng một địa chỉ HTTPS trên Chrome Android và Safari iPhone. Ghi mã commit triển khai, model điện thoại, phiên bản hệ điều hành và trình duyệt, dung lượng RAM nếu biết, tốc độ làm mới màn hình, mạng, pin và chế độ tiết kiệm điện. Thử máy ở nhiệt độ phòng. Để so sánh giữa các lần thử, giữ nguyên hướng màn hình và chế độ nguồn. Dùng dữ liệu demo.

## Chạy trên từng thiết bị

| Thao tác | Bằng chứng cần lưu |
| --- | --- |
| Xóa dữ liệu trang. Mở `/spatial-review`, chọn The Stillwater rồi **Mô hình 3D**. Lặp lại cho A0302 sau một lần xóa dữ liệu riêng. | Ảnh lúc hiển thị mô hình, tier tự chọn, số byte tải và thời điểm khung đầu. Ghi “không đo được” nếu trình duyệt thiếu công cụ. |
| Chạm một căn trong tháp, rồi một phòng trên dollhouse. Xoay một ngón, thu phóng hai ngón, đổi góc máy và đặt lại. | Video nhìn thấy cả mô hình và thông tin căn/phòng thay đổi. Kiểm tra cử chỉ cuộn trang ngoài canvas. |
| Chọn **30 giây → Đo hiệu năng xoay**. Thử ba lượt cho mỗi cảnh ở tier tự động. Lặp lại một lượt sau năm phút di chuyển trong showroom. | Ghi FPS, p95 và số khung do ứng dụng báo cho từng lượt. Ghi nhận nóng máy, tụt sáng, khựng khi đổi góc và sự thay đổi giữa lượt đầu/cuối. |
| Đóng mô hình, mở lại, rồi chuyển The Stillwater ↔ A0302 mười lần. Chuyển sang ứng dụng khác trong một phút rồi quay lại. | Ghi lần tải nóng, lựa chọn cuối, khung hình đen nếu có và khả năng phục hồi từ nút **Thử lại** hoặc **Ảnh Cycles**. |
| Mở ảnh, mặt bằng, tour 360° rồi chạm hotspot sang phòng khác. Xoay thiết bị ngang và dọc ở mỗi chế độ. | Ảnh nhãn phòng, vị trí điều khiển, cuộn ngang ngoài ý muốn, panel bị che bởi thanh Safari hoặc bàn phím. |
| Bật **Giảm chuyển động** của hệ điều hành rồi đặt lại góc máy. Bật TalkBack hoặc VoiceOver và dùng thao tác vuốt để vào từng điều khiển, chọn căn/phòng bằng danh sách, đổi giữa ảnh và mô hình, thoát toàn màn hình. | Ghi thứ tự focus, tên nút, trạng thái lựa chọn được đọc, thao tác nào cần người nhìn màn hình. |
| Nếu có bàn phím, dùng Tab, Shift+Tab, Enter và các phím mũi tên. Nếu có máy Mac, ghi timeline qua Safari Web Inspector; Android có thể dùng Remote Devices trong Chrome DevTools. | Video hoặc trace kèm tên thiết bị. Ghi riêng mọi phép đo bị ảnh hưởng khi mở trình ghi hiệu năng. |

Mỗi bản ghi cần có thiết bị, cảnh, tier, trạng thái cache, thao tác, kết quả quan sát và tệp đính kèm. Điều kiện nghiệm thu gồm chọn đúng căn/phòng, quay lại được sau khi chuyển ứng dụng, dùng được danh sách thay thế bằng trình đọc màn hình và có số đo xoay thực trên cả hai nền tảng. Chủ dự án ghi kết luận sau khi xem kết quả từng thiết bị.
