# ARVESSA V4 · The Stillwater

**Bản thử nghiệm để duyệt hình ảnh. Chưa đạt 95/100.** Có thể tự chọn tháp, tầng và căn, dừng, đi ngược, chuyển phòng và đặt lịch. Chỉ A0302 có căn 3D gắn vào mặt đứng và panorama đã đăng ký cho hành trình này. Phòng 360° có tâm nhìn cố định.

[Trang đầu](http://127.0.0.1:3326/) · [Sa bàn](http://127.0.0.1:3326/projects/stillwater?view=district#masterplan) · [Mở showroom](http://127.0.0.1:3326/showroom?view=cinema) · [Chọn A0302](http://127.0.0.1:3326/showroom?view=cinema&unit=A0302) · [Tìm căn](http://127.0.0.1:3326/discover)

Các liên kết trên cần máy đang chạy ứng dụng. Để đánh giá qua GitHub, dùng hai bản ghi và các ảnh dưới đây.

| Bằng chứng | Các bước có thể kiểm tra |
|---|---|
| [A · 25,24 giây](evidence/journey-A.mp4) | [A → tầng 3 → A0302](evidence/Aunit.webp) → [tách tầng](evidence/Acut.webp) → [ghim](evidence/Acard.webp) → [khách](evidence/Aliving.webp) → kéo nhìn → [ngủ](evidence/Abedroom-1.webp) → Escape → [về tháp](evidence/Aback.webp) |
| [B · 17,64 giây](evidence/journey-B.mp4) | Tìm căn → [bản vẽ](evidence/Bplan.webp) → [ngủ](evidence/Bbedroom-1.webp) → [loggia](evidence/Bbalcony.webp) → [bếp](evidence/Bkitchen.webp) → [khách](evidence/Bliving.webp) → đăng nhập → [lịch Buyer](evidence/Bvisit.webp) |
| [75 cặp trước và sau](PAIRS.md) | 15 màn hình × 5 kích thước. V3 trái, V4 phải. [Danh mục chức năng và quyền](ROUTES.md) · [110 lượt mở trang](evidence/routes.csv) |
| Màn hình cảm ứng mô phỏng | [Sa bàn](evidence/map390.webp) · [Thu bảng](evidence/sheet.webp) · [Toàn căn](evidence/still390.webp) · [Phòng khách](evidence/pmobile.webp) · [Xoay ngang](evidence/rotated.webp) |

Bản ghi từ trình duyệt 1280 × 800 do Playwright thao tác, chuyển WebM sang H.264 nguyên thời lượng. Chỉ dùng cho QA ngoài ứng dụng. Không có phim tham chiếu, ảnh tham chiếu hay kịch bản tự chọn trong showroom. A và B là hai thứ tự thao tác trên cùng một căn.

![Ghim phòng khách trên căn A0302](evidence/Acard.webp)

## Phạm vi và lịch sử thay đổi

Nhánh `nguyen-trong-tuan/frontend-v4-interactive` trong `D:\ARVESSA`, tách từ [frontend-demo tại 7b9ad91](https://github.com/Shuuma4869/Arvessa-real-estate-platform/commit/7b9ad91144e208b6a0317d73c017217e2c5565dc). [Mã tương tác 9f081b5](https://github.com/Shuuma4869/Arvessa-real-estate-platform/commit/9f081b5a85eda4de22ed3e3cc810f5a72814b519) gồm cảnh, panorama, điều hướng, lịch và kiểm thử. [Bản sửa tải trang 8124fba](https://github.com/Shuuma4869/Arvessa-real-estate-platform/commit/8124fba54b095f71522fb1a98956617ab773780a) giữ chỗ cho danh sách, showroom và khung WebGL. Không đổi API, cơ sở dữ liệu, luật giao dịch, framework hoặc lockfile. Không triển khai lên máy chủ hay merge.

| Mốc | Kết luận theo bằng chứng |
|---|---|
| 0 · Đối chứng | **Đã kiểm chứng**. V3 qua 4 ca cũ, trượt 2 ca viết trước khi sửa. Liên kết không khớp vẫn vào căn mẫu và đường dẫn chia sẻ phòng khách không khôi phục đúng luồng đặt rồi hủy. [Ca tái hiện](../../apps/web/tests/e2e/frontend-v4.spec.ts). |
| 1 · Từ tháp vào căn | **Đã kiểm chứng** về thao tác. [Kiểm tra quan hệ dự án, tháp, tầng, căn và phòng](../../apps/web/src/features/spatial/visit.ts), [cắt theo hình học](../../apps/web/src/features/spatial/flagship-flight.ts), [nạp mô hình, dựng và hoàn nguyên](../../apps/web/src/features/spatial/flagship-canvas.tsx). **Chưa đạt** độ liền mạch và chất liệu theo mẫu. |
| 2 · Lịch gắn với căn | **Đã kiểm chứng** trong kho demo. Từ showroom sang lịch, phục hồi đích sau đăng nhập. Hủy không thêm lịch. Nhấn đúp thêm đúng một bản ghi, gửi lại cùng giờ báo trùng. Đối chiếu mã lịch và bản ghi qua Buyer → Sales, khách buyer-demo, staff-sales, The Stillwater, A0302, 15:15 UTC+7, chờ xác nhận. B0402 có hồ sơ và lịch riêng. Không lấy phòng A ghép vào B. |
| 3 · Mở rộng | **Đã kiểm chứng** trong phạm vi bảng route. Thêm đường tìm căn trực tiếp, ảnh chuyển góc, sa bàn có lọc và thu bảng, giữ kiểu hiển thị và số căn đã mở trong URL, nối bản vẽ với phòng. Bảng lịch hiện múi giờ, mã và liên kết. Phê duyệt hiện số yêu cầu, mã, vai trò và định dạng tiền. Giữ chức năng cũ của so sánh, yêu thích, pháp lý, hỗ trợ, tài chính. Chưa thiết kế lại từng trang nội bộ. |
| 4 · Kiểm tra lại | **Đã kiểm chứng** chuyển cờ ở môi trường dev. **Đã triển khai, chưa kiểm chứng** khả năng phục hồi mọi tổ hợp camera, bộ lọc và tiêu điểm sau mất ngữ cảnh GPU giữa chừng. **Bị chặn** kiểm thử điện thoại thật do không có thiết bị iOS Safari hoặc Android Chrome kết nối. |

## So với tư liệu gốc

Đã xem bản PNG của năm ảnh chỉ định trong thư mục Tham_chieu, bảng tổng hợp, REF-01 và REF-04. Xem video dọc 720 × 1280, 30 hình/giây, 18,50 giây ở tốc độ gốc rồi dừng theo trạng thái. Đọc README của [KINETIQ](https://github.com/Shuuma4869/KINETIQ---Multi-Sport-Management-System) để đối chiếu cách giữ lựa chọn giữa hai chế độ. Không suy diễn engine từ video.

| Tham chiếu | Quyết định trong bản chạy | Phần còn thiếu |
|---|---|---|
| 06 · Ảnh thương mại | [Trang đầu](evidence/home-1440.webp) giữ Aperture, chữ serif xanh rừng trên nền ngà, ảnh dự án và điểm chạm. Có lối tìm căn riêng. | Ở [390 px](evidence/home-390.webp), không đủ chỗ cho hai ảnh phụ. Ảnh quảng bá là concept demo, không phải ảnh chụp hiện trạng. |
| 02 · Sa bàn | [Tổng thể](evidence/map1440.webp) → [chọn tháp](evidence/focus1440.webp). Nhãn theo tháp, góc nhìn mặt đứng, danh sách theo cùng phạm vi lọc, bảng thu được trên điện thoại. [Đổi sang góc Bắc](evidence/filtered.webp) vẫn giữ tháp B, tầng 4 và 4 căn trống. | Khối lân cận còn trắng, cây lặp, nước thiếu phản xạ và dấu hiệu chiều sâu. Cần lưới bờ nước, tán cây nhiều biến thể và vật liệu kính theo góc. |
| 03 · Bản vẽ | [Hồ sơ A0302](evidence/Bplan.webp) giữ nhịp cột thông tin và bản vẽ sáng. Chọn phòng ngủ trước để đi thẳng vào 360°. | Bản vẽ nhỏ trên màn dọc, mật độ đường nét và nhãn chưa thanh như mẫu. Chưa có bản kiến trúc được chủ đầu tư xác nhận. |
| 05 · Nội thất | [Toàn căn](evidence/Ainside.webp) có ánh sáng ấm, nền tối, sơ đồ định vị desktop, ghim mở thẻ và nút vào phòng. Có danh sách thay thế. | Chiều rộng căn ước lượng 60–70% khung desktop và chiều cao khoảng 38% toàn màn dọc ở ảnh đã chụp. Chưa chứng minh đạt 75–85% và 55% vùng hữu dụng. Cần tối ưu góc dọc và vị trí ghim ở góc xiên. |
| 19/12 · Căn cắt mái | [Gỗ và sofa](evidence/Aliving.webp), [bếp](evidence/Bkitchen.webp), [ngủ](evidence/Bbedroom-1.webp), [loggia](evidence/Bbalcony.webp) thuộc cảnh A0302. | Còn thiếu nếp vải, phụ kiện, phản xạ đá, rèm và bóng tiếp xúc. Cần UV riêng cho đồ gỗ, lưới vải chi tiết, ánh sáng gián tiếp bake và bộ ảnh cầu đồng bộ các phòng từ cùng cảnh. |
| Video | Đoạn 1,75–3 giây cho thấy mặt đứng mở và căn hiện ra. Sau đó có góc trên, thẻ phòng và quay ra. [Hành trình A](evidence/journey-A.mp4) chỉ tiến khi người xem chọn. Không ép thứ tự như bản ghi. | Mép sàn còn hiện khi nâng và nền, độ phơi sáng đổi ở điểm nối hai cảnh. Cần tách sàn theo biên căn từ nguồn, xử lý mặt cắt và khớp ánh sáng hai GLB. |

![Phòng khách ở góc mở desktop](evidence/Aliving.webp)

## Nguồn và cách dựng

**Đã kiểm chứng** 266 mã băm trong [sổ tài nguyên V3](../frontend-demo-v3/asset-registry.csv), gồm 145 mục không gian, 40 nhận diện, 32 lưu trữ, 31 thương mại, 9 tham chiếu và 9 kiểu chữ. Giữ nguyên bản gốc. Danh sách không cấp thêm quyền cho ảnh tham chiếu. [Credits và giấy phép từng nguồn](../../apps/web/public/spatial-flagships/CREDITS.md) ghi các mô hình, HDRI và texture Poly Haven CC0.

- [Manifest nguồn](../../assets/spatial-sources/manifest.json) ghi Stillwater 402.110.835 byte và A0302 331.349.066 byte. Hai tệp Blender có tại máy dựng, không đẩy lên GitHub. Kiểm tra SHA-256 trước khi dựng.
- [Script xuất ảnh](../../design/spatial/living-v4.py) chạy từ gốc repo bằng `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P design/spatial/living-v4.py -- final`. Blender 5.3.0, Cycles CPU 10 luồng, 32 mẫu, tối đa 9 lần nảy, 6 xuyên sáng, khử nhiễu, AgX +0,55 EV. Thay độ lệch UV từng ván sàn, thêm vân sợi nơi chưa có normal và nguồn sáng hắt loggia. [Thông số thực](evidence/living.json).
- [Ảnh cầu V4](../../apps/web/public/spatial-flagships/tour/A0302-living-v4.webp) 4096 × 2048 từ (5,46 / −7,06 / 1,42) m, 353,07 giây, 1.123.554 byte. SHA-256 `b0573d0f929b3ad74df5e1fb435828421324c3248ac20ef50f3d7b27d81f372e`. So nhiều hướng mở, gồm −1,89, −2,19, −2,49 và −2,79 rad. Chọn −1,59 desktop, −1,22 màn hẹp và FOV 78° để thấy sofa và bàn. [Trình xem](../../apps/web/src/features/spatial/panorama-canvas.tsx) đã mở đúng [tám điểm nhìn](evidence/eight.webp) theo [mã phòng, hướng và tệp tải](evidence/rooms.json). Bếp mở sát mặt bàn, cảnh xa ở loggia còn nhòe. Ảnh cầu giữ ánh sáng lúc dựng.
- A0302 là căn 107 m², 2 phòng ngủ. Các căn chưa có nội thất đăng ký cần GLB và ảnh riêng từ bản vẽ đã xác minh. Khi thiếu dữ liệu, chọn bản vẽ, danh sách, hồ sơ hoặc lịch. Không cộng thêm diện tích loggia vào số công bố.

## Kiểm thử và giới hạn

- **Đã kiểm chứng** trên Windows với npm và lockfile tại `apps/web`. Build production, ESLint và TypeScript kết thúc mã 0. Vitest gồm 7 tệp, 86 ca đạt, 0 trượt, 0 bỏ qua. Nhóm hồi quy trong khi phát triển 16/16. Xem [ca nghiệp vụ](../../apps/web/tests/domain.test.ts), [ca showroom V4](../../apps/web/tests/e2e/frontend-v4.spec.ts) và [ca V3 được giữ](../../apps/web/tests/e2e/frontend-v3.spec.ts). Kết quả đầy đủ theo build ở phần đo bên dưới.
- **Đã kiểm chứng** qua Playwright. Chặn MP4 và WebM, đứng yên 15 giây riêng tại tháp, căn và phòng, giữ URL, không tự sang đích. Đổi A0302 sang B0402 khi phản hồi A còn chậm. Thử mã không tồn tại, sai phòng, mất ảnh cầu 404, không có WebGL, thử lại, đăng nhập và hủy. Đổi ý giữa lúc tách tầng, đóng khi ảnh đang nạp, kéo, nhấn nhanh, đổi tab, xoay, giảm chuyển động, mở lại trang. Khi đóng thẻ bằng Escape, focus trở về ghim Phòng khách.
- **Đã kiểm chứng** trong phạm vi [10 vòng mở và đóng](evidence/panorama-cycles.csv) ở 390 × 844. Đếm createTexture và deleteTexture của WebGL2 khi canvas đã gắn vào hộp thoại, thấy 1 texture khi mở và 0 khi đóng, còn hai canvas mô hình. Đây là phép đếm phạm vi hẹp, chưa đo bộ nhớ driver hay chứng minh không có rò VRAM. Bản ghi A, B, vòng lặp và thử công tắc được thực hiện trước bản sửa chỗ trống khi tải. Bộ ảnh cặp, 8 phòng, bảng route và hồi quy cuối được chạy lại sau sửa.
- **Đã kiểm chứng** trong mô phỏng. Hai người cùng giữ căn theo thứ tự trên một trạng thái chung, người thứ hai bị chặn và lượt giữ đầu được bảo toàn. Kiểm tra đổi giá sau báo giá, hết hạn, cọc, thanh toán lỗi và đối soát, hoàn, chuyển chuyên viên, yêu cầu phê duyệt, lịch sử, truy cập trực tiếp bị từ chối và chín vai trò demo. Dữ liệu lưu cục bộ. **Bị chặn** kiểm chứng xung đột đồng thời giữa hai trình duyệt vì không có máy chủ dùng chung.
- **Đã kiểm chứng** với 55 URL × 2 khổ màn hình trên Chrome. Không ghi nhận HTTP lỗi, sai đường dẫn, lỗi JavaScript hoặc tràn ngang. Đây là lượt mở, không bao phủ mọi thao tác hoặc từng quyền trên từng URL. Đã duyệt các ảnh tổng hợp và phóng riêng cảnh trọng tâm. **Chưa đạt** yêu cầu duyệt từng màn hình ở kích thước thật, từng tổ hợp bàn phím, trình đọc màn hình, phóng to, mọi điểm chạm 44 px và mọi góc che khuất ghim.
- **Đã kiểm chứng** [bảng số đo khi chụp](evidence/layout.csv). Chân trang từng nhảy lên trước khi tải, sau đó điều khiển mô hình đổi vị trí. Ở 390 px, tổng điểm dịch chuyển khi tải danh sách là 0,687 và tháp là 1,096 trước khi giữ chỗ. Sau sửa, tối đa 0,0035 trên cả 75 khung. Các số này cộng các lần dịch chuyển không do nhập liệu trong cửa sổ chụp, không phải số liệu người dùng thực. Ở ba khổ nhỏ, một ảnh lazy trong dải ảnh phụ bị ẩn không được tải. Đã xác minh hai bản đang hiển thị của cùng ảnh tải bình thường, không có 404.

## Kết quả trên mã 8124fba

**Đã kiểm chứng** [74/74 E2E](evidence/e2e.csv) trong 9,9 phút, 0 trượt, 0 bỏ qua, 1 worker Chromium. **Chưa đạt** khi chạy riêng [cùng bài đo trang đầu](../../apps/web/tests/e2e/performance.spec.ts) bằng Chrome hệ thống, 0/1 đạt, 1 trượt, 0 bỏ qua. Giữ nguyên ngưỡng 2.500 ms và CLS 0,1.

| Trình duyệt | LCP desktop, ms | LCP mobile giả lập, ms | CLS lớn nhất |
|---|---|---|---|
| [Chromium 159.0.8154.6](evidence/lcp-chromium.json) | 336 / 280 / 280 | 1.604 / 1.428 / 1.416 | 0,0034 |
| [Chrome 159.0.8154.108](evidence/lcp-chrome.json) | 1.056 / 308 / 300 | **5.416 / 2.968 / 2.992** | 0,0034 |

Production trên loopback, ba ngữ cảnh mới mỗi cấu hình, DPR 1. Desktop 1440 × 1000 không giới hạn. Mobile 390 × 844, CPU chậm 4 lần, độ trễ 100 ms, tải xuống 200.000 byte/s. Trace chẩn đoán trên Chrome cho thấy phần chữ lớn xuất hiện muộn, có cả yêu cầu ngoài ứng dụng. Chưa tách được nguyên nhân. Thử tải trước ảnh đầu không cải thiện ổn định nên bỏ. Cần đo riêng thời gian trả HTML, CSS chặn hiển thị, font và tài nguyên ngoài ứng dụng trên cấu hình sạch trước khi giảm chất lượng ảnh.

### Từ lúc nhấn Vào A0302 đến lúc ghim hiện

[Đo từng lượt](evidence/measurements.csv) · [Dữ liệu khung hình](evidence/visit.jsonl) · [Mã đo](../../apps/web/scripts/measure-visit.mjs). Chrome 159.0.8154.108 headless, Windows, ANGLE AMD Radeon Graphics D3D11, 1440 × 900, không giới hạn mạng hoặc CPU, localhost. Đã tải tháp trước khi nhấn. Năm ngữ cảnh mới và năm lượt mở lại trong cùng tab. Resource Timing vẫn ghi 6.675.999 byte truyền mỗi lượt cho GLB căn nên không khẳng định cache hiệu quả.

| 5 lượt mỗi nhóm, ms | Phản hồi DOM | Nhấn → khung căn đầu | Thời gian nâng | Nhấn → ghim, trung vị | Nhấn → ghim, lớn nhất | p95 khoảng khung | Khựng lớn nhất khi nâng |
|---|---:|---:|---:|---:|---:|---:|---:|
| Lạnh | 13–15 | 1000–2868 | 1493–1501 | 3040 | 8714 | 14,8 | 28,7 |
| Lặp lại | 9–13 | 973–1319 | 1487–1495 | 3061 | 3517 | 14,7 | 20,4 |

**Đã kiểm chứng** thời gian nâng dưới 2,5 giây và p95 dưới 33 ms trong mẫu cuối. Dùng phân vị theo thứ hạng gần trên của toàn bộ khoảng giữa các lần cập nhật bộ đếm khung khi nâng. Đây là lần gửi khung của ứng dụng, chưa đo lúc điểm ảnh xuất hiện trên tấm nền. Ghim tính ở khung kế sau khi có nút hiện. Phản hồi DOM đo thay đổi trạng thái, không đại diện INP.

**Chưa đạt** về chờ ban đầu. Lượt đầu mất 572 ms nhận mô hình, 150 ms giải mã, 757 ms tổng tải, 2.091 ms từ tải xong tới khung căn đầu theo bộ đếm nội bộ. Mốc cuối gồm cả khởi tạo, shader và texture, chưa đo riêng GPU. Tính từ nhấn, khung căn đầu ở 2.868 ms, bắt đầu nâng ở 7.216 ms và ghim hiện ở 8.714 ms. Đã dùng hàng rào đồng bộ WebGL2 để chờ GPU trước khi di chuyển. Lượt thử trước tối ưu từng khựng 1.505,7 ms, lượt trung gian còn một lần 273,2 ms. Không thể suy rộng 10 lượt cuối thành bảo đảm không khựng. Ưu tiên giảm chi phí khởi tạo lần hai khi đưa mô hình căn vào cảnh tháp và kiểm tra việc tái sử dụng texture giữa hai trình dựng.

| Mẫu balanced, lượt đầu | Dữ liệu mô hình, byte | Texture ước tính, byte | Texture | Lệnh vẽ | Tam giác |
|---|---:|---:|---:|---:|---:|
| Tháp đang tách, có căn ghép | 26.063.208 | 80.521.899 | 122 | 161 | 5.062.318 |
| Toàn căn | 12.779.140 | 76.120.064 | 64 | 120 | 1.693.970 |

Thống kê từ bộ đếm của từng trình dựng. Không cộng hai hàng để kết luận VRAM. Bản nhẹ của Stillwater và A0302 lần lượt 5.999.292 và 4.988.792 byte.

**Đã kiểm chứng** phép chiếu tại điểm đổi cảnh theo cùng quy ước mét. Căn giữ trục và tỷ lệ, tịnh tiến theo tâm ban công trong [bảng ánh xạ](../../apps/web/public/spatial-flagships/stillwater-interaction.json). Kiểm tra hai đầu ban công và tâm căn không thẳng hàng. Sai khác chiếu tính toán dưới 0,001 px, ngưỡng 9 px ở khung này. Các mốc được tính theo cùng phép biến đổi. **Chưa đạt** kiểm chứng độc lập bằng ba đỉnh thực đo của hai lưới, hướng Bắc ngoài thực địa và sai số khi quay ngược. Chiều về đã kiểm tra bằng thao tác và ảnh.

## Đánh giá mỹ thuật sơ bộ

**Chưa đạt**. Mỗi dãy ghi điểm trên 10 theo thứ tự tiêu chí, sau dấu bằng là tổng có trọng số trên 100. Đây là nhận xét từ ảnh và trình duyệt, chưa có chấm điểm của chủ dự án. Không dùng điểm thương mại bù cho nội thất hoặc dùng điểm giao diện bù lỗi nghiệp vụ và hiệu năng.

- **K** · Kiến trúc 20%, vật liệu và ánh sáng 25%, camera và định hướng 20%, phân cấp và thương hiệu 20%, thích ứng 15%.
- **G** · Bố cục dữ liệu 25%, dễ đọc 25%, phản hồi trạng thái 20%, thao tác 30%. Với ảnh thương mại, đánh giá bố cục gồm quan hệ giữa ảnh, tiêu đề và dữ liệu.
- **N** · Độ rõ dữ liệu 30%, hành động và phản hồi 25%, bố cục và chữ 20%, thích ứng 15%, thương hiệu 10%.

| Nhóm | Desktop | Màn dọc mô phỏng | Điểm cần cải thiện |
|---|---|---|---|
| G · Ảnh thương mại, trang đầu và dự án | 9 · 9 · 8 · 9 = **88,0** | 8 · 8 · 8 · 9 = **83,0** | Chuyển cảnh phụ trên dọc, cân lại chữ trên ảnh sáng |
| G · Tìm căn, lưu và so sánh | 8 · 8 · 8 · 9 = **83,0** | 8 · 8 · 7 · 8 = **78,0** | Phạm vi bộ lọc chưa luôn hiện trong khung nhỏ |
| G · Hồ sơ và mặt bằng | 9 · 9 · 8 · 8 = **85,0** | 8 · 7 · 8 · 8 = **77,5** | Nhãn chi tiết SVG trên điện thoại |
| G · Đăng nhập, liên hệ và lịch | 8 · 9 · 8 · 9 = **85,5** | 8 · 8 · 8 · 8 = **80,0** | Mật độ chữ khi bàn phím ảo bật chưa kiểm chứng |
| K · Sa bàn và tháp | 7 · 6 · 8 · 8 · 8 = **73,0** | 7 · 6 · 7 · 8 · 7 = **69,5** | Cây và bề mặt nước, độ sâu môi trường |
| K · Tách tầng và căn 3D | 7 · 7 · 8 · 8 · 8 = **75,5** | 7 · 7 · 7 · 8 · 7 = **72,0** | Mép sàn và diện tích căn trong khung |
| K · Panorama và nội thất | 7 · 7 · 8 · 8 · 8 = **75,5** | 7 · 7 · 7 · 8 · 8 = **73,5** | Độ chi tiết và hướng mở chưa đều giữa các phòng |
| N · Buyer | 9 · 9 · 8 · 8 · 9 = **86,5** | 8 · 8 · 8 · 8 · 8 = **80,0** | Khối tổng quan và lịch trên khung hẹp |
| N · Sales và CRM | 9 · 8 · 8 · 8 · 8 = **83,0** | 8 · 8 · 8 · 7 · 8 = **78,5** | Bảng nhiều cột, trạng thái phụ |
| N · Management | 9 · 8 · 8 · 8 · 8 = **83,0** | 8 · 8 · 8 · 7 · 8 = **78,5** | Mật độ phê duyệt và đối soát |

## Chạy lại và tắt V4

PowerShell tại `D:\ARVESSA\apps\web`. Dùng `npm.cmd ci` khi cần cài mới theo khóa. Giữ nguyên cùng cổng và hồ sơ trình duyệt để xem lại dữ liệu demo.

```powershell
$env:NEXT_PUBLIC_ARVESSA_V4 = '1'
npm.cmd run build
npm.cmd run start -- --port 3326
```

Mở cửa sổ thứ hai cũng tại `apps/web`. Cài Chromium bằng `npm.cmd run test:browser` nếu chưa có. Hai lệnh cuối cần Chrome hệ thống. E2E có thể sinh lại ảnh và JSON trong `docs/qa-evidence` theo quy ước cũ, cần giữ riêng các thay đổi đang làm ở đó.

```powershell
$env:ARVESSA_TEST_PORT = '3326'
$env:ARVESSA_BROWSER = ''
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run test:e2e -- --reporter=list
node scripts/measure-visit.mjs
$env:ARVESSA_BROWSER = 'chrome'
npm.cmd run test:e2e -- performance.spec.ts --reporter=list
```

V4 bật mặc định. Để trở về lối vào cổ điển, dừng máy chủ vừa chạy, đặt `$env:NEXT_PUBLIC_ARVESSA_V4 = '0'` rồi build và start lại. Để bật lại, đặt `'1'` rồi build và start. Không xóa dữ liệu trình duyệt. Phép thử dev đã so sánh nguyên trạng khách tiềm năng, lịch, căn, giữ chỗ và thanh toán bao gồm yêu cầu mới cho B0402. Cờ đổi trang đầu và lối vào showroom, vẫn giữ các sửa lỗi chung. Muốn đối chiếu nguyên bản V3, dùng mốc `7b9ad91` trong worktree riêng. Không dùng reset.
