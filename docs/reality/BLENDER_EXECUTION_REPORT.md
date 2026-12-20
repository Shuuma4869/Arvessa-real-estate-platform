# Môi trường thực thi
Windows, D:/Blender/blender.exe 5.3.0, build 02f0899d78e3. Ryzen 7 6800H, 16 luồng, RAM 16.313.639.488 byte. WMI báo Radeon tích hợp 536.870.912 byte bộ nhớ adapter, dung lượng chia sẻ thay đổi theo tải. Ổ D còn 78.986.403.840 byte lúc kiểm tra. Cycles liệt kê CPU và HIP. Đã sử dụng bpy, ghi, mở lại .blend, đọc pixel PNG 320 × 200 và kiểm tra header, mesh GLB trong .agent-work/reality. [Bằng chứng](evidence/environment.json). Chạy lại bằng `D:/Blender/blender.exe -b --factory-startup --python-exit-code 1 -P design/spatial/reality-smoke.py`. Hai tệp đóng gói trong assets/spatial-sources đều mở được trên 5.3, gồm 7.532 và 1.026 đối tượng mesh.

## Tái lập

Chạy lần lượt từ gốc dự án bằng PowerShell. Hai nguồn đã đóng gói nằm cục bộ trong assets/spatial-sources. Script xác minh SHA-256 trước khi mở, chỉ sửa scene trong bộ nhớ. Các file WebP và JSON cùng tên nằm trong evidence. Thêm --draft sau dấu -- để xuất ảnh kiểm tra vào .agent-work/reality.

    & D:/Blender/blender.exe -b --factory-startup --python-exit-code 1 -P design/spatial/reality-render.py -- exterior blue aerial dollhouse plan living kitchen panorama

Cycles CPU, 12 luồng, AgX, 32 mẫu, khử nhiễu, tối đa 6 lần nảy. Phối cảnh 1440 × 900, mặt cắt 1440 vuông, panorama equirectangular 2048 × 1024. Ảnh thử dùng 4 mẫu. Các [thời gian render và mã kiểm tra](evidence/lighting.json) phân biệt ảnh sẵn có với tám ảnh mới. Vị trí 48 nguồn sáng kiểm tra theo mã căn. Camera panorama tại (3,8 m / −6,8 m / 1,55 m) trong hệ Blender.

[Danh mục tài sản, tác giả và giấy phép](../../apps/web/public/spatial-flagships/CREDITS.md) · [Khóa nguồn](../../design/spatial/assets.lock.json) · [HDRI ngoài trời](../solar-architecture/visual-asset-audit.md) · [Nguồn Blender](evidence/sources.json). Vật liệu sofa Wayfair giữ màu nhung xanh, có chỉnh phản xạ vải khi render. Pipeline xuất web kế thừa [export-web.py](../../design/spatial/export-web.py). Không xuất lại toàn bộ GLB trong đợt này. Mặt bằng có nội thất là bản sao từ plan.webp.

## Lớp hình học dùng trong căn A0302

    & D:/Blender/blender.exe -b --factory-startup --python-exit-code 1 -P design/spatial/export-walk-shell.py

Từ cùng bản đóng gói, chọn tám mesh bị ẩn ở mặt cắt, xoay cửa chính về tư thế đóng, xuất GLB không nhúng lại texture. Vật liệu được nối theo tên khi tải. Render nền riêng tại điểm đứng ban công với Cycles CPU, 24 mẫu, khử nhiễu, 2048 × 1024. Loại toàn bộ nội thất và lan can khỏi nền. [Script](../../design/spatial/export-walk-shell.py).
