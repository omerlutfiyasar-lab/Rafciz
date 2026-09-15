import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });

test("packs panels with a 10 mm trim and 4 mm saw kerf", async (t) => {
  t.after(() => vite.close());
  const { packPanels } = await vite.ssrLoadModule("/app/panel-pack.ts");
  const result = packPanels([{name:"Panel",qty:4,w:100,h:100,grain:true}],210,280,.4,1);
  assert.equal(result.count, 1);
  assert.equal(result.impossible, 0);
  assert.equal(result.placed.length, 4);
  assert.equal(result.placed[0].x, 1);
  assert.equal(result.placed[0].y, 1);
  assert.ok(result.waste > 0 && result.waste < 100);
  const oversized=packPanels([{name:"Büyük",qty:2,w:400,h:400},{name:"Uygun",qty:1,w:100,h:100}],210,280,.4,1);
  assert.equal(oversized.impossible,2);
  assert.equal(oversized.count,1);
  assert.equal(oversized.placed.length,1);
  assert.equal(packPanels([{name:"Sınır",qty:1,w:208,h:278}],210,280).impossible,0);
  assert.equal(packPanels([{name:"Taşan",qty:1,w:209,h:278}],210,280).impossible,1);
  assert.equal(packPanels([{name:"Dönmeli",qty:1,w:270,h:200}],210,280).placed[0].rotated,true);
  assert.equal(packPanels([{name:"Damarlı",qty:1,w:270,h:200,grain:true}],210,280).impossible,1);
  assert.ok(packPanels([],0,280).error);
  assert.ok(packPanels([{name:"Geçersiz",qty:Infinity,w:100,h:100}],210,280).error);
  for(const a of result.placed)for(const b of result.placed){if(a===b||a.board!==b.board)continue;assert.ok(a.x+a.w+.4<=b.x+1e-9||b.x+b.w+.4<=a.x+1e-9||a.y+a.h+.4<=b.y+1e-9||b.y+b.h+.4<=a.y+1e-9)}
});
