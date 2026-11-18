import {roomCabinetInput,type RoomConstruction} from "../room-construction";
import {compileCabinetManufacturing} from "./cabinet";
import { hingesPerDoor } from "./cabinet";
import { backPanelDimensions } from "./back-panel";

export type RoomManufacturingModule = {
  construction?:RoomConstruction;
  id: string;
  name: string;
  type: string;
  w: number;
  h: number;
  d: number;
  shelves: number;
  doors: number;
  drawers: number;
  drawerFront?: "internal" | "external";
  drawerZone?: "bottom" | "middle" | "top";
  baseType?: "none" | "plinth" | "legs";
  baseHeight?: number;
  legCount?: number;
};

export type RoomPart = {
  material?: "panel"|"back"|"glass"|"aluminum"|"hardware";
  moduleId: string;
  moduleName: string;
  name: string;
  qty: number;
  w: number;
  h: number;
  t: number;
  edge: string;
};
export type RoomManufacturing = {
  parts: RoomPart[];
  aluminumProfileMeters:number;
  glassAreaM2:number;
  hingeQty: number;
  shelfPins: number;
  confirmats: number;
  legQty: number;
  errors: string[];
};

export function roomEdgeMeters(parts: RoomPart[]) {
  return parts.reduce(
    (sum, part) =>
      sum +
      (part.qty *
        (part.edge.startsWith("4 kenar")
          ? 2 * (part.w + part.h)
          : part.edge.startsWith("Ön boy")
            ? part.h
            : part.edge.startsWith("Ön")
            ? part.w
            : 0)) /
        100,
    0,
  );
}

/** Shared centimetre dimensions for the room renderer and its cutting list. */
export function roomDimensions(
  source: Pick<
    RoomManufacturingModule,
    | "w"
    | "h"
    | "d"
    | "drawers"
    | "drawerFront"
    | "drawerZone"
    | "baseType"
    | "baseHeight"
  > & { doors?: number },
  thickness = 1.8,
  backThickness = 0.4,
  doorGap = 0.3,
) {
  const supportHeight =
    source.baseType && source.baseType !== "none"
      ? (source.baseHeight ?? 10)
      : 0;
  const bodyHeight = source.h - supportHeight;
  const input = { ...source, h: bodyHeight };
  const inner = input.w - 2 * thickness;
  const backPanel = backPanelDimensions(
    bodyHeight,
    input.w,
    thickness,
    backThickness,
  );
  const external = input.drawerFront === "external" && input.drawers > 0;
  const drawerZoneHeight =
    external && !input.doors
      ? input.h
      : Math.min(input.h * 0.48, Math.max(28, input.drawers * 16));
  const drawerGap = external ? doorGap : 0.6;
  const drawerFrontHeight = input.drawers
    ? (drawerZoneHeight - drawerGap * (input.drawers + 1)) / input.drawers
    : 0;
  const drawerBottom =
    input.drawerZone === "top"
      ? input.h - drawerZoneHeight - (external ? 0 : thickness)
      : input.drawerZone === "middle" && !external
        ? (input.h - drawerZoneHeight) / 2
        : external
          ? 0
          : thickness;
  const doorBottom =
    external && input.drawerZone !== "top" ? drawerZoneHeight : 0;
  const doorHeight = input.h - (external ? drawerZoneHeight : 0) - doorGap * 2;
  return {
    supportHeight,
    bodyHeight,
    inner,
    thickness,
    backThickness,
    backWidth: backPanel.w,
    backHeight: backPanel.h,
    backMount: backPanel.mount,
    backNote: backPanel.note,
    doorGap,
    shelfDepth: input.d - 2,
    drawerZoneHeight,
    drawerFrontHeight,
    drawerGap,
    drawerBottom,
    doorBottom,
    doorHeight,
    external,
    drawerFrontWidth: external ? input.w - doorGap * 2 : inner - 0.8,
    drawerBoxWidth: inner - 2.5,
    drawerDepth: input.d - 5,
    drawerBoxHeight: Math.min(14, drawerFrontHeight - 2),
  };
}

/** Compiles every wall module into traceable production pieces. Wall position is visual only; dimensions drive manufacturing. */
export function compileRoomManufacturing(
  modules: RoomManufacturingModule[],
  thickness = 1.8,
  backThickness = 0.4,
  doorGap = 0.3,
): RoomManufacturing {
  const parts: RoomPart[] = [];
  const errors: string[] = [];
  let hingeQty = 0,
    shelfPins = 0,
    confirmats = 0,
    legQty = 0, aluminumProfileMeters=0,glassAreaM2=0;
  for (const roomModule of modules) {
    if (![roomModule.shelves, roomModule.doors, roomModule.drawers].every(value => Number.isSafeInteger(value) && value >= 0)) {
      errors.push(`${roomModule.name}: raf, kapak ve çekmece adetleri negatif olmayan tam sayı olmalı.`);
      continue;
    }
    if(roomModule.construction){
      const model=compileCabinetManufacturing(roomCabinetInput(roomModule,thickness,backThickness,doorGap));
      if(roomModule.drawers>0)errors.push(`${roomModule.name}: bölmeli modülde çekmeceler bölüm bazında tanımlanmalı; bu aktarımda çekmece üretimi desteklenmiyor.`);
      errors.push(...model.errors.map(e=>`${roomModule.name}: ${e}`));
      parts.push(...model.parts.map(p=>({moduleId:roomModule.id,moduleName:roomModule.name,name:p.name,qty:p.qty,w:p.w,h:p.h,t:p.t,material:p.material,edge:p.material!=='panel'?'Yok':p.name.toLocaleLowerCase('tr').includes('kapak')?'4 kenar 1 mm':['Yan panel','Dikey bölme'].includes(p.name)?'Ön boy 1 mm':'Ön 1 mm'})));
      hingeQty+=model.hingeQty;shelfPins+=model.shelfPins;confirmats+=model.confirmats;legQty+=model.legQty;aluminumProfileMeters+=model.aluminumProfileMeters;glassAreaM2+=model.glassAreaM2;
      continue;
    }
    const dimensions = roomDimensions(
      roomModule,
      thickness,
      backThickness,
      doorGap,
    );
    const { inner } = dimensions;
    if (dimensions.external && roomModule.doors === 0 && roomModule.shelves > 0)
      errors.push(
        `${roomModule.name}: tam çekmeceli modülde raflar kaldırılmalı.`,
      );
    if (
      ![
        roomModule.w,
        roomModule.h,
        roomModule.d,
        dimensions.supportHeight,
        thickness,
        backThickness,
        doorGap,
      ].every(Number.isFinite) ||
      dimensions.supportHeight < 0 ||
      (roomModule.baseType &&
        roomModule.baseType !== "none" &&
        dimensions.supportHeight <= 0) ||
      roomModule.w <= 2 * thickness ||
      dimensions.bodyHeight <= 2 * thickness ||
      roomModule.d <= 2 * thickness ||
      thickness <= 0 ||
      backThickness <= 0 ||
      doorGap < 0
    ) {
      errors.push(`${roomModule.name}: üretime uygun olmayan ölçü.`);
      continue;
    }
    const add = (
      name: string,
      qty: number,
      w: number,
      h: number,
      t: number,
      edge: string,
    ) =>
      parts.push({
        moduleId: roomModule.id,
        moduleName: roomModule.name,
        name,
        qty,
        w,
        h,
        t,
        edge,
      });
    if (roomModule.baseType === "legs") {
      const count = roomModule.legCount ?? 4;
      if (!Number.isInteger(count) || count < 4 || count > 12) {
        errors.push(`${roomModule.name}: ayak sayısı 4–12 arasında olmalı.`);
        continue;
      }
      legQty += count;
    }
    if (roomModule.baseType === "plinth") {
      add(
        "Baza ön / arka",
        2,
        roomModule.w,
        dimensions.supportHeight,
        thickness,
        "Ön 1 mm",
      );
      add(
        "Baza yan",
        2,
        roomModule.d - 2 * thickness,
        dimensions.supportHeight,
        thickness,
        "Ön 1 mm",
      );
      confirmats += 8;
    }
    add(
      "Sol / sağ yan",
      2,
      dimensions.bodyHeight,
      roomModule.d,
      thickness,
      "Ön 1 mm",
    );
    add("Alt tabla", 1, inner, roomModule.d, thickness, "Ön 1 mm");
    add("Üst tabla", 1, inner, roomModule.d, thickness, "Ön 1 mm");
    if (roomModule.shelves)
      add(
        "Ara raf",
        roomModule.shelves,
        inner,
        dimensions.shelfDepth,
        thickness,
        "Ön 1 mm",
      );
    add(
      "Arkalık",
      1,
      dimensions.backHeight,
      dimensions.backWidth,
      backThickness,
      "Yok",
    );
    if (roomModule.doors) {
      const doorW =
        (roomModule.w - doorGap * (roomModule.doors + 1)) / roomModule.doors;
      const doorH = dimensions.doorHeight;
      if (doorH <= 0 || doorW <= 0) {
        errors.push(`${roomModule.name}: kapak için yeterli alan yok.`);
        continue;
      }
      add("Kapak", roomModule.doors, doorH, doorW, thickness, "4 kenar 1 mm");
      hingeQty += roomModule.doors * hingesPerDoor(doorH);
    }
    if (roomModule.drawers) {
      const {
        drawerFrontHeight,
        drawerFrontWidth,
        drawerBoxWidth,
        drawerDepth,
        drawerBoxHeight,
      } = dimensions;
      if (
        drawerBoxHeight <= 0 ||
        drawerBoxWidth <= 2 * thickness ||
        drawerDepth <= 2 * thickness
      ) {
        errors.push(
          `${roomModule.name}: çekmece kutusu için yeterli alan yok.`,
        );
        continue;
      }
      add(
        "Çekmece klapası",
        roomModule.drawers,
        drawerFrontHeight,
        drawerFrontWidth,
        thickness,
        "4 kenar 1 mm",
      );
      add(
        "Çekmece yanı",
        roomModule.drawers * 2,
        drawerDepth,
        drawerBoxHeight,
        thickness,
        "Yok",
      );
      add(
        "Çekmece ön / arka",
        roomModule.drawers * 2,
        drawerBoxWidth - 2 * thickness,
        drawerBoxHeight,
        thickness,
        "Yok",
      );
      add(
        "Çekmece tabanı",
        roomModule.drawers,
        drawerBoxWidth,
        drawerDepth,
        0.8,
        "Yok",
      );
    }
    shelfPins += roomModule.shelves * 4;
    confirmats += 8;
  }
  return { parts, hingeQty, shelfPins, confirmats, legQty, aluminumProfileMeters,glassAreaM2,errors };
}
