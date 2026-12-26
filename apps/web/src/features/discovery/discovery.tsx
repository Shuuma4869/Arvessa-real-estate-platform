"use client";
import {sceneHref} from "@/domain/operations";
import { council } from "@/lib/council";
import { floorTierLabel, propertyVisual, resolveVisual, unitFloorplanThumb } from "@/lib/visual-assets";
import { ArtImage } from "@/components/art-image";
import { BackButton } from "@/components/back-button";
import { LuxurySelect } from "@/components/luxury-select";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Grid2X2,
  List,
  SlidersHorizontal,
  Map,
  ArrowRight,
  X,
  ArrowUpRight,
  Box,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { Property } from "@/domain/types";
import { filterProperties } from "@/domain/discovery";
import { compactMoney, money } from "@/domain/format";
import { statusNames } from "@/domain/reservation";
import { PropertyCard } from "./property-card";
import "../marketing/public-spatial.css";
import {
  Button,
  Empty,
  Field,
  Modal,
  LinkButton,
  Action,
  Badge,
} from "@/components/ui";

const FILTER_LABELS: Record<string, string> = {
  q: "Tìm kiếm",
  projectId: "Dự án",
  type: "Loại hình",
  minPrice: "Giá từ",
  maxPrice: "Giá đến",
  minArea: "DT từ",
  maxArea: "DT đến",
  beds: "Phòng ngủ",
  baths: "Phòng tắm",
  floor: "Tầng",
  direction: "Hướng",
  view: "Tầm nhìn",
  availability: "Trạng thái",
};

export default function Discovery() {
  const { data, run } = useDemo(),
    router = useRouter(),
    params = useSearchParams();
  const view = params.get("display") || "grid";
  const count = Math.max(8, Math.min(data.properties.length, Number(params.get("shown")) || 8));
  const [mobile, setMobile] = useState(false),
    [quick, setQuick] = useState<Property | null>(null),
    [save, setSave] = useState(false),
    [name, setName] = useState(""),
    [error, setError] = useState(false);

  const q = new URLSearchParams(params.toString());
  const address = data.projects.find((p) => p.published && p.id === params.get("projectId"));
  const filtered = filterProperties(data.properties, q);
  const resultsRef = useRef<HTMLElement>(null);
  const [submittedQuery, submitQuery] = useState<string | null>(null);
  const searchTerm = params.get("q") ?? "";
  useEffect(() => {
    if (submittedQuery === null || submittedQuery !== searchTerm) return;
    // Wait for the filtered layout. WebKit otherwise targets the old card grid.
    const frame = requestAnimationFrame(() => {
      const results = resultsRef.current;
      if (!results) return;
      results.focus({ preventScroll: true });
      const top = results.getBoundingClientRect().top + window.scrollY - 106;
      window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
      submitQuery(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [submittedQuery, searchTerm]);

  const change = (key: string, value: string) => {
    const next = new URLSearchParams(location.search);
    if (key !== "shown" && key !== "display") next.delete("shown");
    if (value) next.set(key, value);
    else next.delete(key);
    window.history.replaceState(null, "", `/discover?${next}`);
  };

  const publishedProjects = data.projects.filter((p) => p.published);
  const formatChipValue = (key: string, value: string) => {
    if (key === "projectId")
      return data.projects.find((p) => p.id === value)?.name ?? value;
    if (key === "availability")
      return statusNames[value as Property["availability"]] ?? value;
    if (key === "minPrice" || key === "maxPrice") return `${value} tỷ`;
    if (key === "minArea" || key === "maxArea") return `${value} m²`;
    if (key === "beds") return `${value} PN`;
    if (key === "baths") return `${value} PT`;
    if (key === "floor") return `Tầng ${value}`;
    return value;
  };
  const activeChips = Object.keys(FILTER_LABELS)
    .map((k) => ({ key: k, value: params.get(k) || "" }))
    .filter((item) => item.value.length > 0);

  const luxFilter = (
    label: string,
    key: string,
    options: (string | { value: string; label: string })[],
  ) => (
    <Field label={label}>
      <LuxurySelect
        ariaLabel={label}
        value={params.get(key) || ""}
        onChange={(v) => change(key, v)}
        options={[
          { value: "", label: "Tất cả" },
          ...options.map((o) =>
            typeof o === "string" ? { value: o, label: o } : o,
          ),
        ]}
      />
    </Field>
  );

  return (
    <main id="main" className="public-page container curated-discovery r5-discover">
      <div className="page-back-row">
        <BackButton href="/" tone="light" label="Trang chủ" />
        <Link className="underlined-link" href="/explorer?mode=aerial">
          Mở sa bàn tổng thể River View <ArrowUpRight size={15} />
        </Link>
      </div>

      <section className="r5-discover-hero">
        <div className="page-heading">
          <p className="eyebrow">CURATED RESIDENCES / BỘ SƯU TẬP ĐA DỰ ÁN</p>
          <h1>{address?.name ?? "Bộ sưu tập không gian sống"}</h1>
          <p>
            {address?.location ??
              "Ba dấu ấn kiến trúc tại TP.HCM, Hà Nội và Đà Nẵng — phân tầng rõ rệt từ Garden Suite, River Corner đến Crown Penthouse."}
          </p>
        </div>

          <Field label="Tên hoặc mã căn">
            <input
              value={params.get("q") || ""}
              onChange={(e) => change("q", e.target.value)}
              onKeyDown={e=>{
                if(e.key!=="Enter" || e.nativeEvent.isComposing)return;
                e.preventDefault();
                // replaceState is synchronous, while the controlled value can still
                // reflect the previous navigation during rapid input in WebKit.
                submitQuery(new URLSearchParams(location.search).get("q") ?? "");
              }}
              aria-controls="matching-homes"
              placeholder="Ví dụ A0302, C0102…"
            />
          </Field>
        {params.get("q") && <p className="search-feedback" role="status">{filtered.length ? filtered.length+" kết quả" : "Không có căn phù hợp"} · <a href="#matching-homes">Xem kết quả ↓</a></p>}
        <nav className="r5-project-showcase" hidden={!!params.get("q")} aria-label="Lọc nhanh theo dự án">
          {data.projects
            .filter((project) => project.published)
            .map((project) => {
              const units = data.properties.filter((unit) => unit.projectId === project.id);
              const avail = units.filter((u) => u.availability === "AVAILABLE").length;
              const minPrice = Math.min(...units.map((u) => u.price));
              const active = params.get("projectId") === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  className={`r5-proj-card ${active ? "is-active" : ""}`}
                  aria-pressed={active}
                  onClick={() => change("projectId", active ? "" : project.id)}
                >
                  <ArtImage
                    src={resolveVisual(project.image, project.id)}
                    projectId={project.id}
                    alt={project.name}
                    width={640}
                    height={360}
                    loading="eager"
                    fetchPriority="high"
                    sizes="(max-width:900px) 92vw, 31vw"
                  />
                  <div className="r5-proj-overlay">
                    <span className="r5-proj-avail">{avail}/{units.length} căn trống{!project.policy.eligible && " · Chưa mở cọc"}</span>
                    <strong>{project.name}</strong>
                    <small>{project.location}</small>
                    <div className="r5-proj-meta">
                      <span>{project.towers.length} tháp · {project.floors} tầng</span>
                      <b>Từ {compactMoney(minPrice)}</b>
                    </div>
                  </div>
                </button>
              );
            })}
        </nav>
      </section>

      <div className="discovery-layout r5-discovery-layout" data-council={council || undefined}>
        <aside
          className={`filter-panel r5-filter-panel ${mobile ? "open" : ""}`}
          aria-label="Bộ lọc bất động sản"
        >
          <div className="r5-filter-head">
            <h3>Bộ lọc tinh chỉnh</h3>
            <button
              type="button"
              className="text-button"
              onClick={() => router.replace("/discover", { scroll: false })}
            >
              Đặt lại
            </button>
          </div>
          {luxFilter(
            "Dự án / Địa điểm",
            "projectId",
            publishedProjects.map((p) => ({
              value: p.id,
              label: `${p.name} · ${p.location.split(" · ")[1] || p.location}`,
            })),
          )}
          {luxFilter("Loại hình", "type", ["Căn hộ", "Penthouse"])}
          <div className="range-fields">
            <Field label="Giá từ (tỷ)">
              <input
                type="number"
                min="0"
                value={params.get("minPrice") || ""}
                onChange={(e) => change("minPrice", e.target.value)}
              />
            </Field>
            <Field label="Giá đến (tỷ)">
              <input
                type="number"
                min="0"
                value={params.get("maxPrice") || ""}
                onChange={(e) => change("maxPrice", e.target.value)}
              />
            </Field>
          </div>
          <div className="range-fields">
            <Field label="Diện tích từ (m²)">
              <input
                type="number"
                min="0"
                value={params.get("minArea") || ""}
                onChange={(e) => change("minArea", e.target.value)}
              />
            </Field>
            <Field label="Diện tích đến (m²)">
              <input
                type="number"
                min="0"
                value={params.get("maxArea") || ""}
                onChange={(e) => change("maxArea", e.target.value)}
              />
            </Field>
          </div>
          {luxFilter("Phòng ngủ", "beds", ["1", "2", "3"])}
          {luxFilter("Phòng tắm", "baths", ["1", "2"])}
          {luxFilter("Tầng", "floor", ["1", "2", "3", "4", "5", "6"])}
          {luxFilter("Hướng", "direction", ["Đông Nam", "Tây Bắc"])}
          {luxFilter("Tầm nhìn", "view", ["Sông", "Vườn", "Hồ Tây", "Vườn thiền", "Biển Sơn Trà", "Vịnh biển"])}
          {luxFilter("Tình trạng", "availability", [
            { value: "AVAILABLE", label: "Còn trống" },
            { value: "HELD", label: "Đang giữ" },
            { value: "RESERVED", label: "Đã đặt cọc" },
            { value: "SOLD", label: "Đã bán" },
          ])}
          <Button className="secondary" onClick={() => setSave(true)}>
            Lưu tìm kiếm
          </Button>
        </aside>

        <section ref={resultsRef} id="matching-homes" tabIndex={-1} aria-label="Kết quả tìm căn" className="discovery-results">
          <div className="results-toolbar r5-results-toolbar">
            <p aria-live="polite" aria-atomic="true">
              <strong>{filtered.length}</strong> không gian phù hợp ·{" "}
              <span className="r5-avail-text">
                {filtered.filter((p) => p.availability === "AVAILABLE").length} căn trống
              </span>
            </p>
            <Button
              className="secondary filter-mobile-button"
              onClick={() => setMobile(!mobile)}
            >
              <SlidersHorizontal size={16} />
              Bộ lọc
            </Button>
            <div className="r5-sort-box">
              <LuxurySelect
                ariaLabel="Sắp xếp bất động sản"
                value={params.get("sort") || "price-asc"}
                onChange={(v) => change("sort", v)}
                options={[
                  { value: "price-asc", label: "Giá tăng dần" },
                  { value: "price-desc", label: "Giá giảm dần" },
                  { value: "area", label: "Diện tích lớn nhất" },
                ]}
              />
            </div>
            <div className="actions r5-view-switcher">
              {[
                [Grid2X2, "grid", "Dạng lưới"],
                [List, "list", "Dạng danh sách"],
                [Map, "map", "Sơ đồ vị trí"],
              ].map(([Icon, value, label]) => {
                const I = Icon as typeof Grid2X2;
                return (
                  <button
                    key={String(value)}
                    className="icon-button"
                    aria-label={String(label)}
                    aria-pressed={view === value}
                    onClick={() => change("display", String(value))}
                  >
                    <I size={17} />
                  </button>
                );
              })}
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="r5-filter-chips" aria-label="Bộ lọc đang áp dụng">
              {activeChips.map((chip) => {
                const label = formatChipValue(chip.key, chip.value);
                return (
                <button
                  key={chip.key}
                  type="button"
                  aria-label={`Xóa bộ lọc ${FILTER_LABELS[chip.key]}: ${label}`}
                  onClick={() => change(chip.key, "")}
                >
                  <span>{FILTER_LABELS[chip.key]}:</span>
                  <b>{label}</b>
                  <X size={13} aria-hidden="true" />
                </button>
                );
              })}
              <button
                type="button"
                className="r5-chip-clear"
                onClick={() => router.replace("/discover", { scroll: false })}
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {error ? (
            <Empty title="Chưa tải được danh sách">
              <Button onClick={() => setError(false)}>Thử lại</Button>
            </Empty>
          ) : !filtered.length ? (
            <Empty title="Chưa tìm thấy căn phù hợp">
              Mở rộng ngân sách hoặc bỏ bớt bộ lọc để xem thêm lựa chọn.
            </Empty>
          ) : view === "map" ? (
            <div className="r5-stacking-wrap">
              <div className="r5-stack-legend">
                <span><i className="is-available" /> Còn trống</span>
                <span><i className="is-held" /> Đang giữ</span>
                <span><i className="is-reserved" /> Đã đặt cọc</span>
                <span><i className="is-sold" /> Đã bán</span>
              </div>
              {publishedProjects.map((project) => {
                const units = filtered.filter((unit) => unit.projectId === project.id);
                if (!units.length) return null;
                return (
                  <section key={project.id} className="r5-stack-project">
                    <header>
                      <div>
                        <h2>{project.name}</h2>
                        <small>{project.location}</small>
                      </div>
                      <Link className="underlined-link" href={`/projects/${project.id}#masterplan`}>
                        Tổng mặt bằng ↗
                      </Link>
                    </header>
                    {project.towers.map((tower) => {
                      const towerUnits = units.filter((unit) => unit.tower === tower);
                      if (!towerUnits.length) return null;
                      return (
                        <div key={tower} className="r5-stack-tower">
                          <h3>Tháp {tower}</h3>
                          {Array.from(new Set(towerUnits.map((unit) => unit.floor)))
                            .sort((a, b) => b - a)
                            .map((floor) => (
                              <div className="r5-stack-row discovery-level" key={floor}>
                                <strong>Tầng {floor}</strong>
                                <div className="r5-stack-cells">
                                  {towerUnits
                                    .filter((unit) => unit.floor === floor)
                                    .sort((a, b) => a.number - b.number)
                                    .map((unit) => (
                                      <button
                                        type="button"
                                        key={unit.id}
                                        className="r5-stack-cell unit-tile"
                                        data-status={unit.availability}
                                        onClick={() => setQuick(unit)}
                                        title={`${unit.id} · ${floorTierLabel(unit)} · ${compactMoney(unit.price)}`}
                                      >
                                        <b>{unit.id}</b>
                                        <span>{unit.area} m² · {unit.beds}PN</span>
                                        <em>{compactMoney(unit.price)}</em>
                                      </button>
                                    ))}
                                </div>
                              </div>
                            ))}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
            </div>
          ) : (
            <>
              <div className={view === "grid" ? "property-grid r5-property-grid" : "list-view"}>
                {filtered.slice(0, count).map((p) => (
                  <PropertyCard key={p.id} property={p} onQuick={setQuick} />
                ))}
              </div>
              {count < filtered.length && (
                <div className="form-actions">
                  <Button
                    className="secondary"
                    onClick={() => change("shown", String(count + 8))}
                  >
                    Xem thêm 8 căn <ArrowRight size={16} />
                  </Button>
                </div>
              )}
            </>
          )}
          <details className="fine-print" style={{ marginTop: 35 }}>
            <summary>Công cụ kiểm tra demo</summary>
            <button className="text-button" onClick={() => setError(true)}>
              Mô phỏng lỗi tải danh sách
            </button>
          </details>
        </section>
      </div>

      {data.comparisons.length > 0 && (
        <div className="compare-bar">
          <span>{data.comparisons.length} căn đang so sánh</span>
          <Link className="button" href="/compare">
            Mở so sánh
          </Link>
        </div>
      )}

      {quick && (
        <Modal title={`${quick.name} · ${floorTierLabel(quick)}`} onClose={() => setQuick(null)}>
          <div className="r5-quick-modal-grid">
            <div className="r5-quick-media">
              <ArtImage
                src={propertyVisual(quick)}
                projectId={quick.projectId}
                alt={`Nội thất ${quick.id}`}
                width={600}
                height={375}
              />
              <div className="r5-quick-plan">
                <img src={unitFloorplanThumb(quick)} alt={`Mặt bằng ${quick.beds}PN`} />
                <small>Mặt bằng 3D điển hình {quick.beds} PN</small>
              </div>
            </div>
            <div className="r5-quick-info">
              <Badge>{statusNames[quick.availability]}</Badge>
              <h3>{money(quick.price)}</h3>
              <dl>
                <div><dt>Diện tích</dt><dd>{quick.area} m²</dd></div>
                <div><dt>Phòng ngủ / tắm</dt><dd>{quick.beds} PN · {quick.baths} PT</dd></div>
                <div><dt>Vị trí</dt><dd>Tháp {quick.tower} · Tầng {quick.floor}</dd></div>
                <div><dt>Hướng / View</dt><dd>{quick.direction} · {quick.view}</dd></div>
              </dl>
              <div className="r5-quick-actions">
                <LinkButton href={`/properties/${quick.id}`}>
                  Mở hồ sơ &amp; CAD 1:50 <ArrowUpRight size={15} />
                </LinkButton>
                <Link
                  className="button secondary"
                  href={sceneHref(quick)}
                >
                  <Box size={15} /> Showroom 3D
                </Link>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {save && (
        <Modal title="Lưu bộ lọc tìm kiếm" onClose={() => setSave(false)}>
          <Field label="Tên bộ lọc">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Căn 2 phòng ngủ bên sông"
            />
          </Field>
          <div className="form-actions">
            <Action
              label="Lưu tìm kiếm"
              action={async () => {
                await run({ type: "search", name, query: q.toString() });
                setSave(false);
              }}
            />
          </div>
        </Modal>
      )}
    </main>
  );
}
