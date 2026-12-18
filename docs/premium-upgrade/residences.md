# Căn hộ, mặt bằng và hành trình 360°

Mỗi dòng trong [bảng kiểm tra 84 căn](evidence/residences/residence-coverage.json) ghi dự án, tầng, mã căn, diện tích, số phòng, hình học và URL thực tế trình duyệt đã tải. Căn A0302 có cảnh Blender riêng. Các căn còn lại dùng bố trí minh họa theo mẫu, với diện tích và số phòng của từng căn trong kho.

| Mẫu | Số căn | Căn kiểm tra | Nguồn 3D | Trạm tour |
| --- | ---: | --- | --- | --- |
| Một phòng ngủ | 21 | A0101 | Mặt bằng mở, giường bọc vải xanh | 4 |
| Hai phòng ngủ mở | 20 | A0102 | Phòng khách–bếp liền nhau, hai kiểu giường | 4 |
| Hai phòng ngủ, bếp có vách | 21 | A0103 | Vách và cửa trượt, phòng ngủ chính có giường gỗ khung cao | 4 |
| Ba phòng ngủ, hiên sâu | 21 | A0104 | Ba phòng ngủ và hiên dài có ghế ngoài trời | 4 |
| Stillwater A0302 | 1 | A0302 | Scene riêng, hai phòng ngủ và hai phòng tắm | 8 |

## Nguồn hình học và vật liệu

Hai giường lấy trực tiếp từ cảnh A0302 đã dựng trong Blender. Giường bọc vải giữ chín múi đầu giường, hai cánh, gối và nếp chăn. Giường gỗ dùng khung bốn thanh, mảng mây đan và chăn màu gạch. Hai quy trình [xuất giường](../../design/spatial/export-residence-beds.py) và [xuất bàn, bình](../../design/spatial/export-residence-library.py) giữ vật liệu và tối ưu bằng glTF Transform. Sofa, ghế ăn, ghế bành và cây chậu tiếp tục dùng chung theo thư viện của dự án.

| GLB thêm vào | Byte | Tam giác | Ảnh texture đóng gói | Nguồn |
| --- | ---: | ---: | ---: | --- |
| fern-bed | 495.796 | 18.596 | 2 | ARVESSA, phòng ngủ chính A0302 |
| walnut-bed | 792.596 | 32.557 | 4 | ARVESSA, phòng ngủ phụ A0302 |
| modern_coffee_table_01 | 80.516 | 2.026 | 3 | Poly Haven, CC0 |
| antique_ceramic_vase_01 | 138.860 | 5.348 | 3 | Poly Haven, CC0 |

Các số trên đọc từ buffer và accessor của GLB giao cho trình duyệt. URL tác giả, phiên bản nguồn, tệp và SHA-256 nằm trong [hồ sơ tài sản](../../design/spatial/assets.lock.json).

## Góc chụp và tải ảnh

Mặt bằng, nội thất Three.js và vị trí đứng trong panorama của mỗi mẫu dùng chung tọa độ. Camera phòng ngủ đứng sát chân giường để nhìn rõ đầu giường. Phòng khách nhìn chéo về chỗ ngồi. Mỗi mẫu có bốn trạm, gồm phòng khách, bếp, phòng ngủ chính và loggia hoặc hiên.

[Quy trình kết xuất](../../apps/web/scripts/render-tours.mjs) lấy sáu mặt cubemap cạnh 2.048 px, chuyển thành WebP cầu 4.096 × 2.048 và tạo lớp tải đầu 1.536 × 768. Đã xuất 16 ảnh theo bốn mẫu đang dùng và 4 ảnh cho tuyến ba phòng ngủ mở tương thích ngược. Tổng lớp xem trước là 1.339.276 byte. Tổng ảnh đầy đủ là 10.187.994 byte. [Danh mục góc máy và checksum](../../assets/residence-tours/catalog.json)

Tour dùng một WebGL context xuyên suốt việc đổi phòng. Texture cũ vẫn hiển thị trong lúc tải ảnh mới. Chuyển cảnh 320 ms tôn trọng cài đặt giảm chuyển động. Khi phóng to hoặc vào toàn màn hình, trình xem ưu tiên ảnh chi tiết nếu GPU hỗ trợ. Với A0302, danh sách phòng đã có bản Cycles 4K được đọc riêng từ [manifest phát hành](../../apps/web/public/spatial-flagships/tour/hires/rooms.json).

## Nghiệm thu

Trên bản production cổng 3064, panorama phòng khách A0302 và A0103 thực sự tải texture rộng 4.096 px khi mở toàn màn hình và thu góc nhìn còn 48°. Bếp A0302 tiếp tục dùng bản Cycles 2.048 px. Ở viewport 390 × 844, sơ đồ thu nhỏ nằm trọn trong màn hình. Chromium đã mở đủ 84 trang căn hộ, kiểm tra số phòng, trạng thái tour và điều hướng qua cửa từ cả tám trạm của A0302. Các mẫu A0101, A0102, A0103, A0104 ghi nhận tương ứng 94, 112, 112, 130 draw call ở lần chụp mô hình đã tải đủ nội thất. [Kết quả thao tác và fullscreen](evidence/residences/archetype-interactions.json)

So ảnh trước và sau ở [mặt bằng cũ](../quality-closure/evidence/spatial/floorplan-1440.jpg), [mặt bằng mới](evidence/residences/a0302-sheet-desktop.jpg), [tour cũ](../quality-closure/evidence/spatial/tour-1440.jpg), [tour toàn màn hình trên desktop](evidence/residences/a0302-fullscreen-zoom.jpg) và [tour dọc 390 × 844](evidence/residences/a0302-fullscreen-mobile.jpg). Các hình của [căn một phòng ngủ](evidence/residences/one-bedroom-bedroom.jpg) và [căn bếp có vách](evidence/residences/two-bedroom-gallery-bedroom.jpg) cho thấy hai kiểu đầu giường, chăn và cách đặt camera.

Các đường nét giường, cửa, bàn, kích thước và tỷ lệ trên mặt bằng hỗ trợ đọc bố trí theo REF-03. So với REF-05, phòng khách concept còn có mảng tường lớn ít chi tiết, thiếu cảnh quan ngoài cửa và ánh sáng gián tiếp của render ngoại tuyến. Các góc WebGL vẫn phân biệt được với phối cảnh chụp thật. Cần kiểm duyệt mỹ thuật riêng cho chất liệu, ánh sáng và chi tiết khu bếp. Kiểm thử dọc dùng viewport trình duyệt desktop, chưa thay thế thử trực tiếp trên điện thoại.
