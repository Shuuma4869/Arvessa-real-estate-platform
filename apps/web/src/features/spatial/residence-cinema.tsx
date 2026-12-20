"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  Moon,
  Pause,
  Play,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import { useDemo } from "@/services/store";
import { PlanLinework } from "./plan-linework";
import { registeredLayout } from "./residence-layout";
import FlagshipCanvas from "./flagship-canvas";
import type { ShowroomJourney } from "./flagship-flight";
import PanoramaCanvas from "./panorama-canvas";
import type { SolarPeriod } from "./solar-presets";
import "./residence-cinema.css";

const times = [
  ["midday", "Ban ngày", Sun],
  ["golden", "Giờ vàng", Sunset],
  ["evening", "Chạng vạng", Moon],
] as const;
const sequence = [
  { room: "living", duration: 4200 },
  { room: "bedroom-1", duration: 3900 },
  { room: "kitchen", duration: 3600 },
  { room: "balcony", duration: 4200 },
];

export default function ResidenceCinema() {
  const router = useRouter();
  const [bridge] = useState<NonNullable<ShowroomJourney["bridge"]>>(() => ({}));
  const data = useDemo((s) => s.data);
  const [prefersStill, setStill] = useState(false);
  const reduced = prefersStill || data.preferences.reducedMotion;
  const [automatic, setAutomatic] = useState(false);
  const [period, setPeriod] = useState<SolarPeriod>("golden");
  const [inside, setInside] = useState(false);
  const [returning, setReturning] = useState(false);
  const [prepare, setPrepare] = useState(false);
  const [ready, setReady] = useState(false);
  const [towerReady, setTowerReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [reframe, setReframe] = useState(0);
  const [tour, setTour] = useState("");
  const [room, setRoom] = useState("living");
  const [flat, setFlat] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tourError, setTourError] = useState(false);
  const [tourReady, setTourReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const [memory] = useState<ShowroomJourney["memory"]>(() => ({}));
  const layout = useMemo(() => registeredLayout(), []);
  const unit = data.properties.find((p) => p.id === "A0302")!;
  const focus = layout.rooms.find((r) => r.id === room) ?? layout.rooms[0];
  const modal = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLElement>(null);
  const openRoom = useCallback((id: string) => {
    setRoom(id);
    setTour(id);
    setTourError(false);
    setTourReady(false);
  }, []);
  const manualRoom = useCallback(
    (id: string) => {
      setAutomatic(false);
      openRoom(id);
    },
    [openRoom],
  );
  const unavailable = useCallback(() => {
    setFailed(true);
    setAutomatic(false);
  }, []);
  const unavailableTour = useCallback(() => {
    setTourError(true);
    setAutomatic(false);
  }, []);
  const close = useCallback(() => {
    setAutomatic(false);
    setTour("");
  }, []);
  const reset = useCallback(() => {
    setAutomatic(false);
    setTour("");
    setPrepare(false);
    setInside(false);
    setRoom("living");
    setFlat(false);
    setPeriod("golden");
    setIndex(0);
  }, []);
  const returnToTower = useCallback(() => {
    setAutomatic(false);
    setPeriod("golden");
    setFlat(false);
    setReturning(true);
  }, []);
  const running = automatic && visible && !reduced && !returning;
  const entering = prepare && ready && !inside;
  const presenting = Boolean(tour);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setStill(mq.matches);
      setVisible(!document.hidden);
    };
    sync();
    mq.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  useEffect(() => {
    const dialog = modal.current!;
    if (presenting && !dialog.open) dialog.showModal();
    else if (!presenting && dialog.open) dialog.close();
  }, [presenting]);
  const panoramaReady = useCallback(() => setTourReady(true), []);
  useEffect(() => {
    if (!running || !towerReady || failed) return;
    let timer: number | undefined;
    if (!prepare) timer = window.setTimeout(() => setPrepare(true), 1700);
    else if (inside && !tour) {
      if (index === sequence.length) {
        timer = window.setTimeout(returnToTower, 2500);
      } else
        timer = window.setTimeout(
          () => openRoom(sequence[index].room),
          index === 0 ? 1900 : 1350,
        );
    } else if (tourReady && tour)
      timer = window.setTimeout(() => {
        setTour("");
        setIndex(index + 1);
        if (index + 1 === sequence.length) setReframe((frame) => frame + 1);
        setPeriod(index === 0 ? "evening" : index === 1 ? "midday" : "golden");
      }, sequence[index].duration);
    return () => window.clearTimeout(timer);
  }, [
    running,
    towerReady,
    failed,
    prepare,
    inside,
    tour,
    tourReady,
    index,
    openRoom,
    returnToTower,
  ]);
  function changeRoom(step: number) {
    const i = layout.rooms.findIndex((r) => r.id === room);
    manualRoom(
      layout.rooms[(i + step + layout.rooms.length) % layout.rooms.length].id,
    );
  }
  function play() {
    if (automatic) setAutomatic(false);
    else {
      setIndex(0);
      setAutomatic(true);
      setFlat(false);
    }
  }
  const tourLink = "/properties/A0302?view=tour&room=" + room + "#residence";
  return (
    <main
      className="cinema"
      id="main"
      ref={stage}
      data-motion={reduced ? "reduced" : "full"}
      data-inside={inside}
    >
      <header>
        <Link
          href="/projects/stillwater?view=district&floor=3&unit=A0302#masterplan"
          aria-label="Trở về tổng mặt bằng"
        >
          <ArrowLeft size={18} />
          <span>The Stillwater</span>
        </Link>
        <Link className="cinema-brand" href="/">
          ARVESSA
        </Link>
        <div>
          <Link href="/properties/A0302">Hồ sơ căn ↗</Link>
          <button
            aria-label="Toàn màn hình"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else void stage.current?.requestFullscreen?.().catch(() => {});
            }}
          >
            <Expand size={17} />
          </button>
        </div>
      </header>
      {failed ? (
        <section className="cinema-failure">
          <h1>Không mở được mô hình 3D</h1>
          <Link href="/properties/A0302#residence">Xem bản vẽ A0302 ↗</Link>
        </section>
      ) : (
        <>
          <div
            className="cinema-frame"
            onPointerDown={() => setAutomatic(false)}
            onWheel={() => setAutomatic(false)}
          >
            <div
              className="cinema-layer tower"
              inert={inside}
              aria-hidden={inside && !returning}
            >
              <FlagshipCanvas
                sceneName="Stillwater"
                reset={0}
                landscape
                selected="A0302"
                view="perspective"
                period={period}
                onFallback={unavailable}
                onSelect={(id) => {
                  if (id === "A0302") setPrepare(true);
                  else
                    router.push(
                      "/showroom?view=model&unit=" + encodeURIComponent(id),
                    );
                }}
                journey={{
                  cinema: true,
                  bridge,
                  entering: prepare && ready,
                  returning,
                  returned: () => {
                    reset();
                    setReturning(false);
                    setReady(false);
                  },
                  tracking: running && !inside,
                  memory,
                  arrive: () => {
                    if (!inside) setInside(true);
                  },
                  tour: manualRoom,
                  onReady: () => setTowerReady(true),
                }}
              />
            </div>
            {prepare && (
              <div
                className="cinema-layer apartment"
                inert={!inside || returning}
                aria-hidden={!inside || returning}
              >
                <FlagshipCanvas
                  sceneName="A0302"
                  reset={reframe}
                  selected={room}
                  view={flat ? "plate" : "perspective"}
                  period={period}
                  onFallback={unavailable}
                  onSelect={manualRoom}
                  journey={{
                    cinema: true,
                    bridge,
                    entering: false,
                    tracking:
                      running && inside && !tour && index < sequence.length,
                    memory,
                    arrive: () => {},
                    tour: manualRoom,
                    onReady: () => setReady(true),
                  }}
                />
              </div>
            )}
          </div>
          <div
            className="cinema-times"
            aria-label="Ánh sáng mô hình"
            role="group"
          >
            {times.map(([key, label, Icon]) => (
              <button
                key={key}
                title={label}
                aria-label={label}
                aria-pressed={period === key}
                onClick={() => {
                  setAutomatic(false);
                  setPeriod(key);
                }}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
          <div className="cinema-caption">
            <small>
              {inside ? "NỘI THẤT" : "THE STILLWATER"}　 /　 THÁP A　·　TẦNG 03
            </small>
            <h1>{inside ? "Căn A0302" : "The Stillwater"}</h1>
            <span>
              {unit.area} m²　 ·　 {unit.beds} phòng ngủ　 ·　{" "}
              {inside ? "Chọn điểm để vào phòng" : "A0302"}
            </span>
          </div>
          {inside && (
            <div className="cinema-rooms" inert={returning}>
              <select
                aria-label="Chọn phòng để tham quan"
                value={room}
                onChange={(e) => manualRoom(e.target.value)}
              >
                {layout.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button onClick={() => manualRoom(room)}>360° ↗</button>
            </div>
          )}
          {inside && !returning && (
            <Link
              className="cinema-guide"
              href={`/properties/A0302?view=plan&room=${room}#residence`}
              aria-label={`Xem ${focus.name} trên mặt bằng A0302`}
            >
              <svg
                viewBox={`-1.4 -.4 ${layout.width + 2} ${layout.depth + 0.8}`}
                aria-hidden="true"
              >
                <rect
                  x={focus.x}
                  y={focus.z}
                  width={focus.w}
                  height={focus.d}
                  fill="currentColor"
                  opacity=".25"
                />
                <PlanLinework
                  layout={layout}
                  scale={Math.sqrt(layout.area / (layout.width * layout.depth))}
                  registered
                />
                <circle
                  cx={focus.x + focus.w / 2}
                  cy={focus.z + focus.d / 2}
                  r=".21"
                  fill="currentColor"
                />
              </svg>
              Mặt bằng ↗
            </Link>
          )}
          <footer inert={returning}>
            {inside ? (
              <button onClick={returnToTower}>
                <ArrowLeft size={16} />
                Về tháp
              </button>
            ) : (
              <Link href="/showroom?view=model&unit=A0302">Chọn căn</Link>
            )}
            {!reduced && (
              <button
                aria-pressed={automatic}
                onClick={play}
                disabled={!towerReady}
              >
                {automatic ? <Pause size={15} /> : <Play size={15} />}{" "}
                {automatic ? "Dừng tự chạy" : "Tự trình diễn"}
              </button>
            )}
            {!inside ? (
              <button
                className="cinema-primary"
                disabled={!towerReady || prepare}
                onClick={() => {
                  setAutomatic(false);
                  setPrepare(true);
                }}
              >
                {entering
                  ? "Đang tách tầng"
                  : prepare
                    ? "Đang mở căn"
                    : "Vào A0302"}
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                className="cinema-primary"
                onClick={() => {
                  setAutomatic(false);
                  setFlat(!flat);
                }}
              >
                {flat ? "Phối cảnh" : "Nhìn từ trên"}
              </button>
            )}
          </footer>
        </>
      )}
      <dialog
        ref={modal}
        aria-label={"Tham quan " + focus.name}
        onCancel={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        {tour && (
          <article>
            <button
              className="cinema-close"
              aria-label="Trở về căn hộ"
              onClick={close}
            >
              <X size={20} />
            </button>
            <div
              className="cinema-view"
              onPointerDown={() => setAutomatic(false)}
              onWheel={() => setAutomatic(false)}
              onKeyDown={() => setAutomatic(false)}
            >
              {tourError ? (
                <Link href={tourLink}>Mở hồ sơ phòng ↗</Link>
              ) : (
                <PanoramaCanvas
                  key={tour}
                  layout={layout}
                  room={tour}
                  onRoom={manualRoom}
                  onReady={panoramaReady}
                  onFallback={unavailableTour}
                  apartmentTour
                  reset={0}
                  reducedMotion={reduced}
                  glide={running}
                  editorial
                />
              )}
            </div>
            <div className="cinema-band">
              <span>
                <small>A0302　·　{focus.area} m²</small>
                <strong>{focus.name}</strong>
              </span>
              <button aria-label="Phòng trước" onClick={() => changeRoom(-1)}>
                <ChevronLeft />
              </button>
              <button
                aria-label="Phòng tiếp theo"
                onClick={() => changeRoom(1)}
              >
                <ChevronRight />
              </button>
              {automatic ? (
                <button onClick={() => setAutomatic(false)}>Tạm dừng</button>
              ) : (
                <Link href={tourLink}>Hồ sơ ↗</Link>
              )}
            </div>
          </article>
        )}
      </dialog>
    </main>
  );
}
