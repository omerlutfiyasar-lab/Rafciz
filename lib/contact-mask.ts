const patterns=[
 /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
 /(?:https?:\/\/|www\.)[^\s]+/gi,
 /\bTR\s?\d{2}(?:\s?\d){22}\b/gi,
 /(?:\+?\d[\d\s().-]{8,}\d)/g,
];

export function maskContactInfo(value:string){
 let text=value,masked=false;
 for(const pattern of patterns)text=text.replace(pattern,()=>{masked=true;return "[iletişim bilgisi gizlendi]"});
 return {text,masked};
}
