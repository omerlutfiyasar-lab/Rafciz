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
  assert.equal(result.attempts,72);
  assert.equal(result.minimumByArea,1);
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
  const difficult=[{name:"0",qty:1,w:33,h:42},{name:"1",qty:1,w:25,h:20},{name:"2",qty:1,w:35,h:15},{name:"3",qty:1,w:33,h:52},{name:"4",qty:1,w:16,h:65,grain:true},{name:"5",qty:1,w:35,h:77},{name:"6",qty:1,w:58,h:57},{name:"7",qty:1,w:25,h:75}];
  const optimized=packPanels(difficult,100,100,1,0);
  assert.equal(optimized.count,2);
  assert.equal(optimized.minimumByArea,2);
  assert.equal(optimized.impossible,0);
  const cuttable=[
    [61,46,true],[24,24,false],[19,14,false],[27,57,false],[40,27,true],
    [51,54,true],[26,50,false],[47,41,false],[19,49,true],[25,29,false],
    [19,12,true],[13,16,false],[51,49,false],
  ].map(([w,h,grain],i)=>({name:String(i),qty:1,w,h,grain}));
  const improved=packPanels(cuttable,100,100,1,0);
  assert.equal(improved.count,2,"the extra layout search saves a sheet");
  assert.equal(improved.placed.length,13);
  assert.ok(improved.attempts>72);
  for(const part of improved.placed){
    assert.ok(part.x>=0&&part.y>=0&&part.x+part.w<=100&&part.y+part.h<=100);
    assert.equal(part.rotated&&cuttable[Number(part.name)].grain,false);
  }
  for(const a of improved.placed)for(const b of improved.placed){
    if(a===b||a.board!==b.board)continue;
    assert.ok(a.x+a.w+1<=b.x+1e-9||b.x+b.w+1<=a.x+1e-9||a.y+a.h+1<=b.y+1e-9||b.y+b.h+1<=a.y+1e-9);
  }
  const nestingOnly=[[30,58,false],[10,22,false],[40,34,false],[59,13,true],[10,46,true],[31,36,true],[11,23,true],[23,46,true],[28,31,true]].map(([w,h,grain],i)=>({name:String(i),qty:1,w,h,grain}));
  const found=packPanels(nestingOnly,100,100,1,0);
  assert.equal(found.count,1);
  const canSeparate=parts=>parts.length<2||["x","y"].some(axis=>{
    const sorted=[...parts].sort((a,b)=>a[axis]-b[axis]);let far=-Infinity;
    return sorted.slice(0,-1).some((part,i)=>{far=Math.max(far,part[axis]+part[axis==="x"?"w":"h"]);return sorted[i+1][axis]-far>=1-1e-9&&canSeparate(sorted.slice(0,i+1))&&canSeparate(sorted.slice(i+1))});
  });
  assert.ok(canSeparate(found.placed),"the saved sheet must be separable with full straight cuts");
  let seed=82621;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  for(let trial=0;trial<30;trial++){
    const generated=Array.from({length:6+Math.floor(random()*10)},(_,i)=>({name:String(i),qty:1,w:10+Math.floor(random()*55),h:10+Math.floor(random()*55),grain:random()>.5}));
    const layout=packPanels(generated,100,100,1,.5);
    assert.equal(layout.impossible,0);
    assert.equal(layout.placed.length,generated.length);
    for(const piece of layout.placed){assert.ok(piece.x>=.5&&piece.y>=.5&&piece.x+piece.w<=99.5+1e-9&&piece.y+piece.h<=99.5+1e-9)}
    for(let board=0;board<layout.count;board++){
      const group=layout.placed.filter(piece=>piece.board===board);
      assert.ok(canSeparate(group),`trial ${trial}, board ${board} requires straight saw cuts`);
      for(const a of group)for(const b of group){if(a===b)continue;assert.ok(a.x+a.w+1<=b.x+1e-9||b.x+b.w+1<=a.x+1e-9||a.y+a.h+1<=b.y+1e-9||b.y+b.h+1<=a.y+1e-9)}
    }
  }
});
