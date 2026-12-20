# 11 · Nguồn dựng và bản cắt lớp

Giữ `assets/spatial-sources/Stillwater-b69f02f8804c.blend` và `A0302-006ba7a060f7.blend`. Đối chiếu SHA theo manifest trước khi dựng. Nguồn vật liệu và mô hình trong [CREDITS](../../apps/web/public/spatial-flagships/CREDITS.md), gồm Poly Haven CC0, ambientCG Marble014 CC0 và GlamVelvetSofa của Eric Chadwick / Wayfair theo CC BY 4.0. Giữ tác giả, liên kết và thông tin biến đổi khi phân phối.

## Phiên dựng trên máy

Từ thư mục gốc với Blender 5.3.0 trên PATH, chạy `blender -b --disable-autoexec --python tools/archviz-v3/dollhouse.py -- final`. Dùng thư mục đầu ra trống hoặc lưu riêng phiên trước nếu cần giữ các lần thử. [Script](../../tools/archviz-v3/dollhouse.py) xử lý cảnh A0302 từ bản packed. Cắt bớt tường gần, ẩn chi tiết che nội thất, thay đổi điểm lấy mẫu UV từng tấm sàn gỗ, thêm mặt đón bóng và nguồn sáng diện rộng. Giữ bố trí nội thất.

Cycles CPU, 2080 × 1658, 28 mẫu, adaptive threshold 0,02, khử nhiễu, HDRI kloofendal_48d_partly_cloudy_puresky, AgX Medium High Contrast, EV +0,35, 90 mm, camera (20,912 / −31,972 / 35,065). Render 126,74 giây. Xem `.agent-work/v3/art/{orig,soft,final}.png`, final.json và A0302-v3-cutaway.blend. FFmpeg WebP chất lượng 91, 216.902 byte tại `apps/web/public/spatial-flagships/A0302-cutaway-v3.webp`. Xem /showroom?scene=A0302&view=photo.

## Giới hạn

Chỉ bản cắt lớp mới được render lại. Stillwater-day, Stillwater-golden, Stillwater-aerial, các ảnh mắt người, GLB và tour hiện hữu giữ nguyên. Không đưa ảnh mới vào mặt hình học. Bề mặt kính, tiếp giáp tường, nếp vải, đồ rời và bóng gián tiếp ở WebGL chưa đạt độ tinh của ảnh 19/12. Muốn nâng tiếp cần nguồn kiến trúc có kích thước đối chiếu, đồ nội thất PBR được phép phân phối, kiểm tra UV, bake ánh sáng và duyệt các camera đồng bộ trước khi xuất toàn bộ tour.
