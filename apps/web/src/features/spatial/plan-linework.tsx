import type { ResidenceLayout } from "./residence-layout";

/** Draw the structural cut at door height. Openings coincide with the room model. */
export function PlanLinework({layout, scale, registered}: {layout: ResidenceLayout; scale: number; registered: boolean}) {
  const {width, depth, rooms} = layout;
  const bedrooms = rooms.filter(r => r.kind === "bedroom");
  const baths = rooms.filter(r => r.kind === "bath");
  const kitchen = rooms.find(r => r.kind === "kitchen")!;
  const door = registered ? .86 / scale : .95;
  function hinged(x: number, y: number, gap: number, rotation = 0) {
    return <g transform={`translate(${x} ${y}) rotate(${rotation})`} className="plan-door-symbol">
      <path className="door-leaf" d={`M0 0V${-gap}`}/>
      <path className="door-swing" d={`M0 ${-gap} A${gap} ${gap} 0 0 1 ${gap} 0`}/>
    </g>;
  }
  return <g aria-hidden="true" pointerEvents="none" className="plan-cut">
    <path className="plan-external-wall" d={`M0 4V0H${width}V9.6 M0 5.2V9.6`}/>
    {bedrooms.map(r => {
      const left = r.x + (r.w-door)/2;
      return <g key={r.id}>
        <path className="plan-internal-wall" d={`M${r.x} 4H${left} M${left+door} 4H${r.x+r.w} ${r.x>0 ? `M${r.x} 0V4` : ""}`}/>
        {hinged(left,4,door)}
        <g className="plan-glass">
          <path d={`M${r.x+.48} -.07h${r.w-.96}v.14h${.96-r.w}Z M${r.x+r.w/2} -.07v.14`}/>
        </g>
      </g>;
    })}
    {baths.map((r,i) => {
      const suite = baths.length>1 && i === 0;
      const gap = registered ? .78 / scale : r.d - 1;
      const low = r.z + (r.d-gap)/2;
      const left = r.x+(r.w-door)/2;
      return <g key={r.id}>
        <path className="plan-internal-wall" d={suite
          ? `M${r.x} ${r.z}V${low} M${r.x} ${low+gap}V${r.z+r.d}h${r.w}`
          : `M${r.x} ${r.z}v${r.d}H${left} M${left+door} ${r.z+r.d}H${width}`}/>
        {suite ? hinged(r.x,low,gap,90) : hinged(left,r.z+r.d,door)}
      </g>;
    })}
    {hinged(0,5.2,1.18,-90)}
    {layout.family === "gallery" && <g>
      <path className="plan-internal-wall" d={`M${kitchen.x} 5.2v1.1 M${kitchen.x} 7.65V9.6`}/>
      <path className="plan-glass" d={`M${kitchen.x-.09} 6.28v1.39 M${kitchen.x-.18} 7.64v1.09`}/>
    </g>}
    <path className="plan-glass" d={registered
      ? `M0 9.55H${width}v.12H0Z`
      : `M0 9.55H2.8v.12H0Z M4.2 9.55H${width}v.12H4.2Z M4.2 9.46h1.4`}/>
    {Array.from({length:Math.ceil(width/1.4)},(_,i)=><path key={i} className="plan-window-jamb" d={`M${i*1.4} 9.51v.21`}/>)}
    <path className="plan-rail" d={`M0 9.6V${depth}H${width}V9.6 M.08 9.6V${depth-.08}H${width-.08}V9.6`}/>
    {Array.from({length:Math.floor(width)},(_,i)=><circle key={i} cx={i+.5} cy={depth-.04} r={.042} fill="#58675a"/>)}
  </g>;
}
