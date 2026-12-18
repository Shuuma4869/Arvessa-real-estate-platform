# Bốn mẫu căn hộ và bản vẽ nội thất

A0101, A0102, A0103 và A0104 lần lượt đại diện cho căn một phòng ngủ, hai phòng ngủ mở, hai phòng ngủ có vách bếp và ba phòng ngủ có hiên sâu. Các mẫu phục vụ 83 căn theo dữ liệu loại căn, hướng, tầm nhìn, số phòng và diện tích. A0302 giữ cảnh riêng. Bảng kiểm tra ghi nhận 84 trang căn, năm kiểu cảnh, URL thực tải của từng kiểu và tám lần chuyển qua cửa trong tour A0302. [Danh mục kiểm tra](evidence/residences/residence-coverage.json)

## Từ bản vẽ đến cảnh 3D

Ở c182217, bản vẽ có cửa kính phòng ngủ song mặt tường trong tour bịt kín. Bản mới tạo ô lấy sáng cao, hai bên má cửa, khung đồng và bậu đá. Tại sảnh, tường có khoảng mở đi vào căn. Trong phòng khách, cánh trượt xếp sang một bên mở lối ra loggia. Đầu giường dùng các tấm gỗ có mạch ghép. Rèm có nếp vải, đèn đọc có thân đá và chao xếp nếp. Bếp có khoang lò, chậu âm, vòi, mặt bếp và tủ kính có kệ. Bản vẽ thể hiện đường mở, phân biệt tường cắt với kính, có chú giải và tách phần diện tích khỏi tên phòng tắm.

Mô hình và camera panorama đọc chung bố trí. Tour lấy ánh sáng môi trường từ HDRI Kloofendal của Poly Haven. Khung nhìn ra phía cửa sử dụng tán cây dựng từ bản quét CC0. So với REF-03, sơ đồ ở 390 px vẫn cần phóng lớn để đọc các ô nhỏ. So với REF-05, vật liệu bộ bếp, gỗ và vải đã rõ hơn, nhưng các mảng trần và tường trong panorama WebGL còn khá đều, bóng chưa có độ chuyển của ánh sáng gián tiếp trong Cycles. Các căn concept dùng chung bộ đồ rời. [A0101](evidence/residences/A0101-comparison.webp) · [A0102](evidence/residences/A0102-comparison.webp) · [A0103](evidence/residences/A0103-comparison.webp) · [A0104](evidence/residences/A0104-comparison.webp)

## Tài sản và cách dựng lại

Bảy cụm GLB mới nặng tổng cộng 1.626.640 byte. Nguồn là bản Blender đóng gói A0302-db06c2edb5da.blend với SHA-256 của tệp đóng gói bắt đầu bằng b3d05e5a. Quy trình xuất giữ mô hình và tỷ lệ của từng cụm, rồi đặt theo phòng của mỗi mẫu. Phần vật liệu có nguồn Poly Haven CC0. Kiến trúc và đồ đóng theo cảnh do ARVESSA dựng. Sofa GlamVelvetSofa giữ giấy phép CC BY 4.0 của Eric Chadwick và Wayfair. Hồ sơ nguồn và giấy phép của các tài sản dùng chung đã được ghi theo từng tác giả. [Manifest cụm GLB](../../design/spatial/concept-fittings.json) · [Nguồn ghế, vật liệu, HDRI và cây](../../apps/web/public/spatial-flagships/CREDITS.md)

Từ thư mục gốc, mở bản Blender đóng gói bằng Blender 4.5.9 LTS với tham số `-b <scene> -P design/spatial/export-concept-fittings.py`. Chạy `node design/spatial/publish-concept-light.mjs` để tạo bộ GLB cho khung hình hẹp. Bộ này giữ hình học, nén buffer bằng meshopt và giảm kích thước texture còn tối đa 256 px. Chạy `node apps/web/scripts/render-tours.mjs` để xuất bốn góc mỗi mẫu và bốn góc của tuyến ba phòng ngủ mở cũ. Hai mươi bản 4.096 × 2.048 chiếm 10.323.786 byte. Lớp xem trước 1.536 × 768 chiếm 1.345.338 byte. PNG trung gian được lưu trong .agent-work. [Checksum panorama](../../assets/residence-tours/catalog.json) · [Checksum GLB nhẹ](../../design/spatial/concept-light.json)

## Kiểm tra trong trình duyệt

Căn mẫu mở qua trang khách hàng ở cổng 3079, với Chromium 159.0.8154.6 và kích thước 1440 × 960 hoặc 390 × 844. Mỗi lượt có browser context mới, đợi tất cả vật dụng tải xong rồi chọn phòng ngủ và bếp. Tổng byte dưới đây tính các tệp GLB khác nhau đã được trình duyệt yêu cầu. Chưa gồm JavaScript, HDRI và các texture WebP tải rời.

| Căn mẫu | GLB chi tiết | GLB nhẹ | Draw call desktop | Draw call viewport 390 px |
| --- | ---: | ---: | ---: | ---: |
| A0101 | 5.682.776 | 3.145.772 | 249 | 249 |
| A0102 | 6.475.372 | 3.469.292 | 316 | 310 |
| A0103 | 6.475.372 | 3.469.292 | 316 | 302 |
| A0104 | 6.475.372 | 3.469.292 | 357 | 317 |

Dùng `node apps/web/scripts/check-concept-scenes.mjs` sau khi chạy bản production. Trình kiểm tra xác nhận bộ GLB theo viewport, bảy cụm đồ, tám lượt chuyển phòng ngủ–bếp, 32 ảnh thật và lỗi JavaScript. Số draw call là kết quả tại khung hình được chụp. Cần thêm phép đo khi xoay lâu trên điện thoại thật để đánh giá tác động của các cụm vật liệu nhiều chi tiết. [Số đo và URL GLB](evidence/residences/concept-tiers.json)
