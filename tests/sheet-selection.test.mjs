import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {fileURLToPath} from "node:url";

test("automatic stock compares purchased area while manual selection is preserved",async()=>{
 const root=fileURLToPath(new URL("..",import.meta.url));
 const vite=await createServer({appType:"custom",configFile:false,root,server:{middlewareMode:true}});
 try{
  const {chooseSheet}=await vite.ssrLoadModule("/lib/sheet-selection.ts");
  const wide=[{name:"Geniş parça",qty:1,w:320,h:170,grain:true}];
  assert.equal(chooseSheet(wide,"auto").selected.id,"366x183");
  assert.equal(chooseSheet(wide,"210x280").selected.plan.impossible,1);
  const compact=[{name:"Raf",qty:4,w:100,h:100,grain:true}];
  assert.equal(chooseSheet(compact,"auto").selected.id,"210x280");
  assert.equal(chooseSheet(compact,"366x183").selected.id,"366x183");
 }finally{await vite.close()}
});
