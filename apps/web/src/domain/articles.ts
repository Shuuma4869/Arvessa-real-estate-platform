export interface JournalArticle {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  author: string;
  publishedAt: string;
  projectId: string;
  projectLabel: string;
  image: string;
  imageCaption: string;
  comparison?: {
    beforeLabel: string;
    beforeImage: string;
    afterLabel: string;
    afterImage: string;
    note: string;
  };
  paragraphs: string[];
}

export const articles: JournalArticle[] = [
  {
    id: "light-and-space",
    title: "Cùng một phòng khách A0302, ánh sáng lúc 8 giờ sáng và 16 giờ chiều khác nhau thế nào?",
    subtitle:
      "So sánh cùng một góc máy cố định trong căn hộ mẫu hướng Đông Nam để thấy chiều sâu ban công ảnh hưởng ra sao đến độ chói và màu vật liệu.",
    category: "Ánh sáng & Kiến trúc",
    author: "Ban biên tập Kiến trúc ARVESSA",
    publishedAt: "24/12/2026",
    projectId: "stillwater",
    projectLabel: "The Stillwater · A0302",
    image: "/images/signature/stillwater-360-living.webp",
    imageCaption: "Ảnh mô phỏng ánh sáng nội thất căn A0302 (tầng 3, hướng Đông Nam).",
    comparison: {
      beforeLabel: "08:00 sáng · Nắng xiên mát từ hướng Đông Nam",
      beforeImage: "/images/signature/a0302-light-0800.webp",
      afterLabel: "16:00 chiều · Nắng nghiêng ấm cuối ngày",
      afterImage: "/images/signature/a0302-light-1600.webp",
      note: "Hai khung hình được dựng mô phỏng từ cùng một vị trí camera trong mô hình Cycles căn A0302 (tiêu cự 26 mm, độ cao mắt 1,6 m). Kết quả phục vụ hình dung hướng nắng mô phỏng, không thay thế khảo sát thực địa.",
    },
    paragraphs: [
      "Khi đi xem nhà, nhiều gia đình chỉ ghé thăm căn hộ vào một khung giờ duy nhất — thường là buổi trưa cuối tuần — nên dễ bỏ qua sự thay đổi ánh sáng giữa đầu ngày và cuối chiều. Với căn A0302 tại tầng 3 tháp A (hướng Đông Nam), sự khác biệt nằm rõ ở cách ánh nắng đi qua khoảng lùi ban công sâu trước khi chạm vào sàn gỗ sồi và sofa phòng khách.",
      "Lúc 8 giờ sáng, tia nắng đi góc cao vừa phải từ phía sông mang sắc độ trung tính, làm nổi rõ vân gỗ tự nhiên và chất vải lanh mà không gây lóa mặt màn hình hay khu vực bếp đảo phía sau. Trần vữa sáng đóng vai trò phản xạ ánh sáng gián tiếp dịu mắt vào tận hành lang bên trong.",
      "Đến 16 giờ chiều, nguồn sáng chuyển sang sắc độ ấm hơn, đổ bóng dài mềm qua khung cửa kính Low-E và làm ấm tông đá travertine cùng các vách lam gỗ óc chó. Khoảng mái hiên lùi sâu giúp hạn chế nắng gắt chiếu thẳng vào khu vực bàn ăn, đồng thời giữ sự riêng tư khi bước ra ban công.",
      "Trong bản trình diễn ARVESSA, bạn có thể mở trực tiếp căn A0302 ở mô hình 3D để đổi ba mốc nắng (10:30, 17:45 và 20:00), đối chiếu mặt bằng 2D và kiểm tra hướng căn trước khi đặt lịch tham quan thực tế.",
    ],
  },
  {
    id: "handover-balcony-door",
    title: "Cánh cửa ban công chưa khép khít ngày nhận nhà: quy trình 4 bước theo đến cùng.",
    subtitle:
      "Thay vì lời hứa chung chung, đây là cách đội ngũ CSKH, bàn giao và đơn vị kỹ thuật phối hợp xử lý một lỗi thực tế tại buổi nghiệm thu.",
    category: "Văn hóa & Bàn giao",
    author: "Bộ phận CSKH & Bàn giao ARVESSA",
    publishedAt: "19/12/2026",
    projectId: "stillwater",
    projectLabel: "Quy trình hậu mãi · Căn A0204",
    image: "/images/signature/stillwater-arrival-lobby-4k.webp",
    imageCaption: "Ảnh phối cảnh sảnh đón The Stillwater — nơi tiếp nhận hồ sơ bàn giao mô phỏng.",
    paragraphs: [
      "Trong bất kỳ dự án nhà ở nào, chất lượng phục vụ không chỉ nằm ở buổi ký hợp đồng mà bộc lộ rõ nhất khi phát sinh một chi tiết nhỏ ngày nhận chìa khóa — chẳng hạn gioăng cửa lùa ban công chưa khép khít hoặc bản lề tủ bếp cần cân chỉnh lại.",
      "Bước 1 — Ghi nhận ngay tại chỗ có mã phiếu: Cư dân hoặc chuyên viên bàn giao (R13) lập mục kiểm tra lỗi (snag) gắn đúng mã căn, tên phòng, mức độ ưu tiên và thời hạn cam kết phản hồi (SLA), hiển thị đồng thời trên Cổng khách hàng.",
      "Bước 2 — Phân công rõ đơn vị chịu trách nhiệm: Các hạng mục liên quan thi công hoặc vật tư được chuyển tới đội kỹ thuật của chủ đầu tư/nhà thầu đối tác, trong khi ARVESSA giữ vai trò điều phối lịch hẹn và theo dõi tiến độ thay vì đẩy khách tự liên hệ nhiều đầu mối.",
      "Bước 3 & 4 — Nghiệm thu lại và quyền tái mở phiếu: Sau khi kỹ thuật hoàn tất điều chỉnh, nhân sự CSKH hẹn kiểm tra lại cùng gia chủ. Chỉ khi cư dân xác nhận đạt mới đóng phiếu; nếu phát hiện lỗi tái diễn, phiếu có thể tái mở mà vẫn giữ trọn lịch sử xử lý — kể cả khi nhân sự phụ trách có sự điều chuyển nội bộ.",
    ],
  },
  {
    id: "considered-living",
    title: "Đọc mặt bằng và đối chiếu vật liệu trước buổi xem nhà: cần kiểm tra điều gì?",
    subtitle:
      "Cách phân biệt ảnh phối cảnh minh họa với thông số sử dụng thực tế trên cả ba dự án The Stillwater, Cedar House và Horizon Bay.",
    category: "Kinh nghiệm chọn căn",
    author: "Nhóm Tư vấn Sản phẩm ARVESSA",
    publishedAt: "12/12/2026",
    projectId: "cedar",
    projectLabel: "So sánh 3 dự án",
    image: "/images/signature/cedar-exterior-4k.webp",
    imageCaption: "Ảnh phối cảnh kiến trúc thấp tầng Cedar House, Tây Hồ.",
    paragraphs: [
      "Ảnh phối cảnh giúp hình dung cảm giác không gian, nhưng quyết định mua nhà của một gia đình luôn cần tựa vào bốn thông số kiểm chứng được: diện tích sử dụng thực tế, chiều rộng thông thủy ban công, hướng mở cửa sổ phòng ngủ và cấu trúc kỹ thuật khu bếp — logia.",
      "Tại ARVESSA, mỗi trang dự án và hồ sơ căn hộ đều tách bạch rõ nhãn “Ảnh phối cảnh minh họa” với sơ đồ mặt bằng tỷ lệ và bảng thông số diện tích. Khi đưa từ hai đến bốn căn vào bảng so sánh, người mua thấy ngay sự chênh lệch về đơn giá, hướng gió, số phòng tắm và phương án thanh toán theo từng đợt.",
      "Nếu gia đình ưu tiên nhịp sống ven sông gần trung tâm TP.HCM, The Stillwater tập trung vào hai tháp 6 tầng mật độ thấp. Nếu chuộng không gian sân vườn yên tĩnh tại Hà Nội, Cedar House có quy mô 16 căn thấp tầng; còn Horizon Bay (Đà Nẵng) đang ở giai đoạn tiếp nhận quan tâm cho nhu cầu nghỉ dưỡng ven biển.",
      "Trước khi đặt lịch, bạn có thể lưu danh sách căn phù hợp, tính thử kịch bản dòng tiền 4 đợt và ghi sẵn câu hỏi để chuyên viên chuẩn bị đúng tài liệu cho buổi gặp.",
    ],
  },
];

export function readingMinutes(article: JournalArticle): number {
  const words = [article.title, article.subtitle, ...article.paragraphs]
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}
