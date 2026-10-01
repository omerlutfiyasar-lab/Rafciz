import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {fileURLToPath} from "node:url";

test("photo scene positions measured 3D cabinets and distinguishes doors, shelves and support",async()=>{
 const root=fileURLToPath(new URL("..",import.meta.url));
 const vite=await createServer({appType:"custom",configFile:false,root,server:{middlewareMode:true}});
 try{
  const {buildPhotoRoomScene,disposePhotoRoomScene}=await vite.ssrLoadModule("/lib/photo-room-3d.ts");
  const m={id:1,type:"base",name:"Dolap",w:80,h:90,d:55,color:"#b8aa99",doors:2,shelves:2,drawers:2,drawerFront:"external",drawerZone:"bottom",baseType:"legs",baseHeight:10,legCount:4,offset:0};
  const layout=[{m,x:20,y:25,width:40,height:50}];
  const closed=buildPhotoRoomScene(layout,undefined,false),group=closed.children.find(child=>child.type==="Group");
  assert.ok(group);assert.equal(group.position.x,40);assert.equal(group.position.y,25);
  const closedMeshes=group.children.filter(child=>child.type==="Mesh");
  assert.ok(closedMeshes.length>=12);
  const open=buildPhotoRoomScene(layout,undefined,true),openGroup=open.children.find(child=>child.type==="Group");
  assert.ok(openGroup.children.some(child=>child.type==="Group"),"open doors rotate from a hinge group");
  assert.equal(openGroup.children.filter(child=>child.type==="Group").length,2,"two door leaves rotate independently");
  disposePhotoRoomScene(closed);disposePhotoRoomScene(open);
 }finally{await vite.close()}
});
