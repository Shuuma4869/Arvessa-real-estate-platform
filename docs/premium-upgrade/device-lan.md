# Kiểm tra bằng Android và iPhone trên mạng riêng

Lần kiểm tra ngày 05/12/2026 ghi nhận máy Windows đang dùng Wi-Fi có hồ sơ **Public**. Windows chưa liệt kê điện thoại Android hay iPhone đang kết nối. Cả `adb` và `idevice_id` đều vắng mặt. Bản chạy hiện tại chỉ lắng nghe loopback. Số đo mobile trong báo cáo xuất phát từ Chromium mô phỏng trên máy Windows.

## Mở bản demo trên điện thoại

1. Kết nối máy Windows và điện thoại với cùng mạng Wi-Fi riêng mà bạn quản lý. Trong PowerShell, dùng các lệnh dưới để xem tên kết nối, hồ sơ mạng và địa chỉ IPv4. Chọn địa chỉ của giao diện Wi-Fi có hồ sơ **Private**.
2. Build bản production rồi chạy tập lệnh với địa chỉ vừa tìm được. Ví dụ dưới dùng địa chỉ minh họa `192.168.1.20`. Script kiểm tra địa chỉ thuộc máy, dải IPv4 riêng và hồ sơ mạng trước khi mở cổng.
3. Trên Chrome Android và Safari iPhone, mở địa chỉ demo mà script in ra. Thử tương tác bình thường trước. Sau đó vào URL có `?review=1` để chạy phép đo xoay 30 giây. Chỉ sử dụng dữ liệu và tài khoản mô phỏng.
4. Nhấn Ctrl+C trong cửa sổ PowerShell sau khi thử. Bản preview chỉ cần kết nối nội bộ. Các tính năng yêu cầu secure context cần được kiểm tra riêng trên HTTPS tin cậy.

```powershell
Get-NetConnectionProfile | Select-Object InterfaceIndex, InterfaceAlias, NetworkCategory
Get-NetIPAddress -AddressFamily IPv4 | Select-Object InterfaceIndex, IPAddress
Set-Location D:\ARVESSA
npm.cmd --prefix apps/web run build
.\apps\web\scripts\preview-private-lan.ps1 -Address 192.168.1.20
```

Nếu Windows Firewall chặn điện thoại trên mạng riêng và bạn quản lý máy, mở PowerShell với quyền quản trị để tạo quy tắc tạm giới hạn đúng IP, cổng, hồ sơ và subnet. Xóa chính quy tắc này sau khi thử.

```powershell
New-NetFirewallRule -Name 'ArvessaPhoneReview3057' -DisplayName 'ARVESSA phone review' -Profile Private -Direction Inbound -Action Allow -Protocol TCP -LocalAddress 192.168.1.20 -LocalPort 3057 -RemoteAddress LocalSubnet
Remove-NetFirewallRule -Name 'ArvessaPhoneReview3057'
```

Ghi từng thiết bị, hệ điều hành, phiên bản trình duyệt, commit, thời gian tải lạnh/ấm, ba lượt xoay, chuyển ứng dụng, chọn căn/phòng, pinch, fullscreen, VoiceOver hoặc TalkBack. Điền số đo còn thiếu khi thử trên thiết bị thật. [Quy trình và tiêu chí nghiệm thu](../quality-closure/device-acceptance.md).
