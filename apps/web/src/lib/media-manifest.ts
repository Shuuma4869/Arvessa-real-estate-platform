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

function concept(
  id: string,
  alt: string,
  height: number,
  mobilePoster?: string,
): Media {
  return {
    id,
    projectId: "stillwater",
    type: "image",
    poster: `/images/library/${id}-1600.webp`,
    mobilePoster,
    fallback: `/images/library/${id}-800.webp`,
    height,
    aspectRatio: `1600:${height}`,
    alt: `Phối cảnh ý tưởng The Stillwater · ${alt}`,
    license: "ARVESSA · image_gen · assets/visual-library/catalog.json",
    quality: "editorial",
    preload: "none",
  };
}
export const arrival: Record<"lake" | "home" | "pool", Media> = {
  lake: concept(
    "stillwater-blue-hour",
    "Hai tháp bên hồ lúc chiều muộn",
    763,
    "/images/library/stillwater-blue-hour-mobile.webp",
  ),
  home: concept("stillwater-two-bedroom", "Phòng khách mở ra hàng cây", 1067),
  pool: concept("stillwater-pool", "Hồ bơi và khoảng hiên", 900),
};
