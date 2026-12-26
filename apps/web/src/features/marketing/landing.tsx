"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Search, ShieldCheck, Layers, Compass, Sparkles } from "lucide-react";
import { ArtImage } from "@/components/art-image";
import { LinkButton } from "@/components/ui";
import { LuxurySelect } from "@/components/luxury-select";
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
    a: "Toàn bộ trạng thái căn hộ (Trống, Đang giữ, Đã đặt cọc, Đã bán), diện tích và bảng giá đều đọc từ cùng một nguồn dữ liệu nghiệp vụ duy nhất xuyên suốt trang chủ, /explorer, /showroom và CRM 10 vai trò.",
  },
  {
    q: "Tôi có thể chuyển đổi giữa mặt cắt kiến trúc và mô hình WebGL trực tiếp?",
    a: "Có. Trong /showroom bạn có thể chọn tầng, kéo thanh thời gian ngày ↔ đêm, mở góc nhìn cầu 360° từng phòng, đồng thời chuyển ngay sang sa bàn WebGL độ chi tiết cao (/showroom?view=cinema) chỉ với một nút bấm.",
  },
  {
    q: "Hệ thống demo có thực hiện giao dịch hoặc gửi dữ liệu ra bên ngoài không?",
    a: "Không. Phiên bản này vận hành hoàn toàn trên trình duyệt bằng bộ nhớ cục bộ (localStorage/sessionStorage), không thu tiền thật, không gửi email/SMS thật và tuân thủ nguyên tắc tối thiểu hóa dữ liệu (PDPL 91/2025).",
  },
  {
    q: "Làm thế nào để trải nghiệm đầy đủ 10 vai trò vận hành doanh nghiệp?",
    a: "Truy cập trang Đăng nhập (/sign-in) và chọn bất kỳ vai trò nào từ Khách mua, Tư vấn viên, Trưởng nhóm, CSKH, Pháp chế, Tài chính, Nhân sự, Giám đốc kinh doanh đến Quản trị công ty và Quản trị nền tảng để vào bảng điều khiển chuyên biệt.",
  },
];

const perspectiveCards = [
  {
    eyebrow: "KIẾN TRÚC & ÁNH SÁNG",
    title: "Mặt cắt không gian ngày & đêm",
    copy: "So sánh sắc độ vật liệu đá tự nhiên, gỗ óc chó và hệ kính Low-E từ nắng sớm đến hoàng hôn ven sông.",
    img: "/images/signature/stillwater-cutaway-day.webp",
    href: "/showroom",
    cta: "Mở mặt cắt A0302",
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
    title: "Luồng nghiệp vụ 10 vai trò chuẩn xác",
    copy: "Từ giữ chỗ tạm thời, đối soát đặt cọc, duyệt pháp lý đến quản trị quỹ hoàn tiền theo chuẩn kiểm toán.",
    img: "/images/signature/stillwater-arrival.webp",
    href: "/sign-in",
    cta: "Trải nghiệm 10 vai trò",
    icon: ShieldCheck,
  },
];

const siteViews = [
  {
    label: "Hồ bơi vô cực",
    shot: "pool",
    image: "/images/signature/stillwater-pool-4k.webp",
    title: "Dọc theo mặt hồ vô cực.",
    copy: "Mặt nước muối ấm dài 50 m hòa vào đường chân trời sông lớn, bao quanh bởi chòi nghỉ gỗ tếch và hiên đá travertine.",
    stats: ["50 m Hồ bơi nước mặn", "Chòi nghỉ teak riêng tư", "Tầm nhìn trực diện sông"],
  },
  {
    label: "Sảnh tháp A",
    shot: "lobby",
    image: "/images/signature/stillwater-arrival-lobby-4k.webp",
    title: "Qua ngưỡng sảnh thông tầng.",
    copy: "Hàng cột đá travertine Ý cao 9 m nối sân đài phun nước với không gian lễ tân ốp gỗ óc chó và đèn chùm thạch anh.",
    stats: ["9 m Sảnh thông tầng", "Lễ tân 24/7 concierge", "Đá travertine & óc chó"],
  },
  {
    label: "Tổng thể ven sông",
    shot: "aerial",
    image: "/images/signature/stillwater-aerial-masterplan.webp",
    title: "Giữa hai tháp cong.",
    copy: "Từ trên cao hiện rõ trục công viên nội khu, hồ bơi trung tâm và đường dạo ven sông khép kín dài 1,2 km.",
    stats: ["280 m Mặt tiền sông", "68% Mật độ cây xanh", "1,2 km Đường dạo ven hồ"],
  },
];

export default function Landing() {
  const data = useDemo((s) => s.data);
  const [amenity, setAmenity] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [projectFilter, setProjectFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [budgetFilter, setBudgetFilter] = useState("");
  const site = data.projects.find((p) => p.id === "stillwater");
  const home = data.properties.find((p) => p.id === "A0302");
  const { run, notify } = useDemo();

  return (
    <main id="main" className="flagship-landing">
      <CinematicHero />
      <form className="atelier-search" action="/discover">
        <label>
          <span>DỰ ÁN</span>
          <LuxurySelect
            ariaLabel="Chọn dự án"
            name="projectId"
            value={projectFilter}
            onChange={setProjectFilter}
            options={[
              { value: "", label: "Mọi không gian", hint: "Tất cả dự án đang mở" },
              ...data.projects.map((p) => ({
                value: p.id,
                label: p.name,
                hint: p.location,
              })),
            ]}
          />
        </label>
        <label>
          <span>LOẠI HÌNH</span>
          <LuxurySelect
            ariaLabel="Loại hình"
            name="type"
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: "", label: "Tất cả loại hình" },
              { value: "Căn hộ", label: "Căn hộ" },
              { value: "Penthouse", label: "Penthouse" },
            ]}
          />
        </label>
        <label>
          <span>NGÂN SÁCH</span>
          <LuxurySelect
            ariaLabel="Ngân sách"
            name="maxPrice"
            value={budgetFilter}
            onChange={setBudgetFilter}
            options={[
              { value: "", label: "Khoảng giá của bạn" },
              { value: "8", label: "Đến 8 tỷ" },
              { value: "10", label: "Đến 10 tỷ" },
              { value: "15", label: "Đến 15 tỷ" },
            ]}
          />
        </label>
        <button className="button" type="submit">
          <Search size={17} />
          Tìm không gian
        </button>
      </form>

      <section className="atelier-story container">
        <div className="story-copy-col">
          <p className="eyebrow">01 / THE ARVESSA PERSPECTIVE</p>
          <h2>
            Từ bờ hồ
            <br />
            đến <em>bậc cửa.</em>
          </h2>
          <p>
            Ở The Stillwater, mái hiên nối lối dạo ven hồ với sảnh đón thông tầng. Lên đến từng căn hộ,
            khoảng lùi ấy trở thành ban công sâu thoáng gió — nơi ánh nắng chiều dừng lại nhẹ nhàng
            trước hệ kính Low-E 3 lớp, mở trọn tầm nhìn ra mặt nước tĩnh lặng.
          </p>
          <div className="story-metrics-strip" aria-label="Thông số kiến trúc nổi bật">
            <div className="story-metric-box">
              <strong>280 m</strong>
              <small>Mặt tiền sông thoáng mở</small>
            </div>
            <div className="story-metric-box">
              <strong>68%</strong>
              <small>Diện tích cảnh quan xanh</small>
            </div>
            <div className="story-metric-box">
              <strong>3,4 m</strong>
              <small>Chiều cao trần thông thủy</small>
            </div>
            <div className="story-metric-box">
              <strong>Low-E</strong>
              <small>Kính hộp 3 lớp cách âm</small>
            </div>
          </div>
          <div className="material-swatches" aria-label="Bảng vật liệu chủ đạo">
            <span className="material-swatch">
              <i style={{ background: "linear-gradient(135deg,#e7dfd0,#cbbca3)" }} />
              Đá Travertine Ý
            </span>
            <span className="material-swatch">
              <i style={{ background: "linear-gradient(135deg,#6b4b34,#3b2618)" }} />
              Gỗ óc chó Bắc Mỹ
            </span>
            <span className="material-swatch">
              <i style={{ background: "linear-gradient(135deg,#dfc080,#9c7938)" }} />
              Đồng xước Champagne
            </span>
          </div>
          <Link className="underlined-link" href="/about">
            Góc nhìn của ARVESSA <ArrowUpRight size={16} />
          </Link>
        </div>
        <figure className="arrival-study">
          <ArtImage
            src="/images/signature/stillwater-arrival-lobby-4k.webp"
            alt="Sảnh đón thông tầng đá travertine và gỗ óc chó tại The Stillwater"
            width={1600}
            height={1000}
            loading="lazy"
            fetchPriority="low"
            sizes="(max-width:900px) 92vw, 54vw"
          />
          <figcaption>Sảnh đón Welcome Pavilion · Đá travertine Ý &amp; gỗ óc chó Bắc Mỹ</figcaption>
        </figure>
      </section>

      <section id="collection" className="atelier-collection">
        <div className="container">
          <div className="atelier-section-heading">
            <div>
              <p className="eyebrow">02 / SELECTED ADDRESSES &amp; RESIDENCES</p>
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
            Xoay toàn khu, chọn trực tiếp từng tầng trên mặt đứng hoàng hôn, kéo thanh thời gian
            ngày ↔ đêm trên mặt cắt 3D và bước vào từng căn hộ bằng cầu panorama 360° thực sự.
          </p>
          <LinkButton href="/showroom">
            Bước vào showroom 3D <ArrowUpRight size={17} />
          </LinkButton>
          <div className="spatial-quick-pills">
            <Link href="/showroom">
              <Sparkles size={13} /> Mặt đứng &amp; chọn tầng
            </Link>
            <Link href="/showroom?view=cinema&unit=A0302">WebGL chi tiết cao</Link>
            <Link href="/explorer?mode=aerial">Tổng mặt bằng River View</Link>
          </div>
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
              <b>{data.properties.filter((p) => p.projectId === site?.id).length}</b> căn
            </span>
          </div>
        </div>
        <SpatialPreview />
      </section>

      <section className="atelier-living">
        <div className="atelier-living-image">
          <ArtImage
            src="/images/signature/stillwater-360-living.webp"
            alt="Phối cảnh phòng khách căn hộ mẫu A0302 hướng công viên và sông"
            width={1600}
            height={900}
            loading="lazy"
            sizes="(max-width:700px) 100vw, 50vw"
          />
          <span>THE STILLWATER / PRIVATE SPACES · A0302</span>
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
              `Tháp ${home.tower} · Tầng ${home.floor} · ${home.area} m² · ${home.beds} phòng ngủ · Hướng ${home.direction}`}
          </p>
          <div className="living-room-specs" aria-label="Phân khu không gian A0302">
            <div>
              <strong>Phòng khách &amp; Ban công</strong>
              <small>38 m² · Kính chạm sàn</small>
            </div>
            <div>
              <strong>Bếp đảo &amp; Bàn ăn</strong>
              <small>18 m² · Đá Calacatta</small>
            </div>
            <div>
              <strong>Master Suite</strong>
              <small>26 m² · Phòng thay đồ riêng</small>
            </div>
            <div>
              <strong>Phòng ngủ 2 &amp; Logia</strong>
              <small>25 m² · Thông gió chéo</small>
            </div>
          </div>
          <Link className="atelier-text-link" href="/properties/A0302">
            Xem bản vẽ CAD &amp; hồ sơ A0302 <ArrowUpRight size={17} />
          </Link>
          {home && (
            <div className="arrival-details">
              <Link href="/showroom?unit=A0302&scene=A0302&view=model">
                Nội thất 3D ↗
              </Link>
              <Link href="/properties/A0302?view=tour#residence">
                Tour 360° ↗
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
            key={siteViews[amenity].image}
            src={siteViews[amenity].image}
            alt={`The Stillwater · ${siteViews[amenity].label}`}
            width={1600}
            height={900}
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
                onClick={() => {
                  setAmenity(index);
                  sound("selection");
                }}
              >
                {view.label}
              </button>
            ))}
          </div>
          <div className="amenity-note" aria-live="polite">
            <h3>{siteViews[amenity].title}</h3>
            <p>{siteViews[amenity].copy}</p>
            <div className="amenity-stat-badges">
              {siteViews[amenity].stats.map((st) => (
                <span key={st}>{st}</span>
              ))}
            </div>
            <Link
              className="underlined-link"
              href="/explorer?mode=aerial"
              style={{ marginTop: 14 }}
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
            ["01", "Khám phá", "Lọc tồn kho theo tháp, tầng, hướng và ngân sách thực tế.", "/discover"],
            ["02", "Trải nghiệm", "Đặt lịch tham quan riêng tư hoặc khám phá trước qua 3D/360°.", "/appointments"],
            ["03", "Lựa chọn", "Đối chiếu bản vẽ CAD, dự toán 4 đợt và thông số phòng.", "/properties/A0302"],
            ["04", "Tiếp nối", "Theo dõi giữ căn, đối soát cọc, hợp đồng và bàn giao.", "/buyer/dashboard"],
          ].map(([n, title, desc, href]) => (
            <Link key={n} href={href}>
              <small>{n}</small>
              <div>
                <span>{title}</span>
                <small className="journey-desc">{desc}</small>
              </div>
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

      <section className="atelier-invitation atelier-invitation-split">
        <div className="invitation-bg" aria-hidden="true">
          <img
            loading="lazy"
            src="/images/signature/stillwater-arrival-portecochere-4k.webp"
            alt=""
          />
        </div>
        <div className="container invitation-grid">
          <div className="invitation-left">
            <img
              loading="lazy"
              src="/brand/arvessa-mark-inverse.svg"
              alt=""
              width={48}
              height={48}
            />
            <p className="eyebrow">09 / PRIVATE VIEWING INVITATION</p>
            <h2>
              Ghé xem
              <br />
              <em>The Stillwater.</em>
            </h2>
            <p className="invitation-lead">
              Khám phá sảnh đón Arrival, mặt cắt ánh sáng tầng vườn, tầng sông &amp; Penthouse A0604 tầng 6,
              tổng mặt bằng River View và hệ thống điều hành 10 vai trò trong một không gian thống nhất.
            </p>
            <div className="invitation-actions">
              <LinkButton href="/appointments?property=A0302">
                Đặt lịch tư vấn
              </LinkButton>
              <Link className="invitation-ghost-btn" href="/showroom">
                Mở Showroom 3D <ArrowUpRight size={16} />
              </Link>
              <Link className="invitation-ghost-btn" href="/sign-in">
                Đăng nhập 10 vai trò <ArrowUpRight size={16} />
              </Link>
            </div>
            <p className="fine-print">
              Trải nghiệm trình diễn · Không gửi email/SMS hoặc thực hiện giao dịch thật.
            </p>
          </div>
          <aside className="invitation-gallery-card" aria-label="Thông tin Private Sales Gallery">
            <span className="gallery-tag">PRIVATE SALES GALLERY</span>
            <h3>Thảo Điền Waterfront Pavilion</h3>
            <p>
              Trải nghiệm riêng tư 1:1 cùng chuyên viên kiến trúc &amp; tư vấn trên sa bàn 3D và mô hình căn hộ mẫu thực tế.
            </p>
            <div className="gallery-meta">
              <div><small>GIỜ MỞ CỬA</small><strong>08:30 – 20:00</strong></div>
              <div><small>ĐÓN KHÁCH</small><strong>Theo lịch hẹn riêng</strong></div>
              <div><small>DỰ ÁN MỞ BÁN</small><strong>3 địa chỉ · 84 căn</strong></div>
              <div><small>HOTLINE DEMO</small><strong>1900 0000</strong></div>
            </div>
            <Link href="/explorer?mode=aerial" className="gallery-cta-link">
              Xem vị trí trên sa bàn ven sông <ArrowUpRight size={15} />
            </Link>
          </aside>
        </div>
      </section>
    </main>
  );
}
