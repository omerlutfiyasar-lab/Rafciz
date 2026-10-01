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
export function movePhotoModule<T extends PhotoPlacementModule>(modules: T[], d: PhotoWallDimensions, id: number, proposedX: number, proposedY: number) {
  const target = modules.find(module => module.id === id);
  if (!target) return { modules, moved: false, reason: "missing" as const };
  const side = target.wall ?? "back", layout = layoutPhotoModules(modules, d, side), current = layout.find(item => item.m.id === id);
  if (!current) return { modules, moved: false, reason: "missing" as const };
  if(!Number.isFinite(proposedX)||!Number.isFinite(proposedY)||current.width>100||current.height>100)return {modules,moved:false,reason:"outside" as const};
  let x = clamp(proposedX, 0, Math.max(0, 100 - current.width)), y = clamp(proposedY, 0, Math.max(0, 100 - current.height));
  const sideWidth = widthForWall(side, d), xCm = x / 100 * sideWidth, yCm = y / 100 * d.wallH;
  if (Math.abs(xCm) <= 4) x = 0;
  if (Math.abs(sideWidth - (xCm + target.w)) <= 4) x = Math.max(0, 100 - current.width);
  if (Math.abs(yCm) <= 4) y = 0;
  if (Math.abs(d.wallH - (yCm + target.h)) <= 4) y = Math.max(0, 100 - current.height);
  const candidate = { x, y, width: current.width, height: current.height };
  if (layout.some(item => item.m.id !== id && intersects(candidate, item))) return { modules, moved: false, reason: "overlap" as const };
  const next=modules.map(module => module.id === id ? { ...module, photoX: x, photoY: y } : module);
  const physical=roomLayout(next.map(m=>({...m,d:m.d??0})),d.wallW,d.wallH,d.leftWallW,d.rightWallW);
  if(physical.collisions.some(pair=>pair.includes(id)))return {modules,moved:false,reason:"overlap" as const};
  return { modules: next, moved: true, reason: null };
}
