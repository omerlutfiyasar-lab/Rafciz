export type CabinetDoor = "hinged" | "sliding" | "glass" | "open";
export type CabinetDrawerGroup = {
  id: number;
  qty: number;
  section: number;
  level: number;
  front?: "internal" | "external";
  frontWidthMode?: "door" | "opening" | "custom";
  frontWidth?: number;
  frontHeight?: number;
};
export type CabinetManufacturingInput = {
  doorGap?:number;
  door: CabinetDoor;
  w: number;
  h: number;
  d: number;
  t: number;
  shelves: number;
  shelfLevels?: number[];
  dividers: number;
  doorCount: number;
  slideOverlap: number;
  trackDrop: number;
  trackCount: number;
  drawerGap: number;
  drawerSideHeight?: number;
  drawerInnerHeightOffset?: number;
  drawerLength: number;
  drawerRailName: string;
  drawerGroups: CabinetDrawerGroup[];
  baseType?: "none" | "plinth" | "legs";
  baseHeight?: number;
  legCount?: number;
  backThickness?: number;
  doorLeafMaterial?: "panel18" | "aluminumGlass";
  frameFace?: number;
  frameDepth?: number;
  glassInset?: number;
  glassThickness?: number;
};
export type CabinetPart = {
  id: string;
  name: string;
  qty: number;
  w: number;
  h: number;
  t: number;
  note?: string;
  material: "panel" | "back" | "aluminum" | "glass" | "hardware";
};
export type CabinetManufacturing = {
  sections: number;
  sectionWidth: number;
  bodyHeight: number;
  supportHeight: number;
  drawers: number;
  hingeQty: number;
  shelfPins: number;
  confirmats: number;
  legQty: number;
  aluminumProfileMeters: number;
  glassAreaM2: number;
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

/** Door cuts and closed positions share the same centimetre geometry. */
export function cabinetDoorLayout(input: Pick<CabinetManufacturingInput,"w"|"door"|"doorCount"|"slideOverlap"|"trackDrop"|"drawerGroups"|"dividers"|"doorGap">, bodyHeight:number) {
  if(input.door === "open") return [];
  const sliding=input.door === "sliding",qty=Math.max(sliding?2:1,input.doorCount),gap=input.doorGap??.3,sections=input.dividers+1;
  const width=sliding?(input.w+input.slideOverlap*(qty-1))/qty:(input.w-gap*(qty+1))/qty;
  return Array.from({length:qty},(_,i)=>{
    const section=Math.min(sections,Math.floor((i+.5)/qty*sections)+1);
    const drawer=input.drawerGroups.find(g=>g.front==="external"&&g.section===section);
    const reserved=drawer?drawer.qty*(drawer.frontHeight??18)+(drawer.qty+1)*gap:0;
    const height=bodyHeight-reserved-(sliding?input.trackDrop:2*gap);
    return {width,height,x:-input.w/2+(sliding?i*(width-input.slideOverlap):gap+i*(width+gap))+width/2,
      bottom:reserved+(sliding?input.trackDrop/2:gap)};
  });
}

/** Total cabinet height includes the selected plinth or legs. */
export function compileCabinetManufacturing(
  input: CabinetManufacturingInput,
): CabinetManufacturing {
  const supportHeight =
      input.baseType && input.baseType !== "none"
        ? (input.baseHeight ?? 10)
        : 0,
    bodyHeight = input.h - supportHeight;
  const backThickness = input.backThickness ?? 0.4,
    doorLeafMaterial = input.doorLeafMaterial ?? "panel18",
    frameFace = input.frameFace ?? 4.5,
    frameDepth = input.frameDepth ?? 2,
    glassInset = input.glassInset ?? 3.5,
    glassThickness = input.glassThickness ?? 0.4,
    drawerSideHeight = input.drawerSideHeight ?? 14,
    drawerInnerHeightOffset = input.drawerInnerHeightOffset ?? 2,
    drawerInnerHeight = drawerSideHeight - drawerInnerHeightOffset,
    backPanel = backPanelDimensions(
      bodyHeight,
      input.w,
      input.t,
      backThickness,
    );
  const sections = input.dividers + 1,
    sectionWidth =
      (input.w - 2 * input.t - input.dividers * input.t) / sections;
  const drawers = input.drawerGroups.reduce(
      (total, group) => total + group.qty,
      0,
    ),
    external = input.drawerGroups.filter((g) => g.front === "external");
  const externalReservedHeight = (group: CabinetDrawerGroup) =>
    group.qty * (group.frontHeight ?? 18) + (group.qty + 1) * 0.3;
  const errors: string[] = [],
    parts: CabinetPart[] = [];
  if (
    ![
      input.w,
      input.h,
      input.d,
      input.t,
      supportHeight,
      bodyHeight,
      backThickness,
      backPanel.w,
      backPanel.h,
    ].every(Number.isFinite) ||
    sectionWidth <= input.drawerGap * 2 + 2 * input.t ||
    bodyHeight <= 2 * input.t ||
    input.d <= 5 ||
    backThickness <= 0 ||
    backPanel.w <= 0 ||
    backPanel.h <= 0
  )
    errors.push("Gövde, arkalık veya bölüm ölçüleri üretime uygun değil.");
  if (drawers && input.drawerLength > input.d - 5)
    errors.push("Seçilen çekmece rayı dolap derinliğine sığmıyor.");
  if (input.baseType && input.baseType !== "none" && supportHeight <= 0)
    errors.push("Baza veya ayak yüksekliği geçersiz.");
  if (external.length && input.door === "sliding")
    errors.push(
      "Dış çekmece sürgülü kapakla çakışır; menteşeli, cam veya kapaksız sistem seçin.",
    );
  if (new Set(external.map((g) => g.section)).size !== external.length)
    errors.push("Aynı bölümde yalnız bir dış çekmece grubu kullanılabilir.");
  if (
    external.some(
      (g) => externalReservedHeight(g) + 2 * input.t >= bodyHeight,
    )
  )
    errors.push("Dış çekmeceler kapak için yeterli alan bırakmıyor.");
  if (
    ![drawerSideHeight, drawerInnerHeightOffset, drawerInnerHeight].every(
      Number.isFinite,
    ) ||
    drawerSideHeight <= 0 ||
    drawerInnerHeight <= 0
  )
    errors.push("Çekmece yan veya iç kayıt yüksekliği geçersiz.");
  // The same physical layout validation is used by the editor and pricing API.
  const levels = input.shelfLevels ?? Array.from({length: input.shelves}, (_, i) => (i + 1) * 100 / (input.shelves + 1));
  if (levels.length !== input.shelves || levels.some(level => !Number.isFinite(level) || level < 0 || level > 100))
    errors.push("Raf konumları geçersiz.");
  const shelfCenters = levels.map(level => input.t + (bodyHeight - 2 * input.t) * level / 100);
  if (shelfCenters.some(y => y - input.t / 2 < input.t || y + input.t / 2 > bodyHeight - input.t))
    errors.push("Bir raf gövde paneliyle çakışıyor.");
  if (shelfCenters.some((y, i) => shelfCenters.slice(i + 1).some(other => Math.abs(y - other) < input.t)))
    errors.push("İki raf üst üste geliyor.");
  const intervals = input.drawerGroups.map(group => {
    const frontHeight = group.front === "external" ? (group.frontHeight ?? 18) : 18;
    const bottom = group.front === "external" ? .3 : input.t + (bodyHeight - 2 * input.t) * group.level / 100;
    const frontTop = bottom + group.qty * (frontHeight + .3) - .3;
    const boxTop = Math.max(input.t, bottom + (group.qty - 1) * (frontHeight + .3) + input.t) + .8 + drawerSideHeight;
    return {section: group.section, bottom, top: Math.max(frontTop, boxTop)};
  });
  for (const group of input.drawerGroups) {
    if (!Number.isInteger(group.section) || group.section < 1 || group.section > sections ||
        !Number.isInteger(group.qty) || group.qty < 1 || !Number.isFinite(group.level) || group.level < 0 || group.level > 100)
      errors.push("Çekmece bölümü, sayısı veya konumu geçersiz.");
    const height = group.front === "external" ? (group.frontHeight ?? 18) : 18;
    if (drawerSideHeight + .8 > height + .3)
      errors.push("Çekmece kutusu yüksekliği çekmeceler arası mesafeye sığmıyor.");
  }
  for (const interval of intervals) {
    if (interval.top > bodyHeight - input.t) errors.push("Bir çekmece grubu üst paneli aşıyor.");
    if (shelfCenters.some(y => y + input.t / 2 > interval.bottom && y - input.t / 2 < interval.top))
      errors.push("Raf ve çekmece çakışıyor; yüksekliği değiştirin.");
  }
  if (intervals.some((group, i) => intervals.slice(i + 1).some(other => group.section === other.section && group.bottom < other.top && other.bottom < group.top)))
    errors.push("Aynı bölümde çekmece grupları üst üste geliyor.");
  const framedDoor = input.door === "glass" || (input.door === "sliding" && doorLeafMaterial === "aluminumGlass");
  if (framedDoor && (![frameFace, frameDepth, glassInset, glassThickness].every(Number.isFinite) || frameFace <= 0 || frameDepth <= 0 || glassInset <= 0 || glassThickness <= 0))
    errors.push("Alüminyum profil veya cam ölçü ayarları geçersiz.");
  const add = (
    id: string,
    name: string,
    qty: number,
    w: number,
    h: number,
    t: number,
    note?: string,
    material: CabinetPart["material"] = "panel",
  ) => parts.push({ id, name, qty, w, h, t, note, material });
  add("side", "Yan panel", 2, input.d, bodyHeight, input.t);
  add("top-bottom", "Alt / üst", 2, input.w - 2 * input.t, input.d, input.t);
  if (input.dividers)
    add(
      "divider",
      "Dikey bölme",
      input.dividers,
      input.d - backDepthDeduction(backThickness),
      bodyHeight - 2 * input.t,
      input.t,
    );
  if (input.shelves)
    add(
      "shelf",
      "Ayarlı raf",
      input.shelves * sections,
      sectionWidth,
      input.d - backDepthDeduction(backThickness),
      input.t,
    );
  let legQty = 0,
    confirmats = 8 + input.dividers * 4;
  if (input.baseType === "plinth") {
    add("plinth-front", "Baza ön / arka", 2, input.w, supportHeight, input.t);
    add(
      "plinth-side",
      "Baza yan",
      2,
      input.d - 2 * input.t,
      supportHeight,
      input.t,
    );
    confirmats += 8;
  } else if (input.baseType === "legs") {
    legQty = input.legCount ?? 4;
    if (!Number.isInteger(legQty) || legQty < 4 || legQty > 12)
      errors.push("Ayak sayısı 4–12 arasında olmalı.");
  }
  let hingeQty = 0;
  let aluminumProfileMeters = 0,
    glassAreaM2 = 0;
  const addDoorAssembly = (id: string, qty: number, doorW: number, doorH: number, note?: string) => {
    if (!framedDoor) {
      add(id, input.door === "sliding" ? "18 mm levha sürgü kapak" : "Levha kapak", qty, doorW, doorH, input.door === "sliding" ? 1.8 : input.t, note, "panel");
      return;
    }
    const glassW = doorW - 2 * glassInset,
      glassH = doorH - 2 * glassInset;
    if (glassW <= 0 || glassH <= 0) {
      errors.push("Profil payları cam için yeterli net ölçü bırakmıyor.");
      return;
    }
    add(`${id}-profile-v`, "Alüminyum dikey profil", qty * 2, frameFace, doorH, frameDepth, "45° gönye kesim", "aluminum");
    add(`${id}-profile-h`, "Alüminyum yatay profil", qty * 2, doorW, frameFace, frameDepth, "45° gönye kesim", "aluminum");
    add(`${id}-glass`, "Kapak camı", qty, glassW, glassH, glassThickness, `${glassThickness * 10} mm cam · profil föyü payıyla`, "glass");
    aluminumProfileMeters += (qty * 2 * (doorW + doorH)) / 100;
    glassAreaM2 += (qty * glassW * glassH) / 10000;
  };
  if (input.door !== "open") {
    const leaves=cabinetDoorLayout(input,bodyHeight);
    const heights=new Map<number,number>();
    for(const leaf of leaves){
      const height=Math.round(leaf.height*100)/100;
      heights.set(height,(heights.get(height)??0)+1);
      if(input.door!=="sliding")hingeQty+=hingesPerDoor(leaf.height);
    }
    let index=0;
    for(const [height,count] of heights)
      addDoorAssembly(external.length?`door-${++index}`:"door",count,leaves[0].width,height,external.length?"Dış çekmeceye göre kısaltıldı":undefined);
    if (input.door === "sliding")
      add(
        "track",
        input.trackCount === 1 ? "Üst askı rayı" : "Üst / alt ray",
        input.trackCount,
        input.w,
        0,
        0,
        undefined,
        "hardware",
      );
  }
  for (const group of input.drawerGroups) {
    const outer = sectionWidth - input.drawerGap * 2,
      sideLength = Math.min(input.drawerLength, input.d - 5),
      front = group.front === "external",
      sectionDoorWidth =
        (input.w - 0.3 * (sections + 1)) / Math.max(1, sections),
      frontWidth =
        group.frontWidthMode === "custom" && group.frontWidth
          ? group.frontWidth
          : group.frontWidthMode === "opening"
            ? sectionWidth - 0.4
            : sectionDoorWidth,
      frontHeight = group.frontHeight ?? 18;
    add(
      `drawer-front-${group.id}`,
      front ? "Dış çekmece klapası" : "İç çekmece klapası",
      group.qty,
      front ? frontWidth : sectionWidth - 0.4,
      front ? frontHeight : 18,
      input.t,
      front
        ? `${group.frontWidthMode === "custom" ? "Özel ölçü" : group.frontWidthMode === "opening" ? "İç açıklığa göre" : "Kapak hizasına göre"} · kapakla aynı ön düzlem`
        : "Kapak arkasında",
      "panel",
    );
    add(
      `drawer-side-${group.id}`,
      "Çekmece yanı",
      group.qty * 2,
      sideLength,
      drawerSideHeight,
      input.t,
      `İç kayıttan ${drawerInnerHeightOffset} cm yüksek`,
    );
    add(
      `drawer-rail-${group.id}`,
      "Çekmece iç ön / arka kayıt",
      group.qty * 2,
      outer - 2 * input.t,
      drawerInnerHeight,
      input.t,
      `İç açıklık ${sectionWidth.toFixed(1)} - ray ${(
        input.drawerGap * 2
      ).toFixed(1)} - yanlar ${(input.t * 2).toFixed(1)}`,
    );
    add(
      `drawer-bottom-${group.id}`,
      "Çekmece tabanı",
      group.qty,
      outer,
      sideLength,
      0.8,
      `Kutu dış ölçüsü ${outer.toFixed(1)} × ${sideLength.toFixed(1)} cm`,
      "back",
    );
    add(
      `drawer-runner-${group.id}`,
      `${input.drawerRailName} (${input.drawerLength} cm)`,
      group.qty,
      input.drawerLength,
      0,
      0,
      undefined,
      "hardware",
    );
  }
  add(
    "back",
    "Arkalık",
    1,
    backPanel.w,
    backPanel.h,
    backThickness,
    backPanel.note,
    "back",
  );
  return {
    sections,
    sectionWidth,
    bodyHeight,
    supportHeight,
    drawers,
    hingeQty,
    shelfPins: input.shelves * sections * 4,
    confirmats,
    legQty,
    aluminumProfileMeters,
    glassAreaM2,
    parts,
    errors,
  };
}
import { backPanelDimensions, backDepthDeduction } from "./back-panel";
