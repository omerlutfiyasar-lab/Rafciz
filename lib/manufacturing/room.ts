import {hingesPerDoor} from "./cabinet";

export type RoomManufacturingModule = {
  id: string;
  name: string;
  type: string;
  w: number;
  h: number;
  d: number;
  shelves: number;
  doors: number;
  drawers: number;
};

export type RoomPart = { moduleId: string; moduleName: string; name: string; qty: number; w: number; h: number; t: number; edge: string };
export type RoomManufacturing = { parts: RoomPart[]; hingeQty: number; shelfPins: number; confirmats: number; errors: string[] };

export function roomEdgeMeters(parts:RoomPart[]){
  return parts.reduce((sum,part)=>sum+part.qty*(part.edge.startsWith("4 kenar")?2*(part.w+part.h):part.edge.startsWith("Ön")?part.w:0)/100,0);
}

/** Shared centimetre dimensions for the room renderer and its cutting list. */
export function roomDimensions(input: Pick<RoomManufacturingModule,"w"|"h"|"d"|"drawers">, thickness=1.8, backThickness=1.8, doorGap=.3) {
  const inner=input.w-2*thickness;
  const drawerZoneHeight=Math.min(input.h*.48,Math.max(28,input.drawers*16));
  const drawerFrontHeight=input.drawers ? (drawerZoneHeight-.6*(input.drawers+1))/input.drawers : 0;
  return {inner,thickness,backThickness,doorGap,shelfDepth:input.d-2,drawerZoneHeight,drawerFrontHeight,
    drawerFrontWidth:inner-.8,drawerBoxWidth:inner-2.5,drawerDepth:input.d-5,
    drawerBoxHeight:Math.min(14,drawerFrontHeight-2)};
}

/** Compiles every wall module into traceable production pieces. Wall position is visual only; dimensions drive manufacturing. */
export function compileRoomManufacturing(modules: RoomManufacturingModule[], thickness = 1.8, backThickness = 1.8, doorGap = 0.3): RoomManufacturing {
  const parts: RoomPart[] = [];
  const errors: string[] = [];
  let hingeQty = 0, shelfPins = 0, confirmats = 0;
  for (const module of modules) {
    const dimensions=roomDimensions(module,thickness,backThickness,doorGap);
    const {inner}=dimensions;
    if (module.w <= 2 * thickness || module.h <= 2 * thickness || module.d <= 0) {
      errors.push(`${module.name}: üretime uygun olmayan ölçü.`);
      continue;
    }
    const add = (name: string, qty: number, w: number, h: number, t: number, edge: string) => parts.push({moduleId:module.id,moduleName:module.name,name,qty,w,h,t,edge});
    add("Sol / sağ yan", 2, module.h, module.d, thickness, "Ön 1 mm");
    add("Alt tabla", 1, inner, module.d, thickness, "Ön 1 mm");
    add("Üst tabla", 1, inner, module.d, thickness, "Ön 1 mm");
    if (module.shelves) add("Ara raf", module.shelves, inner, dimensions.shelfDepth, thickness, "Ön 1 mm");
    add("Arkalık", 1, module.h - 2 * thickness, inner, backThickness, "Yok");
    if (module.doors) {
      const doorW = (module.w - doorGap * (module.doors + 1)) / module.doors;
      const doorH = module.h - doorGap * 2;
      add("Kapak", module.doors, doorH, doorW, thickness, "4 kenar 1 mm");
      hingeQty += module.doors * hingesPerDoor(doorH);
    }
    if (module.drawers) {
      const {drawerFrontHeight,drawerFrontWidth,drawerBoxWidth,drawerDepth,drawerBoxHeight}=dimensions;
      if(drawerBoxHeight<=0||drawerBoxWidth<=2*thickness||drawerDepth<=2*thickness){errors.push(`${module.name}: çekmece kutusu için yeterli alan yok.`);continue}
      add("Çekmece klapası", module.drawers, drawerFrontHeight, drawerFrontWidth, thickness, "4 kenar 1 mm");
      add("Çekmece yanı", module.drawers * 2, drawerDepth, drawerBoxHeight, thickness, "Yok");
      add("Çekmece ön / arka", module.drawers * 2, drawerBoxWidth-2*thickness, drawerBoxHeight, thickness, "Yok");
      add("Çekmece tabanı", module.drawers, drawerBoxWidth, drawerDepth, 0.8, "Yok");
    }
    shelfPins += module.shelves * 4;
    confirmats += 8;
  }
  return {parts,hingeQty,shelfPins,confirmats,errors};
}
