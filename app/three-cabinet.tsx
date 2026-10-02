"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import {renderThreePng} from "../lib/render-export";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {cabinetDoorLayout, compileCabinetManufacturing, type CabinetDoor} from "../lib/manufacturing/cabinet";
import { backPanelDimensions, backDepthDeduction } from "../lib/manufacturing/back-panel";
type DrawerGroup = {
  id: number;
  qty: number;
  section: number;
  level: number;
  front?: "internal" | "external";
  frontWidthMode?: "door" | "opening" | "custom";
  frontWidth?: number;
  frontHeight?: number;
};
type Props = {
  t?: number;
  backThickness?: number;
  w: number;
  h: number;
  d: number;
  sections: number;
  shelves: number;
  shelfLevels?: number[];
  drawerGroups?: DrawerGroup[];
  drawerGap?: number;
  drawerLength?: number;
  drawerSideHeight?: number;
  drawerInnerHeightOffset?: number;
  baseType?: "none" | "plinth" | "legs";
  baseHeight?: number;
  legCount?: number;
  hanger: boolean;
  door: string;
  doorCount?: number;
  trackCount?: number;
  slideOverlap?: number;
  trackDrop?: number;
  doorLeafMaterial?: "panel18" | "aluminumGlass";
  frameFace?: number;
  frameDepth?: number;
  glassInset?: number;
  glassThickness?: number;
  doorGap?: number;
  open: boolean;
  tone: string;
  glassTone: string;
};
export type CabinetRenderHandle = {capture:()=>Promise<Blob>;fit:()=>void};
const ThreeCabinet = forwardRef<CabinetRenderHandle,Props>(function ThreeCabinet({
  t = 1.8,
  backThickness = 0.4,
  w,
  h,
  d,
  sections,
  shelves,
  shelfLevels = [],
  drawerGroups = [],
  drawerGap = 1.25,
  drawerLength = 50,
  drawerSideHeight = 14,
  drawerInnerHeightOffset = 2,
  baseType = "none",
  baseHeight = 10,
  legCount = 4,
  hanger,
  door,
  doorCount,
  trackCount = 2,
  slideOverlap = 3,
  trackDrop = 4,
  doorLeafMaterial = "panel18",
  frameFace = 4.5,
  frameDepth = 2,
  glassInset = 3.5,
  glassThickness = 0.4,
  doorGap = 0.3,
  open,
  tone,
  glassTone,
}: Props, captureRef) {
  const ref = useRef<HTMLDivElement>(null);
  const renderer = useRef<THREE.WebGLRenderer|null>(null);
  const active = useRef<{renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera}|null>(null);
  const fitView = useRef<()=>void>(()=>{});
  useImperativeHandle(captureRef,()=>({fit:()=>fitView.current(),capture:()=>{
    const current=active.current;
    if(!current)throw Error("Bu cihazda 3D görsel üretilemiyor. WebGL destekli bir tarayıcı deneyin.");
    return renderThreePng(current.renderer,current.scene,current.camera,1600,1600);
  }}),[]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const s = new THREE.Scene(),
      c = new THREE.PerspectiveCamera(32, 1, 1, 100);
    let r: THREE.WebGLRenderer;
    try {
      r = renderer.current ?? new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      renderer.current = r;
    } catch {
      el.classList.add("no-webgl");
      return () => el.classList.remove("no-webgl");
    }
    r.setSize(560, 560);
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.08;
    active.current={renderer:r,scene:s,camera:c};
    if(r.domElement.parentNode!==el)el.appendChild(r.domElement);
    c.position.set(5, 3.5, 8);
    c.lookAt(0, 2.2, 0);
    s.add(new THREE.HemisphereLight(0xfff1db, 0x30241c, 2.4));
    const l = new THREE.DirectionalLight(0xffdeb0, 4);
    l.position.set(-4, 7, 5);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.camera.near = 0.5;
    l.shadow.camera.far = 30;
    l.shadow.camera.left = l.shadow.camera.bottom = -8;
    l.shadow.camera.right = l.shadow.camera.top = 8;
    s.add(l);
    const fill = new THREE.DirectionalLight(0xddeaff, 1.35);
    fill.position.set(5, 3, -4);
    s.add(fill);
    const grain = document.createElement("canvas");
    grain.width = 256;
    grain.height = 256;
    const gx = grain.getContext("2d")!;
    gx.fillStyle = "#b7aa9c";
    gx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 5) {
      gx.beginPath();
      gx.strokeStyle = `rgba(65,39,20,${0.07 + Math.random() * 0.1})`;
      gx.lineWidth = 0.7 + Math.random();
      for (let x = 0; x <= 256; x += 8)
        gx.lineTo(x, y + Math.sin(x * 0.045 + y) * 3);
      gx.stroke();
    }
    const tex = new THREE.CanvasTexture(grain);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.2, 3.4);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    const base = new THREE.Color(tone),
      shade = base.clone().multiplyScalar(0.48),
      woodish = base.r > base.b * 1.18 && base.r > base.g * 0.98;
    const mat = new THREE.MeshPhysicalMaterial({
        color: base,
        map: woodish ? tex : null,
        roughness: 0.42,
        metalness: 0.02,
        clearcoat: 0.1,
        clearcoatRoughness: 0.6,
      }),
      dark = new THREE.MeshStandardMaterial({
        color: shade,
        map: woodish ? tex : null,
        roughness: 0.66,
      }),
      glass = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(glassTone),
        transparent: true,
        opacity: 0.3,
        roughness: 0.06,
        metalness: 0.05,
        transmission: 0.42,
        thickness: 0.04,
      }),
      metal = new THREE.MeshStandardMaterial({
        color: 0xc9c9c9,
        metalness: 0.92,
        roughness: 0.2,
      });
    const g = new THREE.Group();
    s.add(g);
    const totalH = 5,
      scale = totalH / Math.max(1, h),
      support = (baseType === "none" ? 0 : baseHeight) * scale,
      H = Math.max(0.1, totalH - support),
      W = w * scale,
      D = d * scale,
      T = t * scale,
      body = new THREE.Group();
    const span = Math.max(5, W, D * 1.3);
    c.position.set(span * 0.62, 3.7, span * 1.05 + 2.8);
    c.lookAt(0, 2.35, 0);
    body.position.y = support;
    g.add(body);
    function mesh(
      x: number,
      y: number,
      z: number,
      px: number,
      py: number,
      pz: number,
      m: THREE.Material = mat,
      parent: THREE.Object3D = body,
    ) {
      const radius = Math.min(0.025, x / 5, y / 5, z / 5),
        q = new THREE.Mesh(new RoundedBoxGeometry(x, y, z, 3, radius), m);
      q.position.set(px, py, pz);
      q.castShadow = true;
      q.receiveShadow = true;
      parent.add(q);
      return q;
    }
    const back = backPanelDimensions(
        h - (baseType === "none" ? 0 : baseHeight),
        w,
        t,
        backThickness,
      ),
      backZ =
        back.mount === "overlay"
          ? -D / 2 - (backThickness * scale) / 2
          : -D / 2 + (backThickness * scale) / 2;
    mesh(T, H, D, -W / 2 + T / 2, H / 2, 0);
    mesh(T, H, D, W / 2 - T / 2, H / 2, 0);
    mesh(W - 2 * T, T, D, 0, T / 2, 0);
    mesh(W - 2 * T, T, D, 0, H - T / 2, 0);
    mesh(
      back.w * scale,
      back.h * scale,
      backThickness * scale,
      0,
      H / 2,
      backZ,
      dark,
    );
    const sw = (W - 2 * T - (sections - 1) * T) / sections,backDepth=backDepthDeduction(backThickness)*scale;
    for (let j = 1; j < sections; j++)
      mesh(T, H - 2 * T, D - backDepth, -W / 2 + T + j * sw + (j - 0.5) * T, H / 2, backDepth/2);
    for (let j = 0; j < sections; j++)
      for (let i = 0; i < shelves; i++) {
        const level = shelfLevels[i] ?? ((i + 1) * 100) / (shelves + 1),
          y = T + ((H - 2 * T) * level) / 100;
        mesh(sw, T, D - backDepth, -W / 2 + T + sw / 2 + j * (sw + T), y, backDepth/2);
      }
    if (hanger)
      mesh(sw - 0.18, 0.05, 0.05, -W / 2 + T + sw / 2, H - 0.75, 0.1, metal);
    const manufacturing=compileCabinetManufacturing({w,h,d,t,door:door as CabinetDoor,dividers:sections-1,shelves,
      doorCount:doorCount??sections,slideOverlap,trackDrop,trackCount,drawerGroups,drawerGap,drawerLength,
      drawerSideHeight,drawerInnerHeightOffset,drawerRailName:"Ray",baseType,baseHeight,legCount,backThickness,
      doorLeafMaterial,frameFace,frameDepth,glassInset,glassThickness});
    for (const group of drawerGroups) {
      const drawerX =
          -W / 2 +
          T +
          sw / 2 +
          (Math.max(1, Math.min(sections, group.section)) - 1) * (sw + T),
        drawerBase =
          group.front === "external"
            ? doorGap * scale
            : T + ((H - 2 * T) * group.level) / 100,
        frontHeight = group.front === "external" ? (group.frontHeight ?? 18) : 18,
        sectionDoorWidth = (w - doorGap * (sections + 1)) / sections,
        frontWidth =
          group.front !== "external"
            ? sw / scale - 0.4
            : group.frontWidthMode === "custom" && group.frontWidth
              ? group.frontWidth
              : group.frontWidthMode === "opening"
                ? sw / scale - 0.4
                : sectionDoorWidth;
      const side=manufacturing.parts.find(p=>p.id===`drawer-side-${group.id}`)!,
        rail=manufacturing.parts.find(p=>p.id===`drawer-rail-${group.id}`)!,
        bottom=manufacturing.parts.find(p=>p.id===`drawer-bottom-${group.id}`);
      if(!side || !rail || !bottom)continue;
      for (let i = 0; i < group.qty; i++) {
        const outer=bottom.w*scale,length=side.w*scale,frontBottom=drawerBase+i*(frontHeight+doorGap)*scale,
          boxBottom=Math.max(T,frontBottom+T),boxFront=D/2-(group.front==="external"?0:T),boxZ=boxFront-length/2;
        mesh(outer,bottom.t*scale,length,drawerX,boxBottom+bottom.t*scale/2,boxZ,dark);
        for(const sign of [-1,1]){
          mesh(T,side.h*scale,length,drawerX+sign*(outer-T)/2,boxBottom+bottom.t*scale+side.h*scale/2,boxZ,mat);
          mesh(rail.w*scale,rail.h*scale,T,drawerX,boxBottom+bottom.t*scale+rail.h*scale/2,boxZ+sign*(length-T)/2,mat);
        }
        mesh(
          frontWidth * scale,
          frontHeight * scale,
          T,
          drawerX,
          drawerBase + (frontHeight / 2 + i * (frontHeight + doorGap)) * scale,
          group.front === "external" ? D / 2 + (door === "glass" ? frameDepth * scale - T / 2 : T / 2) : D / 2 - T / 2,
          mat,
        );
      }
    }
    if (support > 0) {
      if (baseType === "plinth") {
        mesh(W, support, T, 0, support / 2, D / 2 - T / 2, mat, g);
        mesh(W, support, T, 0, support / 2, -D / 2 + T / 2, mat, g);
        mesh(T, support, D - 2 * T, -W / 2 + T / 2, support / 2, 0, mat, g);
        mesh(T, support, D - 2 * T, W / 2 - T / 2, support / 2, 0, mat, g);
      } else {
        const rows = Math.ceil(legCount / 2);
        for (let i = 0; i < legCount; i++)
          mesh(
            0.12,
            support,
            0.12,
            (i % 2 ? 1 : -1) * (W / 2 - 0.16),
            support / 2,
            -D / 2 +
              0.16 +
              (Math.floor(i / 2) * (D - 0.32)) / Math.max(1, rows - 1),
            metal,
            g,
          );
      }
    }
    if (door !== "open") {
      const framed =
          door === "glass" ||
          (door === "sliding" && doorLeafMaterial === "aluminumGlass"),
        leaves=cabinetDoorLayout({w,door:door as CabinetDoor,doorCount:doorCount??sections,slideOverlap,trackDrop,drawerGroups,dividers:sections-1},H/scale),
        qty=leaves.length,
        dw=leaves[0].width*scale;
      const addDoorLeaf = (
        parent: THREE.Object3D,
        width: number,
        height: number,
        px: number,
        py: number,
        pz: number,
      ) => {
        if (!framed) {
          mesh(width, height, (door === "sliding" ? 1.8 : t) * scale, px, py, pz, mat, parent);
          return;
        }
        const face = Math.min(frameFace * scale, width * 0.42, height * 0.42),
          depth = frameDepth * scale,
          glassW = Math.max(0.04, width - 2 * glassInset * scale),
          glassH = Math.max(0.04, height - 2 * glassInset * scale);
        mesh(face, height, depth, px - width / 2 + face / 2, py, pz, metal, parent);
        mesh(face, height, depth, px + width / 2 - face / 2, py, pz, metal, parent);
        mesh(width - 2 * face, face, depth, px, py + height / 2 - face / 2, pz, metal, parent);
        mesh(width - 2 * face, face, depth, px, py - height / 2 + face / 2, pz, metal, parent);
        mesh(
          glassW,
          glassH,
          glassThickness * scale,
          px,
          py,
          pz - depth / 8,
          glass,
          parent,
        );
      };
      if (door === "sliding") {
        for (let rail = 0; rail < trackCount; rail++) {
          const z = D / 2 + 0.05 + rail * 0.055;
          mesh(
            W - 0.04,
            0.035,
            0.035,
            0,
            trackCount === 1 ? H - 0.08 : 0.08,
            z,
            metal,
          );
          if (trackCount > 1)
            mesh(W - 0.04, 0.035, 0.035, 0, H - 0.08, z, metal);
        }
      }
      for (let i = 0; i < qty; i++) {
        const leaf=leaves[i],doorH=leaf.height*scale,doorY=(leaf.bottom+leaf.height/2)*scale,
          doorX=leaf.x*scale,doorZ=D/2+(framed?frameDepth:door==="sliding"?1.8:t)*scale/2+
            (door==="sliding"?(i%Math.max(1,trackCount))*(framed?frameDepth+.3:2.1)*scale:0);
        if (open && door === "sliding") {
          const shift = i % 2 === 0 ? -dw * 0.72 : dw * 0.72;
          addDoorLeaf(
            body,
            dw,
            doorH,
            doorX + shift,
            doorY,
            doorZ,
          );
          continue;
        }
        if (open) {
          const left = i % 2 === 0,
            pivot = new THREE.Group();
          pivot.position.set(
            doorX + (left ? -dw / 2 : dw / 2),
            doorY,
            doorZ,
          );
          pivot.rotation.y = (left ? -1 : 1) * 1.48;
          body.add(pivot);
          addDoorLeaf(
            pivot,
            dw,
            doorH,
            ((left ? 1 : -1) * dw) / 2,
            0,
            0,
          );
        } else
          addDoorLeaf(
            body,
            dw,
            doorH,
            doorX,
            doorY,
            doorZ,
          );
      }
    }
    let yaw = -0.42,
      dragging = false,
      lastX = 0;
    g.rotation.y = yaw;
    r.domElement.style.touchAction = "none";
    const down = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        r.domElement.setPointerCapture(e.pointerId);
      },
      move = (e: PointerEvent) => {
        if (!dragging) return;
        yaw += (e.clientX - lastX) * 0.012;
        g.rotation.y = yaw;
        lastX = e.clientX;
      },
      up = () => {
        dragging = false;
      };
    r.domElement.addEventListener("pointerdown", down);
    r.domElement.addEventListener("pointermove", move);
    r.domElement.addEventListener("pointerup", up);
    r.domElement.addEventListener("pointercancel", up);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({ opacity: 0.25 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    s.add(floor);
    const fit = () => {
      const width = Math.max(1, el.clientWidth), height = Math.max(1, el.clientHeight);
      r.setSize(width, height, false);
      c.aspect = width / height;
      // Bound all rotations around the cabinet's vertical axis, including open doors.
      g.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(g), center = new THREE.Vector3(0, totalH / 2, 0);
      const extent = new THREE.Vector3(
        Math.max(Math.abs(bounds.min.x), Math.abs(bounds.max.x)),
        Math.max(Math.abs(bounds.min.y-center.y), Math.abs(bounds.max.y-center.y)),
        Math.max(Math.abs(bounds.min.z), Math.abs(bounds.max.z)),
      );
      const halfVertical = THREE.MathUtils.degToRad(c.fov / 2);
      const halfHorizontal = Math.atan(Math.tan(halfVertical) * c.aspect);
      const distance = extent.length() * 1.12 / Math.sin(Math.min(halfVertical, halfHorizontal));
      c.position.copy(center).add(new THREE.Vector3(.55, .18, 1).normalize().multiplyScalar(distance));
      c.lookAt(center);
      c.near = .1;
      c.far = Math.max(100, distance + extent.length() * 3);
      c.updateProjectionMatrix();
    };
    fitView.current = fit;
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    fit();
    let id = 0;
    const loop = () => {
      r.render(s, c);
      id = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      if(active.current?.renderer===r)active.current=null;
      observer.disconnect();
      fitView.current = ()=>{};
      cancelAnimationFrame(id);
      r.domElement.removeEventListener("pointerdown", down);
      r.domElement.removeEventListener("pointermove", move);
      r.domElement.removeEventListener("pointerup", up);
      r.domElement.removeEventListener("pointercancel", up);
      s.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      [mat, dark, glass, metal, floor.material].forEach((m) => m.dispose());
      tex.dispose();
      l.shadow.dispose();

    };
  }, [
    t,
    backThickness,
    w,
    h,
    d,
    sections,
    shelves,
    shelfLevels,
    drawerGroups,
    drawerGap,
    drawerLength,
    drawerSideHeight,
    drawerInnerHeightOffset,
    baseType,
    baseHeight,
    legCount,
    hanger,
    door,
    doorCount,
    trackCount,
    slideOverlap,
    trackDrop,
    doorLeafMaterial,
    frameFace,
    frameDepth,
    glassInset,
    glassThickness,
    doorGap,
    open,
    tone,
    glassTone,
  ]);
  useEffect(()=>()=>{
    const current=renderer.current;
    renderer.current=null;
    if(current){current.dispose();current.forceContextLoss();current.domElement.remove()}
  },[]);
  return <div ref={ref} className="three-cabinet" aria-label="Üç boyutlu dolap modeli"><svg className="webgl-fallback" viewBox="0 0 420 520" role="img" aria-label="Ölçülü dolap ön görünüşü"><rect x="52" y="24" width="316" height="442" rx="3" fill={tone} stroke="#30231d" strokeWidth="12"/>{Array.from({length:Math.max(0,sections-1)},(_,i)=><line key={`section-${i}`} x1={52+(i+1)*316/sections} y1="30" x2={52+(i+1)*316/sections} y2="460" stroke="#30231d" strokeWidth="8"/>)}{Array.from({length:shelves},(_,i)=><line key={`shelf-${i}`} x1="58" y1={70+(i+1)*340/(shelves+1)} x2="362" y2={70+(i+1)*340/(shelves+1)} stroke="#4a3429" strokeWidth="6"/>)}{door!=="open"&&!open&&Array.from({length:Math.max(1,doorCount??sections)},(_,i)=><rect key={`door-${i}`} x={58+i*304/Math.max(1,doorCount??sections)} y="30" width={304/Math.max(1,doorCount??sections)} height="430" fill={door==="glass"?glassTone:tone} fillOpacity={door==="glass"?.58:.94} stroke="#5a4032" strokeWidth="3"/>)}<text x="210" y="505" textAnchor="middle">{w} × {h} × {d} cm · 3D desteklenmeyen cihazda ön görünüş</text></svg></div>;
});
export default ThreeCabinet;
