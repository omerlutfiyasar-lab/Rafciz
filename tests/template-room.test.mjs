import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
const vite=await createServer({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,appType:'custom',server:{middlewareMode:true}});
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

test('unsupported interior and door systems never silently become a different cabinet',async()=>{
 const {templateRoomDesign}=await vite.ssrLoadModule('/lib/template-room.ts');
 for(const change of [{sections:3},{door:'sliding'},{door:'glass'}]){
  const model={...tv,...change},before=JSON.stringify(model);
  assert.throws(()=>templateRoomDesign(model),/henüz aktarılamıyor/);
  assert.equal(JSON.stringify(model),before);
 }
});
