import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });

test("compiles cabinet panels, drawers and hinges from one model", async (t) => {
  t.after(() => vite.close());
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result = compileCabinetManufacturing({ door:"hinged",w:180,h:240,d:60,t:1.8,shelves:4,dividers:1,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Beyaz standart ray",drawerGroups:[{id:1,qty:2,section:1,level:2}] });
  assert.equal(result.sections, 2);
  assert.equal(result.sectionWidth, 87.3);
  assert.equal(result.drawers, 2);
  assert.equal(result.hingeQty, 10);
  assert.equal(result.parts.find((part) => part.id === "shelf")?.qty, 8);
  assert.equal(result.parts.find((part) => part.id === "drawer-runner")?.qty, 2);
  assert.deepEqual(result.errors, []);
});
