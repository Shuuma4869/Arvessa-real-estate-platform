# Kiểm tra bản nâng cấp ARVESSA

## Trình xem kiến trúc

Đo trên Windows với Chromium 159.0.8154.6, Ryzen 7 6800H và GPU Radeon, qua bản production trên loopback. Mỗi cấu hình chạy ba lượt xoay 30 giây sau một giây khởi động. FPS lấy từ khoảng thời gian giữa các khung requestAnimationFrame khi đổi góc máy và vẽ lại. Light dùng viewport cảm ứng 390 × 844 giả lập trên cùng GPU. Thời gian tải là một cặp quan sát lạnh/ấm cho mỗi cảnh ở tier tự chọn.

| Cảnh | Tier | GLB tải (MB thập phân) | Khung đầu lạnh / ấm (ms) | FPS trong ba lượt | p95 thời gian khung (ms) |
| --- | --- | ---: | ---: | ---: | ---: |
| Stillwater | balanced | 23.85 | 3011 / 1721 | 60.0–60.0 | 18.0–18.0 |
| Stillwater | high | 32.59 | — | 60.0–60.0 | 18.2–18.2 |
| A0302 | balanced | 11.04 | 1353 / 847 | 60.0–60.0 | 17.9–18.0 |
| A0302 | high | 23.25 | — | 60.0–60.0 | 18.0–18.2 |
| Stillwater | light | 6.20 | 1021 / 630 | 60.0–60.0 | 17.7–17.9 |
| A0302 | light | 4.52 | 746 / 491 | 60.0–60.0 | 17.8–17.8 |

Dung lượng Stillwater gồm GLB nền và lớp kiến trúc, cảnh quan bổ sung. HDRI phòng trưng bày dùng thêm 349.849 byte. Cột dung lượng chỉ tính mô hình. Chế độ High tải theo yêu cầu. Mỗi cảnh đã được chọn bằng raycast, thử mất WebGL context và khôi phục lựa chọn. Có kiểm tra đổi cảnh, bàn phím, giảm chuyển động và chế độ xem ảnh khi trình duyệt thiếu WebGL. [Số đo thô và GPU](evidence/realtime/runtime.json) · [Ảnh showroom phía khách](evidence/customer/checks.json)

## Coverflow

Trong phép đo riêng cho năm lần chọn thẻ ở mỗi phiên, năm phiên Chromium mới ghi nhận 72 ms ở p75 trên bản 93329f9 và 48 ms ở bản nâng cấp. Mỗi phép đo có 25 tương tác do người thử mô phỏng bằng Playwright. Chỉ số tính trên Event Timing có ngưỡng ghi 16 ms. Các góc thẻ cập nhật bằng CSS từ một giá trị kéo được ghi tối đa một lần mỗi khung hình. Nền chuyển màu dùng một atlas WebP 11.490 byte. [Mẫu gốc](evidence/coverflow-baseline.json) · [Mẫu mới](evidence/coverflow-final.json) · [Kiểm tra che khuất và thao tác kéo](evidence/public/public-checks.json)

Phép đo toàn trang trong bộ hồi quy dùng hai lượt chọn thẻ sau lần tải lạnh, trên ba phiên desktop và ba phiên mobile có giới hạn mạng/CPU. Các chỉ số của hai phương pháp cần được đọc riêng.


| Profil | p75 sự kiện 93329f9 → mới | LCP lớn nhất trong ba lượt mới | CLS lớn nhất |
| --- | ---: | ---: | ---: |
| Desktop | 296 → 120 ms | 244 ms | 0.0538 |
| Mobile mô phỏng, CPU 4×, RTT 100 ms | 72 → 48 ms | 1480 ms | 0.0000 |

Mỗi profil có 18 sự kiện được ghi. Dữ liệu phòng máy dùng trình duyệt mới cho từng lượt. [Số liệu toàn trang](evidence/page-performance.json)

## Nguồn, chi phí và giới hạn

Bản High A0302 tại 93329f9 có 9,00 MB ảnh nhúng và 9,09 MB phần còn lại. Trước đó tại eebc5b8, hai phần tương ứng là 6,35 và 6,48 MB. Với Stillwater, ảnh nhúng tăng từ 6,58 lên 9,93 MB, phần còn lại tăng từ 20,09 lên 21,82 MB. A0302 High hiện có thêm ghế, đèn, vải và thiết bị vệ sinh. Stillwater dùng lớp chi tiết riêng bên trên GLB nền. [Kích thước theo cấu trúc GLB](evidence/glb-baselines.json) · [Kiểm định A0302](a0302-production.md)

Tệp Light A0302 đã giảm từ 6.320.652 xuống 4.523.748 byte so với 93329f9. Ảnh so sánh trên cùng góc máy và bằng chứng giữ hình học được lưu cùng báo cáo. [Đối chiếu A0302 Light](evidence/a0302-light-comparison.webp)

## Nghiệm thu

Chủ dự án có thể xem song song sáu ảnh tham chiếu và bản mới, kiểm tra cận cảnh vải, nội thất, kính và cảnh quan trong [phòng duyệt](review.html). Các ảnh lấy từ cảnh Cycles và bản WebGL có giới hạn ánh sáng khác nhau. A0302 có cảnh riêng. 83 căn còn lại dùng các mẫu không gian minh họa. Hai thiết bị Android và iPhone thật đang chờ kiểm tra bằng [quy trình mạng nội bộ](device-lan.md). [PR #1 và trạng thái CI](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1/checks)
