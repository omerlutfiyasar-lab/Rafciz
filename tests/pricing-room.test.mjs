import assert from "node:assert/strict";
import test from "node:test";
import { harness } from "./helpers/workflow-harness.mjs";

test("prices a room from its compiled modules and hardware", async () => {
  const h = await harness();
  try {
    const now = new Date().toISOString();
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    for (const [key, value] of [["suntalam_m2",1000],["back_m2",500],["hinge_soft",100],["shelf_pin",5],["confirmat_screw",3],["handle",20],["rail_white",180],["cut_piece",10],["labor_hour",100],["labor_hours_per_m2",.2],["installation",250],["transport",300]]) {
      h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run(key,value,now);
    }
    const response = await h.pricing.POST(new Request("http://test/api/pricing", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"room",modules:[{name:"Alt dolap",type:"base",w:80,h:85,d:58,shelves:1,doors:2,drawers:2}],thickness:1.8,backThickness:.8,doorGap:.3})}));
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.configured, true);
    assert.equal(body.quantities.hingeQty, 4);
    assert.equal(body.quantities.shelfPins, 4);
    assert.equal(body.quantities.drawers, 2);
    assert.ok(body.cost > 0);
    assert.ok(body.price > body.cost);
    assert.ok(body.breakdown.some((line) => line.name === "Nakliye"));
    assert.ok(body.breakdown.some((line) => line.name === "Gerçek plaka firesi"));
    assert.equal(body.sheetPlan.bodySheets,2);
    assert.equal(body.sheetPlan.backSheets,1);
    assert.ok(body.sheetPlan.wastePercent>0);
    h.state.user=null;
    const publicResponse=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({width:80,height:200})}));
    const publicBody=await publicResponse.json();
    assert.equal(publicBody.cost,undefined);
    assert.deepEqual(publicBody.breakdown,[]);
    assert.ok(publicBody.price>0);
  } finally { await h.close(); }
});

test("refuses a room price when a production part cannot fit the standard sheet", async () => {
  const h=await harness();
  try {
    const now=new Date().toISOString();
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run("suntalam_m2",1000,now);
    const response=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"room",modules:[{name:"Aşırı yüksek dolap",type:"base",w:80,h:300,d:58,shelves:1,doors:0,drawers:0}]})}));
    const body=await response.json();
    assert.equal(response.status,422);
    assert.equal(body.price,0);
    assert.match(body.error,/plakaya sığmıyor/);
  } finally { await h.close(); }
});
