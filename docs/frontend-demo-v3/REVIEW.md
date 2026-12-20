# ARVESSA · Đánh giá frontend V3

**Architecture · Vision · Experience**

[Video trình diễn 18,52 giây · MP4, 3,8 MB](evidence/Stillwater-A0302.mp4) · [Tổng quan](00-executive-summary.md) · [Đối chiếu tham chiếu](05-reference-analysis.md) · [Hiệu năng](15-performance-report.md) · [Kiểm thử](16-test-report.md) · [Các vấn đề còn mở](18-known-issues.md)

Mã giao diện của vòng này ở [01f60af](https://github.com/Shuuma4869/Arvessa-real-estate-platform/commit/01f60af12198bd02dd50243b865382295d5f1bc9). Mốc trước V3 là b6b6a4c. [Xem thay đổi của V3](https://github.com/Shuuma4869/Arvessa-real-estate-platform/compare/b6b6a4cd252265fa44feb71445ded0ba3ca65ae6...64e2fbbf700240b7b4c46bbb56a40a332cd1d794).

## Câu hỏi cho người đánh giá

Đánh giá độc lập ba nhóm bên dưới. Với mỗi đề xuất, nêu chi tiết nhìn thấy, ảnh hoặc đoạn mã liên quan, tác động tới người mua, thứ tự ưu tiên và cách kiểm chứng. Phân biệt điều quan sát được với giả thuyết. Nếu chưa phát được video, hãy ghi rõ giới hạn khi nhận xét chuyển động.

Đây là bản demo dùng dữ liệu mô phỏng. Ảnh đầu trang sử dụng hình ý tưởng. Mô hình trực tiếp dùng Three.js và GLB. Video đã cắt khoảng chờ và rút gọn các góc quay, giữ nguyên tốc độ chuyển động. Không dùng thời lượng bản dựng để suy ra tốc độ tải. Các tư liệu tham chiếu do chủ dự án cung cấp chỉ lưu trên máy nội bộ.

## 1 · Ảnh thương mại và bố cục

Ảnh trang chủ từ vòng V3 trước khi đổi nút vào trình diễn. Đối chiếu khả năng đọc tiêu đề, tỷ lệ công trình và tính nhất quán của hình minh họa với sa bàn.

![Trang chủ The Stillwater](evidence/after-home-1440.jpg)

[Mã trang đầu](../../apps/web/src/features/marketing/cinematic-hero.tsx) · [Nguồn media](../../apps/web/src/lib/media-manifest.ts)

## 2 · Từ tổng mặt bằng đến căn hộ

Màn hình tổng thể hiển thị các căn theo tháp và tầng. Tiếp đó, phần phía trên tháp A di chuyển để lộ căn hai phòng ngủ A0302. Tháp B giữ vị trí làm mốc.

![Bảng lọc trên sa bàn](evidence/metrics-site.jpg)
![Tách phần trên tháp A](evidence/wide-rise.jpg)
![Góc nhìn chuyển vào căn](evidence/wide-reveal.jpg)
![Bản vẽ và dữ liệu căn A0302](evidence/panels-plan1440.jpg)

[Tổng mặt bằng](../../apps/web/src/features/marketing/project-visuals.tsx) · [Mô hình](../../apps/web/src/features/spatial/flagship-canvas.tsx) · [Quỹ đạo camera](../../apps/web/src/features/spatial/flagship-flight.ts) · [Bản vẽ](../../apps/web/src/features/spatial/residence-plan.tsx)

## 3 · Nội thất và panorama

Xem lần lượt ánh sáng lúc hoàng hôn, chạng vạng, ban ngày và góc nhìn trong phòng. Ảnh cầu có ánh sáng cố định tại lúc dựng.

![Mô hình có ghim chọn phòng](evidence/wide-apt.jpg)
![Nội thất chạng vạng](evidence/wide-post-living.jpg)
![Nội thất ban ngày](evidence/wide-post-bedroom-1.jpg)
![Panorama phòng khách](evidence/wide-living.jpg)

| Khung dọc 390 × 844 | Chọn phòng | Xem panorama |
|---|---|---|
| ![Tháp A](evidence/portrait-tower.jpg) | ![Mô hình căn](evidence/portrait-apt.jpg) | ![Phòng khách](evidence/portrait-living.jpg) |

[Trình diễn](../../apps/web/src/features/spatial/residence-cinema.tsx) · [Điều khiển panorama](../../apps/web/src/features/spatial/panorama-canvas.tsx) · [Kiểm thử hành trình](../../apps/web/tests/e2e/frontend-v3.spec.ts)

## Điều kiện đánh giá

- Một lượt đo trên máy dùng AMD Radeon D3D11 ghi nhận 6,70 giây từ trước thao tác vào căn đến hết tách tầng ở 1440 × 900, gồm khoảng ngắt 2,48 giây. Đo khung dọc trên cùng máy, chưa thử điện thoại thật.
- Chromium đạt 66/66 trước lần chỉnh nhịp cuối. Chrome đạt 8/8 ca trọng tâm sau đó. Chưa có đánh giá mỹ thuật của chủ dự án.
- Chỉ đề xuất mở rộng sang dự án khác sau khi chủ dự án duyệt The Stillwater và A0302.
