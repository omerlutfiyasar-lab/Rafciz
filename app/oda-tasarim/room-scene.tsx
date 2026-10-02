"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { GripHorizontal, ImageDown, SlidersHorizontal } from "lucide-react";
import {constructedRoomMesh,constructedFrontFaces} from "../../lib/constructed-room-mesh";
import * as THREE from "three";
import type {ProductionSettings} from "../../lib/manufacturing/production";
import {roomDimensions} from "../../lib/manufacturing/room";
import {roomLayout} from "../../lib/room-layout";
import {layoutPhotoModules,movePhotoModule} from "../../lib/photo-placement";
import {buildPhotoRoomScene,disposePhotoRoomScene} from "../../lib/photo-room-3d";
import {DEFAULT_PHOTO_QUAD,drawPhotoPerspective,isValidPhotoQuad,mapPhotoPoint,photoQuadCssMatrix,solvePhotoHomography,type PhotoQuad} from "../../lib/photo-perspective";
import {renderThreePng,downloadPng} from "../../lib/render-export";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { RoomModule } from "./page";
type Props = {
  canExport: boolean;
  production?:ProductionSettings;
  wallW: number;
  leftWallW: number;
  rightWallW: number;
  activeWall: "back" | "left" | "right";
  wallH: number;
  modules: RoomModule[];
  selected: number;
  wallImage: string;
  photoPerspective: PhotoQuad;
  onPhotoPerspectiveChange: (quad: PhotoQuad) => void;
  doorsOpen: boolean;
  snap: boolean;
  view: "perspective" | "front" | "left" | "right" | "top";
  onSelect: (id: number) => void;
  onPlace: (id: number, x: number, y: number) => void;
};
export default function RoomScene(p: Props) {
  const host = useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null),
    photoHost = useRef<HTMLDivElement>(null),
    photoRenderScene = useRef<{renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.OrthographicCamera}|null>(null),
    panel = useRef<HTMLDivElement>(null),
    renderScene = useRef<{
      renderer: THREE.WebGLRenderer;
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
    } | null>(null),
    [fov, setFov] = useState(31),
    [level, setLevel] = useState(48),
    [zoom, setZoom] = useState(112),
    [light, setLight] = useState(105),
    [shiftX, setShiftX] = useState(0),
    [shiftY, setShiftY] = useState(0),
    [tilt, setTilt] = useState(0),
    [panelPos, setPanelPos] = useState<{ x: number; y: number } | null>(null),
    [panelSmall, setPanelSmall] = useState(true),
    [exporting, setExporting] = useState(false),
    panelDrag = useRef({ active: false, dx: 0, dy: 0 });
  const [photoRatio,setPhotoRatio]=useState(1),[exportError,setExportError]=useState(""),[photo3dReady,setPhoto3dReady]=useState(false);
  const [surfaceSize,setSurfaceSize]=useState({width:1,height:1}),[calibrating,setCalibrating]=useState(false);
  const calibrationDrag=useRef<number|null>(null);
  useEffect(()=>{const el=surface.current;if(!el)return;const observer=new ResizeObserver(()=>setSurfaceSize({width:el.clientWidth||1,height:el.clientHeight||1}));observer.observe(el);observer.observe(el.parentElement??el);return()=>observer.disconnect()},[p.wallImage]);
  useEffect(()=>{if(!p.wallImage)return;let cancelled=false;const img=new Image();img.onload=()=>{if(!cancelled&&img.naturalHeight)setPhotoRatio(img.naturalWidth/img.naturalHeight)};img.src=p.wallImage;return()=>{cancelled=true}},[p.wallImage]);
  const planar=p.view==="front"||p.view==="left"||p.view==="right";
  useEffect(()=>{
    if(!p.wallImage||!photoHost.current)return;
    const el=photoHost.current;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"})}catch{return}
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    const camera=new THREE.OrthographicCamera(0,100,100,0,.1,300);camera.position.set(50,50,150);camera.lookAt(50,50,0);
    const scene=new THREE.Scene();photoRenderScene.current={renderer,scene,camera};
    renderer.domElement.style.cssText="width:100%;height:100%;display:block;pointer-events:none";el.appendChild(renderer.domElement);
    const lost=(event:Event)=>{event.preventDefault();setPhoto3dReady(false);setExportError("3D görüntü bağlantısı kesildi; 2D çizim gösteriliyor.")};
    const restored=()=>{setPhoto3dReady(true);setExportError("")};
    renderer.domElement.addEventListener("webglcontextlost",lost);
    renderer.domElement.addEventListener("webglcontextrestored",restored);
    const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(w&&h){renderer.setSize(w,h,false);renderer.render(photoRenderScene.current?.scene??scene,camera)}};
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Renderer readiness follows browser WebGL initialization.
    setPhoto3dReady(true);
    return()=>{observer.disconnect();renderer.domElement.removeEventListener("webglcontextlost",lost);renderer.domElement.removeEventListener("webglcontextrestored",restored);if(photoRenderScene.current?.renderer===renderer){disposePhotoRoomScene(photoRenderScene.current.scene);photoRenderScene.current=null}renderer.dispose();renderer.domElement.remove();setPhoto3dReady(false)};
  },[p.wallImage]);
  useEffect(()=>{
    const active=photoRenderScene.current;if(!active||!p.wallImage||!photo3dReady)return;
    const next=buildPhotoRoomScene(photoModuleLayout(p,visibleSide(p)),p.production,p.doorsOpen);
    const previous=active.scene;active.scene=next;
    active.renderer.render(next,active.camera);
    disposePhotoRoomScene(previous);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Rebuild only when geometry or selected photo wall changes.
  },[p.modules,p.production,p.doorsOpen,p.view,p.wallW,p.wallH,p.leftWallW,p.rightWallW,p.wallImage,photo3dReady]);
  useEffect(() => {
    try {
      const v = localStorage.getItem("olur-camera-pos");
// eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate browser-only storage or initial remote loading state after mount.
      if (v) setPanelPos(JSON.parse(v));
      setPanelSmall(localStorage.getItem("olur-camera-small") === "1");
    } catch {}
  }, []);
  const panelDown = (e: ReactPointerEvent) => {
    const r = panel.current?.getBoundingClientRect();
    if (!r) return;
    panelDrag.current = {
      active: true,
      dx: e.clientX - r.left,
      dy: e.clientY - r.top,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const panelMove = (e: ReactPointerEvent) => {
    if (!panelDrag.current.active || !panel.current) return;
    const parent = panel.current.parentElement?.getBoundingClientRect(),
      r = panel.current.getBoundingClientRect();
    if (!parent) return;
    setPanelPos({
      x: Math.max(
        6,
        Math.min(
          parent.width - r.width - 6,
          e.clientX - parent.left - panelDrag.current.dx,
        ),
      ),
      y: Math.max(
        6,
        Math.min(
          parent.height - r.height - 6,
          e.clientY - parent.top - panelDrag.current.dy,
        ),
      ),
    });
  };
  const panelUp = () => {
    panelDrag.current.active = false;
    if (panelPos)
      localStorage.setItem("olur-camera-pos", JSON.stringify(panelPos));
  };
  const togglePanel = () => {
    const v = !panelSmall;
    setPanelSmall(v);
    localStorage.setItem("olur-camera-small", v ? "1" : "0");
  };
  const [previousPhoto,setPreviousPhoto]=useState(p.wallImage);
  if(previousPhoto!==p.wallImage){setPreviousPhoto(p.wallImage);if(p.wallImage)setPanelSmall(false)}
  const [previousView,setPreviousView]=useState(p.view);
  if(previousView!==p.view){
    setPreviousView(p.view);
    if (p.view === "front") {
      setFov(31);
      setLevel(48);
      setZoom(112);
      setShiftX(0);
      setShiftY(0);
      setTilt(0);
    } else if (p.view === "top") {
      setFov(44);
      setLevel(70);
      setZoom(88);
      setTilt(0);
    } else if (p.view === "left" || p.view === "right") {
      setFov(36);
      setLevel(50);
      setZoom(96);
      setTilt(0);
    } else {
      setFov(31);
      setLevel(48);
      setZoom(112);
      setTilt(0);
    }
  }
  const downloadPhotoRender = async () => {
    const active=photoRenderScene.current;
    if(active&&photo3dReady){
      try{
        const w=photoRatio>=1?1920:Math.round(1920*photoRatio),h=photoRatio>=1?Math.round(1920/photoRatio):1920;
        const img=new Image();img.src=p.wallImage;
        await new Promise<void>((resolve,reject)=>{if(img.complete&&img.naturalWidth){resolve();return}img.onload=()=>resolve();img.onerror=()=>reject(Error("Duvar fotoğrafı okunamadı."))});
        const model=await renderThreePng(active.renderer,active.scene,active.camera,w,h);
        const overlay=new Image(),url=URL.createObjectURL(model);
        try{
          overlay.src=url;
          await new Promise<void>((resolve,reject)=>{overlay.onload=()=>resolve();overlay.onerror=()=>reject(Error("3D görsel açılamadı."))});
          const out=document.createElement("canvas");out.width=w;out.height=h;const ctx=out.getContext("2d");if(!ctx)throw Error("Görsel tuvali oluşturulamadı.");
          const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
          ctx.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);drawPhotoPerspective(ctx,overlay,w,h,p.photoPerspective);
          ctx.fillStyle="rgba(18,27,22,.74)";ctx.fillRect(0,h-70,w,70);
          ctx.fillStyle="#fff";ctx.font=`700 ${Math.max(18,w/42)}px Arial`;ctx.fillText("FURNECTO",36,h-31);
          const result=await new Promise<Blob>((resolve,reject)=>out.toBlob(blob=>blob?resolve(blob):reject(Error("PNG oluşturulamadı.")),"image/png"));
          downloadPng(result,"Furnecto-3D-mekan.png");
        }finally{URL.revokeObjectURL(url)}
      }catch(error){setExportError(error instanceof Error?error.message:"3D görsel oluşturulamadı.")}finally{setExporting(false)}
      return;
    }
    const out = document.createElement("canvas"), ctx = out.getContext("2d");
    if (!ctx) {setExporting(false);setExportError("Görsel oluşturulamadı. Tekrar deneyin.");return;}
    const w = photoRatio>=1?1920:Math.round(1920*photoRatio), h = photoRatio>=1?Math.round(1920/photoRatio):1920;
    out.width = w; out.height = h;
    const side = visibleSide(p);
    const layout = photoModuleLayout(p, side);
    const finish = () => {
      const furniture=document.createElement("canvas");furniture.width=w;furniture.height=h;const furnitureCtx=furniture.getContext("2d");
      if(!furnitureCtx){setExporting(false);setExportError("Mobilya görseli hazırlanamadı.");return;}
      layout.forEach(({ m, x, y, width, height }) => drawPhotoCabinet(furnitureCtx, m, x * w / 100, y * h / 100, width * w / 100, height * h / 100,p.doorsOpen,p.production));
      drawPhotoPerspective(ctx,furniture,w,h,p.photoPerspective);
      ctx.fillStyle = "rgba(18,27,22,.74)"; ctx.fillRect(0, h - 70, w, 70);
      ctx.fillStyle = "#fff"; ctx.font = `700 ${Math.max(18, w / 42)}px Arial`; ctx.fillText("FURNECTO", 36, h - 31);
      ctx.fillStyle = "#d9e2dc"; ctx.font = `${Math.max(14, w / 70)}px Arial`; ctx.fillText("Fotoğrafta yerleştirilmiş tasarım", 36 + Math.max(185, w / 6), h - 31);
      out.toBlob(blob => { setExporting(false);if (!blob) {setExportError("Görsel oluşturulamadı. Tekrar deneyin.");return;} const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "Furnecto-2D-mekan.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }, "image/png");
    };
    const img = new Image();
    img.onload = () => { const scale = Math.max(w / img.width, h / img.height), iw = img.width * scale, ih = img.height * scale; ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih); finish(); };
    img.onerror = () => {setExporting(false);setExportError("Duvar fotoğrafı okunamadı. Fotoğrafı yeniden yükleyin.");};
    img.src = p.wallImage;
  };
  const downloadRender = () => {
    if(!p.canExport){setExportError("Render indirmek için aktif Usta Pro erişimi gerekir.");return;}
    const active = renderScene.current,
      box = host.current;
    if (!box) return;
    setExportError("");
    setExporting(true);
    if (p.wallImage) { downloadPhotoRender(); return; }
    if (!active) {
      const canvas=document.createElement("canvas");canvas.width=1920;canvas.height=1280;
      const ctx=canvas.getContext("2d");if(!ctx){setExporting(false);return;}
      ctx.fillStyle="#f4f6f5";ctx.fillRect(0,0,1920,1280);
      const side=p.view==="left"?"left":p.view==="right"?"right":"back";
      const width=side==="left"?p.leftWallW:side==="right"?p.rightWallW:p.wallW;
      const scale=Math.min(1760/width,1060/p.wallH),left=(1920-width*scale)/2,bottom=1160;
      ctx.strokeStyle="#627068";ctx.lineWidth=3;ctx.strokeRect(left,bottom-p.wallH*scale,width*scale,p.wallH*scale);
      photoModuleLayout(p,side).forEach(({m,x:normalizedX,y:normalizedY})=>{
        const start=normalizedX/100*width;
        const elevation=p.wallH-normalizedY/100*p.wallH-m.h;
        const x=left+start*scale,y=bottom-(elevation+m.h)*scale,w=m.w*scale,h=m.h*scale;
        drawPhotoCabinet(ctx,m,x,y,w,h,p.doorsOpen,p.production);
        ctx.fillStyle="#17231b";ctx.font="20px Arial";ctx.fillText(`${m.w} × ${m.h} cm`,x+5,y+26,Math.max(1,w-10));
      });
      ctx.fillStyle="#17231b";ctx.font="28px Arial";ctx.fillText(planar?"FURNECTO · Ölçülü duvar görünüşü":"FURNECTO · Ölçülü ön görünüş (3D desteği kullanılamıyor)",60,50);
      ctx.fillText(`${width} × ${p.wallH} cm`,60,1230);
      canvas.toBlob(blob=>{setExporting(false);if(!blob){setExportError("Görsel oluşturulamadı.");return;}const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="Furnecto-on-gorunus.png";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)},"image/png");
      return;
    }
    const w = 1920,
      h = Math.max(1080, Math.round((w * box.clientHeight) / box.clientWidth)),
      out = document.createElement("canvas"),
      ctx = out.getContext("2d");
    if (!ctx) {
      setExporting(false);
      return;
    }
    out.width = w;
    out.height = h;
    const finish = () => {
      const previousSize = active.renderer.getSize(new THREE.Vector2()),
        previousRatio = active.renderer.getPixelRatio(),
        previousAspect = active.camera.aspect;
      active.renderer.setPixelRatio(1);
      active.renderer.setSize(w, h, false);
      active.camera.aspect = w / h;
      active.camera.updateProjectionMatrix();
      active.renderer.render(active.scene, active.camera);
      ctx.drawImage(active.renderer.domElement, 0, 0, w, h);
      active.renderer.setPixelRatio(previousRatio);
      active.renderer.setSize(previousSize.x, previousSize.y, false);
      active.camera.aspect = previousAspect;
      active.camera.updateProjectionMatrix();
      ctx.fillStyle = "rgba(18,27,22,.74)";
      ctx.fillRect(0, h - 70, w, 70);
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${Math.max(18, w / 42)}px Arial`;
      ctx.fillText("FURNECTO", 36, h - 31);
      ctx.fillStyle = "#d9e2dc";
      ctx.font = `${Math.max(14, w / 70)}px Arial`;
      ctx.fillText("Ölçülü tasarım sunumu", 36 + Math.max(185, w / 6), h - 31);
      out.toBlob((blob) => {
        if (blob) {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "Furnecto-sunum-1920.png";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }
        setExporting(false);
      }, "image/png");
    };
    if (!p.wallImage) {
      ctx.fillStyle = "#e5ebe7";
      ctx.fillRect(0, 0, w, h);
      finish();
      return;
    }
    const img = new Image();
    img.onload = () => {
      const scale = Math.max(w / img.width, h / img.height),
        iw = img.width * scale,
        ih = img.height * scale;
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      finish();
    };
    img.onerror = finish;
    img.src = p.wallImage;
  };
  useEffect(() => {
    if (p.wallImage||planar) { renderScene.current = null; return; }
    const el = host.current;
    if (!el) return;
    const photo = Boolean(p.wallImage),
      scene = new THREE.Scene();
    scene.background = photo ? null : new THREE.Color(0xdde3e0);
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: photo,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      el.classList.add("no-webgl");
      return () => el.classList.remove("no-webgl");
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0, photo ? 0 : 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = light / 100;
    renderScene.current = { renderer, scene, camera };
    el.appendChild(renderer.domElement);
    const S = 0.01,
      H = p.wallH * S,
      W = p.wallW * S,
      LW = p.leftWallW * S,
      RW = p.rightWallW * S,
      root = new THREE.Group();
    scene.add(root);
    const distance = Math.max(4.5, W * 1.12) * (100 / zoom);
    camera.position.set(photo ? 0 : W * 0.54, (H * level) / 100, distance);
    camera.lookAt(0, H * 0.47, 0);
    scene.add(
      new THREE.HemisphereLight(0xfff7e8, 0x252b29, photo ? 1.25 : 1.75),
    );
    const key = new THREE.DirectionalLight(0xffdfbd, photo ? 2.25 : 3.4);
    key.position.set(-3.5, 6, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    scene.add(key);
    const fill = new THREE.PointLight(0xdbe8ff, photo ? 4.5 : 7.5, 14);
    fill.position.set(W / 2, H * 0.8, 3.5);
    scene.add(fill);
    if (p.view === "front") camera.position.set(0, H * 0.48, distance);
    if (p.view === "left")
      camera.position.set(-W * 0.9, H * 0.52, distance * 0.72);
    if (p.view === "right")
      camera.position.set(W * 0.9, H * 0.52, distance * 0.72);
    if (p.view === "top") camera.position.set(0, Math.max(5, H * 2.4), 1.8);
    camera.lookAt(
      0,
      p.view === "top" ? 0 : H * 0.46,
      p.view === "top" ? 1.4 : 0,
    );
    if (!photo) {
      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(W, H),
        new THREE.MeshPhysicalMaterial({ color: 0xf3f0e9, roughness: 0.82 }),
      );
      wall.position.y = H / 2;
      wall.receiveShadow = true;
      root.add(wall);
      const wallMat = new THREE.MeshPhysicalMaterial({
        color: 0xebe7df,
        roughness: 0.84,
      });
      const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(LW, H), wallMat);
      leftWall.rotation.y = Math.PI / 2;
      leftWall.position.set(-W / 2, H / 2, LW / 2);
      leftWall.receiveShadow = true;
      root.add(leftWall);
      const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(RW, H), wallMat);
      rightWall.rotation.y = -Math.PI / 2;
      rightWall.position.set(W / 2, H / 2, RW / 2);
      rightWall.receiveShadow = true;
      root.add(rightWall);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.max(10, W * 2), 7),
        new THREE.MeshPhysicalMaterial({ color: 0x8a705f, roughness: 0.7 }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0, 2);
      floor.receiveShadow = true;
      root.add(floor);
    } else {
      const catcher = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.max(10, W * 2), 6),
        new THREE.ShadowMaterial({ opacity: 0.28 }),
      );
      catcher.rotation.x = -Math.PI / 2;
      catcher.position.set(0, 0.001, 1.5);
      catcher.receiveShadow = true;
      root.add(catcher);
    }
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = 512;
    grainCanvas.height = 512;
    const c = grainCanvas.getContext("2d")!;
    c.fillStyle = "#c8bcad";
    c.fillRect(0, 0, 512, 512);
    for (let y = 2; y < 512; y += 4) {
      c.strokeStyle = `rgba(45,24,11,${0.04 + Math.random() * 0.07})`;
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(110, y - 4, 310, y + 5, 512, y);
      c.stroke();
    }
    const grain = new THREE.CanvasTexture(grainCanvas);
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(1.15, 3.6);
    grain.colorSpace = THREE.SRGBColorSpace;
    grain.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const walnut = new THREE.TextureLoader().load("/textures/olur-walnut.png");
    walnut.wrapS = walnut.wrapT = THREE.RepeatWrapping;
    walnut.repeat.set(1.2, 2.8);
    walnut.colorSpace = THREE.SRGBColorSpace;
    walnut.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const clickable: THREE.Object3D[] = [],
      box = (
        parent: THREE.Object3D,
        x: number,
        y: number,
        z: number,
        px: number,
        py: number,
        pz: number,
        mat: THREE.Material,
        r = 0.003,
      ) => {
        const mesh = new THREE.Mesh(
          new RoundedBoxGeometry(
            Math.max(0.008, x),
            Math.max(0.008, y),
            Math.max(0.008, z),
            4,
            r,
          ),
          mat,
        );
        mesh.position.set(px, py, pz);
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
      };
    const layout=roomLayout(p.modules,p.wallW,p.wallH,p.leftWallW,p.rightWallW);
    p.modules.forEach((mod) => {
      if(mod.construction){
        const place=layout.placements.find(p=>p.id===mod.id)!;
        const mesh=constructedRoomMesh(mod,p.doorsOpen,p.production?.thickness,p.production?.backThickness,p.production?.doorGap);
        mesh.scale.setScalar(S);mesh.position.set(place.x*S,place.bounds.y*S,place.z*S);mesh.rotation.y=place.rotation;mesh.userData.moduleId=mod.id;root.add(mesh);clickable.push(mesh);
        if(mod.id===p.selected){const outline=new THREE.BoxHelper(mesh,0xff7417);root.add(outline)}
        return;
      }
      const dimensions = roomDimensions(mod,p.production?.thickness,p.production?.backThickness,p.production?.doorGap);
      const mw = mod.w * S,
        mh = Math.max(.1,dimensions.bodyHeight) * S,
        md = mod.d * S;
      const placement=layout.placements.find(item=>item.id===mod.id)!;
      const x=placement.x*S,z=placement.z*S,rot=placement.rotation;
      const y = placement.y*S,
        g = new THREE.Group();
      const carrier=new THREE.Group();
      carrier.userData.moduleId=mod.id;carrier.position.set(x,y,z);carrier.rotation.y=rot;
      g.position.y=dimensions.supportHeight*S/2;carrier.add(g);root.add(carrier);clickable.push(carrier);
      const color = new THREE.Color(mod.color),
        plain = mod.color === "#eeeae1" || mod.color === "#42454a",
        materialMap = plain ? null : mod.color === "#8a4d27" ? walnut : grain,
        outer = new THREE.MeshPhysicalMaterial({
          color: materialMap === walnut ? 0xffffff : color,
          map: materialMap,
          roughness: 0.4,
          clearcoat: 0.14,
          clearcoatRoughness: 0.62,
        }),
        inner = new THREE.MeshStandardMaterial({
          color:
            materialMap === walnut
              ? 0x9b806f
              : color.clone().multiplyScalar(0.5),
          map: materialMap,
          roughness: 0.7,
        }),
        edge = new THREE.MeshPhysicalMaterial({
          color: color.clone().multiplyScalar(1.12),
          roughness: 0.38,
          clearcoat: 0.2,
        }),
        T = dimensions.thickness * S;
      box(g, T, mh, md, -mw / 2 + T / 2, 0, 0, outer);
      box(g, T, mh, md, mw / 2 - T / 2, 0, 0, outer);
      box(g, dimensions.inner*S, T, md, 0, -mh / 2 + T / 2, 0, outer);
      box(g, dimensions.inner*S, T, md, 0, mh / 2 - T / 2, 0, outer);
      box(
        g,
        dimensions.backWidth*S,
        dimensions.backHeight*S,
        dimensions.backThickness*S,
        0,
        0,
        dimensions.backMount==="overlay"?-md/2-dimensions.backThickness*S/2:-md / 2 + dimensions.backThickness*S/2,
        inner,
        0.001,
      );
      box(
        g,
        T,
        0.006,
        0.006,
        -mw / 2 + T / 2,
        mh / 2 - 0.004,
        md / 2,
        edge,
        0.001,
      );
      box(
        g,
        T,
        0.006,
        0.006,
        mw / 2 - T / 2,
        mh / 2 - 0.004,
        md / 2,
        edge,
        0.001,
      );
      for (let j = 0; j < mod.shelves; j++) {
        const sy = -mh / 2 + (dimensions.external?dimensions.doorBottom*S:0) + ((j + 1) * (dimensions.external?(dimensions.bodyHeight-dimensions.drawerZoneHeight)*S:mh)) / (mod.shelves + 1);
        box(g, dimensions.inner*S, T, dimensions.shelfDepth*S, 0, sy, 0.005, outer, 0.002);
        box(g, mw - 2 * T, 0.006, 0.008, 0, sy, md / 2 - 0.012, edge, 0.001);
      }
      const support=dimensions.supportHeight*S;
      if(support>0){
        const sy=-mod.h*S/2+support/2;
        if(mod.baseType==="plinth"){
          box(carrier,mw,support,T,0,sy,md/2-T/2,outer);
          box(carrier,mw,support,T,0,sy,-md/2+T/2,outer);
          box(carrier,T,support,md-2*T,-mw/2+T/2,sy,0,outer);
          box(carrier,T,support,md-2*T,mw/2-T/2,sy,0,outer);
        }else if(mod.baseType==="legs"){
          const count=mod.legCount??4,rows=Math.ceil(count/2),legMaterial=new THREE.MeshStandardMaterial({color:0x474747,roughness:.4});
          for(let i=0;i<count;i++)box(carrier,.035,support,.035,(i%2?1:-1)*(mw/2-.05),sy,-md/2+.05+Math.floor(i/2)*(md-.1)/Math.max(1,rows-1),legMaterial);
        }
      }
      if (mod.drawers > 0) {
        const count = mod.drawers,
          fh = dimensions.drawerFrontHeight*S;
        for (let j = 0; j < count; j++) {
          const fy = -mh/2+(dimensions.drawerBottom+dimensions.drawerGap)*S+fh/2+j*(fh+dimensions.drawerGap*S);
          const bw=dimensions.drawerBoxWidth*S,bd=dimensions.drawerDepth*S,bh=dimensions.drawerBoxHeight*S;
          if(bh>0&&bw>2*T&&bd>2*T){
            const bz=md/2-bd/2;
            box(g,T,bh,bd,-bw/2+T/2,fy,bz,inner);
            box(g,T,bh,bd,bw/2-T/2,fy,bz,inner);
            box(g,bw-2*T,bh,T,0,fy,bz-bd/2+T/2,inner);
            box(g,bw-2*T,bh,T,0,fy,bz+bd/2-T/2,inner);
            box(g,bw,.008,bd,0,fy-bh/2-.004,bz,inner);
          }
          box(
            g,
            dimensions.drawerFrontWidth*S,
            fh,
            T,
            0,
            fy,
            md / 2 + (dimensions.external?0.032:-0.025),
            outer,
            0.002,
          );
        }
      }
      if (mod.doors > 0) {
        const clear = dimensions.doorGap*S,
          dw = (mw - clear * (mod.doors + 1)) / mod.doors;
        for (let j = 0; j < mod.doors; j++) {
          const left = j % 2 === 0,
            pivot = new THREE.Group();
          pivot.position.set(
            -mw / 2 + clear + j * (dw + clear) + (left ? 0 : dw),
            -mh/2+(dimensions.doorBottom+dimensions.doorGap+dimensions.doorHeight/2)*S,
            md / 2 + 0.032,
          );
          if (p.doorsOpen) pivot.rotation.y = (left ? -1 : 1) * 1.48;
          g.add(pivot);
          box(
            pivot,
            dw,
            dimensions.doorHeight*S,
            T,
            ((left ? 1 : -1) * dw) / 2,
            0,
            0,
            outer,
            0.002,
          );
          box(
            pivot,
            0.006,
            dimensions.doorHeight*S-clear*2,
            0.006,
            (left ? 1 : -1) * (dw - 0.007),
            0,
            0.012,
            edge,
            0.001,
          );
        }
      }
      if (mod.id === p.selected) {
        const outline = new THREE.BoxHelper(carrier, 0xff7417);
        (outline.material as THREE.LineBasicMaterial).depthTest = false;
        (outline.material as THREE.LineBasicMaterial).transparent = true;
        (outline.material as THREE.LineBasicMaterial).opacity = 0.95;
        outline.renderOrder = 20;
        root.add(outline);
      }
    });
    root.position.set(shiftX / 25, shiftY / 25, 0);
    root.rotation.z = THREE.MathUtils.degToRad(tilt);
    const ray = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let mode: "room" | "module" | null = null,
      lastX = 0,
      active = 0,
      yaw = 0;
    let moving:THREE.Object3D|null=null,proposal:{x:number;y:number}|null=null;
    const dragPlane=new THREE.Plane(),dragOffset=new THREE.Vector3(),dragPoint=new THREE.Vector3(),originalPosition=new THREE.Vector3();
    const localPoint=(e:PointerEvent)=>{
      const r=renderer.domElement.getBoundingClientRect();
      pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
      ray.setFromCamera(pointer,camera);root.updateMatrixWorld(true);
      return ray.ray.clone().applyMatrix4(new THREE.Matrix4().copy(root.matrixWorld).invert()).intersectPlane(dragPlane,dragPoint);
    };
    const down = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1,
      );
      ray.setFromCamera(pointer, camera);
      const hits = ray.intersectObjects(clickable, true);
      if (hits.length) {
        let o: THREE.Object3D | null = hits[0].object;
        while (o && !o.userData.moduleId) o = o.parent;
        if (o?.userData.moduleId) {
          active = o.userData.moduleId;
          moving=o;proposal=null;originalPosition.copy(o.position);
          const mod=p.modules.find(m=>m.id===active)!;
          dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3((mod.wall??"back")==="back"?0:1,0,(mod.wall??"back")==="back"?1:0),o.position);
          const point=localPoint(e);if(point)dragOffset.copy(point).sub(o.position);
          mode = "module";
        }
      } else if (!photo) mode = "room";
      lastX = e.clientX;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!mode) return;
      const dx = e.clientX - lastX;
      if (mode === "module"&&moving) {
        const point=localPoint(e),mod=p.modules.find(m=>m.id===active);
        if(point&&mod){
          const center=point.clone().sub(dragOffset),side=mod.wall??"back",wallWidth=side==="left"?p.leftWallW:side==="right"?p.rightWallW:p.wallW;
          let left=(side==="back"?center.x/S+p.wallW/2:center.z/S)-mod.w/2;
          let top=p.wallH-center.y/S-mod.h/2;
          if(p.snap){left=Math.round(left/5)*5;top=Math.round(top/5)*5}
          const result=movePhotoModule(p.modules,{wallW:p.wallW,wallH:p.wallH,leftWallW:p.leftWallW,rightWallW:p.rightWallW},active,left/wallWidth*100,top/p.wallH*100,{snap:p.snap});
          if(result.moved){const changed=result.modules.find(m=>m.id===active)!;proposal={x:changed.photoX!,y:changed.photoY!};const placed=roomLayout(result.modules,p.wallW,p.wallH,p.leftWallW,p.rightWallW).placements.find(m=>m.id===active)!;moving.position.set(placed.x*S,placed.y*S,placed.z*S)}
        }
      }
      else {
        yaw += dx * 0.008;
        root.rotation.y = Math.max(-0.55, Math.min(0.55, yaw));
      }
      lastX = e.clientX;
    };
    const up = () => {if(mode==="module"){if(proposal)p.onPlace(active,proposal.x,proposal.y);p.onSelect(active)}mode=null;moving=null;proposal=null;};
    const cancel=()=>{if(moving)moving.position.copy(originalPosition);mode=null;moving=null;proposal=null;};
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel",cancel);
    const resize = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const obs = new ResizeObserver(resize);
    obs.observe(el);
    let frame = 0;
    const loop = () => {
      renderer.render(scene, camera);
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
      if (renderScene.current?.renderer === renderer) renderScene.current = null;
      scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();const materials=Array.isArray(object.material)?object.material:[object.material];materials.forEach(material=>material.dispose())}});
      renderer.dispose();
      renderer.domElement.remove();
      grain.dispose();
      walnut.dispose();
    };
  // Every prop read by the scene is listed below. Depending on the `p` object
  // itself would rebuild the complete WebGL scene on every parent render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    p.wallW,
    p.leftWallW,
    p.rightWallW,
    p.wallH,
    p.modules,
    p.production,
    p.selected,
    p.wallImage,
    p.doorsOpen,
    p.view,
    planar,
    p.onSelect,
    p.onPlace,
    p.snap,
    fov,
    level,
    zoom,
    light,
    shiftX,
    shiftY,
    tilt,
  ]);
  const placementCheck=roomLayout(p.modules,p.wallW,p.wallH,p.leftWallW,p.rightWallW);
  const outsideCount=placementCheck.placements.filter(item=>item.outside).length;
  const invalidPlacement=outsideCount>0||placementCheck.collisions.length>0;
  return (
    <div
      className={`photo-render ${p.wallImage ? "has-photo" : ""} ${photo3dReady&&p.wallImage?"webgl-photo":""} ${planar?"planar-view":""}`}
    >
      <div ref={surface} className="scene-surface" style={p.wallImage?{backgroundImage:`url(${p.wallImage})`,aspectRatio:photoRatio,width:`min(100cqw, ${photoRatio*100}cqh)`,height:"auto"}:planar?{aspectRatio:widthForSide(p,visibleSide(p))/p.wallH,width:`min(100cqw, ${widthForSide(p,visibleSide(p))/p.wallH*100}cqh)`,height:"auto"}:undefined}>
      <div className="photo-perspective-layer" style={p.wallImage?{transform:photoQuadCssMatrix(p.photoPerspective,surfaceSize.width,surfaceSize.height)}:undefined}>
      <div ref={host} className="room-canvas" />
      <CssCabinets {...p} surface={surface} renderedPhoto={photo3dReady&&Boolean(p.wallImage)} />
      <div ref={photoHost} className="photo-3d-layer" aria-hidden="true" />
      </div>
      {p.wallImage&&<>
        {calibrating&&<><svg className="photo-perspective-guides" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={p.photoPerspective.map(point=>`${point.x*100},${point.y*100}`).join(" ")}/></svg>{p.photoPerspective.map((point,index)=><button key={index} className="photo-perspective-handle" style={{left:`${point.x*100}%`,top:`${point.y*100}%`}} aria-label={`${["Sol üst","Sağ üst","Sağ alt","Sol alt"][index]} duvar köşesi`} onPointerDown={event=>{event.preventDefault();event.stopPropagation();calibrationDrag.current=index;event.currentTarget.setPointerCapture(event.pointerId)}} onPointerMove={event=>{if(calibrationDrag.current!==index)return;const rect=surface.current?.getBoundingClientRect();if(!rect)return;const next=[...p.photoPerspective] as PhotoQuad;next[index]={x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))};if(isValidPhotoQuad(next))p.onPhotoPerspectiveChange(next)}} onPointerUp={()=>{calibrationDrag.current=null}} onPointerCancel={()=>{calibrationDrag.current=null}}>{index+1}</button>)}</>}
        <div className={`photo-perspective-tools ${calibrating?"open":""}`}><button onClick={()=>setCalibrating(value=>!value)}>{calibrating?"Köşeleri bitir":"Perspektifi ayarla"}</button>{calibrating&&<><span>1–4 noktalarını fotoğraftaki duvarın köşelerine sürükle.</span><button className="reset-perspective" onClick={()=>p.onPhotoPerspectiveChange(DEFAULT_PHOTO_QUAD)}>Sıfırla</button></>}</div>
      </>}
      </div>
      {exportError&&<p className="render-error" role="alert">{exportError}</p>}
      {invalidPlacement&&<div role="alert" style={{position:"absolute",top:8,left:8,right:8,zIndex:30,background:"#fff1e8",color:"#842700",padding:12,borderRadius:8}}>{outsideCount} modül duvar sınırını aşıyor; {placementCheck.collisions.length} modül çifti çakışıyor. Sunum indirmek için yerleşimi düzelt.</div>}
      <button
        className="render-download"
        title={!p.canExport?"Render indirmek için aktif Usta Pro erişimi gerekir.":undefined}
        onClick={downloadRender}
        disabled={exporting||invalidPlacement||!p.canExport}
      >
        <ImageDown />
        <span className="render-long">{exporting ? "Hazırlanıyor…" : p.wallImage?(photo3dReady?"3D mekân görselini indir":"2D mekân çizimini indir"):"1920p sunum görselini indir"}</span>
        <span className="render-short">{exporting ? "Hazırlanıyor…" : "Görseli indir"}</span>
      </button>
      {p.wallImage ? <div className="photo-placement-help">Önce “Perspektifi ayarla” ile duvarın dört köşesini işaretle, sonra mobilyayı yerleştir.</div> : <div
        ref={panel}
        className={`photo-calibration ${panelSmall ? "calibration-small" : ""}`}
        style={
          panelPos
            ? {
                left: panelPos.x,
                top: panelPos.y,
                right: "auto",
                bottom: "auto",
              }
            : undefined
        }
      >
        <div
          className="calibration-head"
          onPointerDown={panelDown}
          onPointerMove={panelMove}
          onPointerUp={panelUp}
        >
          <GripHorizontal />
          <b>{p.wallImage ? "Fotoğraftaki yeri ayarla" : "Kamera ayarı"}</b>
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={togglePanel}
            aria-label={panelSmall ? "Ayarları aç" : "Ayarları küçült"}
          >
            <SlidersHorizontal />
          </button>
        </div>
        {!panelSmall && (
          <div className="calibration-controls">
            <label>
              Sağ / sol
              <input
                type="range"
                min="-60"
                max="60"
                value={shiftX}
                onChange={(e) => setShiftX(+e.target.value)}
              />
            </label>
            <label>
              Yukarı / aşağı
              <input
                type="range"
                min="-45"
                max="45"
                value={shiftY}
                onChange={(e) => setShiftY(+e.target.value)}
              />
            </label>
            <label>
              Eğim
              <input
                type="range"
                min="-8"
                max="8"
                step="0.5"
                value={tilt}
                onChange={(e) => setTilt(+e.target.value)}
              />
            </label>
            <label>
              Perspektif
              <input
                type="range"
                min="22"
                max="55"
                value={fov}
                onChange={(e) => setFov(+e.target.value)}
              />
            </label>
            <label>
              Yükseklik
              <input
                type="range"
                min="30"
                max="75"
                value={level}
                onChange={(e) => setLevel(+e.target.value)}
              />
            </label>
            <label>
              Yakınlık
              <input
                type="range"
                min="65"
                max="155"
                value={zoom}
                onChange={(e) => setZoom(+e.target.value)}
              />
            </label>
            <label>
              Işık
              <input
                type="range"
                min="65"
                max="160"
                value={light}
                onChange={(e) => setLight(+e.target.value)}
              />
            </label>
          </div>
        )}
      </div>}
    </div>
  );
}
type PhotoModule = RoomModule & { photoX?: number; photoY?: number };
const visibleSide = (p: Props): "back" | "left" | "right" => p.view === "left" ? "left" : p.view === "right" ? "right" : "back";
const widthForSide = (p: Props, side: "back" | "left" | "right") => side === "left" ? p.leftWallW : side === "right" ? p.rightWallW : p.wallW;
function photoModuleLayout(p: Props, side: "back" | "left" | "right") {
  return layoutPhotoModules(p.modules, { wallW: p.wallW, wallH: p.wallH, leftWallW: p.leftWallW, rightWallW: p.rightWallW }, side);
}
function drawPhotoCabinet(ctx: CanvasRenderingContext2D, m: PhotoModule, x: number, y: number, w: number, h: number,doorsOpen=false,production?:ProductionSettings) {
  if(m.construction){ctx.save();for(const face of constructedFrontFaces(m,doorsOpen,production?.thickness,production?.backThickness,production?.doorGap)){ctx.beginPath();face.points.forEach(([px,py],i)=>{const sx=x+(px/m.w+.5)*w,sy=y+py/m.h*h;if(i===0)ctx.moveTo(sx,sy);else ctx.lineTo(sx,sy)});ctx.closePath();ctx.fillStyle=face.color;ctx.globalAlpha=face.opacity;ctx.fill()}ctx.restore();return}

  const original=roomDimensions(m,production?.thickness,production?.backThickness,production?.doorGap),support=h*original.supportHeight/m.h;
  if(support>0){
    ctx.save();ctx.fillStyle=m.baseType==="legs"?"#474747":m.color;
    if(m.baseType==="legs"){const n=Math.ceil((m.legCount??4)/2);for(let i=0;i<n;i++)ctx.fillRect(x+w*.05+i*w*.85/Math.max(1,n-1),y+h-support,w*.04,support)}
    else ctx.fillRect(x,y+h-support,w,support);
    ctx.restore();h-=support;m={...m,h:original.bodyHeight,baseType:"none"};
  }
  const side = Math.max(7, Math.min(w * .11, 46)), border = Math.max(3, Math.min(w * .035, 11));
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,.48)"; ctx.shadowBlur = Math.max(10, w * .08); ctx.shadowOffsetX = Math.max(5, w * .025); ctx.shadowOffsetY = Math.max(7, h * .035);
  ctx.fillStyle = m.color; ctx.fillRect(x, y, w, h); ctx.shadowColor = "transparent";
  ctx.fillStyle = "rgba(45,28,17,.65)"; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + side, y + side * .26); ctx.lineTo(x + w + side, y + h - side * .2); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.lineWidth = border; ctx.strokeStyle = "#51331f"; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.fillRect(x + border, y + border, w - border * 2, h - border * 2);
  const dims=roomDimensions(m,production?.thickness,production?.backThickness,production?.doorGap),doorTop=y+h-(dims.doorBottom+dims.doorGap+dims.doorHeight)/m.h*h;
  ctx.strokeStyle="#51331f";ctx.lineWidth=Math.max(2,border*.4);
  if(m.doors>0&&!doorsOpen)for(let i=0;i<m.doors;i++)ctx.strokeRect(x+i*w/m.doors,doorTop,w/m.doors,dims.doorHeight/m.h*h);
  if(m.doors===0||doorsOpen)for(let i=1;i<=m.shelves;i++){const sy=doorTop+dims.doorHeight/m.h*h*i/(m.shelves+1);ctx.beginPath();ctx.moveTo(x+border,sy);ctx.lineTo(x+w-border,sy);ctx.stroke()}
  if(dims.external||m.doors===0||doorsOpen)for(let i=0;i<m.drawers;i++){const bottom=dims.drawerBottom+dims.drawerGap+i*(dims.drawerFrontHeight+dims.drawerGap);ctx.strokeRect(x+(m.w-dims.drawerFrontWidth)/m.w*w/2,y+h-(bottom+dims.drawerFrontHeight)/m.h*h,dims.drawerFrontWidth/m.w*w,dims.drawerFrontHeight/m.h*h)}
  ctx.restore();
}
function CssCabinets(p: Props & {renderedPhoto?:boolean;surface:RefObject<HTMLDivElement|null>}) {
  const drag = useRef({ id: 0, dx: 0, dy: 0 });
  const side = visibleSide(p);
  const displayW = widthForSide(p, side);
  const positionedModules = photoModuleLayout(p, side);
  const sourcePosition=(clientX:number,clientY:number)=>{
    const rect=p.surface.current?.getBoundingClientRect();if(!rect||!rect.width||!rect.height)return{x:0,y:0};
    const point={x:(clientX-rect.left)/rect.width,y:(clientY-rect.top)/rect.height};
    if(!p.wallImage)return{x:point.x*100,y:point.y*100};
    try{const source=mapPhotoPoint(point,solvePhotoHomography(p.photoPerspective,DEFAULT_PHOTO_QUAD));return{x:source.x*100,y:source.y*100}}catch{return{x:point.x*100,y:point.y*100}}
  };
  const place = (id: number, rawX: number, rawY: number) => {
    const x = p.snap ? (Math.round((rawX / 100 * displayW) / 5) * 5 / displayW) * 100 : rawX;
    const y = p.snap ? (Math.round((rawY / 100 * p.wallH) / 5) * 5 / p.wallH) * 100 : rawY;
    p.onPlace(id, x, y);
  };
  return <div className="css-cabinets" aria-label="Fotoğrafta yerleştirilen mobilyalar">
    {positionedModules.map(({ m, x, y, width, height }) => {const dims=roomDimensions(m,p.production?.thickness,p.production?.backThickness,p.production?.doorGap);return <div
      key={m.id}
      role="button" tabIndex={0} aria-label={p.canExport?`${m.name} ${m.w} × ${m.h} cm; seç ve ok tuşlarıyla taşı`:`${m.name}; seç ve ok tuşlarıyla taşı`}
      className={`css-cabinet ${dims.supportHeight>0?"with-support":""} ${m.id === p.selected ? "selected" : ""}`}
      style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%`, background: p.renderedPhoto||dims.supportHeight>0?"transparent":m.color }}
      onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.onSelect(m.id)}const step=e.shiftKey?10:p.snap?5:1;if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();place(m.id,x+(e.key==="ArrowLeft"?-step:e.key==="ArrowRight"?step:0)/displayW*100,y+(e.key==="ArrowUp"?-step:e.key==="ArrowDown"?step:0)/p.wallH*100)}}}
      onPointerDown={(e) => {
        if (!p.surface.current) return;
        const position=sourcePosition(e.clientX,e.clientY);
        drag.current = { id: m.id, dx: position.x-x, dy: position.y-y };
        p.onSelect(m.id); e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current.id !== m.id) return;
        const position=sourcePosition(e.clientX,e.clientY);
        place(m.id, position.x-drag.current.dx, position.y-drag.current.dy);
      }}
      onPointerUp={() => (drag.current.id = 0)} onPointerCancel={() => (drag.current.id = 0)}>
      <div className="css-inner" style={{bottom:m.construction?0:`${dims.supportHeight/m.h*100}%`,background:m.construction?"transparent":m.color,border:m.construction?0:undefined}}>
        {m.construction?<svg viewBox={`${-m.w/2} 0 ${m.w} ${m.h}`} style={{position:"absolute",inset:0,width:"100%",height:"100%",overflow:"visible",pointerEvents:"none"}}>{constructedFrontFaces(m,p.doorsOpen,p.production?.thickness,p.production?.backThickness,p.production?.doorGap).map((f,i)=><polygon key={i} points={f.points.map(p=>p.join(',')).join(' ')} fill={f.color} opacity={f.opacity}/>)}</svg>:<>        {(m.doors===0||p.doorsOpen)&&Array.from({ length: m.shelves }, (_, i) => <i key={i} style={{ bottom: `${(dims.doorBottom+(i+1)*dims.doorHeight/(m.shelves+1))/dims.bodyHeight*100}%` }} />)}
        {(dims.external||m.doors===0||p.doorsOpen)&&Array.from({ length: m.drawers || 0 }, (_, i) => <b key={i} style={{bottom:`${(dims.drawerBottom+dims.drawerGap+i*(dims.drawerFrontHeight+dims.drawerGap))/dims.bodyHeight*100}%`,height:`${dims.drawerFrontHeight/dims.bodyHeight*100}%`,left:`${(m.w-dims.drawerFrontWidth)/m.w*50}%`,width:`${dims.drawerFrontWidth/m.w*100}%`,background:m.color}} />)}
        {m.doors > 0 && Array.from({ length: m.doors }, (_, i) => <span key={i} style={{position:"absolute",left:`${i*100/m.doors}%`,bottom:`${(dims.doorBottom+dims.doorGap)/dims.bodyHeight*100}%`,height:`${dims.doorHeight/dims.bodyHeight*100}%`,width:`${100/m.doors}%`}} className={p.doorsOpen ? "open" : ""} />)}</>}
      </div>
      {!m.construction&&dims.supportHeight>0&&<div className="css-support" style={{height:`${dims.supportHeight/m.h*100}%`}}>{m.baseType==="plinth"?<span style={{background:m.color}}/>:Array.from({length:Math.ceil((m.legCount??4)/2)},(_,i)=><i key={i}/>)}</div>}
      {m.id === p.selected && <div className="css-module-measure" aria-live="polite"><b>{m.name}</b>{p.canExport&&<span>{m.w} × {m.h} × {m.d} cm</span>}</div>}
    </div>})}
  </div>;
}
