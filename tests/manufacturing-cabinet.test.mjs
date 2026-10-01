import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });
after(() => vite.close());

test("render door positions use cut sizes, 3 mm gaps and the requested sliding overlap", async () => {
  const {cabinetDoorLayout,compileCabinetManufacturing}=await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const input={door:"hinged",w:180,h:240,d:60,t:1.8,shelves:2,dividers:1,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Ray",drawerGroups:[],backThickness:1.8};
  const leaves=cabinetDoorLayout(input,240),cuts=compileCabinetManufacturing(input);
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
  close(leaves[0].x-leaves[0].width/2,-90+.3);
  close(leaves[1].x-leaves[1].width/2-(leaves[0].x+leaves[0].width/2),.3);
  close(leaves[1].x+leaves[1].width/2,90-.3);
  close(leaves[0].bottom+leaves[0].height,239.7);
  close(leaves[0].height,cuts.parts.find(p=>p.id==="door").h);
  close(cuts.parts.find(p=>p.id==="shelf").h,58.2);
  close(cuts.parts.find(p=>p.id==="divider").w,58.2);
  const sliding=cabinetDoorLayout({...input,door:"sliding"},240);
  close(sliding[0].x-sliding[0].width/2,-90);
  close(sliding[1].x+sliding[1].width/2,90);
  close(sliding[0].x+sliding[0].width/2-(sliding[1].x-sliding[1].width/2),3);
  close(sliding[0].bottom,2);
});

test("compiles cabinet panels, drawers and hinges from one model", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result = compileCabinetManufacturing({ door:"hinged",w:180,h:240,d:60,t:1.8,shelves:4,dividers:1,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Beyaz standart ray",drawerGroups:[{id:1,qty:2,section:1,level:2}] });
  assert.equal(result.sections, 2);
  assert.equal(result.sectionWidth, 87.3);
  assert.equal(result.drawers, 2);
  assert.equal(result.hingeQty, 10);
  assert.equal(result.parts.find((part) => part.id === "shelf")?.qty, 8);
  assert.equal(result.parts.find((part) => part.id === "drawer-runner-1")?.qty, 2);
  assert.deepEqual(result.errors, []);
});

test("adds a measured base and visible drawer fronts to the selected door section", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result = compileCabinetManufacturing({ door:"hinged",w:180,h:240,d:60,t:1.8,shelves:0,dividers:1,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Beyaz standart ray",baseType:"plinth",baseHeight:10,drawerGroups:[{id:8,qty:2,section:1,level:0,front:"external"}] });
  assert.equal(result.bodyHeight, 230);
  assert.equal(result.supportHeight, 10);
  assert.equal(result.parts.find((part) => part.id === "side")?.h, 230);
  assert.equal(result.parts.find((part) => part.id === "back")?.h, 230);
  assert.equal(result.parts.find((part) => part.id === "plinth-front")?.qty, 2);
  assert.equal(result.parts.find((part) => part.id === "drawer-front-8")?.name, "Dış çekmece klapası");
  const doors=result.parts.filter((part) => part.id.startsWith("door-"));
  assert.deepEqual(doors.map((part) => Number(part.h.toFixed(1))).sort((a,b)=>a-b), [192.5,229.4]);
  assert.equal(result.hingeQty, 9);
  assert.deepEqual(result.errors, []);
});

test("counts legs and blocks exterior drawers behind sliding doors", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result = compileCabinetManufacturing({ door:"sliding",w:120,h:220,d:60,t:1.8,shelves:0,dividers:0,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Ray",baseType:"legs",baseHeight:12,legCount:6,drawerGroups:[{id:1,qty:1,section:1,level:0,front:"external"}] });
  assert.equal(result.bodyHeight, 208);
  assert.equal(result.legQty, 6);
  assert.ok(result.errors.some((message) => message.includes("sürgülü")));
});

test("cuts 4, 8 and 18 mm backs by their real mounting method", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const input={door:"open",w:80,h:200,d:50,t:1.8,shelves:0,dividers:0,doorCount:1,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:40,drawerRailName:"Ray",baseType:"plinth",baseHeight:10,drawerGroups:[]};
  const back4=compileCabinetManufacturing({...input,backThickness:.4}).parts.find(part=>part.id==="back");
  const back8=compileCabinetManufacturing({...input,backThickness:.8}).parts.find(part=>part.id==="back");
  const back18=compileCabinetManufacturing({...input,backThickness:1.8}).parts.find(part=>part.id==="back");
  assert.deepEqual({h:back4.h,w:back4.w,t:back4.t},{h:190,w:80,t:.4});
  assert.deepEqual({h:Number(back8.h.toFixed(1)),w:Number(back8.w.toFixed(1)),t:back8.t},{h:187.2,w:78.2,t:.8});
  assert.deepEqual({h:Number(back18.h.toFixed(1)),w:Number(back18.w.toFixed(1)),t:back18.t},{h:186.4,w:76.4,t:1.8});
});

test("cuts aluminum profiles and glass separately for framed sliding doors", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result=compileCabinetManufacturing({door:"sliding",doorLeafMaterial:"aluminumGlass",w:240,h:240,d:65,t:1.8,shelves:0,dividers:0,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Ray",baseType:"plinth",baseHeight:10,frameFace:4.5,frameDepth:2,glassInset:3.5,glassThickness:.4,drawerGroups:[]});
  const vertical=result.parts.find(part=>part.id==="door-profile-v");
  const horizontal=result.parts.find(part=>part.id==="door-profile-h");
  const glass=result.parts.find(part=>part.id==="door-glass");
  assert.deepEqual({qty:vertical.qty,w:vertical.w,h:vertical.h,t:vertical.t,material:vertical.material},{qty:4,w:4.5,h:226,t:2,material:"aluminum"});
  assert.deepEqual({qty:horizontal.qty,w:horizontal.w,h:horizontal.h,t:horizontal.t,material:horizontal.material},{qty:4,w:121.5,h:4.5,t:2,material:"aluminum"});
  assert.deepEqual({qty:glass.qty,w:glass.w,h:glass.h,t:glass.t,material:glass.material},{qty:2,w:114.5,h:219,t:.4,material:"glass"});
  assert.equal(Number(result.aluminumProfileMeters.toFixed(2)),13.9);
  assert.equal(Number(result.glassAreaM2.toFixed(4)),5.0151);
  assert.deepEqual(result.errors,[]);
});

test("keeps sliding board doors at 18 mm independently of body thickness", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result=compileCabinetManufacturing({door:"sliding",doorLeafMaterial:"panel18",w:160,h:210,d:60,t:2.5,shelves:0,dividers:0,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerLength:50,drawerRailName:"Ray",drawerGroups:[]});
  const door=result.parts.find(part=>part.id==="door");
  assert.equal(door.t,1.8);
  assert.equal(door.material,"panel");
  assert.equal(door.name,"18 mm levha sürgü kapak");
});

test("calculates an 80 cm drawer from inner width, total rail gap and two sides", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result=compileCabinetManufacturing({door:"hinged",w:80,h:85,d:58,t:1.8,shelves:0,dividers:0,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:1.25,drawerSideHeight:14,drawerInnerHeightOffset:2,drawerLength:50,drawerRailName:"Tek açılım beyaz ray",drawerGroups:[{id:1,qty:1,section:1,level:0,front:"external",frontWidthMode:"door",frontHeight:18}]});
  const side=result.parts.find(part=>part.id==="drawer-side-1");
  const inner=result.parts.find(part=>part.id==="drawer-rail-1");
  const bottom=result.parts.find(part=>part.id==="drawer-bottom-1");
  const face=result.parts.find(part=>part.id==="drawer-front-1");
  assert.equal(result.sectionWidth,76.4);
  assert.deepEqual({w:side.w,h:side.h,qty:side.qty},{w:50,h:14,qty:2});
  assert.deepEqual({w:Number(inner.w.toFixed(1)),h:inner.h,qty:inner.qty},{w:70.3,h:12,qty:2});
  assert.deepEqual({w:Number(bottom.w.toFixed(1)),h:bottom.h,t:bottom.t},{w:73.9,h:50,t:.8});
  assert.deepEqual({w:Number(face.w.toFixed(1)),h:face.h},{w:79.4,h:18});
  assert.match(face.note,/kapakla aynı ön düzlem/);
  assert.deepEqual(result.errors,[]);
});

test("uses 1 cm total rail allowance for the Samet soft-close drawer rule", async () => {
  const { compileCabinetManufacturing } = await vite.ssrLoadModule("/lib/manufacturing/cabinet.ts");
  const result=compileCabinetManufacturing({door:"hinged",w:80,h:85,d:58,t:1.8,shelves:0,dividers:0,doorCount:2,slideOverlap:3,trackDrop:4,trackCount:2,drawerGap:.5,drawerSideHeight:14,drawerInnerHeightOffset:2,drawerLength:50,drawerRailName:"Samet frenli gizli ray",drawerGroups:[{id:1,qty:1,section:1,level:2}]});
  const inner=result.parts.find(part=>part.id==="drawer-rail-1");
  const bottom=result.parts.find(part=>part.id==="drawer-bottom-1");
  assert.equal(Number(inner.w.toFixed(1)),71.8);
  assert.equal(Number(bottom.w.toFixed(1)),75.4);
});
