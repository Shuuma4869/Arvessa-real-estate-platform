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
    id: "stillwater-hero-architecture",
    projectId: "stillwater",
    type: "image",
    poster: "/images/signature/stillwater-hero-landscape.webp",
    mobilePoster: "/images/signature/stillwater-hero-portrait.webp",
    fallback: "/images/signature/stillwater-arrival-lobby-4k.webp",
    height: 1080,
    aspectRatio: "1920:1080",
    alt: "Ảnh phối cảnh kiến trúc The Stillwater nhìn từ lối dạo ven hồ bơi nước mặn vào hai tháp 6 tầng vòm đá travertine",
    license: "ARVESSA Architectural Studio",
    quality: "editorial",
    preload: "none",
  },
  home: {...signatureImage("stillwater-360-living", "Phòng khách căn mẫu A0302"),poster:"/images/residences/A0302-interior.webp",height:2160,aspectRatio:"3840:2160"},
  pool: signatureImage("stillwater-arrival", "Sảnh đón và đài phun nước lúc chạng vạng"),
};
