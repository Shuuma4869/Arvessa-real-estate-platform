# 06. Đặc tả Yêu cầu Nghiệp vụ, Hệ thống & Chức năng (BRD / SRS / FRS)

**Mã tài liệu:** ARV-SPEC-006  
**Phiên bản:** 2.0  
**Trạng thái:** Phê duyệt cho pha Frontend Operational Simulation  
**Ngày ban hành:** 25/12/2026

---

## 1. Tài liệu Yêu cầu Nghiệp vụ (BRD)

### 1.1. Mục tiêu kinh doanh
1. Trình diễn năng lực số hóa hành trình mua bán bất động sản cao cấp từ khám phá không gian 3D đến bàn giao và bảo hành.
2. Chuẩn hóa quy trình phối hợp liên phòng ban cho 10 vai trò nghiệp vụ trên một nguồn dữ liệu thống nhất.
3. Tạo tiền đề kiến trúc sạch (Hexagonal Gateway) để tích hợp Backend API, PostgreSQL và xác thực SSO ở giai đoạn kế tiếp.

### 1.2. Phạm vi & Các bên liên quan
- **Khách hàng cuối (Buyer):** Xem phối cảnh, đặt lịch, nhận báo giá, giữ căn, đặt cọc, ký hợp đồng và gửi yêu cầu quyền dữ liệu cá nhân.
- **Khối kinh doanh (Sales, Leader):** Quản lý khách hàng tiềm năng, phễu cơ hội, bảng hàng theo tháp/tầng và chuyển giao hồ sơ.
- **Khối vận hành & kiểm soát (Support, Legal, Finance):** Quản lý SLA hỗ trợ, hồ sơ pháp lý, đối soát thanh toán, sổ cái bất biến và hoa hồng.
- **Khối điều hành & kỹ thuật (Manager, Admin, Platform):** Báo cáo điều hành, phân quyền, quản trị CMS, vận hành mô phỏng đa tổ chức.

---

## 2. Đặc tả Yêu cầu Phần mềm (SRS)

### 2.1. Yêu cầu phi chức năng (NFR)
| Mã | Nhóm | Yêu cầu đo lường |
| --- | --- | --- |
| NFR-01 | Tính tiếp cận | Không có lỗi nghiêm trọng/chí mạng theo axe-core WCAG 2.1 AA; vùng chạm ≥ 44px trên di động và HUD 3D |
| NFR-02 | Tương thích | Hỗ trợ Chrome, Edge, Firefox, WebKit; đáp ứng màn hình từ `390px` đến `1920px+` |
| NFR-03 | Hiệu năng & 3D | Tải GLB theo mức chất lượng (`light` / `balanced` / `high`), fallback an toàn khi thiết bị không hỗ trợ WebGL |
| NFR-04 | Toàn vẹn nghiệp vụ | Toàn bộ phép tính tiền tệ dùng VND nguyên; kiểm tra atomicity và maker-checker tại tầng domain |
| NFR-05 | Bảo mật mô phỏng | Ghi rõ phạm vi dữ liệu giả lập; không lưu thông tin nhạy cảm thật; không trộn lẫn ghi chú nội bộ và khách hàng |
| NFR-06 | Sẵn sàng mở rộng | Toàn bộ tương tác đọc/ghi đi qua `Gateway` contract để chuyển sang `http-adapter.ts` không sửa UI |

---

## 3. Đặc tả Yêu cầu Chức năng (FRS)

| Mã | Phân hệ | Mô tả chức năng | Tiêu chí chấp nhận |
| --- | --- | --- | --- |
| FR-01 | Khám phá & Coverflow | Lọc đa tiêu chí, so sánh tối đa 4 căn, xem sơ đồ tầng | Kết quả cập nhật tức thì, URL đồng bộ bộ lọc |
| FR-02 | Showroom 3D & 360° | Sa bàn The Stillwater, 4 khung giờ nắng, cắt lớp A0302, đi bộ & tour 360° | Chuyển tầng/căn mượt mà, HUD kính mờ không che khuất nội dung |
| FR-03 | Dự toán & Tiến độ | Tính khoản vay tham khảo và tiến độ 4 đợt | Cấn trừ cọc đúng 1 lần, tổng 4 đợt bằng đúng giá căn |
| FR-04 | Lịch hẹn & Báo giá | Đặt, xác nhận, đổi lịch, phát hành báo giá có hạn 24 giờ | Phát hiện trùng giờ khách/nhân viên, lưu lịch sử phiên bản |
| FR-05 | Giữ căn & Đặt cọc | Giữ căn nguyên tử, hết hạn theo đồng hồ mô phỏng, xác minh cọc | Không cho phép 2 hồ sơ giữ cùng 1 căn đang khóa |
| FR-06 | Quỹ Q-04 & Sổ cái | Phân bổ kỳ thu và hoàn tiền dùng chung quỹ đã xác nhận | Từ chối `422` khi tổng phân bổ + hoàn vượt số dư; đảo bút toán bắt buộc maker-checker |
| FR-07 | Hoa hồng 60/40 | Tính 1% giá trị giao dịch và chia 60/40 | Tách biệt người duyệt quỹ và người xác nhận chi |
| FR-08 | Pháp chế & Hợp đồng | Ma trận điều kiện Luật 29/2023 & 48/2026, diff phiên bản hợp đồng | Chặn thu cọc khi thiếu hồ sơ dự án; duyệt hợp đồng độc lập |
| FR-09 | Hỗ trợ & Bàn giao | Phiếu hỗ trợ theo SLA, ghi nhận tồn tại (snag) và kích hoạt bảo hành 24 tháng | Tách ghi chú nội bộ và phản hồi khách hàng |
| FR-10 | PDPL 91/2025 | Rút/cấp đồng ý tiếp thị theo phiên bản thông báo, hàng đợi DSR | Ghi nhận lịch sử thay đổi và kết quả xử lý pháp chế |
| FR-11 | Điều hành & CMS | Báo cáo phễu/tồn kho, xuất CSV, lưu/khôi phục phiên bản CMS | Phục hồi phiên bản cũ không làm mất lịch sử xuất bản |
| FR-12 | Nền tảng & Live Ops | Quản lý `sandbox-02`, quyền hỗ trợ 15 phút, đồng hồ mô phỏng & Live Ops | Mọi thao tác đều ghi nhật ký audit có dấu thời gian |
