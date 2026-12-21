# ARVESSA V5 · Hiệu năng đo tại máy trình diễn

**Bản 0334626** dùng Next production trên Windows, Chrome 159.0.8154.108 headless, ANGLE D3D11 AMD Radeon Graphics, 1440 × 900, DPR 1, loopback, chất lượng balanced. Tệp [release16](evidence/release16.jsonl) chứa toàn bộ 20 lượt, gồm từng khoảng khung. Thay đổi giao diện sau đó ở c2af3aa chỉ sửa màu bộ lọc sa bàn. Chưa có số đo điện thoại thật.

| Chỉ số (ms) | 10 lạnh | 10 ấm |
|---|---:|---:|
| Khung đầu tháp theo đồng hồ trình xem, p75 | 1605 | 1380 |
| Nhấn đến chuyển trạng thái, chậm nhất | 11 | 11 |
| Nhấn đến ghim dùng được, p75 | 1151 | 1131 |
| Nhấn đến ghim dùng được, chậm nhất | 1171 | 1140 |
| Khoảng khung tách tầng, p95 | 12,0 | 11,9 |
| Khoảng khung tách tầng dài nhất | 13,9 | 21,8 |

Mở URL trực tiếp có `unit=A0302`. Mỗi cặp dùng một context mới rồi điều hướng lần hai trong cùng trang. Nhấn sau khi trình xem ghi khung đầu và đợi thêm 900 ms. Ở desktop đủ điều kiện, chọn căn bắt đầu tải song song nội thất trước khi nhấn. Mốc phản hồi là thay đổi trạng thái DOM. Ghim phải hiện, qua kiểm tra độ mờ các lớp và nhận được thao tác tại vị trí trên màn hình. Tính phân vị bằng thứ hạng làm tròn lên, gộp khoảng khung trong lúc nâng theo nhóm. Dữ liệu đến từ bộ đếm khung của mô hình, không đo quét màn hình. Lượt lạnh đầu tiên mất 6303 ms tới khung tháp, cần tính cả độ trễ này khi mở demo. Không dùng thời gian sau nhấn làm thời gian từ khi mở trang.

Chạy từ `apps/web` khi bản production đang mở.

```powershell
$env:ARVESSA_TEST_PORT="3346"
$env:ARVESSA_BROWSER="chrome"
node scripts/measure-visit.mjs
```

## Những lần đo trước

| Bản và điều kiện | Ghim p75 lạnh / ấm (ms) | Chậm nhất (ms) | Khoảng khung p95 lạnh / ấm (ms) |
|---|---:|---:|---:|
| 9233edc · [Chrome](evidence/chrome.jsonl) đồng thời E2E | 1900 / 2089 | 6695 | 20,4 / 19,7 |
| 9233edc · [Chromium phần mềm](evidence/chromium.jsonl) | 15987 / 14855 | 16842 | thiếu mẫu |
| [Chrome riêng](evidence/solo.jsonl) | 1932 / 1841 | 5079 | 22 / 22 |
| 6e75f63 · [thử điểm chạm](evidence/hit.jsonl) | 1826 / 1864 | 3543 | 19,9 / 20,4 |
| [Lượt 8](evidence/release8.jsonl) | 1508 / 1519 | 2853 | 12,5 / 12,7 |
| [Lượt 11](evidence/release11.jsonl) | 1605 / 1607 | 4365 | 12,7 / 13,1 |
| c000e93 · [cả lớp cha](evidence/release13.jsonl) | 1445 / 1472 | 4454 | 12,8 / 13,5 |
| [Thử tách ô căn](evidence/release15.jsonl) | 1095 / 1086 | 1139 | 12 / 12 |

Trước 6e75f63 chỉ quan sát ghim xuất hiện trong DOM. Từ lượt 13 kiểm cả độ mờ tích lũy. Tải máy thay đổi, không quy mọi chênh lệch cho một sửa đổi. Lượt 15 có khung lạnh 81,5 ms khi hiện căn giữa chuyển động. Lượt 16 chuẩn bị sẵn hình học trước lúc nâng. Chromium dùng SwiftShader ở lượt cũ chưa đạt mục tiêu, cần đo lại trên máy có GPU tương ứng.

## Dung lượng và độ trễ tác vụ

- Ở cuối lượt lạnh đầu, tháp báo 26.063.208 byte tài sản, 2.752.512 byte dữ liệu che sáng, 125 texture, ước tính 83.318.101 byte texture. Có 161 lệnh vẽ và 5.047.594 tam giác báo bởi renderer khi tách. Căn báo 12.779.140 byte, 2.621.440 byte che sáng, 65 texture, ước tính 76.819.115 byte, 120 lệnh vẽ và 1.693.970 tam giác. Không cộng hai ước tính thành bộ nhớ GPU thực. Chưa đo mức đỉnh, rò context dài hạn hay nhiệt độ.
- [Clip ghi thao tác](evidence/council-visit.mp4) tại c000e93. Trong một lượt chuyển điểm, phòng khách 380 ms, loggia 114, sảnh 145, ngủ chính 280, tắm 1 là 153, ngủ 2 là 133 và tắm 2 là 156. Thiếu mẫu riêng cho bếp. Một lượt chuyển vào màn hình quản trị 353 ms và tài chính 332 ms tới tiêu đề. Chưa đủ mẫu suy ra p75.
- Trang công khai từng đạt sáu lượt [lab Chromium](evidence/lab-chromium.json), có lần [Chrome chưa đạt](evidence/lab-chrome.json). Ở [6e75f63](evidence/lab6.json), LCP Chrome desktop 1940 / 332 / 380 ms. Mô phỏng 390 × 844, CPU chậm 4 lần, RTT 100 ms và 200.000 byte/giây cho 3532 / 3608 / 3848 ms. Mục tiêu 2500 ms chưa ổn định. Các phép đo này độc lập với phản hồi trong showroom.

## Đo trang chủ trên bản c2af3aa

| Trình duyệt | LCP desktop, ms | LCP mobile giả lập, ms | CLS lớn nhất | Kết quả theo ngưỡng từng lượt |
|---|---|---|---:|---|
| [Chrome 159.0.8154.108](evidence/lab17chrome.json) | 976 / 208 / 200 | 2920 / 2940 / 2912 | 0,00346 | Cả ba lần mobile vượt 2500 ms |
| [Chromium 159.0.8154.6](evidence/lab17chromium.json) | 228 / 192 / 192 | 1404 / 1456 / 1416 | 0,00340 | 6/6 đạt LCP và CLS |

Dùng cấu hình của `tests/e2e/performance.spec.ts` với ba context lạnh trên mỗi hồ sơ. Cả hai trình duyệt có một mẫu sự kiện 112 ms trên desktop. Thời lượng sự kiện không phải INP thực địa. Các lần 10 lạnh và 10 ấm trong bảng đầu đo chuyển cảnh, chưa có bộ 20 mẫu riêng cho từng hồ sơ tải trang.

[Kiểm tra phản hồi](evidence/arrival17.jsonl) thực hiện riêng với `node scripts/check-arrival.mjs` cùng URL. Node nhận HTML gzip dài 34.017 ký tự sau giải nén. Chromium nhận cùng chiều dài, 7.834 byte truyền qua mạng. Chrome nhận 241.078 ký tự, 242.420 byte truyền, không báo Content-Encoding. Đoạn script nội tuyến dài nhất là 206.787 ký tự so với 6.131 ở hai trình khách kia. Chrome bắt đầu tải CSS ở 1244 ms thay vì 140 ms, lần vẽ nội dung đầu ở 3012 ms so với 1392 ms. Chưa xác định nguồn làm thay đổi phản hồi. Cần đối chứng trên thiết bị Chrome sạch và máy thật trước khi quy nguyên nhân. Không sửa hoặc tắt phần mềm của máy để đổi kết quả.
