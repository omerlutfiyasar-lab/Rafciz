import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {fileURLToPath} from "node:url";

test("3D export renders at target resolution and restores the interactive renderer",async()=>{
  const root=fileURLToPath(new URL("..",import.meta.url));
  const vite=await createServer({appType:"custom",configFile:false,root,server:{middlewareMode:true}});
  const original=globalThis.document;
  try{
    const {renderThreePng}=await vite.ssrLoadModule("/lib/render-export.ts");
    const calls=[];
    const canvas={width:0,height:0,getContext:()=>({drawImage:(_source,x,y,w,h)=>calls.push(["draw",x,y,w,h])}),toBlob:callback=>callback(new Blob(["png"],{type:"image/png"}))};
    globalThis.document={createElement:()=>canvas};
    const renderer={domElement:{},getSize:v=>v.set(560,560),getPixelRatio:()=>2,setPixelRatio:v=>calls.push(["ratio",v]),setSize:(w,h)=>calls.push(["size",w,h]),render:()=>calls.push(["render"])};
    const camera={aspect:1,updateProjectionMatrix:()=>calls.push(["aspect"])};
    const blob=await renderThreePng(renderer,{},camera,1600,1200);
    assert.equal(blob.type,"image/png");assert.equal(canvas.width,1600);assert.equal(canvas.height,1200);
    assert.deepEqual(calls.filter(x=>x[0]==="size"),[["size",1600,1200],["size",560,560]]);
    assert.deepEqual(calls.find(x=>x[0]==="draw"),["draw",0,0,1600,1200]);
    assert.equal(camera.aspect,1);
  }finally{globalThis.document=original;await vite.close()}
});
