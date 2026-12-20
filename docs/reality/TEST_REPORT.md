# Kết quả kiểm thử tại máy

Mã ứng dụng cb48b60. [Kết quả và thời gian từng tình huống](evidence/qa.json) · [Dữ liệu trang](evidence/final/measurements.json) · [Mốc trước](evidence/baseline/measurements.json).

| Nhóm | Kết quả |
|---|---|
| Kỹ thuật | Next production build, tsc, ESLint và 81 kiểm thử Vitest thành công. |
| Nghiệp vụ | 61 kịch bản Chromium qua trên 127.0.0.1 cổng 3098. Gồm Buyer, CRM, Management, đặt lịch, giữ chỗ, thanh toán mô phỏng, hoàn tiền và phục hồi. Bộ chạy đặt trong thư mục QA riêng để giữ ảnh kiểm thử lịch sử. |
| Chọn căn | [48 mã](evidence/inventory.json) trên hai tháp. Chọn căn lân cận trước, rê chuột và bấm vào tâm ô mục tiêu trên canvas, đối chiếu mã và đường dẫn. Chưa phủ mọi điểm biên ở góc xiên. |
| A0302 | Kiểm tra 8 nút phòng trên mặt bằng, chọn phòng, ẩn nhãn, đổi camera cận và camera đứng, mở tour phòng khách ở 1440 và 390 px. |
| Hình ảnh | Kiểm tra riêng [so sánh](VISUAL_COMPARISON_REPORT.md). Điểm mỹ thuật chờ chủ dự án. |
| Hiệu năng | [Đo trên Radeon và SwiftShader](PERFORMANCE_REPORT.md). Chưa xác minh trên điện thoại vật lý. |
| Trợ năng và bố cục | 8 trang × 11 chiều rộng từ 320 đến 2560 px. Không tràn ngang hay pageerror trong mẫu. 16 lượt axe ở 390 và 1440 px không ghi nhận vi phạm với bộ lọc WCAG A/AA 2.0 và 2.1. Chưa kiểm tra thủ công bằng trình đọc màn hình. |
| Phục hồi | [10 kịch bản mô phỏng](evidence/runner.json), có mất phiên, thiếu chứng cứ, khóa trùng, giới hạn tuần và cổng duyệt. CLI ChatGPT đã thực thi một lệnh kiểm tra và nối lại phiên. |

Tái kiểm tra với ứng dụng production đang chạy. Từ gốc repo, chạy npm.cmd run typecheck, npm.cmd run lint, npm.cmd test, npm.cmd run build. Đặt ARVESSA_TEST_PORT=3098 và ARVESSA_VIEWPORT_EVIDENCE=docs/reality/evidence/final/ trong môi trường. Chạy node apps/web/scripts/verify-reality.mjs, node apps/web/scripts/verify-architectural-release.mjs và npm.cmd run test:e2e. Các lệnh thu ảnh sẽ ghi lại bằng chứng, nên dùng bản sao QA nếu cần giữ mốc.

## Kiểm tra bổ sung d1f3fd2

Build, typecheck, lint, 81 kiểm thử Vitest và kiểm tra 48 ô chọn đã chạy lại. Thêm một kịch bản Chromium chặn GLB bao che, chuyển về toàn căn, tải lại, kiểm tra giữ vị trí ban công và không tải lặp. [Kiểm thử điểm đứng](../../apps/web/scripts/verify-walk.mjs) chặn riêng ảnh nền và kiểm tra khôi phục tại bếp. Đặt PLAYWRIGHT_BROWSERS_PATH trỏ đến .agent-work/browsers rồi chạy node apps/web/scripts/verify-walk.mjs. [16 kết quả cho tám vị trí](evidence/stations.json). CI toàn nhánh xem tại [PR 1](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1/checks).
