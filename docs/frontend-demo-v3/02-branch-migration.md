# 02 · Bảo toàn lịch sử

> **Cập nhật sau bàn giao** · Chủ dự án đã cho phép push mỗi đợt hoàn thành lên nhánh riêng `nguyen-trong-tuan/frontend-demo`. Các ghi chú về việc chưa push bên dưới mô tả thời điểm bàn giao 64e2fbb. PR #1 và main được giữ nguyên. Xem [bản đánh giá trên GitHub](REVIEW.md).

| Mốc | Nhánh local | Commit |
|---|---|---|
| Trước | design/arvessa-flagship-visual-v2 | b6b6a4cd252265fa44feb71445ded0ba3ca65ae6 |
| Sau đổi tên | nguyen-trong-tuan/frontend-demo | b6b6a4cd252265fa44feb71445ded0ba3ca65ae6 |

VERIFIED · Đổi tên bằng git branch -m và gỡ upstream cũ. Không sửa lịch sử. Các commit V3 nối tiếp từ mốc trên.

BLOCKED · Nhánh nguồn hiện là đầu [PR #1](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1) vào main, PR mở duy nhất khi kiểm tra. Giữ nhánh đó trên remote. Chưa tạo nhánh remote mới, push, đóng PR, merge hoặc triển khai.

PROPOSED · Nếu chủ dự án duyệt xuất bản nhánh mới, đối chiếu lại HEAD của PR, đưa nhánh mới lên độc lập rồi mở PR thay thế kèm đối chiếu. Quyết định vòng đời PR cũ riêng. Nếu cần giữ luồng duyệt hiện hữu, thống nhất cách cập nhật PR #1 trước khi gửi commit.
