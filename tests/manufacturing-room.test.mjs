import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });

test("compiles wall modules into panels, drawers and hardware", async (t) => {
  t.after(() => vite.close());
  const { compileRoomManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/room.ts");
  const result = compileRoomManufacturing([{id:"M-01",name:"Alt dolap",type:"base",w:80,h:85,d:58,shelves:1,doors:2,drawers:2}]);
  assert.equal(result.parts.find((part) => part.name === "Sol / sağ yan")?.qty, 2);
  assert.equal(result.parts.find((part) => part.name === "Ara raf")?.w, 76.4);
  assert.equal(result.parts.find((part) => part.name === "Çekmece klapası")?.qty, 2);
  assert.equal(result.hingeQty, 4);
  assert.equal(result.shelfPins, 4);
  const front=result.parts.find(part=>part.name==="Çekmece klapası");
  assert.ok(Math.abs(front.w-15.1)<1e-9);
  assert.ok(Math.abs(front.h-75.6)<1e-9);
  const boxEnds=result.parts.find(part=>part.name==="Çekmece ön / arka");
  assert.equal(boxEnds.qty,4);
  assert.ok(Math.abs(boxEnds.w-70.3)<1e-9);
  assert.ok(Math.abs(boxEnds.h-13.1)<1e-9);
  assert.equal(result.parts.find(part=>part.name==="Alt tabla").w,76.4);
  assert.equal(result.parts.find(part=>part.name==="Ara raf").h,56);
  assert.deepEqual(result.errors, []);
  const {roomEdgeMeters}=await vite.ssrLoadModule("/lib/manufacturing/room.ts");
  // Two sides + three horizontal fronts + two doors + two drawer fronts.
  assert.ok(Math.abs(roomEdgeMeters(result.parts)-12.578)<1e-8);
  const {roomLayout}=await vite.ssrLoadModule("/lib/room-layout.ts");
  const base={id:1,type:"base",w:80,h:85,d:58,offset:0,wall:"back"};
  const upper={...base,id:2,type:"wall",h:72,d:35};
  const layout=roomLayout([base,upper],420,260,300,300);
  assert.equal(layout.placements[0].x,layout.placements[1].x);
  assert.equal(layout.placements[1].bounds.y,162);
  assert.deepEqual(layout.collisions,[]);
  assert.equal(roomLayout([base,{...base,id:3,offset:-40}],420,260,300,300).collisions.length,1);
  assert.equal(roomLayout([{...base,offset:-1}],420,260,300,300).placements[0].outside,true);
  assert.equal(roomLayout([base,{...base,id:4,wall:"left"}],420,260,300,300).collisions.length,1);
});
