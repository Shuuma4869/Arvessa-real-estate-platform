# Khép các khoảng cách sau eebc5b8

Mốc đối chiếu là commit eebc5b80de41ba40382632e1489ba5a33a1c645a. Git bundle đã được xác minh tại `.agent-work/closure-eebc5b8/rc.bundle`. Hai bản Blender đóng gói của mốc này đã đối chiếu SHA-256. [Bằng chứng trước sửa](../frontend-definitive/review.html) · [CI đúng commit với 72 unit, 50 Chromium, 4 Firefox, 4 WebKit](https://github.com/Shuuma4869/Arvessa-real-estate-platform/actions/runs/45974213647).

| Gate | Điều kiện phải chứng minh |
|---|---|
| F0 | Khôi phục đúng Git và hai nguồn cũ; giữ được ảnh và số đo của bản trước. |
| F1 | Đối chiếu sáu ảnh gốc: tương phản phòng trưng bày, chiều sâu tổng mặt bằng, nét tường/cửa, thẻ coverflow dễ đọc, nội thất có bản sắc riêng, ảnh marketing liên tục với mô hình. |
| F2 | Hai tháp và 48 ID còn nguyên; đánh giá ngoại thất thật từ góc tổng thể, mặt đứng và sảnh, có nguồn mới có thể mở lại. |
| F3 | Không di chuyển cửa và điểm nhìn A0302; hai phòng ngủ và hai WC phân biệt qua hình khối lẫn vật liệu; chụp đủ tám camera sau sửa. |
| F4 | Kiểm bóng tiếp xúc, phản xạ, chuyển camera và raycast trên GLB. Đối chiếu Cycles và WebGL cùng camera. |
| F5 | Sáu ảnh trình duyệt từ route thật, gồm đủ canvas và bộ lọc masterplan, chọn được căn/phòng và không thấy chữ xuyên qua thẻ. |
| F6 | 84 bản ghi có phân loại topo, dự án, mức độ chính xác, assets và tính năng cho từng căn; đối chiếu riêng Cedar/Horizon. |
| F7 | Số byte từng tier, tải lạnh/ấm, vòng đời đổi cảnh, frame-time trong lần xoay dài và giới hạn thiết bị thực. |
| F8 | Đối chiếu thao tác theo module, quyền chạy lệnh và hậu quả sau tải lại. CI chạy đúng SHA cuối. |

Hướng ngoại thất dùng khung cửa và ban công có chiều sâu, tầng trệt nhận biết được lối vào, chuyển dần từ mảng cây cao tới cây bụi và mặt nước. Với A0302, hình khối đồ gỗ, giường và thiết bị tắm phải đủ để phân biệt hai phòng cùng loại ngay cả khi nhìn trên sa bàn. Phòng trưng bày lấy nền sẫm với ánh sáng hắt để các cạnh đá, kim loại và kính đọc rõ khi người xem xoay mô hình.


## Kết quả thực hiện

| Gate | Kết quả có thể kiểm tra |
|---|---|
| F0 | Bản RC vẫn có lịch sử Git và gói phục hồi riêng. [Bộ hồ sơ eebc5b8](../frontend-definitive/review.html). |
| F1–F2 | The Stillwater gồm hai tháp × sáu tầng × bốn căn. Thay đổi cảnh quan nhiều tầng, sảnh, hệ che nắng và mối nối mặt đứng. Tám ảnh Cycles gồm ngày, hoàng hôn, đêm, aerial và cận cảnh. [Nguồn và ảnh trước/sau](stillwater.md). |
| F3 | A0302 giữ diện tích 107 m², hai phòng ngủ, hai phòng tắm. Hai đầu giường có cấu tạo riêng, hai phòng tắm dùng các loại chậu, màu gạch và cách đặt gương khác nhau. Tám panorama 2048 × 1024 dùng vị trí đăng ký với cùng một file Blender. [Ảnh, nguồn và thiết lập render](interior.md) · [Thông số camera](evidence/room-tour.json). |
| F4 | Hai cặp Cycles/WebGL có camera và tỉ lệ tương ứng. Kiểm tra chọn hình học thật, xoay, đổi góc, mất context, phục hồi và giải phóng canvas. [Đối chiếu](review.html#models) · [Số đo](performance.md). |
| F5 | Sáu nhóm ảnh màn hình trên desktop và viewport mobile. Coverflow che hoàn toàn nội dung phía sau vùng chữ được lấy mẫu. Sơ đồ căn, tour và masterplan có bản ghi tương tác. [Sáu đối chiếu](review.html#refs). |
| F6 | Cả 84 căn được phân loại. Ngoài A0302 có 21 căn một phòng ngủ, 20 căn hai phòng ngủ mở, 21 căn hai phòng ngủ có bếp vách và 21 căn ba phòng ngủ hiên sâu. Các căn ý tưởng có dữ liệu ghi rõ giới hạn, gồm thiếu góc nhìn thực địa từ cửa sổ. [Ma trận tài sản](evidence/spatial/residence-coverage.json) · [Ba tổng mặt bằng](evidence/spatial/district-checks.json). |
| F7 | Sáu mẫu xoay liên tục đủ 30 giây, số đo tải đầu/lại, độ trễ chọn, heap và kiểm tra vòng đời. [Bảng kết quả](performance.md). Thiếu thiết bị Android và iPhone thật để xác nhận trình đọc màn hình cảm ứng và hiệu năng kéo dài. |
| F8 | Kiểm tra nghiệp vụ riêng với 270 tổ hợp route/vai trò. [Đối chiếu 30 module](workflows.md) · [Hồ sơ giải nén sáu GLB, giấy phép và nguồn Blender](evidence/flagship-assets.json). |

## Phạm vi nghiệm thu

Kết quả kỹ thuật ghi trong các JSON và các bộ kiểm thử. Phần nhận xét hình ảnh dựa trên ảnh chụp thật trong [phòng duyệt](review.html). Chủ dự án vẫn cần duyệt hai cảnh. Các công trình ngoài ranh, chiều sâu đô thị và tầm nhìn qua cửa sổ là diễn giải ý tưởng. Vật liệu kính, vải và ánh sáng gián tiếp vẫn thể hiện khác nhau giữa Cycles và WebGL. Hai bản nguồn Blender tự chứa có manifest và đường dẫn phục hồi trên máy làm việc; mã và tài sản web được quản lý trong Git.
