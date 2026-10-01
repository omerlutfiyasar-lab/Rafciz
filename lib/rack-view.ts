import type { RackShelf } from "./manufacturing/rack";

/** Centimetres, measured from the bottom of the cabinet. */
export function rackViewLayout(h:number,t:number,plinthH:number,shelves:RackShelf[]){
  let cursor=t+plinthH;
  const openings:{bottom:number;height:number}[]=[];
  const levels=shelves.map(shelf=>{
    openings.push({bottom:cursor,height:shelf.gap});
    cursor+=shelf.gap;
    const center=cursor+t/2;
    cursor+=t;
    return {center,angle:shelf.angle};
  });
  openings.push({bottom:cursor,height:Math.max(0,h-t-cursor)});
  return {levels,openings};
}
