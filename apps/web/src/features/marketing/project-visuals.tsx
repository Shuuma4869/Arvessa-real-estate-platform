"use client";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { useDemo } from "@/services/store";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { residenceCoverage } from "../spatial/residence-layout";
import { Project, Property } from "@/domain/types";
import { ArtImage } from "@/components/art-image";
import { Modal, SectionTitle } from "@/components/ui";
import { projectGallery } from "@/lib/visual-assets";
import { statusNames } from "@/domain/reservation";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { compactMoney } from "@/domain/format";
import "./public-spatial.css";
import "./district-study.css";
const BuildingCanvas = dynamic(() => import("../spatial/building-canvas"), {
  ssr: false,
});
function Miniature({ unit }: { unit: Property }) {
  const { layout } = residenceCoverage(unit);
  return (
    <svg
      viewBox={`-0.25 -0.25 ${layout.width + 0.5} ${layout.depth + 0.5}`}
      className="district-plate"
      aria-hidden="true"
    >
      <rect
        width={layout.width}
        height={layout.depth}
        strokeWidth=".35"
        stroke="#fff9ec"
        fill="#f4ebdb"
      />
      {layout.rooms.map(({ id, kind, x, z, w, d }) => (
        <g
          key={id}
          transform={`translate(${x} ${z})`}
          stroke="#46493d"
          strokeWidth=".08"
        >
          <rect
            width={w}
            height={d}
            fill={
              kind === "bath"
                ? "#d8dcda"
                : kind === "balcony"
                  ? "#acbd9e"
                  : "#e0c7aa"
            }
          />
          {kind === "bedroom" && (
            <g fill="#f9f5e9">
              <rect x=".35" y=".2" width="1.65" height="2.1" />
              <path d="M.35 .8H2" />
            </g>
          )}
          {kind === "living" && (
            <g fill="#fbf5e8">
              <rect x=".5" y="1" width="2.7" height=".9" rx=".17" />
              <circle cx="1.85" cy="2.65" r=".48" />
            </g>
          )}
          {kind === "kitchen" && (
            <g fill="#f9f5e9">
              <rect x=".15" y=".1" height=".65" width={w - 0.3} />
              <rect x={w / 2 - 0.55} y="2" width="1.1" height="1.65" rx=".2" />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}
export function ProjectVisuals({ project }: { project: Project }) {
  const data = useDemo((s) => s.data);
  const properties = useMemo(
    () => data.properties.filter((p) => p.projectId === project.id),
    [data.properties, project.id],
  );
  const params = useSearchParams();
  const immersion =
    project.id === "stillwater" && params.get("view") === "district";
  const [started, setStarted] = useState(immersion);
  const selected = params.get("unit") || "";
  const selectedProperty = properties.find((p) => p.id === selected);
  const spot =
    params.get("tower") || selectedProperty?.tower || project.towers[0];
  const requestedFloor = Number(params.get("floor"));
  const floor =
    Number.isInteger(requestedFloor) &&
    requestedFloor >= 1 &&
    requestedFloor <= project.floors
      ? requestedFloor
      : 0;
  const available = params.get("available") === "1";
  const updateSelection = useCallback((values: Record<string, string>) => {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }, []);
  const setSelected = useCallback(
    (unit: string) => updateSelection({ unit }),
    [updateSelection],
  );
  const fall = useCallback(() => setStarted(false), []);
  const [progress, setProgress] = useState(0);
  const [reset, setReset] = useState(0);
  const [compact, setCompact] = useState(false);
  const [full, setFull] = useState(immersion);
  const shrink = useCallback(() => {
    setFull(false);
    if (immersion) updateSelection({ view: "" });
  }, [immersion, updateSelection]);
  const board = useRef<HTMLDivElement>(null);
  const fullControl = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === board.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    if (!full) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.fullscreenElement) shrink();
      if (event.key === "Tab" && board.current) {
        const controls = Array.from(
          board.current.querySelectorAll<HTMLElement>(
            "button:not(:disabled),a[href],input,select",
          ),
        ).filter((el) => el.getClientRects().length);
        const first = controls[0],
          last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        }
        if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", close);
    const button = fullControl.current;
    return () => {
      document.removeEventListener("keydown", close);
      button?.focus({ preventScroll: true });
    };
  }, [full, shrink]);
  async function expand() {
    if (full) {
      if (document.fullscreenElement === board.current)
        await document.exitFullscreen();
      shrink();
    } else if (board.current) {
      try {
        await board.current.requestFullscreen();
      } catch {
        setFull(true);
      }
    }
  }
  const [photo, setPhoto] = useState<number | null>(null);
  const [preview,setPreview]=useState("");
  const requestedCamera=params.get("angle")??"";
  const camera=["north","waterfront","tower"].includes(requestedCamera)?requestedCamera:"aerial";
  const setCamera=(angle:string)=>updateSelection({angle});
  const [labels, setLabels] = useState(true);
  const [failed, setFailed] = useState(false);
  const active =
    spot === "garden" || project.towers.includes(spot)
      ? spot
      : project.towers[0];
  const districtStudy = project.id === "cedar" || project.id === "horizon";
  const figures = projectGallery(project.id, project.image).map(
    (src, index) => ({
      src,
      label:
        [
          "Kiến trúc",
          "Nội thất",
          "Tiện ích",
          "Phối cảnh toàn khu",
          "Không gian đỉnh cao",
        ][index] ?? "Phối cảnh dự án",
      medium: "Phối cảnh ý tưởng của dự án",
    }),
  );
  if (districtStudy) {
    for (const [view, label] of [
      ["aerial", "Toàn khu"],
      ["facade", "Chi tiết mặt đứng"],
    ]) {
      figures.push({
        src: `/images/district-studies/${project.id}-${view}.webp`,
        label,
        medium: "Ảnh từ mô hình tương tác ARVESSA",
      });
    }
  }
  const siteNote =
    project.id === "cedar"
      ? "Hành lang gỗ viền sân, vườn ở giữa và mái hiên có lam che nắng."
      : project.id === "horizon"
        ? "Các lớp hiên hướng ra lối dạo, mái che cong và khoảng sân bậc ven nước."
        : "Đường nội khu nối hai tháp với sảnh, hồ bơi và lối dạo ven mặt nước.";
  const directions = [...new Set(properties.map(p => p.direction))];
  const facing = directions.find(value => value === params.get("facing")) ?? "";
  const limits = [8, 10, 12, 15];
  const ceiling = limits.find(value => String(value) === params.get("ceiling"));
  const eligible = useMemo(() => new Set(properties.filter(unit =>
    (!facing || facing === unit.direction) && (!ceiling || unit.price <= ceiling * 1e9)
  ).map(unit => unit.id)), [properties, facing, ceiling]);
  const extra = new URLSearchParams();
  if (facing) extra.set("facing", facing);
  if (ceiling) extra.set("ceiling", String(ceiling));
  const candidates = properties.filter(
    (unit) =>
      eligible.has(unit.id) && (active === "garden" || unit.tower === active) &&
      (!floor || unit.floor === floor) &&
      (!available || unit.availability === "AVAILABLE"),
  );
  const picked = candidates.find((unit) => unit.id === selected);
  const chooseSpot = (spot: string) => {
    updateSelection({ tower: spot, unit: "",angle:started&&spot!=="garden"?"tower":"aerial" });
    setReset(n=>n+1);
  };
  const handleFallback = useCallback(() => {
    fall();
    setFailed(true);
  }, [fall]);
  return (
    <section className="project-visuals" id="masterplan">
      <SectionTitle
        eyebrow="THE SITE / INTERACTIVE STUDY"
        title="Chọn vị trí trên tổng mặt bằng."
      />
      <div
        ref={board}
        data-full={full}
        data-compact={compact}
        className="masterplan-layout"
        data-project={project.id}
        data-interactive={started}
      >
        <div
          className={`masterplan district-stage ${!started && (project.id === "stillwater" || districtStudy) ? "district-still" : ""}`}
          style={
            !started && districtStudy
              ? {
                  backgroundImage: `linear-gradient(0deg,#122a2455,transparent 55%), url(/images/district-studies/${project.id}-aerial.webp)`,
                }
              : undefined
          }
          aria-label="Sơ đồ tổng mặt bằng concept"
        >
          {started && (
            <BuildingCanvas
              project={project}
              properties={properties}
              eligible={eligible}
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
              onPreview={setPreview}
              onFallback={handleFallback}
              onProgress={setProgress}
              resetView={reset}
            />
          )}
          <button
            className="district-expand"
            aria-label={
              full ? "Thu nhỏ tổng mặt bằng" : "Toàn màn hình tổng mặt bằng"
            }
            ref={fullControl}
            onClick={expand}
          >
            {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
          {started && progress < 100 && (
            <div role="status" className="district-loading">
              {progress === 0
                ? "Đang mở trình xem"
                : progress < 50
                  ? "Đang dựng sa bàn"
                  : "Đang tải mặt đứng"}
              <progress max={100} value={progress} />
            </div>
          )}
          {!started && (
            <button
              className="masterplan-start button"
              onClick={() => {
                setFailed(false);
                setProgress(0);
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
                onPointerEnter={()=>setPreview(tower)} onPointerLeave={()=>setPreview("")}
                onFocus={()=>setPreview(tower)} onBlur={()=>setPreview("")}
                onClick={() => chooseSpot(tower)}
                aria-pressed={active === tower}
                aria-label={`${started ? "Chọn" : "Khám phá"} tháp ${tower} · ${project.floors} tầng`}
              >
                <span>Tháp {tower}</span> <small>· {project.floors} tầng</small>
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
            <>
              <div className="district-camera">
                <select
                  aria-label="Góc nhìn khu đất"
                  value={camera}
                  onChange={(event) => setCamera(event.target.value)}
                >
                  <option value="aerial">Phối cảnh tổng thể</option>
                  {active!=="garden"&&<option value="tower">Mặt đứng tháp {active}</option>}
                  <option value="north">Hướng Bắc · nhìn từ trên</option>
                  <option value="waterfront">
                    {project.id === "cedar"
                      ? "Dọc hành lang vườn"
                      : "Dọc bờ nước"}
                  </option>
                </select>
                <button aria-pressed={labels} onClick={() => setLabels(!labels)}>
                  Nhãn tháp
                </button>
                <button
                  aria-label="Đặt lại camera"
                  title="Đặt lại camera"
                  onClick={() => {
                    setCamera("aerial");
                    setReset((v) => v + 1);
                  }}
                >
                  <RotateCcw size={16} />
                </button>
                <button onClick={() => setStarted(false)}>Đóng 3D</button>
              </div>
              <div className="district-view-strip" role="group" aria-label="Góc máy nhanh">
                {[
                  ["aerial", "Toàn khu"],
                  ...(active !== "garden" ? [["tower", `Tháp ${active}`]] : []),
                  ["north", "Hướng Bắc"],
                  ["waterfront", project.id === "cedar" ? "Hành lang vườn" : "Bờ sông"],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={camera === val}
                    onClick={() => setCamera(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {full && <button className="district-sheet" aria-controls="district-offers" aria-expanded={!compact} onClick={()=>setCompact(v=>!v)}>
          {compact?"Mở danh sách":"Thu gọn"} · {active==="garden"?"Cảnh quan":"Tháp "+active+" / "+candidates.length+" căn"} {compact?"↑":"↓"}
        </button>}
        <div id="district-offers" className="masterplan-copy">
          <p className="eyebrow">{project.name}</p>
          <h3>
            {active === "garden"
              ? "Khoảng xanh kết nối."
              : `Tháp ${active}. Một góc nhìn riêng.`}
          </h3>
          <p className="district-design-note">
            {started
              ? "Kéo để xoay · Cuộn để thu phóng · Kéo bằng nút phải hoặc hai ngón để di chuyển."
              : siteNote}
          </p>
          <div className="district-filter">
            <label>
              Tầng
              <select
                value={floor}
                onChange={(e) => {
                  updateSelection({
                    floor: Number(e.target.value) ? e.target.value : "",
                    unit: "",
                  });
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
                  updateSelection({
                    available: e.target.checked ? "1" : "",
                    unit: "",
                  });
                }}
              />{" "}
              Chỉ căn còn trống
            </label>
          </div>
          <div className="district-budget">
            <label>Hướng căn
              <select value={facing} onChange={e=>updateSelection({facing:e.target.value,unit:""})}>
                <option value="">Mọi hướng</option>
                {directions.map(value=><option key={value}>{value}</option>)}
              </select>
            </label>
            <label>Giá tối đa
              <select value={ceiling ?? ""} onChange={e=>updateSelection({ceiling:e.target.value,unit:""})}>
                <option value="">Không giới hạn</option>
                {limits.map(n=><option key={n} value={n}>{n} tỷ đồng</option>)}
              </select>
            </label>
          </div>
          <label className="district-unit">
            {candidates.length} căn phù hợp · {candidates.filter(p=>p.availability==="AVAILABLE").length} còn trống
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
          {!picked && (
            <div
              className="district-results"
              aria-label="Danh sách căn theo bộ lọc"
              role="group"
            >
              {candidates.map((unit) => (
                <button
                  key={unit.id}
                  data-status={unit.availability} data-highlight={preview===unit.tower}
                  onClick={() => setSelected(unit.id)}
                >
                  {full && project.id === "stillwater" && (
                    <Miniature unit={unit} />
                  )}
                  <span>
                    <b>{unit.id}</b> · {unit.area} m²
                    <small>
                      {unit.beds} PN · {compactMoney(unit.price)} · {unit.direction}
                    </small>
                  </span>
                  <strong>{statusNames[unit.availability]}</strong>
                </button>
              ))}
              {!candidates.length && (
                <p role="status">
                  Chưa có căn phù hợp. Hãy thử <button type="button" onClick={()=>updateSelection({floor:"",available:"",facing:"",ceiling:"",unit:""})}>xóa bộ lọc</button>.
                </p>
              )}
            </div>
          )}
          {picked && (
            <div className="district-selected" aria-live="polite">
              <strong>
                {picked.id} · {statusNames[picked.availability]}
              </strong>
              <span>
                {picked.area} m² · {picked.beds} phòng ngủ ·{" "}
                {compactMoney(picked.price)}
              </span>
              {project.id==="stillwater" && (
                <Link href={`/showroom?view=cinema&unit=${picked.id}&angle=${camera}&available=${available?"1":"0"}${extra.size ? "&" + extra : ""}`}>Mặt đứng {picked.id} ↗</Link>
              )}
              <Link href={`/properties/${picked.id}`}>
                Xem căn {picked.id} ↗
              </Link>
              {project.id === "stillwater" && (
                <Link href={`/showroom?unit=${picked.id}`}>
                  Xem căn trên sa bàn ↗
                </Link>
              )}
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
        {figures.map(({ src, label, medium }, i) => (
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
        {districtStudy
          ? "Ảnh sa bàn và mặt đứng trích từ mô hình ARVESSA. Ảnh kiến trúc minh họa ý tưởng không gian."
          : "Ảnh phối cảnh kiến trúc minh họa không gian. Xem sa bàn để đối chiếu vị trí căn trên mô hình."}{" "}
        Mặt bằng khu đất minh họa cho dự án demo.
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
