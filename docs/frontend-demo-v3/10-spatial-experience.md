# 10 · Từ sa bàn đến phòng

Mở /projects/stillwater#masterplan, lọc tháp A và tầng 3. Chọn A0302. Mở mô hình tổng thể, đổi góc Bắc, đặt lại, theo liên kết xem căn trên sa bàn. Trong /showroom?view=model&unit=A0302 chọn Bước vào căn A0302. Chọn ghim, mở phòng, trở về mô hình rồi sa bàn.

- Hình chờ giúp chọn tồn kho trước khi khởi tạo WebGL. Cảnh thật dùng Three.js, bộ chọn hình học và dữ liệu dự án. Ghim được chiếu theo camera. Nút phòng ngoài canvas dùng được khi khó chọn điểm nhỏ.
- /properties/A0302#residence nối bản vẽ, mô hình và tour. A0302 là căn hai phòng ngủ, 107 m², tầng 3 tháp A. Giá, hướng, trạng thái và việc đặt lịch đi theo hồ sơ demo. Diện tích minh họa từng vùng không có giá trị đo đạc.
- Ảnh 360° theo phòng là ảnh cầu có thể đổi hướng nhìn. Chế độ mô hình xoay, thu phóng, chọn không gian độc lập. Khi mất WebGL dùng sơ đồ hoặc ảnh. Bản SVG để xem, không dùng thi công.
- Ba lớp cần duyệt riêng gồm ảnh giới thiệu, sa bàn tương tác, nội thất và tour. Không mở rộng sang dự án khác khi hai cảnh mẫu còn chờ duyệt.

## Hai đường dẫn trình diễn

- [Toàn khu](http://127.0.0.1:3317/projects/stillwater?view=district#masterplan) mở trực tiếp sa bàn. Ở màn hình rộng, bảng kính bên trái có bộ lọc, số căn và thẻ SVG thu nhỏ theo bố cục từng loại. Ở màn hẹp, bảng cuộn bên dưới. Chọn tầng 3 và A0302 để vào trình diễn.
- [Trình diễn](http://127.0.0.1:3317/showroom?view=cinema) hỗ trợ hai chiều giữa tháp A và căn. Chọn chế độ ngày để xem nền sáng, chạng vạng để kiểm đèn. Sơ đồ nhỏ trên desktop trỏ về phòng đang chọn trong hồ sơ. Tham khảo [chi tiết chuyển động](09-motion-design.md).
