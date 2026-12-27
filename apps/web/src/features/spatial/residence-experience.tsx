"use client";
import { compactMoney } from "@/domain/format";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Property } from "@/domain/types";
import { useDemo } from "@/services/store";
import { residenceCoverage } from "./residence-layout";
import "./flagship-review.css";
import "./flagship-atelier.css";
import type { ShowroomJourney } from "./flagship-flight";
import { ResidencePlan } from "./residence-plan";
const ApartmentModel = dynamic(() => import("./flagship-canvas"), {
  ssr: false,
});
const Dollhouse = dynamic(() => import("./residence-canvas"), {
  ssr: false,
  loading: () => <p className="loading">Đang mở mô hình nội thất…</p>,
});
const Panorama = dynamic(() => import("./panorama-canvas"), {
  ssr: false,
  loading: () => <p className="loading">Đang mở tour 360°…</p>,
});
const archetypeRooms = ["living", "kitchen", "bedroom-1", "balcony"];
// A continuous walk. Returning from a bedroom or wet room goes through its door.
const apartmentWalk = [
  "living",
  "kitchen",
  "living",
  "hall",
  "bedroom-1",
  "hall",
  "bedroom-2",
  "bath-1",
  "bedroom-2",
  "hall",
  "bath-2",
  "hall",
  "living",
  "balcony",
];
export function ResidenceExperience({ property: p }: { property: Property }) {
  const coverage = useMemo(() => residenceCoverage(p), [p]);
  const { layout, registered: apartmentTour } = coverage;
  const tourIds = apartmentTour ? apartmentWalk : archetypeRooms;
  const params = useSearchParams();
  const requestedMode = params.get("view");
  const mode = requestedMode === "dollhouse" || (requestedMode === "tour" && coverage.tourAsset) ? requestedMode : "plan";
  const [memory] = useState<ShowroomJourney["memory"]>(() => ({}));
  const cameraParam = params.get("camera");
  const camera = cameraParam === "room" || cameraParam === "walk" ? cameraParam : "perspective";
  const requestedRoom = params.get("room");
  const room = layout.rooms.some((r) => r.id === requestedRoom) && (mode !== "tour" || tourIds.includes(requestedRoom!))
    ? requestedRoom! : "living";
  const walkPosition = useRef(Math.max(0, tourIds.indexOf(room)));
  const changeView = useCallback((view: string, nextRoom: string, pose?: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set("view", view);
    url.searchParams.set("room", nextRoom);
    if (pose) url.searchParams.set("camera",pose);
    url.hash = "residence";
    window.history.replaceState(null, "", url);
  }, []);
  const [reset, setReset] = useState(0),
    [error, setError] = useState(false);
  const shell = useRef<HTMLElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const [zoomSignal, zoomBy] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [palette, setPalette] = useState<"travertine" | "walnut" | "obsidian">("travertine");
  const [mapVisible, setMapVisible] = useState(true);
  const updateHeading = useCallback((degrees: number) => {
    map.current?.style.setProperty("--look-angle", degrees + "deg");
  }, []);
  useEffect(() => {
    const synchronize = () =>
      setExpanded(document.fullscreenElement === shell.current);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.addEventListener("fullscreenchange", synchronize);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", synchronize);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const toggleFullscreen = async () => {
    if (expanded) {
      if (document.fullscreenElement === shell.current)
        await document.exitFullscreen();
      setExpanded(false);
    } else {
      try {
        await shell.current?.requestFullscreen?.();
      } catch {
        /* use viewport mode on browsers without element fullscreen */
      }
      setExpanded(true);
    }
  };
  const reduced = useDemo((s) => s.data.preferences.reducedMotion);
  const fallback = useCallback(() => {
    setError(true);
    changeView("plan", new URLSearchParams(window.location.search).get("room") || "living");
  }, [changeView]);
  const selected = layout.rooms.find((r) => r.id === room) || layout.rooms[0];
  const choose = (id: string) => {
    if (tourIds[walkPosition.current] !== id)
      walkPosition.current = Math.max(0, tourIds.indexOf(id));
    // A second tap can arrive before useSearchParams re-renders the newly chosen tab.
    const view = new URL(window.location.href).searchParams.get("view");
    const nextMode = view === "dollhouse" || (view === "tour" && coverage.tourAsset) ? view : "plan";
    changeView(nextMode === "tour" && !tourIds.includes(id) ? "dollhouse" : nextMode, id);
  };
  const step = (offset: number) => {
    if (tourIds[walkPosition.current] !== room) walkPosition.current = Math.max(0, tourIds.indexOf(room));
    walkPosition.current =
      (walkPosition.current + offset + tourIds.length) % tourIds.length;
    choose(tourIds[walkPosition.current]);
  };
  const openTour = (id: string) => {
    walkPosition.current = Math.max(0,tourIds.indexOf(id));
    setError(false);
    changeView("tour",id);
  };
  return (
    <section id="residence"
      className="residence-experience"
      data-expanded={expanded}
      data-plan-family={layout.family}
      data-tour-asset={coverage.tourAsset || ""}
      data-source={apartmentTour ? "registered" : "concept"}
      ref={shell}
      aria-label={`Khám phá không gian căn ${p.id}`}
    >
      <div className="residence-heading">
        <div>
          <p className="eyebrow">{p.name}</p>
          <h2>Khám phá căn hộ</h2>
        </div>
        <div
          className="residence-tabs"
          role="group"
          aria-label="Chế độ khám phá căn hộ"
        >
          {[
            ["plan", "Mặt bằng 2D"],
            ["dollhouse", "Dollhouse 3D"],
            ["tour", "Tour 360°"],
          ].map(([id, name]) => (
            <button
              key={id}
              disabled={id === "tour" && !coverage.tourAsset}
              aria-pressed={mode === id}
              onClick={() => {
                if (id === "tour" && !tourIds.includes(room)) {
                  walkPosition.current = 0;
                }
                changeView(id, id === "tour" && !tourIds.includes(room) ? "living" : room);
                setError(false);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className={`residence-stage mode-${mode}`} data-palette={palette}>
        <aside className="residence-info">
          <p className="eyebrow">CĂN HỘ</p>
          <strong className="residence-number">{p.id}</strong>
          <p>
            {p.area} m² · {p.direction}
            <br />
            {p.beds} phòng ngủ · {p.baths} phòng tắm
            <br />
            Tháp {p.tower} · Tầng {p.floor} · {p.view}
          </p>
          {mode==="plan" && <div className="plan-offer"><span>{compactMoney(p.price)}</span>{apartmentTour&&<Link href={`/showroom?view=cinema&unit=${p.id}&level=home&room=${selected.id}`}>Vào {selected.name.toLowerCase()} ↗</Link>}</div>}
          <div className="residence-room-info" aria-live="polite">
            <small>ĐANG KHÁM PHÁ</small>
            <h3>{selected.name}</h3>
            <p>{selected.area.toLocaleString("vi")} m² · Diện tích minh họa</p>
          </div>
          <div className="room-navigation" aria-label="Danh sách phòng">
            {layout.rooms.map((r) => (
              <button
                key={r.id}
                aria-pressed={room === r.id}
                onClick={() => choose(r.id)}
              >
                {r.name}
                <span aria-hidden="true">{r.area.toLocaleString("vi")}</span>
              </button>
            ))}
          </div>
          {coverage.tourAsset && mode !== "tour" && tourIds.includes(selected.id) && (
            <button className="room-journey" onClick={() => openTour(selected.id)}>
              Xem {selected.name.toLocaleLowerCase("vi")} 360° <span aria-hidden="true">↗</span>
            </button>
          )}
        </aside>
        <div className="residence-view">
          {mode === "dollhouse" && (
            <div className="dollhouse-palette-bar" role="group" aria-label="Gói vật liệu hoàn thiện">
              {([
                ["travertine", "Travertine"],
                ["walnut", "Óc chó"],
                ["obsidian", "Đá tối"],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={palette === id}
                  onClick={() => setPalette(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {mode === "plan" ? (
            <ResidencePlan layout={layout} selected={room} onSelect={choose} registered={apartmentTour} sheet={{id:p.id, expanded, toggleFullscreen}} />
          ) : mode === "dollhouse" && apartmentTour ? (
            <ApartmentModel
              sceneName="A0302"
              selected={room}
              onSelect={choose}
              onFallback={fallback}
              reset={reset}
              view={camera}
              palette={palette}
              journey={{memory, entering:false, arrive:()=>changeView("dollhouse",room),tour:openTour}}
            />
          ) : mode === "dollhouse" ? (
            <Dollhouse
              unitId={p.id}
              layout={layout}
              selected={room}
              onSelect={choose}
              onFallback={fallback}
              reset={reset}
              reducedMotion={reduced}
            />
          ) : (
            <Panorama
              zoomSignal={zoomSignal}
              onHeading={updateHeading}
              reducedMotion={reduced}
              layout={layout}
              room={room}
              apartmentTour={apartmentTour}
              tourAsset={coverage.tourAsset || undefined}
              onRoom={choose}
              onFallback={fallback}
              reset={reset}
            />
          )}
          {mode !== "plan" && (
            <div className="residence-controls">
              {apartmentTour && mode === "dollhouse" && (
                <select aria-label="Góc nhìn trong căn" value={camera} onChange={e => changeView(mode,room,e.target.value)}>
                  <option value="perspective">Toàn căn</option>
                  <option value="room">Cận cảnh phòng</option>
                  <option value="walk">Trong phòng</option>
                </select>
              )}
              <button onClick={() => setReset((n) => n + 1)}>
                Đặt lại góc nhìn
              </button>
              <button onClick={toggleFullscreen} aria-pressed={expanded}>
                {expanded ? "Thu màn hình" : "Toàn màn hình"}
              </button>
              <button
                onClick={() => setMapVisible((v) => !v)}
                aria-pressed={mapVisible}
              >
                Sơ đồ
              </button>
              {mode === "tour" && (
                <>
                  <button
                    aria-label="Phóng to góc nhìn"
                    onClick={() => zoomBy((n) => n + 1)}
                  >
                    ＋
                  </button>
                  <button
                    aria-label="Thu nhỏ góc nhìn"
                    onClick={() => zoomBy((n) => n - 1)}
                  >
                    −
                  </button>
                  <button aria-label="Phòng trước" onClick={() => step(-1)}>
                    ←
                  </button>
                  <button aria-label="Phòng tiếp theo" onClick={() => step(1)}>
                    →
                  </button>
                </>
              )}
            </div>
          )}
          {mode !== "plan" && mapVisible && (
            <div className="residence-minimap" ref={map}>
              <ResidencePlan
                layout={layout}
                selected={room}
                onSelect={choose}
                mini
                showStation={mode === "tour"}
                registered={apartmentTour}
              />
            </div>
          )}
        </div>
      </div>
      {error && (
        <p role="status" className="info-box">
          Không tải được không gian 3D trên thiết bị này. Mặt bằng 2D vẫn hỗ trợ
          chọn và xem từng phòng.
        </p>
      )}
      <p className="fine-print">
        {apartmentTour && mode === "tour"
          ? "Các điểm nhìn trong tour dùng chung mô hình với mặt bằng căn hộ."
          : `${coverage.description}. ${apartmentTour ? "Mô hình riêng của căn." : "Mô hình concept dùng chung cho căn có bố trí tương thích."}`}{" "}
        Đây là nghiên cứu bố trí, không phải bản vẽ thi công hay cam kết bàn
        giao.{" "}
        {mode === "tour"
          ? "Kéo / vuốt để nhìn quanh · Cuộn / chụm để zoom · Chọn điểm chuyển phòng."
          : mode === "dollhouse"
            ? apartmentTour && camera === "walk" ? "Kéo để nhìn quanh. Chọn phòng trên sơ đồ để đổi điểm đứng." : "Kéo để xoay · Cuộn để thu phóng · Chọn phòng trên sơ đồ."
            : ""}
      </p>
    </section>
  );
}
