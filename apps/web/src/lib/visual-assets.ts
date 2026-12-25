import type { Property } from "@/domain/types";

export const visualAssets = {
  stillwater: "/images/signature/stillwater-aerial-masterplan.webp",
  stillwaterTower: "/images/signature/stillwater-tower-elevation.webp",
  stillwaterPool: "/images/signature/stillwater-pool-4k.webp",
  stillwaterLobby: "/images/signature/stillwater-arrival-lobby-4k.webp",
  stillwaterDuplex: "/images/signature/stillwater-duplex-4k.webp",
  stillwaterCorner: "/images/signature/stillwater-river-corner-4k.webp",
  stillwaterGarden1br: "/images/signature/stillwater-garden-1br-4k.webp",
  stillwaterRiver2br: "/images/signature/stillwater-river-2br-4k.webp",
  stillwaterPenthouse: "/images/signature/stillwater-penthouse-interior-4k.webp",
  cedar: "/images/signature/cedar-exterior-4k.webp",
  cedarLiving: "/images/signature/cedar-interior-living-4k.webp",
  cedarCourtyard: "/images/signature/cedar-courtyard-4k.webp",
  cedarVilla: "/images/signature/cedar-villa-4k.webp",
  horizon: "/images/signature/horizon-exterior-4k.webp",
  horizonLiving: "/images/signature/horizon-interior-ocean-4k.webp",
  horizonCoast: "/images/signature/horizon-coast-4k.webp",
  horizonPenthouse: "/images/signature/horizon-penthouse-4k.webp",
  interior: "/images/signature/stillwater-360-living.webp",
  pool: "/images/signature/stillwater-pool-4k.webp",
  villa: "/images/signature/cedar-villa-4k.webp",
  duplex: "/images/signature/stillwater-duplex-4k.webp",
  tower: "/images/signature/stillwater-river-corner-4k.webp",
};

export function resolveVisual(src: string, projectId?: string) {
  const defaults: Record<string, string> = {
    stillwater: "/images/residence-exterior.svg",
    cedar: "/images/residence-courtyard.svg",
    horizon: "/images/residence-exterior.svg",
  };
  if (projectId && src === defaults[projectId]) {
    return visualAssets[projectId as "stillwater" | "cedar" | "horizon"];
  }
  const legacy: Record<string, string> = {
    "/images/residence-exterior.svg": visualAssets.stillwater,
    "/images/residence-interior.svg": visualAssets.interior,
    "/images/residence-courtyard.svg": visualAssets.pool,
  };
  return legacy[src] || src;
}

export function projectGallery(id: string, src: string) {
  if (id === "cedar") {
    return [visualAssets.cedar, visualAssets.cedarLiving, visualAssets.cedarCourtyard, visualAssets.cedarVilla];
  }
  if (id === "horizon") {
    return [visualAssets.horizon, visualAssets.horizonLiving, visualAssets.horizonCoast, visualAssets.horizonPenthouse];
  }
  return [
    resolveVisual(src, id),
    visualAssets.stillwaterPool,
    visualAssets.stillwaterLobby,
    visualAssets.stillwaterDuplex,
    visualAssets.stillwaterPenthouse,
  ];
}

export function floorTierLabel(property: Property): string {
  if (property.type === "Penthouse") {
    return property.projectId === "horizon" ? "Ocean Crown Penthouse" : "Crown Penthouse";
  }
  if (property.projectId === "cedar") {
    if (property.floor === 1) return "Zen Garden Villa";
    if (property.floor >= 4) return "Canopy Penthouse";
    return property.number === 3 ? "Courtyard Corner" : "Courtyard Suite";
  }
  if (property.projectId === "horizon") {
    if (property.floor === 1) return "Beach Terrace Suite";
    if (property.floor >= 4) return "Panoramic Wave Suite";
    return "Oceanfront Residence";
  }
  if (property.floor === 1) return "Garden Terrace Suite";
  if (property.floor === 2) return "Park View Residence";
  if (property.floor === 4) return "River Corner Dual-Aspect";
  if (property.floor >= 5) return "Sky Duplex Suite";
  return property.beds === 1 ? "Garden 1BR" : "River Signature";
}

export function unitFloorplanThumb(property: Property): string {
  if (property.beds === 1) return "/images/signature/unit-plan-1br.webp";
  if (property.beds >= 3 || property.type === "Penthouse") return "/images/signature/unit-plan-3br.webp";
  return "/images/signature/unit-plan-2br.webp";
}

export function propertyVisual(property: Property): string {
  if (!property.image.startsWith("/images/residence-")) {
    return resolveVisual(property.image, property.projectId);
  }
  if (property.projectId === "cedar") {
    if (property.type === "Penthouse" || property.floor >= 4) return visualAssets.cedarVilla;
    if (property.beds === 1) return visualAssets.cedarCourtyard;
    if (property.number === 3 || property.floor === 2) return visualAssets.cedar;
    return visualAssets.cedarLiving;
  }
  if (property.projectId === "horizon") {
    if (property.type === "Penthouse" || property.floor >= 5) return visualAssets.horizonPenthouse;
    if (property.beds === 1) return visualAssets.horizonCoast;
    if (property.number === 2 || property.floor === 3) return visualAssets.horizon;
    return visualAssets.horizonLiving;
  }
  // The Stillwater: diverse real renders mapped by floor tier & bedroom count
  if (property.type === "Penthouse" || property.floor >= 6) return visualAssets.stillwaterPenthouse;
  if (property.floor === 5) return visualAssets.stillwaterDuplex;
  if (property.floor === 4) return property.beds === 3 ? "/images/signature/tier-sky-living.webp" : visualAssets.stillwaterCorner;
  if (property.floor === 1) return property.beds === 1 ? "/images/signature/tier-garden-living.webp" : "/images/signature/tier-garden-balcony.webp";
  if (property.beds === 1) return visualAssets.stillwaterGarden1br;
  if (property.beds === 2) return property.number === 3 ? "/images/signature/stillwater-360-dining.webp" : visualAssets.stillwaterRiver2br;
  return "/images/signature/pano-living-firepit.webp";
}

export function residenceVisualProfile(property: Property, projectImage: string) {
  const cardImage = propertyVisual(property);
  const dedicated = property.projectId === "stillwater" && property.id === "A0302";
  const renderGallery = dedicated
    ? ["living", "dining", "kitchen", "bedroom-1", "bedroom-2", "bath-1", "bath-2", "balcony"].map(
        (room) => `/spatial-flagships/tour/A0302-${room}.webp`,
      )
    : property.projectId === "cedar"
      ? [visualAssets.cedarLiving, visualAssets.cedarCourtyard, visualAssets.cedarVilla, visualAssets.cedar]
      : property.projectId === "horizon"
        ? [visualAssets.horizonLiving, visualAssets.horizonCoast, visualAssets.horizonPenthouse, visualAssets.horizon]
        : [cardImage, "/images/signature/tier-river-bedroom.webp", "/images/signature/tier-river-kitchen.webp", visualAssets.stillwaterPool];
  const base = `/properties/${property.id}`;
  return {
    cardImage,
    heroImage: cardImage,
    marketingImage: cardImage,
    interiorGallery: [cardImage],
    exteriorGallery: [resolveVisual(projectImage, property.projectId)],
    lifestyleGallery:
      property.projectId === "cedar"
        ? [visualAssets.cedarCourtyard]
        : property.projectId === "horizon"
          ? [visualAssets.horizonCoast]
          : [visualAssets.stillwaterPool],
    renderGallery,
    fallbackImage: resolveVisual(projectImage, property.projectId),
    representationType: dedicated ? "dedicated-residence" : "representative-unit-type",
    floorplan: `${base}?view=plan#residence`,
    dollhouse: `${base}?view=dollhouse#residence`,
    panorama: `${base}?view=tour#residence`,
  };
}
