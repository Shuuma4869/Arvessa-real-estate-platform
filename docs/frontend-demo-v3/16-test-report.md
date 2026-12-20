# 16 · Phạm vi kiểm thử

Bản chạy local ngày 21/12/2026 theo giờ máy. Tên thư mục bằng chứng tính từ `D:/ARVESSA/.agent-work/v3`. Các số production 3–6 là thứ tự build tại máy, không phải release.

| Lần chạy | Kết quả | Phạm vi và bằng chứng |
|---|---|---|
| Production 3 | PARTIALLY IMPLEMENTED | Chrome 63/64, LCP mobile vượt 2,5 s (chrome3.log). Chromium 63/64, độ phân giải sau kéo chưa phục hồi (verified.log). Firefox và WebKit mỗi trình duyệt 1 ca xuất bản vẽ, đăng ký tư vấn |
| Production 4 | VERIFIED | Sau sửa 6afe4b9, ba ca kéo chọn căn, luồng đến CRM, trở lại từ tour đều đạt (closing.log) |
| Production 5 | VERIFIED | Chromium 159, 66/66 trong 6,9 phút (suite5.log). Bao gồm 9 vai trò, Buyer, CRM, Management, giữ chỗ và thanh toán mô phỏng, hoàn tiền, phê duyệt, phân quyền, navigation, khôi phục dữ liệu, WebGL, bàn phím, trợ năng và kiểm tra hiệu năng. Kết quả đo trong lab5/performance.json |
| Production 6 · 01f60af | VERIFIED | Next.js 16.4.6 build 26/26 (build6.log), typecheck, lint, Vitest 84/84 trong 7 file (typecheck-8, lint-8, test-8). Chrome 8/8 trong 42,4 giây, frontend-v3.spec.ts và flagship.spec.ts (journey6.log) |
| Production 6 · trình diễn | VERIFIED | Chrome, AMD Radeon D3D11, 1440 × 900 và 390 × 844. Thử vào căn, đổi ánh sáng, góc trên, ghim phòng khách, chuyển phòng, Escape, trả về tháp, đi thẳng tới sa bàn, thu nhỏ. Camera trở lại tọa độ ban đầu tới hai chữ số thập phân. Không ghi nhận pageerror hoặc lỗi console trong hai lượt metrics.log |
| Production 6 · tự chạy | VERIFIED | wide.log và portrait.log ghi các mốc tách, xem phòng khách, phòng ngủ 1, bếp, logia, hạ tháp. File H.264 xuất bằng FFmpeg. Video ngang 37,68 giây và dọc 38 giây. Đã xem dải khung và kiểm tra phát trong review.html |

## Phân biệt các bộ ảnh

- compare.html có 91 cặp ảnh của 13 màn hình trên 360, 390, 768, 1024, 1366, 1440 và 1920 px. Ảnh trước từ b6b6a4c, ảnh sau thuộc vòng V3 trước khi bổ sung trình diễn. Không thay bộ gốc bằng ảnh mới.
- panels/ chụp tổng thể, căn được chọn và bản vẽ trên production 5. metrics/ chụp trực tiếp tổng mặt bằng, trạng thái A0302 và góc trên đã sửa trên production 6. wide/ và portrait/ có các mốc chuyển cảnh trên production 6.
- review.html đọc file tham chiếu trực tiếp trên ổ D, không chép vào public. Đã giải mã 14 ảnh và thử phát hai kích thước cùng bản gốc trong Chrome. Xem review-proof.jpg.
- File QA do suite ghi trong docs/qa-evidence được giữ bản mới tại lab5 và trả bản lịch sử về đúng nội dung ban đầu. Bản ghi thô nằm ngoài Git. Sau khi chủ dự án cho phép push, 12 ảnh chọn lọc và một bản dựng nén được cung cấp trong [trang đánh giá](REVIEW.md).

## Giới hạn

Chưa chạy lại cả 66 ca sau chỉnh nhịp, mặt cắt riêng tháp A và sơ đồ nhỏ. Các ca trọng tâm, đo thủ công bằng script và bản ghi bổ sung kiểm tra các điểm này. Chưa có kết quả toàn bộ trên Firefox, WebKit, thiết bị di động thật và CI của nhánh local. Chưa xác nhận khắc phục ngưỡng LCP Chrome. [Điều kiện đo](15-performance-report.md) và [đánh giá hình ảnh](17-visual-quality-scorecard.md) được ghi riêng.
