"use client";
import {useEffect,useRef} from "react";
import * as THREE from "three";

export default function ThreeRack({bays,angles,turn,tone,plinthH,w=144,h=240,d=50.4}:{w?:number,h?:number,d?:number,bays:number,angles:number[],turn:number,tone:string,plinthH:number}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=host.current;if(!el)return;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,0.1,100);let renderer:THREE.WebGLRenderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{el.classList.add("no-webgl");return()=>el.classList.remove("no-webgl")}
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(500,600);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;el.appendChild(renderer.domElement);
  camera.position.set(4.8,3.2,7.5);camera.lookAt(0,2.1,0);
  scene.add(new THREE.HemisphereLight(0xfff4df,0x33271f,2.2));const key=new THREE.DirectionalLight(0xffe2bd,4.2);key.position.set(-4,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);const fill=new THREE.DirectionalLight(0x9fc5ff,1.4);fill.position.set(5,3,2);scene.add(fill);
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;const ctx=canvas.getContext("2d")!;ctx.fillStyle=tone;ctx.fillRect(0,0,512,512);for(let i=0;i<70;i++){ctx.strokeStyle=`rgba(${i%3?55:235},${i%3?27:175},${i%3?12:115},${.05+Math.random()*.12})`;ctx.lineWidth=1+Math.random()*3;ctx.beginPath();const y=Math.random()*512;ctx.moveTo(0,y);for(let x=0;x<512;x+=32)ctx.lineTo(x,y+Math.sin(x/45+i)*5);ctx.stroke()}const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1.5,5);
  const wood=new THREE.MeshStandardMaterial({map:tex,color:0xffffff,roughness:.48,metalness:.02}),backMat=new THREE.MeshStandardMaterial({map:tex,color:0x6e3e23,roughness:.62}),group=new THREE.Group();scene.add(group);
  const H=5,W=Math.max(1,w)/Math.max(1,h)*H,D=Math.max(1,d)/Math.max(1,h)*H,T=1.8/Math.max(1,h)*H;function box(w:number,h:number,d:number,x:number,y:number,z:number,mat=wood,rz=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.z=rz;m.castShadow=true;m.receiveShadow=true;group.add(m)}
  box(T,H,D,-W/2+T/2,H/2,0);box(T,H,D,W/2-T/2,H/2,0);box(W-2*T,T,D,0,T/2,0);box(W-2*T,T,D,0,H-T/2,0);
  for(let j=1;j<bays;j++)box(T,H-2*T,D,-W/2+T+j*(W-2*T-(bays-1)*T)/bays+(j-.5)*T,H/2,0);
  const bayW=(W-2*T-(bays-1)*T)/bays;
  for(let b=0;b<bays;b++){const bx=-W/2+T+bayW/2+b*(bayW+T);box(bayW,H-2*T,.08,bx,H/2,-D/2+.05,backMat)}
  angles.forEach((deg,i)=>{const y=.55+(i+1)*(H-1.15)/(angles.length+1);for(let b=0;b<bays;b++){const bx=-W/2+T+bayW/2+b*(bayW+T);const rad=THREE.MathUtils.degToRad(deg);const m=new THREE.Mesh(new THREE.BoxGeometry(bayW-.03,T,D-.08),wood);m.position.set(bx,y,0);m.rotation.x=-rad;m.castShadow=true;m.receiveShadow=true;group.add(m)}});
  if(plinthH>0)box(W-2*T,Math.min(.65,plinthH/20),T,0,.22,D/2-T/2);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.ShadowMaterial({color:0x000000,opacity:.28}));floor.rotation.x=-Math.PI/2;floor.position.y=0;floor.receiveShadow=true;scene.add(floor);
  group.rotation.y=THREE.MathUtils.degToRad(turn);group.rotation.x=-.015;let id=0;const render=()=>{renderer.render(scene,camera);id=requestAnimationFrame(render)};render();
  return()=>{cancelAnimationFrame(id);renderer.dispose();tex.dispose();el.removeChild(renderer.domElement)}
 },[bays,angles,turn,tone,plinthH,w,h,d]);
 return <div ref={host} className="three-rack" aria-label="Gerçekçi üç boyutlu raf modeli"/>;
}
