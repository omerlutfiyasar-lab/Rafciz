export type RackShelf = { gap: number; angle: number };

export type RackManufacturingInput = {
  kind: "single" | "double";
  w: number;
  h: number;
  d: number;
  t: number;
  back: boolean;
  plinth: boolean;
  plinthH: number;
  shelves: RackShelf[];
};

export type ManufacturingPart = {
  id: string;
  name: string;
  qty: number;
  width: number;
  height: number;
  thickness: number;
  note?: string;
};

export type RackManufacturing = {
  bays: number;
  bayWidth: number;
  remainingHeight: number;
  parts: ManufacturingPart[];
  errors: string[];
};

const mm = (cm: number) => Math.round(cm * 10);

/**
 * The sole deterministic source for a rack's production pieces. UI, cut list,
 * panel nesting and costing must derive from this result rather than duplicate
 * dimensions independently.
 */
export function compileRackManufacturing(input: RackManufacturingInput): RackManufacturing {
  const validDimensions = [input.w, input.h, input.d, input.t].every(value => Number.isFinite(value) && value > 0);
  const validPlinth = !input.plinth || (Number.isFinite(input.plinthH) && input.plinthH > 0);
  const validShelves = input.shelves.every(shelf => Number.isFinite(shelf.gap) && shelf.gap > 0 && Number.isFinite(shelf.angle));
  if (!validDimensions || !validPlinth || !validShelves) {
    return { bays: input.kind === "double" ? 2 : 1, bayWidth: 0, remainingHeight: 0, parts: [], errors: ["Gövde, baza ve raf ölçüleri geçerli pozitif sayılar; raf açısı geçerli bir sayı olmalıdır."] };
  }
  const width = mm(input.w);
  const height = mm(input.h);
  const depth = mm(input.d);
  const thickness = mm(input.t);
  const bays = input.kind === "double" ? 2 : 1;
  const innerWidth = width - 2 * thickness - (bays - 1) * thickness;
  const bayWidth = Math.floor(innerWidth / bays);
  const plinthHeight = input.plinth ? mm(input.plinthH) : 0;
  const shelfGaps = input.shelves.map((shelf) => mm(shelf.gap));
  const usedHeight = 2 * thickness + plinthHeight + shelfGaps.reduce((total, gap) => total + gap, 0) + input.shelves.length * thickness;
  const remainingHeight = height - usedHeight;
  const errors: string[] = [];

  if (bayWidth < 180) errors.push("Net göz genişliği 180 mm'den küçük olamaz.");
  if (remainingHeight < 0) errors.push("Raf aralıkları gövde yüksekliğini aşıyor.");

  const parts: ManufacturingPart[] = [
    { id: "side", name: "Yan panel", qty: 2, width: depth, height, thickness },
    { id: "top-bottom", name: "Alt / üst", qty: 2, width: depth, height: width - 2 * thickness, thickness },
    {
      id: "shelf",
      name: "Raf",
      qty: input.shelves.length * bays,
      width: depth,
      height: bayWidth,
      thickness,
      note: input.shelves.some((shelf) => shelf.angle > 0) ? "Eğimli rafların kesim ölçüsü aynıdır; montaj açısı projede belirtilir." : undefined,
    },
  ];

  if (bays === 2) {
    parts.push({ id: "middle-divider", name: "Orta dikme", qty: 1, width: depth, height: height - 2 * thickness, thickness });
  }
  if (input.plinth) {
    parts.push({ id: "front-plinth", name: "Ön baza", qty: 1, width: width - 2 * thickness, height: plinthHeight, thickness });
  }
  if (input.back) {
    [...shelfGaps, Math.max(0, remainingHeight)].forEach((gap, index) => {
      if (gap > 0) {
        parts.push({ id: `back-${index + 1}`, name: `Göz ${index + 1} arkalığı`, qty: bays, width: bayWidth, height: gap, thickness: 18 });
      }
    });
  }

  for (const part of parts) {
    if (![part.width, part.height, part.thickness].every(value => Number.isFinite(value) && value > 0)) errors.push(`${part.name} için geçersiz kesim ölçüsü oluştu.`);
  }

  return { bays, bayWidth, remainingHeight, parts, errors };
}
