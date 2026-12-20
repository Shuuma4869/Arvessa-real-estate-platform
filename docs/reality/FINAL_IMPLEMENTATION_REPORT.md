# ARVESSA · Bản duyệt hai cảnh

**Chờ duyệt mỹ thuật trước P13.** Đây là hồ sơ của phiên bản thử nghiệm. Chưa hoàn thành mở rộng nhiều loại căn hoặc nghiệm thu cuối P14. Không có thay đổi backend, merge hay khóa phát hành.

[Phòng duyệt](review.html) · [Cách chạy và các màn hình](DEMO_GUIDE.md) · [Phiếu duyệt](UAT_CHECKLIST.md)

- Nhánh design/arvessa-flagship-visual-v2, [PR 1 và trạng thái CI theo commit](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1/checks). Mốc trước cập nhật cd0b128. Các commit cf459bb và d2c3d5c thêm HDRI và giữ lựa chọn sau kéo, 880f146 thêm runner, e1eaf70 tạo ảnh Cycles, cb48b60 sửa camera mặt sau, mặt bằng và điểm đứng trong phòng.
- Mốc d1f3fd2 bổ sung lớp trần, tường và nền vườn chỉ tải khi đứng trong căn. [So sánh cả tám vị trí](evidence/stations.webp).
- [Nguồn Blender và thông số](BLENDER_EXECUTION_REPORT.md). Mở tại D:/ARVESSA/assets/spatial-sources/Stillwater-b69f02f8804c.blend và D:/ARVESSA/assets/spatial-sources/A0302-006ba7a060f7.blend. [Tệp GLB](../../apps/web/public/spatial-flagships/) · [Ảnh cầu đang dùng](../../apps/web/public/spatial-flagships/tour/) · [Render mới và ảnh chụp](evidence/).
- [Mục tiêu](VISUAL_TARGET_SPECIFICATION.md) · [Đối chiếu trước và sau](VISUAL_COMPARISON_REPORT.md) · [Hiệu năng](PERFORMANCE_REPORT.md) · [Kiểm thử](TEST_REPORT.md) · [Giới hạn](KNOWN_LIMITATIONS.md).
- [Cơ chế tiếp tục](RUNNER.md) và [trạng thái khởi đầu](CHECKPOINT.json). PASSED trong hàng đợi chỉ xác nhận tiêu chí kỹ thuật ghi trên từng dòng. Quyết định mỹ thuật và nhân rộng còn để trống.
