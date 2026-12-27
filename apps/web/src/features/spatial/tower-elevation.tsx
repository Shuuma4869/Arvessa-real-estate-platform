import { getImageProps } from "next/image";

const { props } = getImageProps({
  src: "/images/signature/stillwater-hero-landscape.webp",
  alt: "Phối cảnh mặt đứng The Stillwater với hai khối tháp A và B ven hồ",
  width: 1600,
  height: 900,
  sizes: "1080px",
});

// The mobile sheet leaves a shorter image area. Keep the same aspect ratio
// and object position as the floor hit targets, including while switching towers.
export function TowerElevation() {
  return (
    <picture>
      <source media="(max-width: 700px) and (max-resolution: 1dppx)" srcSet={props.srcSet} sizes={props.sizes} />
      <img
        src="/images/signature/stillwater-hero-landscape.webp"
        alt={props.alt}
        className="sig-bg-plate"
        fetchPriority="high"
        decoding="sync"
      />
    </picture>
  );
}
