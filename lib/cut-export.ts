import type {RoomPart} from "./manufacturing/room";
/** A neutral millimetre cut list, not machine-specific CNC instructions. */
export function roomCutCsv(parts:(RoomPart & {grain?:"length"|"width"|"free"})[],grain=true){
 const cell=(value:string|number)=>`"${String(value).replace(/^[=+@-]/,"'$&").replaceAll('"','""')}"`;
 const rows:[string|number,...(string|number)[]][]=[["Modül","Parça","Adet","Boy mm","En mm","Kalınlık mm","PVC","Damar yönü"]];
 for(const p of parts)rows.push([p.moduleName,p.name,p.qty,Math.round(p.w*1000)/100,Math.round(p.h*1000)/100,Math.round(p.t*1000)/100,p.edge,p.material&&!["panel","back"].includes(p.material)?"Uygulanmaz":p.grain?(p.grain==="free"?"Serbest":p.grain==="width"?"En yönü; döndürme":"Boy yönü; döndürme"):grain&&p.name!=="Arkalık"&&p.name!=="Çekmece tabanı"?"Boy yönü; döndürme":"Serbest"]);
 return "\uFEFF"+rows.map(row=>row.map(cell).join(";")).join("\r\n");
}
