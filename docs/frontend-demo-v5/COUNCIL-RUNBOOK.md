# ARVESSA · Hướng dẫn trình diễn 12 phút

**Dùng dữ liệu giả trong cửa sổ riêng tư.** Mở [bản chạy cục bộ](http://127.0.0.1:3346/showroom?view=cinema) và [đăng nhập demo](http://127.0.0.1:3346/sign-in). Để chạy lại trên Windows khi máy chủ đã dừng, dùng PowerShell tại thư mục dự án.

```powershell
Set-Location D:\ARVESSA\apps\web
npm.cmd ci
$env:NEXT_PUBLIC_ARVESSA_V5="1"
npm.cmd run build
npm.cmd run start -- --port 3346
```

Nếu cổng đang phục vụ bản demo, dùng ngay URL trên. Tránh build vào cùng thư mục khi đang trình bày. Khi cần thử cờ tắt, đặt biến thành `0` **trước build** và dùng cổng khác. Muốn đối chiếu chính xác V4 phải dùng mã tại 2896194. Cờ chưa đảo ngược mọi chỉnh sửa giao diện.

## Dữ liệu và tài khoản

Chọn vai trò tại màn hình đăng nhập, không nhập mật khẩu thật. Buyer dùng `buyer-demo`. Nhân viên có ID `staff-<vai trò>` với sales, leader, manager, legal, finance, support, admin hoặc platform. Bảng nghiệp vụ của Sales, Legal và Finance có nút đổi nhân viên. Kiểm tra ID thứ hai kết thúc bằng `-2` khi cần tách người lập với người duyệt.

Khởi đầu bằng dữ liệu tự tạo trong phiên mới. Admin mở **Tình huống trình diễn**, chọn mẫu và xác nhận. Nạp mẫu thay dữ liệu demo chung của mọi thẻ cùng origin, làm mất tiến độ trước đó. Không dùng trong phiên cần giữ. **Trở về dữ liệu ban đầu** nạp seed sạch. Đây là các điểm khởi đầu riêng. Không nạp mẫu trong lúc cần đối chiếu cùng một hồ sơ giữa hai vai. Ngày giờ theo máy, lịch mẫu visit-1 lúc 09:00 ngày kế tiếp. Chưa có thanh điều khiển thời gian giả lập hay tính năng hoàn tác sau reset.

## Hai cách xem căn A0302

Tại [căn mẫu](http://127.0.0.1:3346/showroom?view=cinema&unit=A0302), chọn **Mở mặt bằng 3D**. Bấm **Đi bộ**, kéo để xoay, bấm lên sàn trống hoặc dùng hai nút bước ngắn. Khi khung hình có focus, dùng W/A/S/D. Đổi điểm đứng bằng danh sách nếu gặp cửa đóng. Escape trở về mô hình. Để mở ảnh cầu, chọn phòng từ danh sách khi đã về mô hình. Sơ đồ trong ảnh cầu là sơ đồ điều hướng giản lược. Tám số chỉ tám vị trí quan sát. Độ xoay là góc tương đối.

Mô hình có ánh sáng thay đổi. Khung ngoài cửa sổ là minh họa. Ảnh cầu ban ngày cố định, không có chuyển động tịnh tiến. Dùng **Vào phòng khách** để mở trực tiếp. Đường này chưa có chuyển tiếp qua kính. Đóng bằng nút quay về hoặc Escape.

## Trình tự do người trình bày điều khiển

| Phút | Thao tác | Dấu hiệu để kiểm tra |
|---|---|---|
| 0–3 | Mở [sa bàn](http://127.0.0.1:3346/projects/stillwater?view=district&tower=A&floor=3#masterplan). Chọn Tây Bắc, giá tối đa 10 tỷ, A0302, Mặt đứng, Vào A0302. Xoay, bật tiếng, xem bếp rồi chọn **Sơ đồ → 06** để tới phòng khách. Đóng và đổi ánh sáng. Về tháp và chọn B0402. | Đúng căn, đúng tháp, không tự chạy và không cấp căn B nội thất của A. Nếu máy yếu dùng danh sách, bản vẽ và ảnh cầu. |
| 3–5 | Quay lại A0302, từ phòng đặt lịch. Chọn giờ khác lịch mẫu. Gửi hai lần, mở lịch của tôi. Chuyển Sales xác nhận, trở về Buyer, kiểm tra Manager. | Cùng mã lịch, giờ, trạng thái và phiên bản. Dùng giờ đã có để kiểm tra xung đột. |
| 5–7 | Sales ghi nhận buổi xem, hoàn thành và lập báo giá. Buyer chấp thuận rồi giữ căn. Yêu cầu gia hạn. Leader xem quyết định. | Kiểm giá trước khi giữ, không cho người lập tự duyệt. Thời hạn tăng 10 phút nếu duyệt đúng hạn. Chưa xác minh toàn chuỗi này bằng một lần chạy. |
| 7–9 | Mở phiên mẫu độc lập. Nạp **Thiếu hồ sơ** và thử cọc. Legal khôi phục mẫu. Nạp **Lệch 1 triệu đồng**, Finance mở /crm/payments. Nạp **Chờ duyệt hoàn**, Finance duyệt rồi mở thanh toán. | Với khoản lệch, xác nhận bị khóa. Sau duyệt hoàn, căn chỉ giải phóng khi xác nhận kết quả. Mỗi lần nạp mẫu là một hồ sơ riêng. |
| 9–10 | Nạp **Phiếu hỗ trợ A0302**, vào Support và phản hồi. Kiểm tra ở Buyer. | Phiếu lỗi tay nắm cửa. Chưa có hồ sơ bàn giao đầy đủ hoặc quy trình bảo hành đã xác minh. |
| 10–12 | Manager tra mã lịch. Platform thử /crm/customers và xin hỗ trợ. Admin cấp quyền 15 phút rồi thu hồi. | Platform bị hạn chế. Quyền hỗ trợ chỉ hiển thị tình trạng kỹ thuật. Chưa có hệ quản trị nhiều tổ chức. |

[Phạm vi kiểm chứng](REVIEW.md) · [Quy tắc giao dịch](WORKFLOWS.md) · [Kết quả đo](PERFORMANCE.md)
