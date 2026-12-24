# ARVESSA — Cổng Tài Liệu Doanh Nghiệp

**Nền tảng Quản trị Kinh doanh Bất động sản Tích hợp & Trực quan hóa Không gian 3D**  
**Thương hiệu:** ARVESSA — *Architecture · Vision · Experience*  
**Ứng dụng trực tuyến:** [https://arvessa-platform.vercel.app/](https://arvessa-platform.vercel.app/)  
**Repository:** [Shuuma4869/Arvessa-real-estate-platform](https://github.com/Shuuma4869/Arvessa-real-estate-platform)

## Hướng dẫn đọc theo vai trò

| Vai trò | Tài liệu chính | Mục tiêu |
|---|---|---|
| Giám đốc / Chủ dự án | [README chính](../README.md) · [04-operations-roles-and-demo-playbook.md](04-operations-roles-and-demo-playbook.md) | Tầm nhìn sản phẩm, phạm vi 4 workspace và kịch bản trình diễn điều hành |
| Kiến trúc sư hệ thống / Backend | [01-system-architecture.md](01-system-architecture.md) | Kiến trúc Hexagonal Gateway, ánh xạ OpenAPI 3.1 và lộ trình PostgreSQL |
| BA / Pháp chế / Tài chính | [02-business-rules-and-compliance.md](02-business-rules-and-compliance.md) | Máy trạng thái, Maker-Checker, quỹ số dư chung, sổ cái và kiểm soát pháp lý VN |
| Thiết kế / 3D ArchViz | [03-spatial-archviz-and-design-system.md](03-spatial-archviz-and-design-system.md) | Hệ nhận diện *Architectural Aperture*, WebGL2/Three.js, ánh sáng và nguồn tài sản |
| QA / DevOps | [05-qa-performance-and-deployment.md](05-qa-performance-and-deployment.md) | Chiến lược kiểm thử tự động, ngân sách hiệu năng, CI và triển khai Vercel |

## Danh mục tài liệu chuẩn

1. [01-system-architecture.md](01-system-architecture.md) — Kiến trúc tổng thể & sẵn sàng tích hợp Backend/DB.
2. [02-business-rules-and-compliance.md](02-business-rules-and-compliance.md) — Quy tắc nghiệp vụ doanh nghiệp & khung tuân thủ pháp lý Việt Nam.
3. [03-spatial-archviz-and-design-system.md](03-spatial-archviz-and-design-system.md) — Hệ thiết kế & kiến trúc trình diễn không gian 3D.
4. [04-operations-roles-and-demo-playbook.md](04-operations-roles-and-demo-playbook.md) — Ma trận 9 vai trò, tuyến đường & kịch bản vận hành mẫu.
5. [05-qa-performance-and-deployment.md](05-qa-performance-and-deployment.md) — Đảm bảo chất lượng, hiệu năng & quy trình phát hành.

> **Lưu ý minh bạch:** Phiên bản hiện tại là hệ thống mô phỏng vận hành phía frontend (`Dữ liệu mô phỏng vận hành`). Mọi giao dịch tài chính, chữ ký hợp đồng và xác thực phiên đều chạy trên bộ dữ liệu giả lập cục bộ nhằm làm tiền đề trực tiếp cho giai đoạn triển khai Backend API và cơ sở dữ liệu PostgreSQL.
