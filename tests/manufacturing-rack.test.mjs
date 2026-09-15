import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });

test("compiles a double rack into traceable manufacturing pieces", async (t) => {
  t.after(() => vite.close());
  const { compileRackManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/rack.ts");
  const result = compileRackManufacturing({
    kind: "double", w: 90, h: 240, d: 35, t: 1.8, back: true,
    plinth: true, plinthH: 8,
    shelves: [{ gap: 34, angle: 0 }, { gap: 34, angle: 12 }],
  });

  assert.equal(result.bays, 2);
  assert.equal(result.bayWidth, 423);
  assert.equal(result.remainingHeight, 1568);
  assert.deepEqual(result.parts.find((part) => part.id === "side"), { id: "side", name: "Yan panel", qty: 2, width: 350, height: 2400, thickness: 18 });
  assert.equal(result.parts.find((part) => part.id === "shelf")?.qty, 4);
  assert.equal(result.parts.find((part) => part.id === "shelf")?.height, 423);
  assert.equal(result.parts.find((part) => part.id === "front-plinth")?.height, 80);
  assert.equal(result.parts.filter((part) => part.id.startsWith("back-")).length, 3);
  assert.deepEqual(result.errors, []);
});
