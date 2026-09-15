import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from "vite";

test("masks phone, email, IBAN and links without hiding normal measurements",async()=>{
 const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false}});try{
  const {maskContactInfo}=await vite.ssrLoadModule("/lib/contact-mask.ts");
  const result=maskContactInfo("Ara +90 532 111 22 33, a@b.com, TR12 1234 1234 1234 1234 1234 12 veya https://x.test; ölçü 210x280 cm");
  assert.equal(result.masked,true);assert.equal(result.text.includes("532"),false);assert.equal(result.text.includes("a@b.com"),false);assert.equal(result.text.includes("TR12"),false);assert.equal(result.text.includes("https://"),false);assert.equal(result.text.includes("210x280"),true);
 }finally{await vite.close()}
});
