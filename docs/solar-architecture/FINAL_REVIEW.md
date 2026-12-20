# Bàn giao bản Solar để duyệt
Mốc kiểm tra nghiệp vụ 33d9d12. Bản tiếp theo thêm bối cảnh HDRI ngoài trời cho Stillwater, giữ chế độ sa bàn và chuỗi chọn căn. Có 81 kiểm thử unit/component và 61 kịch bản Chromium đạt, gồm cả đặt chỗ, giải phóng tồn kho, xử lý thanh toán lỗi, duyệt hợp đồng và đối soát Buyer/CRM. Bản Reality kế tiếp chạy trên cổng 3098. Có 88 phép đo chiều rộng tại tám trang và 16 lần chạy axe. [Dữ liệu bố cục và trợ năng](evidence/surfaces/measurements.json).

## Số đo WebGL

Ba lượt xoay liên tục cho từng cấu hình. Máy Windows dùng Ryzen 7 6800H và Chromium 159 trên localhost. Bảng dưới đo ở cổng 3095 trong chế độ sa bàn. Phép thử kéo bằng con trỏ trên bản ngoài trời và sa bàn dùng cổng 3097, gồm thời gian điều phối input của trình duyệt. [Kết quả kéo](evidence/walkthrough/setting-drag.json). Mở nguội có một mẫu cho mỗi cấu hình. Đơn vị MB thập phân.

| Cảnh | Thiết bị và cấp | Model MB | Khung đầu nguội, giây | Khoảng FPS | p95 thời gian khung, trung vị ms |
| --- | --- | ---: | ---: | ---: | ---: |
| Stillwater | desktop / balanced | 26.06 | 3.54 | 59.7–60.0 | 18.2 |
| A0302 | desktop / balanced | 12.78 | 1.94 | 59.6–60.0 | 18.2 |
| Stillwater | mobile-emulation / light | 6.76 | 0.75 | 60.0–60.0 | 17.9 |
| A0302 | mobile-emulation / light | 4.99 | 0.35 | 60.0–60.0 | 17.8 |

[Số đo hiện tại, gồm High và khôi phục WebGL](evidence/realtime/runtime.json) · [Mốc trước Solar](../architectural-excellence/verification.md)

## Mốc cần đối chiếu

Ở giây 0 và 2,5 của clip tham chiếu, người xem chuyển từ mặt đứng vào mặt cắt. Ở giây 5 và 12,5, phòng ngủ và phòng khách trở thành điểm nhìn gần. Ở giây 15 và 17,5, danh sách tầng và góc sảnh đưa người xem trở về tòa nhà. Video ARVESSA ghi thao tác chuyển camera, giữ lựa chọn A0302, mở mô hình căn, vào tour phòng khách và mở biểu mẫu đặt lịch có đúng mã A0302. Video dừng trước thao tác gửi lịch. [Video](evidence/walkthrough/showroom.webm) · [Tọa độ đã đo](evidence/walkthrough/interaction.json).

## Nguồn và nghiệm thu

Hai bản Blender đóng gói nằm trong `assets/spatial-sources/` trên ổ D. [Manifest dung lượng và SHA-256](../../assets/spatial-sources/manifest.json) đi cùng repository. Thông tin Blender, số ảnh đóng gói và cách tái tạo đã ghi trong [hồ sơ ngoại thất](../architectural-excellence/exterior.md) và [hồ sơ nội thất](../architectural-excellence/interior.md).

Ảnh concept thương mại đã phục hồi. Ở mặt đứng, nhịp cây còn lặp và vùng dưới ban công tối vào chạng vạng. Ở nội thất, ánh sáng giữa dollhouse WebGL và panorama Cycles còn chênh. Chưa kiểm chứng trải nghiệm nhiệt, pin và thao tác đa điểm trên điện thoại thật. Chủ dự án duyệt riêng ba hạng mục trong [phòng duyệt](review.html). [Bảng nghiệm thu](ACCEPTANCE_MATRIX.md) · [Giới hạn](KNOWN_LIMITATIONS.md).
