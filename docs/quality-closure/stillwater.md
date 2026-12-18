# The Stillwater · Galerie et jardin d’eau

Bản dựng Water Garden dùng hai tháp sáu tầng của RC eebc5b8. Mỗi tầng có bốn căn. Tọa độ và kích thước của 48 vùng kính dùng để chọn căn được đối chiếu với manifest cũ trước khi xuất ảnh. Các công trình bao quanh, dòng nước và bờ đi bộ là bối cảnh kiến trúc giả định của bản demo.

## Từ ảnh tham khảo đến cảnh thực

Ở REF-01, chiều sâu của cửa, bóng dưới mái đua và khung sáng quanh mô hình giúp đọc rõ từng lớp mặt đứng. Ở REF-02, đường đi, các lớp cây và công trình quanh khu đất cho biết tháp nằm ở đâu trong bố cục lớn. Ảnh RC có hệ khung đá nhưng hai tháp cùng một nhịp ban công. Ngoài rìa khu đất còn một khoảng mặt phẳng dài. [Bộ ảnh trước và sau](evidence/stillwater-before-after.webp)

Tháp A nay có loggia đá sáng thay đổi vị trí theo cao độ, mép sàn nhô ra và bồn cây trên ba tầng. Tháp B có dãy thanh gốm tiết diện sâu với góc xoay khác nhau. Rèm đặt sau kính theo độ thả khác nhau, đèn lồng ở lối vào và nẹp đồng trên mái tạo thêm các tỷ lệ có thể đọc được khi đến gần. Kính lan can và kính bao che tòa nhà dùng hai vật liệu riêng.

Cây tán thấp, bụi hoa lá nhỏ, dương xỉ và cỏ cao được bố trí thành cụm trong các bồn chạy theo bờ hồ. Dải địa hình bên ngoài có đường dạo, cụm cây và các khối nhà thấp dần về phía bờ nước. Cầu gỗ băng qua đầu tây hồ nước. Mặt hồ có hình học gợn sóng và lớp pháp tuyến bổ sung tạo chi tiết phản xạ khi nhìn gần. [Tám góc Cycles](evidence/stillwater-editorial-plates.webp)

## Hai lượt duyệt hình

- Ở lượt thử 744 × 496, lá và nhịp lưới gốm đọc rõ ở cận cảnh. Góc trên cao cho thấy mặt đất ngoài ranh còn trống và đất tối lộ quá nhiều giữa các bụi.
- Bản giao tăng độ phủ theo từng bồn, phân bố các cụm cây ngoài ranh, thêm lối dạo ven nước và vật liệu nền thảm cỏ. Tám góc máy từ cùng cảnh đã render lại ở 1600 × 1068. Cycles HIP dùng 80 mẫu cho sáu góc, 112 mẫu cho sảnh và ảnh ban đêm, AgX, adaptive sampling và denoise. [Tọa độ máy ảnh, thời gian và hash](evidence/stillwater-render-log.json)
- Góc showroom đặt mô hình trên bệ tối. Tọa độ Blender của máy là (62, −98, 53), nhìn về (0, 0, 6), tiêu cự 44 mm. Các góc phối cảnh thường có cả không gian ngoài ranh. Trên bản render đêm, phần thấp của vườn và một số tầng ngoài vùng đèn còn tối. Bối cảnh xa và đường tiếp giáp đất–nước nhìn từ trên cao vẫn đơn giản.
- Đã kiểm tám ảnh qua thao tác đổi góc trên desktop 1440 × 960 và mobile 390 × 844. Kiểm tra giải mã ảnh, kích thước thật và hash của từng file mà trình duyệt nhận được. [Biên bản](evidence/stillwater-gallery-check.json) · [Ảnh desktop](evidence/stillwater-web-1440.jpg) · [Ảnh mobile](evidence/stillwater-web-390.jpg)

## Quyền sử dụng

Bốn mẫu scan dùng bộ 1K của Poly Haven, gồm Island Tree 02, Shrub 02, Fern 02 và Grass Medium 01. Mỗi loài giữ UV và ảnh vật liệu từ nguồn, có các lựa chọn hình dáng thật để phối cụm. Các cây và vật liệu từ RC tiếp tục sử dụng cùng nguồn đã khóa. Từng file có dung lượng, checksum SHA-256, tác giả và URL tải trong lockfile. Sofa có giấy phép CC BY 4.0 và ghi công ở thư mục asset web. [Lockfile](../../design/spatial/assets.lock.json) · [Quyền phân phối CC0](https://polyhaven.com/license) · [Ghi công](../../apps/web/public/spatial-flagships/CREDITS.md)

## Tái tạo

Dùng Blender 4.5.9 LTS và thực hiện từ thư mục gốc. Nguồn RC ở `.agent-work/definitive/exterior-v2/Stillwater.blend` phải khớp hash đã kiểm ở [biên bản RC](../frontend-definitive/evidence/restore-Stillwater.json). Nguồn mới ở `.agent-work/closure-eebc5b8/exterior/Stillwater.blend`.

```powershell
python design/spatial/fetch-assets.py
$blender = '.agent-work/photoreal/tools/blender-4.5.9-windows-x64/blender.exe'
$sceneDir = '.agent-work/closure-eebc5b8/exterior'
& $blender -b --python-exit-code 1 -P design/spatial/stillwater-watergarden.py
& $blender -b --python-exit-code 1 -P design/spatial/render-exterior-atelier.py -- --water-garden draft day aerial facade landscape
& $blender -b --python-exit-code 1 -P design/spatial/render-exterior-atelier.py -- --water-garden final
node design/spatial/publish-exterior-atelier.mjs --water-garden
& $blender -b --python-exit-code 1 -P design/spatial/export-web.py -- Stillwater "$sceneDir/Stillwater.blend" --mobile
node design/spatial/compact-watergarden.mjs
& $blender -b --python-exit-code 1 -P design/spatial/export-web.py -- Stillwater "$sceneDir/Stillwater.blend"
node design/spatial/optimize-web.mjs --source-dir=$sceneDir --scene=Stillwater --models-only
node design/spatial/verify-web.mjs
& $blender -b --python-exit-code 1 -P design/spatial/verify-source-recovery.py -- Stillwater --source "$sceneDir/Stillwater.blend" --evidence-dir docs/quality-closure/evidence --archive-dir .agent-work/closure-eebc5b8/portable-sources
```
