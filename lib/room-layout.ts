type Module = {id:number;type:string;w:number;h:number;d:number;offset:number;wall?:"back"|"left"|"right";photoX?:number;photoY?:number};
/** Keep a manually positioned module at the same height above the floor when resized. */
export function resizeRoomModuleHeight<T extends Module>(module:T,newHeight:number,wallHeight:number):T {
  if(module.photoY===undefined||!Number.isFinite(newHeight)||!Number.isFinite(wallHeight)||wallHeight<=0)return {...module,h:newHeight};
  const bottom=wallHeight-module.photoY/100*wallHeight-module.h;
  return {...module,h:newHeight,photoY:(wallHeight-bottom-newHeight)/wallHeight*100};
}
export function roomLayout(modules:Module[],width:number,height:number,leftWidth:number,rightWidth:number){
  const rows:Record<string,number>={};
  const placements=modules.map(m=>{
    const wall=m.wall??"back",key=`${wall}:${m.type==="wall"?"upper":"lower"}`;
    const wallWidth=wall==="back"?width:wall==="left"?leftWidth:rightWidth;
    const start=m.photoX!==undefined?m.photoX/100*wallWidth:(rows[key]??0)+m.offset; rows[key]=(rows[key]??0)+m.w;
    const bottom=m.photoY!==undefined?height-m.photoY/100*height-m.h:m.type==="wall"?Math.max(0,height*.9-m.h):0;
    const x=wall==="back"?-width/2+start+m.w/2:wall==="left"?-width/2+m.d/2:width/2-m.d/2;
    const z=wall==="back"?m.d/2:start+m.w/2;
    const sx=wall==="back"?m.w:m.d,sz=wall==="back"?m.d:m.w;
    return {id:m.id,x,y:bottom+m.h/2,z,rotation:wall==="left"?Math.PI/2:wall==="right"?-Math.PI/2:0,
      outside:start<-.001||start+m.w>wallWidth+.001||bottom<-.001||bottom+m.h>height+.001,
      bounds:{x:x-sx/2,y:bottom,z:z-sz/2,w:sx,h:m.h,d:sz}};
  });
  const collisions:Array<[number,number]>=[];
  for(let i=0;i<placements.length;i++)for(let j=i+1;j<placements.length;j++){
    const a=placements[i].bounds,b=placements[j].bounds;
    if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.001&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.001&&Math.min(a.z+a.d,b.z+b.d)-Math.max(a.z,b.z)>.001)collisions.push([placements[i].id,placements[j].id]);
  }
  return {placements,collisions};
}

// Try the row end first, then free centimetre positions. Only the new module
// moves; existing user placements are preserved, including corner clearances.
export function fitRoomModule<T extends Module>(modules:T[], candidate:T, width:number,height:number,leftWidth:number,rightWidth:number):T|null {
 const wall=candidate.wall??"back", row=modules.filter(m=>(m.wall??"back")===wall&&(m.type==="wall")===(candidate.type==="wall")).reduce((sum,m)=>sum+m.w,0);
 const limit=wall==="back"?width:wall==="left"?leftWidth:rightWidth;
 for(const start of [row,...Array.from({length:Math.max(0,Math.floor(Math.min(limit,10000)-candidate.w)+1)},(_,i)=>i)]){
  const item={...candidate,offset:start-row,photoX:undefined,photoY:undefined};
  const result=roomLayout([...modules,item],width,height,leftWidth,rightWidth);
  if(!result.placements.at(-1)?.outside&&!result.collisions.some(pair=>pair.includes(item.id)))return item;
 }
 return null;
}
