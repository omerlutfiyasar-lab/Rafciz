export const offerLineLabels = {
  material: "Malzeme / levha",
  hardware: "Hırdavat / aksesuar",
  labor: "İşçilik / montaj",
  transport: "Nakliye",
  other: "Diğer / kâr",
} as const;

export type OfferLineKey = keyof typeof offerLineLabels;
export type OfferLines = Partial<Record<OfferLineKey, number>>;

export function parseOfferLines(value: unknown, total: number): OfferLines | null {
  if (value === undefined || value === null) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (!entries.length) return {};
  const lines: OfferLines = {};
  for (const [key, raw] of entries) {
    if (!(key in offerLineLabels) || typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > 1_000_000_000 || Math.abs(raw * 100 - Math.round(raw * 100)) > 1e-6) return null;
    lines[key as OfferLineKey] = raw;
  }
  const sum = Object.values(lines).reduce((acc, amount) => acc + amount, 0);
  if (Math.abs(sum - total) > 0.01) return null;
  return lines;
}

export function readOfferLines(value: unknown): OfferLines {
  try {
    if (typeof value !== "string") return {};
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([key, amount]) => key in offerLineLabels && typeof amount === "number" && Number.isFinite(amount) && amount >= 0)) as OfferLines;
  } catch { return {}; }
}
