import {designKinds,parseDesign,type DesignKind} from "./design-schema";

export function parseDesignBackup(value:unknown,expectedKind:DesignKind){
  if(!value||typeof value!=="object")throw Error("Geçerli bir Furnecto yedeği seçin.");
  const x=value as Record<string,unknown>;
  if(x.format!=="rafciz-design"||x.version!==1||!designKinds.includes(x.kind as DesignKind))throw Error("Yedek biçimi veya sürümü desteklenmiyor.");
  if(x.kind!==expectedKind)throw Error("Bu yedek başka bir tasarım ekranına ait.");
  const parsed=parseDesign(expectedKind,x.data);
  if(!parsed.success)throw Error("Yedekteki tasarım ölçüleri geçersiz.");
  if(typeof x.name!=="string"||x.name.trim().length<2||x.name.length>120)throw Error("Yedekteki tasarım adı geçersiz.");
  const photo=x.photo??"";
  if(typeof photo!=="string"||photo.length>12*1024*1024||(photo!==""&&(!["room","rack"].includes(expectedKind)||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(photo))))throw Error("Yedekteki fotoğraf geçersiz.");
  return {kind:expectedKind,name:x.name.trim(),data:parsed.data,photo};
}
