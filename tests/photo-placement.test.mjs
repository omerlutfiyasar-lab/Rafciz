import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });

test("photo placement stays within the measured wall and rejects overlaps", async (t) => {
  t.after(() => vite.close());
  const { layoutPhotoModules, movePhotoModule } = await vite.ssrLoadModule("/lib/photo-placement.ts");
  const dimensions = { wallW: 200, wallH: 260, leftWallW: 150, rightWallW: 150 };
  const modules = [
    { id: 1, type: "base", w: 80, h: 85, offset: 0, wall: "back" },
    { id: 2, type: "base", w: 80, h: 85, offset: 80, wall: "back" },
    { id: 3, type: "wall", w: 80, h: 72, offset: 0, wall: "back" },
  ];
  const layout = layoutPhotoModules(modules, dimensions, "back");
  assert.equal(layout.find((item) => item.m.id === 1)?.y, 100 - (85 / 260) * 100);
  assert.equal(layout.find((item) => item.m.id === 3)?.y, 10);
  const overlap = movePhotoModule(modules, dimensions, 2, 0, 100 - (85 / 260) * 100);
  assert.equal(overlap.moved, false);
  assert.equal(overlap.reason, "overlap");
  const snapped = movePhotoModule(modules, dimensions, 1, -20, 99);
  assert.equal(snapped.moved, true);
  assert.equal(snapped.modules[0].photoX, 0);
  assert.equal(snapped.modules[0].photoY, 100 - (85 / 260) * 100);
  const {roomLayout,fitRoomModule,resizeRoomModuleHeight}=await vite.ssrLoadModule("/lib/room-layout.ts");
  const single=[{...modules[0],d:60}];
  const moved=movePhotoModule(single,dimensions,1,40,25);
  assert.equal(moved.moved,true);
  const physical=roomLayout(moved.modules,200,260,150,150).placements[0];
  assert.equal(physical.bounds.x, -20);
  assert.equal(physical.bounds.y,110);
  assert.equal(physical.outside,false);
  const resized=resizeRoomModuleHeight(moved.modules[0],110,260);
  const afterResize=roomLayout([resized],200,260,150,150).placements[0];
  assert.equal(afterResize.bounds.y,physical.bounds.y);
  assert.equal(afterResize.bounds.h,110);
  assert.equal(layoutPhotoModules([resized],dimensions,"back")[0].y,resized.photoY);
  assert.equal(resizeRoomModuleHeight(single[0],110,260).photoY,undefined);
  const roundtrip=JSON.parse(JSON.stringify(moved.modules));
  assert.deepEqual(roomLayout(roundtrip,200,260,150,150).placements[0],physical);
  const clone=fitRoomModule(moved.modules,{...moved.modules[0],id:4},200,260,150,150);
  assert.ok(clone);
  assert.equal(roomLayout([...moved.modules,clone],200,260,150,150).collisions.length,0);
  const corner=[{...single[0],w:80},{...single[0],id:2,wall:"left",offset:70}];
  assert.equal(movePhotoModule(corner,dimensions,2,0,100-85/260*100).moved,false);
  assert.equal(movePhotoModule([{...single[0],w:250}],dimensions,1,0,0).reason,"outside");
  assert.equal(movePhotoModule(single,dimensions,1,NaN,0).reason,"outside");
  assert.equal(layoutPhotoModules([{...single[0],photoX:90}],dimensions,"back")[0].x,90);
});
