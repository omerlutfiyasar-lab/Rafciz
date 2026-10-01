"use client";
import { Component, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Download,
  DoorOpen,
  Layers3,
  Maximize2,
  Minus,
  Minimize2,
  Plus,
  Sparkles,
} from "lucide-react";
import DesignStorage from "../components/design-storage";
import {downloadPng} from "../lib/render-export";
import { type CabinetDesign } from "../lib/design-schema";
import { compileCabinetManufacturing } from "../lib/manufacturing/cabinet";
import { packPanels } from "./panel-pack";
import ThreeCabinet, {type CabinetRenderHandle} from "./three-cabinet";
type Type = "wardrobe" | "store" | "base" | "wall";
type Door = "hinged" | "sliding" | "glass" | "open";
type Slide = "bottom" | "aluminum" | "top" | "custom";
type DrawerRail = "white" | "telescopic" | "samet" | "blum" | "custom";
type SheetChoice = "auto" | "210x280" | "366x183";
type DoorLeafMaterial = "panel18" | "aluminumGlass";
type PartMaterial = "panel" | "back" | "aluminum" | "glass" | "hardware";
type P = { name: string; qty: number; w: number; h: number; t: number; note?: string; material: PartMaterial };
type DrawerGroup = {
  id: number;
  qty: number;
  section: number;
  level: number;
  front?: "internal" | "external";
  frontWidthMode?: "door" | "opening" | "custom";
  frontWidth?: number;
  frontHeight?: number;
};
type Estimate = {
  configured: boolean;
  price: number;
  cost: number;
  breakdown: { name: string; amount: number }[];
  quantities?: {
    hingeQty: number;
    shelfPins: number;
    confirmats: number;
    handleQty: number;
    drawers: number;
    legQty?: number;
    aluminumProfileMeters?: number;
    glassAreaM2?: number;
  };
};
const defaults: Record<Type, [number, number, number]> = {
  wardrobe: [180, 240, 60],
  store: [120, 220, 45],
  base: [80, 85, 58],
  wall: [80, 72, 35],
};
const slidePresets: Record<
  Exclude<Slide, "custom">,
  { name: string; drop: number; overlap: number; tracks: number }
> = {
  bottom: { name: "Alt taşıyıcılı çift ray", drop: 4, overlap: 3, tracks: 2 },
  aluminum: {
    name: "Alüminyum çerçeveli ray",
    drop: 4.5,
    overlap: 3.5,
    tracks: 2,
  },
  top: { name: "Üstten askılı ray", drop: 5.5, overlap: 2.5, tracks: 1 },
};
const drawerPresets: Record<
  Exclude<DrawerRail, "custom">,
  { name: string; gap: number; cost: number }
> = {
  white: { name: "Tek açılım beyaz ray", gap: 1.25, cost: 180 },
  telescopic: { name: "Teleskopik bilyalı ray", gap: 1.27, cost: 450 },
  samet: { name: "Samet frenli gizli ray", gap: 0.5, cost: 1250 },
  blum: { name: "Blum frenli gizli ray", gap: 2.1, cost: 2200 },
};
const tones = [
  { code: "D129", name: "Lake Beyaz", color: "#eeeae1" },
  { code: "D143", name: "Antrasit", color: "#42454a" },
  { code: "D107", name: "Siyah", color: "#181818" },
  { code: "D218", name: "Kaşmir", color: "#b8aa99" },
  { code: "D216", name: "Latte", color: "#aa8b70" },
  { code: "D260", name: "Tarçın", color: "#a65f43" },
  { code: "D259", name: "Kül Yeşil", color: "#7b8376" },
  { code: "A402", name: "Naturel Meşe", color: "#bd8c57" },
  { code: "A414", name: "Antrasit Meşe", color: "#534a43" },
  { code: "A378", name: "Anadolu Ceviz", color: "#7b4a2e" },
  { code: "A842", name: "Light Sonoma", color: "#d4b98c" },
  { code: "A316", name: "Wenge", color: "#3c2a23" },
];
type CabinetPreset = {
  id: string; name: string; detail: string; type: Type; door: Door;
  w: number; h: number; d: number; shelves: number; dividers: number;
  doorCount: number; hanger: boolean; tone: string;
  baseType: "none" | "plinth" | "legs"; baseHeight: number;
  drawerGroups: DrawerGroup[];
};
const cabinetPresets: CabinetPreset[] = [
  { id: "compact", name: "2 kapak gardırop", detail: "100 × 210 × 55", type: "wardrobe", door: "hinged", w: 100, h: 210, d: 55, shelves: 4, dividers: 0, doorCount: 2, hanger: true, tone: "#eeeae1", baseType: "plinth", baseHeight: 8, drawerGroups: [] },
  { id: "family", name: "4 kapak gardırop", detail: "200 × 240 × 60", type: "wardrobe", door: "hinged", w: 200, h: 240, d: 60, shelves: 4, dividers: 1, doorCount: 4, hanger: true, tone: "#b8aa99", baseType: "plinth", baseHeight: 10, drawerGroups: [{ id: 1, qty: 3, section: 2, level: 4, front: "internal" }] },
  { id: "sliding", name: "Sürgülü gardırop", detail: "240 × 240 × 65", type: "wardrobe", door: "sliding", w: 240, h: 240, d: 65, shelves: 4, dividers: 2, doorCount: 3, hanger: true, tone: "#d4b98c", baseType: "plinth", baseHeight: 10, drawerGroups: [] },
  { id: "kitchen-base", name: "Mutfak alt dolabı", detail: "80 × 85 × 58", type: "base", door: "hinged", w: 80, h: 85, d: 58, shelves: 1, dividers: 0, doorCount: 2, hanger: false, tone: "#eeeae1", baseType: "legs", baseHeight: 10, drawerGroups: [{ id: 1, qty: 2, section: 1, level: 0, front: "external" }] },
  { id: "kitchen-wall", name: "Mutfak üst dolabı", detail: "80 × 72 × 35", type: "wall", door: "hinged", w: 80, h: 72, d: 35, shelves: 2, dividers: 0, doorCount: 2, hanger: false, tone: "#eeeae1", baseType: "none", baseHeight: 10, drawerGroups: [] },
  { id: "display", name: "Camlı teşhir dolabı", detail: "120 × 220 × 45", type: "store", door: "glass", w: 120, h: 220, d: 45, shelves: 5, dividers: 1, doorCount: 2, hanger: false, tone: "#42454a", baseType: "plinth", baseHeight: 8, drawerGroups: [] },
];
export default function CabinetDesigner({ onBack }: { onBack: () => void }) {
  const [leftPanel, setLeftPanel] = useState(false), [rightPanel, setRightPanel] = useState(false), [topPanel, setTopPanel] = useState(false);
  const [type, setType] = useState<Type>("wardrobe"),
    [door, setDoor] = useState<Door>("hinged"),
    [w, setW] = useState(180),
    [h, setH] = useState(240),
    [d, setD] = useState(60),
    [t, setT] = useState(1.8),
    [backThickness, setBackThickness] = useState<0.4 | 0.8 | 1.8>(0.4),
    [shelves, setShelves] = useState(4),
    [dividers, setDividers] = useState(1),
    [doorCount, setDoorCount] = useState(2),
    [hanger, setHanger] = useState(true),
    [doorsOpen, setDoorsOpen] = useState(false),
    [tone, setTone] = useState("#8a4d27"),
    [glassTone, setGlassTone] = useState("#aed9e8"),
    [doorLeafMaterial, setDoorLeafMaterial] =
      useState<DoorLeafMaterial>("panel18"),
    [frameFace, setFrameFace] = useState(4.5),
    [frameDepth, setFrameDepth] = useState(2),
    [glassInset, setGlassInset] = useState(3.5),
    [glassThickness, setGlassThickness] = useState(0.4),
    [doorGap] = useState(0.3),
    [slideSystem, setSlideSystem] = useState<Slide>("bottom"),
    [slideOverlap, setSlideOverlap] = useState(3),
    [trackDrop, setTrackDrop] = useState(4),
    [trackCount, setTrackCount] = useState(2),
    [drawerRail, setDrawerRail] = useState<DrawerRail>("white"),
    [drawerGap, setDrawerGap] = useState(1.25),
    [drawerSideHeight, setDrawerSideHeight] = useState(14),
    [drawerInnerHeightOffset, setDrawerInnerHeightOffset] = useState(2),
    [drawerCost, setDrawerCost] = useState(180),
    [drawerLength, setDrawerLength] = useState(50),
    [baseType, setBaseType] = useState<"none" | "plinth" | "legs">("none"),
    [baseHeight, setBaseHeight] = useState(10),
    [legCount, setLegCount] = useState(4),
    [sheet, setSheet] = useState<SheetChoice>("auto"),
    [activePreset, setActivePreset] = useState(""),
    [mobileFit, setMobileFit] = useState(false);
  const [renderBusy,setRenderBusy]=useState(false),[renderError,setRenderError]=useState("");
  const renderRef=useRef<CabinetRenderHandle>(null);
  const saveRender=async()=>{if(renderBusy)return;setRenderBusy(true);setRenderError("");try{const blob=await renderRef.current?.capture();if(!blob)throw Error("3D görünüm henüz hazır değil.");downloadPng(blob,"Furnecto-dolap-3D.png")}catch(error){setRenderError(error instanceof Error?error.message:"Görsel oluşturulamadı.")}finally{setRenderBusy(false)}};
  const [shelfLevels, setShelfLevels] = useState([20, 40, 60, 80]),
    [drawerGroups, setDrawerGroups] = useState<DrawerGroup[]>([
      { id: 1, qty: 2, section: 1, level: 2 },
    ]),
    [estimate, setEstimate] = useState<Estimate | null>(null);
  const modelRef = useRef<HTMLDivElement>(null),
    activeDrag = useRef<{
      kind: "shelf" | "drawer";
      index?: number;
      id?: number;
    } | null>(null),
    nextDrawerId = useRef(2);
  if (shelfLevels.length !== shelves)
    setShelfLevels((old) =>
      Array.from(
        { length: shelves },
        (_, i) => old[i] ?? Math.round(((i + 1) * 100) / (shelves + 1)),
      ),
    );
  const design: CabinetDesign = {
    type,
    door,
    w,
    h,
    d,
    t,
    backThickness,
    shelves,
    dividers,
    doorCount,
    hanger,
    doorsOpen,
    tone,
    glassTone,
    doorLeafMaterial,
    frameFace,
    frameDepth,
    glassInset,
    glassThickness,
    slideSystem,
    slideOverlap,
    trackDrop,
    trackCount,
    drawerRail,
    drawerGap,
    drawerSideHeight,
    drawerInnerHeightOffset,
    drawerCost,
    drawerLength,
    shelfLevels,
    drawerGroups,
    baseType,
    baseHeight,
    legCount,
    sheet,
  };
  const restoreDesign = (x: CabinetDesign) => {
    setType(x.type);
    setDoor(x.door);
    setW(x.w);
    setH(x.h);
    setD(x.d);
    setT(x.t);
    setBackThickness(x.backThickness ?? 0.4);
    setShelves(x.shelves);
    setDividers(x.dividers);
    setDoorCount(x.doorCount);
    setHanger(x.hanger);
    setDoorsOpen(x.doorsOpen);
    setTone(x.tone);
    setGlassTone(x.glassTone);
    setDoorLeafMaterial(x.doorLeafMaterial ?? (x.door === "glass" ? "aluminumGlass" : "panel18"));
    setFrameFace(x.frameFace ?? 4.5);
    setFrameDepth(x.frameDepth ?? 2);
    setGlassInset(x.glassInset ?? 3.5);
    setGlassThickness(x.glassThickness ?? 0.4);
    setSlideSystem(x.slideSystem);
    setSlideOverlap(x.slideOverlap);
    setTrackDrop(x.trackDrop);
    setTrackCount(x.trackCount);
    setDrawerRail(x.drawerRail);
    setDrawerGap(x.drawerGap);
    setDrawerSideHeight(x.drawerSideHeight ?? 14);
    setDrawerInnerHeightOffset(x.drawerInnerHeightOffset ?? 2);
    setDrawerCost(x.drawerCost);
    setDrawerLength(x.drawerLength);
    setShelfLevels(x.shelfLevels);
    setDrawerGroups(x.drawerGroups);
    setBaseType(x.baseType ?? "none");
    setBaseHeight(x.baseHeight ?? 10);
    setLegCount(x.legCount ?? 4);
    setSheet(x.sheet ?? "auto");
    setActivePreset("");
    nextDrawerId.current = Math.max(0, ...x.drawerGroups.map((g) => g.id)) + 1;
    activeDrag.current = null;
  };
  const chooseSlide = (v: Slide) => {
    setSlideSystem(v);
    if (v !== "custom") {
      const p = slidePresets[v];
      setSlideOverlap(p.overlap);
      setTrackDrop(p.drop);
      setTrackCount(p.tracks);
    }
  };
  const chooseDrawer = (v: DrawerRail) => {
    setDrawerRail(v);
    if (v !== "custom") {
      const p = drawerPresets[v];
      setDrawerGap(p.gap);
      setDrawerCost(p.cost);
    }
  };
  const changeType = (v: Type) => {
    setType(v);
    const q = defaults[v];
    setW(q[0]);
    setH(q[1]);
    setD(q[2]);
  };
  const applyPreset = (preset: CabinetPreset) => {
    setActivePreset(preset.id);
    setType(preset.type);
    setDoor(preset.door);
    setDoorLeafMaterial(preset.door === "glass" ? "aluminumGlass" : "panel18");
    setW(preset.w);
    setH(preset.h);
    setD(preset.d);
    setShelves(preset.shelves);
    setShelfLevels(Array.from({ length: preset.shelves }, (_, i) => Math.round(((i + 1) * 100) / (preset.shelves + 1))));
    setDividers(preset.dividers);
    setDoorCount(preset.doorCount);
    setHanger(preset.hanger);
    setTone(preset.tone);
    setBaseType(preset.baseType);
    setBaseHeight(preset.baseHeight);
    setDrawerGroups(preset.drawerGroups.map((group) => ({ ...group })));
    setDoorsOpen(false);
    nextDrawerId.current = Math.max(0, ...preset.drawerGroups.map((group) => group.id)) + 1;
  };
  const supportHeight = baseType === "none" ? 0 : baseHeight,
    T = t,
    W = w,
    H = h - supportHeight,
    D = d,
    sections = dividers + 1,
    inside = W - 2 * T - dividers * T,
    sectionW = inside / sections;
  const renderDrawerGroups=useMemo(()=>drawerGroups.map(group=>({...group,section:Math.min(group.section,sections)})),[drawerGroups,sections]);
  const drawerOuterWidth = sectionW - drawerGap * 2,
    drawerInnerRecordWidth = drawerOuterWidth - 2 * T,
    sectionDoorWidth = (W - doorGap * (sections + 1)) / sections,
    drawerInnerHeight = drawerSideHeight - drawerInnerHeightOffset;
  const framedDoor =
    door === "glass" ||
    (door === "sliding" && doorLeafMaterial === "aluminumGlass");
  const drawers = drawerGroups.reduce((sum, g) => sum + g.qty, 0);
  const updateDrawer = useCallback((id: number, change: Partial<DrawerGroup>) =>
    setDrawerGroups((gs) =>
      gs.map((g) => (g.id === id ? { ...g, ...change } : g)),
    ), []);
  const addDrawerGroup = () =>
    setDrawerGroups((gs) => [
      ...gs,
      {
        id: nextDrawerId.current++,
        qty: 1,
        section: Math.min(sections, gs.length + 1),
        level: 2,
        front: "internal",
        frontWidthMode: "door",
        frontHeight: 18,
      },
    ]);
  const dragAt = useCallback((clientX: number, clientY: number) => {
    const r = modelRef.current
        ?.querySelector(".cab-drag-layer")
        ?.getBoundingClientRect(),
      drag = activeDrag.current;
    if (!r || !drag) return;
    const level = 100 - ((clientY - r.top) / r.height) * 100;
    if (drag.kind === "shelf") {
      setShelfLevels((x) =>
        x.map((v, n) =>
          n === drag.index ? Math.round(Math.max(8, Math.min(92, level))) : v,
        ),
      );
    } else if (drag.id != null) {
      const group = drawerGroups.find((g) => g.id === drag.id);
      updateDrawer(drag.id, {
        ...(group?.front === "external"
          ? {}
          : { level: Math.round(Math.max(0, Math.min(82, level))) }),
        section: Math.max(
          1,
          Math.min(
            sections,
            Math.floor(((clientX - r.left) / r.width) * sections) + 1,
          ),
        ),
      });
    }
  }, [drawerGroups, sections, updateDrawer]);
  useEffect(() => {
    const move = (e: PointerEvent) => {
        if (!activeDrag.current) return;
        e.preventDefault();
        dragAt(e.clientX, e.clientY);
      },
      stop = () => {
        activeDrag.current = null;
      };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [dragAt]);
  const manufacturing = useMemo(
    () =>
      compileCabinetManufacturing({
        door,
        w,
        h,
        d,
        t,
        backThickness,
        shelves,
        shelfLevels,
        dividers,
        doorCount,
        slideOverlap,
        trackDrop,
        trackCount,
        drawerGap,
        drawerSideHeight,
        drawerInnerHeightOffset,
        drawerLength,
        drawerRailName: drawerRailName(drawerRail),
        drawerGroups,
        baseType,
        baseHeight,
        legCount,
        doorLeafMaterial,
        frameFace,
        frameDepth,
        glassInset,
        glassThickness,
      }),
    [
      d,
      dividers,
      door,
      doorCount,
      drawerGap,
      drawerSideHeight,
      drawerInnerHeightOffset,
      drawerGroups,
      drawerLength,
      drawerRail,
      h,
      shelves,
      shelfLevels,
      slideOverlap,
      t,
      backThickness,
      trackCount,
      trackDrop,
      w,
      baseType,
      baseHeight,
      legCount,
      doorLeafMaterial,
      frameFace,
      frameDepth,
      glassInset,
      glassThickness,
    ],
  );
  const parts: P[] = manufacturing.parts.map((part) => ({
    name: part.name,
    qty: part.qty,
    w: part.w,
    h: part.h,
    t: part.t,
    note: part.note,
    material: part.material,
  }));
  const planOptions = useMemo(() => {
    const bodyParts = manufacturing.parts
        .filter((part) => part.material === "panel" && part.w > 0 && part.h > 0)
        .map((part) => ({ name: part.name, qty: part.qty, w: part.w, h: part.h, grain: true })),
      thinParts = manufacturing.parts
        .filter((part) => part.material === "back" && part.w > 0 && part.h > 0)
        .map((part) => ({ name: part.name, qty: part.qty, w: part.w, h: part.h, grain: false }));
    return ([
      { key: "210x280" as const, w: 210, h: 280 },
      { key: "366x183" as const, w: 366, h: 183 },
    ]).map((option) => {
      const body = packPanels(bodyParts, option.w, option.h, 0.4, 1),
        back = packPanels(thinParts, option.w, option.h, 0.4, 1),
        total = body.total + back.total,
        used = body.used + back.used;
      return { ...option, body, back, backW:option.w, backH:option.h, total, used, waste: total ? ((total - used) / total) * 100 : 0 };
    });
  }, [manufacturing]);
  const selectedPlan = sheet === "auto" ? (()=>{
    const bodyChoice=[...planOptions].sort((a,b)=>a.body.impossible-b.body.impossible||a.body.total-b.body.total||a.body.count-b.body.count)[0];
    const backChoice=[...planOptions].sort((a,b)=>a.back.impossible-b.back.impossible||a.back.total-b.back.total||a.back.count-b.back.count)[0];
    const body=bodyChoice.body,back=backChoice.back,total=body.total+back.total,used=body.used+back.used;
    return {...bodyChoice,body,back,backW:backChoice.w,backH:backChoice.h,total,used,waste:total?(total-used)/total*100:0};
  })() : planOptions.find((option) => option.key === sheet)!;
  const sheetW = selectedPlan.w,
    sheetH = selectedPlan.h,
    backSheetW=selectedPlan.backW,
    backSheetH=selectedPlan.backH,
    bodyPlan = selectedPlan.body,
    backPlan = selectedPlan.back,
    planWaste = selectedPlan.waste;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetch("/api/pricing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          source: "cabinet", kind: type, door, width: w, height: h, depth: d,
          thickness: t, backThickness, shelves, shelfLevels, dividers, doorCount,
          slideOverlap, trackDrop, trackCount, drawerGroups, drawerGap,
          drawerLength, drawerRail, drawerCost, drawerSideHeight,
          drawerInnerHeightOffset, baseType, baseHeight, legCount,
          doorLeafMaterial, frameFace, frameDepth, glassInset, glassThickness,
          sheetW, sheetH, backSheetW, backSheetH, kerf: 0.4, margin: 1,
        }),
      })
        .then((response) => response.json())
        .then(setEstimate)
        .catch(() => setEstimate(null));
    }, 180);
    return () => clearTimeout(timer);
  }, [type, door, w, h, d, t, backThickness, shelves, shelfLevels, dividers, doorCount,
    slideOverlap, trackDrop, trackCount, drawerGroups, drawerGap, drawerLength,
    drawerRail, drawerCost, drawerSideHeight, drawerInnerHeightOffset,
    baseType, baseHeight, legCount, doorLeafMaterial,
    frameFace, frameDepth, glassInset, glassThickness, sheetW, sheetH, backSheetW, backSheetH]);
  const layoutErrors = (() => {
    const errors: string[] = [];
    if (sectionW <= drawerGap * 2 + 2 * T || D <= 5 || T <= 0 || H <= 2 * T)
      errors.push("Gövde veya bölüm ölçüleri üretime uygun değil.");
    if (drawers && drawerLength > D - 5)
      errors.push("Seçilen çekmece rayı dolap derinliğine sığmıyor.");
    if (baseType !== "none" && (baseHeight <= 0 || H <= 2 * T))
      errors.push("Baza veya ayak yüksekliği toplam boya uygun değil.");
    if (bodyPlan.impossible || backPlan.impossible)
      errors.push("Bazı parçalar seçilen plakaya sığmıyor.");
    return [...new Set([...manufacturing.errors, ...errors])];
  })();
  const csv = () => {
    if (layoutErrors.length) return;
    const rows = [
      "FURNECTO DOLAP KESIM LISTESI",
      `Olcu;${W} x ${h} x ${D} cm`,
      `Gövde;${H} cm`,
      `Destek;${baseType} ${supportHeight} cm`,
      `Arkalık;${backThickness * 10} mm`,
      `Gövde plakası;${sheetW} x ${sheetH} cm`,
      `Arkalık plakası;${backSheetW} x ${backSheetH} cm`,
      `Optimize plaka;${bodyPlan.count + backPlan.count}`,
      `Fire;%${planWaste.toFixed(1)}`,
      "Parca;Malzeme;Adet;En;Boy;Kalinlik",
      ...parts.map(
        (p) =>
          `${p.name};${materialLabel(p.material)};${p.qty};${p.w.toFixed(1)};${p.h.toFixed(1)};${p.t * 10} mm`,
      ),
      "","PLAKA YERLESIMI","Malzeme;Plaka;Parca;X cm;Y cm;Kesim eni cm;Kesim boyu cm;Donduruldu",
      ...bodyPlan.placed.map(p=>`Gövde;${p.board+1};${p.name};${p.x.toFixed(1)};${p.y.toFixed(1)};${p.w.toFixed(1)};${p.h.toFixed(1)};${p.rotated?"Evet":"Hayir"}`),
      ...backPlan.placed.map(p=>`Arkalık;${p.board+1};${p.name};${p.x.toFixed(1)};${p.y.toFixed(1)};${p.w.toFixed(1)};${p.h.toFixed(1)};${p.rotated?"Evet":"Hayir"}`),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + rows.join("\n")], { type: "text/csv" }),
    );
    a.download = "dolap-kesim-listesi.csv";
    a.click();
  };
  return (
    <main className={`cab cabinet-workspace${mobileFit ? " mobile-fit" : ""}${leftPanel ? " cab-left-open" : ""}${rightPanel ? " cab-right-open" : ""}${topPanel ? " cab-top-open" : ""}`}>
      <header>
        <div className="brand">
          <i>
            <DoorOpen />
          </i>
          <div>
            <b>Furnecto Dolap Atölyesi</b>
            <small>Tüm dolap türleri tek ekranda</small>
          </div>
        </div>
        <button className="back" onClick={onBack}>
          <ArrowLeft />
          Raf atölyesine dön
        </button>
        <nav className="cab-panel-toggles" aria-label="Panel görünürlüğü">
          <button type="button" aria-pressed={leftPanel} aria-controls="cab-left-panel" onClick={()=>setLeftPanel(v=>!v)}>Sol panel</button>
          <button type="button" aria-pressed={topPanel} onClick={()=>setTopPanel(v=>!v)}>Üst panel</button>
          <button type="button" aria-pressed={rightPanel} aria-controls="cab-right-panel" onClick={()=>setRightPanel(v=>!v)}>Sağ panel</button>
        </nav>
      </header>
      <DesignStorage
        kind="cabinet"
        data={design}
        onLoad={restoreDesign}
        defaultName="Dolap tasarımım"
      />
      <section className="cab-presets" aria-label="Hazır dolap modelleri">
        <div className="preset-heading">
          <span><Sparkles /> Hazır dolaptan başla</span>
          <small>Modeli seç; ölçü, renk ve iç düzeni istediğin gibi değiştir.</small>
        </div>
        <div className="preset-list">
          {cabinetPresets.map((preset) => (
            <button key={preset.id} type="button" className={activePreset === preset.id ? "on" : ""} onClick={() => applyPreset(preset)}>
              <i className={`preset-cabinet preset-${preset.type}`}><span /><span /></i>
              <b>{preset.name}</b>
              <small>{preset.detail} cm</small>
              {activePreset === preset.id && <Check aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>
      <div className="cab-grid">
        <aside id="cab-left-panel" className="cab-controls card">
          <h2>1. Dolap türü</h2>
          <select
            value={type}
            onChange={(e) => changeType(e.target.value as Type)}
          >
            <option value="wardrobe">Gardırop</option>
            <option value="store">Mağaza dolabı</option>
            <option value="base">Mutfak alt dolabı</option>
            <option value="wall">Mutfak üst dolabı</option>
          </select>
          <h2>2. Dış ölçüler</h2>
          <div className="cab-inputs">
            <N label="Genişlik" v={w} set={setW} />
            <N
              label="Toplam yükseklik"
              v={h}
              set={(v) => setH(Math.max(v, supportHeight + 10))}
            />
            <N label="Derinlik" v={d} set={setD} />
            <N label="Kalınlık" v={t} set={setT} step={0.1} />
          </div>
          <label className="cab-back-setting">
            <span>Arkalık sistemi</span>
            <select
              value={backThickness}
              onChange={(e) =>
                setBackThickness(Number(e.target.value) as 0.4 | 0.8 | 1.8)
              }
            >
              <option value={0.4}>4 mm · dıştan tam ölçü</option>
              <option value={0.8}>8 mm · 9 mm kanal</option>
              <option value={1.8}>18 mm · gövde arası</option>
            </select>
          </label>
          <div className="cab-support">
            <label>
              <span>Alt destek</span>
              <select
                value={baseType}
                onChange={(e) =>
                  setBaseType(e.target.value as "none" | "plinth" | "legs")
                }
              >
                <option value="none">Yok</option>
                <option value="plinth">Panel baza</option>
                <option value="legs">Ayak</option>
              </select>
            </label>
            {baseType !== "none" && (
              <N
                label={
                  baseType === "legs" ? "Ayak yüksekliği" : "Baza yüksekliği"
                }
                v={baseHeight}
                set={(v) => setBaseHeight(Math.max(1, Math.min(v, h - 10)))}
                step={0.5}
              />
            )}
            {baseType === "legs" && (
              <Stepper
                label="Ayak adedi"
                value={legCount}
                set={setLegCount}
                min={4}
                max={12}
              />
            )}
            {baseType !== "none" && (
              <p>
                Toplam {h} cm = {H} cm gövde + {baseHeight} cm{" "}
                {baseType === "legs" ? "ayak" : "baza"}.
              </p>
            )}
          </div>
          <h2>3. Kapak sistemi</h2>
          <select
            value={door}
            onChange={(e) => {
              const next = e.target.value as Door;
              setDoor(next);
              setDoorsOpen(false);
              if (next === "sliding" && doorCount < 2) setDoorCount(2);
              if (next === "glass") setDoorLeafMaterial("aluminumGlass");
            }}
          >
            <option value="hinged">Menteşeli kapak</option>
            <option value="sliding">Sürgülü kapak</option>
            <option value="glass">Cam kapak</option>
            <option value="open">Kapaksız</option>
          </select>
          {door !== "open" && (
            <Stepper
              label="Kapak adedi"
              value={doorCount}
              set={setDoorCount}
              min={door === "sliding" ? 2 : 1}
              max={8}
            />
          )}
          {door === "sliding" && (
            <label className="door-material-setting">
              <span>Sürgü kapak malzemesi</span>
              <select
                value={doorLeafMaterial}
                onChange={(e) =>
                  setDoorLeafMaterial(e.target.value as DoorLeafMaterial)
                }
              >
                <option value="panel18">18 mm levha</option>
                <option value="aluminumGlass">Alüminyum çerçeve + cam</option>
              </select>
            </label>
          )}
          <MaterialPicker value={tone} set={setTone} />
          {framedDoor && (
            <div className="frame-config">
              <b>Alüminyum çerçeve ve cam</b>
              <small>
                Başlangıç değerleri düzenlenebilir; kullandığın profil serisinin
                teknik föyüne göre cam düşümünü değiştir.
              </small>
              <div className="cab-inputs">
                <N label="Profil görünen eni" v={frameFace} set={setFrameFace} step={0.1} />
                <N label="Profil derinliği" v={frameDepth} set={setFrameDepth} step={0.1} />
                <N label="Bir kenar cam düşümü" v={glassInset} set={setGlassInset} step={0.1} />
                <N label="Cam kalınlığı" v={glassThickness} set={setGlassThickness} step={0.1} />
              </div>
              <label className="glass-tone">
                <span>Cam tonu</span>
                <select
                  value={glassTone}
                  onChange={(e) => setGlassTone(e.target.value)}
                >
                  <option value="#aed9e8">Şeffaf mavi</option>
                  <option value="#c79a6b">Bronz</option>
                  <option value="#68747c">Füme</option>
                </select>
              </label>
              <p>
                Toplam profil {manufacturing.aluminumProfileMeters.toFixed(2)} m
                · cam {manufacturing.glassAreaM2.toFixed(2)} m²
              </p>
            </div>
          )}
          <h2>4. İç düzen</h2>
          <div className="cab-steppers">
            <Stepper
              label="Her bölümde raf"
              value={shelves}
              set={setShelves}
              min={0}
              max={12}
            />
            <Stepper
              label="Dikey bölme"
              value={dividers}
              set={setDividers}
              min={0}
              max={5}
            />
          </div>
          {shelves > 0 && (
            <div className="level-editor">
              <b>Raf yükseklikleri</b>
              <small>Her rafı aşağı-yukarı elle ayarla.</small>
              {shelfLevels.map((level, i) => (
                <label key={i}>
                  <span>Raf {i + 1}</span>
                  <input
                    type="range"
                    min="8"
                    max="92"
                    value={level}
                    onChange={(e) =>
                      setShelfLevels((x) =>
                        x.map((v, n) => (n === i ? +e.target.value : v)),
                      )
                    }
                  />
                  <em>{Math.round(((H - 2 * T) * level) / 100 + T)} cm</em>
                </label>
              ))}
            </div>
          )}
          <div className="drawer-position">
            <div className="drawer-head">
              <b>Bağımsız çekmece grupları</b>
              <button type="button" onClick={addDrawerGroup}>
                <Plus /> Grup ekle
              </button>
            </div>
            <small>
              İç çekmece kapak arkasında kalır. Dış çekmece seçilen bölümün
              altında görünür ve o bölümün kapağını otomatik kısaltır.
            </small>
            {drawerGroups.length === 0 && (
              <p className="drawer-empty">Henüz çekmece yok.</p>
            )}
            {drawerGroups.map((g, i) => (
              <div className="drawer-group" key={g.id}>
                <strong>Grup {i + 1}</strong>
                <label>
                  <span>Görünüm</span>
                  <select
                    value={g.front ?? "internal"}
                    onChange={(e) =>
                      updateDrawer(g.id, {
                        front: e.target.value as "internal" | "external",
                        level: e.target.value === "external" ? 0 : g.level,
                      })
                    }
                  >
                    <option value="internal">İç çekmece</option>
                    <option value="external">
                      Dış çekmece · kapak altında
                    </option>
                  </select>
                </label>
                <Stepper
                  label="Adet"
                  value={g.qty}
                  set={(qty) => updateDrawer(g.id, { qty })}
                  min={1}
                  max={8}
                />
                <label>
                  <span>Bölüm</span>
                  <select
                    value={Math.min(g.section, sections)}
                    onChange={(e) =>
                      updateDrawer(g.id, { section: +e.target.value })
                    }
                  >
                    {Array.from({ length: sections }, (_, n) => (
                      <option key={n} value={n + 1}>
                        {n + 1}. bölüm
                      </option>
                    ))}
                  </select>
                </label>
                {g.front !== "external" ? (
                  <label>
                    <span>Yükseklik</span>
                    <input
                      type="range"
                      min="0"
                      max="82"
                      value={g.level}
                      onChange={(e) =>
                        updateDrawer(g.id, { level: +e.target.value })
                      }
                    />
                    <em>{Math.round(((H - 2 * T) * g.level) / 100 + T)} cm</em>
                  </label>
                ) : (
                  <div className="drawer-front-settings">
                    <label>
                      <span>Dış klapa eni</span>
                      <select
                        value={g.frontWidthMode ?? "door"}
                        onChange={(e) => {
                          const frontWidthMode = e.target.value as
                            | "door"
                            | "opening"
                            | "custom";
                          updateDrawer(g.id, {
                            frontWidthMode,
                            ...(frontWidthMode === "custom" && !g.frontWidth
                              ? { frontWidth: sectionDoorWidth }
                              : {}),
                          });
                        }}
                      >
                        <option value="door">Kapak hizası · bölümü örter</option>
                        <option value="opening">İç açıklığa göre</option>
                        <option value="custom">Özel ölçü sor</option>
                      </select>
                    </label>
                    {(g.frontWidthMode ?? "door") === "custom" && (
                      <N
                        label="Özel klapa eni"
                        v={g.frontWidth ?? sectionDoorWidth}
                        set={(frontWidth) => updateDrawer(g.id, { frontWidth })}
                        step={0.1}
                      />
                    )}
                    <N
                      label="Bir klapa yüksekliği"
                      v={g.frontHeight ?? 18}
                      set={(frontHeight) => updateDrawer(g.id, { frontHeight })}
                      step={0.1}
                    />
                    <p className="drawer-front-note">
                      Kesim: {(
                        (g.frontWidthMode ?? "door") === "custom"
                          ? (g.frontWidth ?? sectionDoorWidth)
                          : (g.frontWidthMode ?? "door") === "opening"
                            ? sectionW - 0.4
                            : sectionDoorWidth
                      ).toFixed(1)} × {(g.frontHeight ?? 18).toFixed(1)} cm · {g.qty} adet
                      <br />Kapakla aynı ön düzlemde, 3 mm çevre boşluğuyla.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  className="drawer-remove"
                  onClick={() =>
                    setDrawerGroups((gs) => gs.filter((x) => x.id !== g.id))
                  }
                >
                  Grubu sil
                </button>
              </div>
            ))}
          </div>
          <label className="hanger">
            <input
              type="checkbox"
              checked={hanger}
              onChange={(e) => setHanger(e.target.checked)}
            />{" "}
            Askılık borusu ekle
          </label>
          <div className="cab-sheet-setting">
            <b>Plaka optimizasyonu</b>
            <select
              value={sheet}
              onChange={(e) =>
                setSheet(e.target.value as SheetChoice)
              }
            >
              <option value="auto">Otomatik · en düşük fire</option>
              <option value="210x280">210 × 280 cm</option>
              <option value="366x183">366 × 183 cm</option>
            </select>
            <small>4 mm testere payı ve 10 mm kenar temizleme dahil.</small>
          </div>
        </aside>
        <section className="cab-view card">
          <div className="cab-title">
            <div>
              <h1>{labelType(type)}</h1>
              <p>
                {W} × {h} × {D} cm · {labelDoor(door)}
              </p>
            </div>
            <div className="cab-title-actions">
              <button className="cab-render-download" type="button" disabled={renderBusy||layoutErrors.length>0} onClick={saveRender}><Download/>{renderBusy?"Hazırlanıyor…":"3D görseli indir"}</button>
              <button
                type="button"
                className="mobile-fit-toggle"
                onClick={() => {setMobileFit((value) => !value);requestAnimationFrame(()=>renderRef.current?.fit())}}
                aria-pressed={mobileFit}
              >
                {mobileFit ? <Minimize2 /> : <Maximize2 />}
                <span>{mobileFit ? "Normal görünüm" : "Ekrana sığdır"}</span>
              </button>
              <Layers3 className="cab-title-layers" />
            </div>
          </div>
          {renderError&&<p role="alert">{renderError}</p>}
          <div className="cab-quick-size" aria-label="Hızlı ölçü değiştirme">
            <N label="Genişlik" v={w} set={setW} />
            <N label="Yükseklik" v={h} set={(v) => setH(Math.max(v, supportHeight + 10))} />
            <N label="Derinlik" v={d} set={setD} />
            <p><Sparkles /> Ölçü değişince 3D, kesim, maliyet ve plaka planı birlikte yenilenir.</p>
          </div>
          {door !== "open" && (
            <button
              className="door-toggle"
              onClick={() => setDoorsOpen((v) => !v)}
            >
              {doorsOpen ? "Kapakları kapat" : "Kapakları aç"}
            </button>
          )}
          <div className="cab-model" ref={modelRef}>
            <CabinetPreviewBoundary>
            <ThreeCabinet ref={renderRef}
              t={T}
              backThickness={backThickness}
              w={W}
              h={h}
              d={D}
              sections={sections}
              shelves={shelves}
              shelfLevels={shelfLevels}
              drawerGroups={renderDrawerGroups}
              drawerGap={drawerGap}
              drawerLength={drawerLength}
              drawerSideHeight={drawerSideHeight}
              drawerInnerHeightOffset={drawerInnerHeightOffset}
              baseType={baseType}
              baseHeight={baseHeight}
              legCount={legCount}
              hanger={hanger}
              door={door}
              doorCount={doorCount}
              trackCount={trackCount}
              slideOverlap={slideOverlap}
              trackDrop={trackDrop}
              open={doorsOpen}
              tone={tone}
              glassTone={glassTone}
              doorLeafMaterial={doorLeafMaterial}
              frameFace={frameFace}
              frameDepth={frameDepth}
              glassInset={glassInset}
              glassThickness={glassThickness}
              doorGap={doorGap}
            />
            </CabinetPreviewBoundary>
            <div className="cab-drag-layer">
              {shelfLevels.map((level, i) => (
                <button
                  key={i}
                  className="shelf-handle"
                  style={{ top: `${100 - level}%` }}
                  title={`Raf ${i + 1}: yukarı-aşağı sürükle`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    activeDrag.current = { kind: "shelf", index: i };
                    dragAt(e.clientX, e.clientY);
                  }}
                >
                  <span>R{i + 1}</span>
                </button>
              ))}
              {drawerGroups.map((g, i) => (
                <button
                  key={g.id}
                  className="drawer-handle"
                  style={{
                    left: `${((Math.min(g.section, sections) - 0.5) / sections) * 100}%`,
                    top: g.front === "external" ? "92%" : `${100 - g.level}%`,
                  }}
                  title={`Çekmece grubu ${i + 1}: istediğin bölüme sürükle`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    activeDrag.current = { kind: "drawer", id: g.id };
                    dragAt(e.clientX, e.clientY);
                  }}
                >
                  <span>
                    {g.qty} {g.front === "external" ? "dış" : "iç"} çekmece
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="cab-stats">
            <span>
              <small>Net bölüm eni</small>
              <b>{sectionW.toFixed(1)} cm</b>
            </span>
            <span>
              <small>Toplam parça</small>
              <b>{parts.reduce((s, p) => s + p.qty, 0)}</b>
            </span>
            <span>
              <small>Ray maliyeti</small>
              <b>{(drawers * drawerCost).toLocaleString("tr-TR")} ₺</b>
            </span>
            <span>
              <small>Optimize plaka / fire</small>
              <b>
                {bodyPlan.count + backPlan.count} · %{planWaste.toFixed(1)}
              </b>
            </span>
          </div>
        </section>
        <aside id="cab-right-panel" className="cab-list card">
        {drawers > 0 && (
          <section className="slide-config drawer-config card">
            <div>
              <h2>Çekmece rayı ve maliyeti</h2>
              <p>Rayın yan boşluğu çekmece kutusu enine otomatik uygulanır.</p>
            </div>
            <label>
              <span>Ray seçimi</span>
              <select
                value={drawerRail}
                onChange={(e) => chooseDrawer(e.target.value as DrawerRail)}
              >
                <option value="white">Tek açılım beyaz ray · toplam 2,5 cm</option>
                <option value="telescopic">Teleskopik bilyalı ray</option>
                <option value="samet">Samet frenli gizli ray · toplam 1 cm</option>
                <option value="blum">Blum frenli gizli ray</option>
                <option value="custom">Özel / başka marka</option>
              </select>
            </label>
            <N
              label="Toplam ray payı"
              v={drawerGap * 2}
              set={(v) => {
                setDrawerGap(v / 2);
                setDrawerRail("custom");
              }}
              step={0.1}
            />
            <N
              label="Ray uzunluğu"
              v={drawerLength}
              set={(v) => setDrawerLength(v)}
              step={5}
            />
            <N
              label="Çekmece yan yüksekliği"
              v={drawerSideHeight}
              set={setDrawerSideHeight}
              step={0.5}
            />
            <N
              label="Yan / iç kayıt farkı"
              v={drawerInnerHeightOffset}
              set={(v) => setDrawerInnerHeightOffset(Math.min(v, drawerSideHeight - 0.5))}
              step={0.5}
            />
            <Money
              label="Takım alış maliyeti"
              v={drawerCost}
              set={(v) => {
                setDrawerCost(v);
                setDrawerRail("custom");
              }}
            />
            <div className="slide-result">
              <small>Dolap iç açıklığı</small>
              <b>{sectionW.toFixed(1)} cm</b>
              <small>Toplam ray payı</small>
              <b>{(drawerGap * 2).toFixed(1)} cm</b>
              <small>Çekmece dış kasa eni</small>
              <b>{drawerOuterWidth.toFixed(1)} cm</b>
              <small>İç ön / arka kayıt kesimi</small>
              <b>{drawerInnerRecordWidth.toFixed(1)} cm</b>
              <small>Yan / iç kayıt yüksekliği</small>
              <b>{drawerSideHeight.toFixed(1)} / {drawerInnerHeight.toFixed(1)} cm</b>
              <small>{drawers} takım ray maliyeti</small>
              <b>{(drawers * drawerCost).toLocaleString("tr-TR")} ₺</b>
            </div>
          </section>
        )}
        {door === "sliding" && (
          <section className="slide-config card">
            <div>
              <h2>Sürgülü kapak ray sistemi</h2>
              <p>
                Seçilen raya göre kapak boşluğu ve bindirme otomatik hesaplanır.
              </p>
            </div>
            <label>
              <span>Ray tipi</span>
              <select
                value={slideSystem}
                onChange={(e) => chooseSlide(e.target.value as Slide)}
              >
                <option value="bottom">Alt taşıyıcılı çift ray</option>
                <option value="aluminum">Alüminyum çerçeveli ray</option>
                <option value="top">Üstten askılı ray</option>
                <option value="custom">Özel / başka marka</option>
              </select>
            </label>
            <N
              label="Toplam ray boşluğu"
              v={trackDrop}
              set={(v) => {
                setTrackDrop(v);
                setSlideSystem("custom");
              }}
              step={0.1}
            />
            <N
              label="Kapak bindirmesi"
              v={slideOverlap}
              set={(v) => {
                setSlideOverlap(v);
                setSlideSystem("custom");
              }}
              step={0.1}
            />
            <Stepper
              label="Ray adedi"
              value={trackCount}
              set={(v) => {
                setTrackCount(v);
                setSlideSystem("custom");
              }}
              min={1}
              max={3}
            />
            <div className="slide-result">
              <small>Hesaplanan kapak</small>
              <b>
                {(
                  (W + slideOverlap * (Math.max(2, doorCount) - 1)) /
                  Math.max(2, doorCount)
                ).toFixed(1)}{" "}
                × {(H - trackDrop).toFixed(1)} cm
              </b>
            </div>
          </section>
        )}

          <section className="cab-optimization">
            <h2>Plaka yerleşimi</h2>
            <p>
              <b>
                {bodyPlan.attempts + backPlan.attempts} farklı plan
                karşılaştırıldı.
              </b>{" "}
              {sheet === "auto" && <><b>Otomatik seçim: gövde {sheetW} × {sheetH} cm, ince levha {backSheetW} × {backSheetH} cm.</b>{" "}</>}
              Gövde {bodyPlan.count}, arkalık ve çekmece tabanı {backPlan.count}{" "}
              plaka.
            </p>
            <div className="cab-board-row">
              {Array.from({ length: bodyPlan.count }, (_, board) => (
                <svg
                  key={board}
                  viewBox={`0 0 ${sheetW} ${sheetH}`}
                  aria-label={`Gövde plakası ${board + 1}`}
                >
                  {bodyPlan.placed
                    .filter((x) => x.board === board)
                    .map((x, i) => (
                      <rect key={i} x={x.x} y={x.y} width={x.w} height={x.h} />
                    ))}
                </svg>
              ))}
            </div>
            {backPlan.count > 0 && <><p>Arkalık ve çekmece tabanı · {backSheetW} × {backSheetH} cm</p><div className="cab-board-row">
              {Array.from({ length: backPlan.count }, (_, board) => <svg key={board} viewBox={`0 0 ${backSheetW} ${backSheetH}`} aria-label={`İnce levha ${board + 1}`}>
                {backPlan.placed.filter(x => x.board === board).map((x, i) => <rect key={i} x={x.x} y={x.y} width={x.w} height={x.h} />)}
              </svg>)}
            </div></>}
          </section>
          <section className="cab-costing">
            <h2>İmalat maliyet özeti</h2>
            {estimate?.configured ? (
              <>
                <div className="cost-quantities">
                  <span>{estimate.quantities?.shelfPins || 0} raf pimi</span>
                  <span>{estimate.quantities?.hingeQty || 0} menteşe</span>
                  <span>{estimate.quantities?.confirmats || 0} bağlantı</span>
                  <span>{estimate.quantities?.drawers || 0} çekmece rayı</span>
                  {(estimate.quantities?.legQty || 0) > 0 && (
                    <span>{estimate.quantities?.legQty} ayak</span>
                  )}
                  {(estimate.quantities?.aluminumProfileMeters || 0) > 0 && (
                    <span>{estimate.quantities?.aluminumProfileMeters?.toFixed(2)} m alüminyum profil</span>
                  )}
                  {(estimate.quantities?.glassAreaM2 || 0) > 0 && (
                    <span>{estimate.quantities?.glassAreaM2?.toFixed(2)} m² cam</span>
                  )}
                </div>
                <div className="cost-lines">
                  {estimate.breakdown.map((line) => (
                    <div key={line.name}>
                      <span>{line.name}</span>
                      <b>{line.amount.toLocaleString("tr-TR")} ₺</b>
                    </div>
                  ))}
                </div>
                <div className="cost-total">
                  <span>Tahmini imalat maliyeti</span>
                  <b>{estimate.cost.toLocaleString("tr-TR")} ₺</b>
                  <span>Önerilen satış (KDV dahil)</span>
                  <strong>{estimate.price.toLocaleString("tr-TR")} ₺</strong>
                </div>
              </>
            ) : (
              <p className="cost-config-note">
                Bu özeti görmek için Yönetim → Fiyat Merkezi bölümüne levha,
                hırdavat, montaj ve nakliye alış fiyatlarını gir.
              </p>
            )}
          </section>
          <h2>Kesim listesi</h2>
          {layoutErrors.length > 0 && (
            <div role="alert" className="cab-layout-errors">
              <b>Kesimden önce yerleşimi düzelt</b>
              {layoutErrors.map((e) => (
                <p key={e}>{e}</p>
              ))}
            </div>
          )}
          <table>
            <thead>
              <tr>
                <th>Parça</th>
                <th>Adet</th>
                <th>En × Boy</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((p, i) => (
                <tr key={i}>
              <td>{p.name}{p.note&&<small>{p.note}</small>}</td>
                  <td>{p.qty}</td>
                  <td>
                    {p.w.toFixed(1)} × {p.h.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button
            className="cab-download"
            disabled={layoutErrors.length > 0}
            onClick={csv}
          >
            <Download />
            Kesim listesini indir
          </button>
          <p>
            Kesimden önce bağlantı şekli, kapak bindirmesi ve kullanılacak
            aksesuar ustayla kontrol edilmelidir.
          </p>
        </aside>
      </div>
    </main>
  );
}
function MaterialPicker({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  const chosen = tones.find((x) => x.color === value);
  return (
    <div className="material-block">
      <b>Renk seçenekleri</b>
      <div className="swatches">
        {tones.map((x) => (
          <button
            key={x.code}
            type="button"
            title={x.name}
            aria-label={x.name}
            className={`swatch ${value === x.color ? "on" : ""}`}
            style={{ background: x.color }}
            onClick={() => set(x.color)}
          />
        ))}
        <label className="custom-color">
          <input
            type="color"
            value={value}
            onChange={(e) => set(e.target.value)}
          />
          <span>+</span>
        </label>
      </div>
      <small className="decor-name">
        {chosen ? chosen.name : "Özel renk"} — ekrandaki ton yaklaşık
        gösterimdir.
      </small>
    </div>
  );
}
function N({
  label,
  v,
  set,
  step = 1,
}: {
  label: string;
  v: number;
  set: (n: number) => void;
  step?: number;
}) {
  const [draft, setDraft] = useState(String(v));
  const [previous, setPrevious] = useState(v);
  if (previous !== v) {
    setPrevious(v);
    setDraft(String(v));
  }
  return (
    <label>
      <span>{label}</span>
      <div>
        <input
          type="number"
          min="0"
          step={step}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value !== "" && Number.isFinite(n) && n > 0) set(n);
          }}
          onBlur={() => setDraft(String(v))}
        />
        <em>cm</em>
      </div>
    </label>
  );
}
function Money({
  label,
  v,
  set,
}: {
  label: string;
  v: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      <span>{label}</span>
      <div>
        <input
          type="number"
          min="0"
          step="10"
          value={v}
          onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))}
        />
        <em>₺</em>
      </div>
    </label>
  );
}
function Stepper({
  label,
  value,
  set,
  min,
  max,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  min: number;
  max: number;
}) {
  const change = (n: number) => set(Math.max(min, Math.min(max, Math.round(n))));
  return (
    <div className="cab-stepper">
      <span>{label}</span>
      <div>
        <button
          type="button"
          aria-label={`${label} azalt`}
          disabled={value <= min}
          onClick={() => change(value - 1)}
        >
          <Minus />
        </button>
        <b>{value}</b>
        <button
          type="button"
          aria-label={`${label} artır`}
          disabled={value >= max}
          onClick={() => change(value + 1)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
function labelType(v: Type) {
  return {
    wardrobe: "Gardırop",
    store: "Mağaza dolabı",
    base: "Mutfak alt dolabı",
    wall: "Mutfak üst dolabı",
  }[v];
}
function labelDoor(v: Door) {
  return {
    hinged: "Menteşeli",
    sliding: "Sürgülü",
    glass: "Cam kapak",
    open: "Kapaksız",
  }[v];
}
function drawerRailName(v: DrawerRail) {
  return v === "custom" ? "Özel çekmece rayı" : drawerPresets[v].name;
}
function materialLabel(v: PartMaterial) {
  return {
    panel: "Levha",
    back: "Arkalık",
    aluminum: "Alüminyum profil",
    glass: "Cam",
    hardware: "Hırdavat",
  }[v];
}

class CabinetPreviewBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<div role="alert" className="cab-preview-error"><p>3D görüntü yenilenemedi. Tasarım ayarların bu ekranda korunuyor.</p><button type="button" onClick={()=>this.setState({failed:false})}>3D görüntüyü tekrar aç</button></div>:this.props.children}
}
