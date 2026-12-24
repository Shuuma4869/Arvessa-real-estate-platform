---
name: ui-ux-pro-max
description: Phân tích tác vụ, trạng thái, điều hướng, mật độ và khả năng tiếp cận trên màn hình ARVESSA, kể cả HUD và CRM. Không dùng để chọn phong cách ảnh, dựng 3D, quyết định quyền hay thay logic nghiệp vụ.
---

# ARVESSA · Đọc màn hình theo tác vụ

**Adapted / instructions only.** Giữ thứ tự ưu tiên và hai bảng kiểm Markdown đã bỏ chỉ dẫn tra cứu. Không có tìm kiếm Python, CLI, cơ sở dữ liệu hoặc bộ sinh hệ thiết kế. Dùng thành phần, token và quy tắc V5 đang có.

## Bắt đầu từ người dùng

Ghi vai trò, phạm vi được giao, URL, độ rộng, đối tượng và phiên bản đang nhìn. Người này cần quyết định gì, bằng thông tin nào, và hành động nào có thể làm thay đổi dữ liệu? Đọc màn có thật trước khi đề xuất. Nếu chỉ thấy ảnh, đánh dấu mọi hành vi chưa thử.

Đặt định danh và tình trạng trước lựa chọn, rồi đến hậu quả và một hành động chính. Tách xem trước, xác nhận và kết quả. Liệt kê trạng thái đang tải, rỗng, có dữ liệu, thiếu quyền, xung đột, lỗi có thể thử lại và hoàn tất. Không coi thiếu dữ liệu là số 0. Không dùng màu hay hiệu ứng làm bằng chứng thành công.

## Duyệt theo thứ tự

1. **Tiếp cận và chạm.** Kiểm tên nút, thứ tự Tab, focus khi mở và đóng, đường thay cho kéo hoặc rê. Đo chữ thường 4,5:1, chữ lớn và dấu hiệu điều khiển 3:1 trên nền thực. V5 yêu cầu vùng chạm 44 × 44 CSS px trên điện thoại. Xem vùng an toàn và nguy cơ chạm nhầm.
2. **Phản hồi và bố cục.** Giữ chỗ khi tải. Cho hủy chuyển động và hỗ trợ giảm chuyển động. Kiểm 390 px, ngang, desktop và zoom 200%. Thu nhóm phụ trước khi giảm chữ. Để bảng đáy tránh điểm chọn trong cảnh. CRM ưu tiên quét nhanh, bề mặt đặc, số thẳng cột. Dùng đúng hệ chữ có dấu của ARVESSA.
3. **Điều hướng và biểu mẫu.** Back giữ căn, bộ lọc, vị trí, focus. Nhãn và đơn vị luôn hiện. Chỉ rõ lỗi tại trường và cách sửa, giữ dữ liệu hợp lệ, đưa focus đến tóm tắt khi nhiều lỗi. Ngăn gửi lặp. Phân biệt chỉ đọc với bị khóa và giải thích điều kiện.
4. **Bảng và biểu đồ.** Tiêu đề cột, trạng thái sắp xếp, mốc thời gian, mẫu số và tổng phải khớp bộ lọc. Cho đọc giá trị bằng bàn phím và bảng thay thế. Kiểm tra quyền trước khi mở chi tiết hoặc xuất.

Tra mục cần dùng trong [10 nhóm quy tắc](references/quick-reference.md) và [bảng kiểm cảm ứng](references/pro-rules.md). Đơn vị native chỉ để tham khảo. Không áp dụng khuyến nghị trái quyền, dữ liệu hoặc V5. Kết thúc bằng bằng chứng, rủi ro lớn nhất, một thay đổi đề nghị và phép thử có kết quả mong đợi. Chuyển phần mỹ thuật cho design-taste-frontend, phần hiện thực được phép cho frontend-ui-engineering.

Nguồn MIT · [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/435d25c34b0667df8b62fd31f18866adf9fd948a/.claude/skills/ui-ux-pro-max) · `435d25c34b0667df8b62fd31f18866adf9fd948a`. Xem [LICENSE](LICENSE).
