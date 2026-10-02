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

// Prefer actual cabinet edges, including manually moved and fractional sizes.
// Preserve every existing module and validate in 3D, including room corners.
export function fitRoomModule<T extends Module>(modules:T[], candidate:T, width:number,height:number,leftWidth:number,rightWidth:number):T|null {
 const wall=candidate.wall??"back", limit=wall==="back"?width:wall==="left"?leftWidth:rightWidth;
 if(![limit,height,candidate.w,candidate.h,candidate.d].every(Number.isFinite)||candidate.w<=0||candidate.h<=0||candidate.w>limit||candidate.h>height)return null;
 const layout=roomLayout(modules,width,height,leftWidth,rightWidth);
 const peers=modules.filter(m=>(m.wall??"back")===wall).map(m=>{
  const p=layout.placements.find(p=>p.id===m.id)!;
  return {m,left:wall==="back"?p.bounds.x+width/2:p.bounds.z,bottom:p.bounds.y};
 });
 const sameRow=peers.filter(p=>(p.m.type==="wall")===(candidate.type==="wall"));
 const positions:Array<{left:number;bottom:number}>=[];
 for(const p of sameRow){
  positions.push({left:p.left+p.m.w,bottom:p.bottom},{left:p.left-candidate.w,bottom:p.bottom});
  positions.push({left:p.left+p.m.w,bottom:p.bottom+p.m.h-candidate.h},{left:p.left-candidate.w,bottom:p.bottom+p.m.h-candidate.h});
 }
 // With no matching row yet, an upper cabinet starts directly above a lower one.
 const stackPeers=candidate.type==="wall"?[...peers.filter(p=>p.m.type!=="wall"),...sameRow]:peers;
 for(const p of stackPeers)for(const left of [p.left,p.left+p.m.w-candidate.w]){
  positions.push({left,bottom:p.bottom+p.m.h},{left,bottom:p.bottom-candidate.h});
 }
 const defaultBottom=candidate.type==="wall"?Math.max(0,height*.9-candidate.h):0;
 positions.push({left:0,bottom:defaultBottom});
 for(let left=1;left<=Math.min(limit-candidate.w,10000);left++)positions.push({left,bottom:defaultBottom});
 for(const pos of positions){
  if(pos.left<-.001||pos.bottom<-.001||pos.left+candidate.w>limit+.001||pos.bottom+candidate.h>height+.001)continue;
  const item={...candidate,offset:0,photoX:pos.left/limit*100,photoY:(height-pos.bottom-candidate.h)/height*100};
  const result=roomLayout([...modules,item],width,height,leftWidth,rightWidth);
  if(!result.placements.at(-1)?.outside&&!result.collisions.some(pair=>pair.includes(item.id)))return item;
 }
 return null;
}

/** Resize in place; never move neighbours or allow a new collision at a room corner. */
export function resizeRoomModule<T extends Module>(modules:T[],id:number,size:Partial<Pick<Module,"w"|"h"|"d">>,width:number,height:number,leftWidth:number,rightWidth:number):T[]|null {
 const current=modules.find(m=>m.id===id);
 if(!current||!Object.values(size).every(n=>Number.isFinite(n)&&n>0))return null;
 const before=roomLayout(modules,width,height,leftWidth,rightWidth);
 const next=modules.map(m=>{
  // Pin legacy row-based placements before resizing so neighbours do not silently shift.
  const p=before.placements.find(p=>p.id===m.id)!;
  const wall=m.wall??"back",limit=wall==="back"?width:wall==="left"?leftWidth:rightWidth;
  const left=wall==="back"?p.bounds.x+width/2:p.bounds.z;
  const pinned={...m,offset:0,photoX:left/limit*100,photoY:(height-p.bounds.y-m.h)/height*100};
  return m.id===id?{...pinned,...size}:pinned;
 });
 // Height changes preserve the original floor clearance.
 const changed=next.find(m=>m.id===id)!;
 const bottom=before.placements.find(p=>p.id===id)!.bounds.y;
 changed.photoY=(height-bottom-changed.h)/height*100;
 const result=roomLayout(next,width,height,leftWidth,rightWidth);
 if(result.placements.find(p=>p.id===id)?.outside||result.collisions.some(pair=>pair.includes(id)))return null;
 return next;
}
