# 09 · Camera, thời gian và quyền điều khiển

- Ảnh đầu trang đổi theo mục, nút tiến lùi và bàn phím. Giữ vùng chữ ổn định trên điện thoại. Coverflow tách thao tác kéo khỏi mở thẻ.
- [sectionFlight](../../apps/web/src/features/spatial/flagship-flight.ts) dùng tọa độ điểm chọn trên tháp. Trong 0–790 ms, đưa đích đến ô căn bằng smootherstep, quay theo cung ngắn. Từ 690 đến 1290 ms, mặt phẳng đi qua tầng. Từ 680 đến 1470 ms, nâng góc nhìn và nghiêng xuống. Bù khoảng cách ở khung hẹp.
- Tại điểm cắt đổi từ hệ tọa độ công trình sang hệ tọa độ căn. Quỹ đạo trước đó được nhớ riêng cho mỗi GLB. Kéo tay ngắt nội suy thông thường. Chọn phòng rồi mở tour, quay lại theo từng mức.
- Giảm chuyển động của hệ điều hành hoặc tùy chọn ứng dụng bỏ đoạn bay. Với rasterizer phần mềm, chuyển góc tổng mặt bằng trực tiếp. Không buộc chờ phim.
- Trong trình xem tiêu chuẩn, cắt mặt đứng rồi đổi cảnh. Chế độ trình diễn có đường bay riêng ở dưới.

## Trình diễn trực tiếp

Mở /showroom?view=cinema, chọn Tự trình diễn hoặc Vào A0302. Đoạn bay 1.470 ms ở trên thuộc trình xem tiêu chuẩn và đường dự phòng. Trong trình diễn có tăng tốc đồ họa, hai mặt phẳng cắt theo phương ngang và trục giữa sân tách phần phía trên của tháp A ra khỏi lưới chung. Tháp B giữ nguyên. Bản sao chỉ tách vật liệu cần cắt, dùng chung hình học và texture. Sau khi tải căn, mô hình được đặt tại ô mặt đứng đã chọn.

Từ 0 đến 1.150 ms, đưa tâm tới cửa kính. Từ 400 đến 1.450 ms, nâng phần tháp trên. Từ 830 đến 2.170 ms, nghiêng dần sang góc cắt lớp, hạ độ sáng môi trường xung quanh. Giới hạn mỗi bước tiến 42 ms để giữ các khung quan trọng khi GPU chuẩn bị chương trình. Đó là thời gian hoạt cảnh, thời gian thực còn phụ thuộc tải và giải mã. Khi rời căn, chạy ngược đường bay trong 1.580 ms.

Thứ tự tự chạy là phòng khách, phòng ngủ 1, bếp và logia. Chờ ảnh cầu sẵn sàng mới tính thời gian nhìn. Giữ góc giữa hai lượt. Sau phòng cuối, đưa mô hình về đúng góc trước khi hạ tháp. Kéo hoặc thay ánh sáng để tự điều khiển. Escape đóng tour. Khi giảm chuyển động, ẩn chế độ tự chạy, vẫn cho xem phòng. Ba mốc ánh sáng chỉ áp dụng cho WebGL.

Khác biệt còn lại gồm cảnh rời tại điểm chuyển GLB, ảnh cầu tĩnh tại mỗi trạm, sàn chưa hoàn thiện ngoài căn và độ trễ khi nạp hai cảnh. Không có đoạn phim trong app giả lập thao tác này.
