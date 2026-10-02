import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const vite=await createServer({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false}});
after(()=>vite.close());
const tv={id:'tv-unitesi',name:'TV Ünitesi',kind:'cabinet',w:180,h:65,d:40,shelves:1,sections:1,door:'hinged',tone:'#eeeae1',baseType:'legs',baseHeight:10,legCount:6};
test('template supports survive validation and old saved templates remain compatible',async()=>{
 const {parseDesign}=await vite.ssrLoadModule('/lib/design-schema.ts');
 const saved=parseDesign('template',JSON.parse(JSON.stringify(tv)));
 assert.equal(saved.success,true);assert.deepEqual(saved.data,tv);
 const {baseType,baseHeight,legCount,...legacy}=tv;
 assert.equal(parseDesign('template',legacy).success,true);
 assert.equal(parseDesign('template',{...tv,legCount:3}).success,false);
});
test('TV unit transfers into a supported room and adds a tall cabinet or shelf without collisions',async()=>{
 const {templateRoomDesign}=await vite.ssrLoadModule('/lib/template-room.ts');
 const {roomLayout}=await vite.ssrLoadModule('/lib/room-layout.ts');
 const {parseDesign}=await vite.ssrLoadModule('/lib/design-schema.ts');
 const {roomDimensions,compileRoomManufacturing}=await vite.ssrLoadModule('/lib/manufacturing/room.ts');
 for(const addition of ['tall','upper']){
  const room=templateRoomDesign(tv,addition),roundtrip=parseDesign('room',JSON.parse(JSON.stringify(room)));
  assert.equal(roundtrip.success,true);
  assert.deepEqual(roundtrip.data,room);
  assert.equal(room.mods.length,2);
  assert.equal(room.mods[0].baseType,'legs');assert.equal(room.mods[0].legCount,6);
  assert.equal(roomDimensions(room.mods[0]).bodyHeight,55);
  const layout=roomLayout(room.mods,room.wallW,room.wallH,room.leftWallW,room.rightWallW);
  assert.equal(layout.collisions.length,0);assert.equal(layout.placements.some(p=>p.outside),false);
  if(addition==='tall')assert.ok(Math.abs(layout.placements[1].bounds.x-(layout.placements[0].bounds.x+180))<1e-8);
  else {assert.ok(Math.abs(layout.placements[1].bounds.y-65)<1e-8);assert.equal(room.mods[1].doors,0)}
  assert.deepEqual(compileRoomManufacturing(room.mods).errors,[]);
 }
 assert.throws(()=>templateRoomDesign({...tv,w:10001}));
});

test('sections, glass and sliding construction survive storage and share cabinet cuts',async()=>{
 const {templateRoomDesign}=await vite.ssrLoadModule('/lib/template-room.ts');
 const {parseDesign}=await vite.ssrLoadModule('/lib/design-schema.ts');
 const {compileRoomManufacturing}=await vite.ssrLoadModule('/lib/manufacturing/room.ts');
 const {compileCabinetManufacturing}=await vite.ssrLoadModule('/lib/manufacturing/cabinet.ts');
 const {roomCabinetInput}=await vite.ssrLoadModule('/lib/room-construction.ts');
 const {productionPanels,productionPlans}=await vite.ssrLoadModule('/lib/manufacturing/production.ts');
 const {constructedRoomMesh}=await vite.ssrLoadModule('/lib/constructed-room-mesh.ts');
 for(const door of ['hinged','sliding','glass','open']){
  const room=templateRoomDesign({...tv,sections:3,door});
  const saved=parseDesign('room',JSON.parse(JSON.stringify(room)));assert.equal(saved.success,true);assert.deepEqual(saved.data,room);
  const m=room.mods[0],cuts=compileRoomManufacturing([{...m,id:'1'}],1.8,.4),expected=compileCabinetManufacturing(roomCabinetInput(m,1.8,.4));
  assert.deepEqual(cuts.errors,[]);assert.equal(cuts.parts.length,expected.parts.length);
  assert.equal(cuts.parts.find(p=>p.name==='Dikey bölme').qty,2);
  assert.equal(cuts.parts.find(p=>p.name==='Ayarlı raf').qty,3);
  for(let i=0;i<cuts.parts.length;i++)for(const field of ['name','qty','w','h','t','material'])assert.equal(cuts.parts[i][field],expected.parts[i][field]);
  const panels=productionPanels(cuts.parts,room.production);assert.ok(panels.every(p=>['panel','back'].includes(p.material)));
  assert.ok(productionPlans(panels,room.production).every(p=>p.plan.impossible===0));
  const mesh=constructedRoomMesh(m,true,1.8,.4),objects=[];mesh.traverse(o=>objects.push(o));
  assert.equal(objects.filter(o=>o.name==='divider').length,2);assert.equal(objects.filter(o=>o.name==='shelf').length,3);
  if(door==='glass'){assert.ok(cuts.glassAreaM2>0);assert.ok(cuts.aluminumProfileMeters>0);assert.equal(objects.filter(o=>o.name==='glass').length,3)}
  if(door==='sliding'){assert.equal(cuts.hingeQty,0);assert.ok(objects.filter(o=>o.name==='sliding-leaf').every(o=>o.rotation.y===0));assert.equal(objects.filter(o=>o.name==='track').length,2)}
  mesh.traverse(o=>{o.geometry?.dispose();if(o.material)for(const mat of Array.isArray(o.material)?o.material:[o.material])mat.dispose()});
 }
});

test('transferred hinged leaves respect production door clearance',async()=>{
 const {templateRoomDesign}=await vite.ssrLoadModule('/lib/template-room.ts');
 const {compileRoomManufacturing}=await vite.ssrLoadModule('/lib/manufacturing/room.ts');
 const {constructedRoomMesh,constructedFrontFaces}=await vite.ssrLoadModule('/lib/constructed-room-mesh.ts');
 const m=templateRoomDesign({...tv,sections:3}).mods[0];
 const cuts=compileRoomManufacturing([{...m,id:'1'}],1.8,.4,.5),leaf=cuts.parts.find(p=>p.name==='Levha kapak');
 assert.ok(Math.abs(leaf.w-(180-4*.5)/3)<1e-8);assert.equal(leaf.h,54);
 const mesh=constructedRoomMesh(m,false,1.8,.4,.5);let panel;mesh.traverse(o=>{if(o.name==='door-panel')panel=o});
 assert.equal(panel.geometry.parameters.width,leaf.w);assert.equal(panel.geometry.parameters.height,leaf.h);
 assert.ok(constructedFrontFaces(m,false,1.8,.4,.5).every(f=>f.points.flat().every(Number.isFinite)));
 mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
});
