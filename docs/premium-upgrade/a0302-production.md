# A0302 · nguồn nội thất và bản dựng tương tác

Căn A0302 tại The Stillwater có hai phòng ngủ, hai phòng tắm và diện tích theo dữ liệu demo là 107 m². Vị trí tám điểm đứng lấy từ `apps/web/src/features/spatial/a0302-tour.json`. Phòng ăn dùng chung điểm đứng với bếp. Cảnh được dựng theo mét trong Blender 4.5.9 LTS.

## Nguồn và quyền sử dụng

| Hạng mục | Quyết định sản xuất và giới hạn |
| --- | --- |
| Ghế đọc sách | Ghế gỗ uốn bọc da của Kuutti Siitonen. Mô hình có UV, albedo, normal và ORM. Bản đặt trong căn rộng 0,76 m, sâu 0,897 m, cao 0,881 m, gồm 6.148 tam giác. [Mid Century Lounge Chair](https://polyhaven.com/a/mid_century_lounge_chair) |
| Đèn phòng ngủ phụ | Đèn tay đòn của Kuutti Siitonen và Yann Kervran. Bản đặt cạnh giường cao 0,686 m, gồm 24.102 tam giác. Web xuất tư thế cố định. [Desk Lamp Arm 01](https://polyhaven.com/a/desk_lamp_arm_01) |
| Bọc gối, rèm, chăn và thảm | Hai bộ vải do colormass chụp và Rico Cilliers xử lý. Tạo màu flax, sage, tobacco và sisal từ độ sáng của từng texel trong ảnh gốc. Giữ bản đồ độ nhám và normal của mẫu dệt. Bản ngoại tuyến dùng ảnh 2K. [Rough Linen](https://polyhaven.com/a/rough_linen) · [Quatrefoil Jacquard Fabric](https://polyhaven.com/a/quatrefoil_jacquard_fabric) |
| Giường, đệm, chăn, gối | Giữ khung giường và đệm của hai phòng. Hai tấm chăn được mô phỏng bằng trọng lực trên kích thước thực của đệm, mỗi tấm có 1.914 điểm mô phỏng qua 40 khung. Bốn gối đầu tái dùng hình học gối có nếp nhăn của Poly Haven với kích thước và bề mặt vải mới. Lưng giường bọc múi ở phòng chính, giường khung gỗ ở phòng phụ. [Throw Pillows](https://polyhaven.com/a/throw_pillows_01) |
| Sofa và ghế ăn | Giữ sofa GlamVelvet của Wayfair theo CC BY 4.0 và ghế ăn Poly Haven theo CC0. Có tên tác giả và phạm vi chỉnh sửa trong credits đi kèm bản web. |
| Tủ áo, tủ bếp, thiết bị bếp | Kế thừa cửa tủ có khung, mặt cánh, khe tay nắm, lò, bếp từ và đèn rọi. Chậu inox mới dùng lỗ cắt xuyên mặt đá và thân tủ, lòng chậu sâu, rọ thoát và vòi cổ cong. Lò và bếp từ vẫn là hình học kiến trúc minh họa. |
| Phòng tắm, vòi, sen và gương | Giữ gương tròn và gạch xanh của phòng tắm thứ nhất, gương oval và bát gốm của phòng thứ hai. Bổ sung đầu lọc vòi, cần gạt, van điều nhiệt và mặt sen với đường kính thực 26,4 cm. Đây là hình học do ARVESSA xây dựng. |
| Cửa, loggia, hành lang | Bổ sung nẹp đồng chuyển sàn, ray cửa và đầu giá đỡ rèm. Giữ lối lưu thông, cây chậu, đồ gốm và các mặt đứng hiện hữu. |

Bốn nguồn tải mới sử dụng CC0 và được phép phân phối lại cùng mô hình web. Từng tệp có URL, kích thước, MD5 và SHA-256 để kiểm tra tải lại. Tài sản cũ có manifest riêng. [Giấy phép Poly Haven](https://polyhaven.com/license) · [Manifest bổ sung](../../design/spatial/premium-interior-assets.lock.json) · [Manifest gốc](../../design/spatial/assets.lock.json) · [Credits bản web](../../apps/web/public/spatial-flagships/CREDITS.md)

## Dung lượng và cấu trúc GLB

| Tầng | Byte tải | Tam giác trong scene | Primitive | Byte ảnh nhúng |
| --- | ---: | ---: | ---: | ---: |
| Chi tiết | 23.248.336 | 724.006 | 60 | 13.452.568 |
| Cân bằng | 11.037.108 | 724.006 | 60 | 1.241.564 |
| Nhẹ | 4.523.748 | 334.877 | 60 | 319.286 |

Cả ba tầng chứa 54 texture. Khronos glTF Validator ghi nhận 0 lỗi và 0 cảnh báo sau giải nén. Mức nhẹ giảm 1.796.904 byte so với GLB ở commit 93329f9. Khi so sánh hai mức nén trên cùng cảnh mới, meshopt high giảm 2.332.756 byte. Phép chụp cùng góc máy Chromium 330 × 331 pixel cho sai khác trung bình 0,017 mức màu trên thang 255. [Ảnh đối chiếu](evidence/a0302-light-comparison.webp) · [Số liệu](evidence/a0302-light-comparison.json). Tầng cân bằng giảm ảnh nhúng, giữ nguyên hình học. Các số liệu phản ánh nội dung tệp. Đánh giá tốc độ xoay cần kết quả đo trên từng thiết bị. [Dấu vân tay và kích thước](evidence/a0302-models.json) · [Số liệu validator](../../apps/web/public/spatial-flagships/verification.json)

## Khôi phục và dựng lại

Nguồn tác nghiệp nằm tại `.agent-work/premium-93329f9/interior/A0302.blend`. Bản đóng gói tại `.agent-work/premium-93329f9/sources/A0302-db06c2edb5da.blend` có 330.614.508 byte, 1.137 đối tượng và 71 ảnh nhúng. Đã mở lại bản này bằng Blender trong quy trình kiểm tra. Hai tệp Blender nằm trên máy sản xuất, ngoài Git. [Biên bản khôi phục](evidence/restore-A0302.json)

Từ thư mục gốc, tải theo manifest rồi tạo các bản nhuộm. Script Blender kiểm tra dấu vân tay của nguồn v3 trước khi ráp căn hộ.

```powershell
python design/spatial/fetch-assets.py --lock design/spatial/premium-interior-assets.lock.json
python design/spatial/prepare-interior-weaves.py
$b = '.agent-work/photoreal/tools/blender-4.5.9-windows-x64/blender.exe'
$scene = '.agent-work/premium-93329f9/interior/A0302.blend'
& $b -b --python-exit-code 1 -P design/spatial/premium-apartment.py
& $b -b --python-exit-code 1 -P design/spatial/render-apartment-plates.py -- --source $scene --premium-cameras
& $b -b --python-exit-code 1 -P design/spatial/render-saved-view.py -- $scene
& $b -b --python-exit-code 1 -P design/spatial/render-room-tour.py -- --source $scene --width 2048 --samples 64
& $b -b --python-exit-code 1 -P design/spatial/render-room-tour.py -- --source $scene --output .agent-work/premium-93329f9/interior/tour-4k --width 4096 --samples 64 living
```

Ảnh phối cảnh và panorama lấy từ cùng một cảnh Cycles với AgX. 


## Ảnh và tour đã xuất

Bảy góc phối cảnh gồm phòng khách, ghế đọc sách, bếp, hai phòng ngủ và hai phòng tắm. Blender Cycles xuất ảnh 1.280 × 880 ở 64 mẫu mỗi pixel. Dollhouse 1.600 × 1.200 dùng 128 mẫu và mất 77,86 giây trên AMD Radeon Graphics qua HIP. Bản so sánh đặt ảnh tại commit 93329f9 cạnh ảnh cùng phòng của cảnh mới. Góc phòng khách được điều chỉnh để nhìn đủ chân ghế. [Ảnh trước và sau](evidence/a0302-premium-comparison.webp) · [Góc ghế đọc sách](evidence/a0302-lounge-chair.webp)

Tám panorama 2.048 × 1.024 chiếm tổng cộng 1.072.826 byte. Ở cùng vị trí phòng khách và 64 mẫu, panorama tiêu chuẩn nặng 130.038 byte và mất 138,62 giây để render. Bản 4.096 × 2.048 nặng 449.456 byte và mất 486,16 giây. Bản 4K được cung cấp khi mở chế độ chi tiết phòng khách. Bảy phòng còn lại dùng 2K. Kiểm tra tọa độ đặt camera bên trong từng phòng, bảy kết nối hai chiều, mã băm panorama, ảnh phối cảnh, ba mô hình và bản lưu Blender đều đạt. [Dữ liệu tour](evidence/room-tour.json) · [So sánh cùng vùng ảnh](evidence/a0302-panorama-detail.webp) · [Biên bản kiểm tra](evidence/a0302-delivery.json)

So với REF-05, các cánh tủ bếp và bề mặt của đệm vẫn khá đều, ánh sáng trong một số góc thiếu độ chuyển của cảnh nội thất chụp thực. Vòi và ghế có đường nét rõ khi nhìn gần, còn đầu phun sen hầu như chỉ đọc được trong ảnh nội thất. Đánh giá mỹ thuật cuối cùng thuộc chủ dự án.
