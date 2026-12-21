# ARVESSA V5 · Vai trò và phạm vi

Bảng dưới ghi phần thay đổi từ bản 2896194. Các ảnh là trạng thái demo trên Chrome tại 9233edc. Ảnh dashboard chỉ xác minh hiển thị, không xác nhận toàn bộ quyền trong dịch vụ. Mọi luồng trong bảng đang ở mức mô phỏng một phần.

| Vai trò | Đã có trong V5 | Cần kiểm tra tiếp | Rộng | Hẹp |
|---|---|---|---|---|
| Khách | Chọn tháp, căn, phòng và giờ | Trình đọc màn hình, máy thật, ngoại lệ mất mạng | [1440](evidence/prod1440unit.jpg) | [390](evidence/prod390unit.jpg) |
| Buyer | Lịch, báo giá, đồng ý theo kênh email và rút lại | Lịch sử tài liệu và bàn giao | [1440](evidence/buyer1440.jpg) | [390](evidence/privacy390.jpg) |
| Sales | Xác nhận lịch, ghi kết quả, báo giá | Hợp nhất lead và phạm vi tìm kiếm | [1440](evidence/sales1440.jpg) | [390](evidence/sales390.jpg) |
| Leader | Tải lịch theo nhân viên, duyệt gia hạn | Điều phối liên nhóm và nhật ký đổi chủ | [1440](evidence/leader1440.jpg) | [390](evidence/leader390.jpg) |
| Support | Xem lịch và phiếu theo phân quyền | Chính sách SLA, quá hạn và tái mở | [1440](evidence/support1440.jpg) | [390](evidence/support390.jpg) |
| Legal | Hồ sơ mẫu, duyệt hợp đồng | Kiểm soát bản ký sau khi thay nội dung | [1440](evidence/legal1440.jpg) | [390](evidence/legal390.jpg) |
| Finance | Đối soát, hai ID duyệt điều chỉnh, hoàn cọc toàn phần và từng phần | Tiền muộn, hồ sơ cũ, bàn giao liên bộ phận | [1440](evidence/finance1440.jpg) | [390](evidence/finance390.jpg) |
| Manager | Lịch và nguồn, tra cứu cùng bản ghi | Từ từng KPI tới dữ liệu lọc đúng kỳ | [1440](evidence/manager1440.jpg) | [390](evidence/manager390.jpg) |
| Admin | Cấp và thu hồi hỗ trợ, nạp mẫu có xác nhận | Giới hạn chi tiết theo trường và phiên thao tác | [1440](evidence/access1440.jpg) | [390](evidence/admin390.jpg) |
| Platform | Dashboard kỹ thuật, yêu cầu hỗ trợ, cấm xem khách hàng và lệnh giao dịch | Tổ chức thứ hai, chứng minh cách ly ở phía máy chủ | [1440](evidence/denied1440.jpg) | [390](evidence/platform390.jpg) |

## Danh mục tuyến kế thừa từ V4

Đọc theo ngoại lệ mới của V5. Platform chỉ có dashboard, CRM cá nhân và Management security. Admin không duyệt, duyệt tiền thuộc Finance, duyệt hợp đồng thuộc Legal. Kiểm tra thêm xuất tệp, thông báo, truy vấn tìm kiếm và dữ liệu trong bộ nhớ trước khi sử dụng ngoài demo.

Đối chiếu [31 tệp page.tsx](../../apps/web/src/app), [bộ chọn màn hình](../../apps/web/src/features/workspace-page.tsx), [quyền](../../apps/web/src/domain/permissions.ts) và [lệnh mô phỏng](../../apps/web/src/services/mocks/engine.ts). Bảng mô tả phạm vi mã nguồn và tình huống cần kiểm tra. Kết quả thực nghiệm nằm trong [sổ nghiệm thu](REVIEW.md).

| Đường dẫn | Ai | Dữ liệu và thao tác | Biên cần kiểm tra |
|---|---|---|---|
| / | Công khai | CMS, ảnh thương mại, chọn dự án hoặc tìm căn | Ảnh chậm, chữ dài, bàn phím |
| /about, /brand | Công khai | Câu chuyện, nhận diện và điều hướng | Không phụ thuộc WebGL |
| /projects/[id] | Công khai | Dự án, ảnh, tháp, lọc theo tầng và tình trạng, chọn căn | ID không có, 3D lỗi, lọc rỗng |
| /discover | Công khai | Quỹ căn, tìm, lọc, xem nhanh và so sánh | Lọc rỗng, Back, đăng nhập để lưu |
| /compare | Công khai | So sánh các căn đã chọn, bỏ căn | Danh sách thiếu căn |
| /explorer | Công khai | Chọn hình học, danh sách, hồ sơ | Chuyển sang 2D khi không có WebGL |
| /showroom | Công khai | Sa bàn, tháp, tầng, căn, ghim, panorama và đặt lịch | Sai quan hệ cha con, tải muộn, 404, mất ngữ cảnh |
| /spatial-review | Người đánh giá, URL công khai | So ảnh dựng và GLB, đo xoay | Chỉ số máy cục bộ |
| /properties/[id] | Công khai | Đặc điểm căn, bản vẽ, phòng, tài liệu, tư vấn, giữ căn | ID lạ, thiếu tour, trạng thái quỹ căn thay đổi |
| /contact | Công khai | Tư vấn → lead mới hoặc ghi chú theo email | Thiếu mã, email lỗi, nhiều mã |
| /appointments | Công khai, tạo theo quyền | Chọn căn và giờ, đăng nhập, lưu, xem lịch | Thiếu căn, trùng giờ, không có quyền, hủy trước lưu |
| /reserve/[id] | Buyer sau đăng nhập | Chính sách, báo giá, giữ, đặt cọc mô phỏng | Giá thay đổi, xung đột, hết hạn, cần đối soát |
| /finance | Công khai | Tính khoản vay minh họa | Khoản trả trước và lãi suất ngoài miền |
| /journal, /journal/[id] | Công khai | Danh sách và chi tiết bài | ID không có |
| /faq, /terms, /privacy, /deposit-policy | Công khai | Đọc hướng dẫn, điều khoản, dữ liệu và đặt cọc | Kiểm tra liên kết, cuộn trên màn nhỏ |
| /sign-in | Khách | Chọn vai trò, tiếp tục việc dở | Đích không hợp lệ, quyền sai |
| /sign-up, /verify | Khách | Tài khoản, mã xác nhận mô phỏng | Mã sai, mật khẩu không đạt |
| /forgot-password, /reset-password | Khách | Khôi phục qua bước xác thực demo | Thiếu phiên xác minh |
| /buyer, /crm, /management | Phiên phù hợp | Đi tới khu vực làm việc | Hết phiên, sai vai trò |

## Ba tuyến động theo module

Với CRM và Management, **Q** gồm manager và admin khi bật V5. Các vai trò trong bảng là quyền vào trang. Lệnh ghi còn kiểm tra chủ thể, người phụ trách, canWrite hoặc canApprove và trạng thái bản ghi. Mọi trang Buyer chỉ dành cho buyer. Dữ liệu lưu trong trình duyệt không cung cấp bảo mật server.

| Đường dẫn | Vai trò | Dữ liệu và thao tác | Biên |
|---|---|---|---|
| /buyer/dashboard | buyer | Tổng hợp việc tiếp theo, liên kết giao dịch | Chưa có hồ sơ |
| /buyer/properties | buyer | Căn đã lưu, đã xem, truy vấn, so sánh | Đã bỏ lưu, lịch sử rỗng |
| /buyer/appointments | buyer | Lịch của tôi, tạo, đổi giờ, hủy | Sai chủ, trùng giờ |
| /buyer/reservations | buyer | Giữ căn và danh sách chờ | Hết hạn, đang chờ |
| /buyer/payments | buyer | Tiền đặt cọc và lịch sử | Chờ đối soát, hoàn tiền |
| /buyer/contracts | buyer | Hồ sơ và phiên bản | Chưa ký, chưa có tài liệu |
| /buyer/profile | buyer | Hồ sơ, tùy chọn, đổi mật khẩu demo | Dữ liệu sai, hết phiên |
| /buyer/support | buyer | Gửi và đọc yêu cầu | Hội thoại đã đóng |
| /crm/dashboard | Nhân viên | Lịch và số liệu theo phạm vi | Đã bàn giao |
| /crm/leads | Q, sales, leader | Lọc, ghi chú, chuyển đổi | Email trùng, mất bộ lọc |
| /crm/customers | Nhân viên | Khách 360°, lịch sử và giao dịch | Ngoài phạm vi |
| /crm/pipeline | Q, sales, leader | Cơ hội, giá trị, giai đoạn | Chuyển sai bước |
| /crm/inventory | Q, sales, leader | Tra tình trạng và giá căn | Tạm giữ, hết căn |
| /crm/appointments | Q, sales, leader, support | Đối chiếu ID, giờ, xác nhận, bàn giao | Sai chủ, trùng lịch |
| /crm/reservations | Q, sales, leader | Giữ căn, liên hệ danh sách chờ | Xung đột, hết hạn |
| /crm/payments | Q, finance | Đối soát đặt cọc | Sai số tiền, trạng thái chưa rõ |
| /crm/contracts | Q, legal | Hợp đồng, phiên bản, duyệt | Thiếu điều kiện ký |
| /crm/tasks | Q, sales, leader, support, legal | Việc theo người phụ trách | Hoàn tất, danh sách rỗng |
| /crm/support | Q, support | Hỗ trợ, phản hồi, mở lại | Sai hội thoại |
| /crm/marketing | Q | Chiến dịch | Quyền ghi, dữ liệu thiếu |
| /crm/reports | Q, leader, finance | Lọc theo kỳ và xuất | Kỳ rỗng |
| /crm/personal | Nhân viên | Lịch cá nhân, tùy chọn | Không còn lịch |
| /management/dashboard | Q, leader, legal, finance | Tổng hợp vận hành | Thiếu quyền |
| /management/teams | Q, leader | Xem nhân sự, thay đổi theo quyền ghi | Leader chỉ xem nhân sự |
| /management/approvals | Q, leader, legal, finance | Hồ sơ, số tiền, chấp thuận, từ chối | Leader gia hạn, legal hợp đồng, finance hoàn hoặc điều chỉnh |
| /management/inventory | Q | Dự án và quỹ căn | Đổi giá cần phê duyệt |
| /management/finance | Q, finance, legal | Thanh toán và hợp đồng | Trạng thái ngoại lệ, quyền ghi riêng |
| /management/security | Q | Ma trận quyền CRM và Management | Chỉ đọc, không cấp quyền tại đây |
| /management/cms | Q | Chỉnh nội dung website | Dữ liệu không hợp lệ |
| /management/settings | Q | Cấu hình demo | Không thay đổi bảo mật thật |

Yêu thích và tài liệu nằm trong các trang trên. Không có tuyến đăng nhập máy chủ, hợp đồng điện tử thật, giao dịch ngân hàng thật hoặc hàng đợi đồng bộ giữa các trình duyệt. Kiểm tra hai người mua dùng hai actor trên cùng snapshot mô phỏng theo thứ tự.
