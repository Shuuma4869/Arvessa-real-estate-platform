# Tiến độ nâng cấp ARVESSA

| Giai đoạn | Bằng chứng hiện có | Phần đang mở |
| --- | --- | --- |
| A0 · Khôi phục | Git bundle chứa toàn bộ lịch sử đến 93329f9. Đã so SHA-256 hai bản sao Blender với tệp nguồn và hồ sơ khôi phục. [Manifest](baseline.json). | Bản lưu nằm trên cùng ổ D. |
| A1 · Thư viện | Đã tải tài sản Poly Haven cho ghế, đèn, vải và cảnh quan. Hai manifest trong design/spatial ghi nguồn và dấu vân tay. | Đối chiếu asset thực dùng trong bản xuất cuối. |
| A2 · A0302 | Nguồn Blender mới và bốn bản render thử đã có trong thư mục interior của bản làm việc. | Chọn góc chụp, kết xuất, kiểm tra GLB, panorama và ánh sáng. |
| A3 · The Stillwater | Cảnh Blender mới có chi tiết mặt đứng và cảnh quan. | Liên kết với masterplan, kiểm tra 48 căn, chi phí tải và render. |
| A4 · Trải nghiệm | Đã tách chẩn đoán khỏi showroom, thêm đường vào A0302, giảm việc vẽ lại khi kéo coverflow. | Kiểm tra trên trình duyệt và so ảnh với bản gốc. |
| A5 · Bộ sưu tập | Đã xuất lại panorama theo các mẫu căn và bổ sung thư viện mô hình. | Kiểm tra độ phủ, hồ sơ Cedar, Horizon và giới hạn từng căn. |
| A6 · Thiết bị | Đã chạy 25 lần chọn coverflow trên baseline. Có script production cho mạng riêng và [hướng dẫn điện thoại](device-lan.md). | Đo lặp trên asset cuối. Thiết bị Android và iPhone thật đang chờ. |
| A7 · Hồi quy | Phần showroom đầu tiên đã qua production build và lint. | Build bản tích hợp, chạy toàn bộ test, cập nhật bằng chứng và CI đúng commit. |

Nguồn làm việc chi tiết nằm tại `.agent-work/premium-93329f9/`. Hai tệp gốc sao lưu nằm trong `sources/`. Xem [chỉ đạo](directive.md) để đối chiếu tiêu chí nghiệm thu.
