export type CabinetDoor = "hinged" | "sliding" | "glass" | "open";

export type CabinetDrawerGroup = { id: number; qty: number; section: number; level: number };

export type CabinetManufacturingInput = {
  door: CabinetDoor;
  w: number;
  h: number;
  d: number;
  t: number;
  shelves: number;
  dividers: number;
  doorCount: number;
  slideOverlap: number;
  trackDrop: number;
  trackCount: number;
  drawerGap: number;
  drawerLength: number;
  drawerRailName: string;
  drawerGroups: CabinetDrawerGroup[];
};

export type CabinetPart = { id: string; name: string; qty: number; w: number; h: number; t: number; note?: string };
export type CabinetManufacturing = {
  sections: number;
  sectionWidth: number;
  drawers: number;
  hingeQty: number;
  shelfPins: number;
  confirmats: number;
  parts: CabinetPart[];
  errors: string[];
};

export function hingesPerDoor(height: number) {
  if (height <= 100) return 2;
  if (height <= 160) return 3;
  if (height <= 200) return 4;
  if (height <= 240) return 5;
  if (height <= 280) return 6;
  return 7;
}

/** Canonical production compiler used by the 3D design's manufacturing outputs. */
export function compileCabinetManufacturing(input: CabinetManufacturingInput): CabinetManufacturing {
  const sections = input.dividers + 1;
  const sectionWidth = (input.w - 2 * input.t - input.dividers * input.t) / sections;
  const drawers = input.drawerGroups.reduce((total, group) => total + group.qty, 0);
  const errors: string[] = [];
  if (sectionWidth <= input.drawerGap * 2 + 2 * input.t || input.h <= 2 * input.t || input.d <= 5) errors.push("Gövde veya bölüm ölçüleri üretime uygun değil.");
  if (drawers && input.drawerLength > input.d - 5) errors.push("Seçilen çekmece rayı dolap derinliğine sığmıyor.");

  const parts: CabinetPart[] = [
    { id: "side", name: "Yan panel", qty: 2, w: input.d, h: input.h, t: input.t },
    { id: "top-bottom", name: "Alt / üst", qty: 2, w: input.w - 2 * input.t, h: input.d, t: input.t },
  ];
  if (input.dividers) parts.push({ id: "divider", name: "Dikey bölme", qty: input.dividers, w: input.d, h: input.h - 2 * input.t, t: input.t });
  if (input.shelves) parts.push({ id: "shelf", name: "Ayarlı raf", qty: input.shelves * sections, w: sectionWidth, h: input.d, t: input.t });

  let hingeQty = 0;
  if (input.door !== "open") {
    const qty = input.door === "sliding" ? Math.max(2, input.doorCount) : Math.max(1, input.doorCount);
    const doorW = input.door === "sliding" ? (input.w + input.slideOverlap * (qty - 1)) / qty : (input.w - 0.3 * (qty + 1)) / qty;
    const doorH = input.door === "sliding" ? input.h - input.trackDrop : input.h - 0.6;
    parts.push({ id: "door", name: input.door === "glass" ? "Cam kapak" : "Kapak", qty, w: doorW, h: doorH, t: input.door === "glass" ? 0.6 : input.t });
    if (input.door === "sliding") {
      parts.push({ id: "track", name: input.trackCount === 1 ? "Üst askı rayı" : "Üst / alt ray", qty: input.trackCount, w: input.w, h: 0, t: 0 });
    } else {
      hingeQty = qty * hingesPerDoor(doorH);
    }
  }
  if (drawers) {
    const outer = sectionWidth - input.drawerGap * 2;
    const sideLength = Math.min(input.drawerLength, input.d - 5);
    parts.push(
      { id: "drawer-front", name: "Çekmece klapası", qty: drawers, w: sectionWidth - 0.4, h: 18, t: input.t },
      { id: "drawer-side", name: "Çekmece yanı", qty: drawers * 2, w: sideLength, h: 14, t: input.t },
      { id: "drawer-rail", name: "Çekmece ön / arka kayıt", qty: drawers * 2, w: outer - 2 * input.t, h: 14, t: input.t },
      { id: "drawer-bottom", name: "Çekmece tabanı", qty: drawers, w: outer, h: sideLength, t: 0.8 },
      { id: "drawer-runner", name: `${input.drawerRailName} (${input.drawerLength} cm)`, qty: drawers, w: input.drawerLength, h: 0, t: 0 },
    );
  }
  parts.push({ id: "back", name: "Arkalık", qty: 1, w: input.w, h: input.h, t: 0.8 });

  return { sections, sectionWidth, drawers, hingeQty, shelfPins: input.shelves * sections * 4, confirmats: 8 + input.dividers * 4, parts, errors };
}
