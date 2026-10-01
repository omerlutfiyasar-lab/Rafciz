import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {fileURLToPath} from "node:url";

test("photo perspective maps the image rectangle to calibrated wall corners",async()=>{
 const root=fileURLToPath(new URL("..",import.meta.url));
 const vite=await createServer({appType:"custom",configFile:false,root,server:{middlewareMode:true}});
 try{
  const {DEFAULT_PHOTO_QUAD,isValidPhotoQuad,mapPhotoPoint,solvePhotoHomography}=await vite.ssrLoadModule("/lib/photo-perspective.ts");
  const {parseDesign}=await vite.ssrLoadModule("/lib/design-schema.ts");
  const target=[{x:.12,y:.18},{x:.86,y:.08},{x:.93,y:.88},{x:.05,y:.96}];
  assert.equal(isValidPhotoQuad(target),true);
  const transform=solvePhotoHomography(DEFAULT_PHOTO_QUAD,target);
  for(let index=0;index<4;index++){
   const actual=mapPhotoPoint(DEFAULT_PHOTO_QUAD[index],transform);
   assert.ok(Math.abs(actual.x-target[index].x)<1e-8);
   assert.ok(Math.abs(actual.y-target[index].y)<1e-8);
  }
  assert.equal(isValidPhotoQuad([{x:0,y:0},{x:1,y:1},{x:1,y:0},{x:0,y:1}]),false,"crossed handles are rejected");
  assert.equal(isValidPhotoQuad(undefined),false,"old saved designs without calibration stay valid");
  const design={wallW:400,wallH:250,leftWallW:250,rightWallW:250,leftWall:true,rightWall:true,mods:[]};
  assert.equal(parseDesign("room",design).success,true,"saved designs without photo calibration remain compatible");
  assert.equal(parseDesign("room",{...design,photoPerspective:target}).success,true);
  assert.equal(parseDesign("room",{...design,photoPerspective:[{x:0,y:0},{x:1,y:1},{x:1,y:0},{x:0,y:1}]}).success,false);
 }finally{await vite.close()}
});
