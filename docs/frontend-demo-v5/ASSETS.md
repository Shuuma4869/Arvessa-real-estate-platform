# Cảnh thực và nguồn tài sản

Các tệp dẫn xuất nằm trong [thư mục phát hành](../../apps/web/public/spatial-flagships/). Đối chiếu [nguồn và điều khoản theo tài sản](../../apps/web/public/spatial-flagships/CREDITS.md) và [manifest](../../assets/spatial-sources/manifest.json). Hai nguồn lớn của Stillwater và A0302 đã đối chiếu SHA, kích thước 331.349.066 và 402.110.835 byte. Lưu nguồn ngoài gói web theo manifest. Cần kiểm quyền phân phối lại trước khi xuất bản. Không đưa video hoặc hình mẫu của bên khác vào sản phẩm hay bộ chứng cứ.

## Tòa nhà

Hai tháp, sáu tầng, bốn căn mỗi tầng. Cảnh dùng GLB, bản đồ vật liệu, ánh sáng môi trường, lớp sân và [đường chân trời](../../apps/web/src/features/spatial/estuary-horizon.ts). Phần nền xa là diễn họa. Đừng dùng để suy luận tầm nhìn thực, cự ly hay hướng Bắc.

[Trình dựng](../../apps/web/src/features/spatial/flagship-canvas.tsx) cắt phần tháp A theo mặt phẳng và giữ tháp B. [Camera](../../apps/web/src/features/spatial/flagship-flight.ts) chuyển theo thao tác. Tọa độ Blender sang Three.js theo X, Z, −Y. Gốc căn đặt tại tâm ô kính cộng (−5,12, −1,42, −10,44) m. Kiểm sai số phép chiếu chỉ chứng minh khớp camera tại ba điểm. Cần bản vẽ triển khai để đối chiếu chính xác cửa, tường chịu lực và kết cấu sàn. Chế độ dựng phần mềm không có phần nâng khối phía trên.

## A0302

Căn mẫu 107 m², hai phòng ngủ, tám điểm quan sát. Không tự thêm đảo bếp, lô gia hay gán nội thất cho B0402. [Nguồn dựng hai góc mới](../../design/spatial/rooms-v5.py) dùng Blender 5.3, Cycles CPU 10 luồng, AgX, exposure +0,55, 4.096 × 2.048, tối đa 32 mẫu, adaptive 0,028, khử nhiễu, 9 lần nảy, transmission 6.

| Góc | Camera Blender (m) | Giây dựng | Byte ảnh cầu |
|---|---|---:|---:|
| Bếp | 6,21 / −7,83 / 1,51 | 404,268 | 1.106.318 |
| Phòng ngủ chính | 3,18 / −3,24 / 1,45 | 571,255 | 502.986 |

Sáu điểm khác kế thừa V4. Đây là ảnh cầu ngoại tuyến đặt trong trình xem xoay được. Không có thị sai khi đi ngang. Đổi sáng áp dụng cho mô hình, ảnh cầu chỉ có ánh sáng đã dựng. Âm môi trường tổng hợp bằng Web Audio sau lựa chọn của người dùng. Không thu micro. Chưa có thư viện âm không gian đo tại phòng.

Cần bổ sung mô hình có mặt cắt trần và sàn khép kín từng căn, nội thất liền với mặt dựng, dữ liệu khảo sát bờ sông, ánh sáng môi trường theo giờ, cây nhiều mức chi tiết, vị trí nối kính có tiêu cự chuẩn và âm thanh từng vùng có quyền sử dụng. Giữ riêng ảnh thương mại đã có.

## Ánh sáng và vùng đi lại V5

- [Lọc bầu trời HDR](../../design/spatial/prepare-sky-probes.mjs) từ hai nguồn Poly Haven CC0 ở CREDITS. Tại thư mục gốc chạy `node design/spatial/prepare-sky-probes.mjs` sau khi có hai bản 2K trong `.agent-work/photoreal/library/<id>/environment.hdr`. Belfast Sunset Pure Sky ở 512 và 1024 px ngang, lần lượt 524.337 và 2.097.202 byte. Kloofendal 48d Partly Cloudy Pure Sky 1024 px, 2.097.202 byte. Đổi theo lựa chọn ánh sáng. Không tải tất cả khi vừa mở. Phản xạ kính và nước ở mức cân bằng lấy hướng từ cùng ảnh HDR, môi trường khuếch tán vẫn dùng Spruit Sunrise. Mức cao giữ truyền sáng vật lý. Nguồn bị chặn có nền thay thế.
- [Trích xuất](../../design/spatial/export-visibility.mjs) hình học GLB mức cân bằng rồi [tính che khuất](../../design/spatial/bake-visibility.py) bằng CPU với NumPy và embreex 4.4.0.post1. Chạy hai tệp bằng Node và Python tại gốc sau khi tạo `.agent-work/v5`. Trường RGBA8 lưu hướng che khuất bậc một cùng tỷ lệ bị che. WebGL đọc texture 3D tuyến tính và điều chế ánh sáng gián tiếp. Không phải phép dựng đường đi toàn bộ ánh sáng. Dùng chung cho ba mức nên chi tiết nhỏ và góc cắt có sai lệch.
- Stillwater có 751.269 tam giác được chọn để tính, 128 × 48 × 112 ô, 33.030.144 tia, 515.829 byte nén. A0302 có 813.122 tam giác được chọn, 128 × 40 × 128 ô, 31.457.280 tia, 523.771 byte nén. Mỗi ô 48 tia. Không dùng số tam giác này để suy ra công việc vẽ mỗi khung.
- Chạng vạng dùng vị trí gần nhất trên dải tán sáng 2.700 K và đèn lối vào trong lưới GLB. Tháp B lùi 1,5 m. Tính gần đúng suy hao theo khoảng cách và hướng mặt, có độ sáng khác nhau giữa các nhịp. Đây là diễn họa kiến trúc, không phải dữ liệu sử dụng từng căn hoặc mô phỏng quang học đã hiệu chuẩn.
- [Lưới di chuyển](../../design/spatial/bake-walk-grid.mjs) trích từ GLB cân bằng và A0302-shell bằng Node. Bước 5 cm, dải kiểm tra cao 0,115–1,85 m, biên đệm bốn ô. Có 13.481 ô đứng được, camera phòng khách và bếp cao 1,55 m. [Bộ điều khiển](../../apps/web/src/features/spatial/walk-controls.ts) kiểm tra đoạn đi và các góc ô. Tốc độ mục tiêu 1,45 m/s, nút chạm mỗi bước 32 cm. Không đi xuyên cửa đóng. Phòng khách, sảnh và bếp có vùng liên thông. Đổi điểm đứng để tới các vùng rời. Khi thay mô hình cần tạo lại lưới và trường che khuất.
