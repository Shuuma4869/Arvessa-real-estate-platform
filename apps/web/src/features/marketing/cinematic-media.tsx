"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { ArtImage } from "@/components/art-image";
import { useDemo } from "@/services/store";
import type { Media } from "@/lib/media-manifest";

function MotionLayer({ item }: { item: Extract<Media, { type: "video" }> }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video || failed) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = matchMedia("(max-width: 700px)");
    const device = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
      deviceMemory?: number;
    };
    let visible = false;
    const sync = () => {
      const low =
        device.connection?.saveData ||
        device.connection?.effectiveType?.includes("2g") ||
        device.connection?.effectiveType === "3g" ||
        (typeof device.connection?.downlink === "number" &&
          device.connection.downlink > 0 &&
          device.connection.downlink < 2.2) ||
        (device.deviceMemory ?? 8) <= 2;
      if (!visible || document.hidden || motion.matches || paused || low) {
        video.pause();
        return;
      }
      const sources = mobile.matches
        ? (item.mobileSource ?? item.desktopSource)
        : item.desktopSource;
      const src =
        sources?.webm && video.canPlayType("video/webm; codecs=vp9")
          ? sources.webm
          : sources?.mp4;
      if (!src) return;
      if (video.getAttribute("src") !== src) {
        setReady(false);
        video.src = src;
      }
      void video.play().catch(() => setPlaying(false));
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        sync();
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    mobile.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      video.pause();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      mobile.removeEventListener("change", sync);
    };
  }, [item, paused, failed]);
  if (failed) return null;
  return (
    <>
      <video
        aria-hidden="true"
        ref={ref}
        preload={item.preload}
        muted
        loop
        playsInline
        style={{ opacity: ready ? 1 : 0 }}
        onError={() => setFailed(true)}
        onLoadedData={() => setReady(true)}
        onPlaying={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {ready && (
        <button
          className="film-toggle"
          aria-label={playing ? "Tạm dừng phim" : "Phát phim"}
          onClick={() => {
            if (playing) setPaused(true);
            else if (paused) setPaused(false);
            else void ref.current?.play().catch(() => setFailed(true));
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
      )}
    </>
  );
}

export function CinematicMedia({ item }: { item: Media }) {
  const reduced = useDemo((s) => s.data.preferences.reducedMotion);
  return (
    <div className="hero-scene-image">
      <picture>
        {item.mobilePoster && (
          <source media="(max-width:700px)" srcSet={item.mobilePoster} />
        )}
        <ArtImage
          src={item.poster}
          alt={item.alt}
          width={Number(item.aspectRatio.split(":")[0]) || 1600}
          height={item.height}
          sizes="100vw"
          fetchPriority="high"
          onError={(e) => {
            const img = e.currentTarget;
            if (img.dataset.fallback) return;
            img.dataset.fallback = "true";
            img.parentElement
              ?.querySelector("source")
              ?.removeAttribute("srcset");
            img.removeAttribute("srcset");
            img.src = item.fallback;
          }}
        />
      </picture>
      {item.type === "video" && !reduced && <MotionLayer item={item} />}
    </div>
  );
}
