export type PackPart={name:string;qty:number;w:number;h:number;grain?:boolean};
export type PackedPart={name:string,w:number,h:number,x:number,y:number,board:number,rotated:boolean};
type Free={x:number,y:number,w:number,h:number};
export function packPanels(parts:PackPart[],sheetW:number,sheetH:number,kerf=.4,margin=1){
 const invalid=()=>({placed:[] as PackedPart[],count:0,waste:0,used:0,total:0,impossible:Math.max(1,parts.length),error:"Plaka, parça ölçüleri ve adetleri geçerli olmalı; en fazla 10000 parça hesaplanabilir."});
 if(![sheetW,sheetH,kerf,margin].every(Number.isFinite)||sheetW<=0||sheetH<=0||kerf<0||margin<0||sheetW<=2*margin||sheetH<=2*margin)return invalid();
 let totalParts=0;
 for(const part of parts){if(!Number.isInteger(part.qty)||part.qty<0||!Number.isFinite(part.w)||!Number.isFinite(part.h)||part.w<=0||part.h<=0)return invalid();totalParts+=part.qty;if(totalParts>10000)return invalid()}
 const items=parts.flatMap(p=>Array.from({length:p.qty},()=>({...p,qty:1}))).sort((a,b)=>b.w*b.h-a.w*a.h);
 const boards:Free[][]=[],placed:PackedPart[]=[];let impossible=0;
 for(const item of items){let done=false;
  const usableW=sheetW-2*margin,usableH=sheetH-2*margin;
  if(!(item.w<=usableW&&item.h<=usableH)&&!(!item.grain&&item.h<=usableW&&item.w<=usableH)){impossible++;continue}
  const existingBoards=boards.length;
  for(let b=0;b<=existingBoards&&!done;b++){if(b===boards.length)boards.push([{x:margin,y:margin,w:usableW,h:usableH}]);const spaces=boards[b];let best=-1,rotated=false,score=Infinity;
   for(let i=0;i<spaces.length;i++)for(const rot of item.grain?[false]:[false,true]){const w=rot?item.h:item.w,h=rot?item.w:item.h;if(w<=spaces[i].w&&h<=spaces[i].h){const waste=spaces[i].w*spaces[i].h-w*h;if(waste<score){score=waste;best=i;rotated=rot}}}
   if(best<0)continue;const f=spaces.splice(best,1)[0],w=rotated?item.h:item.w,h=rotated?item.w:item.h;placed.push({name:item.name,w,h,x:f.x,y:f.y,board:b,rotated});const right={x:f.x+w+kerf,y:f.y,w:f.w-w-kerf,h};const below={x:f.x,y:f.y+h+kerf,w:f.w,h:f.h-h-kerf};if(right.w>0&&right.h>0)spaces.push(right);if(below.w>0&&below.h>0)spaces.push(below);spaces.sort((a,c)=>a.w*a.h-c.w*c.h);done=true;
  }if(!done)impossible++;
 }
 while(boards.length&&placed.every(p=>p.board!==boards.length-1))boards.pop();
 const count=boards.length,used=placed.reduce((s,p)=>s+p.w*p.h,0),total=count*sheetW*sheetH,waste=total?Math.max(0,(total-used)/total*100):0;
 return{placed,count,waste,used,total,impossible};
}
