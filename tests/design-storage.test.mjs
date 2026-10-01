import test from 'node:test';import assert from 'node:assert/strict';import {harness} from './helpers/workflow-harness.mjs';
const room={wallW:420,wallH:260,leftWallW:300,rightWallW:280,leftWall:true,rightWall:true,mods:[]};
const rack={kind:'single',w:90,h:240,d:35,t:1.8,back:true,plinth:true,plinthH:8,tone:'#8a4d27',angle:22,shelves:[{gap:34,angle:0}],photoPlacement:{x:22,y:10,scale:48,turn:18,tone:'#8a4d27'}};
const cabinet={type:'wardrobe',door:'hinged',w:180,h:240,d:60,t:1.8,shelves:2,dividers:1,doorCount:2,hanger:false,doorsOpen:true,tone:'#8a4d27',glassTone:'#aed9e8',slideSystem:'bottom',slideOverlap:3,trackDrop:4,trackCount:2,drawerRail:'white',drawerGap:1.25,drawerCost:180,drawerLength:50,shelfLevels:[40,80],drawerGroups:[{id:1,qty:3,section:1,level:0},{id:2,qty:1,section:2,level:50}]};
async function write(h,actor,data,update=false,photo){h.state.user=actor?h.user(actor):null;const f=new FormData();f.append('metadata',JSON.stringify(data));if(photo)f.append('photo',photo,'test.png');const r=await h.designs[update?'PUT':'POST'](new Request('http://test/api/designs',{method:update?'PUT':'POST',body:f}));return {status:r.status,body:await r.json()}}
async function read(h,actor,id){h.state.user=actor?h.user(actor):null;const r=await h.designs.GET(new Request(`http://test/api/designs${id?'?id='+id:''}`));return {status:r.status,body:await r.json()}}
test('designs preserve independent drawers, enforce ownership, and reject stale saves',async()=>{const h=await harness();try{
 const payload={kind:'cabinet',name:'Sağda bir solda üç',data:cabinet};assert.equal((await write(h,null,payload)).status,401);
 const first=await write(h,'owner',payload);assert.equal(first.status,200);const id=first.body.id;
 const restored=await read(h,'owner',id);assert.deepEqual(restored.body.design.data,cabinet);assert.equal(restored.body.design.revision,1);
 assert.equal((await read(h,'stranger',id)).status,404);assert.equal((await read(h,'stranger')).body.designs.length,0);
 assert.equal((await write(h,'stranger',{...payload,id,revision:1},true)).status,404);
 const updated=await write(h,'owner',{...payload,id,revision:1,data:{...cabinet,w:200}},true);assert.equal(updated.status,200);assert.equal(updated.body.revision,2);
 assert.equal((await write(h,'owner',{...payload,id,revision:1},true)).status,409);assert.equal((await read(h,'owner',id)).body.design.data.w,200);
 const copy=await write(h,'owner',payload);assert.equal(copy.status,200);assert.notEqual(copy.body.id,id);assert.equal((await read(h,'owner')).body.designs.length,2);
 assert.equal((await write(h,'owner',{...payload,data:{...cabinet,w:-10}})).status,400);
 assert.equal((await write(h,'owner',{...payload,data:{...cabinet,shelves:3}})).status,400);
 assert.equal((await write(h,'owner',{...payload,data:{...cabinet,drawerGroups:[cabinet.drawerGroups[0],cabinet.drawerGroups[0]]}})).status,400);
 }finally{await h.close()}});
test('empty rooms survive; photos remain private and invalid files are rejected',async()=>{const h=await harness();try{
 const payload={kind:'room',name:'Boş oda',data:room};const empty=await write(h,'owner',payload);assert.equal(empty.status,200);assert.deepEqual((await read(h,'owner',empty.body.id)).body.design.data.mods,[]);
 const fake=new Blob(['not a png'],{type:'image/png'});assert.equal((await write(h,'owner',payload,false,fake)).status,400);
 const bytes=new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZWkAAAAASUVORK5CYII=','base64'));const photo=new Blob([bytes],{type:'image/png'});const first=await write(h,'owner',payload,false,photo);assert.equal(first.status,200);
 const id=first.body.id;h.state.user=h.user('stranger');assert.equal((await h.designPhotos.GET(new Request('http://test/api/designs/photo?id='+id))).status,404);
 h.state.user=h.user('owner');const response=await h.designPhotos.GET(new Request('http://test/api/designs/photo?id='+id));assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.deepEqual(new Uint8Array(await response.arrayBuffer()),bytes);
 const removed=await write(h,'owner',{...payload,id,revision:1,removePhoto:true},true);assert.equal(removed.status,200);assert.equal(h.media.size,0);assert.equal((await read(h,'owner',id)).body.design.photo,'');
 }finally{await h.close()}});
test('rack photo and placement survive save, read and private access',async()=>{const h=await harness();try{
 const bytes=new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZWkAAAAASUVORK5CYII=','base64'));
 const payload={kind:'rack',name:'Dükkândaki raf',data:rack};
 const first=await write(h,'owner',payload,false,new Blob([bytes],{type:'image/png'}));assert.equal(first.status,200);
 const id=first.body.id,opened=await read(h,'owner',id);assert.deepEqual(opened.body.design.data,rack);
 assert.match(opened.body.design.photo,/^\/api\/designs\/photo\?/);
 h.state.user=h.user('stranger');assert.equal((await h.designPhotos.GET(new Request('http://test/api/designs/photo?id='+id))).status,404);
 h.state.user=h.user('owner');const image=await h.designPhotos.GET(new Request('http://test/api/designs/photo?id='+id));assert.equal(image.status,200);assert.deepEqual(new Uint8Array(await image.arrayBuffer()),bytes);
 const removed=await write(h,'owner',{...payload,id,revision:1,removePhoto:true},true);assert.equal(removed.status,200);assert.equal((await read(h,'owner',id)).body.design.photo,'');
 }finally{await h.close()}});
