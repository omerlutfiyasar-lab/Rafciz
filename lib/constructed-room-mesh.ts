import {backDepthDeduction,backPanelDimensions} from './manufacturing/back-panel';
import * as THREE from 'three';
import {roomCabinetInput,type ConstructedModule} from './room-construction';
import {cabinetDoorLayout,compileCabinetManufacturing} from './manufacturing/cabinet';
/** Geometry in centimetres, origin at cabinet floor, shared by room and photo views. */
export function constructedRoomMesh(m:ConstructedModule & {color:string},open=false,t=1.8,backThickness=.4,doorGap=.3){
 const input=roomCabinetInput(m,t,backThickness,doorGap),model=compileCabinetManufacturing(input),g=new THREE.Group();
 const board=new THREE.MeshStandardMaterial({color:m.color,roughness:.55}),metal=new THREE.MeshStandardMaterial({color:0xb5b8ba,metalness:.8,roughness:.25}),glass=new THREE.MeshPhysicalMaterial({color:0xaed9e8,transparent:true,opacity:.28,roughness:.08,metalness:.05,side:THREE.DoubleSide});
 const box=(parent:THREE.Object3D,name:string,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material=board)=>{
  if(![w,h,d,x,y,z].every(Number.isFinite)||Math.min(w,h,d)<=0)return;
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
 };
 const H=model.bodyHeight,B=model.supportHeight,W=m.w,D=m.d,inner=W-2*t,section=model.sectionWidth;
 box(g,'left-side',t,H,D,-W/2+t/2,B+H/2,0);box(g,'right-side',t,H,D,W/2-t/2,B+H/2,0);
 box(g,'bottom',inner,t,D,0,B+t/2,0);box(g,'top',inner,t,D,0,B+H-t/2,0);
 const back=backPanelDimensions(H,W,t,backThickness),shelfDepth=D-backDepthDeduction(backThickness);
 box(g,'back',back.w,back.h,backThickness,0,B+H/2,-D/2+(back.mount==='overlay'?-1:1)*backThickness/2);
 for(let s=0;s<model.sections;s++){
  const x=-W/2+t+s*(section+t)+section/2;
  if(s>0)box(g,'divider',t,H-2*t,shelfDepth,-W/2+t+s*(section+t)-t/2,B+H/2,0);
  for(let j=0;j<m.shelves;j++)box(g,'shelf',section,t,shelfDepth,x,B+t+(j+1)*(H-2*t)/(m.shelves+1),0);
 }
 if(B>0){
  if(m.baseType==='legs'){
   const count=m.legCount??4,rows=Math.ceil(count/2);
   for(let i=0;i<count;i++)box(g,'leg',3.5,B,3.5,(i%2?1:-1)*(W/2-5),B/2,-D/2+5+Math.floor(i/2)*(D-10)/Math.max(1,rows-1),metal);
  }else{
   box(g,'plinth-front',W,B,t,0,B/2,D/2-t/2);box(g,'plinth-back',W,B,t,0,B/2,-D/2+t/2);
   for(const sign of [-1,1])box(g,'plinth-side',t,B,D-2*t,sign*(W/2-t/2),B/2,0);
  }
 }
 const leaves=cabinetDoorLayout(input,H),framed=input.door==='glass'||input.doorLeafMaterial==='aluminumGlass',sliding=input.door==='sliding';
 leaves.forEach((leaf,i)=>{
  const pivot=new THREE.Group(),left=i%2===0,depth=framed?input.frameDepth??2:t;
  pivot.name=sliding?'sliding-leaf':'hinged-leaf';
  let x=leaf.x;
  if(sliding&&open)x=leaves[Math.floor(i/2)*2]?.x??leaf.x;
  pivot.position.set(x+(sliding?0:(left?-1:1)*leaf.width/2),B+leaf.bottom+leaf.height/2,D/2+depth/2+(sliding?i%input.trackCount*(depth+.5):0));
  if(!sliding&&open)pivot.rotation.y=(left?-1:1)*1.48;
  g.add(pivot);const cx=sliding?0:(left?1:-1)*leaf.width/2;
  if(framed){
   const face=input.frameFace??4.5,inset=input.glassInset??3.5;
   for(const sign of [-1,1]){
    box(pivot,'aluminum-vertical',face,leaf.height,depth,cx+sign*(leaf.width-face)/2,0,0,metal);
    box(pivot,'aluminum-horizontal',leaf.width-2*face,face,depth,cx,sign*(leaf.height-face)/2,0,metal);
   }
   box(pivot,'glass',leaf.width-2*inset,leaf.height-2*inset,input.glassThickness??.4,cx,0,0,glass);
  }else box(pivot,'door-panel',leaf.width,leaf.height,sliding?1.8:t,cx,0,0);
 });
 if(sliding)for(let i=0;i<input.trackCount;i++)box(g,'track',W,.8,input.trackCount*2,0,B+(i===0?H-.4:.4),D/2+2,metal);
 return g;
}

/** Orthographic fallback uses the same physical geometry, without a WebGL context. */
export function constructedFrontFaces(m:ConstructedModule & {color:string},open=false,t=1.8,back=.4,doorGap=.3){
 const mesh=constructedRoomMesh(m,open,t,back,doorGap);mesh.updateMatrixWorld(true);
 const faces:{points:[number,number][];depth:number;color:string;opacity:number}[]=[];
 mesh.traverse(o=>{if(!(o instanceof THREE.Mesh))return;
  const geometry=o.geometry,position=geometry.getAttribute('position'),indices=geometry.index;
  const material=o.material as THREE.MeshStandardMaterial;
  for(let i=0;i<(indices?.count??position.count);i+=3){
   const p=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(position,indices?indices.getX(i+k):i+k).applyMatrix4(o.matrixWorld));
   if(new THREE.Vector3().subVectors(p[1],p[0]).cross(new THREE.Vector3().subVectors(p[2],p[0])).z<=0)continue;
   faces.push({points:p.map(v=>[v.x,m.h-v.y]),depth:p.reduce((sum,v)=>sum+v.z,0)/3,color:'#'+material.color.getHexString(),opacity:material.opacity});
  }
  geometry.dispose();material.dispose();
 });
 return faces.sort((a,b)=>a.depth-b.depth);
}
