# Vận hành trên máy chủ dự án

PowerShell 7.5 trở lên. Lịch ARVESSA Reality chạy khi đăng nhập và mỗi 15 phút dưới tài khoản tương tác hiện tại với quyền Limited. Mỗi lần chạy tối đa một việc. Không dùng API key. Model được chủ dự án chọn là gpt-6.3-astra, effort high. [Kiểm tra CLI đăng nhập ChatGPT và resume](evidence/cli.json). Hai lần gọi kiểm tra dùng chế độ chỉ đọc.

- Chạy một lần bằng `pwsh -NoProfile -File tools/reality/start-runner.ps1 -Once`. Khi có task hợp lệ, CLI chạy trong workspace-write.
- Tạm ngưng sau bước đang làm bằng `pwsh -NoProfile -File tools/reality/stop-runner.ps1`. Tiếp tục bằng `pwsh -NoProfile -File tools/reality/resume-runner.ps1 -Once`.
- Kiểm tra bằng `Get-ScheduledTaskInfo -TaskName 'ARVESSA Reality'`. Gỡ bằng `pwsh -NoProfile -File tools/reality/uninstall-scheduler.ps1`.
- Chạy mô phỏng bằng `pwsh -NoProfile -File tools/reality/test-runner.ps1`. [Kết quả](evidence/runner.json). Không tạo yêu cầu thật trong mô phỏng.

CHECKPOINT.json và TASK_QUEUE.json tại đây là trạng thái khởi đầu của bản bàn giao. Lần chạy sau dùng .agent-work/reality/runner/CHECKPOINT.json, ghi thay thế nguyên tử dưới khóa độc quyền. SESSION và TASK_QUEUE tại đó là bản chiếu. Cờ stop được kiểm tra giữa các lượt. Khi gặp quota, dùng thời điểm reset hoặc retry-after, lùi dần khi thiếu mốc, chờ bảy ngày nếu chỉ biết giới hạn tuần. Khi mất phiên, lượt kế dùng checkpoint và tạo phiên mới. Nếu Blender đang chạy, runner nhường lượt.

Chỉ sau khi chủ dự án duyệt, người phụ trách mới ghi nhận kết quả thật, rà soát phạm vi, chuyển task P13 trong checkpoint đang dùng từ OWNER_UAT_PENDING sang PENDING dưới khóa và kiểm tra lại trước khi tiếp tục lịch. Lệnh resume không tự gỡ cổng duyệt. Các phép thử có kiểm soát chưa chứng minh hành vi qua một lần khởi động lại máy hoặc một tuần hết quota thực tế.
