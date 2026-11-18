import assert from "node:assert/strict";
import test from "node:test";
import {harness} from "./helpers/workflow-harness.mjs";

test("supports reduce the body; individual cuts, grain and independent back sheets survive save",async()=>{
  const {createServer}=await import("vite");
  const vite=await createServer({configFile:false,appType:"custom",server:{middlewareMode:true}});
  try{
    const {compileRoomManufacturing,roomDimensions}=await vite.ssrLoadModule("/lib/manufacturing/room.ts");
    const {defaultProduction,productionSchema,productionPanels,productionPlans}=await vite.ssrLoadModule("/lib/manufacturing/production.ts");
    const mod={id:"1",name:"Alt",type:"base",w:80,h:85,d:58,doors:2,shelves:1,drawers:0,baseType:"legs",baseHeight:10,legCount:6};
    for (const invalid of [{shelves:-1},{doors:1.5},{drawers:Number.NaN}]) {
      const result=compileRoomManufacturing([{...mod,...invalid}]);
      assert.ok(result.errors.length>0,"invalid quantities must be rejected");
      assert.equal(result.parts.length,0,"invalid quantities must not create cutting parts");
    }
    const model=compileRoomManufacturing([mod]);
    assert.deepEqual(model.errors,[]);assert.equal(model.legQty,6);
    assert.equal(roomDimensions(mod).bodyHeight,75);
    assert.equal(model.parts.find(p=>p.name==="Sol / sağ yan").w,75);
    assert.equal(model.parts.find(p=>p.name==="Arkalık").w,75); // Default 4 mm overlay back spans the full body height.
    assert.equal(model.parts.find(p=>p.name==="Kapak").w,74.4);
    const plinth=compileRoomManufacturing([{...mod,baseType:"plinth"}]);
    assert.equal(plinth.legQty,0);assert.equal(plinth.parts.find(p=>p.name==="Baza ön / arka").qty,2);
    assert.equal(plinth.parts.find(p=>p.name==="Baza yan").w,54.4);
    assert.ok(compileRoomManufacturing([{...mod,baseHeight:90}]).errors.length);
    const settings={...defaultProduction,backSheetW:90,backSheetH:90,overrides:{"1:Sol / sağ yan:1":{w:74,grain:"width"}}};
    const panels=productionPanels(model.parts,settings);
    assert.equal(panels.find(p=>p.id==="1:Sol / sağ yan:1").w,74);
    assert.equal(panels.find(p=>p.id==="1:Sol / sağ yan:2").w,75);
    const plans=productionPlans(panels,settings);
    const back=plans.find(p=>p.isBack);assert.equal(back.sheetW,90);assert.equal(back.plan.count,1);
    const thinSettings={...settings,backSheetW:100,backSheetH:100,margin:1,kerf:.4};
    const back8={...panels.find(p=>p.name.startsWith("Arkalık")),id:"back8",name:"Arkalık 1",w:48,h:90,t:.8,grain:"free"};
    const bottom8={...back8,id:"bottom8",name:"Çekmece tabanı 1"};
    const shared=productionPlans([back8,bottom8],thinSettings);
    assert.equal(shared.length,1,"same 8 mm thin stock shares its cutting plan");
    assert.equal(shared[0].plan.count,1);
    assert.equal(shared[0].sheetW,100);
    for(const group of plans){assert.equal(group.plan.impossible,0);for(const p of group.plan.placed){assert.ok(p.x>=settings.margin&&p.y>=settings.margin);assert.ok(p.x+p.w<=group.sheetW-settings.margin+1e-8);assert.ok(p.y+p.h<=group.sheetH-settings.margin+1e-8)}
      for(const a of group.plan.placed)for(const b of group.plan.placed)if(a!==b&&a.board===b.board)assert.ok(a.x+a.w+settings.kerf<=b.x+1e-8||b.x+b.w+settings.kerf<=a.x+1e-8||a.y+a.h+settings.kerf<=b.y+1e-8||b.y+b.h+settings.kerf<=a.y+1e-8);
    }
    const specimen={...panels[0],w:110,h:60,grain:"length"};
    const narrow={...settings,sheetW:120,sheetH:80};
    assert.equal(productionPlans([specimen],narrow)[0].plan.impossible,1);
    assert.equal(productionPlans([{...specimen,grain:"free"}],narrow)[0].plan.impossible,0);
    assert.equal(productionPlans([{...specimen,grain:"width"}],narrow)[0].plan.impossible,0);
    assert.equal(productionSchema.safeParse({...settings,overrides:{bad:{w:-1}}}).success,false);
    const {parseDesign}=await vite.ssrLoadModule("/lib/design-schema.ts");
    const parsed=parseDesign("room",{production:settings,wallW:420,wallH:260,leftWallW:300,rightWallW:300,leftWall:true,rightWall:true,mods:[{...mod,id:1,color:"#eeeae1",offset:0,drawerZone:"bottom"}]});
    assert.equal(parsed.success,true);assert.deepEqual(parsed.data.production,settings);assert.equal(parsed.data.mods[0].baseHeight,10);
    const {roomCutCsv}=await vite.ssrLoadModule("/lib/cut-export.ts");assert.match(roomCutCsv(panels),/En yönü; döndürme/);assert.match(roomCutCsv(panels),/"740"/);
  }finally{await vite.close()}
});

test("pricing requires leg rates and honors the same cuts and back stock as the report",async()=>{
  const h=await harness();try{
    h.state.user={id:"owner",email:"omerlutfiyasar@gmail.com",displayName:"Owner"};
    const rateKeys=["suntalam_m2","back_m2","pvc_1_m","hinge_soft","shelf_pin","confirmat_screw","handle","cut_piece","labor_hour","labor_hours_per_m2","installation","transport"];
    for(const key of rateKeys)h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run(key,10,new Date().toISOString());
    const production={sheetW:210,sheetH:280,backSheetW:90,backSheetH:90,thickness:1.8,backThickness:1.8,doorGap:.3,kerf:.4,margin:1,grain:true,overrides:{}};
    const input={source:"room",production,modules:[{id:"1",name:"Alt",type:"base",w:80,h:85,d:58,doors:2,shelves:1,drawers:0,baseType:"legs",baseHeight:10,legCount:6}]};
    const post=body=>h.pricing.POST(new Request("http://test/api/pricing",{method:"POST",body:JSON.stringify(body)}));
    let response=await post(input),body=await response.json();assert.equal(body.configured,false);assert.ok(body.missingPrices.includes("leg_unit"));
    h.db.prepare("INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)").run("leg_unit",25,new Date().toISOString());
    response=await post(input);body=await response.json();assert.equal(body.configured,true);assert.equal(body.quantities.legQty,6);assert.equal(body.breakdown.find(x=>x.name==="Dolap ayağı").amount,150);assert.equal(body.sheetPlan.backSheets,1);
    response=await post({...input,production:{...production,backSheetW:50}});assert.equal(response.status,422);
    response=await post({...input,production:{...production,overrides:{"1:Arkalık:1":{w:40,h:40,grain:"free"}},backSheetW:50}});assert.equal(response.status,200);
    response=await post({...input,production:{...production,overrides:{"1:Arkalık:1":{w:-4}}}});assert.equal(response.status,400);
  }finally{await h.close()}
});
