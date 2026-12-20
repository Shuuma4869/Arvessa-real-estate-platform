# 05 · Ngôn ngữ hình ảnh và chuyển cảnh

Đã xem trực tiếp sáu ảnh, ảnh cắt lớp ngày 19/12 và video dọc trong ARVESSA_REFERENCES/Tham_chieu. [Bảng đối chiếu](03-current-state-assessment.md) ghi riêng khoảng cách từng màn hình. REF-02 gợi cách nhìn đồng thời tháp và quỹ căn. REF-03 cho thấy giá trị của một mã căn lớn cạnh bản vẽ có khoảng thở. REF-05 đặt nội thất giữa khung tối. Ảnh ngày 19/12 làm rõ chân tường, vải, mặt bàn và bóng tiếp xúc trên nền sáng. Chọn nền sáng để đọc biên và phòng nhỏ. Không lấy pixel, biểu trưng hay văn bản mẫu đưa vào app.

## Chuyển động trong 3d tham chiếu arvessa.mp4

H.264/AAC, 720 × 1280, 30 fps, 18,503 giây. Xem dải khung 2 fps và đoạn 1,4–2,9 giây ở 8 fps trong ref.jpg, ref-detail.jpg.

| Giây | Quan sát | Ứng dụng |
|---|---|---|
| 0–1,4 | Tiến vào nhãn 10B | Chọn A0302 và giữ tâm khi tiến |
| 1,5–2,2 | Khối phía trên nhấc lên, camera chúc xuống | Nâng phần trên tháp A, đưa A0302 vào đúng ô trước khi đổi hệ tọa độ |
| 2,4–3,9 | Phòng khách mở trên nền mờ | Xem trước tại ghim rồi mở tour |
| 4,1–5,9 | Trở về, chọn phòng ngủ | Ghi quỹ đạo để định hướng lại |
| 6–8 | Ngày đêm, bảng chọn | Cho người xem tự đổi ánh sáng mô hình |
| 9–11 | Chuyển cao độ sang căn khác | Giới hạn ở căn đã dựng |
| 11,5–14,5 | Cặp góc nội thất và spa | Chỉ hiển thị phòng có dữ liệu |
| 15–18,5 | Đóng lớp, lùi và hạ đến sảnh | Đóng lại tháp theo quỹ đạo ngược, góc sảnh nằm ở trình xem riêng |

## Nguồn đối chiếu web · 21/12/2026

| Nguồn | Điều áp dụng | Giới hạn |
|---|---|---|
| [Pyzhevsky](https://www.cssdesignawards.com/sites/pyzhevsky/51020/) | Giảm chữ quanh WebGL | Giải thưởng không đo tốc độ |
| [Silver Pinewood](https://www.cssdesignawards.com/sites/silver-pinewood-residences/48008/) | Thứ tự cảnh và dự án | Không mô phỏng thương hiệu |
| [Lum](https://www.behance.net/gallery/225936565/Lum-Residences-Real-Estate-Website-Design) | Thứ bậc chữ và khoảng trống | Case thiết kế chưa chứng minh thao tác |
| [Iceberg](https://www.archdaily.com/975329/iceberg-residential-building-rundzwei-architekten) | Đọc chiều sâu ban công qua bóng | Kiến trúc khác |
| [Aman](https://www.aman.com/residences) | Nhịp ảnh chậm | Cần thêm tồn kho |
| [Four Seasons](https://www.fourseasons.com/residences/) | Phân biệt điểm đến | Không sao chép hình ảnh |
| [OrbitControls](https://threejs.org/docs/pages/OrbitControls.html) | Camera và điểm ngắm | Phải xử lý chuyển cảnh riêng |
| [Three panorama](https://threejs.org/examples/webgl_panorama_equirectangular.html) | Chiếu ảnh cầu | Không có thị sai khi di chuyển |
| [R3F](https://r3f.docs.pmnd.rs/advanced/scaling-performance) | Vẽ lại khi thay đổi | Áp dụng ý tưởng vào Three thuần |
| [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) | Chọn mốc kích hoạt | Không thêm thư viện khóa cuộn |
| [WAI carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) | Điều khiển rõ và dùng bàn phím | Cần kiểm tra đọc màn hình riêng |
| [web.dev](https://web.dev/articles/lazy-loading-video) | Poster và hoãn tải phim | Chưa có phim duyệt |
| [Intersection Observer](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API) | Ngừng phát ngoài vùng nhìn | Phải xét thêm tab ẩn |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Tương phản, focus, thao tác | Quét tự động không chứng nhận |
| [model-viewer](https://modelviewer.dev/examples/loading/) | Chọn thời điểm mở 3D | Không áp API trực tiếp |
| [Matterport](https://matterport.com/discover) | Định hướng giữa toàn cảnh và phòng | Không có dữ liệu quét thực địa |

Không dùng kết quả tìm kiếm FWA, Dezeen hoặc trang hướng dẫn Blender chưa truy cập được làm căn cứ đánh giá.

## Đối chiếu bổ sung theo video và bốn hình đích

Mở `.agent-work/v3/review.html` trên máy dự án. Cột tham chiếu đọc file trực tiếp từ Tham_chieu. Không phân phối hình và phim tham chiếu trong ứng dụng. Video quay bằng trình duyệt, không thay thế mô hình.

| Đích | Khung ARVESSA trong .agent-work/v3 | Khác biệt còn lại |
|---|---|---|
| Tách căn trên mặt đứng | wide/rise.jpg, wide/reveal.jpg, portrait/rise.jpg | Giữ tháp B làm mốc. Tháp A thấp hơn tòa nhà trong phim. Sàn cạnh A0302 còn trống |
| REF-02 | panels/site1440.jpg, panels/unit390.jpg | Dịch tâm chiếu để thấy cả tháp và bảng quỹ căn. Khối xung quanh đơn giản, thiếu địa hình thực |
| REF-03 | panels/plan1440.jpg, panels/plan390.jpg | Giữ mã căn thật và hai phòng ngủ. Nét tường rõ, hình nội thất phẳng hơn ảnh mẫu |
| REF-05 | wide/post-living.jpg, wide/apt.jpg | Ánh đèn cục bộ, nền tím than và sơ đồ định vị. Thông tin tài chính ở hồ sơ căn, chưa đạt chiều sâu ánh sáng mẫu |
| Căn sáng ngày 19/12 | wide/post-bedroom-1.jpg, metrics/plate1440.jpg, art/final.png | Vân gỗ, phản xạ, thiết bị và vải còn ít biến thiên. Không sao chép kết cấu căn mẫu sang A0302 |
| Trở về | wide/end.jpg, portrait/end.jpg | Trả camera về vị trí trước khi tách, chưa có cú hạ máy riêng đi bộ vào sảnh |
