"use client";
import {forwardRef,useEffect,useImperativeHandle,useRef} from "react";
import * as THREE from "three";
import {rackViewLayout} from "../lib/rack-view";
import {renderThreePng} from "../lib/render-export";

function supportsWebGL(){try{const canvas=document.createElement("canvas");return Boolean(canvas.getContext("webgl2")||canvas.getContext("webgl"))}catch{return false}}

export type RackRenderHandle={capture:()=>Promise<Blob>};
const ThreeRack=forwardRef<RackRenderHandle,{t?:number,back?:boolean,gaps?:number[],w?:number,h?:number,d?:number,bays:number,angles:number[],turn:number,tone:string,plinthH:number}>(function ThreeRack({bays,angles,turn,tone,plinthH,w=144,h=240,d=50.4,t=1.8,back=true,gaps},captureRef){
 const host=useRef<HTMLDivElement>(null);
 const active=useRef<{renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera}|null>(null);
 useImperativeHandle(captureRef,()=>({capture:()=>{
  const current=active.current;
  if(!current)throw Error("Bu cihazda 3D görsel üretilemiyor. WebGL destekli bir tarayıcı deneyin.");
  return renderThreePng(current.renderer,current.scene,current.camera,1200,1440);
 }}),[]);
 const anglesKey=angles.join(","),gapsKey=gaps?.join(",")??"";
 const layout=rackViewLayout(h,t,plinthH,angles.map((angle,i)=>({angle,gap:gaps?.[i]??Math.max(0,(h-2*t-plinthH-angles.length*t)/(angles.length+1))})));
 const scale=450/Math.max(1,h),frontW=Math.min(300,w*scale),frontX=(360-frontW)/2;
 useEffect(()=>{const el=host.current;if(!el)return;
  const levels=anglesKey?anglesKey.split(",").map(Number):[],spaces=gapsKey?gapsKey.split(",").map(Number):[];
  const layout=rackViewLayout(h,t,plinthH,levels.map((angle,i)=>({angle,gap:spaces[i]??Math.max(0,(h-2*t-plinthH-levels.length*t)/(levels.length+1))})));
  if(!supportsWebGL()){el.classList.add("no-webgl");return()=>el.classList.remove("no-webgl")}
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,0.1,100);let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{el.classList.add("no-webgl");return()=>el.classList.remove("no-webgl")}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(500,600);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;el.appendChild(renderer.domElement);
  active.current={renderer,scene,camera};
  camera.position.set(4.8,3.2,7.5);camera.lookAt(0,2.1,0);
  scene.add(new THREE.HemisphereLight(0xfff4df,0x33271f,2.2));const key=new THREE.DirectionalLight(0xffe2bd,4.2);key.position.set(-4,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);const fill=new THREE.DirectionalLight(0x9fc5ff,1.4);fill.position.set(5,3,2);scene.add(fill);
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;const ctx=canvas.getContext("2d")!;ctx.fillStyle=tone;ctx.fillRect(0,0,512,512);for(let i=0;i<70;i++){ctx.strokeStyle=`rgba(${i%3?55:235},${i%3?27:175},${i%3?12:115},${.05+Math.random()*.12})`;ctx.lineWidth=1+Math.random()*3;ctx.beginPath();const y=Math.random()*512;ctx.moveTo(0,y);for(let x=0;x<512;x+=32)ctx.lineTo(x,y+Math.sin(x/45+i)*5);ctx.stroke()}const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1.5,5);
  const wood=new THREE.MeshStandardMaterial({map:tex,color:0xffffff,roughness:.48,metalness:.02}),backMat=new THREE.MeshStandardMaterial({map:tex,color:0x6e3e23,roughness:.62}),group=new THREE.Group();scene.add(group);
  const H=5,W=Math.max(1,w)/Math.max(1,h)*H,D=Math.max(1,d)/Math.max(1,h)*H,T=t/Math.max(1,h)*H;function box(w:number,h:number,d:number,x:number,y:number,z:number,mat=wood,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.z=rz;m.castShadow=true;m.receiveShadow=true;group.add(m)}
  box(T,H,D,-W/2+T/2,H/2,0);box(T,H,D,W/2-T/2,H/2,0);box(W-2*T,T,D,0,T/2,0);box(W-2*T,T,D,0,H-T/2,0);
  for(let j=1;j<bays;j++)box(T,H-2*T,D,-W/2+T+j*(W-2*T-(bays-1)*T)/bays+(j-.5)*T,H/2,0);
  const bayW=(W-2*T-(bays-1)*T)/bays;
  if(back)for(let b=0;b<bays;b++){const bx=-W/2+T+bayW/2+b*(bayW+T);for(const opening of layout.openings){if(opening.height>0)box(bayW,opening.height/h*H,1.8/h*H,bx,(opening.bottom+opening.height/2)/h*H,-D/2+.9/h*H,backMat)}}
  layout.levels.forEach(({angle:deg,center})=>{const y=center/h*H;for(let b=0;b<bays;b++){const bx=-W/2+T+bayW/2+b*(bayW+T);const rad=THREE.MathUtils.degToRad(deg);const m=new THREE.Mesh(new THREE.BoxGeometry(bayW,T,D),wood);m.position.set(bx,y,0);m.rotation.x=-rad;m.castShadow=true;m.receiveShadow=true;group.add(m)}});
  if(plinthH>0)box(W-2*T,plinthH/h*H,T,0,(t+plinthH/2)/h*H,D/2-T/2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({color:0x000000,opacity:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=0;floor.receiveShadow=true;scene.add(floor);
  group.rotation.y=THREE.MathUtils.degToRad(turn);group.rotation.x=-.015;let id=0;const render=()=>{renderer.render(scene,camera);id=requestAnimationFrame(render)};render();
  return()=>{if(active.current?.renderer===renderer)active.current=null;cancelAnimationFrame(id);scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose())}});renderer.dispose();tex.dispose();el.removeChild(renderer.domElement)}
 },[bays,anglesKey,turn,tone,plinthH,w,h,d,t,back,gapsKey]);
 return <div ref={host} className="three-rack" aria-label="Raf modeli"><svg className="webgl-fallback" viewBox="0 0 360 520" role="img" aria-label="Ölçülü raf ön görünüşü"><rect x={frontX} y="24" width={frontW} height="450" fill={back?tone:"none"} stroke={tone} strokeWidth={t*scale}/>{Array.from({length:Math.max(0,bays-1)},(_,i)=><line key={i} x1={frontX+(i+1)*frontW/bays} y1="24" x2={frontX+(i+1)*frontW/bays} y2="474" stroke={tone} strokeWidth={t*scale}/>)}{layout.levels.map(({center},i)=><line key={i} data-shelf-center={center} x1={frontX} y1={474-center*scale} x2={frontX+frontW} y2={474-center*scale} stroke="#3b2418" strokeWidth={t*scale}/>)}{plinthH>0&&<rect x={frontX} y={474-(t+plinthH)*scale} width={frontW} height={plinthH*scale} fill={tone}/>}<text x="180" y="505" textAnchor="middle">{w} × {h} × {d} cm · 2D ön görünüş</text></svg></div>;
});
export default ThreeRack;
