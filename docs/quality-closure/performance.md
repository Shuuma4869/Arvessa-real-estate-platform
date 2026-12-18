# Hiệu năng showroom

Đo Chromium headless qua HTTP production trên Windows, AMD Ryzen 7 6800H với Radeon tích hợp chạy D3D11. Thiết bị di động trong bảng là viewport giả lập 390 × 844 trên cùng máy. Mỗi cấu hình xoay liên tục ít nhất 30 giây. Thời gian khung hình tính từ khoảng cách giữa các callback animation frame. Một phép đo cho mỗi cấu hình. [Số liệu gốc, kích thước framebuffer và GPU](evidence/realtime/runtime.json)

| Cảnh | Cấu hình | GLB MB | Hình tam giác được vẽ mỗi khung | Lệnh vẽ / lượt vẽ | FPS | Khung p50 / p95 / p99 (ms) | Bộ nhớ texture ước tính (MiB) |
|---|---|---:|---:|---:|---:|---:|---:|
| Stillwater | balanced, desktop | 23.01 | 2,357,255 | 64 / 1 | 60.0 | 16.7 / 18.0 / 18.7 | 60.0 |
| Stillwater | high, desktop | 31.75 | 4,306,238 | 113 / 2 | 60.0 | 16.7 / 18.0 / 18.6 | 240.0 |
| A0302 | balanced, desktop | 9.95 | 670,802 | 59 / 1 | 60.0 | 16.7 / 18.0 / 18.5 | 53.3 |
| A0302 | high, desktop | 18.08 | 1,338,782 | 116 / 2 | 60.0 | 16.7 / 18.1 / 19.0 | 213.3 |
| Stillwater | light, mobile-emulation | 6.00 | 1,564,832 | 64 / 1 | 60.0 | 16.7 / 17.9 / 18.5 | 15.0 |
| A0302 | light, mobile-emulation | 6.32 | 318,173 | 59 / 1 | 60.0 | 16.6 / 18.0 / 18.5 | 13.3 |

## Lần mở đầu và mở lại

Dung lượng GLB là kích thước file sau khi giải nén truyền tải HTTP. Cột truyền lấy trực tiếp từ Resource Timing, gồm overhead của phản hồi. Lần mở lại sử dụng cùng phiên trình duyệt và cache thông thường. Tốc độ tải qua loopback phụ thuộc máy thử.

| Cảnh, tier | Truyền đầu / lại (MB) | Parse đầu / lại (ms) | Khung đầu từ khởi tạo renderer đầu / lại (ms) | Từ bấm mở đến khung đầu (ms) | Từ nhả con trỏ đến hiển thị lựa chọn (ms) |
|---|---:|---:|---:|---:|---:|
| Stillwater, balanced | 9.5079 / 9.5079 | 163 / 131 | 3290 / 1135 | 3629 | 19.4 |
| A0302, balanced | 5.0029 / 0.0003 | 97 / 137 | 1102 / 614 | 1127 | 23.4 |
| Stillwater, light | 3.9699 / 0.0003 | 85 / 84 | 849 / 568 | 1213 | 43.0 |
| A0302, light | 3.4052 / 0.0003 | 68 / 75 | 528 / 415 | 579 | 35.1 |

Bốn lần chủ động làm mất WebGL context đều giữ được căn hoặc phòng đang chọn sau khi khôi phục. Mỗi viewport chuyển cảnh bốn lượt. Chỉ còn một canvas khi mô hình đang mở; sau khi rời phòng trưng bày, số canvas về 0. Heap CDP sau giải phóng và thu gom rác lần lượt là desktop 9.0 MiB, mobile-emulation 8.7 MiB. Heap JavaScript không bao gồm toàn bộ bộ nhớ GPU.

Stillwater Light giảm từ 18.707.860 xuống 5.999.292 byte (67,9%). Mặt đứng và các ID chọn căn được giữ; bản Light rút bớt chi tiết hình học. Độ trong của kính, bóng tiếp xúc và phản xạ vẫn phân biệt được khi đặt hai renderer cạnh nhau. [Đối chiếu cùng góc máy](evidence/realtime/Stillwater-cycles-webgl.jpg) · [Hướng dẫn thử máy thật](device-acceptance.md)

## Máy dùng WebGL phần mềm

Trên runner Linux, cấu hình tự động đầu tiên chọn Balanced và hết thời hạn 12 giây khi tải Stillwater. Sau điều chỉnh riêng cho adapter phần mềm, chế độ tự động dùng Light, giảm độ phân giải bóng và bản đồ phản xạ môi trường. Chromium chạy SwiftShader trên Windows đọc GLB 5.999.292 byte, hiển thị khung đầu sau 2.677 ms. Khi thả tay sau thao tác xoay, canvas khôi phục độ phân giải khi đứng yên. Người xem có thể chọn thủ công mức chi tiết khác. Các số đo Radeon trong bảng phía trên được thu trước điều chỉnh riêng cho adapter phần mềm. [Thông số SwiftShader](evidence/software-renderer.json)

## Trang chủ và chọn thẻ bộ sưu tập

Ba context mới cho mỗi cấu hình. Mobile có CPU ×4, RTT 100 ms và băng thông tải xuống 200.000 B/s. LCP là trung vị ba lần đo, CLS là giá trị lớn nhất. p75 tính trên các mục Event Timing có interactionId được ghi nhận khi chọn hai thẻ. Đây là phép đo trong phòng thử. [Từng lần đo](../qa-evidence/performance.json)

| Cấu hình | LCP trước → sau (ms) | CLS trước → sau | Event p75 trước → sau (ms) |
|---|---:|---:|---:|
| desktop-local | 264 → 288 | 0.05380 → 0.05380 | 224 → 296 |
| mobile-lab-4x-cpu | 1848 → 1864 | 0.00005 → 0.00005 | 96 → 72 |

Khi người dùng kéo thẻ, mặt thẻ hoạt động che kín vùng chữ trên desktop và mobile trong phép so sánh pixel. Độ trễ tương tác trên trang chủ bao gồm xử lý và cập nhật hình ảnh của cả trang. [Bản ghi kéo, vuốt và số pixel kiểm tra](evidence/spatial/public-checks.json)
