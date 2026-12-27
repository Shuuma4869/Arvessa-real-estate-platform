"use client";
import {useNow} from "@/lib/use-now";
import {mayHold,depositBlock} from "@/domain/operations";
import { council } from "@/lib/council";
import { ArtImage } from "@/components/art-image";
import { ResidenceExperience } from "../spatial/residence-experience";
import { PropertyValuationCard } from "./valuation-card";
import { residenceVisualProfile } from "@/lib/visual-assets";
import { BackButton } from "@/components/back-button";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Expand,
  Layers,
  Printer,
  Share2,
} from "lucide-react";
import "./folio.css";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useDemo } from "@/services/store";
import { money } from "@/domain/format";
import {
  Badge,
  Modal,
  LinkButton,
  Action,
  SectionTitle,
} from "@/components/ui";
import { PropertyCard } from "./property-card";
export default function PropertyDetail({ id }: { id: string }) {
  const thumbs = useRef<HTMLDivElement>(null);
  const now=useNow();
  const { data, run, ready, notify } = useDemo();
  const p = data.properties.find((p) => p.id === id);
  const [picture, setPicture] = useState(0),
    [lightbox, setLightbox] = useState(false);
  const exists = !!p;
  useEffect(() => {
    const strip = thumbs.current;
    const active = strip?.children[picture] as HTMLElement | undefined;
    if (strip && active)
      strip.scrollLeft =
        active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
  }, [picture]);
  useEffect(() => {
    if (ready && exists) void run({ type: "view", id });
  }, [ready, id, run, exists]);
  if (!p)
    return (
      <main id="main" className="error-page">
        <h1>Không tìm thấy căn.</h1>
        <LinkButton href="/discover">Xem bộ sưu tập</LinkButton>
      </main>
    );
  const project = data.projects.find((x) => x.id === p.projectId)!;
  const block=depositBlock(project,p.price,now);
  const profile = residenceVisualProfile(p, project.image);
  const authored = profile.representationType === "dedicated-residence";
  const images = [
    ...new Set([
      profile.heroImage,
      ...profile.interiorGallery,
      ...profile.renderGallery,
      ...profile.exteriorGallery,
      ...profile.lifestyleGallery,
    ]),
  ];
  const current = images[Math.min(picture, images.length - 1)];
  const caption = profile.renderGallery.includes(current)
    ? "Phối cảnh từ mô hình căn hộ"
    : profile.exteriorGallery.includes(current)
      ? "Ngoại thất dự án"
      : profile.lifestyleGallery.includes(current)
        ? "Tiện ích dự án"
        : "Minh họa nội thất";
  const cycle = (delta: number) =>
    setPicture((i) => (i + delta + images.length) % images.length);
  const share = async () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("view")) url.hash = "residence";
    try {
      if (navigator.share)
        await navigator.share({ title: p.name, url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        notify("Đã sao chép liên kết căn hộ.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        window.prompt("Sao chép liên kết căn hộ", url.href);
    }
  };
  return (
    <main id="main" className="public-page container property-folio">
      <div className="page-back-row">
        <BackButton href="/discover" tone="light" label="Quay lại bộ sưu tập" />
        <Link className="folio-mobile-book" href={"/appointments?property="+id}>Đặt lịch · {id} ↗</Link>
      </div>
      <div className="folio-cover">
        <section className="folio-identity">
          <div className="folio-project">
            <Link href={`/projects/${project.id}`}>
              {project.name} <ArrowUpRight size={15} />
            </Link>
            <Badge>{p.availability}</Badge>
          </div>
          <h1 aria-label={p.name}>
            <span>{p.name.replace(p.id, "").trim()}</span>
            {p.id}
          </h1>
          <p>
            {project.location} · Tháp {p.tower}, tầng {p.floor}
          </p>
          <dl>
            {[
              ["Diện tích công bố", `${p.area} m²`],
              ["Phòng ngủ", p.beds],
              ["Phòng tắm", p.baths],
              ["Loại hình", p.type],
              ["Hướng", p.direction],
              ["Tầm nhìn", p.view],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="folio-price">
            {money(p.price)}
            <small>Giá minh họa · Không phải chào bán</small>
          </div>
          <div className="folio-appointments">
            <Link href={`/appointments?property=${id}`}>
              Đặt lịch tham quan <ArrowUpRight size={16} />
            </Link>
            <Link href={`/contact?property=${id}`}>Đăng ký tư vấn</Link>
          </div>
          <div className="folio-tools">
            <Action
              disabled={!ready}
              label={data.favorites.includes(id) ? "Bỏ yêu thích" : "Yêu thích"}
              action={() => run({ type: "favorite", id })}
            />
            <Action
              disabled={!ready}
              label={data.comparisons.includes(id) ? "Bỏ so sánh" : "So sánh"}
              action={() => run({ type: "compare", id })}
            />
            <button onClick={share}>
              <Share2 size={14} /> Chia sẻ
            </button>
            <button type="button" className="print-hide" onClick={() => window.print()}>
              <Printer size={14} /> Xuất PDF
            </button>
          </div>
        </section>
        <div className="folio-gallery">
          <button
            className="folio-photo"
            onClick={() => setLightbox(true)}
            aria-label="Mở bộ ảnh lớn"
          >
            <ArtImage
              key={current}
              src={current}
              alt={`${caption} · ${project.name}`}
              width={1600}
              height={1000}
              sizes="(max-width: 800px) 100vw, 62vw"
              fetchPriority="high"
            />
            <Expand size={18} />
          </button>
          <a className="folio-view" href="#residence">
            <Layers size={17} /> Mặt bằng & nội thất <ArrowUpRight size={16} />
          </a>
          {images.length > 1 && (
            <div className="folio-carousel">
              <div className="folio-counter">
                <span aria-live="polite">{caption}</span>
                <button aria-label="Lùi một ảnh" onClick={() => cycle(-1)}>
                  <ArrowLeft size={17} />
                </button>
                <span>
                  {String(picture + 1).padStart(2, "0")} /{" "}
                  {String(images.length).padStart(2, "0")}
                </span>
                <button aria-label="Tiến một ảnh" onClick={() => cycle(1)}>
                  <ArrowRight size={17} />
                </button>
              </div>
              <div className="folio-thumbs" ref={thumbs}>
                {images.map((src, i) => (
                  <button
                    key={src}
                    aria-label={`Xem ảnh ${i + 1}`}
                    aria-pressed={i === picture}
                    onClick={() => setPicture(i)}
                  >
                    <ArtImage
                      src={src}
                      alt=""
                      width={120}
                      height={75}
                      sizes="76px"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <nav className="folio-links" aria-label="Thông tin và giao dịch căn hộ">
        <Link href={`/explorer?project=${project.id}&unit=${p.id}`}>
          Xem vị trí căn trong 3D <ArrowUpRight size={16} />
        </Link>
        <Link href={`/finance?price=${p.price}`}>
          Dự tính phương án tài chính <ArrowUpRight size={16} />
        </Link>
        {mayHold(project) && block && <p role="status">Có thể giữ căn khi còn trống. Chưa thể thu cọc · {block}</p>}
        {!mayHold(project)?<Link href={"/appointments?property="+p.id}>Chưa mở giữ căn · Đặt lịch tư vấn</Link>:council && p.availability !== "AVAILABLE" ? (
          <Link href={`/projects/${project.id}?view=district#masterplan`}>
            Xem các căn khác <ArrowUpRight size={16} />
          </Link>
        ) : (
          <Link href={`/reserve/${id}`}>
            Yêu cầu giữ căn demo <ArrowUpRight size={16} />
          </Link>
        )}
      </nav>
      <ResidenceExperience key={p.id} property={p} />
      <PropertyValuationCard
        propertyId={p.id}
        price={p.price}
        depositAmount={mayHold(project) ? project.policy.amount : 0}
      />
      <section className="folio-story">
        <h2>{project.name}</h2>
        <div>
          <p>{project.story}</p>
          <p className="fine-print">
            {authored
              ? "Ảnh đầu minh họa phong cách căn hai phòng ngủ. Các phối cảnh tiếp theo dùng chung mô hình với tour căn hộ. Ngoại thất và tiện ích là hình minh họa dự án."
              : "Hình ảnh minh họa không gian dự án."}{" "}
            Mọi yêu cầu đặt lịch, tư vấn và giữ căn chỉ được lưu trong bản demo.
          </p>
        </div>
      </section>
      <section className="detail-section">
        <SectionTitle title={`Cùng số phòng ngủ tại ${project.name}`} />
        <div className="property-grid">
          {data.properties
            .filter(
              (x) =>
                x.id !== id && x.projectId === p.projectId && x.beds === p.beds,
            )
            .slice(0, 3)
            .map((x) => (
              <PropertyCard key={x.id} property={x} />
            ))}
        </div>
      </section>
      {lightbox && (
        <Modal
          wide
          title={`Bộ ảnh ${project.name}`}
          onClose={() => setLightbox(false)}
        >
          <ArtImage
            className="gallery-lightbox"
            key={picture}
            src={current}
            sizes="96vw"
            alt={`Minh họa ${project.name}`}
            width="1600"
            height="1000"
          />
          <div className="form-actions">
            <button className="button secondary" onClick={() => cycle(-1)}>
              Ảnh trước
            </button>
            <button className="button secondary" onClick={() => cycle(1)}>
              Ảnh sau
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
