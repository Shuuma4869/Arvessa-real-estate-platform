# The Stillwater · Estuary Court

Hai tòa nhà sáu tầng nhìn xuống hồ cảnh quan. Bản nâng cấp giữ đủ 48 căn của Water Garden. Mái lam gỗ nối hai sảnh với bờ hồ. Giàn gỗ uốn trên sân thượng tạo bóng đổ theo nhịp khác với các ban công ngang. Bốn cụm đá và sáu cây thân chạc tạo điểm nhấn cho khu vườn.

## Nguồn dựng và ảnh

Blender 4.5.9 LTS đã mở lại bản nguồn lưu cục bộ `.agent-work/premium-93329f9/sources/Stillwater-9649df0f4adf.blend`. Bản đóng gói có 5.335 đối tượng, 74 hình nhúng, dung lượng 401.880.090 byte. SHA-256 của scene dùng để render bắt đầu bằng `9649df0f4adf`. Bản gốc Water Garden có SHA bắt đầu bằng `7fb07ad1c34a`.

Tám ảnh Cycles 1.600 × 1.068 dùng cùng scene, cùng vị trí camera và tiêu cự với bộ đối chiếu trước. Lượt chụp cuối dùng GPU AMD Radeon qua HIP, lấy mẫu thích ứng, khử nhiễu và AgX. Bản ghi từng ảnh có thông số, giây render và SHA-256. Ảnh chạng vạng còn khá tối ở tầng trên. Ảnh từ trên cao làm lộ ranh giới của mô hình cảnh quan ở xa. [Tám phối cảnh](evidence/exterior/stillwater-editorial-plates.webp) · [Đối chiếu trước/sau](evidence/exterior/stillwater-before-after.webp) · [Bản ghi render](evidence/exterior/stillwater-render-log.json) · [Kiểm tra khôi phục](evidence/exterior/restore-Stillwater.json)

## Cây và đá

Hai scan Poly Haven mới sử dụng giấy phép CC0. Kho nguồn lưu URL, tác giả, kích thước và SHA-256 của từng tệp Blender và texture. Cây có albedo, opacity, normal và roughness. Đá có màu bề mặt và vi địa hình từ scan. Khi xem từ xa, mỗi tán cây dùng ba mặt phẳng mang ảnh của chính mẫu cây chụp từ hai phía và trên đỉnh. Lưới gốc phục vụ các phối cảnh offline. Cận cảnh ở góc xiên vẫn thấy giới hạn của tán phẳng. [Tree Small 02](https://polyhaven.com/a/tree_small_02) · [Coast Rocks 03](https://polyhaven.com/a/coast_rocks_03) · [Giấy phép Poly Haven](https://polyhaven.com/license) · [Danh mục tài sản](../../design/spatial/premium-landscape.lock.json)

## Tổng mặt bằng và dung lượng

Bản tổng mặt bằng The Stillwater tải mô hình Light của showroom, lớp chi tiết Estuary Court và 48 tọa độ cửa kính từ scene. Cedar và Horizon dùng mô hình nghiên cứu riêng với tán cây lấy mẫu đa góc. Màu vật liệu, lam che nắng và đường dạo phân biệt hai dự án. Hai mô hình này vẫn mang tính kiến trúc ý tưởng. Quá trình kiểm tra ở 1.440 và 390 px đã chọn C0302, D0302 và B0302 rồi mở Explorer với đúng căn. [Số liệu canvas và ảnh kiểm thử](evidence/district/district-checks.json)

| Tài sản ngoại thất | Byte |
| --- | ---: |
| Stillwater Light GLB nền | 5.999.292 |
| GLB chi tiết Light, gồm texture | 204.524 |
| Tổng hai GLB của Light | 6.203.816 |
| HDRI dùng chung ở showroom | 377.187 |
| 48 tọa độ căn | 9.495 |
| Tổng tài sản mô hình, ánh sáng và vùng chọn cho showroom Light, trước chi phí HTTP | 6.590.498 |
| Lớp chi tiết ở Balanced và High | 843.576 |
| Atlas cây cho cảnh tổng mặt bằng, dùng chung giữa ba dự án | 256.566 |

Lớp Balanced/High giữ mặt cong mịn hơn, vát cạnh dày hơn và atlas tán có độ phân giải cao hơn. Cả hai cấp chi tiết đều có kiểm định glTF không lỗi. Tổng mặt bằng The Stillwater còn phải vẽ khoảng 1,57 triệu tam giác trong góc đã đo. Cây phía xa và khối đô thị xung quanh vẫn ít chi tiết hơn REF-02. Chất lượng mỹ thuật chờ người xem nghiệm thu.

## Tái tạo

1. Chạy `design/spatial/acquire-premium-landscape.py` bằng Python để khôi phục hai bộ scan đã khóa phiên bản.
2. Chạy Blender với `design/spatial/premium-stillwater.py` trên nguồn Water Garden đã xác minh. Bake tán bằng `bake-premium-canopies.py`, sau đó chạy `pack-canopy-atlas.py` bằng Python với Pillow.
3. Chạy Blender với `export-estuary-details.py` cho bản tiêu chuẩn và lần nữa với `-- --light`. Chạy Node với `publish-estuary-details.mjs` và `publish-estuary-details.mjs --light`.
4. Render qua `render-exterior-atelier.py -- final --estuary`, rồi phát hành tám WebP bằng `publish-exterior-atelier.mjs --estuary`.
5. Dùng `capture-district-studies.mjs --premium --plates` để tái chụp ảnh thư viện Cedar/Horizon. Chạy lại với `--premium` để lưu screenshot, lựa chọn căn và số liệu riêng cho ba dự án.
