# 14 · Tích hợp media sau duyệt

Hiện ba mục ảnh tại [media-manifest.ts](../../apps/web/src/lib/media-manifest.ts) được đọc bởi [CinematicMedia](../../apps/web/src/features/marketing/cinematic-media.tsx). Nhận dạng bằng id và projectId, thêm unitId và roomId khi có. Các mô hình có nhiều mức chi tiết sử dụng bộ nạp GLB riêng. Thay GLB phải giữ trục, tỷ lệ, điểm chọn và dữ liệu căn. Chưa hợp nhất toàn bộ tài nguyên vào cùng một bộ nạp.

1. Giữ bản master ngoài Git, ghi model, thời điểm, giấy phép, SHA-256 và phê duyệt. Xuất MP4 H.264 yuv420p faststart cho desktop và mobile, WebM VP9 là tùy chọn. Bỏ audio không dùng. Không dùng AV1 làm nguồn duy nhất. Giữ poster WebP, thử AVIF khi đo được lợi ích và có fallback.
2. Đặt các bản web đã duyệt trên cùng origin. Thay một mục trong arrival, giữ thông tin chữ và ảnh. Ví dụ cấu hình tương lai cho mục lake, chưa có các URL phim này.

```ts
lake: {
  ...concept("stillwater-blue-hour", "Hai tháp bên hồ lúc chiều muộn", 763,
    "/images/library/stillwater-blue-hour-mobile.webp"),
  type: "video",
  duration: 5,
  desktopSource: { mp4: "/films/lake.mp4", webm: "/films/lake.webm" },
  mobileSource: { mp4: "/films/lake-mobile.mp4" },
  license: "Thay bằng hồ sơ cấp phép và mã duyệt thực tế",
},
```

3. Đặt poster khớp khung đầu và xem ở 360, 390, 768, 1440 và 1920 px. Nguồn chỉ gắn khi thấy ít nhất 25% vùng phim, ưu tiên WebM tương thích. Video muted, playsInline, có thể tạm dừng. Khi ẩn tab, cuộn ra, ưu tiên giảm chuyển động, tiết kiệm dữ liệu, mạng 2G hoặc bộ nhớ thấp, kiểm tra dừng phát. Nếu lỗi tải, poster vẫn hiển thị.
4. Thử 404, từ chối autoplay, đổi hướng màn hình, tắt tiếng, thao tác bàn phím, độ ổn định bố cục và chi phí mạng. Nếu lỗi, trả mục về type image. Phát phim thương mại thật chưa đánh giá.
