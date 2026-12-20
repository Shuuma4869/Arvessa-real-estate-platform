import type { Property } from "@/domain/types";
const library = "/images/library/";
export const visualAssets = {
  stillwater: `${library}stillwater-blue-hour-1600.webp`,
  cedar: `${library}cedar-courtyard-1600.webp`,
  horizon: `${library}horizon-coast-1600.webp`,
  interior: `${library}stillwater-penthouse-1600.webp`,
  pool: `${library}stillwater-pool-1600.webp`,
  villa: `${library}villa-study-1600.webp`,
  duplex: `${library}duplex-study-1600.webp`,
  tower: `${library}tower-study-1600.webp`,
};
// Resolve legacy demo imagery at presentation time; keep saved CRM data intact.
export function resolveVisual(src: string, projectId?: string) {
  const defaults: Record<string, string> = {
    stillwater: "/images/residence-exterior.svg",
    cedar: "/images/residence-courtyard.svg",
    horizon: "/images/residence-exterior.svg",
  };
  if (projectId && src === defaults[projectId])
    return visualAssets[projectId as "stillwater" | "cedar" | "horizon"];
  const legacy: Record<string, string> = {
    "/images/residence-exterior.svg": visualAssets.stillwater,
    "/images/residence-interior.svg": visualAssets.interior,
    "/images/residence-courtyard.svg": visualAssets.pool,
  };
  return legacy[src] || src;
}
export function projectGallery(id: string, src: string) {
  return id === "stillwater"
    ? [resolveVisual(src, id), visualAssets.interior, visualAssets.pool]
    : [resolveVisual(src, id)];
}
export function propertyVisual(property: Property) {
  if (property.projectId !== "stillwater" || !property.image.startsWith("/images/residence-"))
    return resolveVisual(property.image, property.projectId);
  return property.beds === 1
    ? `${library}stillwater-one-bedroom-1600.webp`
    : property.beds === 2
      ? `${library}stillwater-two-bedroom-1600.webp`
      : visualAssets.interior;
}

export function residenceVisualProfile(property: Property, projectImage: string) {
  const cardImage = propertyVisual(property);
  const dedicated = property.projectId === "stillwater" && property.id === "A0302";
  const renderGallery = dedicated
    ? ["living", "dining", "kitchen", "bedroom-1", "bedroom-2", "bath-1", "bath-2", "balcony"]
        .map(room => `/spatial-flagships/tour/A0302-${room}.webp`)
    : [];
  const base = `/properties/${property.id}`;
  return {
    cardImage,
    heroImage: cardImage,
    marketingImage: cardImage,
    interiorGallery: property.projectId === "stillwater" ? [cardImage] : [],
    exteriorGallery: [resolveVisual(projectImage, property.projectId)],
    lifestyleGallery: property.projectId === "stillwater" ? [visualAssets.pool] : [],
    renderGallery,
    fallbackImage: resolveVisual(projectImage, property.projectId),
    representationType: dedicated ? "dedicated-residence" : "representative-unit-type",
    floorplan: `${base}?view=plan#residence`,
    dollhouse: `${base}?view=dollhouse#residence`,
    panorama: `${base}?view=tour#residence`,
  };
}
