# Bàn giao frontend ARVESSA

**Architecture · Vision · Experience**

Ứng dụng có một lối vào dành cho khách ở `/showroom`. Khách chọn căn ngay trên mặt đứng The Stillwater, mở hồ sơ theo mã căn, rồi chuyển giữa mặt bằng, dollhouse và tour. A0302 có cảnh Blender riêng. Bốn mô hình nội thất đại diện cho 83 căn còn lại. Phòng duyệt mở ngoại tuyến và có liên kết sang bản production để thử cùng thao tác. [Phòng duyệt và video](review.html)

## Chạy bản demo

Từ thư mục gốc, chạy các lệnh dưới đây. Bản demo sử dụng dữ liệu trình duyệt và bộ vai trò mô phỏng tại `/sign-in`.

```powershell
npm --prefix apps/web ci
npm --prefix apps/web run build
npm --prefix apps/web run start -- --port 3088
```

[Trang chủ](http://127.0.0.1:3088/) · [Sa bàn](http://127.0.0.1:3088/showroom) · [Phòng ngủ A0302](http://127.0.0.1:3088/properties/A0302?view=tour&room=bedroom-1#residence) · [Các vai trò và nghiệp vụ](../routes-and-demo.md)

## Kết quả theo giai đoạn

| Giai đoạn | Kết quả có thể kiểm tra |
| --- | --- |
| E0 · Mốc ban đầu | Mốc Git `c1822174f0063d81f68b0e57b104d66a33d06570` có bản sao tại `.agent-work/excellence-c182217/baseline.bundle`. Ảnh và số đo cũ vẫn dùng được để so sánh. |
| E1 · Thử nghiệm | So sánh nhiều lần dựng cùng vị trí máy cho vòm mặt đứng, chăn gối và hai phòng tắm. [Ngoại thất](exterior.md) · [Nội thất](interior.md) |
| E2 · Thư viện tài sản | Đã bổ sung cấu kiện vòm, gạch gió, đồ gỗ, bộ chăn gối, khăn, vật liệu men và bộ vật dụng theo bố cục căn. [Tài sản và tác giả](../../apps/web/public/spatial-flagships/CREDITS.md) |
| E3 · Hai cảnh chính | Stillwater có tám góc Cycles. A0302 có dollhouse, ảnh nội thất, tám điểm nhìn và hai phòng có ảnh 4K. Đã mở lại hai nguồn Blender và kiểm tra GLB theo cấp chất lượng. [Stillwater](evidence/exterior/restore-Stillwater.json) · [A0302](evidence/interior/a0302-delivery.json) |
| E4 · Trải nghiệm khách | Tổng mặt bằng, danh mục, showroom và hồ sơ dùng mã căn chung. Sa bàn có 48 vùng chọn. Tour giữ phòng khi mở lại liên kết. [Thao tác đã ghi hình](evidence/recordings/captures.json) |
| E5 · Phạm vi dự án | Xác minh 84 hồ sơ, ba dự án, bốn mẫu nội thất dùng chung và một nội thất riêng. Cedar và Horizon có cảnh quan, vật liệu và hình khối riêng. [Kết quả theo căn](evidence/residences/residence-coverage.json) · [Kết quả theo dự án](evidence/district/district-checks.json) |
| E6 · Nghiệp vụ | Đã sửa sắp xếp số trong danh mục, bộ lọc lead khi mở lại và thứ tự căn vừa xem. Bộ thử bao phủ Buyer, CRM, Management, booking, thanh toán, hoàn tiền và hợp đồng mô phỏng. Chín vai trò có 118 trường hợp được vào, 152 trường hợp bị chặn. [Ma trận 270 trường hợp](evidence/module-permissions.json) |
| E7 · Hiệu năng và tiếp cận | Kiểm tra tám trang ở bảy chiều rộng từ 360 đến 1920 px. Ở 390 px, ảnh kiến trúc trên trang chủ bắt đầu tại y = 394, sớm hơn 199 px. [Số đo bố cục](evidence/public/hero-layout.json) · [Responsive và axe](evidence/customer/measurements.json) |
| E8 · Rà soát | Đối chiếu riêng từng ảnh REF, sau đó điều chỉnh tỷ lệ chữ trên điện thoại và tăng độ rõ của ô căn trên mặt đứng. [Nhận xét cho sáu trải nghiệm](visual-critique.md) |
| E9 · Bàn giao | Trang duyệt tập hợp ảnh trước/sau, video trên ứng dụng thật, mô hình, nguồn sản xuất và liên kết trực tiếp. Nghiệm thu mỹ thuật và thử trên điện thoại vật lý đang mở. [Phòng duyệt](review.html) · [Thử trên thiết bị](../premium-upgrade/device-lan.md) |

## Dữ liệu và khả năng khôi phục

Next.js, React và TypeScript dùng chung tại `apps/web`. Các thay đổi nằm ở `src/features/marketing`, `src/features/spatial`, giao diện Buyer/CRM, bộ kiểm thử và `public/spatial-flagships`. Script sản xuất nằm ở `design/spatial`. Lệnh `git diff --name-status c182217..HEAD` liệt kê đầy đủ file so với mốc đầu. [Các commit trong PR](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1/commits)

Nguồn Stillwater đóng gói 402.110.835 byte với 76 ảnh nhúng. Nguồn A0302 đóng gói 331.349.066 byte với 73 ảnh nhúng. Hai tệp dung lượng lớn nằm trong thư mục sản xuất cục bộ bên dưới `.agent-work`. Người nhận bản clone cần lấy gói nguồn theo đường dẫn và SHA trong biên bản trước khi dựng lại bằng Blender 4.5.9 LTS. Các GLB, phối cảnh và panorama cần để chạy demo được phân phối trong repo. [Khôi phục ngoại thất và lệnh xuất](exterior.md) · [Khôi phục nội thất và lệnh xuất](interior.md) · [Danh mục nguồn và giấy phép](../../design/spatial/assets.lock.json)

| Mô hình | Light, byte | Balanced, byte | High, byte |
| --- | ---: | ---: | ---: |
| The Stillwater, gồm cả lớp chi tiết | 6.760.280 | 26.063.208 | 34.798.260 |
| A0302 | 4.988.792 | 12.779.140 | 24.995.152 |

Gói Light của Stillwater tăng 556.464 byte, A0302 tăng 465.044 byte so với mốc ban đầu. Bộ GLB nội thất của bốn mẫu còn lại dùng 3,15–3,47 MB ở khung hẹp. Các số này tính GLB và texture nhúng. [Lớp ngoại thất](evidence/exterior/runtime-layers.json) · [Nội thất theo cấp](evidence/interior/a0302-models.json) · [Số đo bốn mẫu](residences.md)

## Kiểm thử và hiệu năng

Typecheck, ESLint và production build đạt. Bộ kiểm thử gồm 79 unit/component, 61 kịch bản Chromium và bốn kịch bản nghiệp vụ trên từng trình duyệt Firefox, WebKit. Luồng thanh toán được thử đến bước duyệt hợp đồng, hồ sơ người mua và cập nhật kho. Ở tám trang đại diện, 56 lượt kiểm tra kích thước đều vừa chiều rộng. 16 lượt axe ở 390 và 1440 px ghi nhận 0 vi phạm tự động. Mã ứng dụng sau lần sửa giao diện cuối là `04f59787a7d93744860accdc3a349a45d9123e58`. [CI của bản ứng dụng](https://github.com/Shuuma4869/Arvessa-real-estate-platform/actions/runs/50272478685) · [Trạng thái bản bàn giao trên PR #1](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1/checks)

Mười tám lượt xoay trên Windows dùng Chromium và GPU Radeon, mỗi lượt lấy mẫu ít nhất 30 giây. Bảng ghi khoảng FPS của ba lượt cho mỗi cấu hình. Cột p95 là trung vị của ba giá trị p95 thời gian khung hình. Khung 390 px dùng cảm ứng và DPR mô phỏng trên cùng máy Windows.

| Cảnh | Khung và cấp | FPS quan sát | p95, ms |
| --- | --- | ---: | ---: |
| Stillwater | Desktop Balanced | 59,8–60,0 | 18,0 |
| Stillwater | Desktop High | 58,6–60,0 | 18,1 |
| A0302 | Desktop Balanced | 59,1–60,0 | 18,0 |
| A0302 | Desktop High | 59,9–60,0 | 18,2 |
| Stillwater | 390 px Light | 60,0 | 17,9 |
| A0302 | 390 px Light | 60,0 | 17,9 |

Một lần mở nguội Stillwater Balanced mất 6,33 giây tới khung hình đầu, so với 3,01 giây ở mốc cũ. Khi mở lại, kết quả là 1,81 giây. Các lượt mở nguội và giữ nóng có một mẫu cho từng cấu hình, một số tác vụ kiểm thử khác chạy trên cùng máy. Trong cả bốn luồng desktop/mobile, khôi phục WebGL giữ được lựa chọn và mô hình ngừng vẽ khi đứng yên. Sau các lần chuyển cảnh, mỗi lần chỉ có một canvas đang dùng. [Nhật ký WebGL và chuyển cảnh](evidence/realtime/runtime.json) · [Số đo c182217](../premium-upgrade/evidence/realtime/runtime.json)

Phép đo riêng trên 25 thao tác coverflow cho p75 **56 ms**, so với **72 ms** ở c182217. Phép đo toàn trang trong bộ hồi quy ghi p75 sự kiện desktop **176 ms**, so với **120 ms** ở mốc cũ. Trong ba lần mở nguội desktop, LCP nằm trong 300–380 ms và CLS cao nhất là 0,057. Khi giả lập CPU chậm 4 lần và mạng 200.000 byte/s, LCP nằm trong 1,37–2,00 giây. Các số này được đo trên localhost. INP thực địa và tốc độ trên điện thoại thật còn chờ dữ liệu. [Coverflow](evidence/coverflow-architectural-final.json) · [Sáu lần mở trang](evidence/page-performance.json)

Khi chạy riêng đúng bài kiểm thử toàn trang thêm ba lần cho mỗi cấu hình, p75 sự kiện là 72 ms ở desktop và 48 ms ở cấu hình di động. Cả lần chạy chung lẫn lần chạy riêng đều được lưu để thấy mức dao động. [Kết quả chạy riêng](evidence/page-performance-isolated.json)

## Điều kiện nghiệm thu

Chủ dự án cần xem cảnh quan xa của hai dự án ý tưởng, độ lặp của cây và chênh lệch ánh sáng giữa WebGL với Cycles. Cảnh WebGL có bóng cứng hơn, nhất là khi nhìn xuyên nhiều phòng. Ảnh đối chiếu và video đã ghi trên máy Windows. Độ trễ cảm ứng, nhiệt độ khi xoay lâu và thao tác đọc màn hình trên Android/iPhone thật còn cần thử trên thiết bị. [So sánh ngoại thất](evidence/exterior/cycles-webgl.webp) · [So sánh nội thất](evidence/interior/cycles-webgl-comparison.webp)
