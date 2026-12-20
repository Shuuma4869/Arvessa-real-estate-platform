# 12 · Khảo sát Higgsfield ngày 21/12/2026

PROPOSED · Sản xuất phim bên ngoài ứng dụng, duyệt file rồi phục vụ bản tối ưu từ web. Chưa đăng nhập dịch vụ, chưa đưa dữ liệu đi, chưa gọi API tạo video hay sử dụng credits.

- [Cinema Studio 4.0](https://higgsfield.ai/blog/cinema-studio-4-0-complete-guide) cho phép dùng tham chiếu hình ảnh, chuyển động camera và cấu hình quang học. Thử một góc máy mỗi lần, ưu tiên dolly chậm hoặc trượt ngang, giữ độ sâu nét. Tùy màn hình sản xuất có thể dùng Modern, Clean Sharp và f/11. Kiểm tra lại tính khả dụng trong tài khoản trước khi chạy.
- [Kling 4.5](https://higgsfield.ai/blog/kling-4-5-on-higgsfield) có chế độ Frames với khung đầu và cuối tùy chọn. Nếu cần khóa điểm dừng, xuất hai khung cùng camera từ Blender. Dùng bản nháp để loại chuyển động sai. Không nội suy hai ảnh khác công trình hoặc đổi tầng.
- [Danh mục API](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api) có nhiều họ model như Kling, Seedance, Wan, MiniMax, PixVerse, LTX và Grok. Xác nhận schema, giới hạn và giá riêng từng model. Khi có nhu cầu tự động hóa, chỉ dùng SDK Python, TypeScript hoặc REST từ môi trường sản xuất bảo mật. Giữ khóa ngoài frontend. Chưa triển khai tích hợp mạng.
- HISTORICAL · [Bảng web tháng 10/2026](https://higgsfield.ai/blog/cinema-studio-4-0-complete-guide) cho 10 giây 16:9 có âm thanh nêu 30 / 70 / 160 credits ở 480p / 720p / 1080p. Một lượt mười cảnh 1080p tương ứng 1.600 credits theo bảng cũ, chưa gồm lần làm lại. Giá hiện tại, gói, giá API và số dư UNKNOWN. Yêu cầu duyệt báo giá trên màn hình trước khi tạo.
- [Hướng dẫn quyền đầu ra](https://higgsfield.ai/creator-hub/help-center/account/who-owns-my-generations-and-can-i-use-them-commercially) và [điều khoản](https://higgsfield.ai/terms-of-use-agreement) cần đối chiếu tại thời điểm sản xuất, đặc biệt mục 4.4, quyền đối với đầu vào, gói có watermark và điều kiện từng model. Không suy ra quyền chuyển giao từ việc có file local.

BLOCKED · Chờ duyệt quyền gửi từng nguồn và trần chi phí. Giữ lại poster nếu sai phối cảnh, biến dạng nội thất, phát sinh cửa, rung đường thẳng hoặc sai ánh sáng.

VERIFIED · Tra cứu chỉ đọc bằng models_search của kết nối Higgsfield trả về Cinema Studio Video 3.0 (cinematic_studio_3_0). Không suy ra khả năng chạy 4.0 qua kết nối đó. Không gửi file hoặc tạo tác vụ sản xuất.
