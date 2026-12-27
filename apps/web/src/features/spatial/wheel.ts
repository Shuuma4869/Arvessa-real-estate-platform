export function zoomDelta(event: Pick<WheelEvent,"deltaMode"|"deltaY">) {
  const pixels = event.deltaY * (event.deltaMode===1 ? 16 : event.deltaMode===2 ? 640 : 1);
  return Math.max(-6, Math.min(6, pixels * 0.035));
}

export const livingSource="/spatial-flagships/tour/A0302-living-v4.webp";
export function detailedLiving(width:number, textureLimit:number) {
  const n=navigator as Navigator & { connection?:{saveData?:boolean;effectiveType?:string};deviceMemory?:number };
  const slow=n.connection?.saveData || ["2g","slow-2g","3g"].includes(n.connection?.effectiveType ?? "");
  return width>=1200 && textureLimit>=8192 && (n.deviceMemory??8)>=8 && !slow
    ?"/images/residences/A0302-living-8k.webp":undefined;
}
