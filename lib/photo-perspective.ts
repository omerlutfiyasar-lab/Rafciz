export type PhotoPoint = { x: number; y: number };
export type PhotoQuad = [PhotoPoint, PhotoPoint, PhotoPoint, PhotoPoint];

export const DEFAULT_PHOTO_QUAD: PhotoQuad = [
  { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 },
];

export function isValidPhotoQuad(value: unknown): value is PhotoQuad {
  if (!Array.isArray(value) || value.length !== 4 || value.some(point => !point || typeof point !== "object" || !Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1)) return false;
  const quad = value as PhotoQuad;
  const crosses = quad.map((point, index) => {
    const next = quad[(index + 1) % 4], after = quad[(index + 2) % 4];
    return (next.x - point.x) * (after.y - next.y) - (next.y - point.y) * (after.x - next.x);
  });
  const area = Math.abs(quad.reduce((sum, point, index) => {
    const next = quad[(index + 1) % 4];
    return sum + point.x * next.y - next.x * point.y;
  }, 0)) / 2;
  return area >= 0.015 && (crosses.every(value => value > 0) || crosses.every(value => value < 0));
}

/** Solve the 2D projective transform mapping four source points to four target points. */
export function solvePhotoHomography(source: PhotoQuad, target: PhotoQuad): number[] {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = source[i], { x: u, y: v } = target[i];
    rows.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    rows.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let column = 0; column < 8; column++) {
    let pivot = column;
    for (let row = column + 1; row < 8; row++) if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row;
    if (Math.abs(rows[pivot][column]) < 1e-10) throw new Error("Perspektif noktaları aynı çizgi üzerinde olamaz.");
    [rows[column], rows[pivot]] = [rows[pivot], rows[column]];
    const divisor = rows[column][column];
    for (let j = column; j <= 8; j++) rows[column][j] /= divisor;
    for (let row = 0; row < 8; row++) if (row !== column) {
      const factor = rows[row][column];
      for (let j = column; j <= 8; j++) rows[row][j] -= factor * rows[column][j];
    }
  }
  return [...rows.map(row => row[8]), 1];
}

export function mapPhotoPoint(point: PhotoPoint, matrix: number[]): PhotoPoint {
  const denominator = matrix[6] * point.x + matrix[7] * point.y + matrix[8];
  if (Math.abs(denominator) < 1e-10) throw new Error("Perspektif dönüşümü kararsız.");
  return {
    x: (matrix[0] * point.x + matrix[1] * point.y + matrix[2]) / denominator,
    y: (matrix[3] * point.x + matrix[4] * point.y + matrix[5]) / denominator,
  };
}

export function photoQuadCssMatrix(quad: PhotoQuad, width: number, height: number) {
  const h = solvePhotoHomography(DEFAULT_PHOTO_QUAD, quad);
  const values = [h[0], h[3] * height / width, 0, h[6] / width,
    h[1] * width / height, h[4], 0, h[7] / height,
    0, 0, 1, 0, h[2] * width, h[5] * height, 0, 1];
  return `matrix3d(${values.map(value => Number.isFinite(value) ? Number(value.toFixed(8)) : 0).join(",")})`;
}

function affineForTriangle(source: PhotoPoint[], target: PhotoPoint[]) {
  const [p0, p1, p2] = source, [q0, q1, q2] = target;
  const det = p0.x * (p1.y - p2.y) + p1.x * (p2.y - p0.y) + p2.x * (p0.y - p1.y);
  if (Math.abs(det) < 1e-8) return null;
  const a = (q0.x * (p1.y - p2.y) + q1.x * (p2.y - p0.y) + q2.x * (p0.y - p1.y)) / det;
  const c = (q0.x * (p2.x - p1.x) + q1.x * (p0.x - p2.x) + q2.x * (p1.x - p0.x)) / det;
  const e = (q0.x * (p1.x * p2.y - p2.x * p1.y) + q1.x * (p2.x * p0.y - p0.x * p2.y) + q2.x * (p0.x * p1.y - p1.x * p0.y)) / det;
  const b = (q0.y * (p1.y - p2.y) + q1.y * (p2.y - p0.y) + q2.y * (p0.y - p1.y)) / det;
  const d = (q0.y * (p2.x - p1.x) + q1.y * (p0.x - p2.x) + q2.y * (p1.x - p0.x)) / det;
  const f = (q0.y * (p1.x * p2.y - p2.x * p1.y) + q1.y * (p2.x * p0.y - p0.x * p2.y) + q2.y * (p0.x * p1.y - p1.x * p0.y)) / det;
  return [a, b, c, d, e, f] as const;
}

/** Warp a transparent photo-sized render into the four calibrated wall corners. */
export function drawPhotoPerspective(ctx: CanvasRenderingContext2D, source: CanvasImageSource, width: number, height: number, quad: PhotoQuad) {
  const sourceQuad: PhotoQuad = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
  const destQuad = quad.map(({ x, y }) => ({ x: x * width, y: y * height })) as PhotoQuad;
  const transform = solvePhotoHomography(sourceQuad, destQuad), divisions = 24;
  const grid = (x: number, y: number) => mapPhotoPoint({ x, y }, transform);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  const drawTriangle = (points: PhotoPoint[]) => {
    const mapped = points.map(point => grid(point.x, point.y));
    const affine = affineForTriangle(points, mapped);
    if (!affine) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(mapped[0].x, mapped[0].y); ctx.lineTo(mapped[1].x, mapped[1].y); ctx.lineTo(mapped[2].x, mapped[2].y); ctx.closePath(); ctx.clip();
    ctx.setTransform(...affine);
    const minX = Math.max(0, Math.min(...points.map(point => point.x))), minY = Math.max(0, Math.min(...points.map(point => point.y)));
    const maxX = Math.min(width, Math.max(...points.map(point => point.x))), maxY = Math.min(height, Math.max(...points.map(point => point.y)));
    ctx.drawImage(source, minX, minY, maxX - minX, maxY - minY, minX, minY, maxX - minX, maxY - minY);
    ctx.restore();
  };
  for (let row = 0; row < divisions; row++) for (let column = 0; column < divisions; column++) {
    const x0 = column * width / divisions, x1 = (column + 1) * width / divisions, y0 = row * height / divisions, y1 = (row + 1) * height / divisions;
    const a = { x: x0, y: y0 }, b = { x: x1, y: y0 }, c = { x: x1, y: y1 }, d = { x: x0, y: y1 };
    drawTriangle([a, b, c]); drawTriangle([a, c, d]);
  }
  ctx.restore();
}
