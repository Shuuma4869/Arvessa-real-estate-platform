# 20 · Bàn giao kiểm tra V3

> **Cập nhật sau bàn giao** · Chủ dự án đã cho phép push mỗi đợt hoàn thành lên nhánh riêng `nguyen-trong-tuan/frontend-demo`. Các ghi chú về việc chưa push bên dưới mô tả thời điểm bàn giao 64e2fbb. PR #1 và main được giữ nguyên. Xem [bản đánh giá trên GitHub](REVIEW.md).

Mở [tổng quan](00-executive-summary.md) và [bảng kiểm của chủ dự án](19-owner-acceptance-checklist.md). Workspace duy nhất là `D:/ARVESSA`.

## Mã nguồn

[Repository](https://github.com/Shuuma4869/Arvessa-real-estate-platform) · [PR #1](https://github.com/Shuuma4869/Arvessa-real-estate-platform/pull/1) · [Actions lịch sử](https://github.com/Shuuma4869/Arvessa-real-estate-platform/actions/runs/50658466479). Khi kiểm tra, PR mở từ design/arvessa-flagship-visual-v2 vào main. [Đổi tên local](02-branch-migration.md) giữ cùng SHA b6b6a4cd252265fa44feb71445ded0ba3ca65ae6 trước và sau. Đã gỡ upstream, chưa tạo remote mới. Run lịch sử thành công, CI cho các commit local UNKNOWN.

| Commit local | Nội dung |
|---|---|
| bea3f6d | Trang công khai, hành trình chọn căn, bản cắt lớp Cycles, kiểm thử các vai trò |
| bd4c55d | Hiển thị ghim khi vào bằng đường dẫn thẳng và điều khiển khi chạy phần mềm |
| e1fcd9b | Kiểm tra poster, phát media và giảm chuyển động |
| 6afe4b9 | Giữ mô hình sau tour và trả độ nét sau khi kéo |
| 01f60af | Trình diễn tháp A, nội thất, chuỗi phòng, sơ đồ và quỹ căn |

[Danh sách tệp](changed-files.md) bao gồm bộ hồ sơ bàn giao đi kèm. Kiểm tra trạng thái mới nhất bằng `git status -sb` và `git log -6 --oneline`. Không đưa video tham chiếu, nguồn làm việc, bản ghi QA hoặc credentials vào commit.

## Khởi chạy lại

Nếu [trang chủ](http://127.0.0.1:3317/) đang chạy, dùng phiên đang có. Khi cần khởi động lại sau khi tắt server, chạy trong PowerShell với dependencies đã cài.

```powershell
Set-Location D:\ARVESSA\apps\web
npm run build
npm run start -- --hostname 127.0.0.1 --port 3317
```

Kiểm tra ở cửa sổ PowerShell thứ hai từ apps/web. Đặt PLAYWRIGHT_BROWSERS_PATH theo nơi đã cài browser trên máy này.

```powershell
npm run typecheck
npm run lint
npm run test
$env:ARVESSA_TEST_PORT = '3317'
$env:PLAYWRIGHT_BROWSERS_PATH = 'D:\ARVESSA\.agent-work\browsers'
npm run test:e2e
```

Suite có ghi ảnh và performance.json. Bảo toàn chứng cứ cũ trước khi chạy. Dùng dữ liệu mẫu trong cùng trình duyệt để theo dõi từ Buyer tới CRM. Không nhập thông tin thật hoặc chuyển tiền.

## Đối chiếu phạm vi

| Mục | Trạng thái | Chứng cứ hoặc giới hạn |
|---|---|---|
| 01 Repository | VERIFIED | 01, 02. Nhánh remote BLOCKED khi còn PR nguồn |
| 02 Tài nguyên | VERIFIED | 04 và asset-registry.csv, 266 mục, 22 ảnh gốc đối chiếu được |
| 03 Tham chiếu | VERIFIED | 03, 05, review.html và dải khung video |
| 04 Nhận diện | IMPLEMENTED | 06, 07 và CSS trong danh sách thay đổi |
| 05 Trang đầu và dự án | IMPLEMENTED | Ảnh thương mại được giữ. Xem compare.html |
| 06 Tổng mặt bằng | IMPLEMENTED | /projects/stillwater?view=district#masterplan và metrics/site.jpg |
| 07 Hành trình | VERIFIED | /showroom?view=cinema, 09, 10, hai bản ghi và metrics.log |
| 08 Chất lượng kiến trúc | PARTIALLY IMPLEMENTED | 11, 17, 18. Đợi phê duyệt hai cảnh |
| 09 Higgsfield | PROPOSED | 12 và 13. Nghiên cứu đã làm. Sản xuất ngoài máy BLOCKED |
| 10 Media | PARTIALLY IMPLEMENTED | 08, 14, media-manifest và poster. Chưa có phim thương mại duyệt |
| 11 Chuyển động | PARTIALLY IMPLEMENTED | Tách và đóng tháp thật. Chờ đầu cảnh dài, chưa có cú hạ vào sảnh |
| 12 Căn hộ | IMPLEMENTED | Mặt bằng, tải SVG, mô hình, phòng và tour. Hạn chế nội thất ghi tại 11 |
| 13 Các vai trò | VERIFIED | 16, chức năng demo trong suite5. Chưa nghiệm thu giao diện mỗi module |
| 14 Dữ liệu | VERIFIED | Cùng ID A0302 và lịch hẹn giữa vai trò, chỉ lưu cục bộ |
| 15 Hiệu năng | PARTIALLY IMPLEMENTED | 15. Chrome LCP, độ trễ thu nạp và kiểm tra máy thật còn mở |
| 16 So sánh và trợ năng | PARTIALLY IMPLEMENTED | 16, 17, review.html, compare.html. Chưa kiểm tra trình đọc màn hình thật |
| 17 Kiểm thử | VERIFIED | 16 mô tả đúng phạm vi từng phiên. CI mới UNKNOWN |

## Quyết định còn mở

1. Chủ dự án xem [hai cảnh](http://127.0.0.1:3317/showroom?view=cinema) và phân loại riêng ảnh, 3D, nội thất. Chưa nhân rộng khi chưa duyệt. Bước kỹ thuật ưu tiên là giảm thời gian khởi tạo cảnh, hoàn thiện sàn lân cận, vật liệu kính, cây và ánh sáng tiếp xúc.
2. Xem [10 cảnh đề xuất](13-higgsfield-prompt-pack.md) gồm bình minh, toàn khu từ cao, mặt đứng, lối vào, cảnh quan, khách, bếp, phòng ngủ, logia và kết ngày. Duyệt quyền với từng file cùng giới hạn phí nếu sản xuất. Bản quay trình duyệt chỉ phục vụ kiểm tra.
3. Quyết định quy trình xuất bản nhánh mới và xử lý PR hiện hành. Đến thời điểm bàn giao mọi thay đổi V3 nằm trên máy, chưa merge hoặc deploy.
