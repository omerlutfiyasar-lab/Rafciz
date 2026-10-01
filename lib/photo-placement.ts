import {roomLayout} from "./room-layout";
export type PhotoWall = "back" | "left" | "right";

export type PhotoPlacementModule = { id: number; type: string; w: number; h: number; d?:number; offset: number; wall?: PhotoWall; photoX?: number; photoY?: number };
export type PhotoLayout<T extends PhotoPlacementModule> = { m: T; x: number; y: number; width: number; height: number };
type PhotoWallDimensions = { wallW: number; wallH: number; leftWallW: number; rightWallW: number };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const widthForWall = (side: PhotoWall, d: PhotoWallDimensions) => side === "left" ? d.leftWallW : side === "right" ? d.rightWallW : d.wallW;

export function layoutPhotoModules<T extends PhotoPlacementModule>(modules: T[], d: PhotoWallDimensions, side: PhotoWall): PhotoLayout<T>[] {
  const wallWidth = widthForWall(side, d), visible = modules.filter(module => (module.wall ?? "back") === side), rows = { upper: 0, lower: 0 };
  return visible.map(m => {
    const row = m.type === "wall" ? "upper" : "lower", defaultX = ((rows[row] + m.offset) / Math.max(1, wallWidth)) * 100;
    rows[row] += m.w;
    const width = (m.w / Math.max(1, wallWidth)) * 100, height = (m.h / Math.max(1, d.wallH)) * 100;
    const defaultY = m.type === "wall" ? Math.min(10, Math.max(0, 100 - height)) : Math.max(0, 100 - height);
    return { m, x: m.photoX ?? defaultX, y: m.photoY ?? defaultY, width, height };
  });
}

const intersects = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) => a.x < b.x + b.width - .15 && a.x + a.width > b.x + .15 && a.y < b.y + b.height - .15 && a.y + a.height > b.y + .15;

/** Keeps a photo placement inside the measured wall and rejects module overlaps. */
export function movePhotoModule<T extends PhotoPlacementModule>(modules: T[], d: PhotoWallDimensions, id: number, proposedX: number, proposedY: number, options: {snap?:boolean} = {}) {
  const target = modules.find(module => module.id === id);
  if (!target) return { modules, moved: false, reason: "missing" as const };
  const side = target.wall ?? "back", layout = layoutPhotoModules(modules, d, side), current = layout.find(item => item.m.id === id);
  if (!current) return { modules, moved: false, reason: "missing" as const };
  if(!Number.isFinite(proposedX)||!Number.isFinite(proposedY)||current.width>100||current.height>100)return {modules,moved:false,reason:"outside" as const};
  const sideWidth = widthForWall(side, d);
  const x=clamp(proposedX,0,Math.max(0,100-current.width)), y=clamp(proposedY,0,Math.max(0,100-current.height));
  const xs=[x],ys=[y];
  if(options.snap!==false){
    const xEdges=[0,100-current.width], yEdges=[0,100-current.height];
    for(const item of layout.filter(item=>item.m.id!==id)){
      xEdges.push(item.x,item.x+item.width,item.x-current.width,item.x+item.width-current.width);
      yEdges.push(item.y,item.y+item.height,item.y-current.height,item.y+item.height-current.height);
    }
    const nearbyX=xEdges.filter(v=>v>=0&&v<=100-current.width&&Math.abs(v-x)*sideWidth/100<=4);
    const nearbyY=yEdges.filter(v=>v>=0&&v<=100-current.height&&Math.abs(v-y)*d.wallH/100<=4);
    nearbyX.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));nearbyY.sort((a,b)=>Math.abs(a-y)-Math.abs(b-y));
    xs.unshift(...nearbyX);ys.unshift(...nearbyY);
  }
  for(const nextX of [...new Set(xs)])for(const nextY of [...new Set(ys)]){
    const candidate={x:nextX,y:nextY,width:current.width,height:current.height};
    if(layout.some(item=>item.m.id!==id&&intersects(candidate,item)))continue;
    const next=modules.map(module=>module.id===id?{...module,photoX:nextX,photoY:nextY}:module);
    const physical=roomLayout(next.map(m=>({...m,d:m.d??0})),d.wallW,d.wallH,d.leftWallW,d.rightWallW);
    if(physical.collisions.some(pair=>pair.includes(id)))continue;
    return {modules:next,moved:true,reason:null};
  }
  return {modules,moved:false,reason:"overlap" as const};
}
