import assert from "node:assert/strict";
import test from "node:test";
import {harness} from "./helpers/workflow-harness.mjs";
test("averages recent cited material observations and applies them to pricing",async()=>{
 const h=await harness();try{
  h.state.user=h.user("owner");h.state.user.email="omerlutfiyasar@gmail.com";
  const now=new Date().toISOString();
  for(const pricePerM2 of [400,500,600]){const r=await h.materialMarket.POST(new Request("http://test",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({materialKey:"suntalam_m2",sourceName:"Bayii",sourceUrl:"https://example.com/list",pricePerM2,includesVat:true,observedAt:now})}));assert.equal(r.status,200)}
  const applied=await h.materialMarket.PUT(new Request("http://test",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({materialKey:"suntalam_m2"})}));assert.equal(applied.status,200);assert.equal((await applied.json()).average,500);
  assert.equal(h.db.prepare("SELECT value FROM pricing_settings WHERE key='suntalam_m2'").get().value,500);
  h.state.user=h.user("other");const forbidden=await h.materialMarket.GET();assert.equal(forbidden.status,403);
 }finally{await h.close()}
});
