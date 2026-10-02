import {z} from "zod";
import {packPanels} from "../../app/panel-pack";
import type {RoomPart} from "./room";

const size=z.number().finite().positive().max(1000);
export const productionSchema=z.object({
  sheetW:size, sheetH:size, backSheetW:size, backSheetH:size,
  thickness:size.max(5),backThickness:size.max(3),doorGap:z.number().finite().min(0).max(2),
  kerf:z.number().finite().min(0).max(2),margin:z.number().finite().min(0).max(10),
  grain:z.boolean(),
  overrides:z.record(z.string().max(200),z.object({w:size.optional(),h:size.optional(),grain:z.enum(["length","width","free"]).optional()})).refine(v=>Object.keys(v).length<=10000),
});
export type ProductionSettings=z.infer<typeof productionSchema>;
export const defaultProduction:ProductionSettings={sheetW:210,sheetH:280,backSheetW:210,backSheetH:280,thickness:1.8,backThickness:1.8,doorGap:.3,kerf:.4,margin:1,grain:true,overrides:{}};
export type CutPanel=RoomPart & {id:string;grain:"length"|"width"|"free";modified:boolean;originalW:number;originalH:number};

/** Each physical piece has a stable identity; overrides never modify cabinet geometry. */
export function productionPanels(parts:RoomPart[],settings:ProductionSettings):CutPanel[]{
  return parts.filter(p=>!p.material||p.material==="panel"||p.material==="back").flatMap(part=>Array.from({length:part.qty},(_,i)=>{
    const id=`${part.moduleId}:${part.name}:${i+1}`,override=settings.overrides[id];
    return {...part,qty:1,id,name:`${part.name} ${i+1}`,originalW:part.w,originalH:part.h,
      w:override?.w??part.w,h:override?.h??part.h,
      grain:override?.grain??(settings.grain&&part.name!=="Arkalık"&&part.name!=="Çekmece tabanı"?"length":"free"),
      modified:override?.w!==undefined||override?.h!==undefined};
  }));
}
export function productionPlans(panels:CutPanel[],settings:ProductionSettings){
  const groups=new Map<string,CutPanel[]>();
  for(const panel of panels){const thin=panel.name.startsWith("Arkalık ")||panel.name.startsWith("Çekmece tabanı "),key=`${thin?"İnce levha":"Gövde"} · ${panel.t*10} mm`;groups.set(key,[...(groups.get(key)??[]),panel]);}
  return [...groups].map(([key,items])=>{
    const isBack=key.startsWith("İnce levha"),sheetW=isBack?settings.backSheetW:settings.sheetW,sheetH=isBack?settings.backSheetH:settings.sheetH;
    const plan=packPanels(items.map(p=>({name:p.id,qty:1,w:p.grain==="length"?p.h:p.w,h:p.grain==="length"?p.w:p.h,grain:p.grain!=="free"})),sheetW,sheetH,settings.kerf,settings.margin);
    return {key,items,sheetW,sheetH,plan,isBack};
  });
}
