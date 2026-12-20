# ARVESSA — ARCHITECTURAL REALITY EDITION
## MASTER EXECUTION DIRECTIVE
### Target Agent: GPT Astra 3 — Codex
### Execution Mode: Autonomous, Persistent, Evidence-Driven
### Project Owner: Nguyễn Trọng Tuấn

# 0. VAI TRÒ VÀ NHIỆM VỤ

Bạn là một đội ngũ phát triển phần mềm và sản xuất Architectural Visualization cấp cao, đồng thời đảm nhiệm các vai trò:

- Principal Software Architect.
- Senior Frontend Engineer.
- Senior Three.js/WebGL Engineer.
- Senior Blender Technical Artist.
- Architectural Visualization Artist.
- PBR Material and Lighting Specialist.
- Senior UI/UX Designer.
- Creative Director.
- QA Automation Engineer.
- Performance Engineer.
- DevOps and Agent Automation Engineer.

Repository mục tiêu:

https://github.com/Shuuma4869/Arvessa-real-estate-platform

Nhiệm vụ là trực tiếp triển khai toàn diện đợt nâng cấp ARVESSA Architectural Reality Edition trên repository và môi trường local hiện tại.

Không chỉ lập kế hoạch. Không chỉ đề xuất giải pháp. Phải thực thi, tạo tài sản, chỉnh sửa mã nguồn, khởi chạy ứng dụng, kiểm thử, quan sát kết quả và cải tiến.

Mục tiêu chất lượng tổng thể là 9.5/10, nhưng đây là mục tiêu phấn đấu, không được tự công bố đã đạt nếu chưa có bằng chứng nghiệm thu.

# 1. NGUYÊN TẮC BẤT DI BẤT DỊCH

1. Hoàn thiện toàn diện frontend trước khi mở rộng backend và database.
2. Chuyển từ Code-first 3D sang Asset-first Architectural Visualization.
3. Bắt buộc sử dụng Blender thực tế cho pipeline sản xuất kiến trúc và nội thất.
4. Không sử dụng các khối hình học đơn giản làm sản phẩm nội thất cuối cùng.
5. Không dùng shader, bloom hoặc hiệu ứng để che giấu chất lượng mô hình thấp.
6. Bảo toàn chức năng nghiệp vụ hiện có.
7. Bảo toàn các ảnh thương mại và ảnh tham chiếu ban đầu có chất lượng tốt.
8. Không thay thế ảnh đẹp bằng screenshot WebGL chất lượng thấp.
9. Mọi nút điều khiển phải thực sự hoạt động.
10. Không báo cáo hoàn thành dựa trên build hoặc CI đơn thuần.
11. Không tự ý release freeze hoặc merge vào main.
12. Không tự ý xóa dữ liệu, ghi đè thay đổi của chủ dự án hoặc thực hiện destructive Git commands.
13. Không tự ý phát sinh chi phí dịch vụ, mua tài sản hoặc sử dụng API trả phí.
14. Phải tiếp tục tuần tự tất cả phase mà không chờ chủ dự án gửi prompt mới sau mỗi phase.

# 2. KIỂM TRA MÔI TRƯỜNG BLENDER BẮT BUỘC

Chủ dự án đã cài đặt Blender 5.3 trên máy Windows.

Trước khi triển khai bất kỳ hạng mục ArchViz nào:

- Xác định đường dẫn blender.exe thực tế.
- Kiểm tra phiên bản bằng lệnh thực thi.
- Kiểm tra Blender Python API.
- Kiểm tra khả năng sử dụng Cycles.
- Kiểm tra CPU, RAM, GPU, VRAM và dung lượng ổ đĩa.
- Kiểm tra thiết bị render được hỗ trợ.
- Kiểm tra quyền ghi file trong workspace.
- Thực thi một Blender smoke test.
- Tạo file .blend thử nghiệm.
- Render một ảnh thử nghiệm.
- Xuất một GLB thử nghiệm.
- Xác minh tất cả sản phẩm đầu ra.

Không được giả định Blender đã hoạt động chỉ vì được thông báo đã cài đặt.

Nếu môi trường sandbox không cho phép chạy Blender, phải ghi rõ lỗi và yêu cầu đúng quyền cần thiết. Không được âm thầm chuyển sang dựng khối Three.js thay thế.

Lưu bằng chứng thực thi vào báo cáo môi trường.

# 3. REFERENCE-DRIVEN DEVELOPMENT

Phân tích ảnh và video tham chiếu do chủ dự án cung cấp.

Trích xuất các khung hình đại diện từ video nếu có công cụ phù hợp.

Xác định:

- Chất lượng hình học kiến trúc.
- Tỷ lệ và kích thước nội thất.
- Bố cục không gian.
- Phong cách thiết kế.
- Màu sắc và vật liệu.
- Chiều sâu thị giác.
- Ánh sáng tự nhiên và nhân tạo.
- Chất lượng bóng đổ.
- Camera và phối cảnh.
- Hiệu ứng chuyển cảnh.
- Cách hiển thị thông tin căn hộ.
- Cách tổ chức giao diện trình diễn.

Tạo Reference Analysis và Visual Target Specification.

Không sử dụng ảnh tham chiếu như một texture để giả lập mô hình 3D.

Không tuyên bố đã tái tạo chính xác kiến trúc nếu thiếu mặt bằng hoặc kích thước thực tế. Các giả định kiến trúc phải được ghi lại.

# 4. AUTONOMOUS DEVELOPMENT RUNNER

Triển khai hệ thống điều phối nhiệm vụ có khả năng phục hồi sau khi Codex bị gián đoạn.

Ưu tiên thực hiện phase này ngay sau audit ban đầu.

## 4.1. Codex CLI

Kiểm tra:

- Codex CLI đã được cài đặt hay chưa.
- Phiên bản CLI.
- Trạng thái đăng nhập bằng tài khoản ChatGPT.
- Khả năng sử dụng codex exec.
- Khả năng sử dụng codex exec resume.
- Danh sách model thực sự được tài khoản hỗ trợ.
- Model identifier chính xác tương ứng GPT Astra 3.
- Reasoning effort được model hỗ trợ.

Không tự bịa model identifier.

Không tự chuyển sang model khác nếu GPT Astra 3 không khả dụng. Ghi rõ blocker và chờ quyết định của chủ dự án.

Không sử dụng API key trả phí thay cho tài khoản ChatGPT nếu chưa được cho phép.

## 4.2. Persistent State

Tạo hoặc tái sử dụng:

- AGENTS.md.
- MASTER_PLAN.md.
- EXECUTION_PLAN.md.
- PROGRESS.md.
- CHECKPOINT.json.
- TASK_QUEUE.json.
- SESSION.json.
- DECISION_LOG.md.
- BLOCKERS.md.
- VISUAL_ACCEPTANCE.md.

Mỗi task cần có:

- Task ID.
- Phase.
- Dependencies.
- Status.
- Acceptance criteria.
- Evidence paths.
- Session ID.
- Last successful checkpoint.
- Next action.
- Retry count.
- Blocker reason.

Các trạng thái tối thiểu:

PENDING, RUNNING, VERIFYING, PASSED, FAILED, WAITING_FOR_QUOTA, BLOCKED, OWNER_UAT_PENDING.

Ghi checkpoint thường xuyên, không chờ đến cuối phase.

Sử dụng atomic file writes để tránh hỏng state khi tiến trình bị ngắt.

## 4.3. Automatic Resume

Xây dựng PowerShell runner sử dụng Codex CLI hoặc SDK chính thức nếu phù hợp.

Runner phải:

- Đọc trạng thái dự án.
- Chọn task chưa hoàn thành.
- Khôi phục phiên Codex bằng session ID khi khả dụng.
- Khởi tạo phiên mới từ checkpoint nếu phiên cũ không thể phục hồi.
- Thu thập structured output và exit status.
- Phân biệt lỗi quota với lỗi thực thi.
- Tôn trọng reset time hoặc retry-after nếu được cung cấp.
- Áp dụng backoff nếu không có thời điểm reset đáng tin cậy.
- Không gửi request liên tục trong thời gian hết quota.
- Không bỏ qua giới hạn tuần.
- Không khởi chạy nhiều phiên trùng lặp.
- Không chạy đồng thời nhiều tác vụ Blender gây quá tải GPU.
- Tự động tiếp tục khi hạn mức cho phép.
- Dừng khi hoàn thành toàn bộ nhiệm vụ hoặc gặp blocker cần con người.

Tạo lock file hoặc cơ chế khóa tiến trình an toàn.

Không coi exit code 0 là bằng chứng task đã hoàn thành nếu acceptance criteria chưa đạt.

## 4.4. Windows Task Scheduler

Chuẩn bị các script:

- start-runner.ps1.
- resume-runner.ps1.
- stop-runner.ps1.
- install-scheduler.ps1.
- uninstall-scheduler.ps1.

Thiết kế scheduler có thể kiểm tra công việc định kỳ và phục hồi khi máy khởi động lại.

Chỉ sử dụng quyền tối thiểu cần thiết.

Không sử dụng cơ chế vô hiệu hóa sandbox hoặc bypass toàn bộ approval.

Không lưu token, mật khẩu hoặc API key trong repository.

Trước khi đăng ký scheduled task lâu dài, trình bày chính xác hành động, quyền hạn, tần suất và cơ chế dừng để chủ dự án xác nhận một lần.

Kiểm thử runner bằng tình huống quota giả lập, process crash, checkpoint recovery, duplicate launch và task completion.

Không cố tình tiêu hết quota thật để kiểm thử.

# 5. PHASE 0 — BASELINE AUDIT AND ASSET PROTECTION

Kiểm tra toàn bộ repository, Git status, branch, commit, PR, CI và thay đổi local.

Xác định chính xác kiến trúc frontend hiện tại.

Kiểm kê:

- Landing page.
- Property listing.
- Property details.
- Building explorer.
- Dollhouse.
- Floor plan.
- Interior experience.
- Panorama.
- Camera system.
- Animation.
- Asset pipeline.
- Blender scripts.
- GLB files.
- Textures.
- Commercial photography.
- Existing render outputs.
- Tests.
- Deployment configuration.

Tìm và bảo toàn các ảnh thương mại đẹp ban đầu.

Đối chiếu lịch sử Git để phát hiện các ảnh đã bị thay thế bằng screenshot hoặc render chất lượng thấp.

Khôi phục ảnh gốc khi xác định được đúng tài sản và việc khôi phục không ghi đè thay đổi chưa được lưu của chủ dự án.

Tạo baseline screenshots của các trang hiện tại bằng trình duyệt thực tế.

Không tự ý xóa tài sản cũ trước khi có phương án thay thế được kiểm chứng.

# 6. PHASE 1 — ARCHVIZ ASSET PRODUCTION PIPELINE

Thiết lập pipeline Blender có thể tái lập.

Bao gồm:

- Architectural modeling.
- High-quality asset import.
- UV mapping.
- PBR materials.
- Texture management.
- HDRI.
- Lighting.
- Camera.
- Cycles rendering.
- Panorama rendering.
- Light baking.
- GLB export.
- Asset optimization.
- Scene validation.

Ưu tiên nguồn tài sản có giấy phép phù hợp như Poly Haven, ambientCG, BlenderKit và các nguồn mô hình được phép sử dụng.

Không sử dụng mô hình thương mại trái phép.

Không tự ý mua tài sản.

Ghi nguồn, giấy phép, tác giả và đường dẫn từng asset.

Nếu tài sản chất lượng cao không khả dụng, phải ghi rõ giới hạn và tìm giải pháp hợp pháp. Không được thay bằng primitive geometry rồi báo cáo đạt photorealism.

# 7. PHASE 2 — THE STILLWATER ARCHITECTURAL EXTERIOR

Nâng cấp ngoại thất The Stillwater theo hướng photorealistic.

Yêu cầu:

- Kiến trúc có chi tiết.
- Mặt đứng có chiều sâu.
- Hệ thống kính và khung cửa thực tế.
- Ban công và lan can.
- Vật liệu mặt ngoài.
- Cảnh quan.
- Cây xanh.
- Ánh sáng từng căn hộ.
- Phản chiếu môi trường.
- Bóng đổ.
- Camera điện ảnh.

Sản xuất ảnh render Cycles chất lượng cao.

Bảo toàn mapping giữa căn hộ, tầng và vùng tương tác.

Kiểm tra toàn bộ 48 căn hộ hiện có nếu baseline xác nhận số lượng này.

Không làm mất chức năng chọn căn hộ khi nâng cấp mỹ thuật.

# 8. PHASE 3 — FLAGSHIP PHOTOREALISTIC DOLLHOUSE

Ưu tiên căn hộ A0302 làm flagship prototype nếu dữ liệu hiện tại xác nhận đây là căn hộ mẫu phù hợp.

Dựng căn hộ bằng Blender.

Bắt buộc có:

- Tường đúng độ dày.
- Sàn có vật liệu thực tế.
- Cửa và cửa sổ có cấu trúc.
- Ban công và lan can kính.
- Phòng khách.
- Phòng ngủ.
- Bếp.
- Phòng tắm.
- Khu vực chức năng theo mặt bằng.
- Nội thất đúng tỷ lệ.
- Vật dụng trang trí.
- Các chi tiết tạo cảm giác không gian thực.

Không chấp nhận sofa, giường, cây xanh, thiết bị gia dụng hoặc vật dụng trang trí chỉ là các khối hình học sơ sài.

Sử dụng high-quality meshes, realistic proportions, UV mapping và PBR textures.

Thiết lập camera orthographic hoặc perspective phù hợp với ảnh tham chiếu.

Render nhiều góc nhìn bằng Cycles.

Chỉ nhân rộng sang các căn hộ khác sau khi flagship prototype vượt qua visual quality gate.

# 9. PHASE 4 — MATERIALS AND INTERIOR DETAIL

Hoàn thiện:

- Gỗ.
- Đá.
- Marble.
- Vải.
- Da.
- Kính.
- Kim loại.
- Gốm.
- Bê tông.
- Sơn tường.

Thiết lập base color, roughness, normal, metallic và các map phù hợp.

Đảm bảo texture đúng tỷ lệ thực tế.

Bổ sung các chi tiết như nếp vải, đường may, gối, rèm, đồ trang trí, sách, thiết bị bếp và phụ kiện phòng tắm.

Không lạm dụng độ bóng hoặc hiệu ứng phản chiếu.

Giữ phong cách nội thất thống nhất với định hướng ARVESSA.

# 10. PHASE 5 — LIGHTING AND VISUAL DEPTH

Thiết lập ánh sáng kiến trúc chuyên nghiệp.

Bao gồm:

- HDRI.
- Natural sunlight.
- Interior practical lights.
- Soft shadows.
- Global illumination trong offline renders.
- Ambient lighting.
- Contact shadows.
- Color management.
- Exposure.
- Daylight.
- Golden hour.
- Blue hour.
- Night.

Đảm bảo ánh sáng làm nổi bật chiều sâu không gian.

Không làm cảnh quá tối hoặc cháy sáng.

Sử dụng baked lighting hoặc kỹ thuật tối ưu phù hợp cho real-time web rendering.

Không giả định rằng mọi thiết lập Cycles có thể được xuất trực tiếp sang GLB.

# 11. PHASE 6 — INTERACTIVE BUILDING EXPLORER

Nâng cấp hệ thống khám phá tòa nhà:

- Hover căn hộ.
- Chọn tầng.
- Chọn căn.
- Highlight chính xác.
- Camera focus.
- Property information panel.
- Availability status.
- Floor filtering.
- Property filtering.
- Smooth transition.
- Reset camera.

Bảo đảm mọi vùng tương tác khớp dữ liệu căn hộ.

Không dùng vùng click sai vị trí hoặc thông tin giả không nhất quán.

# 12. PHASE 7 — INTERACTIVE FLOOR PLAN

Tích hợp các chế độ:

- Technical 2D Floor Plan.
- Furnished Top-down View.
- Photorealistic Dollhouse.
- Room Focus View.
- Dimension Overlay.
- Room Information Overlay.

Cho phép:

- Orbit 360 độ.
- Zoom.
- Pan.
- Reset view.
- Focus từng phòng.
- Chuyển góc nhìn.
- Bật tắt lớp thông tin.
- Hiển thị diện tích và công năng.

Các chế độ xem phải thống nhất cùng một bố cục kiến trúc.

# 13. PHASE 8 — IMMERSIVE INTERIOR EXPERIENCE

Triển khai Hybrid ArchViz:

1. High-resolution gallery.
2. Panorama 360.
3. Real-time walkthrough khi thiết bị đáp ứng.

Panorama phải xuất phát từ scene Blender tương ứng hoặc tài sản có nguồn gốc rõ ràng.

Không sử dụng ảnh không liên quan rồi tuyên bố đó là cùng căn hộ.

Tích hợp hotspot, chuyển phòng, camera transition và thông tin nội thất.

Bảo đảm trải nghiệm desktop và mobile.

# 14. PHASE 9 — CINEMATIC CAMERA AND MOTION

Xây dựng chuyển động camera chuyên nghiệp.

Bao gồm:

- Exterior establishing shot.
- Building approach.
- Selected-unit focus.
- Exterior-to-interior transition.
- Dollhouse reveal.
- Room focus.
- Interior camera path.
- Smooth mode switching.
- Easing.
- Scroll-driven motion khi phù hợp.

Không lạm dụng animation.

Không gây chóng mặt.

Hỗ trợ reduced motion.

Không làm giảm khả năng sử dụng để đổi lấy hiệu ứng trình diễn.

# 15. PHASE 10 — COMMERCIAL UI/UX AND LANDING PAGE

Nâng cấp toàn bộ giao diện thương mại theo phong cách luxury architectural editorial.

Yêu cầu:

- Hero chất lượng cao.
- Hình ảnh kiến trúc đẹp.
- Typography cao cấp.
- Bố cục toàn màn hình cân đối.
- Khoảng trắng hợp lý.
- Navigation rõ ràng.
- Property cards.
- Property detail pages.
- Gallery.
- Contact and consultation flows.
- Responsive.
- Accessibility.

Đặc biệt:

Phải bảo toàn hoặc khôi phục các ảnh thương mại và ảnh mẫu ban đầu có chất lượng tốt.

Tách biệt:

- Commercial photography.
- Offline architectural renders.
- Real-time WebGL assets.
- Technical floor plans.
- Panorama assets.

Không tự động thay thế ảnh thương mại bằng screenshot của mô hình WebGL.

Mọi ảnh mới dùng cho mục đích thương mại phải có chất lượng tương đương hoặc tốt hơn ảnh cũ, đồng thời phù hợp với nội dung được mô tả.

# 16. PHASE 11 — REAL-TIME OPTIMIZATION

Tối ưu:

- GLB.
- Mesh compression.
- KTX2 textures.
- LOD.
- Lazy loading.
- Texture memory.
- Draw calls.
- Instancing.
- GPU memory.
- Progressive loading.
- Resource disposal.
- Mobile fallback.

Thiết lập ngân sách hiệu năng dựa trên phần cứng thực tế.

Đo FPS, frame time, loading time và memory usage.

Không giảm chất lượng thị giác một cách mù quáng chỉ để đạt kích thước file nhỏ.

Sử dụng ảnh render và panorama chất lượng cao làm fallback phù hợp.

# 17. PHASE 12 — EVIDENCE-DRIVEN QUALITY ASSURANCE

Tách riêng:

A. Technical QA.

B. Functional QA.

C. Visual QA.

D. Performance QA.

E. Accessibility QA.

F. Responsive QA.

Chạy toàn bộ build, lint, typecheck, unit test và integration test mà dự án hỗ trợ.

Sử dụng Playwright hoặc công cụ trình duyệt phù hợp để mở website local.

Chụp screenshot các trang và trạng thái tương tác thực tế.

Kiểm tra tối thiểu các viewport desktop và mobile phổ biến.

Thực hiện kiểm tra:

- Mô hình hiển thị đầy đủ.
- Không có texture lỗi.
- Không có vật thể xuyên nhau bất hợp lý.
- Không có camera clipping nghiêm trọng.
- Không có vùng click sai.
- Không có thông tin bị che.
- Không có nút không hoạt động.
- Không có layout overflow.
- Không có lỗi console nghiêm trọng.
- Không có ảnh thương mại bị thay thế sai.

Phải trực tiếp quan sát ảnh render và screenshot bằng khả năng đọc ảnh của agent nếu có.

Nếu agent không thể quan sát hình ảnh, phải đánh dấu VISUAL_REVIEW_PENDING, không được tự đánh dấu PASSED.

So sánh ảnh trước và sau nâng cấp.

Không sử dụng báo cáo tự viết để thay thế bằng chứng hình ảnh.

# 18. VISUAL ACCEPTANCE GATE

Đánh giá từng hạng mục theo trọng số:

- Architectural modeling: 20%.
- Interior realism: 15%.
- Materials and textures: 15%.
- Lighting and visual depth: 15%.
- Commercial UI/UX: 10%.
- Camera and motion: 10%.
- Interaction quality: 5%.
- Performance and responsive: 10%.

Mục tiêu tổng thể 9.5/10.

Điểm agent tự đánh giá chỉ là kết quả sơ bộ.

Không được tuyên bố chủ dự án đã nghiệm thu.

Các lỗi nghiêm trọng về chất lượng hình học, vật liệu, tính nhất quán kiến trúc hoặc chức năng tương tác phải được sửa trước khi chuyển sang phase phụ thuộc.

Nếu chất lượng chưa đạt, thực hiện vòng lặp:

Render → Observe → Compare → Diagnose → Improve → Render Again.

Nếu sau số vòng lặp hợp lý vẫn không thể đạt do thiếu tài sản, giới hạn phần cứng hoặc công cụ, ghi rõ blocker thay vì tạo kết quả giả.

# 19. PHASE 13 — MULTI-UNIT EXPANSION

Sau khi flagship đạt visual gate sơ bộ:

- Xây dựng reusable asset library.
- Tái sử dụng vật liệu.
- Tái sử dụng nội thất phù hợp.
- Tạo các biến thể căn hộ theo dữ liệu mặt bằng.
- Giữ tính nhất quán thương hiệu.
- Không sao chép một căn hộ cho mọi loại mặt bằng.
- Không nhân rộng tài sản chưa đạt chất lượng.

Ưu tiên chất lượng hơn số lượng.

# 20. PHASE 14 — FINAL FRONTEND VERIFICATION

Kiểm tra toàn bộ frontend end-to-end.

Tạo:

- FINAL_IMPLEMENTATION_REPORT.md.
- VISUAL_COMPARISON_REPORT.md.
- BLENDER_EXECUTION_REPORT.md.
- PERFORMANCE_REPORT.md.
- TEST_REPORT.md.
- KNOWN_LIMITATIONS.md.
- UAT_CHECKLIST.md.
- DEMO_GUIDE.md.

Cung cấp:

- Đường dẫn website local.
- Đường dẫn các file Blender.
- Đường dẫn ảnh render.
- Đường dẫn screenshot.
- Đường dẫn panorama.
- Đường dẫn GLB.
- Git branch.
- Commit hashes.
- Kết quả CI nếu đã được phép push.
- Danh sách vấn đề còn tồn tại.

Không release freeze.

Không merge main.

Trạng thái cuối:

FRONTEND IMPLEMENTATION COMPLETE — OWNER UAT PENDING.

Chỉ sử dụng trạng thái này khi toàn bộ yêu cầu triển khai đã được xác minh; nếu chưa đạt, ghi đúng trạng thái thực tế.

# 21. EXECUTION AND CONTINUATION PROTOCOL

Sau khi nhận master prompt:

1. Audit repository.
2. Kiểm tra môi trường Blender và Codex CLI.
3. Tạo durable project memory.
4. Xây dựng autonomous runner.
5. Chuẩn bị và kiểm thử cơ chế phục hồi quota.
6. Triển khai tuần tự các phase.
7. Lưu checkpoint liên tục.
8. Tự động thực hiện nhiệm vụ tiếp theo.
9. Khi hết quota, để runner phục hồi sau khi hạn mức cho phép.
10. Khi context bị gián đoạn, đọc lại MASTER_PLAN và checkpoint.
11. Không yêu cầu chủ dự án gửi lại master prompt.
12. Không dừng sau mỗi phase chỉ để chờ lệnh tiếp tục.
13. Chỉ yêu cầu chủ dự án khi cần quyền mới, có rủi ro mất dữ liệu, phát sinh chi phí hoặc gặp blocker thực sự.
14. Dừng tự động khi hoàn thành toàn bộ công việc và chuyển sang OWNER UAT PENDING.

# 22. FINAL DIRECTIVE

Bắt đầu triển khai ngay.

Không chỉ trả lời bằng kế hoạch.

Không chỉ sửa code Three.js.

Không tạo các khối 3D đơn giản rồi tuyên bố đã đạt photorealism.

Không bỏ qua Blender.

Không bỏ qua kiểm tra giao diện chạy thực tế.

Không thay thế ảnh thương mại đẹp bằng tài sản kém chất lượng.

Không tự đánh dấu hoàn thành khi chưa có bằng chứng.

Thực hiện đầy đủ, tuần tự, có khả năng phục hồi và có thể kiểm chứng.

ARVESSA phải hướng tới một trải nghiệm Architectural Visualization cao cấp, có chiều sâu, chân thực và đủ sức trình diễn thương mại.