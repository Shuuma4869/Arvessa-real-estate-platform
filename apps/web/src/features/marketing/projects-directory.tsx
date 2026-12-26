"use client";
import Link from "next/link";
import { ArrowUpRight, MapPin, Building2, Compass, Layers } from "lucide-react";
import { useDemo } from "@/services/store";
import { compactMoney } from "@/domain/format";
import { ArtImage } from "@/components/art-image";
import { BackButton } from "@/components/back-button";
import { Badge } from "@/components/ui";

const projectEditorial: Record<
  string,
  {
    image: string;
    fit: string;
    statusLabel: string;
    handoverNote: string;
    sampleUnit: string;
    highlights: string[];
  }
> = {
  stillwater: {
    image: "/images/signature/stillwater-hero-landscape.webp",
    fit: "Gia đình muốn không gian yên tĩnh ven sông, gần trung tâm TP.HCM",
    statusLabel: "Đang mở giữ căn mô phỏng",
    handoverNote: "Tiến độ công trình: minh họa theo kịch bản demo (chưa công bố lịch thực tế)",
    sampleUnit: "A0302",
    highlights: ["2 tháp · 6 tầng · 48 căn", "Căn mẫu A0302 có mô hình 3D & 360°", "Giữ căn mô phỏng 15 phút · cọc mẫu 100 triệu"],
  },
  cedar: {
    image: "/images/signature/cedar-exterior-4k.webp",
    fit: "Gia đình ưa kiến trúc thấp tầng, nhiều sân vườn tại Tây Hồ",
    statusLabel: "Đang mở giữ căn mô phỏng",
    handoverNote: "Tiến độ công trình: minh họa theo kịch bản demo (chưa công bố lịch thực tế)",
    sampleUnit: "C0102",
    highlights: ["1 tòa thấp tầng · 4 tầng · 16 căn", "Hướng Hồ Tây & vườn thiền nội khu", "Giữ căn mô phỏng 10 phút · cọc mẫu 80 triệu"],
  },
  horizon: {
    image: "/images/signature/horizon-exterior-4k.webp",
    fit: "Khách tìm không gian nghỉ dưỡng ven biển Sơn Trà, Đà Nẵng",
    statusLabel: "Đang nhận đăng ký quan tâm",
    handoverNote: "Chưa mở đặt cọc mô phỏng · Chỉ tiếp nhận tư vấn và đặt lịch",
    sampleUnit: "D0101",
    highlights: ["1 tháp hướng vịnh · 5 tầng · 20 căn", "Ban công rộng đón gió biển", "Chưa mở đặt cọc · có tư vấn & danh sách quan tâm"],
  },
};

export default function ProjectsDirectory() {
  const { data } = useDemo();
  const visibleProjects = data.projects.filter((p) => p.published);

  return (
    <main id="main" className="public-page container projects-directory-page">
      <div className="page-back-row">
        <BackButton href="/" tone="light" label="Trang chủ" />
      </div>
      <header className="projects-dir-header">
        <p className="eyebrow">DANH MỤC DỰ ÁN ARVESSA</p>
        <h1>Ba địa chỉ, cùng một chuẩn minh bạch.</h1>
        <p>
          So sánh các dự án đang giới thiệu theo vị trí, nhu cầu ở, loại căn và trạng thái mở bán mô phỏng trước khi chọn căn cụ thể.
        </p>
      </header>

      <div className="projects-dir-grid">
        {visibleProjects.map((project) => {
          const units = data.properties.filter((u) => u.projectId === project.id);
          const available = units.filter((u) => u.availability === "AVAILABLE");
          const minPrice = units.length ? Math.min(...units.map((u) => u.price)) : 0;
          const maxPrice = units.length ? Math.max(...units.map((u) => u.price)) : 0;
          const minArea = units.length ? Math.min(...units.map((u) => u.area)) : 0;
          const maxArea = units.length ? Math.max(...units.map((u) => u.area)) : 0;
          const meta = projectEditorial[project.id] ?? {
            image: project.image,
            fit: "Không gian ở chọn lọc",
            statusLabel: project.policy.eligible ? "Đang mở giữ căn mô phỏng" : "Đang nhận quan tâm",
            handoverNote: "Chưa cập nhật tiến độ công trình thực tế",
            sampleUnit: units[0]?.id ?? "",
            highlights: [`${project.towers.length} tháp · ${project.floors} tầng · ${units.length} căn`],
          };
          return (
            <article key={project.id} className="project-dir-card">
              <Link href={`/projects/${project.id}`} className="project-dir-media">
                <ArtImage
                  src={meta.image}
                  projectId={project.id}
                  alt={`Phối cảnh minh họa ${project.name} — ${project.location}`}
                  width={1200}
                  height={750}
                  loading="eager"
                  fetchPriority="high"
                  sizes="(max-width: 900px) 100vw, 33vw"
                />
                <span className="project-dir-caption">Ảnh phối cảnh minh họa</span>
              </Link>
              <div className="project-dir-body">
                <div className="project-dir-meta">
                  <span>
                    <MapPin size={14} /> {project.location}
                  </span>
                  <Badge>{meta.statusLabel}</Badge>
                </div>
                <h2>
                  <Link href={`/projects/${project.id}`}>{project.name}</Link>
                </h2>
                <p className="project-dir-fit">{meta.fit}</p>
                <p className="project-dir-story">{project.story}</p>

                <dl className="project-dir-specs">
                  <div>
                    <dt>Khoảng giá minh họa</dt>
                    <dd>
                      {compactMoney(minPrice)} – {compactMoney(maxPrice)}
                    </dd>
                  </div>
                  <div>
                    <dt>Diện tích công bố</dt>
                    <dd>
                      {minArea} – {maxArea} m²
                    </dd>
                  </div>
                  <div>
                    <dt>Giỏ hàng hiện tại</dt>
                    <dd>
                      {available.length} / {units.length} căn trống
                    </dd>
                  </div>
                </dl>

                <ul className="project-dir-list">
                  {meta.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
                <p className="fine-print">{meta.handoverNote}</p>

                <div className="project-dir-actions">
                  <Link className="button" href={`/projects/${project.id}`}>
                    Xem chi tiết dự án <ArrowUpRight size={15} />
                  </Link>
                  <Link
                    className="button secondary"
                    href={`/discover?projectId=${project.id}`}
                  >
                    <Building2 size={15} /> Xem {units.length} căn
                  </Link>
                  {project.id === "stillwater" && (
                    <Link className="button secondary" href="/showroom">
                      <Layers size={15} /> Showroom 3D
                    </Link>
                  )}
                  <Link
                    className="button secondary"
                    href={`/appointments?property=${meta.sampleUnit}`}
                  >
                    <Compass size={15} /> Đặt lịch
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="projects-dir-compare-table" aria-label="Bảng đối chiếu nhanh 3 dự án">
        <h2>Đối chiếu nhanh theo cùng tiêu chí</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dự án</th>
                <th>Vị trí</th>
                <th>Quy mô mẫu</th>
                <th>Căn trống</th>
                <th>Chính sách giữ căn demo</th>
                <th>Bước tiếp theo</th>
              </tr>
            </thead>
            <tbody>
              {visibleProjects.map((project) => {
                const units = data.properties.filter((u) => u.projectId === project.id);
                const avail = units.filter((u) => u.availability === "AVAILABLE").length;
                return (
                  <tr key={project.id}>
                    <td>
                      <strong>{project.name}</strong>
                    </td>
                    <td>{project.location}</td>
                    <td>
                      {project.towers.length} tháp · {project.floors} tầng · {units.length} căn
                    </td>
                    <td>
                      {avail} / {units.length}
                    </td>
                    <td>
                      {project.policy.eligible
                        ? `Giữ ${project.policy.holdMinutes} phút · Cọc mẫu ${compactMoney(project.policy.amount)}`
                        : "Chưa mở đặt cọc · Chỉ đăng ký tư vấn"}
                    </td>
                    <td>
                      <Link href={`/discover?projectId=${project.id}`}>
                        Lọc căn {project.name} ↗
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
