# ARVESSA · Flagship Frontend Demo V3

> **Cập nhật sau bàn giao** · Chủ dự án đã cho phép push mỗi đợt hoàn thành lên nhánh riêng `nguyen-trong-tuan/frontend-demo`. Các ghi chú về việc chưa push bên dưới mô tả thời điểm bàn giao 64e2fbb. PR #1 và main được giữ nguyên. Xem [bản đánh giá trên GitHub](REVIEW.md).

**Architecture · Vision · Experience**

**PARTIALLY IMPLEMENTED · Sẵn sàng xem thử trên máy. Chờ duyệt mỹ thuật The Stillwater và A0302.** Chưa xác nhận đạt chất lượng video tham chiếu hay độ chân thực của hình nội thất ngày 19/12.

## Xem trong một phút

1. Mở [Trình diễn 3D](http://127.0.0.1:3317/showroom?view=cinema), chọn **Tự trình diễn**. Quan sát mặt đứng tháp A, khoảnh khắc tách tầng, ánh sáng trong căn hộ, bốn phòng và đoạn hạ tháp. Nếu máy đang giảm chuyển động, chọn **Vào A0302** để tự đi từng bước.
2. Xem [tổng mặt bằng](http://127.0.0.1:3317/projects/stillwater?view=district#masterplan), lọc tầng 3 và chọn A0302. Đổi góc máy, kiểm tra quỹ căn rồi mở [bản vẽ](http://127.0.0.1:3317/properties/A0302?view=plan#residence).
3. Mở `D:/ARVESSA/.agent-work/v3/review.html` để so với video và bốn ảnh. Bản dựng ARVESSA-18s.mp4 chọn 18,52 giây từ bản quay thật, đã cắt thời gian chờ và rút gọn từng góc, giữ tốc độ di chuyển. Hai bản liên tục wide/ARVESSA.mp4 và portrait/ARVESSA.mp4 bỏ phần đầu trước khi thấy tháp. Bản ghi từ lúc vào trang là full.webm trong mỗi thư mục.

## Ba nhận xét độc lập

| Hạng mục | Đã thực hiện | Chưa đạt |
|---|---|---|
| Ảnh thương mại | Giữ 22 nguồn PNG, phân biệt ảnh ý tưởng với phối cảnh từ mô hình, đưa mặt hồ và tháp lên bìa | Góc chụp và cấu trúc công trình chưa đồng nhất giữa thư viện ý tưởng và GLB |
| Kiến trúc | Xoay mô hình thật, nhãn theo tháp, thẻ quỹ căn, chuyển động tách riêng tháp A | Còn sàn trống ngoài phạm vi A0302, địa cảnh đơn giản, mất thời gian chuẩn bị cảnh đầu |
| Nội thất và tour | Dùng lại bố cục 107 m², hai phòng ngủ. Có bản cắt lớp Cycles mới, ánh sáng cục bộ, sơ đồ chỉ phòng, tour ảnh cầu | Cần chi tiết vải, bóng tiếp xúc, kính và vật liệu tốt hơn. Ảnh cầu giữ ánh sáng khi render |

**Kỹ thuật** · Đã build production, typecheck, lint, 84 kiểm thử đơn vị và thành phần. Suite Chromium 66/66 trước lần chỉnh nhịp cuối, sau đó chạy lại 8/8 ca trọng tâm trên Chrome. [Phạm vi kiểm thử](16-test-report.md) và [số liệu](15-performance-report.md) ghi riêng các lần chạy. LCP mobile của Chrome từng vượt ngưỡng.

**Đánh giá biên tập** · [76/100](17-visual-quality-scorecard.md), dưới mục tiêu đề xuất 95. Không có tổng điểm gốc đủ bằng chứng. Chủ dự án duyệt riêng từng nhóm bằng [checklist](19-owner-acceptance-checklist.md).

**Git** · Nhánh local nguyen-trong-tuan/frontend-demo. SHA giữ nguyên khi đổi tên. Remote còn gắn PR #1 nên giữ nguyên. Chưa push, merge, triển khai, tải nguồn ra ngoài hoặc mua tài nguyên. [Bàn giao và ma trận yêu cầu](20-final-handover.md) · [Danh sách tệp](changed-files.md) · [Rủi ro](18-known-issues.md).
