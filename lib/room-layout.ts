type Module = {id:number;type:string;w:number;h:number;d:number;offset:number;wall?:"back"|"left"|"right"};
export function roomLayout(modules:Module[],width:number,height:number,leftWidth:number,rightWidth:number){
  const rows:Record<string,number>={};
  const placements=modules.map(m=>{
    const wall=m.wall??"back",key=`${wall}:${m.type==="wall"?"upper":"lower"}`;
    const start=(rows[key]??0)+m.offset; rows[key]=(rows[key]??0)+m.w;
    const bottom=m.type==="wall"?Math.max(0,height*.9-m.h):0;
    const x=wall==="back"?-width/2+start+m.w/2:wall==="left"?-width/2+m.d/2:width/2-m.d/2;
    const z=wall==="back"?m.d/2:start+m.w/2;
    const sx=wall==="back"?m.w:m.d,sz=wall==="back"?m.d:m.w;
    return {id:m.id,x,y:bottom+m.h/2,z,rotation:wall==="left"?Math.PI/2:wall==="right"?-Math.PI/2:0,
      outside:start<0||start+m.w>(wall==="back"?width:wall==="left"?leftWidth:rightWidth)||bottom+m.h>height,
      bounds:{x:x-sx/2,y:bottom,z:z-sz/2,w:sx,h:m.h,d:sz}};
  });
  const collisions:Array<[number,number]>=[];
  for(let i=0;i<placements.length;i++)for(let j=i+1;j<placements.length;j++){
    const a=placements[i].bounds,b=placements[j].bounds;
    if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.001&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.001&&Math.min(a.z+a.d,b.z+b.d)-Math.max(a.z,b.z)>.001)collisions.push([placements[i].id,placements[j].id]);
  }
  return {placements,collisions};
}
