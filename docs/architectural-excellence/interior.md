# A0302 · Chambre et Bain

Hai phòng ngủ và hai phòng tắm của căn 107 m² được chỉnh trên bản Blender đã đóng gói ở `c182217`. Bộ ảnh so sánh dùng cùng camera, tiêu cự, kích thước 800 × 550, 24 mẫu, Cycles và AgX. Có thể mở từng ảnh toàn khung trong [bản ghi góc máy](evidence/interior/studies.json).

| Không gian | Điều chỉnh sau khi xem ảnh |
| --- | --- |
| Phòng ngủ chính | Lần thử đầu làm nẹp chăn nổi và để hai góc gối hất lên. Bản sau dựng hai mặt vỏ gối có đường viền, hạ gối tựa vào đầu giường, đặt lớp gấp theo bề mặt chăn và bổ sung tấm phủ jacquard ở chân giường. Rèm Roman có túi luồn thanh ngang, vẫn để lộ cửa lấy sáng. [Ba lần dựng cùng góc](evidence/interior/bedroom-1-study.webp) |
| Phòng tắm chính | Thử nghiệm đầu tạo vệt men quá rõ và đặt bình xà phòng khuất sau chậu. Bản sau giảm biên độ của normal map, điều chỉnh nhám lớp phủ, di chuyển bình và uốn khăn qua thanh đồng trước tủ. Ánh sáng phản xạ trên mảng gạch còn khá đều. [Ảnh so sánh](evidence/interior/bath-1-study.webp) |
| Phòng tắm phụ | Ba cuộn khăn nay có hai đầu để hở vòng cuốn và viền dệt, có thể thấy trong khoảng hở dưới kệ lavabo. Vị trí chậu và diện tích lưu thông được giữ theo cảnh gốc. [Ảnh so sánh](evidence/interior/bath-2-study.webp) |

Ảnh REF-05 phân biệt phòng bằng hướng sáng và đồ đạc dù nhìn toàn căn từ trên cao. Tại A0302, những thay đổi thấy rõ nhất khi xem gần giường và lavabo. Mặt tường phẳng cùng độ đều của gối và mép vải vẫn là điểm cần đối chiếu trong bản demo.

## Tài sản và khôi phục

Bản nguồn mới gồm 1.215 đối tượng và 73 ảnh nhúng. Blender 4.5.9 LTS đã mở lại tệp đóng gói ở `.agent-work/archviz-c182217/interior/sources/A0302-af57d780825e.blend`. Lưu cả tệp này và bản c182217 trên máy sản xuất. [Dung lượng, SHA-256 nguồn và bản lưu](evidence/interior/restore-A0302.json)

ARVESSA dựng chăn, gối, rèm, bàn đầu giường, khăn, vòi bơm và hai bản đồ men gốm. Linen và jacquard dùng ảnh chụp bề mặt Poly Haven đã lưu cùng bản c182217. Danh mục gốc có URL, tác giả, giấy phép và checksum cho từng nguồn, bao gồm sofa GlamVelvet theo CC BY 4.0. [Manifest nội thất](../../design/spatial/premium-interior-assets.lock.json) · [Manifest gốc](../../design/spatial/assets.lock.json) · [Credits đi kèm mô hình web](../../apps/web/public/spatial-flagships/CREDITS.md)

## Dựng và kiểm tra

Từ thư mục gốc, dùng bản Blender và tệp nguồn c182217 ghi trong biên bản khôi phục. Máy dựng cần Python có Pillow, NumPy và các gói Node ở `design/spatial`, `apps/web`.

```powershell
$work = '.agent-work/archviz-c182217/interior'
$blender = '.agent-work/photoreal/tools/blender-4.5.9-windows-x64/blender.exe'
python design/spatial/bake-kiln-glaze.py $work
& $blender -b -t 3 --python-exit-code 1 -P design/spatial/chambre-apartment.py
& ./design/spatial/produce-chambre.ps1 study
& ./design/spatial/produce-chambre.ps1 models
& ./design/spatial/produce-chambre.ps1 photos
& ./design/spatial/produce-chambre.ps1 verify
```

`models` xuất ba GLB sang thư mục staging, kiểm tra Khronos và giới hạn 5 MB cho Light trước khi đưa vào web. `photos` dùng camera đăng ký theo mặt bằng và bổ sung các camera cận cảnh. Khi gọi lại, script kiểm SHA nguồn trong biên bản để bỏ qua ảnh đã hoàn thành.

## Bàn giao cho web

Ba GLB có 60 primitive mỗi bản. Light nặng 4.988.792 byte với 349.662 tam giác, Balanced 12.779.140 byte, High 24.995.152 byte. Cả ba qua kiểm tra Khronos sau giải nén, ghi nhận 0 lỗi và 0 cảnh báo. Bản thử Light ban đầu nặng 5.132.236 byte. Giữ sai số đơn giản hóa 0,002 và giảm tỷ lệ mục tiêu từ 0,28 xuống 0,24 tiết kiệm 143.444 byte. Giảm riêng số bit tọa độ xuống 13 chỉ đưa mô hình về 5.097.448 byte. [Checksum của ba bản](evidence/interior/a0302-models.json) · [Kiểm tra mô hình](../../apps/web/public/spatial-flagships/verification.json)

Chromium 159 chạy trên Radeon qua D3D11. Ba lượt mở mô hình dùng cùng tọa độ camera và đều xoay được bằng chuột. Ảnh chụp của hai bản Light mới khác nhau trung bình 0,27 mức màu trên thang 255, tính cả chênh lệch của dòng thống kê dưới khung. Ở khung toàn căn, WebGL cho nền sàn ấm và bóng nắng cứng hơn Cycles. Các đường viền chăn rõ hơn trong ảnh cận. Kết quả thời gian giải mã trong biên bản là từng lượt chạy tại máy, chưa đại diện cho tốc độ trên điện thoại. [Bốn ảnh cùng góc](evidence/interior/cycles-webgl-comparison.webp) · [Nhật ký trình duyệt](evidence/interior/cycles-webgl.json)

Tám panorama 2.048 × 1.024 dùng chung một nguồn Blender và bảy kết nối hai chiều theo mặt bằng. Tổng dung lượng là 1.077.888 byte. Phòng khách và phòng ngủ chính có thêm ảnh 4.096 × 2.048. Bản phòng ngủ chính tải 86.510 byte ở mức 2K và 296.976 byte ở mức 4K. Chromium với khung 390 × 844 giữ ảnh 2K lúc mở phòng, sau hai lần phóng to tải đúng một ảnh 4K. Mã kiểm tra đối chiếu cả vùng đứng, camera, kích thước và SHA của ảnh xuất. [Đối chiếu nguồn và liên kết](evidence/interior/a0302-delivery.json) · [Biên bản render 2K/4K](evidence/interior/a0302-progressive.json)

Phòng khách, phòng ăn, bếp, hành lang và loggia dùng hình học của phiên bản trước. Toàn bộ ảnh của những không gian này đã được render lại từ cùng cảnh với hai phòng ngủ và hai phòng tắm. Ánh sáng buổi tối trong ảnh phòng ngủ đến từ đèn cạnh giường và môi trường được hạ sáng. [Phòng ngủ, phòng tắm và chi tiết vật liệu](evidence/interior/a0302-materials.webp) · [Phòng khách, bếp và các khoảng lưu thông](evidence/interior/a0302-tour-rooms.webp)
