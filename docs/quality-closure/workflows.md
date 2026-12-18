# Kiểm tra nghiệp vụ trên bản production

Các thao tác bên dưới dùng dữ liệu demo trong trình duyệt. Hai cửa sổ cùng thiết bị có thể chia sẻ dữ liệu đã lưu. Phiên đăng nhập theo tab. Đánh giá quyền thao tác ở bộ xử lý lệnh, quyền mở URL và dữ liệu hiển thị là ba phép kiểm riêng.

[270 lần truy cập theo chín vai trò](evidence/workflows/module-permissions.json) · [Bốn thao tác được đọc lại trên giao diện](evidence/workflows/enterprise-workflows.json) · [Sáu khung hình desktop và mobile](evidence/workflows/enterprise-views.json) · [Kết quả từng ca hồi quy](evidence/regression.json)

| Khu vực | Module | Thao tác và dữ liệu để đối chiếu |
|---|---|---|
| Public | Landing, discovery, project, showroom, detail | Chọn dự án bằng kéo hoặc bàn phím, lọc tới danh sách rỗng rồi bỏ lọc, chọn căn từ mặt đứng, mở đúng hồ sơ. Gửi tư vấn và đọc lead ở CRM. |
| Auth | Đăng ký, đăng nhập, đặt lại, OTP | Nhập sai rồi sửa mật khẩu demo và mã OTP. Kiểm tra workspace sau tải lại, hồ sơ và dữ liệu lưu trong trình duyệt. |
| Buyer | Dashboard | Mở lịch hẹn và căn đang quan tâm, đối chiếu agenda với lịch đã tạo. |
| Buyer | Properties | Lưu yêu thích, tải lại, so sánh căn và mở lại trang chi tiết. |
| Buyer | Appointments | Đặt lịch, thử trùng giờ, đổi lịch đã xác nhận rồi sang CRM để xác nhận lại. |
| Buyer | Reservations | Giữ căn, thử giữ trùng, để hết hạn và gửi yêu cầu gia hạn cho quản lý. |
| Buyer | Payments | Mô phỏng thanh toán lỗi, trả lại màn hình để thử lại và đối chiếu số cọc sau xử lý Finance. |
| Buyer | Contracts | Mở hợp đồng liên kết sau cọc, kiểm tra trạng thái sau khi Legal và quản lý xử lý. |
| Buyer | Profile | Sửa hồ sơ, xác nhận tùy chọn lưu qua tải lại và kiểm tra hết phiên. |
| Buyer | Support | Tạo yêu cầu, gửi tin trong hội thoại. Bộ xử lý cho phép mở lại yêu cầu đã giải quyết, bảo toàn nhân viên phụ trách. |
| CRM | Dashboard | Chuyển giao lịch A0302 từ Management. Mở lại dashboard và lịch của sales để kiểm tra hai nơi cùng bỏ lịch đã bàn giao. |
| CRM | Leads | Tạo lead và chuyển đổi thành cơ hội. Đối chiếu lead từ biểu mẫu website. |
| CRM | Customers | Đối chiếu khoản cọc trong Customer 360 với Buyer Payments. |
| CRM | Pipeline | Chuyển giai đoạn, sửa cơ hội và kiểm tra chủ hồ sơ. |
| CRM | Inventory | Đối chiếu tồn căn sau giữ, hết hạn và hoàn cọc. |
| CRM | Appointments | Phê duyệt lịch đã dời, kiểm tra buyer nhận thông báo. Kiểm tra va chạm theo thời gian và người phụ trách. |
| CRM | Reservations | Nhận khách trong danh sách chờ, xử lý yêu cầu gia hạn từ buyer. |
| CRM | Payments | Đối soát cọc chờ, kiểm tra số tiền ở hồ sơ khách. |
| CRM | Contracts | Sửa phiên bản, trình quản lý duyệt rồi ký mô phỏng. |
| CRM | Tasks | Hoàn tất việc từ agenda cá nhân rồi đọc lại hàng tương ứng trong bảng công việc. |
| CRM | Support | Nhận yêu cầu từ buyer, trả lời và đánh dấu đã giải quyết. Buyer thấy đúng phản hồi, mở lại ticket và đọc trạng thái sau tải lại. |
| CRM | Marketing | Tạo chiến dịch, gửi duyệt, chấp thuận tại Management rồi đọc trạng thái trên CRM. |
| CRM | Reports | Chọn Stillwater và kỳ bảy ngày, xuất CSV và kiểm tra đủ 48 dòng cùng mã dự án. |
| CRM | Personal | Xử lý công việc, mở lịch hẹn và kiểm tra phản ánh của thay đổi trên timeline. |
| Management | Dashboard | Mở tổng quan theo quyền và kiểm tra đường dẫn tới dữ liệu giỏ hàng, yêu cầu chờ duyệt của workspace. Đây là màn hình tổng hợp. |
| Management | Teams | Chuyển hồ sơ giữa hai nhân viên, đối chiếu người phụ trách lịch A0302 trên CRM. |
| Management | Approvals | Duyệt, từ chối, gửi lại; kiểm tra thay đổi tương ứng trên cọc, hợp đồng và chiến dịch. |
| Management | Inventory | Thay cấu hình dự án demo, kiểm tra các căn đang giao dịch và số căn trong tồn kho. |
| Management | Finance | Đối soát, điều chỉnh, hoàn cọc và đọc số tiền từ Buyer Payments. |
| Management | Security | Chuyển ma trận 14/8 module. Đọc hàng nhật ký của vai trò quản trị sau khi lưu cấu hình. |
| Management | CMS | Đổi nội dung đã xuất bản rồi quay lại trang chủ để kiểm tra. |
| Management | Settings | Đổi tên tổ chức, tải lại trang và đọc đúng giá trị đã lưu. |

Bộ kiểm tra tuyến đường đọc trực tiếp đủ 30 URL ở mỗi vai trò. Kết quả gồm 118 lượt vào được và 152 lượt bị giới hạn. Các bài thử giao dịch đối chiếu trạng thái bản ghi sau hành động và ở màn hình thứ hai khi quy trình đi qua nhiều bộ phận. Nghiệm thu xác thực máy chủ và thanh toán thật nằm ngoài phạm vi frontend mô phỏng.
