"use client";
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { GripHorizontal, ImageDown, SlidersHorizontal } from "lucide-react";
import * as THREE from "three";
import {roomDimensions} from "../../lib/manufacturing/room";
import {roomLayout} from "../../lib/room-layout";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { RoomModule } from "./page";
type Props = {
  wallW: number;
  leftWallW: number;
  rightWallW: number;
  activeWall: "back" | "left" | "right";
  wallH: number;
  modules: RoomModule[];
  selected: number;
  wallImage: string;
  doorsOpen: boolean;
  view: "perspective" | "front" | "left" | "right" | "top";
  onSelect: (id: number) => void;
  onMove: (id: number, delta: number) => void;
};
export default function RoomScene(p: Props) {
  const host = useRef<HTMLDivElement>(null),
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
  useEffect(() => {
    try {
      const v = localStorage.getItem("olur-camera-pos");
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
  useEffect(() => {
    if (p.wallImage) setPanelSmall(false);
  }, [p.wallImage]);
  useEffect(() => {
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
  }, [p.view]);
  const downloadRender = () => {
    const active = renderScene.current,
      box = host.current;
    if (!active || !box) return;
    setExporting(true);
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
      ctx.fillText("OLUR MOBİLYA", 36, h - 31);
      ctx.fillStyle = "#d9e2dc";
      ctx.font = `${Math.max(14, w / 70)}px Arial`;
      ctx.fillText("Ölçülü tasarım sunumu", 36 + Math.max(185, w / 6), h - 31);
      out.toBlob((blob) => {
        if (blob) {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "Olur-Mobilya-sunum-1920.png";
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
      const mw = mod.w * S,
        mh = mod.h * S,
        md = mod.d * S;
      const placement=layout.placements.find(item=>item.id===mod.id)!;
      const x=placement.x*S,z=placement.z*S,rot=placement.rotation;
      const y = placement.y*S,
        g = new THREE.Group();
      g.userData.moduleId = mod.id;
      g.position.set(x, y, z);
      g.rotation.y = rot;
      root.add(g);
      clickable.push(g);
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
        dimensions = roomDimensions(mod),
        T = dimensions.thickness * S;
      box(g, T, mh, md, -mw / 2 + T / 2, 0, 0, outer);
      box(g, T, mh, md, mw / 2 - T / 2, 0, 0, outer);
      box(g, dimensions.inner*S, T, md, 0, -mh / 2 + T / 2, 0, outer);
      box(g, dimensions.inner*S, T, md, 0, mh / 2 - T / 2, 0, outer);
      box(
        g,
        mw - 2 * T,
        mh - 2 * T,
        0.018,
        0,
        0,
        -md / 2 + 0.009,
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
        const sy = -mh / 2 + ((j + 1) * mh) / (mod.shelves + 1);
        box(g, dimensions.inner*S, T, dimensions.shelfDepth*S, 0, sy, 0.005, outer, 0.002);
        box(g, mw - 2 * T, 0.006, 0.008, 0, sy, md / 2 - 0.012, edge, 0.001);
      }
      box(
        g,
        mw - 0.035,
        0.085,
        md - 0.08,
        0,
        -mh / 2 + 0.043,
        -0.005,
        new THREE.MeshPhysicalMaterial({
          color: color.clone().multiplyScalar(0.42),
          roughness: 0.6,
        }),
        0.002,
      );
      if (mod.drawers > 0) {
        const count = mod.drawers,
          zoneH = dimensions.drawerZoneHeight*S,
          cy =
            mod.drawerZone === "top"
              ? mh / 2 - zoneH / 2 - T
              : mod.drawerZone === "middle"
                ? 0
                : -mh / 2 + zoneH / 2 + T,
          fh = dimensions.drawerFrontHeight*S;
        for (let j = 0; j < count; j++) {
          const fy = cy - zoneH / 2 + 0.006 + fh / 2 + j * (fh + 0.006);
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
            md / 2 + 0.035,
            outer,
            0.002,
          );
          box(g, mw * 0.22, 0.012, 0.014, 0, fy, md / 2 + 0.052, edge, 0.003);
        }
      }
      if (mod.doors > 0) {
        const clear = 0.003,
          dw = (mw - clear * (mod.doors + 1)) / mod.doors;
        for (let j = 0; j < mod.doors; j++) {
          const left = j % 2 === 0,
            pivot = new THREE.Group();
          pivot.position.set(
            -mw / 2 + clear + j * (dw + clear) + (left ? 0 : dw),
            0,
            md / 2 + 0.032,
          );
          if (p.doorsOpen) pivot.rotation.y = (left ? -1 : 1) * 1.48;
          g.add(pivot);
          box(
            pivot,
            dw,
            mh - clear * 2,
            0.018,
            ((left ? 1 : -1) * dw) / 2,
            0,
            0,
            outer,
            0.002,
          );
          box(
            pivot,
            0.006,
            mh - clear * 4,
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
        const outline = new THREE.BoxHelper(g, 0xff7417);
        (outline.material as THREE.LineBasicMaterial).depthTest = false;
        (outline.material as THREE.LineBasicMaterial).transparent = true;
        (outline.material as THREE.LineBasicMaterial).opacity = 0.95;
        outline.renderOrder = 20;
        g.add(outline);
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
          p.onSelect(active);
          mode = "module";
        }
      } else if (!photo) mode = "room";
      lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!mode) return;
      const dx = e.clientX - lastX;
      if (mode === "module") p.onMove(active, dx * 0.42);
      else {
        yaw += dx * 0.008;
        root.rotation.y = Math.max(-0.55, Math.min(0.55, yaw));
      }
      lastX = e.clientX;
    };
    const up = () => (mode = null);
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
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
      renderer.dispose();
      renderer.domElement.remove();
      grain.dispose();
      walnut.dispose();
    };
  }, [
    p.wallW,
    p.leftWallW,
    p.rightWallW,
    p.wallH,
    p.modules,
    p.selected,
    p.wallImage,
    p.doorsOpen,
    p.view,
    p.onSelect,
    p.onMove,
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
      className={`photo-render ${p.wallImage ? "has-photo" : ""}`}
      style={
        p.wallImage ? { backgroundImage: `url(${p.wallImage})` } : undefined
      }
    >
      <div ref={host} className="room-canvas" />
      <CssCabinets {...p} />
      {invalidPlacement&&<div role="alert" style={{position:"absolute",top:8,left:8,right:8,zIndex:30,background:"#fff1e8",color:"#842700",padding:12,borderRadius:8}}>{outsideCount} modül duvar sınırını aşıyor; {placementCheck.collisions.length} modül çifti çakışıyor. Sunum indirmek için yerleşimi düzelt.</div>}
      <button
        className="render-download"
        onClick={downloadRender}
        disabled={exporting||invalidPlacement}
      >
        <ImageDown />
        {exporting ? "Hazırlanıyor…" : "1920p sunum görselini indir"}
      </button>
      <div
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
      </div>
    </div>
  );
}
function CssCabinets(p: Props) {
  let base = 0,
    wall = 0;
  const displayW =
    p.view === "left"
      ? p.leftWallW
      : p.view === "right"
        ? p.rightWallW
        : p.wallW;
  const drag = useRef({ id: 0, x: 0 });
  return (
    <div className="css-cabinets" aria-label="Mobilya görünümü">
      {p.modules
        .filter(
          (m) =>
            (m.wall ?? "back") ===
            (p.view === "left"
              ? "left"
              : p.view === "right"
                ? "right"
                : "back"),
        )
        .map((m) => {
          const row = m.type === "wall" ? wall : base,
            start = row + m.offset;
          if (m.type === "wall") wall += m.w;
          else base += m.w;
          const left = (start / displayW) * 100,
            width = (m.w / displayW) * 100,
            height = (m.h / p.wallH) * 100,
            bottom = m.type === "wall" ? Math.max(8, 100 - height - 10) : 0;
          return (
            <div
              key={m.id}
              className={`css-cabinet ${m.id === p.selected ? "selected" : ""}`}
              style={{
                left: `${left}%`,
                width: `${Math.max(7, width)}%`,
                height: `${Math.min(88, height)}%`,
                bottom: `${bottom}%`,
                background: m.color,
              }}
              onPointerDown={(e) => {
                drag.current = { id: m.id, x: e.clientX };
                p.onSelect(m.id);
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (drag.current.id !== m.id) return;
                const dx = e.clientX - drag.current.x;
                drag.current.x = e.clientX;
                p.onMove(m.id, (dx / displayW) * 420);
              }}
              onPointerUp={() => (drag.current.id = 0)}
            >
              <div className="css-inner">
                {Array.from({ length: m.shelves }, (_, i) => (
                  <i
                    key={i}
                    style={{ top: `${((i + 1) * 100) / (m.shelves + 1)}%` }}
                  />
                ))}
                {Array.from({ length: m.drawers || 0 }, (_, i) => (
                  <b key={i} style={{ bottom: `${i * 12 + 3}%` }} />
                ))}
                {m.doors > 0 &&
                  Array.from({ length: m.doors }, (_, i) => (
                    <span key={i} className={p.doorsOpen ? "open" : ""} />
                  ))}
              </div>
            </div>
          );
        })}
    </div>
  );
}
