"use client";
import { ArtImage } from "@/components/art-image";
import { ProjectVisuals } from "./project-visuals";
import { visualAssets } from "@/lib/visual-assets";
import { useState } from "react";
import Link from "next/link";
import { useDemo } from "@/services/store";
import { PropertyCard } from "../discovery/property-card";
import { LinkButton, SectionTitle, Modal, Button } from "@/components/ui";
import { BackButton } from "@/components/back-button";
export default function ProjectPage({ id }: { id: string }) {
  const data = useDemo((s) => s.data);
  const project = data.projects.find((p) => p.id === id);
  const [document, setDocument] = useState(false);
  if (!project)
    return (
      <main id="main" className="error-page">
        <h1>Không tìm thấy dự án.</h1>
        <LinkButton href="/discover">Trở lại bộ sưu tập</LinkButton>
      </main>
    );
  return (
    <main id="main" className="public-page">
      <section className="project-hero waterside">
        <ArtImage
          src={project.image}
          projectId={project.id}
          sizes="100vw"
          fetchPriority="high"
          alt={`Minh họa dự án ${project.name}`}
          width="1600"
          height="1000"
        />
        <div>
          <BackButton href="/projects" tone="dark" label="Danh mục dự án" />
          <p className="eyebrow" style={{ marginTop: 14 }}>ARVESSA · THÔNG TIN DỰ ÁN</p>
          <h1>{project.name}</h1>
          <p>{project.location} · {project.towers.length} tháp · {data.properties.filter(p=>p.projectId===id && p.availability==="AVAILABLE").length} căn trống trong demo</p>
          <nav aria-label="Khám phá dự án">
            <a href="#masterplan">Chọn căn trên tổng mặt bằng ↓</a>
            {id==="stillwater" && <Link href="/showroom?view=cinema">Sa bàn 3D ↗</Link>}
          </nav>
        </div>
      </section>
      <div className="container project-body">
        <nav className="tabs" aria-label="Nội dung dự án">
          <a href="#overview">Tổng quan</a>
          <a href="#masterplan">Không gian</a>
          <a href="#residences">Căn hộ</a>
          <a href="#amenities">Tiện ích</a>
          <a href="#progress">Tiến độ</a>
          <a href="#documents">Tài liệu</a>
        </nav>
        <section
          id="overview"
          className="editorial-split"
          style={{ paddingTop: 15 }}
        >
          <div>
            <p className="eyebrow">A PLACE TO BELONG</p>
            <h2>
              {id==="stillwater"?"Hai tháp bên hồ.":"Kiến trúc và cảnh quan."}
            </h2>
            <p>{project.story}</p>
            <div className="spec-grid">
              <div>
                <small>Số tháp</small>
                {project.towers.length}
              </div>
              <div>
                <small>Tầng / tháp</small>
                {project.floors}
              </div>
              <div>
                <small>Số căn</small>
                {project.towers.length * project.floors * project.unitsPerFloor}
              </div>
            </div>
            <div className="actions">
              <LinkButton href={`/explorer?project=${id}`}>
                Khám phá 3D
              </LinkButton>
              <LinkButton href={`/appointments?project=${id}`} secondary>
                Hẹn tham quan
              </LinkButton>
            </div>
          </div>
          <ArtImage
            src={id === "stillwater" ? visualAssets.interior : project.image}
            projectId={project.id}
            alt={`Nghiên cứu không gian ${project.name}`}
            width="1600"
            height="1000"
          />
        </section>
        <ProjectVisuals project={project} />
        <section id="residences">
          <SectionTitle
            eyebrow="RESIDENCE COLLECTION"
            title="Những lựa chọn đang mở."
          >
            <Link
              href={`/discover?projectId=${id}`}
              className="underlined-link"
            >
              Xem toàn bộ giỏ hàng
            </Link>
          </SectionTitle>
          <div className="property-grid">
            {data.properties
              .filter((p) => p.projectId === id && p.floor === 3)
              .slice(0, 3)
              .map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
          </div>
        </section>
        <section className="editorial-split" id="amenities">
          <ArtImage
            src={id === "stillwater" ? visualAssets.pool : project.image}
            projectId={project.id}
            alt="Minh họa tiện ích sân trong"
            width="1600"
            height="1000"
            loading="lazy"
          />
          <div>
            <p className="eyebrow">AMENITIES & LIFESTYLE</p>
            <h2>
              Khoảng thở
              <br />
              giữa ngày thường.
            </h2>
            <p>
              Sân trong xanh, hồ cảnh quan, không gian làm việc chung và khu
              tiếp khách tạo nên chuỗi trải nghiệm xuyên suốt.
            </p>
            <p>
              Vị trí demo kết nối công viên, trường học và khu thương mại.
              Khoảng cách thực tế chưa được xác minh; không dùng thông tin này
              để quyết định giao dịch.
            </p>
            <LinkButton href={`/explorer?project=${id}`}>
              Tham quan mô hình tương tác
            </LinkButton>
          </div>
        </section>
        <section className="detail-section">
          <SectionTitle
            eyebrow="FLOOR PLAN STUDY"
            title="Rõ từng khoảng không."
          />
          <ArtImage
            className="plan"
            src="/images/residence-plan.svg"
            alt="Mặt bằng concept căn hai phòng ngủ; không phải bản vẽ thi công"
            width="1200"
            height="900"
            loading="lazy"
          />
          <p className="fine-print">
            Sơ đồ minh họa loại căn hai phòng ngủ. Diện tích cụ thể lấy từ hồ sơ
            từng căn; mặt bằng thi công chưa được cung cấp.
          </p>
        </section>
        <section id="progress" className="detail-section">
          <SectionTitle
            eyebrow="TIẾN ĐỘ & QUY TRÌNH GIAO DỊCH MÔ PHỎNG"
            title="Minh bạch từng cột mốc từ hồ sơ đến bàn giao."
          />
          <p className="fine-print" style={{ marginBottom: 16 }}>
            Tiến độ thi công thực địa hiện chưa được cập nhật trên bản trình diễn; bốn cột mốc dưới đây mô tả quy trình phục vụ khách hàng đối với từng căn hộ trong dự án {project.name}.
          </p>
          <div className="journey-grid">
            {[
              ["Công bố hồ sơ & bảng giá", "Kiểm tra điều kiện mở bán mô phỏng và bảng giá hiệu lực trước khi đưa căn vào giỏ."],
              ["Tham quan & báo giá", "Khảo sát căn mẫu, đối chiếu hướng nắng, mặt bằng tỷ lệ và nhận báo giá rõ thời hạn."],
              ["Đặt cọc & hợp đồng", "Đối soát chứng từ theo từng đợt thanh toán, rà soát phiên bản hợp đồng cùng Pháp chế."],
              ["Nghiệm thu & bàn giao", "Kiểm tra danh mục bàn giao, xử lý lỗi tồn theo hẹn SLA và xác nhận nhận chìa khóa."],
            ].map(([t, desc], i) => (
              <article key={t}>
                <span>0{i + 1}</span>
                <h3>{t}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="documents" className="detail-section panel">
          <h2>Tài liệu & chính sách</h2>
          <p>{project.policy.terms}</p>
          <div className="actions">
            <Button className="secondary" onClick={() => setDocument(true)}>
              Xem hồ sơ dự án demo
            </Button>
            <LinkButton href="/deposit-policy" secondary>
              Đọc điều kiện đặt cọc
            </LinkButton>
          </div>
        </section>
      </div>
      {document && (
        <Modal title="Hồ sơ concept dự án" onClose={() => setDocument(false)}>
          <div className="document-preview">
            <h2>{project.name}</h2>
            <p>Hồ sơ phiên bản 1 · 15/11/2026</p>
            <p>{project.story}</p>
            <p>
              {project.towers.length} tháp, {project.floors} tầng mỗi tháp,{" "}
              {project.unitsPerFloor} căn mỗi tầng.
            </p>
            <p>
              Tài liệu mô phỏng cho thiết kế trải nghiệm. Không phải hồ sơ pháp
              lý, giấy phép xây dựng hay cam kết mở bán.
            </p>
          </div>
        </Modal>
      )}
    </main>
  );
}
