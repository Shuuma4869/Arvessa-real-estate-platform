# Xem bản thử trên máy Windows

Mở [phòng duyệt](review.html) trực tiếp trong trình duyệt. Nhấn ảnh để phóng lớn. Năm nút cuối trang đổi cặp ảnh đối chiếu.

Máy chủ production dùng [127.0.0.1 cổng 3098](http://127.0.0.1:3098/). Nếu đã tắt máy chủ, chạy từ D:/ARVESSA sau khi build bằng lệnh dưới đây.

    npm.cmd --prefix apps/web run start -- --port 3098

1. Xem [trang chủ](http://127.0.0.1:3098/) và [tìm căn](http://127.0.0.1:3098/discover). Kiểm tra hình dự án trước khi mở [tổng mặt bằng](http://127.0.0.1:3098/projects/stillwater#masterplan).
2. Vào [mặt đứng](http://127.0.0.1:3098/showroom?unit=A0302&camera=facade). Đổi A0302 sang A0304, quan sát camera đổi phía. Chọn căn khác trực tiếp trên kính, thử bộ lọc căn trống, đổi sáng và đặt lại góc.
3. Mở [mặt bằng có đồ](http://127.0.0.1:3098/showroom?scene=A0302&view=furnished). Chọn phòng, ẩn diện tích, chuyển sang mô hình và chọn Cận phòng. Chế độ Trong phòng cho phép quay đầu tại điểm đứng. Đổi phòng bằng danh sách.
4. Vào [tour phòng khách](http://127.0.0.1:3098/showroom?scene=A0302&view=tour&room=living), kéo ảnh hoặc dùng phím mũi tên, chọn điểm chuyển phòng. Xem lại [hồ sơ A0302](http://127.0.0.1:3098/properties/A0302) rồi mở biểu mẫu đặt hẹn.

Bộ [nguồn 3D](../../assets/spatial-sources/manifest.json) và [mô hình web](../../apps/web/public/spatial-flagships/) dùng hai hệ camera. Mở bản .blend trên ổ D nếu cần kiểm tra vật liệu gốc.
