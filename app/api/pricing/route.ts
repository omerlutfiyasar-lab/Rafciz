import {roomConstructionSchema} from "../../../lib/room-construction";
import { isAppAdmin } from "../../../lib/admin-access";
import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { compileCabinetManufacturing } from "../../../lib/manufacturing/cabinet";
import {
  compileRoomManufacturing,
  roomEdgeMeters,
} from "../../../lib/manufacturing/room";
import {
  productionSchema,
  productionPanels,
  productionPlans,
  type ProductionSettings,
} from "../../../lib/manufacturing/production";
import { packPanels, type PackPart } from "../../panel-pack";

const defaults: Record<string, number> = {
  leg_unit: 0,
  suntalam_m2: 0,
  mdflam_m2: 0,
  acrylic_m2: 0,
  lake_m2: 0,
  back_m2: 0,
  aluminum_profile_m: 0,
  glass_m2: 0,
  sliding_track_m:0,
  pvc_040_m: 0,
  pvc_1_m: 0,
  cut_piece: 0,
  cnc_piece: 0,
  hinge_soft: 0,
  rail_white: 0,
  rail_telescopic: 0,
  rail_samet: 0,
  rail_blum: 0,
  shelf_pin: 0,
  confirmat_screw: 0,
  handle: 0,
  drawer_box_supply: 0,
  labor_hour: 0,
  labor_hours_per_m2: 0,
  installation: 0,
  transport: 0,
  waste_percent: 12,
  overhead_percent: 10,
  profit_percent: 30,
  vat_percent: 20,
  usta_monthly_fee: 1250,
  usta_six_month_fee: 5000,
  usta_yearly_fee: 8000,
  usta_trial_days: 15,
};
async function isOwner() {
  const u = await getChatGPTUser();
  return Boolean(u && isAppAdmin(u.email));
}
async function read() {
  const values = { ...defaults };
  let pricingUpdatedAt: string | null = null;
  const rows = await env.DB.prepare(
    "SELECT key,value,updated_at updatedAt FROM pricing_settings",
  ).all();
  for (const row of rows.results as {
    key: string;
    value: number;
    updatedAt: string;
  }[]) {
    if (row.key in values) values[row.key] = Number(row.value);
    if (
      row.updatedAt &&
      (!pricingUpdatedAt || row.updatedAt > pricingUpdatedAt)
    )
      pricingUpdatedAt = row.updatedAt;
  }
  return { values, pricingUpdatedAt };
}
export async function GET() {
  if (!(await isOwner()))
    return Response.json({ error: "Yetkisiz" }, { status: 403 });
  try {
    const { values, pricingUpdatedAt } = await read();
    return Response.json({ ...values, pricingUpdatedAt });
  } catch {
    return Response.json({ error: "Fiyat ayarları şu anda yüklenemedi." }, { status: 503 });
  }
}
export async function PUT(req: Request) {
  if (!(await isOwner()))
    return Response.json({ error: "Yetkisiz" }, { status: 403 });
  const body = (await req.json()) as Record<string, unknown>,
    now = new Date().toISOString(),
    queries = [];
  for (const key of Object.keys(defaults)) {
    const value = Math.max(
      0,
      Math.round((Number(body[key]) || 0) * 10000) / 10000,
    );
    queries.push(
      env.DB.prepare(
        "INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",
      ).bind(key, value, now),
    );
  }
  await env.DB.batch(queries);
  return Response.json({ ok: true });
}
export async function POST(req: Request) {
  let pricing: Awaited<ReturnType<typeof read>>;
  try {
    pricing = await read();
  } catch {
    return Response.json({ configured: false, price: 0, breakdown: [], error: "Fiyat ayarları şu anda yüklenemedi." }, { status: 503 });
  }
  let x:Record<string,unknown>;
  try{const body=await req.json();if(!body||typeof body!=="object"||Array.isArray(body))throw Error();x=body}catch{return Response.json({error:"Fiyat isteği geçersiz."},{status:400})}
  const
    p = pricing.values,
    w = Math.max(20, Number(x.width) || 80) / 100,
    h = Math.max(20, Number(x.height) || 200) / 100,
    d = Math.max(0.2, Number(x.depth) || 35) / 100,
    qty = Math.max(1, Number(x.quantity) || 1),
    kind = String(x.kind || x.productId || "shelf"),
    shelves = Math.max(0, Math.floor(Number(x.shelves) || 0)),
    sections = Math.max(1, Math.floor(Number(x.sections) || 1)),
    doors = Math.max(0, Math.floor(Number(x.doors) || 0)),
    drawers = Math.max(0, Math.floor(Number(x.drawers) || 0));
  let roomPlans: ReturnType<typeof productionPlans> | undefined;
  let roomSettings: ProductionSettings | undefined;
  let legQty = 0, slidingTrackMeters=0;
  if (x.production !== undefined) {
    const result = productionSchema.safeParse(x.production);
    if (!result.success)
      return Response.json(
        { error: "Üretim ayarları veya özel parça ölçüleri geçersiz." },
        { status: 400 },
      );
    roomSettings = result.data;
  }
  let panels = 0,
    back = w * h,
    aluminumProfileMeters = 0,
    glassAreaM2 = 0,
    pieces = 0,
    baseHinges = 0,
    derivedHinges: number | undefined,
    derivedPins: number | undefined,
    derivedConfirmats: number | undefined,
    derivedDrawers: number | undefined,
    derivedHandles: number | undefined,
    derivedEdge: number | undefined,
    bodyParts: PackPart[] | undefined,
    backParts: PackPart[] | undefined;
  if (
    kind.includes("dolap") ||
    kind.includes("cabinet") ||
    kind.includes("wardrobe")
  ) {
    panels = 2 * d * h + 2 * w * d + 4 * w * d + 2 * w * h;
    pieces = 11;
    baseHinges = 6;
  } else if (kind.includes("magaza") || kind.includes("store")) {
    panels = 2 * d * h + 2 * w * d + 7 * w * d;
    pieces = 11;
  } else {
    panels = 2 * d * h + 2 * w * d + 5 * w * d;
    pieces = 9;
  }
  if (x.source === "cabinet") {
    const groups = Array.isArray(x.drawerGroups)
      ? x.drawerGroups.slice(0, 48).map((g, index) => {
          const row = g as Record<string, unknown>;
          return {
            id: index + 1,
            qty: Math.max(1, Math.min(8, Math.floor(Number(row.qty) || 1))),
            section: Math.max(
              1,
              Math.min(6, Math.floor(Number(row.section) || 1)),
            ),
            level: Math.max(0, Math.min(82, Number(row.level) || 0)),
            front:
              row.front === "external"
                ? ("external" as const)
                : ("internal" as const),
            frontWidthMode:
              row.frontWidthMode === "custom"
                ? ("custom" as const)
                : row.frontWidthMode === "opening"
                  ? ("opening" as const)
                  : ("door" as const),
            frontWidth:
              row.frontWidth === undefined
                ? undefined
                : Math.max(1, Math.min(1000, Number(row.frontWidth) || 1)),
            frontHeight:
              row.frontHeight === undefined
                ? undefined
                : Math.max(1, Math.min(200, Number(row.frontHeight) || 18)),
          };
        })
      : [];
    const model = compileCabinetManufacturing({
      door: ["hinged", "sliding", "glass", "open"].includes(String(x.door))
        ? (String(x.door) as "hinged" | "sliding" | "glass" | "open")
        : "hinged",
      w: Math.max(20, Math.min(1000, Number(x.width) || 80)),
      h: Math.max(20, Math.min(1000, Number(x.height) || 200)),
      d: Math.max(10, Math.min(300, Number(x.depth) || 35)),
      t: Math.max(0.8, Math.min(5, Number(x.thickness) || 1.8)),
      backThickness: [0.4, 0.8, 1.8].includes(Number(x.backThickness))
        ? Number(x.backThickness)
        : 0.4,
      shelves: Math.max(0, Math.min(12, Math.floor(Number(x.shelves) || 0))),
      shelfLevels: Array.isArray(x.shelfLevels) ? x.shelfLevels.map(Number) : undefined,
      dividers: Math.max(0, Math.min(5, Math.floor(Number(x.dividers) || 0))),
      doorCount: Math.max(1, Math.min(8, Math.floor(Number(x.doorCount) || 1))),
      slideOverlap: Math.max(0, Math.min(10, Number(x.slideOverlap) || 0)),
      trackDrop: Math.max(0, Math.min(10, Number(x.trackDrop) || 0)),
      trackCount: Math.max(
        1,
        Math.min(3, Math.floor(Number(x.trackCount) || 1)),
      ),
      drawerGap: Math.max(0, Math.min(5, Number(x.drawerGap) || 0)),
      drawerSideHeight: Math.max(
        1,
        Math.min(100, Number(x.drawerSideHeight) || 14),
      ),
      drawerInnerHeightOffset: Math.max(
        0,
        Math.min(50, Number(x.drawerInnerHeightOffset) || 2),
      ),
      drawerLength: Math.max(20, Math.min(100, Number(x.drawerLength) || 50)),
      drawerRailName: "Çekmece rayı",
      drawerGroups: groups,
      baseType:
        x.baseType === "legs"
          ? "legs"
          : x.baseType === "plinth"
            ? "plinth"
            : "none",
      baseHeight: x.baseHeight === undefined ? 10 : Number(x.baseHeight),
      legCount: x.legCount === undefined ? 4 : Number(x.legCount),
      doorLeafMaterial:
        x.doorLeafMaterial === "aluminumGlass" ? "aluminumGlass" : "panel18",
      frameFace: Math.max(0.1, Math.min(30, Number(x.frameFace) || 4.5)),
      frameDepth: Math.max(0.1, Math.min(10, Number(x.frameDepth) || 2)),
      glassInset: Math.max(0.1, Math.min(30, Number(x.glassInset) || 3.5)),
      glassThickness: Math.max(
        0.1,
        Math.min(3, Number(x.glassThickness) || 0.4),
      ),
    });
    legQty = model.legQty;
    if (model.errors.length)
      return Response.json(
        {
          configured: true,
          error: model.errors.join(" "),
          price: 0,
          breakdown: [],
        },
        { status: 422 },
      );
    bodyParts = model.parts
      .filter((part) => part.material === "panel")
      .map((part) => ({
        name: part.name,
        qty: part.qty,
        w: part.w,
        h: part.h,
        grain: true,
      }));
    backParts = model.parts
      .filter((part) => part.material === "back")
      .map((part) => ({
        name: part.name,
        qty: part.qty,
        w: part.w,
        h: part.h,
        grain: false,
      }));
    panels = bodyParts.reduce(
      (sum, part) => sum + (part.qty * part.w * part.h) / 10000,
      0,
    );
    back = backParts.reduce(
      (sum, part) => sum + (part.qty * part.w * part.h) / 10000,
      0,
    );
    pieces = model.parts
      .filter((part) => part.material !== "hardware")
      .reduce((sum, part) => sum + part.qty, 0);
    aluminumProfileMeters = model.aluminumProfileMeters;
    glassAreaM2 = model.glassAreaM2;
    derivedHinges = model.hingeQty;
    derivedPins = model.shelfPins;
    derivedConfirmats = model.confirmats;
    derivedDrawers = model.drawers;
    derivedHandles =
      (x.door === "open" ? 0 : Math.max(1, Math.min(8, Math.floor(Number(x.doorCount) || 1)))) +
      model.drawers;
  }
  if (x.source === "room") {
    if(Array.isArray(x.modules)&&x.modules.some(m=>!m||typeof m!=="object"||(m.construction!==undefined&&!roomConstructionSchema.safeParse(m.construction).success)))return Response.json({error:"Modül kapak veya bölme ayarları geçersiz."},{status:400});
    const modules = Array.isArray(x.modules)
      ? x.modules.slice(0, 250).map((value, index) => {
          const row = value as Record<string, unknown>;
          return {
            id:
              row.id === undefined
                ? `M-${index + 1}`
                : String(row.id).slice(0, 100),
            construction:row.construction===undefined?undefined:roomConstructionSchema.parse(row.construction),
            baseType:
              row.baseType === "legs"
                ? ("legs" as const)
                : row.baseType === "plinth"
                  ? ("plinth" as const)
                  : ("none" as const),
            baseHeight:
              row.baseHeight === undefined ? 10 : Number(row.baseHeight),
            legCount: row.legCount === undefined ? 4 : Number(row.legCount),
            name: String(row.name || "Modül").slice(0, 120),
            type: String(row.type || "base"),
            w: Math.max(20, Math.min(1000, Number(row.w) || 80)),
            h: Math.max(20, Math.min(1000, Number(row.h) || 80)),
            d: Math.max(10, Math.min(300, Number(row.d) || 35)),
            shelves: Math.max(
              0,
              Math.min(20, Math.floor(Number(row.shelves) || 0)),
            ),
            doors: Math.max(0, Math.min(8, Math.floor(Number(row.doors) || 0))),
            drawers: Math.max(
              0,
              Math.min(16, Math.floor(Number(row.drawers) || 0)),
            ),
            drawerFront:
              row.drawerFront === "external"
                ? ("external" as const)
                : ("internal" as const),
            drawerZone:
              row.drawerZone === "top" ? ("top" as const) : ("bottom" as const),
          };
        })
      : [];
    const model = compileRoomManufacturing(
      modules,
      roomSettings?.thickness ??
        Math.max(0.8, Math.min(5, Number(x.thickness) || 1.8)),
      roomSettings?.backThickness ??
        Math.max(0.3, Math.min(3, Number(x.backThickness) || 0.8)),
      roomSettings?.doorGap ??
        Math.max(0, Math.min(2, Number(x.doorGap) || 0.3)),
    );
    legQty = model.legQty;
    slidingTrackMeters=model.parts.filter(p=>p.material==="hardware"&&p.name.includes("ray")).reduce((sum,p)=>sum+p.qty*p.w/100,0);
    aluminumProfileMeters=model.aluminumProfileMeters;glassAreaM2=model.glassAreaM2;
    if (roomSettings) {
      const cuts = productionPanels(model.parts, roomSettings);
      roomPlans = productionPlans(cuts, roomSettings);
      model.parts = cuts;
    }
    if (model.errors.length)
      return Response.json(
        {
          configured: true,
          error: model.errors.join(" "),
          price: 0,
          breakdown: [],
        },
        { status: 422 },
      );
    derivedEdge = roomEdgeMeters(model.parts);
    bodyParts = model.parts
      .filter(
        (part) =>
          (!part.material||part.material==="panel") && !part.name.startsWith("Arkalık") &&
          !part.name.startsWith("Çekmece tabanı"),
      )
      .map((part) => ({
        name: `${part.moduleName} · ${part.name}`,
        qty: part.qty,
        w: part.w,
        h: part.h,
        grain: true,
      }));
    backParts = model.parts
      .filter(
        (part) =>
          part.name.startsWith("Çekmece tabanı") ||
          part.name.startsWith("Arkalık"),
      )
      .map((part) => ({
        name: `${part.moduleName} · ${part.name}`,
        qty: part.qty,
        w: part.w,
        h: part.h,
        grain: false,
      }));
    panels = bodyParts.reduce(
      (sum, part) => sum + (part.qty * part.w * part.h) / 10000,
      0,
    );
    back = backParts.reduce(
      (sum, part) => sum + (part.qty * part.w * part.h) / 10000,
      0,
    );
    pieces = model.parts
      .filter((part) => part.t > 0)
      .reduce((sum, part) => sum + part.qty, 0);
    derivedHinges = model.hingeQty;
    derivedPins = model.shelfPins;
    derivedConfirmats = model.confirmats;
    derivedDrawers = modules.reduce((sum, module) => sum + module.drawers, 0);
    derivedHandles = modules.reduce(
      (sum, module) => sum + module.doors + module.drawers,
      0,
    );
  }
  const hingeQty =
      derivedHinges ??
      (doors ? Math.max(doors * 2, Math.ceil(h / 0.8) * doors) : baseHinges),
    shelfPins = derivedPins ?? shelves * sections * 4,
    confirmats =
      derivedConfirmats ??
      Math.max(0, Math.round(pieces * 2.5 + shelves * sections * 2)),
    actualDrawers = derivedDrawers ?? drawers,
    handleQty = derivedHandles ?? doors + (actualDrawers ? actualDrawers : 0),
    railKey = String(x.drawerRail || "white"),
    railPriceKey =
      railKey === "blum"
        ? "rail_blum"
        : railKey === "samet"
          ? "rail_samet"
          : railKey === "telescopic"
            ? "rail_telescopic"
            : "rail_white",
    railUnit =
      Number(x.drawerCost) > 0 ? Number(x.drawerCost) : p[railPriceKey],
    materialRate = p.suntalam_m2 || p.mdflam_m2;
  const sheetW = x.sheetW === undefined ? 210 : Number(x.sheetW),
    sheetH = x.sheetH === undefined ? 280 : Number(x.sheetH),
    backSheetW = x.backSheetW === undefined ? sheetW : Number(x.backSheetW),
    backSheetH = x.backSheetH === undefined ? sheetH : Number(x.backSheetH),
    kerf = x.kerf === undefined ? 0.4 : Number(x.kerf),
    margin = x.margin === undefined ? 1 : Number(x.margin);
  if (
    ![sheetW, sheetH, backSheetW, backSheetH, kerf, margin].every(Number.isFinite) ||
    sheetW <= 0 ||
    sheetH <= 0 ||
    backSheetW <= 0 ||
    backSheetH <= 0 ||
    sheetW > 1000 ||
    sheetH > 1000 ||
    backSheetW > 1000 ||
    backSheetH > 1000 ||
    kerf < 0 ||
    margin < 0
  )
    return Response.json(
      { error: "Plaka ve kesim payları geçersiz." },
      { status: 400 },
    );
  let bodyPlan, backPlan, actualWasteCost: number | undefined;
  if (roomPlans) {
    if (roomPlans.some((group) => group.plan.impossible))
      return Response.json(
        {
          configured: true,
          error:
            "Bazı parçalar seçilen plakaya damar yönü ve kesim paylarıyla sığmıyor.",
          price: 0,
          breakdown: [],
        },
        { status: 422 },
      );
    actualWasteCost = roomPlans.reduce(
      (sum, g) =>
        sum +
        Math.max(0, (g.plan.total - g.plan.used) / 10000) *
          (g.isBack ? p.back_m2 : materialRate),
      0,
    );
    const summarize = (groups: typeof roomPlans) => {
      const total = groups.reduce((n, g) => n + g.plan.total, 0),
        used = groups.reduce((n, g) => n + g.plan.used, 0);
      return {
        count: groups.reduce((n, g) => n + g.plan.count, 0),
        waste: total ? ((total - used) / total) * 100 : 0,
      };
    };
    bodyPlan = summarize(roomPlans.filter((g) => !g.isBack));
    backPlan = summarize(roomPlans.filter((g) => g.isBack));
  } else if (bodyParts) {
    bodyPlan = packPanels(
      bodyParts.map((part) => ({
        ...part,
        ...(x.grainAxis === "height" && x.grain !== false && part.grain
          ? { w: part.h, h: part.w }
          : {}),
        grain: x.grain === false ? false : part.grain,
      })),
      sheetW,
      sheetH,
      kerf,
      margin,
    );
    backPlan = packPanels(backParts || [], backSheetW, backSheetH, kerf, margin);
    if (bodyPlan.impossible || backPlan.impossible)
      return Response.json(
        {
          configured: true,
          error:
            "Bazı parçalar standart plakaya sığmıyor. Ölçüleri düzeltmeden güvenilir fiyat oluşturulamaz.",
          price: 0,
          breakdown: [],
        },
        { status: 422 },
      );
    actualWasteCost =
      Math.max(0, ((bodyPlan.total - bodyPlan.used) / 10000) * materialRate) +
      Math.max(0, ((backPlan.total - backPlan.used) / 10000) * p.back_m2);
  }
  const required = new Set<string>([
    "back_m2",
    "cut_piece",
    "labor_hour",
    "labor_hours_per_m2",
    "installation",
    "transport",
  ]);
  if (!materialRate) required.add("suntalam_m2");
  if ((derivedEdge ?? 2 * h + pieces * w) > 0) required.add("pvc_1_m");
  if (legQty > 0) required.add("leg_unit");
  if (hingeQty > 0) required.add("hinge_soft");
  if (shelfPins > 0) required.add("shelf_pin");
  if (confirmats > 0) required.add("confirmat_screw");
  if (handleQty > 0) required.add("handle");
  if (aluminumProfileMeters > 0) required.add("aluminum_profile_m");
  if (glassAreaM2 > 0) required.add("glass_m2");
  if(slidingTrackMeters>0)required.add("sliding_track_m");
  if (actualDrawers > 0) {
    required.add(railPriceKey);
    required.add("drawer_box_supply");
  }
  const missingPrices = [...required].filter((key) =>
    key === "suntalam_m2" ? !materialRate : !(p[key] > 0),
  );
  if (missingPrices.length)
    return Response.json({
      configured: false,
      price: 0,
      breakdown: [],
      missingPrices,
      pricingUpdatedAt: pricing.pricingUpdatedAt,
    });
  const material = panels * materialRate,
    backCost = back * p.back_m2,
    edge = (derivedEdge ?? 2 * h + pieces * w) * p.pvc_1_m,
    hinges = hingeQty * p.hinge_soft,
    drawerRails = actualDrawers * railUnit,
    shelfHardware = shelfPins * p.shelf_pin,
    fasteners = confirmats * p.confirmat_screw,
    handles = handleQty * p.handle,
    drawerSupplies = actualDrawers * p.drawer_box_supply,
    aluminumProfiles = aluminumProfileMeters * p.aluminum_profile_m,
    glassCost = glassAreaM2 * p.glass_m2,
    cut = pieces * p.cut_piece + pieces * p.cnc_piece,
    labor = panels * p.labor_hours_per_m2 * p.labor_hour;
  const direct =
    legQty * p.leg_unit +
    slidingTrackMeters*p.sliding_track_m +
    material +
    backCost +
    edge +
    hinges +
    drawerRails +
    shelfHardware +
    fasteners +
    handles +
    drawerSupplies +
    aluminumProfiles +
    glassCost +
    cut;
  const fire =
      actualWasteCost ?? ((material + backCost) * p.waste_percent) / 100,
    preOverhead = direct + fire + labor + p.installation + p.transport,
    overhead = (preOverhead * p.overhead_percent) / 100,
    cost = preOverhead + overhead,
    sale =
      Math.ceil(
        (cost * (1 + p.profit_percent / 100) * (1 + p.vat_percent / 100)) / 50,
      ) *
      50 *
      qty;
  const breakdown = (
    [
      ["Dolap ayağı", legQty * p.leg_unit],
      ["Levha", material],
      ["Arkalık", backCost],
      ["PVC kenar", edge],
      ["Menteşe", hinges],
      ["Çekmece rayı", drawerRails],
      ["Raf pimi", shelfHardware],
      ["Vida / bağlantı", fasteners],
      ["Kulp", handles],
      ["Çekmece kutu sarfı", drawerSupplies],
      ["Alüminyum kapak profili", aluminumProfiles],
      ["Kapak camı", glassCost],
      ["Sürgü kapak rayı",slidingTrackMeters*p.sliding_track_m],
      ["Kesim / CNC", cut],
      ["Gerçek plaka firesi", fire],
      ["İşçilik", labor],
      ["Montaj", p.installation],
      ["Nakliye", p.transport],
      ["Genel gider", overhead],
    ] as [string, number][]
  )
    .filter(([, amount]) => amount > 0)
    .map(([name, amount]) => ({
      name,
      amount: Math.round(amount * qty),
      unit: amount,
    }));
  return Response.json({
    configured: true,
    price: sale,
    pricingUpdatedAt: pricing.pricingUpdatedAt,
    ...((await isOwner())
      ? {
          cost: Math.round(cost * qty),
          sheetPlan: bodyPlan
            ? {
                bodySheets: bodyPlan.count,
                backSheets: backPlan?.count || 0,
                wastePercent: bodyPlan.waste,
              }
            : undefined,
        }
      : {}),
    quantities: {
      legQty,
      hingeQty,
      shelfPins,
      confirmats,
      handleQty,
      drawers: actualDrawers,
      aluminumProfileMeters,
      glassAreaM2,
    },
    breakdown: (await isOwner()) ? breakdown : [],
  });
}
