import assert from "node:assert/strict";
import test from "node:test";
import { harness } from "./helpers/workflow-harness.mjs";

test("prices a room from its compiled modules and hardware", async () => {
  const h = await harness();
  try {
    const now = new Date().toISOString();
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    for (const [key, value] of [["suntalam_m2",1000],["back_m2",500],["pvc_1_m",20],["hinge_soft",100],["shelf_pin",5],["confirmat_screw",3],["handle",20],["rail_white",180],["drawer_box_supply",75],["cut_piece",10],["labor_hour",100],["labor_hours_per_m2",.2],["installation",250],["transport",300]]) {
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
    // Multi-start nesting fits the same verified parts into one body sheet.
    assert.equal(body.sheetPlan.bodySheets,1);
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

test("does not present an incomplete price as a production-ready quote", async () => {
  const h=await harness();
  try {
    const now=new Date().toISOString();
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run("suntalam_m2",1000,now);
    const response=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"room",modules:[{name:"Alt dolap",type:"base",w:80,h:85,d:58,shelves:1,doors:2,drawers:0}]})}));
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.configured,false);
    assert.equal(body.price,0);
    assert.ok(body.missingPrices.includes("transport"));
    assert.ok(body.missingPrices.includes("hinge_soft"));
    assert.ok(body.missingPrices.includes("pvc_1_m"));
  } finally { await h.close(); }
});

test("prices cabinet legs, exterior drawers and optimized sheets from the compiled model", async () => {
  const h=await harness();
  try {
    const now=new Date().toISOString();
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    for(const[key,value]of [["suntalam_m2",1000],["back_m2",500],["pvc_1_m",20],["hinge_soft",100],["shelf_pin",5],["confirmat_screw",3],["handle",20],["rail_white",180],["drawer_box_supply",75],["leg_unit",80],["cut_piece",10],["labor_hour",100],["labor_hours_per_m2",.2],["installation",250],["transport",300]])h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run(key,value,now);
    const response=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"cabinet",kind:"wardrobe",door:"hinged",width:180,height:240,depth:60,thickness:1.8,shelves:0,dividers:1,doorCount:2,drawerGroups:[{qty:2,section:1,level:0,front:"external"}],drawerGap:1.25,drawerLength:50,drawerRail:"white",baseType:"legs",baseHeight:10,legCount:6,sheetW:210,sheetH:280,kerf:.4,margin:1})}));
    const body=await response.json();
    assert.equal(response.status,200);
    assert.equal(body.quantities.legQty,6);
    assert.equal(body.quantities.drawers,2);
    assert.equal(body.quantities.hingeQty,9);
    assert.equal(body.quantities.handleQty,4);
    assert.ok(body.sheetPlan.bodySheets>0);
    assert.ok(body.breakdown.some(line=>line.name==="Dolap ayağı"&&line.amount===480));
    assert.ok(body.breakdown.some(line=>line.name==="Gerçek plaka firesi"));
    const shortBack=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"cabinet",kind:"wardrobe",door:"hinged",width:180,height:240,depth:60,thickness:1.8,shelves:0,dividers:1,doorCount:2,drawerGroups:[{qty:2,section:1,level:0,front:"external"}],drawerGap:1.25,drawerLength:50,drawerRail:"white",baseType:"legs",baseHeight:10,legCount:6,sheetW:210,sheetH:280,backSheetW:50,backSheetH:50,kerf:.4,margin:1})}));
    assert.equal(shortBack.status,422);
  } finally { await h.close(); }
});

test("requires and prices aluminum profile and glass for framed sliding doors", async () => {
  const h=await harness();
  try {
    const now=new Date().toISOString();
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    for(const[key,value]of [["suntalam_m2",1000],["back_m2",500],["pvc_1_m",20],["confirmat_screw",3],["handle",20],["cut_piece",10],["labor_hour",100],["labor_hours_per_m2",.2],["installation",250],["transport",300]])h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run(key,value,now);
    const payload={source:"cabinet",kind:"wardrobe",door:"sliding",doorLeafMaterial:"aluminumGlass",width:200,height:240,depth:65,thickness:1.8,shelves:0,dividers:0,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGroups:[],baseType:"plinth",baseHeight:10,frameFace:4.5,frameDepth:2,glassInset:3.5,glassThickness:.4,sheetW:210,sheetH:280,kerf:.4,margin:1};
    const missing=await (await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)}))).json();
    assert.ok(missing.missingPrices.includes("aluminum_profile_m"));
    assert.ok(missing.missingPrices.includes("glass_m2"));
    h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run("aluminum_profile_m",250,now);
    h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run("glass_m2",900,now);
    const response=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)}));
    const body=await response.json();
    assert.equal(body.configured,true);
    assert.equal(Number(body.quantities.aluminumProfileMeters.toFixed(2)),13.1);
    assert.equal(Number(body.quantities.glassAreaM2.toFixed(4)),4.1391);
    assert.ok(body.breakdown.some(line=>line.name==="Alüminyum kapak profili"));
    assert.ok(body.breakdown.some(line=>line.name==="Kapak camı"));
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
    const custom=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"room",sheetW:366,sheetH:183,kerf:.4,margin:1,modules:[{name:"Yüksek dolap",type:"base",w:80,h:300,d:58,shelves:1,doors:0,drawers:0}]})}));
    assert.equal(custom.status,200);
    const blocked=await h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"room",modules:[{name:"Çakışan raf",type:"base",w:60,h:85,d:58,shelves:1,doors:0,drawers:3,drawerFront:"external"}]})}));
    assert.equal(blocked.status,422);
  } finally { await h.close(); }
});

test("cabinet pricing rejects collisions and accepts the corrected shelf position", async () => {
 const h=await harness();try {
  h.state.user={id:"admin",email:"omerr_ank@hotmail.com",displayName:"Admin"};
  const payload={source:"cabinet",door:"hinged",width:80,height:200,depth:60,thickness:1.8,shelves:1,shelfLevels:[10],dividers:0,doorCount:2,drawerGap:1.25,drawerLength:50,drawerGroups:[{id:1,qty:2,section:1,level:0,front:"external"}]};
  const price=async data=>h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)}));
  let response=await price(payload);assert.equal(response.status,422);assert.match((await response.json()).error,/Raf ve çekmece/);
  response=await price({...payload,shelfLevels:[60]});assert.equal(response.status,200);
  response=await price({...payload,shelves:2,shelfLevels:[60,60]});assert.equal(response.status,422);assert.match((await response.json()).error,/İki raf/);
  response=await price({...payload,shelves:0,shelfLevels:[],drawerSideHeight:25});assert.equal(response.status,422);assert.match((await response.json()).error,/kutusu yüksekliği/);
  response=await price({...payload,shelves:0,shelfLevels:[],drawerGroups:[{id:1,qty:2,section:1,level:95}]});assert.equal(response.status,422);assert.match((await response.json()).error,/üst paneli/);
 }finally{await h.close()}
});

test('transferred glass and sliding cabinets include special materials and reject invalid construction',async()=>{
 const h=await harness();
 try{
  h.state.user={id:'owner',email:'omerlutfiyasar@gmail.com',displayName:'Owner'};
  const {templateRoomDesign}=await h.vite.ssrLoadModule('/lib/template-room.ts');
  const room=templateRoomDesign({id:'tv',name:'TV',kind:'cabinet',w:180,h:90,d:40,shelves:2,sections:3,door:'glass',tone:'#eeeeee'});
  const request=body=>h.pricing.POST(new Request('http://test/api/pricing',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));
  const input={source:'room',modules:room.mods,production:room.production};
  const first=await(await request(input)).json();
  assert.ok(first.missingPrices.includes('glass_m2'));assert.ok(first.missingPrices.includes('aluminum_profile_m'));
  for(const key of first.missingPrices)h.db.prepare('INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)').run(key,10,new Date().toISOString());
  const priced=await(await request(input)).json();assert.equal(priced.configured,true);assert.ok(priced.quantities.glassAreaM2>0);assert.equal(priced.quantities.shelfPins,24);
  room.mods[0].construction.door='sliding';room.mods[0].construction.doorLeafMaterial='aluminumGlass';
  const sliding=await(await request(input)).json();assert.ok(sliding.missingPrices.includes('sliding_track_m'));
  room.mods[0].construction.sections=-1;assert.equal((await request(input)).status,400);
  const invalid=await h.pricing.POST(new Request('http://test/api/pricing',{method:'POST',body:'{'}));assert.equal(invalid.status,400);
 }finally{await h.close()}
});
