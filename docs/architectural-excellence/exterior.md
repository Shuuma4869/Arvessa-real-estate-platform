# Ngoại thất · The Stillwater, Cedar và Horizon

## Mặt đứng và cảnh quan Stillwater

Ảnh chi tiết ở c182217 cho thấy dải kính và lam đất nung rõ nét. Ở khoảng giữa hai cụm cửa, tường kỹ thuật trắng chiếm nhiều diện tích. Khi nhìn qua kính, ghế ban công chỉ hiện khối đệm thấp. Lượt dựng thứ nhất bổ sung vòm đá sâu 0,78 m, mạch giữa các viên đá và tay ghế uốn quanh đệm hiện có. Sau khi xem ảnh Cycles, lượt thứ hai bổ sung màn gạch gió có lỗ xuyên và bậu thoát nước ở trục kỹ thuật. Ba ảnh giữ nguyên vị trí máy và ống kính 47 mm. [Hai lượt thử mặt đứng](evidence/exterior/facade-study.webp)

Hai tháp vẫn có sáu tầng mỗi tháp, bốn căn mỗi tầng. Vòm hai tầng tạo bóng trên các ban công, còn lõi kỹ thuật có lớp che xuyên sáng. Bờ dạo có sáu dải vườn trũng với đất và cụm dương xỉ, cỏ, cây bụi, cây phân cành lấy từ thư viện scan của scene gốc. Vườn ngoài ranh dự án chỉ xuất hiện ở phối cảnh khu đất. Tám ảnh cuối 1.600 × 1.068 dùng Blender 4.5.9 LTS, Cycles HIP trên AMD Radeon, AgX, khử nhiễu và lấy mẫu thích ứng. Tổng thời gian render ghi trong tám bản log là 1.636,6 giây. [Tám phối cảnh](evidence/exterior/stillwater-editorial-plates.webp) · [Trước và sau](evidence/exterior/stillwater-before-after.webp) · [Thông số và SHA](evidence/exterior/stillwater-render-log.json)

## Chuyển sang WebGL

Ảnh ba khung lần lượt là Cycles hiện tại, Chromium với GLB Light của c182217 và Chromium với GLB Light mới. Máy đặt tại cùng tọa độ sau chuyển hệ trục. Hai ảnh trình duyệt dùng khung 800 × 534 px. Vòm và trục gạch đều nhận ra được trên mô hình Light. Tán cây khi nhìn xiên, mép kính và ánh sáng trong căn còn kém mềm hơn phối cảnh Cycles. Ảnh đêm còn tối ở phần mái. Tổng mặt bằng còn lộ khối ranh ngoài ở vùng xa. REF-01 có bóng tiếp xúc rõ hơn ở chân mô hình, REF-02 có cảnh quan đô thị giàu chi tiết hơn. [So sánh Cycles và hai bản WebGL](evidence/exterior/cycles-webgl.webp)

| Cấp | Tổng byte phần hình học và texture nhúng | Cách xử lý |
| --- | ---: | --- |
| Light | 6.760.280 | Lỗ gạch gió dùng mặt nạ trong suốt theo viên, giữ tiết diện đá vòm và bóng đổ |
| Balanced | 26.063.208 | Lỗ gạch gió có độ dày và mặt trong, cùng lớp chi tiết với High |
| High | 34.798.260 | Mô hình nền chi tiết cao cộng lớp kiến trúc hết 3.051.956 byte |

Light tăng 556.464 byte so với c182217, nằm trong ngân sách 5–8 MB. Tại góc máy đối chiếu trên Radeon D3D11, số tam giác WebGL ghi nhận cho Light tăng từ 1.568.470 lên 1.593.288, số lệnh vẽ từ 73 lên 78. Thao tác kéo đã đổi vị trí máy ở cả hai phiên. Thời gian khung đầu và giải mã trong log là hai phép thử cục bộ đơn lẻ. Khronos glTF Validator xác nhận cả hai lớp chi tiết có 0 lỗi. Cảnh báo về tangent còn xuất hiện ở vật liệu có normal map. [Số liệu trình duyệt](evidence/exterior/cycles-webgl.json) · [Dung lượng và kiểm định glTF](evidence/exterior/runtime-layers.json)

## Hai dự án ý tưởng

Cedar có mái gỗ gấp dốc vào rãnh giữa, hệ chống xiên, các khoang đọc sách nhô ra luân phiên và bồn trồng có băng ghế ở sân chung. Horizon có hiên hình lưỡi liềm với riềm, tay vịn chạy theo đường cong và giàn che vồng về phía bờ nước. Các lớp màu, độ nhám, pháp tuyến của vân gỗ và đá có UV theo mét, dùng tổng cộng 144.090 byte WebP. Hai dự án dùng cùng ánh sáng môi trường ngoài trời đã có trong kho. Hình học phụ cận và dữ liệu vị trí đều mang tính ý tưởng. [Cedar](evidence/exterior/cedar-comparison.webp) · [Horizon](evidence/exterior/horizon-comparison.webp) · [Nguồn và SHA của vật liệu](../../apps/web/public/images/district-studies/materials/manifest.json)

Chromium 159 đã tải đúng các lớp hình, texture và 16/20/48 vùng căn hộ của Cedar, Horizon và Stillwater. Trong luồng tổng mặt bằng, việc chọn tầng 3 rồi mở Explorer giữ nguyên C0302, D0302 và B0302. Sáu ảnh chụp kiểm tra ở 1.440 và 390 px được lưu cùng log. Cedar và Horizon tạo hình trong trình duyệt, trường modelBytes của hai dự án chỉ đếm GLB tòa nhà tải qua mạng. [Các lần chọn căn và ảnh theo kích thước](evidence/district/district-checks.json)

## Nguồn, giấy phép và tái tạo

Nguồn đóng gói mới nằm ở `.agent-work/architectural-c182217/exterior/Stillwater.blend`. Khi mở bằng tiến trình Blender mới, cả 76 ảnh đã nhúng, số thư viện liên kết ngoài bằng 0, cả 48 điểm chọn đều trùng tọa độ inventory. File có 402.110.835 byte. Bản nền c182217 giữ riêng tại `.agent-work/premium-93329f9/sources/Stillwater-9649df0f4adf.blend`. Hình học vòm, gạch gió, khung ghế, bờ đất và hình khối Cedar/Horizon do dự án dựng. Texture và cây dùng lại các bản CC0 từ Poly Haven. Danh mục có tác giả, URL và checksum. [Mở lại nguồn](evidence/exterior/restore-Stillwater.json) · [Vật liệu và scan nguồn](../../design/spatial/assets.lock.json) · [Bộ cây cảnh quan](../../design/spatial/premium-landscape.lock.json)

Từ gốc repo, đặt `blender` là đường dẫn Blender 4.5.9 và khôi phục thư viện theo hướng dẫn nguồn của c182217. Môi trường render buổi tối dùng hai HDRI trong `.agent-work/photoreal/library`. Các gói Node cho bộ xuất nằm ở `design/spatial`. Lệnh đầu dựng lại thiết kế trên bản nền đã kiểm SHA. Các lần xuất sau đọc trực tiếp scene đã lưu.

```powershell
blender -b -t 3 --python-exit-code 1 -P design/spatial/stillwater-arcade.py
blender -b -t 3 --python-exit-code 1 -P design/spatial/render-exterior-atelier.py -- final --arcade
node design/spatial/publish-exterior-atelier.mjs --arcade
blender -b -t 2 --python-exit-code 1 -P design/spatial/export-arcade.py -- --light
node design/spatial/publish-arcade.mjs --light
blender -b -t 2 --python-exit-code 1 -P design/spatial/export-arcade.py
node design/spatial/publish-arcade.mjs
blender -b -t 2 --python-exit-code 1 -P design/spatial/verify-arcade-source.py
python design/spatial/district-materials.py
```

Trên ứng dụng đã chạy, đặt `ARVESSA_TEST_PORT` thành cổng tương ứng. Dùng `node apps/web/scripts/capture-district-studies.mjs --arcade --plates` để chụp thư viện từ canvas, chạy lại với `--arcade` để kiểm tra hành trình và lưu ảnh, sau đó chạy `node apps/web/scripts/compare-arcade-models.mjs` để đối chiếu showroom. Nghiệm thu mỹ thuật của chủ dự án và thử nghiệm điện thoại thật vẫn đang chờ.
