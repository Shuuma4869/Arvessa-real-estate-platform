# 15 · Hiệu năng và khả năng truy cập

PARTIALLY IMPLEMENTED · Kết quả lab ngày 21/12 theo giờ máy. File đo tự ghi ngày UTC. Bằng chứng cục bộ trong `.agent-work/v3`. Không có dữ liệu người dùng thật.

## Trang đầu trên production 3

Playwright, ba ngữ cảnh lạnh mỗi nhóm. Desktop 1440 × 1000 không bóp tài nguyên. Mobile 390 × 844, DPR 1, CPU chậm 4 lần, RTT 100 ms, tải 200.000 B/s. Mỗi lần cần LCP ≤ 2500 ms và CLS ≤ 0,1.

| Trình duyệt | LCP desktop (ms) | LCP mobile (ms) | CLS lớn nhất | File |
|---|---|---|---|---|
| Chromium shell 159.0.8154.6 chạy riêng | 268 / 200 / 244 | 1588 / 1564 / 1572 | <0,001 | final-lab/performance.json |
| Chrome 159.0.8154.108 trong suite | 332 / 400 / 336 | 3560 / 3712 / 3608 | <0,001 | final-lab/chrome3.json |

Chrome trượt cả ba lượt mobile. Lần đầu trước tinh chỉnh là 3528 / 3384 / 3076 ms (perf-chrome-initial.json). Sau khi hoãn ảnh dưới nếp gấp và bỏ hiệu ứng chữ trên mobile, chưa quan sát được cải thiện nhất quán trên Chrome. Không đổi ngưỡng. Trong probe.log, responseStart khoảng 103 ms nhưng tài nguyên đầu tiên xuất hiện ở khoảng 1266 ms, bên cạnh những request không thuộc ứng dụng. Chưa cô lập được nguyên nhân. Cần đo lại bằng profile sạch, trace thời điểm HTML đến, CSS, ưu tiên ảnh, font và công việc chính rồi kiểm tra trên máy thật.

Lighthouse 13.9.1, một lượt trang chủ cục bộ (lighthouse.json), performance 77, accessibility 100, best practices 81, SEO 63. FCP và LCP 2,1 giây, CLS hiển thị 0, TBT 780 ms. Đang dùng HTTP loopback và noindex cho bản demo. Kiểm tra giảm JS khi hydrate và tác vụ dài. Không dùng một lần Lighthouse để phủ nhận lỗi Chrome hoặc xác nhận tuân thủ WCAG.

## WebGL

Đo khoảng 5 giây mỗi cảnh bằng benchmark.cjs trên bản production đầu của V3. Chrome 159, AMD Radeon Graphics qua ANGLE D3D11, DPR 1. Cùng máy ở hai viewport, không phải điện thoại vật lý. Số liệu tại benchmark.json. Cột tải và khung đầu tính bằng ms. Tex là ước tính bộ nhớ texture, riêng model là số byte bộ đo ghi nhận, không phải tổng dung lượng mạng.

| Rộng | Cảnh | Tải / khung đầu | Draw | Tam giác | Model B | Tex B | FPS / p95 ms |
|---|---|---|---|---|---|---|---|
| 1440 | Stillwater | 1288 / 2788 | 80 | 2.586.428 | 26.063.208 | 78.424.747 | 89,87 / 11,5 |
| 1440 | A0302 | 474 / 1508 | 62 | 848.396 | 12.779.140 | 76.819.115 | 89,86 / 11,3 |
| 390 | Stillwater | 311 / 734 | 80 | 1.593.292 | 6.760.280 | 22.421.504 | 89,87 / 11,4 |
| 390 | A0302 | 245 / 544 | 62 | 349.664 | 4.988.792 | 20.256.085 | 89,87 / 11,4 |

Không suy ra FPS khi tương tác trên thiết bị yếu từ số trên. Với rasterizer CPU, hạn chế chi phí bóng và bỏ nội suy camera khu đất. Khi kết thúc kéo phải trả lại độ phân giải nghỉ. Ưu tiên tối ưu thời gian ra khung đầu và bộ nhớ đỉnh trước khi mở rộng.

## Khả năng truy cập

Axe mở rộng ghi 0 vi phạm trên từng trang sign-up, discover, A0302, explorer, contact, CRM leads, CRM pipeline, management approvals (final-lab/axe-extended.json). Đã chạy các kịch bản focus, đổi phòng bằng phím, giảm chuyển động và WebGL mất ngữ cảnh. Trình đọc màn hình thực, thiết bị cảm ứng vật lý, INP thực tế và tương phản ở mọi góc quay còn NOT EVALUATED.

## Cảnh trình diễn trên production 6

Lượt đo riêng trước khi ghi hình. Chrome, ANGLE AMD Radeon Graphics D3D11, một lượt trên mỗi khung, DPR 1. Đếm thay đổi data-frames bằng requestAnimationFrame từ lúc có data-lift tới khung cắt cuối. Đây là tốc độ quan sát của cảnh ngoài khi chuyển, có tính khoảng dừng đầu tiên. Không phải thông lượng toàn bộ ứng dụng hay đo trên điện thoại. Dữ liệu nằm ở metrics.log và metrics/frames-*.json.

| Khung | Từ trước khi nhấn đến hết tách | Khung ghi được / khoảng đo | Tốc độ trung bình | p95 / khoảng dài nhất | Khung đang nâng |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 | 6,70 s | 190 / 4,574 s | 41,32 fps | 11,3 / 2481,6 ms | 89 |
| 390 × 844 | 3,37 s | 191 / 2,693 s | 70,55 fps | 11,4 / 589,8 ms | 90 |

Khoảng dài nhất xuất hiện khi cảnh mới bắt đầu, trước khi tháp dịch chuyển rõ. Chưa tách riêng thời gian shader, giải mã và tải texture lên GPU. Cần profile theo từng bước, kiểm bộ nhớ và thử chuẩn bị tài nguyên theo ý định. Việc giữ nhịp nâng sau khi chờ vẫn chưa giải quyết thời gian chờ.

Suite Chromium production 5 có LCP desktop 208 / 204 / 204 ms và mobile 1408 / 1420 / 1400 ms. Mẫu này không thay thế kết quả Chrome trước đó.
