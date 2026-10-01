import {packPanels,type PackPart} from "../app/panel-pack";

export const standardSheets=[
  {id:"210x280",w:210,h:280},
  {id:"366x183",w:366,h:183},
] as const;
export type SheetChoice="auto"|(typeof standardSheets)[number]["id"];

/** Prefer feasible stock with the least purchased area, then the fewest sheets. */
export function chooseSheet(parts:PackPart[],choice:SheetChoice,kerf=.4,margin=1){
  const candidates=standardSheets.map(sheet=>({...sheet,plan:packPanels(parts,sheet.w,sheet.h,kerf,margin)}));
  const selected=choice==="auto"?[...candidates].sort((a,b)=>a.plan.impossible-b.plan.impossible||a.plan.total-b.plan.total||a.plan.count-b.plan.count||a.plan.waste-b.plan.waste)[0]:candidates.find(sheet=>sheet.id===choice)!;
  return {selected,candidates};
}
