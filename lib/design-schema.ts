import {roomConstructionSchema} from "./room-construction";
import { z } from "zod";
import { productionSchema } from "./manufacturing/production";
const dimension = z.number().finite().positive().max(10000),
  count = z.number().int().min(0).max(100),
  color = z.string().regex(/^#[0-9a-f]{6}$/i),
  flag = z.boolean();
const photoPoint = z.object({ x: z.number().finite().min(0).max(1), y: z.number().finite().min(0).max(1) });
export const cabinetSchema = z
  .object({
    type: z.enum(["wardrobe", "store", "base", "wall"]),
    door: z.enum(["hinged", "sliding", "glass", "open"]),
    w: dimension,
    h: dimension,
    d: dimension,
    t: z.number().min(0.1).max(10),
    backThickness: z.union([z.literal(0.4), z.literal(0.8), z.literal(1.8)]).optional(),
    shelves: count,
    dividers: z.number().int().min(0).max(20),
    doorCount: z.number().int().min(1).max(30),
    hanger: flag,
    doorsOpen: flag,
    tone: color,
    glassTone: color,
    doorLeafMaterial: z.enum(["panel18", "aluminumGlass"]).optional(),
    frameFace: z.number().finite().positive().max(30).optional(),
    frameDepth: z.number().finite().positive().max(10).optional(),
    glassInset: z.number().finite().positive().max(30).optional(),
    glassThickness: z.number().finite().positive().max(3).optional(),
    slideSystem: z.enum(["bottom", "aluminum", "top", "custom"]),
    slideOverlap: z.number().min(0).max(100),
    trackDrop: z.number().min(0).max(100),
    trackCount: z.number().int().min(1).max(3),
    drawerRail: z.enum(["white", "telescopic", "samet", "blum", "custom"]),
    drawerGap: z.number().min(0).max(20),
    drawerSideHeight: z.number().finite().positive().max(100).optional(),
    drawerInnerHeightOffset: z.number().finite().min(0).max(50).optional(),
    drawerCost: z.number().finite().min(0).max(10000000),
    drawerLength: dimension,
    shelfLevels: z.array(z.number().min(0).max(100)).max(100),
    drawerGroups: z
      .array(
        z.object({
          id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
          qty: z.number().int().min(1).max(8),
          section: z.number().int().min(1).max(21),
          level: z.number().min(0).max(100),
          front: z.enum(["internal", "external"]).optional(),
          frontWidthMode: z.enum(["door", "opening", "custom"]).optional(),
          frontWidth: z.number().finite().positive().max(1000).optional(),
          frontHeight: z.number().finite().positive().max(200).optional(),
        }),
      )
      .max(100),
    baseType: z.enum(["none", "plinth", "legs"]).optional(),
    baseHeight: z.number().finite().min(0).max(100).optional(),
    legCount: z.number().int().min(4).max(12).optional(),
    sheet: z.enum(["auto", "210x280", "366x183"]).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.shelves !== d.shelfLevels.length)
      ctx.addIssue({
        code: "custom",
        message: "Raf sayısı ve yükseklikleri uyuşmuyor.",
      });
    if (new Set(d.drawerGroups.map((g) => g.id)).size !== d.drawerGroups.length)
      ctx.addIssue({
        code: "custom",
        message: "Çekmece kimlikleri benzersiz olmalı.",
      });
  });
export const roomSchema = z
  .object({
    production: productionSchema.optional(),
    wallW: dimension,
    wallH: dimension,
    leftWallW: dimension,
    rightWallW: dimension,
    leftWall: flag,
    rightWall: flag,
    photoPerspective: z.tuple([photoPoint, photoPoint, photoPoint, photoPoint]).optional(),
    mods: z
      .array(
        z.object({
          id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
          type: z.enum([
            "base",
            "wall",
            "tall",
            "shelf",
            "wardrobe",
            "counter",
          ]),
          name: z.string().max(120),
          w: dimension,
          h: dimension,
          d: dimension,
          color,
          doors: count,
          shelves: count,
          drawers: count,
          drawerZone: z.enum(["bottom", "middle", "top"]),
          drawerFront: z.enum(["internal", "external"]).optional(),
          baseType: z.enum(["none", "plinth", "legs"]).optional(),
          baseHeight: z.number().finite().min(0).max(100).optional(),
          legCount: z.number().int().min(4).max(12).optional(),
          construction: roomConstructionSchema.optional(),
          offset: z.number().finite().min(-10000).max(10000),
          wall: z.enum(["back", "left", "right"]).optional(),
          photoX: z.number().finite().min(-100).max(200).optional(),
          photoY: z.number().finite().min(-100).max(200).optional(),
        }),
      )
      .max(100),
  })
  .superRefine((d, ctx) => {
    if (new Set(d.mods.map((m) => m.id)).size !== d.mods.length)
      ctx.addIssue({
        code: "custom",
        message: "Modül kimlikleri benzersiz olmalı.",
      });
    if (d.photoPerspective) {
      const quad = d.photoPerspective;
      const crosses = quad.map((point, index) => {
        const next = quad[(index + 1) % 4], after = quad[(index + 2) % 4];
        return (next.x - point.x) * (after.y - next.y) - (next.y - point.y) * (after.x - next.x);
      });
      const area = Math.abs(quad.reduce((sum, point, index) => { const next = quad[(index + 1) % 4]; return sum + point.x * next.y - next.x * point.y; }, 0)) / 2;
      if (area < 0.015 || !(crosses.every(value => value > 0) || crosses.every(value => value < 0)))
        ctx.addIssue({ code: "custom", path: ["photoPerspective"], message: "Fotoğraf perspektif köşeleri geçerli bir dörtgen oluşturmalı." });
    }
  });
export const rackSchema = z.object({
  kind: z.enum(["single", "double"]),
  sheet: z.enum(["auto", "210x280", "366x183"]).optional(),
  w: dimension,
  h: dimension,
  d: dimension,
  t: z.number().min(0.1).max(10),
  back: flag,
  plinth: flag,
  plinthH: z.number().min(0).max(100),
  tone: color,
  angle: z.number().finite().min(-1000000000).max(1000000000),
  photoPlacement: z.object({
    x: z.number().finite().min(-5).max(90),
    y: z.number().finite().min(-5).max(85),
    scale: z.number().finite().min(15).max(95),
    turn: z.number().finite().min(-55).max(55),
    tone: color,
  }).optional(),
  shelves: z
    .array(
      z.object({
        gap: z.number().min(0).max(1000),
        angle: z.number().min(0).max(90),
      }),
    )
    .max(100),
});
export const templateSchema = z.object({
  id: z.string().max(100),
  name: z.string().max(120),
  kind: z.enum(["shelf", "cabinet"]),
  w: dimension,
  h: dimension,
  d: dimension,
  shelves: count,
  sections: z.number().int().min(1).max(20),
  door: z.enum(["hinged", "sliding", "glass", "open"]),
  tone: color,
  baseType: z.enum(["none", "plinth", "legs"]).optional(),
  baseHeight: z.number().finite().min(0).max(100).optional(),
  legCount: z.number().int().min(4).max(12).optional(),
});
export const designKinds = ["cabinet", "room", "rack", "template"] as const;
export type DesignKind = (typeof designKinds)[number];
export type CabinetDesign = z.infer<typeof cabinetSchema>;
export type RoomDesign = z.infer<typeof roomSchema>;
export type RackDesign = z.infer<typeof rackSchema>;
export type TemplateDesign = z.infer<typeof templateSchema>;
export const schemas = {
  cabinet: cabinetSchema,
  room: roomSchema,
  rack: rackSchema,
  template: templateSchema,
};
export function parseDesign(kind: DesignKind, data: unknown) {
  return schemas[kind].safeParse(data);
}
export const designPaths: Record<DesignKind, string> = {
  cabinet: "/dolap-tasarim",
  room: "/oda-tasarim",
  rack: "/",
  template: "/tasarla",
};
