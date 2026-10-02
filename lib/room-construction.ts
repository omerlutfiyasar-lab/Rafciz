import {z} from 'zod';
import type {CabinetManufacturingInput} from './manufacturing/cabinet';
export const roomConstructionSchema=z.object({
 sections:z.number().int().min(1).max(20),
 door:z.enum(['hinged','sliding','glass','open']),
 slideOverlap:z.number().finite().min(0).max(10).default(3),
 trackDrop:z.number().finite().min(0).max(10).default(4),
 trackCount:z.number().int().min(1).max(3).default(2),
 doorLeafMaterial:z.enum(['panel18','aluminumGlass']).default('panel18'),
 frameFace:z.number().finite().positive().max(30).default(4.5),
 frameDepth:z.number().finite().positive().max(10).default(2),
 glassInset:z.number().finite().positive().max(30).default(3.5),
 glassThickness:z.number().finite().positive().max(3).default(.4),
});
export type RoomConstruction=z.infer<typeof roomConstructionSchema>;
export type ConstructedModule={w:number;h:number;d:number;shelves:number;doors:number;drawers:number;construction?:RoomConstruction;baseType?:'none'|'legs'|'plinth';baseHeight?:number;legCount?:number};
export function roomCabinetInput(m:ConstructedModule,t=1.8,backThickness=.4,doorGap=.3):CabinetManufacturingInput {
 const c=m.construction!;
 return {...c,doorGap,w:m.w,h:m.h,d:m.d,t,backThickness,shelves:m.shelves,dividers:c.sections-1,door:m.doors===0?'open':c.door,doorCount:m.doors,drawerGap:1.25,drawerLength:Math.max(1,m.d-5),drawerRailName:'Teleskopik',drawerGroups:[],baseType:m.baseType,baseHeight:m.baseHeight,legCount:m.legCount};
}
