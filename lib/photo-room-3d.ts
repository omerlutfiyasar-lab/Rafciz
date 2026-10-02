import {constructedRoomMesh} from "./constructed-room-mesh";
import * as THREE from "three";
import {roomDimensions} from "./manufacturing/room";
import type {ProductionSettings} from "./manufacturing/production";
import type {PhotoLayout} from "./photo-placement";
import type {RoomModule} from "../app/oda-tasarim/page";

/** One transparent 3D scene in wall-photo coordinates (0–100 on each axis). */
export function buildPhotoRoomScene(layout:PhotoLayout<RoomModule>[],production?:ProductionSettings,doorsOpen=false){
 const scene=new THREE.Scene();
 scene.add(new THREE.HemisphereLight(0xffffff,0x4a4039,2.5));
 const key=new THREE.DirectionalLight(0xffe6ce,3.2);key.position.set(-35,85,70);scene.add(key);
 const fill=new THREE.DirectionalLight(0xc9ddff,1.3);fill.position.set(80,40,60);scene.add(fill);
 for(const {m,x,y,width,height} of layout){
  if(width<=0||height<=0||m.w<=0||m.h<=0)continue;
  if(m.construction){
   const mesh=constructedRoomMesh(m,doorsOpen,production?.thickness,production?.backThickness,production?.doorGap);
   mesh.scale.set(width/m.w,height/m.h,width/m.w*.35);mesh.position.set(x+width/2,100-y-height,0);mesh.rotation.y=-.11;scene.add(mesh);continue;
  }
  const dims=roomDimensions(m,production?.thickness,production?.backThickness,production?.doorGap);
  const sx=width/m.w,sy=height/m.h,bodyH=Math.max(.1,dims.bodyHeight*sy),support=Math.max(0,dims.supportHeight*sy);
  const W=width,T=Math.max(.06,Math.min(W*.15,(production?.thickness??1.8)*sx)),D=Math.max(.4,Math.min(W*.3,m.d*sx*.35));
  const color=new THREE.Color(m.color),edge=color.clone().multiplyScalar(.62);
  const board=new THREE.MeshPhysicalMaterial({color,roughness:.52,metalness:.03,clearcoat:.1});
  const inner=new THREE.MeshStandardMaterial({color:edge,roughness:.8});
  const front=new THREE.MeshPhysicalMaterial({color,roughness:.38,metalness:.03,clearcoat:.2});
  const metal=new THREE.MeshStandardMaterial({color:0xabb0b1,metalness:.82,roughness:.25});
  const group=new THREE.Group();group.position.set(x+W/2,100-y-height,0);group.rotation.y=-.11;scene.add(group);
  const box=(parent:THREE.Object3D,w:number,h:number,d:number,px:number,py:number,pz:number,mat:THREE.Material=board)=>{
   if(w<=0||h<=0||d<=0)return;
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(px,py,pz);parent.add(mesh);
  };
  if(support){
   if(m.baseType==="legs"){
    const n=Math.max(2,Math.ceil((m.legCount??4)/2));
    for(let i=0;i<n;i++)box(group,Math.max(T,.25),support,Math.max(.2,D*.3),-W*.42+i*W*.84/(n-1),support/2,D*.2,metal);
   }else box(group,W-2*T,support,Math.max(T,D*.15),0,support/2,D*.43,board);
  }
  const bottom=support,top=support+bodyH;
  box(group,T,bodyH,D,-W/2+T/2,bottom+bodyH/2,0);
  box(group,T,bodyH,D,W/2-T/2,bottom+bodyH/2,0);
  box(group,W-2*T,T,D,0,bottom+T/2,0);
  box(group,W-2*T,T,D,0,top-T/2,0);
  box(group,W-2*T,bodyH-2*T,Math.max(.08,(production?.backThickness??1.8)*sx),0,bottom+bodyH/2,-D/2,inner);
  if(!m.doors||doorsOpen){
   for(let i=1;i<=m.shelves;i++){
    const shelfY=bottom+(dims.doorBottom+dims.doorHeight*i/(m.shelves+1))*sy;
    box(group,W-2*T,T,D*.92,0,shelfY,0);
   }
  }
  const doorGap=(production?.doorGap??.3)*sx;
  if(m.doors>0){
   const qty=Math.max(1,m.doors),leafW=(W-doorGap*(qty+1))/qty;
   for(let i=0;i<qty;i++){
    const leafH=Math.max(.1,dims.doorHeight*sy),leafY=bottom+(dims.doorBottom+dims.doorGap)*sy+leafH/2;
    const leafX=-W/2+doorGap+i*(leafW+doorGap)+leafW/2;
    if(doorsOpen){
     const pivot=new THREE.Group(),left=i%2===0;
     pivot.position.set(leafX+(left?-1:1)*leafW/2,leafY,D/2+T*.5);
     pivot.rotation.y=(left?-1:1)*1.05;group.add(pivot);
     box(pivot,leafW,leafH,Math.max(.12,T),left?leafW/2:-leafW/2,0,0,front);
    }else{
     box(group,leafW,leafH,Math.max(.12,T),leafX,leafY,D/2+T*.5,front);
     const handleX=leafX+(i%2===0?1:-1)*leafW*.38;
     box(group,Math.max(.08,W*.012),Math.min(leafH*.12,1.8),.15,handleX,leafY,D/2+T*1.05,metal);
    }
   }
  }
  if(dims.external||!m.doors||doorsOpen){
   for(let i=0;i<m.drawers;i++){
    const fy=bottom+(dims.drawerBottom+dims.drawerGap+i*(dims.drawerFrontHeight+dims.drawerGap)+dims.drawerFrontHeight/2)*sy;
    const fw=dims.drawerFrontWidth*sx,fh=dims.drawerFrontHeight*sy;
    if(fw<=0||fh<=0)continue;
    box(group,fw,fh,Math.max(.12,T),0,fy,D/2+T*.55,front);
    box(group,Math.min(fw*.24,2),.13,.16,0,fy,D/2+T*1.15,metal);
   }
  }
 }
 return scene;
}

export function disposePhotoRoomScene(scene:THREE.Scene){
 scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose())}});
}
