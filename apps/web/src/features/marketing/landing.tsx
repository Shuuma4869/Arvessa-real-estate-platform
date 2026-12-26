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
    q: "ARVESSA đảm nhận vai trò gì trong quá trình tôi tìm và mua nhà?",
    a: "ARVESSA đồng hành từ bước tìm hiểu dự án, tổ chức tham quan căn mẫu, đối chiếu hồ sơ và lịch thanh toán đến điều phối nghiệm thu bàn giao. Công tác thi công xây dựng và quản lý vận hành tòa nhà thuộc phạm vi chủ đầu tư và đơn vị vận hành đối tác.",
  },
  {
    q: "Dữ liệu căn hộ trên Tổng mặt bằng, Showroom 3D và trang Tìm căn có khớp nhau không?",
    a: "Có. Tình trạng từng căn (Còn trống, Đang giữ, Đã cọc, Đã bán), diện tích và mức giá minh họa đều đọc từ cùng một danh mục dữ liệu duy nhất xuyên suốt toàn bộ giao diện.",
  },
  {
    q: "Nếu ngày nhận bàn giao phát hiện lỗi hoàn thiện nhỏ thì ai theo dõi xử lý?",
    a: "Bộ phận CSKH và Bàn giao lập phiếu kiểm tra gắn đúng mã căn, hẹn mốc xử lý cùng đội kỹ thuật đối tác và chỉ đóng phiếu sau khi gia chủ kiểm tra lại và xác nhận đạt.",
  },
  {
    q: "Phiên bản này có thu tiền thật hay gửi thông tin cá nhân ra bên ngoài không?",
    a: "Không. Đây là phiên bản trình diễn frontend chạy hoàn toàn cục bộ trên trình duyệt, không thu tiền thật, không gửi email/SMS ra ngoài và không yêu cầu nhập thông tin nhạy cảm thật.",
  },
];

const ecosystemSteps = [
  {
    step: "01",
    phase: "Tư vấn & chọn căn",
    owner: "Chuyên viên kinh doanh & Điều phối",
    buyerGets: "Danh sách căn phù hợp, bảng so sánh 2–4 căn và lịch tham quan riêng.",
    partnerNote: "Áp dụng cho cả kênh trực tiếp và đại lý ủy quyền.",
  },
  {
    step: "02",
    phase: "Hồ sơ & báo giá hiệu lực",
    owner: "Sản phẩm, Pháp chế & Sales Admin",
    buyerGets: "Bảng giá có thời hạn, hồ sơ công bố dự án và lệnh giữ căn rõ thời gian.",
    partnerNote: "Chỉ mở giữ căn khi dự án đủ điều kiện mô phỏng.",
  },
  {
    step: "03",
    phase: "Thanh toán & hợp đồng",
    owner: "Kế toán công nợ & Kiểm soát độc lập",
    buyerGets: "Chứng từ đối soát theo từng đợt, so sánh phiên bản hợp đồng và tiến độ minh bạch.",
    partnerNote: "Tách biệt người lập và người duyệt kiểm soát.",
  },
  {
    step: "04",
    phase: "Bàn giao & hậu mãi",
    owner: "CSKH & Điều phối bàn giao",
    buyerGets: "Lịch nghiệm thu, danh sách chỉnh sửa lỗi tồn có hẹn cụ thể và quyền tái mở phiếu.",
    partnerNote: "Đội kỹ thuật chủ đầu tư/nhà thầu thực hiện sửa chữa theo lịch phối hợp.",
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
          <p className="eyebrow">VỀ ARVESSA · TỪ BỜ HỒ ĐẾN BẬC CỬA</p>
          <h2>
            Chọn một căn nhà bắt đầu từ
            <br />
            <em>những chi tiết kiểm chứng được.</em>
          </h2>
          <p>
            ARVESSA đồng hành cùng gia đình từ buổi xem dự án đầu tiên đến ngày nghiệm thu bàn giao. Thay vì dừng ở ảnh phối cảnh đẹp mắt, mọi dự án trong danh mục đều minh bạch diện tích, hướng nắng, bảng giá hiệu lực và người phụ trách ở từng cột mốc.
          </p>
          <div className="story-metrics-strip" aria-label="Tiêu chí minh bạch tại ARVESSA">
            <div className="story-metric-box">
              <strong>3 dự án</strong>
              <small>TP.HCM · Hà Nội · Đà Nẵng</small>
            </div>
            <div className="story-metric-box">
              <strong>84 căn</strong>
              <small>Đồng bộ 1 nguồn dữ liệu mẫu</small>
            </div>
            <div className="story-metric-box">
              <strong>4 bước</strong>
              <small>Tư vấn đến nghiệm thu bàn giao</small>
            </div>
            <div className="story-metric-box">
              <strong>Rõ nguồn</strong>
              <small>Tách bạch ảnh phối cảnh &amp; mặt bằng</small>
            </div>
          </div>
          <div className="material-swatches" aria-label="Vật liệu kiến trúc tiêu biểu">
            <span className="material-swatch">
              <i style={{ background: "linear-gradient(135deg,#e7dfd0,#cbbca3)" }} />
              Đá Travertine mờ
            </span>
            <span className="material-swatch">
              <i style={{ background: "linear-gradient(135deg,#6b4b34,#3b2618)" }} />
              Gỗ óc chó hoàn thiện sáp
            </span>
            <span className="material-swatch">
              <i style={{ background: "linear-gradient(135deg,#dfc080,#9c7938)" }} />
              Đồng xước hoàn thiện mịn
            </span>
          </div>
          <Link className="underlined-link" href="/about">
            Tìm hiểu cách ARVESSA làm việc <ArrowUpRight size={16} />
          </Link>
        </div>
        <figure className="arrival-study">
          <ArtImage
            src="/images/signature/stillwater-arrival-lobby-card.webp"
            alt="Ảnh phối cảnh minh họa sảnh đón đá travertine và gỗ óc chó tại The Stillwater"
            width={1280}
            height={720}
            loading="lazy"
            fetchPriority="low"
            sizes="(max-width:900px) 92vw, 54vw"
          />
          <figcaption>Ảnh phối cảnh minh họa · Sảnh đón The Stillwater (đá travertine &amp; gỗ óc chó)</figcaption>
        </figure>
      </section>

      <section id="collection" className="atelier-collection">
        <div className="container">
          <div className="atelier-section-heading">
            <div>
              <p className="eyebrow">DỰ ÁN TIÊU BIỂU · CÙNG MỘT CƠ SỞ SO SÁNH</p>
              <h2>
                Ba địa chỉ.
                <br />
                <em>Ba nhịp sống khác nhau.</em>
              </h2>
            </div>
            <p>
              So sánh The Stillwater, Cedar House và Horizon Bay theo vị trí, nhu cầu ở và trạng thái mở bán trước khi chọn từng căn.{" "}
              <Link className="underlined-link" href="/projects">Xem toàn bộ danh mục dự án ↗</Link>
            </p>
          </div>
        </div>
        <ImmersivePropertyCarousel />
      </section>

      <section id="he-sinh-thai" className="atelier-journey container">
        <p className="eyebrow">HỆ SINH THÁI PHỤC VỤ · THEO MỘT CĂN HỘ XUYÊN SUỐT</p>
        <h2>
          Từ lúc chọn căn đến bàn giao,
          <br />
          <em>luôn rõ ai tiếp nhận bước tiếp theo.</em>
        </h2>
        <div>
          {ecosystemSteps.map((item) => (
            <Link key={item.step} href={item.step === "01" ? "/discover" : item.step === "02" ? "/properties/A0302" : item.step === "03" ? "/buyer/payments" : "/journal/handover-balcony-door"}>
              <small>{item.step} · {item.owner}</small>
              <div>
                <span>{item.phase}</span>
                <small className="journey-desc">
                  {item.buyerGets} ({item.partnerNote})
                </small>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </div>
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
            fetchPriority="low"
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
            fetchPriority="low"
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

      <section className="atelier-perspectives container">
        <div className="atelier-section-heading">
          <div>
            <p className="eyebrow">VĂN HÓA PHỤC VỤ &amp; CHUYÊN TRANG GÓC NHÌN</p>
            <h2>
              Khi ngày bàn giao có một cánh cửa chưa khép khít,
              <br />
              <em>ai theo việc này đến cùng?</em>
            </h2>
          </div>
          <Link className="underlined-link" href="/journal">
            Mở chuyên trang Góc nhìn <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="perspective-grid">
          <article className="perspective-card">
            <div className="perspective-media">
              <ArtImage
                src="/images/signature/stillwater-360-living.webp"
                alt="So sánh ánh sáng phòng khách A0302 lúc 8 giờ sáng và 16 giờ chiều"
                width={800}
                height={450}
                loading="lazy"
                sizes="(max-width:768px) 92vw, 31vw"
              />
              <span className="perspective-icon" aria-hidden="true">
                <Layers size={16} />
              </span>
            </div>
            <div className="perspective-body">
              <p className="eyebrow">ÁNH SÁNG &amp; KIẾN TRÚC</p>
              <h3>Cùng một phòng khách A0302, 8 giờ và 16 giờ khác nhau thế nào?</h3>
              <p>Đối chiếu cùng một góc camera mô phỏng trong căn mẫu hướng Đông Nam để thấy chiều sâu ban công giảm chói ra sao.</p>
              <Link href="/journal/light-and-space" className="underlined-link" onClick={() => sound("ui.tap")}>
                Đọc bài phân tích ánh sáng <ArrowUpRight size={15} />
              </Link>
            </div>
          </article>

          <article className="perspective-card">
            <div className="perspective-media">
              <ArtImage
                src="/images/signature/stillwater-arrival-lobby-card.webp"
                alt="Quy trình 4 bước xử lý lỗi bàn giao tại ARVESSA"
                width={800}
                height={450}
                loading="lazy"
                fetchPriority="low"
                sizes="(max-width:768px) 92vw, 31vw"
              />
              <span className="perspective-icon" aria-hidden="true">
                <ShieldCheck size={16} />
              </span>
            </div>
            <div className="perspective-body">
              <p className="eyebrow">VĂN HÓA &amp; BÀN GIAO</p>
              <h3>Cánh cửa ban công chưa khép khít: 4 bước theo đến cùng</h3>
              <p>Ghi nhận có mã phiếu, điều phối kỹ thuật theo hạn SLA, nghiệm thu lại cùng gia chủ và giữ quyền tái mở nếu lỗi lặp lại.</p>
              <Link href="/journal/handover-balcony-door" className="underlined-link" onClick={() => sound("ui.tap")}>
                Xem quy trình xử lý thực tế <ArrowUpRight size={15} />
              </Link>
            </div>
          </article>

          <article className="perspective-card">
            <div className="perspective-media">
              <ArtImage
                src="/images/signature/cedar-exterior-4k.webp"
                alt="So sánh vật liệu và mặt bằng ba dự án ARVESSA"
                width={800}
                height={450}
                loading="lazy"
                sizes="(max-width:768px) 92vw, 31vw"
              />
              <span className="perspective-icon" aria-hidden="true">
                <Compass size={16} />
              </span>
            </div>
            <div className="perspective-body">
              <p className="eyebrow">KINH NGHIỆM CHỌN CĂN</p>
              <h3>Đọc mặt bằng và kiểm tra vật liệu trước buổi xem nhà</h3>
              <p>Phân biệt ảnh phối cảnh minh họa với thông số diện tích, hướng gió và chính sách thanh toán trên cả 3 dự án.</p>
              <Link href="/journal/considered-living" className="underlined-link" onClick={() => sound("ui.tap")}>
                Đọc hướng dẫn đối chiếu <ArrowUpRight size={15} />
              </Link>
            </div>
          </article>
        </div>
      </section>

      <section className="atelier-faq-band">
        <div className="container atelier-faq-grid">
          <div className="faq-column">
            <p className="eyebrow">CÂU HỎI THƯỜNG GẶP &amp; KẾT NỐI</p>
            <h2>
              Thông tin rõ ràng.
              <br />
              <em>Trước khi đặt lịch gặp mặt.</em>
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
            <p className="eyebrow">ĐĂNG KÝ TƯ VẤN (LƯU TRONG PHIÊN DEMO)</p>
            <h3>Để lại câu hỏi cho chuyên viên</h3>
            <p className="fine-print">
              Yêu cầu chỉ lưu cục bộ trên trình duyệt để minh họa quy trình tiếp nhận; không gửi ra máy chủ bên ngoài.
            </p>
            <Inquiry propertyId="A0302" />
          </div>
        </div>
      </section>

      <section className="atelier-invitation atelier-invitation-split">
        <div className="invitation-bg" aria-hidden="true">
          <img
            loading="lazy"
            fetchPriority="low"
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
            <p className="eyebrow">ĐẶT LỊCH THAM QUAN &amp; TRẢI NGHIỆM KHÔNG GIAN</p>
            <h2>
              Bắt đầu từ buổi xem nhà
              <br />
              <em>dành riêng cho gia đình bạn.</em>
            </h2>
            <p className="invitation-lead">
              Xem danh mục ba dự án, trải nghiệm mô hình 3D căn hộ mẫu A0302 hoặc đăng nhập cổng khách hàng &amp; vận hành để kiểm chứng toàn bộ hành trình mua nhà.
            </p>
            <div className="invitation-actions">
              <LinkButton href="/appointments?property=A0302">
                Đặt lịch tham quan
              </LinkButton>
              <Link className="invitation-ghost-btn" href="/projects">
                Danh mục 3 dự án <ArrowUpRight size={16} />
              </Link>
              <Link className="invitation-ghost-btn" href="/sign-in">
                Cổng khách hàng &amp; demo <ArrowUpRight size={16} />
              </Link>
            </div>
            <p className="fine-print">
              Phiên bản trình diễn frontend · Không phát sinh giao dịch tiền thật hay gửi email/SMS.
            </p>
          </div>
          <aside className="invitation-gallery-card" aria-label="Thông tin liên hệ minh họa">
            <span className="gallery-tag">KHÔNG GIAN ĐÓN TIẾP MINH HỌA</span>
            <h3>Lịch đón khách theo hẹn riêng</h3>
            <p>
              Chuẩn bị sẵn mặt bằng tỷ lệ, phương án tài chính 4 đợt và tài liệu dự án theo đúng những mã căn bạn đã lưu trước buổi gặp.
            </p>
            <div className="gallery-meta">
              <div><small>GIỜ ĐÓN KHÁCH</small><strong>08:30 – 20:00</strong></div>
              <div><small>HÌNH THỨC</small><strong>Đặt lịch trước 1:1</strong></div>
              <div><small>DANH MỤC MẪU</small><strong>3 dự án · 84 căn</strong></div>
              <div><small>PHẠM VI DEMO</small><strong>17 vai doanh nghiệp</strong></div>
            </div>
            <Link href="/explorer?mode=aerial" className="gallery-cta-link">
              Xem tổng mặt bằng The Stillwater <ArrowUpRight size={15} />
            </Link>
          </aside>
        </div>
      </section>
    </main>
  );
}
