type Sources = { mp4: string; webm?: string };
export type Media = {
  id: string;
  projectId: string;
  unitId?: string;
  roomId?: string;
  poster: string;
  mobilePoster?: string;
  fallback: string;
  height: number;
  aspectRatio: string;
  alt: string;
  license: string;
  quality: "editorial" | "preview";
  preload: "none" | "metadata";
} & (
  | { type: "image" }
  | {
      type: "video";
      desktopSource: Sources;
      mobileSource?: Sources;
      duration: number;
    }
);

function signatureImage(id: string, alt: string): Media {
  return {
    id,
    projectId: "stillwater",
    type: "image",
    poster: `/images/signature/${id}.webp`,
    fallback: `/images/signature/${id}.webp`,
    height: 900,
    aspectRatio: "1600:900",
    alt: `The Stillwater · ${alt}`,
    license: "ARVESSA Architectural Studio",
    quality: "editorial",
    preload: "none",
  };
}

export const arrival: Record<"lake" | "home" | "pool", Media> = {
  lake: {
    id: "stillwater-orbit-film",
    projectId: "stillwater",
    type: "video",
    desktopSource: {
      mp4: "/media/stillwater-hero-orbit.mp4",
      webm: "/media/stillwater-hero-orbit.webm",
    },
    mobileSource: {
      mp4: "/media/stillwater-hero-orbit.mp4",
      webm: "/media/stillwater-hero-orbit.webm",
    },
    duration: 12,
    poster: "/images/signature/stillwater-aerial-masterplan.webp",
    mobilePoster: "/images/signature/stillwater-aerial-masterplan.webp",
    fallback: "/images/signature/stillwater-tower-elevation.webp",
    height: 900,
    aspectRatio: "1600:900",
    alt: "Toàn cảnh kiến trúc ven sông The Stillwater — chuyển động quỹ đạo",
    license: "ARVESSA Architectural Studio",
    quality: "editorial",
    preload: "metadata",
  },
  home: signatureImage("stillwater-360-living", "Không gian phòng khách hoàng hôn"),
  pool: signatureImage("stillwater-arrival", "Sảnh đón và đài phun nước lúc chạng vạng"),
};
