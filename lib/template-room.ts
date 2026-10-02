import {roomConstructionSchema} from "./room-construction";
import {defaultProduction} from "./manufacturing/production";
import {type RoomDesign,type TemplateDesign} from "./design-schema";
import {fitRoomModule} from "./room-layout";
import {type RoomModule} from "../app/oda-tasarim/page";

export function templateRoomDesign(model:TemplateDesign,addition?:"tall"|"upper"):RoomDesign {
 const wallW=Math.min(10000,Math.max(420,model.w+80)),wallH=Math.min(10000,Math.max(260,model.h+60));
 const first:RoomModule={construction:roomConstructionSchema.parse({sections:model.sections,door:model.kind==="shelf"?"open":model.door}),id:1,name:model.name,type:model.id==="ust-raf"?"wall":model.kind==="shelf"?"shelf":model.h>120?"tall":"base",w:model.w,h:model.h,d:model.d,color:model.tone,doors:model.kind==="shelf"||model.door==="open"?0:model.door==="sliding"?Math.max(2,model.sections):model.sections,shelves:model.shelves,drawers:0,drawerZone:"bottom",offset:0,wall:"back",baseType:model.baseType??"none",baseHeight:model.baseHeight??10,legCount:model.legCount??4};
 const mods:RoomModule[]=[];
 const fitted=fitRoomModule(mods,first,wallW,wallH,300,300);
 if(!fitted)throw Error("Bu model duvara sığmıyor. Ölçülerini kontrol edin.");
 mods.push(fitted);
 if(addition){
  const candidate:RoomModule={...first,construction:undefined,id:2,type:addition==="tall"?"tall":"wall",name:addition==="tall"?"Boy dolap":"Üst raf",w:addition==="tall"?60:model.w,h:addition==="tall"?210:40,d:addition==="tall"?40:30,doors:addition==="tall"?2:0,shelves:addition==="tall"?4:1,baseType:"none",photoX:undefined,photoY:undefined};
  delete candidate.construction;
  const next=fitRoomModule(mods,candidate,wallW,wallH,300,300);
  if(!next)throw Error("Ek modül için çakışmasız alan yok. Model ölçülerini küçültün.");
  mods.push(next);
 }
 return {production:{...defaultProduction,backThickness:.4},wallW,wallH,leftWallW:300,rightWallW:300,leftWall:false,rightWall:false,mods};
}
