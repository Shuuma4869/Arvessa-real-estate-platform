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
