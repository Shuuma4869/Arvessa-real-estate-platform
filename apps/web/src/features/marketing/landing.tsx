"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Search, ShieldCheck, Layers, Compass } from "lucide-react";
import { ArtImage } from "@/components/art-image";
import { LinkButton } from "@/components/ui";
import { useDemo } from "@/services/store";
import { sound } from "@/lib/sound";
import { ImmersivePropertyCarousel } from "./carousel";
import { SpatialPreview } from "../spatial/spatial-preview";
import { CinematicHero } from "./cinematic-hero";
import { Inquiry } from "./inquiry";
import "./public-spatial.css";

const landingFaqs = [
  {
    q: "Mô hình Showroom 3D và Tổng mặt bằng có khớp dữ liệu tồn kho không?",
    a: "Toàn bộ trạng thái căn hộ (Trống, Đang giữ, Đã đặt cọc, Đã bán), diện tích và bảng giá đều đọc từ cùng một nguồn dữ liệu nghiệp vụ duy nhất xuyên suốt trang chủ, /explorer, /showroom và CRM 9 vai trò.",
  },
  {
    q: "Tôi có thể chuyển đổi giữa mặt cắt kiến trúc và mô hình WebGL trực tiếp?",
    a: "Có. Trong /showroom bạn có thể chọn tầng, kéo thanh thời gian ngày ↔ đêm, mở góc nhìn 360° từng phòng, đồng thời chuyển ngay sang sa bàn WebGL tương tác (/showroom?view=cinema) chỉ với một nút bấm.",
  },
  {
    q: "Hệ thống demo có thực hiện giao dịch hoặc gửi dữ liệu ra bên ngoài không?",
    a: "Không. Phiên bản này vận hành hoàn toàn trên trình duyệt bằng bộ nhớ cục bộ (localStorage/sessionStorage), không thu tiền thật, không gửi email/SMS thật và tuân thủ nguyên tắc tối thiểu hóa dữ liệu (PDPL 91/2025).",
  },
  {
    q: "Làm thế nào để trải nghiệm đầy đủ 9 vai trò vận hành doanh nghiệp?",
    a: "Truy cập trang Đăng nhập (/sign-in) và chọn bất kỳ vai trò nào từ Khách mua, Tư vấn viên, Trưởng nhóm, CSKH, Pháp lý, Tài chính, Quản lý dự án đến Quản trị hệ thống và Quản trị nền tảng để vào bảng điều khiển chuyên biệt.",
  },
];

const perspectiveCards = [
  {
    eyebrow: "KIẾN TRÚC & ÁNH SÁNG",
    title: "Mặt cắt không gian ngày & đêm",
    copy: "So sánh sắc độ vật liệu đá tự nhiên, gỗ óc chó và hệ kính Low-E từ nắng sớm đến hoàng hôn ven sông.",
    img: "/images/signature/stillwater-cutaway-day.webp",
    href: "/showroom",
    cta: "Mở mặt cắt 9B",
    icon: Layers,
  },
  {
    eyebrow: "TỔNG MẶT BẰNG",
    title: "Điều hướng đa tháp & lọc giỏ hàng",
    copy: "Xem vị trí từng tòa tháp trên toàn cảnh sông nước, lọc theo tầng và lưu nhanh vào danh sách so sánh.",
    img: "/images/signature/stillwater-aerial-masterplan.webp",
    href: "/explorer?mode=aerial",
    cta: "Xem tổng mặt bằng",
    icon: Compass,
  },
  {
    eyebrow: "VẬN HÀNH MINH BẠCH",
    title: "Luồng nghiệp vụ 9 vai trò chuẩn xác",
    copy: "Từ giữ chỗ tạm thời, đối soát đặt cọc, duyệt pháp lý đến quản trị quỹ hoàn tiền theo chuẩn kiểm toán.",
    img: "/images/signature/stillwater-arrival.webp",
    href: "/sign-in",
    cta: "Trải nghiệm 9 vai trò",
    icon: ShieldCheck,
  },
];
const siteViews = [
  {
    label: "Hồ bơi",
    shot: "pool",
    title: "Dọc theo mặt hồ.",
    copy: "Từ sàn hiên, nhìn qua mặt nước đến hàng cây cuối lối dạo.",
  },
  {
    label: "Sảnh tháp A",
    shot: "entrance",
    title: "Qua ngưỡng sảnh.",
    copy: "Hàng cột lùi vào dưới những lớp ban công. Mái đón nối sân ngoài với sảnh tầng trệt.",
  },
  {
    label: "Tổng thể",
    shot: "aerial",
    title: "Giữa hai tháp.",
    copy: "Từ trên cao có thể đọc được vị trí hai tháp, lối vào và trục hồ chạy dọc khu đất.",
  },
];

export default function Landing() {
  const data = useDemo((s) => s.data);
  const [amenity, setAmenity] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const site = data.projects.find(p=>p.id==="stillwater");
  const home = data.properties.find((p) => p.id === "A0302");
  const { run, notify } = useDemo();
  return (
    <main id="main" className="flagship-landing">
      <CinematicHero />
      <form className="atelier-search" action="/discover">
        <label>
          <span>DỰ ÁN</span>
          <select name="projectId" aria-label="Chọn dự án">
            <option value="">Mọi không gian</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>LOẠI HÌNH</span>
          <select name="type" aria-label="Loại hình">
            <option value="">Tất cả loại hình</option>
            <option>Căn hộ</option>
            <option>Penthouse</option>
          </select>
        </label>
        <label>
          <span>NGÂN SÁCH</span>
          <select name="maxPrice" aria-label="Ngân sách">
            <option value="">Khoảng giá của bạn</option>
            <option value="8">Đến 8 tỷ</option>
            <option value="10">Đến 10 tỷ</option>
            <option value="15">Đến 15 tỷ</option>
          </select>
        </label>
        <button className="button" type="submit">
          <Search size={17} />
          Tìm không gian
        </button>
      </form>
      <section className="atelier-story container">
        <p className="eyebrow">01 / THE ARVESSA PERSPECTIVE</p>
        <div>
          <h2>
            Từ bờ hồ
            <br />
            đến <em>bậc cửa.</em>
          </h2>
          <p>
            Ở The Stillwater, mái hiên nối lối dạo ven hồ với sảnh. Lên đến căn
            hộ, khoảng lùi ấy trở thành ban công, nơi nắng chiều dừng lại trước
            cửa kính.
          </p>
          <Link className="underlined-link" href="/about">
            Góc nhìn của ARVESSA <ArrowUpRight size={16} />
          </Link>
        </div>
        <figure className="arrival-study">
          <ArtImage src="/images/library/tower-study-1600.webp" alt="Nghiên cứu ánh sáng trên mặt đứng" width={1024} height={1536} loading="lazy" sizes="(max-width:700px) 90vw, 24vw"/>
          <figcaption>Nghiên cứu mặt đứng · ARVESSA</figcaption>
        </figure>
      </section>
      <section id="collection" className="atelier-collection">
        <div className="container">
          <div className="atelier-section-heading">
            <div>
              <p className="eyebrow">02 / SELECTED ADDRESSES & RESIDENCES</p>
              <h2>
                Những địa chỉ.
                <br />
                <em>Những cách ở.</em>
              </h2>
            </div>
            <p>
              Mỗi địa chỉ là một góc nhìn khác.
              <br />
              Kéo để tìm không gian của bạn.
            </p>
          </div>
        </div>
        <ImmersivePropertyCarousel />
      </section>
      <section className="atelier-spatial container">
        <div>
          <p className="eyebrow">03 / ARCHITECTURE, BROUGHT TO LIFE</p>
          <h2>
            The Stillwater
            <br />
            <em>trên sa bàn.</em>
          </h2>
          <p>
            Xoay toàn khu, khám phá tầng và chọn căn trong một mô hình kiến trúc
            tương tác. Cùng một dữ liệu xuyên suốt hành trình của bạn.
          </p>
          <LinkButton href="/showroom">
            Bước vào showroom 3D <ArrowUpRight size={17} />
          </LinkButton>
          <Link
            className="source-study-link"
            href="/projects/stillwater#masterplan"
          >
            Xem tổng mặt bằng The Stillwater <ArrowUpRight size={15} />
          </Link>
          <div className="spatial-facts">
            <span>
              <b>{site?.towers.length}</b> tháp
            </span>
            <span>
              <b>{site?.floors}</b> tầng
            </span>
            <span>
              <b>{data.properties.filter(p=>p.projectId===site?.id).length}</b> căn
            </span>
          </div>
        </div>
        <SpatialPreview />
      </section>
      <section className="atelier-living">
        <div className="atelier-living-image">
          <ArtImage
            src="/images/library/stillwater-two-bedroom-1600.webp"
            alt="Minh họa không gian sống tại The Stillwater"
            width={1600}
            height={1067}
            loading="lazy"
            sizes="(max-width:700px) 100vw, 50vw"
          />
          <span>THE STILLWATER / PRIVATE SPACES</span>
        </div>
        <div className="atelier-living-copy">
          <p className="eyebrow">04 / THE ART OF LIVING</p>
          <h2>
            Căn A0302
            <br />
            <em>bên hiên.</em>
          </h2>
          <p>
            {home &&
              `Tháp ${home.tower} · Tầng ${home.floor} · ${home.area} m² · ${home.beds} phòng ngủ`}
          </p>
          <Link className="atelier-text-link" href="/properties/A0302">
            Xem mặt bằng A0302 <ArrowUpRight size={17} />
          </Link>
          {home && (
            <div className="arrival-details">
              <Link href="/showroom?unit=A0302&scene=A0302&view=model">
                Nội thất 3D ↗
              </Link>
              <button
                aria-pressed={data.favorites.includes(home.id)}
                onClick={() =>
                  void run({ type: "favorite", id: home.id }).catch((e) =>
                    notify(e.message),
                  )
                }
              >
                {data.favorites.includes(home.id) ? "Đã lưu" : "Lưu căn"}
              </button>
              <button
                aria-pressed={data.comparisons.includes(home.id)}
                onClick={() =>
                  void run({ type: "compare", id: home.id }).catch((e) =>
                    notify(e.message),
                  )
                }
              >
                {data.comparisons.includes(home.id)
                  ? "Bỏ so sánh"
                  : "Thêm để so sánh"}
              </button>
              {data.comparisons.includes(home.id) && (
                <Link href="/compare">Bảng so sánh ↗</Link>
              )}
            </div>
          )}
          <div className="living-materials">
            <span>Đá tự nhiên</span>
            <span>Gỗ ấm</span>
            <span>Ánh sáng</span>
          </div>
        </div>
      </section>
      <section className="atelier-amenities container">
        <div className="atelier-section-heading">
          <div>
            <p className="eyebrow">05 / EVERYDAY, CONSIDERED</p>
            <h2>
              Một vòng
              <br />
              <em>quanh hồ.</em>
            </h2>
          </div>
          <Link className="underlined-link" href="/projects/stillwater">
            The Stillwater <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="amenity-scene">
          <ArtImage
            src={
              amenity === 0
                ? "/images/library/stillwater-pool-1600.webp"
                : `/spatial-flagships/Stillwater-${siteViews[amenity].shot}.webp`
            }
            alt={`The Stillwater · ${siteViews[amenity].label}`}
            width={1600}
            height={1068}
            loading="lazy"
            sizes="90vw"
          />
          <div
            className="site-view-picker"
            role="group"
            aria-label="Góc nhìn cảnh quan"
          >
            {siteViews.map((view, index) => (
              <button
                key={view.shot}
                aria-pressed={amenity === index}
                onClick={() => setAmenity(index)}
              >
                {view.label}
              </button>
            ))}
          </div>
          <div className="amenity-note" aria-live="polite">
            <h3>{siteViews[amenity].title}</h3>
            <p>{siteViews[amenity].copy}</p>
            <Link
              className="underlined-link"
              href="/projects/stillwater#masterplan"
            >
              Xem trên tổng mặt bằng ↗
            </Link>
          </div>
        </div>
      </section>
      <section className="atelier-journey container">
        <p className="eyebrow">06 / A CONSIDERED JOURNEY</p>
        <h2>
          Mọi bước đi.
          <br />
          <em>Đều rõ ràng.</em>
        </h2>
        <div>
          {[
            ["01", "Khám phá", "/discover"],
            ["02", "Trải nghiệm", "/appointments"],
            ["03", "Lựa chọn", "/properties/A0302"],
            ["04", "Tiếp nối", "/buyer/dashboard"],
          ].map(([n, title, href]) => (
            <Link key={n} href={href}>
              <small>{n}</small>
              <span>{title}</span>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
      </section>
      <section className="atelier-perspectives container">
        <div className="atelier-section-heading">
          <div>
            <p className="eyebrow">07 / PERSPECTIVES &amp; STANDARDS</p>
            <h2>
              Ba góc nhìn.
              <br />
              <em>Một chuẩn mực vận hành.</em>
            </h2>
          </div>
          <Link className="underlined-link" href="/showroom">
            Khám phá Showroom 3D <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="perspective-grid">
          {perspectiveCards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.href} className="perspective-card">
                <div className="perspective-media">
                  <ArtImage
                    src={card.img}
                    alt={card.title}
                    width={800}
                    height={450}
                    loading="lazy"
                    sizes="(max-width:768px) 92vw, 31vw"
                  />
                  <span className="perspective-icon" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                </div>
                <div className="perspective-body">
                  <p className="eyebrow">{card.eyebrow}</p>
                  <h3>{card.title}</h3>
                  <p>{card.copy}</p>
                  <Link href={card.href} className="underlined-link" onClick={() => sound("ui.tap")}>
                    {card.cta} <ArrowUpRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="atelier-faq-band">
        <div className="container atelier-faq-grid">
          <div className="faq-column">
            <p className="eyebrow">08 / QUESTIONS &amp; PRIVATE CONSULTATION</p>
            <h2>
              Thông tin rõ ràng.
              <br />
              <em>Trước khi đặt lịch.</em>
            </h2>
            <div className="faq-accordion" role="list">
              {landingFaqs.map((item, i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={item.q} className={`faq-row ${isOpen ? "is-open" : ""}`} role="listitem">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenFaq(isOpen ? null : i);
                        sound("ui.tap");
                      }}
                    >
                      <span>{item.q}</span>
                      <ChevronDown size={18} />
                    </button>
                    {isOpen && <p className="faq-answer">{item.a}</p>}
                  </div>
                );
              })}
            </div>
            <Link className="underlined-link" href="/faq" style={{ marginTop: 18 }}>
              Xem toàn bộ câu hỏi thường gặp <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="inquiry-elevated-card">
            <p className="eyebrow">TƯ VẤN RIÊNG TƯ · ĐỒNG BỘ CRM</p>
            <h3>Ghi nhận yêu cầu tư vấn</h3>
            <p className="fine-print">
              Yêu cầu được lưu trực tiếp vào bảng Leads của đội ngũ Kinh doanh trong phiên trình diễn.
            </p>
            <Inquiry propertyId="A0302" />
          </div>
        </div>
      </section>
      <section className="atelier-invitation">
        <img
          loading="lazy"
          src="/brand/arvessa-mark-inverse.svg"
          alt=""
          width={64}
          height={64}
        />
        <p className="eyebrow">09 / YOUR NEXT PERSPECTIVE</p>
        <h2>
          Ghé xem
          <br />
          <em>The Stillwater.</em>
        </h2>
        <p className="invitation-lead">
          Khám phá sảnh đón Arrival, mặt cắt ánh sáng tầng 9B, Penthouse PH 20 và hệ thống điều hành 9 vai trò trong một không gian thống nhất.
        </p>
        <div className="invitation-actions">
          <LinkButton href="/appointments?property=A0302">
            Đặt lịch tư vấn
          </LinkButton>
          <Link className="invitation-ghost-btn" href="/showroom">
            Mở Showroom 3D <ArrowUpRight size={16} />
          </Link>
          <Link className="invitation-ghost-btn" href="/sign-in">
            Đăng nhập 9 vai trò <ArrowUpRight size={16} />
          </Link>
        </div>
        <p className="fine-print">
          Trải nghiệm trình diễn · Không gửi email/SMS hoặc thực hiện giao dịch
          thật.
        </p>
      </section>
    </main>
  );
}
