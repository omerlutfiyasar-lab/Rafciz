import assert from 'node:assert/strict';
import test,{after} from 'node:test';
import {createServer} from 'vite';
const vite=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true}});
after(()=>vite.close());
const {resizeRoomModule,roomLayout}=await vite.ssrLoadModule('/lib/room-layout.ts');
const base={id:1,type:'base',w:80,h:85,d:58,offset:0,wall:'back'};
test('resize rejects overlaps and pins legacy neighbours without modifying originals',()=>{
 const modules=[base,{...base,id:2}];
 assert.equal(resizeRoomModule(modules,1,{w:100},420,260,300,300),null);
 const next=resizeRoomModule(modules,1,{w:70},420,260,300,300);
 assert.equal(next[0].w,70);assert.equal(modules[0].w,80);
 assert.equal(roomLayout(next,420,260,300,300).placements[1].bounds.x,-130);
 assert.equal(resizeRoomModule(modules,1,{h:NaN},420,260,300,300),null);
 assert.equal(resizeRoomModule(modules,1,{w:0},420,260,300,300),null);
});
test('resize preserves floor clearance and rejects ceiling, stacked and corner collisions',()=>{
 const upper={...base,id:2,type:'wall',h:40,photoX:0,photoY:135/260*100};
 assert.equal(resizeRoomModule([base,upper],1,{h:90},420,260,300,300),null);
 const short=resizeRoomModule([upper],2,{h:30},420,260,300,300);
 assert.ok(Math.abs(roomLayout(short,420,260,300,300).placements[0].bounds.y-85)<1e-8);
 assert.equal(resizeRoomModule([upper],2,{h:200},420,260,300,300),null);
 const side={...base,id:2,wall:'left',offset:60};
 assert.equal(resizeRoomModule([base,side],1,{d:65},420,260,300,300),null);
});
