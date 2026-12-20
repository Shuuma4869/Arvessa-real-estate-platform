# 17 · Phiếu đánh giá nội bộ

Thang 100, mục tiêu đề xuất 95. Điểm là nhận xét biên tập theo bằng chứng, không phải chỉ số đo hay nghiệm thu. Xem trực tiếp `.agent-work/v3/compare.html`. Tên ảnh bên dưới chỉ cặp `before/<tên>-1440.jpg` và `after/<tên>-1440.jpg`, có thêm phiên bản 390. Không cộng hạng mục thiếu dữ liệu như thể đạt tối đa.

| Tiêu chí | Gốc | V3 | Ảnh và lý do | Tồn tại và hướng xử lý |
|---|---:|---:|---|---|
| Hình ảnh thương mại /20 | 15 | 17 | home, project, commercial.jpg. Tán cây và mặt hồ liên tục, hai tháp đọc rõ hơn, 22 nguồn nguyên vẹn | Cùng ảnh xuất hiện ở hai điểm vào. Cần góc bổ sung đúng công trình, duyệt crop dọc |
| Kiến trúc /20 | 11 | 13 | showroom, dollhouse, art/orig.png và art/final.png. Mặt cắt rõ hơn, có bóng sàn, vẫn thấy chất mô hình | Cây và khối lân cận đơn giản, kính phẳng, thiếu nếp vải. Cần UV và ánh sáng gián tiếp tốt hơn |
| Chuyển động /15 | NOT EVALUATED | 11 | wide/ARVESSA.mp4, portrait/ARVESSA.mp4 và metrics.log. Nâng tháp A, chuyển phòng và hạ tháp. Không có bản quay cũ cùng điều kiện | Thấy thời gian chuyển GLB, thiếu phim đã duyệt. Duyệt điểm cắt và đo độ trễ |
| Tương tác không gian /15 | 9 | 12 | masterplan, plan, tour, pin-390.jpg. Có chọn theo tháp, tầng, phòng và trở về | Ghim gần nhau trên màn nhỏ. Thử chạm thật và kiểm tra các góc có phòng chồng nhau |
| Thương hiệu và chữ /10 | 7 | 8 | residence, home. Mã căn và CTA tách rõ hơn | Kiểm thêm các dòng phụ nhỏ, dấu Việt và zoom hệ điều hành |
| Nhất quán nghiệp vụ /10 | NOT EVALUATED | 9 | buyer, crm, management và frontend-v3.spec.ts. Theo đúng mã căn và lịch giữa hai vai trò | Thiếu đối chiếu đủ luồng gốc cùng phiên. Cần kiểm tra thủ công bộ dữ liệu sau nhiều lần đổi vai |
| Tốc độ và truy cập /10 | NOT EVALUATED | 6 | home, plan, final-lab, lighthouse.json. Axe tốt trong phạm vi kiểm, Chrome chậm | Cô lập thời gian chờ, đo phần cứng thật và công nghệ hỗ trợ |

**V3 76/100.** Bản gốc không đủ bằng chứng để tính tổng hoặc chênh lệch toàn bộ. Điểm sau dựa trên các phiên V3 đã đo, không cộng điểm cho thay đổi chưa kiểm.

## Ba kết luận riêng

- Ảnh thương mại được giữ, bố cục đầu trang mạnh hơn. Chưa thể xác nhận tính đại diện thực địa.
- Mô hình kiến trúc có tương tác thật. REF-01 vẫn vượt về chất liệu, REF-02 vẫn vượt về địa cảnh và mật độ cây.
- Phòng và panorama điều hướng được. Ảnh offline đọc nội thất rõ hơn WebGL nhưng khác độ sáng và cảm giác vật liệu của REF-05. Chưa đạt độ chi tiết ảnh căn ngày 19/12. Không nâng đánh giá tour theo chất lượng ảnh bìa.

### Cập nhật theo bản quay

Mục chuyển động tăng nhờ quan sát được tầng nâng độc lập, quỹ đạo ngược, chuỗi bốn phòng và khả năng điều khiển lại. Chưa tăng điểm chất liệu. Tách biệt kết quả kiểm thử với đánh giá thị giác.
