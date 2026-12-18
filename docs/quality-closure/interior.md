# Residence A0302

Căn hai phòng ngủ, hai phòng tắm, 107 m² ở The Stillwater. Mặt bằng, mô hình cắt mái và tám điểm đứng của tour giữ cùng hệ tọa độ. Trên web có thể kéo xoay mô hình, chọn phòng bằng hình học, chuyển sang mặt bằng và lần theo cửa thông trong tour. [Ảnh trước và sau ở cùng vị trí](evidence/a0302-before-after.webp) · [Dollhouse và sáu ảnh nội thất](evidence/a0302-editorial-plates.webp)

## Nội thất và ánh sáng

Phòng khách giữ sofa nhung xanh cùng bộ bàn, bổ sung gối, gốm và giá trưng bày. Bếp có các nhịp tủ đứng và thiết bị riêng. Phòng ngủ chính dùng đầu giường bọc xanh chia múi, phòng phụ dùng vải màu đất và khung đồng. Phòng tắm chính ghép gạch xanh với chậu trắng, phòng còn lại dùng chậu đất nung và kệ khăn mở. Những thay đổi này thấy được trên hình cắt mái và panorama. Phần tường xa và nếp vải nhỏ vẫn ít biến thiên hơn REF-05.

Blender 4.5.9 LTS, Cycles HIP trên AMD Radeon. Dollhouse 1600 × 1200, 128 samples, AgX, denoise. Sáu ảnh rectilinear 1280 × 880 dùng 64 samples. Tám panorama 2048 × 1024 cũng dùng 64 samples. Các góc còn lại của gallery cắt phối cảnh từ panorama đăng ký. [Thông số theo ảnh](../../apps/web/public/spatial-flagships/production-report.json) · [Vị trí camera và hash của panorama](evidence/room-tour.json)

## Nguồn và phục hồi

Bản làm việc đặt tại `.agent-work/quality-closure/interior-v3/A0302.blend`. Bản đóng gói `.agent-work/quality-closure/portable-sources/A0302-3d0406c8d33e.blend` đã mở lại trong Blender, gồm 1.105 đối tượng, 57 ảnh nhúng và không còn thư viện ngoài. Hai bản nguồn nằm trên máy làm việc. Repo chứa quy trình sản xuất, giấy phép, manifest SHA-256 và tài sản đã tối ưu cho web. [Biên bản phục hồi](evidence/restore-A0302.json) · [Truy xuất nguồn của hai cảnh](evidence/flagship-assets.json) · [Ghi công và quyền sử dụng](../../apps/web/public/spatial-flagships/CREDITS.md)

Để xuất lại hình từ nguồn đã phục hồi trên máy sản xuất, dùng các lệnh sau trong PowerShell tại gốc repo.

```powershell
$blender = '.agent-work/photoreal/tools/blender-4.5.9-windows-x64/blender.exe'
$sourceDir = '.agent-work/quality-closure/interior-v3'
& $blender -b --python-exit-code 1 -P design/spatial/render-apartment-plates.py
& $blender -b --python-exit-code 1 -P design/spatial/render-saved-view.py -- "$sourceDir/A0302.blend"
& $blender -b --python-exit-code 1 -P design/spatial/render-room-tour.py -- --source "$sourceDir/A0302.blend" --output "$sourceDir/tour"
python design/spatial/publish-room-tour.py --source-dir $sourceDir --evidence-dir docs/quality-closure/evidence --editorial
python design/spatial/audit-flagship-delivery.py
```

## Tài sản WebGL

| Tệp | MB | Ảnh vật liệu | Dung lượng ảnh nhúng (MB) | Tam giác trong cảnh |
|---|---:|---:|---:|---:|
| A0302-light.glb | 6.32 | 40 | 0.23 | 311,319 |
| A0302-balanced.glb | 9.95 | 40 | 0.87 | 663,948 |
| A0302.glb | 18.08 | 40 | 9.00 | 663,948 |
| Stillwater-light.glb | 6.00 | 42 | 0.47 | 1,557,978 |
| Stillwater-balanced.glb | 23.01 | 42 | 1.20 | 2,350,401 |
| Stillwater.glb | 31.75 | 42 | 9.93 | 2,350,401 |

Sáu bản sau giải nén đều có 0 lỗi và 0 cảnh báo trong trình xác thực glTF. Dung lượng ảnh nhúng là dung lượng trên đĩa. [Đo bộ nhớ, tải và tốc độ xoay trên trình duyệt](performance.md)
