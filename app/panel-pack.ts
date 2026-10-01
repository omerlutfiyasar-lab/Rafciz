export type PackPart={name:string;qty:number;w:number;h:number;grain?:boolean};
export type PackedPart={name:string,w:number,h:number,x:number,y:number,board:number,rotated:boolean};
export type PackResult={placed:PackedPart[];count:number;waste:number;used:number;total:number;impossible:number;attempts:number;minimumByArea:number;error?:string};
type Free={x:number,y:number,w:number,h:number};
type Item=PackPart&{qty:1;order:number};
type Candidate={space:number;rotated:boolean;w:number;h:number;score:number[]};

const positive=(r:Free)=>r.w>1e-9&&r.h>1e-9;
const compareScore=(a:number[],b:number[])=>{for(let i=0;i<a.length;i++){if(a[i]!==b[i])return a[i]-b[i]}return 0};
const validOrientation=(item:Item,space:Free,rotated:boolean)=>{
  const w=rotated?item.h:item.w,h=rotated?item.w:item.h;
  return w<=space.w+1e-9&&h<=space.h+1e-9;
};

function onePass(items:Item[],sheetW:number,sheetH:number,kerf:number,margin:number,split:"wide"|"tall"|"short",scoreKind:number):PackResult{
  const usableW=sheetW-2*margin,usableH=sheetH-2*margin,boards:Free[][]=[],placed:PackedPart[]=[];
  let impossible=0;
  for(const item of items){
    if(!validOrientation(item,{x:0,y:0,w:usableW,h:usableH},false)&&!(!item.grain&&validOrientation(item,{x:0,y:0,w:usableW,h:usableH},true))){impossible++;continue}
    let chosenBoard=-1,chosen:Candidate|undefined;
    for(let board=0;board<boards.length;board++)for(let space=0;space<boards[board].length;space++){
      const free=boards[board][space];
      for(const rotated of item.grain?[false]:[false,true]){
        if(!validOrientation(item,free,rotated))continue;
        const w=rotated?item.h:item.w,h=rotated?item.w:item.h,dw=free.w-w,dh=free.h-h;
        const scores=[
          [free.w*free.h-w*h,Math.min(dw,dh),Math.max(dw,dh),free.y+h,free.x+w],
          [Math.min(dw,dh),Math.max(dw,dh),free.w*free.h-w*h,free.y+h,free.x+w],
          [free.y+h,free.x+w,free.w*free.h-w*h,Math.min(dw,dh)],
          [Math.max(dw,dh),Math.min(dw,dh),free.w*free.h-w*h,free.y+h],
        ][scoreKind];
        const candidate={space,rotated,w,h,score:scores};
        if(!chosen||compareScore(candidate.score,chosen.score)<0){chosen=candidate;chosenBoard=board}
      }
    }
    if(!chosen){
      boards.push([{x:margin,y:margin,w:usableW,h:usableH}]);chosenBoard=boards.length-1;
      const free=boards[chosenBoard][0],orientations=item.grain?[false]:[false,true];
      for(const rotated of orientations){
        if(!validOrientation(item,free,rotated))continue;
        const w=rotated?item.h:item.w,h=rotated?item.w:item.h,dw=free.w-w,dh=free.h-h;
        const score=[Math.min(dw,dh),Math.max(dw,dh),free.w*free.h-w*h];
        if(!chosen||compareScore(score,chosen.score)<0)chosen={space:0,rotated,w,h,score};
      }
    }
    if(!chosen){impossible++;boards.pop();continue}
    const spaces=boards[chosenBoard],free=spaces.splice(chosen.space,1)[0],{w,h}=chosen;
    placed.push({name:item.name,w,h,x:free.x,y:free.y,board:chosenBoard,rotated:chosen.rotated});
    const rightW=free.w-w-kerf,belowH=free.h-h-kerf;
    const useWide=split==="wide"||(split==="short"&&rightW<belowH);
    const additions=useWide
      ?[{x:free.x+w+kerf,y:free.y,w:rightW,h:free.h},{x:free.x,y:free.y+h+kerf,w,h:belowH}]
      :[{x:free.x+w+kerf,y:free.y,w:rightW,h},{x:free.x,y:free.y+h+kerf,w:free.w,h:belowH}];
    spaces.push(...additions.filter(positive));
  }
  const count=boards.length,used=placed.reduce((sum,p)=>sum+p.w*p.h,0),total=count*sheetW*sheetH;
  return{placed,count,waste:total?Math.max(0,(total-used)/total*100):0,used,total,impossible,attempts:1,minimumByArea:0};
}

const contains=(outer:Free,inner:Free)=>outer.x<=inner.x+1e-9&&outer.y<=inner.y+1e-9&&outer.x+outer.w>=inner.x+inner.w-1e-9&&outer.y+outer.h>=inner.y+inner.h-1e-9;
function removeContained(spaces:Free[]){
  return spaces.filter((r,i)=>!spaces.some((other,j)=>i!==j&&contains(other,r)&&(!contains(r,other)||j<i)));
}
/** A panel saw must be able to make each straight cut across the remaining region. */
function canGuillotineCut(parts:PackedPart[],kerf:number):boolean{
  if(parts.length<2)return true;
  for(const axis of ["x","y"] as const){
    const sorted=[...parts].sort((a,b)=>a[axis]-b[axis]);
    let farEdge=-Infinity;
    for(let i=0;i<sorted.length-1;i++){
      farEdge=Math.max(farEdge,sorted[i][axis]+sorted[i][axis==="x"?"w":"h"]);
      if(sorted[i+1][axis]-farEdge>=kerf-1e-9&&canGuillotineCut(sorted.slice(0,i+1),kerf)&&canGuillotineCut(sorted.slice(i+1),kerf))return true;
    }
  }
  return false;
}
/** Tracks all maximal free rectangles; the kerf exclusion is applied around each placed part. */
function maximalPass(items:Item[],sheetW:number,sheetH:number,kerf:number,margin:number,scoreKind:number):PackResult{
  const usable={x:margin,y:margin,w:sheetW-2*margin,h:sheetH-2*margin},boards:Free[][]=[],placed:PackedPart[]=[];
  let impossible=0;
  for(const item of items){
    if(!validOrientation(item,usable,false)&&!(!item.grain&&validOrientation(item,usable,true))){impossible++;continue}
    let boardIndex=-1,chosen:Candidate|undefined;
    const find=(spaces:Free[],board:number)=>{
      for(let space=0;space<spaces.length;space++)for(const rotated of item.grain?[false]:[false,true]){
        const free=spaces[space];if(!validOrientation(item,free,rotated))continue;
        const w=rotated?item.h:item.w,h=rotated?item.w:item.h,dw=free.w-w,dh=free.h-h;
        const score=[
          [free.w*free.h-w*h,Math.min(dw,dh),Math.max(dw,dh),board,free.y,free.x],
          [Math.min(dw,dh),Math.max(dw,dh),free.w*free.h-w*h,board,free.y,free.x],
          [free.y+h,free.x+w,free.w*free.h-w*h,board],
          [Math.max(dw,dh),Math.min(dw,dh),free.w*free.h-w*h,board,free.y],
        ][scoreKind];
        if(!chosen||compareScore(score,chosen.score)<0){chosen={space,rotated,w,h,score};boardIndex=board}
      }
    };
    boards.forEach((spaces,index)=>find(spaces,index));
    if(!chosen){boardIndex=boards.length;boards.push([usable]);find(boards[boardIndex],boardIndex)}
    if(!chosen){impossible++;boards.pop();continue}
    const {space,w,h,rotated}=chosen as Candidate,free=boards[boardIndex][space],x=free.x,y=free.y;
    placed.push({name:item.name,w,h,x,y,board:boardIndex,rotated});
    const left=x-kerf,right=x+w+kerf,top=y-kerf,bottom=y+h+kerf;
    const next:Free[]=[];
    for(const r of boards[boardIndex]){
      const rx=r.x+r.w,ry=r.y+r.h;
      if(left>=rx-1e-9||right<=r.x+1e-9||top>=ry-1e-9||bottom<=r.y+1e-9){next.push(r);continue}
      if(left>r.x+1e-9)next.push({x:r.x,y:r.y,w:left-r.x,h:r.h});
      if(right<rx-1e-9)next.push({x:right,y:r.y,w:rx-right,h:r.h});
      if(top>r.y+1e-9)next.push({x:r.x,y:r.y,w:r.w,h:top-r.y});
      if(bottom<ry-1e-9)next.push({x:r.x,y:bottom,w:r.w,h:ry-bottom});
    }
    boards[boardIndex]=removeContained(next.filter(positive));
  }
  const count=boards.length,used=placed.reduce((sum,p)=>sum+p.w*p.h,0),total=count*sheetW*sheetH;
  return{placed,count,waste:total?Math.max(0,(total-used)/total*100):0,used,total,impossible,attempts:1,minimumByArea:0};
}

/** Tries multiple cut orders and layouts, then keeps the result using the fewest sheets. */
export function packPanels(parts:PackPart[],sheetW:number,sheetH:number,kerf=.4,margin=1):PackResult{
  const invalid=():PackResult=>({placed:[],count:0,waste:0,used:0,total:0,impossible:Math.max(1,parts.length),attempts:0,minimumByArea:0,error:"Plaka, parça ölçüleri ve adetleri geçerli olmalı; en fazla 10000 parça hesaplanabilir."});
  if(![sheetW,sheetH,kerf,margin].every(Number.isFinite)||sheetW<=0||sheetH<=0||kerf<0||margin<0||sheetW<=2*margin||sheetH<=2*margin)return invalid();
  let totalParts=0;
  for(const part of parts){if(!Number.isInteger(part.qty)||part.qty<0||!Number.isFinite(part.w)||!Number.isFinite(part.h)||part.w<=0||part.h<=0)return invalid();totalParts+=part.qty;if(totalParts>10000)return invalid()}
  const source:Item[]=parts.flatMap((part)=>Array.from({length:part.qty},(_,i)=>({...part,qty:1 as const,order:i})));
  const sorts:((a:Item,b:Item)=>number)[]=[
    (a,b)=>b.w*b.h-a.w*a.h,
    (a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h,
    (a,b)=>b.h-a.h||b.w-a.w,
    (a,b)=>b.w-a.w||b.h-a.h,
    (a,b)=>b.w+b.h-a.w-a.h||b.w*b.h-a.w*a.h,
    (a,b)=>Math.min(b.w,b.h)-Math.min(a.w,a.h)||b.w*b.h-a.w*a.h,
  ];
  const scoreKinds=source.length<=500?[0,1,2,3]:[0,1],splits:("wide"|"tall"|"short")[]=source.length<=500?["wide","tall","short"]:["wide","tall"];
  let best:PackResult|undefined,attempts=0;
  for(const sort of sorts)for(const split of splits)for(const score of scoreKinds){
    const ordered=[...source].sort((a,b)=>sort(a,b)||a.name.localeCompare(b.name,"tr")||a.order-b.order);
    const result=onePass(ordered,sheetW,sheetH,kerf,margin,split,score);attempts++;
    if(!best||result.impossible<best.impossible||result.impossible===best.impossible&&(result.count<best.count||result.count===best.count&&result.waste<best.waste))best=result;
  }
  const usable={x:0,y:0,w:sheetW-2*margin,h:sheetH-2*margin};
  const used=source.filter(item=>validOrientation(item,usable,false)||!item.grain&&validOrientation(item,usable,true)).reduce((sum,p)=>sum+p.w*p.h,0);
  const usableArea=usable.w*usable.h,minimumByArea=used?Math.ceil(used/usableArea):0;
  if(source.length<=30&&best&&best.impossible===0&&best.count>minimumByArea){
    for(const sort of sorts)for(let score=0;score<4;score++){
      const ordered=[...source].sort((a,b)=>sort(a,b)||a.name.localeCompare(b.name,"tr")||a.order-b.order);
      const result=maximalPass(ordered,sheetW,sheetH,kerf,margin,score);attempts++;
      if(result.count<best.count&&result.impossible===0&&Array.from({length:result.count},(_,board)=>canGuillotineCut(result.placed.filter(item=>item.board===board),kerf)).every(Boolean))best=result;
      if(best.count===minimumByArea)break;
    }
  }
  return{...(best??onePass([],sheetW,sheetH,kerf,margin,"wide",0)),attempts,minimumByArea};
}
