"use client";
import { canWrite } from "@/domain/permissions";
import { layout, roomReturn } from "../spatial/visit";
import { Inquiry } from "./inquiry";
import { propertyVisual, unitFloorplanThumb } from "@/lib/visual-assets";
import { BackButton } from "@/components/back-button";
import { ArtImage } from "@/components/art-image";
import { useNow } from "@/lib/use-now";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useDemo } from "@/services/store";
import { money, monthlyPayment } from "@/domain/format";
import {
  Field,
  Button,
  Action,
  Empty,
  LinkButton,
  Badge,
} from "@/components/ui";
import { EntityForm } from "@/components/entity-form";
import { brand } from "@/lib/brand";
import { BrandSpecimen } from "./brand-specimen";
import { articles, readingMinutes } from "@/domain/articles";
export { articles };
export function Journal({ id }: { id?: string }) {
  const a = articles.find((x) => x.id === id);
  if (id && !a)
    return (
      <main id="main" className="error-page">
        <h1>Không tìm thấy bài viết.</h1>
        <LinkButton href="/journal">Về Góc nhìn</LinkButton>
      </main>
    );
  const [featured, ...secondary] = articles;
  return a ? (
    <main id="main" className="public-article journal-article-detail">
      <div className="page-back-row" style={{ marginBottom: 18 }}>
        <BackButton href="/journal" tone="light" label="Quay lại Góc nhìn" />
      </div>
      <p className="eyebrow">
        GÓC NHÌN ARVESSA · {a.category.toUpperCase()} · {readingMinutes(a)} PHÚT ĐỌC
      </p>
      <h1>{a.title}</h1>
      <p className="journal-lead-sub">{a.subtitle}</p>
      <div className="journal-meta-strip">
        <span>{a.author}</span>
        <span>Cập nhật {a.publishedAt}</span>
        <Link href={`/projects/${a.projectId}`}>{a.projectLabel} ↗</Link>
      </div>
      <figure className="journal-hero-figure">
        <ArtImage
          src={a.image}
          alt={a.imageCaption}
          width="1600"
          height="1000"
        />
        <figcaption>{a.imageCaption}</figcaption>
      </figure>
      {a.comparison && (
        <section className="journal-light-compare" aria-label="So sánh ánh sáng 8 giờ sáng và 16 giờ chiều">
          <h2>Đối chiếu ánh sáng cùng một góc máy (Mô phỏng Cycles A0302)</h2>
          <div className="journal-compare-grid">
            <figure>
              <ArtImage
                src={a.comparison.beforeImage}
                alt={a.comparison.beforeLabel}
                width="1440"
                height="900"
              />
              <figcaption>{a.comparison.beforeLabel}</figcaption>
            </figure>
            <figure>
              <ArtImage
                src={a.comparison.afterImage}
                alt={a.comparison.afterLabel}
                width="1440"
                height="900"
              />
              <figcaption>{a.comparison.afterLabel}</figcaption>
            </figure>
          </div>
          <p className="fine-print">{a.comparison.note}</p>
        </section>
      )}
      {a.paragraphs.map((p) => (
        <p key={p} style={{ marginTop: 22 }}>
          {p}
        </p>
      ))}
      <div className="journal-article-footer">
        <Link className="button" href={`/projects/${a.projectId}`}>
          Xem dự án liên quan ({a.projectLabel})
        </Link>
        <Link className="button secondary" href="/journal">
          Xem các bài viết khác
        </Link>
      </div>
    </main>
  ) : (
    <main id="main" className="public-page container journal-magazine-page">
      <div className="page-back-row">
        <BackButton href="/" tone="light" label="Trang chủ" />
      </div>
      <div className="page-heading">
        <p className="eyebrow">CHUYÊN TRANG GÓC NHÌN ARVESSA</p>
        <h1>
          Hiểu rõ ánh sáng, mặt bằng
          <br />
          và cách một căn nhà được bàn giao.
        </h1>
        <p>
          Bài viết biên tập dựa trên hồ sơ kiến trúc, mô phỏng ánh sáng và quy trình đồng hành thực tế trong hệ thống ARVESSA.
        </p>
      </div>

      {featured && (
        <article className="journal-featured-card">
          <Link href={`/journal/${featured.id}`} className="journal-featured-media">
            <ArtImage
              src={featured.image}
              alt={featured.imageCaption}
              width="1440"
              height="900"
              fetchPriority="high"
            />
          </Link>
          <div className="journal-featured-body">
            <p className="eyebrow">
              BÀI TIÊU ĐIỂM · {featured.category.toUpperCase()} · {readingMinutes(featured)} PHÚT ĐỌC
            </p>
            <h2>
              <Link href={`/journal/${featured.id}`}>{featured.title}</Link>
            </h2>
            <p>{featured.subtitle}</p>
            <div className="journal-meta-strip">
              <span>{featured.author}</span>
              <span>{featured.publishedAt}</span>
              <span>{featured.projectLabel}</span>
            </div>
            <Link className="button" href={`/journal/${featured.id}`}>
              Đọc bài phân tích ánh sáng →
            </Link>
          </div>
        </article>
      )}

      <div className="journal-secondary-grid">
        {secondary.map((item) => (
          <article key={item.id} className="journal-card">
            <Link href={`/journal/${item.id}`}>
              <ArtImage
                src={item.image}
                alt={item.imageCaption}
                width="800"
                height="500"
                loading="lazy"
              />
              <p className="eyebrow">
                {item.category.toUpperCase()} · {readingMinutes(item)} PHÚT ĐỌC · {item.publishedAt}
              </p>
              <h2>{item.title}</h2>
              <p className="journal-card-excerpt">{item.subtitle}</p>
              <span className="underlined-link">Đọc bài viết →</span>
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
export function Finance() {
  const params = useSearchParams();
  const [price, setPrice] = useState(Number(params.get("price")) || 8e9),
    [down, setDown] = useState(40),
    [rate, setRate] = useState(9),
    [years, setYears] = useState(20);
  const principal = price * (1 - down / 100),
    monthly = monthlyPayment(principal, rate, years),
    downAmt = price - principal,
    totalInterest = Math.max(0, monthly * years * 12 - principal),
    grandTotal = Math.max(1, downAmt + principal + totalInterest),
    downPct = (downAmt / grandTotal) * 100,
    prinPct = (principal / grandTotal) * 100,
    intPct = (totalInterest / grandTotal) * 100;
  return (
    <main id="main" className="public-page container">
      <div className="page-back-row">
        <BackButton href="/discover" tone="light" label="Quay lại bộ sưu tập" />
      </div>
      <div className="page-heading">
        <p className="eyebrow">FINANCIAL PERSPECTIVE</p>
        <h1>Dự tính, để chủ động.</h1>
        <p>
          Công cụ tính theo khoản trả góp đều, lãi suất cố định giả định. Không
          phải tư vấn vay hay đề nghị tín dụng.
        </p>
      </div>
      <div className="finance-grid">
        <div className="form-stack">
          <Field label="Giá bất động sản (VND)">
            <input
              type="number"
              min="1000000"
              max="1000000000000"
              value={price}
              onChange={(e) => setPrice(Math.max(1e6, Number(e.target.value)))}
            />
            <small className="fine-print" style={{ marginTop: 4, display: "block" }}>
              Hiển thị định dạng: <strong>{money(price)}</strong>
            </small>
          </Field>
          <Field label={`Vốn tự có: ${down}%`}>
            <input
              type="range"
              min="10"
              max="100"
              value={down}
              onChange={(e) => setDown(Number(e.target.value))}
            />
          </Field>
          <Field label="Lãi suất giả định (%/năm)">
            <input
              type="number"
              min="0"
              max="40"
              step=".1"
              value={rate}
              onChange={(e) =>
                setRate(Math.min(40, Math.max(0, Number(e.target.value))))
              }
            />
          </Field>
          <Field label={`Thời hạn: ${years} năm`}>
            <input
              type="range"
              min="1"
              max="35"
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
            />
          </Field>
          <Button type="button" className="secondary print-hide" onClick={() => window.print()}>
            In / Xuất PDF phương án
          </Button>
        </div>
        <div className="finance-result">
          <p className="eyebrow">KHOẢN TRẢ ƯỚC TÍNH MỖI THÁNG</p>
          <strong>{money(monthly)}</strong>
          <div
            role="img"
            aria-label={`Tỷ trọng vốn tự có ${Math.round(downPct)}%, gốc vay ${Math.round(prinPct)}%, lãi vay ${Math.round(intPct)}%`}
            style={{
              display: "flex",
              height: 16,
              borderRadius: 999,
              overflow: "hidden",
              margin: "20px 0 12px",
              background: "rgba(255,255,255,.14)",
            }}
          >
            <i style={{ width: `${downPct}%`, background: "#4ade80" }} />
            <i style={{ width: `${prinPct}%`, background: "#94a3b8" }} />
            <i style={{ width: `${intPct}%`, background: "#dfc080" }} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", fontSize: 12.5, marginBottom: 14 }}>
            <span><b style={{ color: "#4ade80" }}>●</b> Vốn tự có ({Math.round(downPct)}%)</span>
            <span><b style={{ color: "#94a3b8" }}>●</b> Gốc vay ({Math.round(prinPct)}%)</span>
            <span><b style={{ color: "#dfc080" }}>●</b> Lãi dự kiến ({Math.round(intPct)}%)</span>
          </div>
          <hr />
          <p>
            Vốn tự có: {money(downAmt)}
            <br />
            Khoản vay giả định: {money(principal)}
            <br />
            Tổng lãi ước tính: {money(totalInterest)}
          </p>
          <p className="fine-print">
            Chưa gồm phí, bảo hiểm, biến động lãi suất hoặc điều kiện cấp tín
            dụng thực tế.
          </p>
        </div>
      </div>
    </main>
  );
}
export function Compare() {
  const { data, run } = useDemo();
  const properties = data.properties.filter((p) =>
    data.comparisons.includes(p.id),
  );
  return (
    <main id="main" className="public-page container">
      <div className="page-heading">
        <p className="eyebrow">COMPARE / TỐI ĐA 4 CĂN</p>
        <h1>
          Cùng một tiêu chí.
          <br />
          Rõ từng khác biệt.
        </h1>
      </div>
      {properties.length>=2 ? (
        <div className="table-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th>Tiêu chí</th>
                {properties.map((p) => (
                  <th key={p.id}>
                    <div className="compare-head-media">
                      <ArtImage
                        src={propertyVisual(p)}
                        projectId={p.projectId}
                        alt={`Nội thất ${p.id}`}
                        width="220"
                        height="138"
                        fetchPriority="high"
                      />
                      <img
                        src={unitFloorplanThumb(p)}
                        alt={`Mặt bằng ${p.beds}PN`}
                        width="220"
                        height="138"
                        decoding="sync"
                        className="compare-head-plan"
                      />
                      <Link href={`/properties/${p.id}`} className="compare-head-link">
                        {p.name}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                [
                  "Dự án",
                  (p: (typeof properties)[number]) =>
                    data.projects.find((item) => item.id === p.projectId)
                      ?.name ?? "—",
                ],
                ["Mã căn", (p: (typeof properties)[number]) => p.id],
                ["Giá", (p: (typeof properties)[number]) => money(p.price)],
                [
                  "Giá / m² công bố",
                  (p: (typeof properties)[number]) =>
                    p.area > 0 ? money(Math.round(p.price / p.area)) : "—",
                ],
                [
                  "Diện tích công bố",
                  (p: (typeof properties)[number]) => `${p.area} m²`,
                ],
                ["Phòng ngủ", (p: (typeof properties)[number]) => p.beds],
                ["Phòng tắm", (p: (typeof properties)[number]) => p.baths],
                ["Tầng", (p: (typeof properties)[number]) => p.floor],
                ["Hướng", (p: (typeof properties)[number]) => p.direction],
                ["Tầm nhìn", (p: (typeof properties)[number]) => p.view],
              ].map(([label, render]) => (
                <tr key={String(label)}>
                  <th>{String(label)}</th>
                  {properties.map((p) => (
                    <td key={p.id}>
                      {(
                        render as (
                          p: (typeof properties)[number],
                        ) => string | number
                      )(p)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th>Tình trạng</th>
                {properties.map((p) => (
                  <td key={p.id}>
                    <Badge>{p.availability}</Badge>
                  </td>
                ))}
              </tr>
              <tr>
                <th>Lựa chọn</th>
                {properties.map((p) => (
                  <td key={p.id}>
                    <Action
                      label="Bỏ khỏi so sánh"
                      action={() => run({ type: "compare", id: p.id })}
                    />
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="fine-print">
            Bảng so sánh được lưu tự động trên trình duyệt demo.
          </p>
        </div>
      ) : (
        <Empty title="Chọn ít nhất hai căn để so sánh">
          {properties.length===1&&<p>Đã chọn {properties[0].id}. Hãy thêm một căn khác.</p>}
          <div className="actions" style={{ justifyContent: "center", flexWrap: "wrap", gap: 10 }}>
            <LinkButton href="/discover">Khám phá căn</LinkButton>
            {!properties.length&&<Button
              type="button"
              className="secondary"
              onClick={async () => {
                await run({ type: "compare", id: "A0302" }).catch(() => {});
                await run({ type: "compare", id: "A0303" }).catch(() => {});
              }}
            >
              So sánh mẫu A0302 &amp; A0303
            </Button>}
          </div>
        </Empty>
      )}
    </main>
  );
}
export function Contact() {
  const params = useSearchParams();
  const properties = useDemo((s) => s.data.properties);
  const propertyId =
    params.getAll("property").length === 1
      ? properties.find((p) => p.id === params.get("property"))?.id
      : undefined;
  if (params.has("property") && !propertyId)
    return (
      <main id="main" className="public-page container">
        <h1>Chưa xác định được căn cần tư vấn</h1>
        <Link href="/discover">Chọn lại căn →</Link>
      </main>
    );
  return (
    <main id="main" className="public-page container">
      <div className="page-heading">
        <p className="eyebrow">A CONVERSATION, FIRST</p>
        <h1>
          Gặp nhau ở<br />
          một góc nhìn mới.
        </h1>
        <p>
          Để lại yêu cầu trong môi trường demo. Nội dung được lưu vào CRM trên
          trình duyệt này, không gửi email hoặc liên hệ thực tế.
        </p>
      </div>
      <div className="finance-grid">
        <div>
          <h2>ARVESSA Demo Studio</h2>
          <p>Architecture · Vision · Experience</p>
          <p>Tư vấn trải nghiệm · Khám phá dự án · Hỗ trợ nền tảng</p>
          <LinkButton
            href={
              propertyId
                ? `/appointments?property=${propertyId}`
                : "/appointments"
            }
            secondary
          >
            {propertyId
              ? "Đặt lịch xem căn " + propertyId
              : "Chọn căn để đặt lịch"}
          </LinkButton>
        </div>
        <Inquiry key={propertyId} propertyId={propertyId} />
      </div>
    </main>
  );
}
export function PublicAppointment() {
  const params = useSearchParams(),
    { session, data } = useDemo();
  const [open, setOpen] = useState(false),
    [saved, setSaved] = useState("");
  const now=useNow();
  const [day,setDay]=useState("");
  const [time,setTime]=useState("");
  const tomorrow=now ? new Date(now + 31*3600000).toISOString().slice(0,10) : "";
  const chosenDay=day || tomorrow;
  const prefill=params.get("slot") ?? "";
  const slot=time ? chosenDay+"T"+time : !day && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(prefill) ? prefill : "";
  const project = params.get("project");
  const ambiguous = ["project", "property", "room"].some(
    (k) => params.getAll(k).length > 1,
  );
  const choices = data.properties.filter(
    (p) => project === null || p.projectId === project,
  );
  const property = !ambiguous
    ? choices.find((p) => p.id === params.get("property"))?.id
    : undefined;
  const room =
    property === "A0302"
      ? layout.rooms.find((r) => r.id === params.get("room"))
      : undefined;
  const light = params.get("light") ?? "golden";
  if (!property || (params.has("room") && !room))
    return (
      <main className="public-page container" id="main">
        <h1>Chọn căn trước khi đặt lịch</h1>
        {ambiguous ||
        params.has("property") ||
        params.has("room") ||
        !choices.length ? (
          <p role="alert">Liên kết chưa xác định đúng dự án, căn và phòng.</p>
        ) : null}
        {choices.length > 0 && (
          <Field label="Căn muốn tham quan">
            <select
              value=""
              onChange={(event) => {
                if (event.target.value)
                  history.pushState(
                    null,
                    "",
                    "/appointments?property=" +
                      encodeURIComponent(event.target.value),
                  );
              }}
            >
              <option value="">Chọn căn</option>
              {choices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id} · {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Link href="/discover">Tìm căn →</Link>
      </main>
    );
  const target =
    "/appointments?property=" +
    property +
    (room ? "&room=" + room.id + "&light=" + encodeURIComponent(light) : "") +
    (slot ? "&slot="+encodeURIComponent(slot) : "");
  const unit=choices.find(p=>p.id===property)!;
  return (
    <main id="main" className="public-page container visit-page">
      <div className="page-heading">
        <p className="eyebrow">{data.projects.find(p=>p.id===unit.projectId)?.name} · Căn {property}</p>
        <h1>Đặt lịch tham quan</h1>
      </div>
      <div className="editorial-split" style={{ paddingTop: 0 }}>
        <ArtImage
          src={
            room
              ? "/spatial-flagships/tour/A0302-" + room.id + ".webp"
              : propertyVisual(data.properties.find((p) => p.id === property)!)
          }
          alt={"Phối cảnh minh họa " + (room?.name ?? property)}
          width="1000"
          height="625"
        />
        <div>
          <h2>{saved ? "Đã nhận yêu cầu hẹn xem" : "Chọn thời gian"}</h2>
          <p>{unit.beds} phòng ngủ · {unit.area} m² · 30 phút tại dự án</p>
          <label>Ngày tham quan
            <input type="date" value={slot.slice(0,10)||chosenDay} min={now?new Date(now+7*3600000).toISOString().slice(0,10):undefined}
              onChange={e=>{setDay(e.target.value);setTime("");}} />
          </label>
          <div className="visit-slots" role="group" aria-label="Giờ gợi ý">
            {["08:30","10:00","11:30","14:00","16:30","19:30"].map(hour=>
              <button key={hour} type="button" aria-pressed={slot.endsWith("T"+hour)}
                disabled={!chosenDay || Date.parse(chosenDay+"T"+hour+":00+07:00")<=now}
                onClick={()=>{setDay(slot.slice(0,10)||chosenDay);setTime(hour)}}>{hour}</button>)}
          </div>
          <p>Căn {property} · Giờ Việt Nam (UTC+7) · Có thể đổi giờ trước khi gửi. Lịch mô phỏng, chờ chuyên viên xác nhận.</p>
          {saved && <p role="status">Mã lịch {saved}</p>}
          {room && (
            <p>
              <Link
                className="underlined-link"
                href={roomReturn(room.id, light)}
              >
                Trở lại phòng của căn {property}
              </Link>
            </p>
          )}
          <div className="actions" style={{ marginTop: 18, gap: 16 }}>
            {session && !canWrite(session.role, "appointments") ? (
              <p role="status">Vai trò hiện tại không có quyền tạo lịch.</p>
            ) : session ? (
              <Button onClick={() => setOpen(true)}>
                {saved ? "Đặt thêm lịch hẹn" : "Chọn lịch tham quan"}
              </Button>
            ) : (
              <LinkButton href={"/sign-in?next=" + encodeURIComponent(target)}>
                Đăng nhập demo để đặt lịch
              </LinkButton>
            )}
            <Link className="underlined-link" href="/discover">
              Chọn căn khác
            </Link>
          </div>
          {saved && (
            <p>
              <Link
                href={`/${session?.role === "buyer" ? "buyer" : "crm"}/appointments${process.env.NEXT_PUBLIC_ARVESSA_V5==="0"?"":"?visit="+encodeURIComponent(saved)}`}
                className="underlined-link"
              >
                Xem lịch hẹn của tôi
              </Link>
            </p>
          )}
        </div>
      </div>
      {open && (
        <EntityForm
          entity="appointments"
          fixedProperty
          title="Đặt lịch tham quan"
          defaults={{
            propertyId: property,
            date: slot,
            sourceRoom:room?.id??"",
            staff: "staff-sales",
            customerId: "buyer-demo",
          }}
          onClose={() => setOpen(false)}
          onSaved={setSaved}
        />
      )}
    </main>
  );
}
const faq = [
  [
    "Đây có phải nền tảng đang giao dịch thật?",
    "Không. Tất cả căn, dự án, hồ sơ, lịch hẹn và thanh toán trong phiên bản này đều là dữ liệu mô phỏng.",
  ],
  [
    "Giữ căn khác đặt cọc thế nào?",
    "Giữ căn demo có thời hạn. Chỉ khi thanh toán mô phỏng được xác nhận, hồ sơ mới chuyển sang trạng thái đã đặt cọc. Trạng thái chờ đối soát không đồng nghĩa thanh toán thành công.",
  ],
  [
    "Tại sao không thanh toán được?",
    "Giữ căn có thể đã hết hạn, đang chờ gia hạn hoặc không đủ điều kiện. Mở lịch sử yêu cầu để kiểm tra.",
  ],
  [
    "Dữ liệu có mất khi tải lại trang?",
    "Dữ liệu không nhạy cảm được lưu trong trình duyệt. Nút đặt lại demo khôi phục fixture ban đầu. Xóa dữ liệu trình duyệt cũng xóa phiên demo.",
  ],
  [
    "Có thể dùng bàn phím cho mô hình 3D không?",
    "Có. Bảng lựa chọn dự án, tháp, tầng và căn luôn nằm cạnh mô hình. Chế độ 2D cho phép chọn căn mà không cần WebGL.",
  ],
];
export function InfoPage({ slug }: { slug: string }) {
  const data = useDemo((s) => s.data);
  if (slug === "faq")
    return (
      <main id="main" className="public-article">
        <p className="eyebrow">GOOD TO KNOW</p>
        <h1>Những điều cần biết.</h1>
        {faq.map(([q, a]) => (
          <details className="faq-item" key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </main>
    );
  if (slug === "about" || slug === "brand")
    return (
      <main id="main" className="public-article">
        <div className="page-back-row" style={{ marginBottom: 16 }}>
          <BackButton href="/" tone="light" label="Trang chủ" />
        </div>
        <p className="eyebrow">VỀ ARVESSA · TƯ VẤN &amp; ĐỒNG HÀNH BẤT ĐỘNG SẢN</p>
        <ArtImage src={brand.primary} alt="ARVESSA" width="320" height="64" />
        <h1 style={{ marginTop: 28 }}>
          Từ buổi xem nhà đầu tiên
          <br />
          đến ngày nhận chìa khóa.
        </h1>
        <p>
          ARVESSA là mô hình doanh nghiệp phân phối và đồng hành giao dịch bất động sản nhà ở sơ cấp qua đội ngũ tư vấn trực tiếp và mạng lưới đại lý liên kết. Mọi thông tin từ giá bán, điều kiện mở giỏ, tiến độ thanh toán đến xử lý tồn tại bàn giao đều gắn rõ một đầu mối chịu trách nhiệm.
        </p>
        <h2>Phạm vi đảm nhiệm và phần phối hợp đối tác</h2>
        <p>
          ARVESSA trực tiếp thực hiện tư vấn chọn căn, tổ chức tham quan, tiếp nhận hồ sơ giao dịch, đối soát công nợ theo kỳ và điều phối nghiệm thu bàn giao cùng cư dân. Các hạng mục thiết kế kỹ thuật, thi công xây dựng và quản lý vận hành tòa nhà thuộc phạm vi chủ đầu tư và đơn vị vận hành đối tác.
        </p>
        <h2>Cách kiểm chứng thông tin trước khi quyết định</h2>
        <p>
          Mỗi dự án trong danh mục (The Stillwater, Cedar House, Horizon Bay) đều tách bạch ảnh phối cảnh minh họa với thông số diện tích, mặt bằng và trạng thái giỏ hàng. Khách hàng có thể đặt lịch xem thực tế, đối chiếu tối đa 4 căn cùng tiêu chí và theo dõi lịch thanh toán ngay trong tài khoản riêng.
        </p>
        <h2>Trách nhiệm sau ngày ký hợp đồng</h2>
        <p>
          Khi phát sinh chi tiết cần hiệu chỉnh lúc nhận nhà — như gioăng cửa ban công hay bản lề tủ bếp — đội ngũ CSKH ghi nhận mã phiếu, hẹn mốc kiểm tra cụ thể với kỹ thuật và chỉ đóng hồ sơ sau khi cư dân xác nhận đạt.
        </p>
        {slug === "brand" && (
          <>
            <BrandSpecimen />
            <h2>Ánh sáng. Vật liệu. Chiều sâu.</h2>
            <p>
              Forest tạo chiều sâu; pearl ấm giữ không gian đọc thoáng. Bronze
              và ánh sáng tự nhiên nhấn vào những chi tiết cần sự chú ý.
            </p>
            <div className="brand-palette">
              {[
                ["Forest", "#203B34"],
                ["Bronze", "#AA8052"],
                ["Sky", "#B9CFD5"],
                ["Champagne", "#C8AA7C"],
                ["Pearl", "#F5F2EB"],
              ].map(([name, hex]) => (
                <div key={hex}>
                  <i style={{ background: hex }} />
                  <strong>{name}</strong>
                  <small>{hex}</small>
                </div>
              ))}
            </div>
            <h2>Cấu trúc mở</h2>
            <p>
              Biểu tượng A phát triển từ hai trụ xiên và một thanh ngang.
              Wordmark hình học giữ khoảng thở, dùng nhất quán trên nền Pearl và
              Deep Ocean.
            </p>
            <div className="panel">
              <ArtImage
                src="/brand/arvessa-primary.svg"
                alt="Logo trên nền sáng"
                width="500"
                height="100"
              />
            </div>
            <div className="panel" style={{ background: "#102633" }}>
              <ArtImage
                src="/brand/arvessa-primary-inverse.svg"
                alt="Logo trên nền tối"
                width="500"
                height="100"
              />
            </div>
            <p>
              Typography: Cormorant Garamond cho nội dung biên tập; Manrope cho
              giao diện nghiệp vụ. Logo Architectural Aperture là vector gốc của
              bản rebuild, chưa được xác nhận độc quyền.
            </p>
            <h2>Architecture studies</h2>
            <p>
              Ba nghiên cứu mở rộng ngôn ngữ kiến trúc: villa, duplex và tháp
              cao tầng. Đây là phối cảnh nghiên cứu kiến trúc độc lập, không thuộc giỏ hàng dự
              án demo.
            </p>
            <div className="brand-studies">
              {[
                ["villa-study", "Villa / Garden architecture"],
                ["duplex-study", "Duplex / Light & volume"],
                ["tower-study", "Tower / Vertical rhythm"],
              ].map(([id, label]) => (
                <figure key={id}>
                  <ArtImage
                    src={`/images/library/${id}-1600.webp`}
                    alt={`Nghiên cứu kiến trúc ${label}`}
                    width={800}
                    height={500}
                    loading="lazy"
                    sizes="(max-width:700px) 90vw, 30vw"
                  />
                  <figcaption>{label}</figcaption>
                </figure>
              ))}
            </div>
          </>
        )}
        <div className="info-box">
          ARVESSA hiện là bản trình diễn frontend. Không có doanh nghiệp, giải
          thưởng hoặc năng lực pháp lý thực tế nào được ngụ ý từ dữ liệu demo.
        </div>
      </main>
    );
  const title =
    slug === "privacy"
      ? "Quyền riêng tư trong demo."
      : slug === "terms"
        ? "Điều khoản sử dụng bản demo."
        : "Giữ căn và đặt cọc mô phỏng.";
  return (
    <main id="main" className="public-article">
      <p className="eyebrow">ARVESSA / DEMO INFORMATION</p>
      <h1>{title}</h1>
      {slug === "privacy" ? (
        <>
          <h2>Dữ liệu được lưu ở đâu?</h2>
          <p>
            Hồ sơ giả lập và tùy chọn giao diện được lưu bằng localStorage trên
            trình duyệt. Vai trò và thời hạn phiên demo nằm trong
            sessionStorage. Không lưu mật khẩu, nội dung tệp tải lên hoặc thông
            tin thanh toán.
          </p>
          <h2>Lịch sử khám phá</h2>
          <p>
            Theo dõi căn đã xem mặc định tắt. Bạn có thể bật trong Hồ sơ; khi
            tắt, lịch sử được xóa. Không gửi dữ liệu phân tích ra ngoài.
          </p>
          <h2>Đặt lại dữ liệu</h2>
          <p>
            Dùng nút Đặt lại demo trong Không gian cá nhân hoặc xóa dữ liệu
            trang của trình duyệt. Không nhập thông tin cá nhân thật vào bản
            trình diễn.
          </p>
        </>
      ) : slug === "terms" ? (
        <>
          <h2>Phạm vi sử dụng</h2>
          <p>
            Ứng dụng dùng để đánh giá thiết kế và luồng nghiệp vụ frontend. Các
            nội dung không phải đề nghị bán bất động sản, hợp đồng dịch vụ hay
            cam kết đầu tư.
          </p>
          <h2>Giới hạn</h2>
          <p>
            Phân quyền trình bày trên giao diện không phải bảo mật production.
            Dữ liệu không đồng bộ xuyên người dùng hoặc thiết bị. Quy trình giữ
            căn thật, xác thực và giao dịch cần hệ thống server riêng.
          </p>
          <h2>Tài nguyên</h2>
          <p>
            Hình kiến trúc và mô hình được dựng nguyên bản cho concept. Nội dung
            minh họa không thay thế bản vẽ, hồ sơ pháp lý hoặc khảo sát thực tế.
          </p>
        </>
      ) : (
        <>
          <h2>Điều kiện theo từng dự án</h2>
          {data.projects.map((p) => (
            <section key={p.id}>
              <h3>{p.name}</h3>
              <p>{p.policy.terms}</p>
              <p>
                Trạng thái mở demo: {p.policy.eligible ? "Có" : "Chưa"} · Số
                tiền mô phỏng: {money(p.policy.amount)}
              </p>
            </section>
          ))}
          <p>{data.cms.policy}</p>
          <h2>Giữ căn, thanh toán và hoàn</h2>
          <p>
            Giữ căn được xác nhận mới bắt đầu đếm ngược. Hết hạn sẽ mở lại căn,
            trừ hồ sơ thanh toán đang chờ đối soát. Yêu cầu gia hạn cần được
            duyệt trước khi hết hạn.
          </p>
          <p>
            Thanh toán gửi đi chưa phải xác nhận thành công. Giao dịch chưa biết
            kết quả cần nhân sự tài chính đối soát demo. Yêu cầu hoàn sau xác
            nhận cần duyệt; không có tiền thật được chuyển.
          </p>
          <h2>Hồ sơ và đơn vị nhận</h2>
          <p>
            {data.cms.company} chỉ là tên cấu hình demo. Không có tài khoản nhận
            tiền thật. Điều kiện pháp lý và giới hạn đặt cọc của dự án thực phải
            được xác minh trước khi tích hợp thương mại.
          </p>
        </>
      )}
      <p className="fine-print">
        Thông tin cho bản demo, cập nhật 15/11/2026. Không phải tư vấn pháp lý.
      </p>
    </main>
  );
}
