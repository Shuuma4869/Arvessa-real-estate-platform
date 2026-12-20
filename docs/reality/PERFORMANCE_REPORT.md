# Hiệu năng quan sát được

Windows, Ryzen 7 6800H, Chromium 159, localhost. [Kéo con trỏ liên tục](../solar-architecture/evidence/walkthrough/setting-drag.json) trong khoảng 12 giây. Một lần mỗi cấu hình D3D11. Tốc độ tính theo số khung ứng dụng đã vẽ trong cả khoảng, có độ trễ điều phối input. Thời gian khung trung bình suy từ khoảng đo, không phải thời gian GPU.

| Rộng | Cảnh | MB GLB | Khung đầu ms | Khung/s | ms/khung |
|---|---|---:|---:|---:|---:|
|1440|Ngoài trời|26,06|5215|28,18|35,48|
|1440|Sa bàn|26,06|1860|29,11|34,35|
|390|Ngoài trời|6,76|1822|29,47|33,94|
|390|Sa bàn|6,76|727|29,34|34,09|

[SwiftShader](../solar-architecture/evidence/walkthrough/setting-drag-default.json) chỉ 0,83–0,91 khung/s trên hai cảnh 1440. Nên trình diễn bằng trình duyệt có tăng tốc phần cứng. Nếu thiếu WebGL, mở ảnh Cycles và mặt bằng. Không dùng số đo mô phỏng để cam kết tốc độ trên điện thoại.

[Mốc Solar khi xoay tự động](../solar-architecture/evidence/realtime/runtime.json) đo bằng phương pháp khác. Cùng GLB balanced, heap JS sau mở nguội 12,32 MB cho Stillwater và 32,10 MB cho A0302. Texture ước tính lần lượt 78,42 và 76,82 MB. Cấp nhẹ 22,42 và 20,26 MB texture. Mô hình A0302 12,78 MB balanced hoặc 4,99 MB light. Không đo VRAM toàn tiến trình. Chưa chuyển sang KTX2 hay bake lại toàn bộ ánh sáng.

Ngân sách đề xuất cho vòng tiếp theo trên cùng máy là dưới 7 MB GLB cho cấp nhẹ, dưới 27 MB cho balanced, tối thiểu 30 khung/s khi kéo, khung đầu dưới 3 giây. Ngoại thất còn chậm ở lần mở đầu và tốc độ kéo chưa đạt mức đề xuất. Cần đo lặp với cache nguội và kiểm tra máy thật trước khi đổi texture.

Mốc d1f3fd2 chỉ tải thêm [GLB bao che](../../apps/web/public/spatial-flagships/A0302-shell.glb) 84.012 byte và [ảnh nền](../../apps/web/public/spatial-flagships/A0302-garden.webp) 289.140 byte khi mở Trong phòng. Tổng tăng 373.152 byte trên đĩa. Các số đo xoay ở trên chưa tính phần này.
