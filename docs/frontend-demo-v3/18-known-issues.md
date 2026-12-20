# 18 · Sổ rủi ro và công việc còn lại

| Ưu tiên | Trạng thái | Rủi ro | Xử lý và người quyết định |
|---|---|---|---|
| Cao | PARTIALLY IMPLEMENTED | LCP mobile của Chrome vượt 2,5 giây, TBT cao | Kỹ thuật đối chiếu trace profile sạch, kiểm thiết bị thật và tối ưu phân phối ban đầu |
| Cao | BLOCKED | Nhánh nguồn còn phục vụ PR #1 | Chủ dự án duyệt phương án xuất bản, giữ remote đến lúc đó |
| Cao | BLOCKED | Chưa duyệt quyền gửi nguồn ngoài, giá và gói | Chủ dự án duyệt danh sách file và hạn mức trước khi sản xuất |
| Cao | PARTIALLY IMPLEMENTED | Ảnh ý tưởng, render và WebGL khác vật liệu, hình khối | Mỹ thuật so sánh ba lớp độc lập, chủ dự án duyệt hai cảnh mẫu trước khi mở rộng |
| Trung bình | PARTIALLY IMPLEMENTED | Hai GLB độc lập, thời gian giải mã rõ khi chuyển | Giữ báo tải và ảnh chờ. Thử nạp theo ý định với giới hạn bộ nhớ. Không tải mọi GLB cùng lúc |
| Trung bình | PROPOSED | Ghim nhỏ khi xoay, người dùng có thể chọn nhầm | Kiểm tra trên iOS/Android, tiếp tục giữ lựa chọn phòng ngoài canvas |
| Trung bình | UNKNOWN | Chưa có đo thiết bị vật lý, trợ năng bằng trình đọc và độ bền phiên kéo dài | QA chạy ma trận thiết bị trước khi ra mắt |
| Thấp | HISTORICAL | npm ls liệt kê @emnapi/runtime và @img/sharp-wasm32 extraneous | Giữ môi trường hiện có. Đối chiếu lần cài sạch trong CI |
| Thấp | UNKNOWN | Chưa tìm thấy tệp riêng Master Project Context & Knowledge Transfer | Đối chiếu với người phụ trách khi xuất hiện |

Ứng dụng là demo phía trình duyệt. Không có thanh toán thật, không đồng bộ dữ liệu nhiều máy, chưa triển khai production. Không nhập dữ liệu cá nhân thật.

Trình diễn nạp A0302 sau yêu cầu của người xem và giữ tháp trong bộ nhớ đến khi quay về. Nút thắt ban đầu vẫn đo được, xem [số liệu](15-performance-report.md). Chưa coi chuyển cảnh đạt chuẩn video tham chiếu.
