# Ranh giới tích hợp nghiệp vụ

Ứng dụng hiện chạy demo cục bộ. Lệnh nghiệp vụ dùng [hợp đồng TypeScript](../../apps/web/src/services/contracts/commands.ts), [bộ xử lý demo](../../apps/web/src/services/mocks/engine.ts) và [bộ điều phối trạng thái](../../apps/web/src/services/store.ts). Giao diện Buyer, CRM và Management đọc cùng bản ghi.

Khi tích hợp máy chủ, mỗi lệnh tài chính cần lấy người thao tác từ phiên đăng nhập, kiểm tra vai trò và điều kiện chuyển trạng thái tại máy chủ. Lệnh thanh toán, trả tiền và giải phóng tồn kho cần có khóa chống xử lý lặp và lưu trong giao dịch nhất quán. Số tiền VND phải là số nguyên hợp lệ. Lưu dấu vết người đề nghị và người duyệt riêng. Đối soát kết quả nhà cung cấp thanh toán và kiểm tra xung đột giữ chỗ trước khi chạy bằng tiền thật.
