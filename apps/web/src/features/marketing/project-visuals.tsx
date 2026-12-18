"use client";
import { useState, useMemo, useCallback } from "react";
import dynamic from "next/dynamic";
import { useDemo } from "@/services/store";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Project } from "@/domain/types";
import { ArtImage } from "@/components/art-image";
import { Modal, SectionTitle } from "@/components/ui";
import { projectGallery } from "@/lib/visual-assets";
import { compactMoney } from "@/domain/format";
import "./public-spatial.css";
import "./district-study.css";
const BuildingCanvas = dynamic(() => import("../spatial/building-canvas"), {
  ssr: false,
});
export function ProjectVisuals({ project }: { project: Project }) {
  const data = useDemo((s) => s.data);
  const properties = useMemo(
    () => data.properties.filter((p) => p.projectId === project.id),
    [data.properties, project.id],
  );
  const [started, setStarted] = useState(false);
  const params = useSearchParams();
  const selected = params.get("unit") || "";
  const selectedProperty = properties.find((p) => p.id === selected);
  const spot = params.get("tower") || selectedProperty?.tower || project.towers[0];
  const requestedFloor = Number(params.get("floor"));
  const floor = Number.isInteger(requestedFloor) && requestedFloor >= 1 && requestedFloor <= project.floors ? requestedFloor : 0;
  const available = params.get("available") === "1";
  const updateSelection = useCallback((values: Record<string, string>) => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }, []);
  const setSelected = useCallback((unit: string) => updateSelection({ unit }), [updateSelection]);
  const fall = useCallback(() => setStarted(false), []);
  const progress = useCallback(() => {}, []);
  const [photo, setPhoto] = useState<number | null>(null);
  const [camera, setCamera] = useState("aerial");
  const [labels, setLabels] = useState(true);
  const [failed, setFailed] = useState(false);
  const active =
    spot === "garden" || project.towers.includes(spot)
      ? spot
      : project.towers[0];
  const districtStudy = project.id === "cedar" || project.id === "horizon";
  const figures = project.id === "stillwater" ? [
    { src: "/spatial-flagships/Stillwater-facade.webp", label: "Chi tiết mặt đứng", medium: "Mặt đứng The Stillwater · ảnh từ cảnh Blender" },
    { src: "/spatial-flagships/tour/A0302-living.webp", label: "Phòng khách A0302", medium: "Căn A0302 · ảnh từ cảnh Blender" },
    { src: "/spatial-flagships/Stillwater-landscape.webp", label: "Vườn nước", medium: "Lối dạo The Stillwater · ảnh từ cảnh Blender" },
  ] : projectGallery(project.id, project.image).map((src) => ({
    src, label: "Kiến trúc", medium: "Phối cảnh ý tưởng của dự án",
  }));
  if (districtStudy) {
    for (const [view, label] of [["aerial","Toàn khu"],["facade","Chi tiết mặt đứng"]]) {
      figures.push({src:`/images/district-studies/${project.id}-${view}.webp`, label, medium:"Ảnh từ mô hình tương tác ARVESSA"});
    }
  }
  const siteNote = project.id === "cedar" ? "Hành lang gỗ viền sân, vườn ở giữa và mái hiên có lam che nắng."
    : project.id === "horizon" ? "Các lớp hiên hướng ra lối dạo, mái che cong và khoảng sân bậc ven nước."
    : "Đường nội khu nối hai tháp với sảnh, hồ bơi và lối dạo ven mặt nước.";
  const candidates = properties.filter(
    (unit) =>
      (active === "garden" || unit.tower === active) &&
      (!floor || unit.floor === floor) &&
      (!available || unit.availability === "AVAILABLE"),
  );
  const picked = candidates.find((unit) => unit.id === selected);
  const chooseSpot = (spot: string) => {
    updateSelection({ tower: spot, unit: "" });
  };
  const handleFallback = useCallback(() => {
    fall();
    setFailed(true);
  }, [fall]);
  return (
    <section className="project-visuals" id="masterplan">
      <SectionTitle
        eyebrow="THE SITE / INTERACTIVE STUDY"
        title="Mỗi vị trí, một góc nhìn."
      />
      <div className="masterplan-layout" data-project={project.id} data-interactive={started}>
        <div
          className={`masterplan district-stage ${!started && (project.id === "stillwater" || districtStudy) ? "district-still" : ""}`}
          style={!started && districtStudy ? { backgroundImage:`linear-gradient(0deg,#122a2455,transparent 55%), url(/images/district-studies/${project.id}-aerial.webp)` } : undefined}
          aria-label="Sơ đồ tổng mặt bằng concept"
        >
          {started && (
            <BuildingCanvas
              project={project}
              properties={properties}
              selected={picked?.id || ""}
              floor={floor}
              tower={active === "garden" ? "" : active}
              availableOnly={available}
              night={false}
              district
              showLabels={labels}
              cameraView={camera}
              reducedMotion={data.preferences.reducedMotion}
              onPick={setSelected}
              onTowerPick={chooseSpot}
              onFallback={handleFallback}
              onProgress={progress}
            />
          )}
          {!started && (
            <button
              className="masterplan-start button"
              onClick={() => {
                setFailed(false);
                setStarted(true);
              }}
            >
              Khám phá tổng thể 3D
            </button>
          )}
          <span className="north-marker">N ↑</span>
          <div className="masterplan-water">MẶT NƯỚC / CẢNH QUAN</div>
          <div
            className={`masterplan-towers ${started ? "model-started" : ""}`}
          >
            {project.towers.map((tower) => (
              <button
                key={tower}
                className={`masterplan-tower ${active === tower ? "selected" : ""}`}
                onClick={() => chooseSpot(tower)}
                aria-pressed={active === tower}
                aria-label={`${started ? "Chọn" : "Khám phá"} tháp ${tower} · ${project.floors} tầng`}
              >
                <span>Tháp {tower}</span>{" "}
                <small>· {project.floors} tầng</small>
              </button>
            ))}
          </div>
          <button
            className="garden-hotspot"
            onClick={() => chooseSpot("garden")}
            aria-pressed={active === "garden"}
          >
            ＋ Sân vườn
          </button>
          <span className="site-entry">LỐI TIẾP CẬN ↑</span>
          {started && (
            <div className="district-camera">
              <select
                aria-label="Góc nhìn khu đất"
                value={camera}
                onChange={(event) => setCamera(event.target.value)}
              >
                <option value="aerial">Phối cảnh tổng thể</option>
                <option value="north">Hướng Bắc · nhìn từ trên</option>
                <option value="waterfront">{project.id === "cedar" ? "Dọc hành lang vườn" : "Dọc bờ nước"}</option>
              </select>
              <button aria-pressed={labels} onClick={() => setLabels(!labels)}>
                Nhãn tháp
              </button>
              <button onClick={() => setStarted(false)}>Đóng 3D</button>
            </div>
          )}
        </div>
        <div className="masterplan-copy">
          <p className="eyebrow">{project.name}</p>
          <h3>
            {active === "garden"
              ? "Khoảng xanh kết nối."
              : `Tháp ${active}. Một góc nhìn riêng.`}
          </h3>
          <p>
            {active === "garden"
              ? "Khoảng sân chung kết nối các lối tiếp cận và mặt nước. Sơ đồ này là nghiên cứu tổ chức không gian."
              : `${project.floors} tầng · ${project.unitsPerFloor} căn mỗi tầng. Mở mô hình 3D để chọn tầng, xem vị trí và trạng thái từng căn.`}
          </p>
          <p className="district-design-note">{siteNote}</p>
          <div className="district-filter">
            <label>
              Tầng
              <select
                value={floor}
                onChange={(e) => {
                  updateSelection({ floor: Number(e.target.value) ? e.target.value : "", unit: "" });
                }}
              >
                <option value={0}>Mọi tầng</option>
                {Array.from({ length: project.floors }, (_, n) => (
                  <option value={n + 1} key={n}>
                    Tầng {n + 1}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => {
                  updateSelection({ available: e.target.checked ? "1" : "", unit: "" });
                }}
              />{" "}
              Chỉ căn còn trống
            </label>
          </div>
          <label className="district-unit">
            {candidates.length} căn phù hợp
            <select
              value={picked?.id || ""}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">Xem một căn trên khu đất</option>
              {candidates.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.id} · {unit.area} m²
                </option>
              ))}
            </select>
          </label>
          {picked && (
            <div className="district-selected" aria-live="polite">
              <strong>{picked.id}</strong>
              <span>
                {picked.area} m² · {picked.beds} phòng ngủ ·{" "}
                {compactMoney(picked.price)}
              </span>
              <Link href={`/properties/${picked.id}`}>
                Xem căn {picked.id} ↗
              </Link>
              {project.id === "stillwater" && <Link href={`/showroom?unit=${picked.id}`}>Xem căn trên sa bàn ↗</Link>}
            </div>
          )}
          {failed && (
            <p role="status">
              Thiết bị chưa mở được cảnh 3D. Bạn vẫn có thể chọn tháp, tầng và
              căn tại đây.
            </p>
          )}
          <Link
            className="underlined-link"
            href={`/explorer?project=${project.id}${active !== "garden" ? `&tower=${active}` : ""}${floor ? `&floor=${floor}` : ""}${picked ? `&unit=${picked.id}` : ""}${available ? "&available=1" : ""}`}
          >
            Mở mô hình tương tác ↗
          </Link>
          <p className="fine-print">
            Sơ đồ concept, không theo tỷ lệ địa chính. Vị trí và tiện ích chưa
            phải hồ sơ quy hoạch.
          </p>
        </div>
      </div>
      <div className={`project-gallery gallery-count-${figures.length}`}>
        {figures.map(({src,label,medium}, i) => (
          <button
            key={src}
            onClick={() => setPhoto(i)}
            aria-label={`Mở phối cảnh ${i + 1} của ${project.name} · ${label}`}
          >
            <ArtImage
              src={src}
              alt={`${project.name} · ${label} · ${medium}`}
              width={1600}
              height={1000}
              loading="lazy"
            />
            <span>
              {label} <span aria-hidden="true">↗</span>
            </span>
          </button>
        ))}
      </div>
      <p className="fine-print">
        {districtStudy ? "Ảnh sa bàn và mặt đứng trích từ mô hình ARVESSA. Ảnh kiến trúc thể hiện ý tưởng bằng AI." : "Mặt đứng, phòng khách A0302 và vườn nước được dựng từ mô hình của The Stillwater."} Mặt bằng khu đất minh họa cho dự án demo.
      </p>
      {photo !== null && (
        <Modal
          title={`Phối cảnh ${project.name}`}
          onClose={() => setPhoto(null)}
        >
          <ArtImage
            src={figures[photo].src}
            alt={`${figures[photo].label} · ${project.name}`}
            width={1600}
            height={1000}
            sizes="90vw"
          />
          <p className="fine-print">{figures[photo].medium}</p>
        </Modal>
      )}
    </section>
  );
}
