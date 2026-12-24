"use client";
/* eslint-disable @next/next/no-img-element -- User-selected room photos are local data/object URLs and must render without an optimizer round trip. */
import type {RoomConstruction} from "../../lib/room-construction";
import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {ArrowLeft,BookOpen,Box,Camera,Check,Copy,DoorOpen,FileText,Grid3X3,ImageDown,ImagePlus,Layers3,Maximize2,Minus,MousePointer2,Move3d,Plus,Redo2,RotateCcw,Ruler,ShoppingCart,Trash2,Undo2,X} from "lucide-react";
import DesignStorage from "../../components/design-storage";
import LanguageSwitcher from "../../components/language-switcher";
import {roomDimensions} from "../../lib/manufacturing/room";
import {productionSchema,type ProductionSettings} from "../../lib/manufacturing/production";
import {roomSchema,type RoomDesign} from "../../lib/design-schema";
import {fitRoomModule,resizeRoomModule} from "../../lib/room-layout";
import {movePhotoModule,layoutPhotoModules} from "../../lib/photo-placement";
import {DEFAULT_PHOTO_QUAD,isValidPhotoQuad,type PhotoQuad} from "../../lib/photo-perspective";
import RoomScene from "./room-scene";
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from "@/components/ui/dialog";
export type ModuleType="base"|"wall"|"tall"|"shelf"|"wardrobe"|"counter";
export type DrawerZone="bottom"|"middle"|"top";
export type WallSide="back"|"left"|"right";
type MobilePanel="wall"|"modules"|"edit"|null;
export type RoomModule={construction?:RoomConstruction;id:number;type:ModuleType;name:string;w:number;h:number;d:number;color:string;doors:number;shelves:number;drawers:number;drawerZone:DrawerZone;drawerFront?:"internal"|"external";baseType?:"none"|"plinth"|"legs";baseHeight?:number;legCount?:number;offset:number;wall?:WallSide;photoX?:number;photoY?:number};
type MeasureAccess={signedIn:boolean;allowed:boolean;unlimited?:boolean};
const library:Record<ModuleType,Omit<RoomModule,"id">>={
 base:{type:"base",name:"Alt dolap",w:80,h:85,d:58,color:"#d9c8b3",doors:2,shelves:1,drawers:0,drawerZone:"bottom",offset:0},
 wall:{type:"wall",name:"Üst dolap",w:80,h:72,d:35,color:"#eeeae1",doors:2,shelves:2,drawers:0,drawerZone:"bottom",offset:0},
 tall:{type:"tall",name:"Boy dolap",w:60,h:220,d:58,color:"#8a4d27",doors:2,shelves:5,drawers:0,drawerZone:"bottom",offset:0},
 shelf:{type:"shelf",name:"Açık raf",w:80,h:210,d:32,color:"#bd8c57",doors:0,shelves:5,drawers:0,drawerZone:"bottom",offset:0},
 wardrobe:{type:"wardrobe",name:"Gardırop",w:120,h:220,d:60,color:"#b8aa99",doors:2,shelves:4,drawers:0,drawerZone:"bottom",offset:0},
 counter:{type:"counter",name:"Mağaza bankosu",w:140,h:100,d:60,color:"#8a4d27",doors:2,shelves:2,drawers:0,drawerZone:"bottom",offset:0}
};
const tones=[["Beyaz","#eeeae1"],["Kaşmir","#b8aa99"],["Meşe","#bd8c57"],["Ceviz","#8a4d27"],["Antrasit","#42454a"],["Kül yeşili","#7b8376"]];
const presets=[{name:"Kitapçı duvarı",wallW:500,wallH:270,types:["shelf","shelf","shelf","shelf","shelf"]},{name:"Mutfak düz hat",wallW:420,wallH:260,types:["tall","base","base","base","wall","wall"]},{name:"Gardırop duvarı",wallW:360,wallH:260,types:["wardrobe","wardrobe","wardrobe"]},{name:"Mağaza + banko",wallW:520,wallH:280,types:["shelf","shelf","counter","shelf"]}] as const;
const fresh=()=>[{...library.tall,id:1},{...library.base,id:2},{...library.base,id:3},{...library.wall,id:4,offset:60}];
export default function Page() {
 return <RoomDesigner />;
}

function RoomDesigner({initialDesign,onBack}:{initialDesign?:RoomDesign;onBack?:()=>void}={}){
 const initialProject=useRef(initialDesign);
 const[hideLeftPanel,setHideLeftPanel]=useState(true),[hideRightPanel,setHideRightPanel]=useState(true),[hideTopPanel,setHideTopPanel]=useState(true);
 const[production,setProduction]=useState<ProductionSettings|undefined>();
 const[measureAccess,setMeasureAccess]=useState<MeasureAccess|null>(null),[accessMessage,setAccessMessage]=useState("");
 const canMeasure=measureAccess?.allowed===true;
 const[wallW,setWallW]=useState(420),[wallH,setWallH]=useState(260),[leftWallW,setLeftWallW]=useState(300),[rightWallW,setRightWallW]=useState(300),[mods,setMods]=useState<RoomModule[]>(fresh),[selected,setSelected]=useState(2),[wallImage,setWallImage]=useState(""),[photoPerspective,setPhotoPerspective]=useState<PhotoQuad>(DEFAULT_PHOTO_QUAD),[doorsOpen,setDoorsOpen]=useState(false),[saved,setSaved]=useState(false),[briefOpen,setBriefOpen]=useState(false),[need,setNeed]=useState<"shelf"|"wardrobe"|"kitchen"|"store"|"custom">("shelf"),[brief,setBrief]=useState(""),[placementNote,setPlacementNote]=useState(""),[view,setView]=useState<"perspective"|"front"|"left"|"right"|"top">("perspective"),[snap,setSnap]=useState(true),[showDims,setShowDims]=useState(false),[leftWall,setLeftWall]=useState(true),[rightWall,setRightWall]=useState(true),[activeWall,setActiveWall]=useState<WallSide>("back"),[presentation,setPresentation]=useState(false),[cameraOpen,setCameraOpen]=useState(false),[cameraMessage,setCameraMessage]=useState(""),[cameraVersion,setCameraVersion]=useState(0),[mobilePanel,setMobilePanel]=useState<MobilePanel>(null);
 const undo=useRef<RoomModule[][]>([]),redo=useRef<RoomModule[][]>([]),hydrated=useRef(false),idCounter=useRef(1000),cameraVideo=useRef<HTMLVideoElement>(null),cameraStream=useRef<MediaStream|null>(null),current=mods.find(x=>x.id===selected),activeWallW=activeWall==="back"?wallW:activeWall==="left"?leftWallW:rightWallW,usedBase=mods.filter(x=>(x.wall??"back")===activeWall&&x.type!=="wall").reduce((s,x)=>s+x.w,0),usedUpper=mods.filter(x=>(x.wall??"back")===activeWall&&x.type==="wall").reduce((s,x)=>s+x.w,0),used=Math.max(usedBase,usedUpper),totalParts=useMemo(()=>mods.reduce((s,m)=>s+5+m.shelves+m.doors+m.drawers,0),[mods]);
 const commit=(next:RoomModule[])=>{undo.current.push(mods);if(undo.current.length>30)undo.current.shift();redo.current=[];setMods(next);setSaved(false)};
 const change=(fn:(xs:RoomModule[])=>RoomModule[])=>commit(fn(mods));
 const persistProject=useCallback(()=>{try{localStorage.setItem("olurmobilya-room-project",JSON.stringify({production,wallW,wallH,leftWallW,rightWallW,mods,leftWall,rightWall,photoPerspective,updatedAt:new Date().toISOString()}));setSaved(true)}catch{setSaved(false);setPlacementNote("Proje bu cihazda kaydedilemedi. Tarayıcı depolama alanını kontrol edin.")}},[production,wallW,wallH,leftWallW,rightWallW,mods,leftWall,rightWall,photoPerspective]);
// eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrate browser-only storage or initial remote loading state after mount.
 useEffect(()=>{const initial=initialProject.current;if(initial){setProduction(initial.production);setWallW(initial.wallW);setWallH(initial.wallH);setLeftWallW(initial.leftWallW);setRightWallW(initial.rightWallW);setMods(initial.mods);setSelected(initial.mods[0]?.id??0);setLeftWall(initial.leftWall);setRightWall(initial.rightWall);setActiveWall("back");setView("front");hydrated.current=true;return}if(new URLSearchParams(location.search).has("design")){hydrated.current=true;return}try{const x=JSON.parse(localStorage.getItem("olurmobilya-room-project")||"null");if(Array.isArray(x?.mods)){const normalized=x.mods.map((m:RoomModule,i:number)=>({...m,id:m.id??Date.now()+i,type:m.type,drawers:m.drawers??0,drawerZone:m.drawerZone??"bottom",offset:m.offset??0,wall:m.wall??"back"}));const checked=roomSchema.safeParse({...x,mods:normalized,leftWallW:x.leftWallW??300,rightWallW:x.rightWallW??300,leftWall:x.leftWall??true,rightWall:x.rightWall??true});if(!checked.success){setPlacementNote("Bu cihazdaki taslak okunamadı. Kayıtlı tasarımını açabilir veya yeni tasarım oluşturabilirsin.");hydrated.current=true;return}setProduction(checked.data.production);setWallW(x.wallW);setWallH(x.wallH);setLeftWallW(x.leftWallW??300);setRightWallW(x.rightWallW??300);setMods(normalized);setSelected(normalized[0]?.id??0);setLeftWall(x.leftWall??true);setRightWall(x.rightWall??true);if(isValidPhotoQuad(x.photoPerspective))setPhotoPerspective(x.photoPerspective)}}catch{}hydrated.current=true},[]);
 useEffect(()=>{fetch("/api/measurement-access").then(r=>r.json()).then(setMeasureAccess).catch(()=>{setMeasureAccess({signedIn:false,allowed:false});setAccessMessage("Üyelik kontrolü yapılamadı. Bağlantını kontrol edip sayfayı yenile.")})},[]);
 useEffect(()=>{if(!hydrated.current)return;setSaved(false);const timer=setTimeout(persistProject,450);return()=>clearTimeout(timer)},[persistProject]);
 const add=(type:ModuleType,options:Partial<RoomModule>={})=>{const id=Math.max(idCounter.current,...mods.map(m=>m.id))+1;idCounter.current=id;const candidate={...library[type],...options,id,wall:activeWall};const item=fitRoomModule(mods,candidate,wallW,wallH,leftWallW,rightWallW);if(!item){setPlacementNote("Bu modül için çakışmasız alan yok. Duvarı büyüt veya bir modülü kaldır.");return}change(xs=>[...xs,item]);setSelected(id);setMobilePanel(null);setPlacementNote(`${item.name} eklendi. Önce duvarında gör, sonra alttaki Düzenle düğmesine bas.`)};
 const loadPhoto=(f?:File)=>{if(!f)return;if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>8*1024*1024){setPlacementNote("Mekân fotoğrafı JPG, PNG veya WebP ve en fazla 8 MB olmalı.");return}const r=new FileReader();r.onerror=()=>setPlacementNote("Fotoğraf okunamadı. Lütfen tekrar seçin.");r.onload=()=>{setWallImage(String(r.result));setPhotoPerspective(DEFAULT_PHOTO_QUAD);setMobilePanel(null);setView("front");setPlacementNote("Modülü parmağınla taşı. Perspektifi ayarla düğmesiyle fotoğrafın duvar köşelerini işaretle.")};r.readAsDataURL(f)};
 const stopCamera=()=>{cameraStream.current?.getTracks().forEach(track=>track.stop());cameraStream.current=null;setCameraOpen(false)};
 const openCamera=async()=>{setCameraMessage("");setCameraOpen(true);try{const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});cameraStream.current=stream;setCameraVersion(x=>x+1)}catch{setCameraMessage("Kamera açılamadı. Tarayıcıdan kamera izni ver veya fotoğraf yükle.")}};
 const captureCamera=()=>{const video=cameraVideo.current;if(!video||!video.videoWidth){setCameraMessage("Kamera görüntüsü henüz hazır değil.");return}const canvas=document.createElement("canvas");canvas.width=video.videoWidth;canvas.height=video.videoHeight;const ctx=canvas.getContext("2d");if(!ctx){setCameraMessage("Fotoğraf oluşturulamadı. Dosyadan yüklemeyi deneyin.");return}ctx.drawImage(video,0,0);setWallImage(canvas.toDataURL("image/jpeg",.9));setPhotoPerspective(DEFAULT_PHOTO_QUAD);stopCamera();setMobilePanel(null);setView("front");setPlacementNote("Modülü parmağınla taşı. Perspektifi ayarla düğmesiyle fotoğrafın duvar köşelerini işaretle.")};
 useEffect(()=>{const video=cameraVideo.current;if(cameraOpen&&cameraStream.current&&video){video.srcObject=cameraStream.current;void video.play()}},[cameraOpen,cameraVersion]);
 useEffect(()=>()=>{cameraStream.current?.getTracks().forEach(track=>track.stop())},[]);
 const startFromBrief=()=>{const text=brief.toLocaleLowerCase("tr-TR");let selectedNeed=need;if(/mutfak|tezgah/.test(text))selectedNeed="kitchen";else if(/gardırop|elbise|askı/.test(text))selectedNeed="wardrobe";else if(/mağaza|dükkan|market|kırtasiye/.test(text))selectedNeed="store";else if(/raf|kitaplık/.test(text))selectedNeed="shelf";let types:readonly ModuleType[]=[];if(selectedNeed==="shelf")types=Array.from({length:Math.max(1,Math.min(6,Math.floor(wallW/80)))},()=>"shelf" as ModuleType);if(selectedNeed==="wardrobe")types=Array.from({length:Math.max(1,Math.min(5,Math.floor(wallW/120)))},()=>"wardrobe" as ModuleType);if(selectedNeed==="kitchen")types=presets[1].types;if(selectedNeed==="store")types=presets[3].types;if(types.length){const color=/ceviz|koyu/.test(text)?"#8a4d27":/beyaz/.test(text)?"#eeeae1":/antrasit|siyah/.test(text)?"#42454a":undefined,baseId=Math.max(idCounter.current,...mods.map(m=>m.id))+1;idCounter.current=baseId+types.length;const candidates=types.map((type,i)=>({...library[type],id:baseId+i,wall:"back" as WallSide,...(color?{color}:{}),...(text.includes("kapak")&&type==="shelf"?{doors:2}:{}),...(text.includes("çekmece")?{drawers:2}:{} )}));const next:RoomModule[]=[];for(const candidate of candidates){const fitted=fitRoomModule(next,candidate,wallW,wallH,leftWallW,rightWallW);if(fitted)next.push(fitted)}if(!next.length){setPlacementNote("Bu ölçülere uygun modül yerleşmedi. Duvar ölçüsünü veya modül türünü değiştir.");return}commit(next);setSelected(next[0].id);setActiveWall("back");setView("front");setPlacementNote(`${next.length} modüllü başlangıç taslağı oluşturuldu. Fotoğrafa uydur düğmesine dokunup yerini ayarla.`);window.setTimeout(()=>setPlacementNote(""),6500)}setNeed(selectedNeed);try{localStorage.setItem("olur-design-brief",JSON.stringify({need:selectedNeed,brief,wallW,wallH}))}catch{setPlacementNote("Taslak oluşturuldu; bu cihazda otomatik kayıt kullanılamıyor.")}setBriefOpen(false)};
 const patch=(key:keyof RoomModule,value:string|number)=>{
  if(key==="drawers"&&current?.construction&&Number(value)>0){setPlacementNote("Bu bölmeli modelde çekmeceyi Dolap Atölyesi’nde bölüm bazında düzenleyin.");return}
  if(key==="doors"&&current?.construction?.door==="sliding"&&Number(value)>0)value=Math.max(2,Number(value));
  if((key==="w"||key==="h"||key==="d")&&typeof value==="number"){
   if(key==="h"&&current?.baseType&&current.baseType!=="none")value=Math.max((current.baseHeight??10)+10,value);
   const next=resizeRoomModule(mods,selected,{[key]:value},wallW,wallH,leftWallW,rightWallW);
   if(!next){setPlacementNote("Bu ölçü başka bir modülle çakışıyor veya duvar dışına taşıyor. Önce yer açın.");return}
   commit(next);setPlacementNote("");return;
  }
  change(xs=>xs.map(x=>x.id===selected?{...x,[key]:value,...(key==="doors"&&Number(value)>0&&x.construction?.door==="open"?{construction:{...x.construction,door:"hinged" as const}}:{}),...(key==="doors"&&value===0&&x.drawerFront==="external"&&x.drawers>0?{shelves:0}:{})}:x));
 };
 const placeOnPhoto=useCallback((id:number,photoX:number,photoY:number)=>{const result=movePhotoModule(mods,{wallW,wallH,leftWallW,rightWallW},id,photoX,photoY,{snap});if(!result.moved){setPlacementNote("Bu konum duvar dışında veya başka bir modülle çakışıyor.");return}undo.current.push(mods);if(undo.current.length>30)undo.current.shift();redo.current=[];setMods(result.modules);setSaved(false);setPlacementNote("")},[mods,wallW,wallH,leftWallW,rightWallW,snap]);
 const stepBack=()=>{const x=undo.current.pop();if(!x)return;redo.current.push(mods);setMods(x)};
 const stepNext=()=>{const x=redo.current.pop();if(!x)return;undo.current.push(mods);setMods(x)};
 const applyPreset=(p:typeof presets[number])=>{const next:RoomModule[]=[],baseId=Math.max(idCounter.current,...mods.map(m=>m.id))+1;idCounter.current=baseId+p.types.length;p.types.forEach((t,i)=>{const fitted=fitRoomModule(next,{...library[t],id:baseId+i},p.wallW,p.wallH,leftWallW,rightWallW);if(fitted)next.push(fitted)});setWallW(p.wallW);setWallH(p.wallH);commit(next);setSelected(next[0].id)};
 const moveOrder=(dir:number)=>change(xs=>{const i=xs.findIndex(x=>x.id===selected);if(i<0)return xs;const peers=xs.map((x,n)=>({x,n})).filter(v=>(v.x.wall??"back")===(xs[i].wall??"back")&&(v.x.type==="wall")===(xs[i].type==="wall")),at=peers.findIndex(v=>v.n===i),j=peers[at+dir]?.n;if(j===undefined)return xs;const n=[...xs],[m]=n.splice(i,1);n.splice(j,0,m);return n});
 const design:RoomDesign={production,wallW,wallH,leftWallW,rightWallW,leftWall,rightWall,mods,photoPerspective};
 const restoreDesign=(x:RoomDesign,photo:string)=>{setProduction(productionSchema.safeParse(x.production).success?x.production:undefined);setWallW(x.wallW);setWallH(x.wallH);setLeftWallW(x.leftWallW);setRightWallW(x.rightWallW);setLeftWall(x.leftWall);setRightWall(x.rightWall);setMods(x.mods);setSelected(x.mods[0]?.id??0);setActiveWall(x.mods[0]?.wall??"back");setWallImage(photo);setPhotoPerspective(isValidPhotoQuad(x.photoPerspective)?x.photoPerspective:DEFAULT_PHOTO_QUAD);undo.current=[];redo.current=[]};
 const selectModule=useCallback((id:number)=>{setSelected(id)},[]);
 return <main className={`room-studio easy-room ${hideLeftPanel?"hide-left-panel":""} ${hideRightPanel?"hide-right-panel":""} ${hideTopPanel?"hide-top-panel":""} ${leftWall?"has-left-wall":""} ${rightWall?"has-right-wall":""} ${presentation?"presentation-mode":""} ${mobilePanel?`mobile-${mobilePanel}-open`:""}`}>
  <div className="studio-access" role="status"><strong>Furnecto tasarım alanı</strong><span>Müşteri olarak mobilya ve renk taslağı oluşturabilir, fotoğrafında görebilirsin. Kesin ölçü düzenleme ve render indirme aktif Usta Pro erişimiyle açılır.</span>{!canMeasure&&<Link href="/uyelik">Usta Pro erişimini incele</Link>}{accessMessage&&<em>{accessMessage}</em>}</div>
  <div className="studio-caution">Renkler ekrana ve gerçek malzemeye göre değişir. Üretimden önce ölçüleri ve malzemeyi yerinde usta ile doğrulayın. Furnecto tasarım ve eşleşmeyi kolaylaştırır; bağımsız ustanın uygulama ve malzeme seçiminden, kanunun izin verdiği ölçüde, sorumlu değildir. <Link href="/yasal#kullanim">Koşullar</Link></div>
  <header>
	{onBack?<button type="button" className="studio-back" onClick={onBack}><ArrowLeft/>Modeller</button>:<Link href="/">
	<ArrowLeft/>Ana sayfa</Link>}
<div>
<b className="studio-brand">Furnecto</b>
<small className="studio-save-status">{saved?<>
<Check/> Cihaz taslağı kaydedildi</>:"Cihaz taslağı kaydediliyor…"}</small>
</div>
<div className="studio-actions">
<nav className="studio-panel-toggles" aria-label="Panel görünürlüğü">
<button className="side-panel-toggle" aria-pressed={!hideLeftPanel} aria-controls="studio-left-panel" onClick={()=>setHideLeftPanel(x=>!x)}>Sol panel</button>
<button aria-pressed={!hideTopPanel} onClick={()=>setHideTopPanel(x=>!x)}>Üst panel</button>
<button className="side-panel-toggle" aria-pressed={!hideRightPanel} aria-controls="studio-right-panel" onClick={()=>setHideRightPanel(x=>!x)}>Sağ panel</button>
</nav>
<LanguageSwitcher/>
<button className="presentation-toggle" onClick={()=>setPresentation(x=>!x)} title="Temiz müşteri sunumu">
<Maximize2/>{presentation?"Düzenlemeye dön":"Sunum"}</button>
<button title="Geri al" onClick={stepBack}>
<Undo2/>
</button>
<button title="İleri al" onClick={stepNext}>
<Redo2/>
</button>
<button className="open-all" onClick={()=>setDoorsOpen(x=>!x)}>
<DoorOpen/>{doorsOpen?"Kapakları kapat":"Kapakları aç"}</button>
</div>
</header>
<DesignStorage kind="room" data={design} onLoad={restoreDesign} photo={wallImage} defaultName="Duvar projem"/>
  <div className="preset-bar">
<b>Hazır yerleşim:</b>{presets.map(p=>
<button key={p.name} onClick={()=>applyPreset(p)}>{p.name}</button>)}<button onClick={()=>{commit([]);setSelected(0)}}>Boş duvar</button>
</div>
  <div className="wall-choice top-wall-choice">
<b>Çizilecek duvar</b>
<button className={activeWall==="back"?"on":""} onClick={()=>{setActiveWall("back");setView("front")}}>
<Check/>Arka</button>
<button className={activeWall==="left"?"on":""} onClick={()=>{setLeftWall(true);setActiveWall("left");setView("left")}}>{leftWall?<Check/>:<Plus/>}Sol</button>
<button className={activeWall==="right"?"on":""} onClick={()=>{setRightWall(true);setActiveWall("right");setView("right")}}>{rightWall?<Check/>:<Plus/>}Sağ</button>
<i/>
<b>Görünüş</b>
<button onClick={()=>setView("perspective")} className={view==="perspective"?"on":""}>3D</button>
<button onClick={()=>setView("front")} className={view==="front"?"on":""}>Ön</button>
<button onClick={()=>setView("left")} className={view==="left"?"on":""}>Sol</button>
<button onClick={()=>setView("right")} className={view==="right"?"on":""}>Sağ</button>
<button onClick={()=>setView("top")} className={view==="top"?"on":""}>Üst</button>
</div>
  <div className="side-wall-dims" key={`dims-${activeWall}`}><fieldset disabled={!canMeasure} className="measure-fields">
<NumberBox label={`${activeWall==="back"?"Arka":activeWall==="left"?"Sol":"Sağ"} duvar eni`} value={activeWallW} set={activeWall==="back"?setWallW:activeWall==="left"?setLeftWallW:setRightWallW}/>
<NumberBox label="Duvar boyu" value={wallH} set={setWallH}/>
</fieldset><span>
<b>{activeWall==="back"?"Arka":activeWall==="left"?"Sol":"Sağ"} duvar:</b> {used}/{activeWallW} cm kullanıldı</span>
</div>
  {mobilePanel&&<button className="mobile-sheet-backdrop" aria-label="Paneli kapat" onClick={()=>setMobilePanel(null)}/>}
  <div className="room-layout easy-layout" key={activeWall}>
   <aside id="studio-left-panel" className="room-library">
<div className="mobile-sheet-head"><b>{mobilePanel==="wall"?"Duvarı hazırla":"Modül ekle"}</b><button onClick={()=>setMobilePanel(null)} aria-label="Paneli kapat"><X/></button></div>
<div className="wall-setup-block">
<div className="panel-step">
<b>1</b>
<span>
<strong>Duvarını hazırla</strong>
<small>{canMeasure?"Ölçüyü gir veya fotoğraf yükle":"Fotoğraf yükle; ölçü Usta Pro ile açılır"}</small>
</span>
</div>
<fieldset className="room-dims measure-fields" disabled={!canMeasure}>
<NumberBox label={`${activeWall==="back"?"Arka":activeWall==="left"?"Sol":"Sağ"} duvar eni`} value={activeWallW} set={v=>{(activeWall==="back"?setWallW:activeWall==="left"?setLeftWallW:setRightWallW)(v);setSaved(false)}}/>
<NumberBox label="Duvar boyu" value={wallH} set={v=>{setWallH(v);setSaved(false)}}/>
</fieldset>
<label className="wall-upload">
<ImagePlus/>
<span>
<b>{wallImage?"Fotoğrafı değiştir":"Duvar fotoğrafını yükle"}</b>
<small>Dolapları kendi mekânında gör</small>
</span>
<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>loadPhoto(e.target.files?.[0])}/>
</label><button className="wall-camera" onClick={openCamera}><Camera/>Kamerayı aç</button><small className="camera-hint">Önce duvarı çek. Gerçek en ve boy düzenlemesi Usta Pro ile açılır.</small>{wallImage&&<button className="clear-wall" onClick={()=>setWallImage("")}>Fotoğrafı kaldır</button>}</div><div className="module-setup-block"><div className="panel-step">
<b>2</b>
<span>
<strong>Mobilya ekle</strong>
<small>Dokun, duvara gelsin</small>
</span>
</div>
<p className="module-guide">Bir modüle dokun, duvara eklensin. Rengini değiştirebilirsin; kesin ölçüler Usta Pro ile açılır.</p>
<div className="module-buttons">{(Object.keys(library) as ModuleType[]).map(k=>
<button key={k} onClick={()=>add(k)}>
<Box/>
<span>
<b>{library[k].name}</b>
<small>{library[k].w} × {library[k].h} × {library[k].d} cm</small>
</span>
<Plus/>
</button>)}
{([{name:"3 çekmeceli alt dolap",w:60,h:85,d:58,drawers:3,doors:0,shelves:0,drawerZone:"bottom"}, {name:"4 çekmeceli şifonyer",w:80,h:100,d:45,drawers:4,doors:0,shelves:0,drawerZone:"bottom"}, {name:"Üst çekmece + alt kapak",w:80,h:85,d:58,drawers:1,doors:2,shelves:1,drawerZone:"top"}, {name:"Alt çekmece + üst kapak",w:80,h:120,d:45,drawers:2,doors:2,shelves:2,drawerZone:"bottom"}] as const).map(item=><button key={item.name} onClick={()=>add("base",{...item,drawerFront:"external"})}><Layers3/><span><b>{item.name}</b><small>{item.w} × {item.h} × {item.d} cm · Dış çekmece</small></span><Plus/></button>)}
</div>
<div className="module-buttons">
<button onClick={()=>add("base",{name:"TV Ünitesi",w:180,h:65,d:40,doors:3,shelves:1})}><Box/><span><b>TV Ünitesi</b><small>180 × 65 × 40 cm</small></span><Plus/></button>
<button onClick={()=>add("wall",{name:"Üst raf",w:120,h:40,d:30,doors:0,shelves:1})}><BookOpen/><span><b>Üst raf</b><small>120 × 40 × 30 cm</small></span><Plus/></button>
</div>
<div className={`wall-usage ${used>activeWallW?"over":""}`}>
<span>Kullanılan alt duvar</span>
<b>{used} / {activeWallW} cm</b>
<i style={{width:`${Math.min(100,used/activeWallW*100)}%`}}/>
</div>
</div>
<div className="sidebar-objects">
<b>{activeWall==="back"?"Arka":activeWall==="left"?"Sol":"Sağ"} duvar</b>{mods.filter(m=>(m.wall??"back")===activeWall).map((m,i)=>
<button key={m.id} className={m.id===selected?"on":""} onClick={()=>selectModule(m.id)}>
<span>{i+1}</span>{m.name}<small>{m.w}×{m.h}</small>
</button>)}</div>
<div className="sidebar-summary">
<span>
<small>Modül</small>
<b>{mods.length}</b>
</span>
<span>
<small>Tahmini parça</small>
<b>{totalParts}</b>
</span>
<span>
<small>Kalan duvar</small>
<b className={activeWallW-used<0?"bad":""}>{activeWallW-used} cm</b>
</span>
</div>
</aside>
   <section className="room-stage">
<div className="cad-toolbar">
<button className="active" title="Seç">
<MousePointer2/>
</button>
<button title="Taşı">
<Move3d/>
</button>
<i/>
<button className={snap?"active":""} onClick={()=>setSnap(x=>!x)} title="5 cm yakalama">
<Grid3X3/>
<span>SNAP</span>
</button>
<button disabled={!canMeasure} className={showDims?"active":""} onClick={()=>setShowDims(x=>!x)} title="Ölçüler (Usta Pro)">
<Ruler/>
</button>
<i/>
<button onClick={()=>setView("perspective")} className={view==="perspective"?"active":""}>3D</button>
<button onClick={()=>setView("front")} className={view==="front"?"active":""}>ÖN</button>
<button onClick={()=>setView("top")} className={view==="top"?"active":""}>ÜST</button>
<button title="Ekrana sığdır" onClick={()=>setView("perspective")}>
<Maximize2/>
</button>
</div>
<div className="stage-quick">
<button onClick={openCamera} className="camera-shortcut"><Camera/><span>Kamerayı aç</span></button>
<label>
<ImagePlus/>
<span>{wallImage?"Fotoğrafı değiştir":"Fotoğraf yükle"}</span>
<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>loadPhoto(e.target.files?.[0])}/>
</label>
<button onClick={()=>add("shelf")}>
<BookOpen/>Kitaplık</button>
<button onClick={()=>add("wardrobe")}>
<Plus/>Dolap</button>
</div>{placementNote&&<div className="placement-note">
<Check/>{placementNote}</div>}<RoomScene canExport={canMeasure} production={production} view={view} wallW={wallW} leftWallW={leftWallW} rightWallW={rightWallW} activeWall={activeWall} wallH={wallH} modules={mods} selected={selected} wallImage={wallImage} photoPerspective={photoPerspective} onPhotoPerspectiveChange={setPhotoPerspective} doorsOpen={doorsOpen} snap={snap} onSelect={selectModule} onPlace={placeOnPhoto}/>{showDims&&canMeasure&&<>
<div className="wall-measure width">
<span>{activeWallW} cm duvar</span>
</div>
<div className="wall-measure height">
<span>{wallH} cm</span>
</div>{current&&<div className="module-measure">{current.name}: {current.w} × {current.h} × {current.d} cm</div>}</>}<div className="scene-help">{wallImage?"Mobilyayı fotoğrafta istediğin yere sürükle · İndirilen görsel aynı yeri kullanır":"Seçili mobilyayı sürükle · "+(snap?"5 cm yakalama açık":"serbest taşıma")}</div>

</section>
   <aside id="studio-right-panel" className="module-editor" key={selected}>{current?<>
<div className="mobile-sheet-head"><b>Modülü düzenle</b><button onClick={()=>setMobilePanel(null)} aria-label="Paneli kapat"><X/></button></div>
<div className="panel-step">
<b>3</b>
<span>
<strong>Seçili parçayı ayarla</strong>
<small>Ölçü, raf, kapak ve çekmece</small>
</span>
</div>
<div className="selected-title">
<Layers3/>
<div>
<small>Turuncu çerçeveli modül</small>
<h2>{current.name}</h2>
</div>
</div>
<label className="module-name">Modül adı<input value={current.name} onChange={e=>patch("name",e.target.value)}/>
</label>
<fieldset className="room-dims measure-fields" disabled={!canMeasure}>
<NumberBox label="En" value={current.w} set={v=>patch("w",v)}/>
<NumberBox label="Toplam boy" value={current.h} set={v=>patch("h",v)}/>
<NumberBox label="Derinlik" value={current.d} set={v=>patch("d",v)}/>
<NumberBox label="Soldan mesafe" value={Math.round((layoutPhotoModules(mods,{wallW,wallH,leftWallW,rightWallW},current.wall??"back").find(p=>p.m.id===current.id)?.x??0)/100*activeWallW)} set={v=>{const position=layoutPhotoModules(mods,{wallW,wallH,leftWallW,rightWallW},current.wall??"back").find(p=>p.m.id===current.id);if(position)placeOnPhoto(current.id,v/activeWallW*100,position.y)}} min={0}/>
<NumberBox label="Yerden yükseklik" value={Math.round(wallH-(layoutPhotoModules(mods,{wallW,wallH,leftWallW,rightWallW},current.wall??"back").find(p=>p.m.id===current.id)?.y??0)/100*wallH-current.h)} set={v=>{const position=layoutPhotoModules(mods,{wallW,wallH,leftWallW,rightWallW},current.wall??"back").find(p=>p.m.id===current.id);if(position)placeOnPhoto(current.id,position.x,(wallH-current.h-v)/wallH*100)}} min={0}/>
</fieldset>
<div className="support-settings"><label>Baza / ayak<select value={current.baseType??"none"} onChange={e=>change(xs=>xs.map(m=>m.id===current.id?{...m,baseType:e.target.value as "none"|"plinth"|"legs",baseHeight:m.baseHeight||10,legCount:m.legCount??4}:m))}><option value="none">Yok</option><option value="plinth">Panel baza</option><option value="legs">Ayak</option></select></label>
{current.baseType&&current.baseType!=="none"&&<><NumberBox label={current.baseType==="legs"?"Ayak yüksekliği":"Baza yüksekliği"} value={current.baseHeight??10} set={v=>patch("baseHeight",Math.max(1,Math.min(100,current.h-10,v)))} min={1}/>{current.baseType==="legs"&&<label>Ayak sayısı<input type="number" min={4} max={12} value={current.legCount??4} onChange={e=>patch("legCount",Math.max(4,Math.min(12,Math.round(Number(e.target.value)))))} /></label>}<p>Toplam {current.h} cm = gövde {roomDimensions(current).bodyHeight} cm + {current.baseHeight??10} cm {current.baseType==="legs"?"ayak":"baza"}.{current.baseType==="plinth"?" Baza dört panelden oluşur.":""}</p></>}</div>
<Counter label="Kapak" value={current.doors} set={v=>patch("doors",v)}/>
{!(current.drawerFront==="external"&&current.drawers>0&&current.doors===0)&&<Counter label="Raf" value={current.shelves} set={v=>patch("shelves",v)}/>}
{current.construction&&<p>{current.construction.sections} bölüm · {({hinged:"Menteşeli",sliding:"Sürgülü",glass:"Çerçeveli cam",open:"Kapaksız"})[current.construction.door]} · Bölüm başına raf</p>}<Counter label="Çekmece" value={current.drawers} set={v=>patch("drawers",v)}/>{current.drawers>0&&<div className="drawer-place">
<label>Çekmece görünümü<select value={current.drawerFront??"internal"} onChange={e=>change(xs=>xs.map(m=>m.id===current.id?{...m,drawerFront:e.target.value as "internal"|"external",drawerZone:m.drawerZone==="middle"?"bottom":m.drawerZone,...(e.target.value==="external"&&m.doors===0?{shelves:0}:{})}:m))}><option value="internal">Kapak arkasında iç çekmece</option><option value="external">Dışarıdan görünen çekmece</option></select></label>
<span>Çekmeceler nereye?</span>
<div>{([['bottom','Alta'],['middle','Ortaya'],['top','Üste']] as const).filter(([key])=>current.drawerFront!=="external"||key!=="middle").map(([key,label])=>
<button key={key} className={current.drawerZone===key?"on":""} onClick={()=>patch("drawerZone",key)}>{label}</button>)}</div>
</div>}<h3>Renk ve yüzey</h3>
<div className="room-colors">{tones.map(([name,color])=>
<button key={color} aria-label={name} title={name} className={current.color===color?"on":""} style={{background:color}} onClick={()=>patch("color",color)}/>)}</div>
<h3>Yerleşim</h3>
<div className="order-buttons">
<button onClick={()=>moveOrder(-1)}>← Sola al</button>
<button onClick={()=>moveOrder(1)}>Sağa al →</button>
</div>
<button className="duplicate" onClick={()=>{const id=Math.max(Date.now(),...mods.map(m=>m.id))+1;const item=fitRoomModule(mods,{...current,id},wallW,wallH,leftWallW,rightWallW);if(!item){setPlacementNote("Aynısı için çakışmasız alan yok.");return}change(x=>[...x,item]);setSelected(id)}}>
<Copy/>Aynısını yanına ekle</button>
<button className="remove-module" onClick={()=>{change(x=>x.filter(m=>m.id!==selected));setSelected(0)}}>
<Trash2/>Modülü kaldır</button>
<div className="finish-actions">
<a href={canMeasure?"/proje-raporu":"/uyelik"} onClick={canMeasure?persistProject:undefined}>
<FileText/>{canMeasure?"Proje raporu":"Ölçülü rapor · Usta Pro"}</a>
<a href={`/is-ilani?${new URLSearchParams({category:"Mobilya & Marangoz",title:"Duvar mobilyası projem",description:`Duvar ${wallW} × ${wallH} cm. Sol duvar ${leftWallW} cm, sağ duvar ${rightWallW} cm. Modüller: ${mods.map(m=>`${m.name}: ${m.w} × ${m.h} × ${m.d} cm, duvar ${m.wall??"back"}, ${m.shelves} raf, ${m.drawers} çekmece${m.baseType&&m.baseType!=="none"?`, ${m.baseHeight??10} cm ${m.baseType==="legs"?`${m.legCount??4} adet ayak`:"panel baza"}`:""}`).join("; ")}`.slice(0,1200)}).toString()}`}>
<ShoppingCart/>Fiyat teklifi al</a>
</div>
</>:<div className="nothing">
<Box/>
<h2>Mobilya ekle</h2>
<p>Yukarıdaki Kitaplık veya Dolap düğmesine dokun.</p>
<RotateCcw/>
</div>}</aside>
  </div>
  <nav className="mobile-designer-dock" aria-label="Tasarım araçları">
<button className={mobilePanel==="wall"?"on primary":"primary"} onClick={()=>setMobilePanel(mobilePanel==="wall"?null:"wall")}><Camera/><span>Duvarda Gör</span><small>Fotoğraf / ölçü</small></button>
<button className={mobilePanel==="modules"?"on":""} onClick={()=>setMobilePanel(mobilePanel==="modules"?null:"modules")}><Plus/><span>Modül ekle</span><small>{mods.length} modül</small></button>
<button className={mobilePanel==="edit"?"on":""} disabled={!current} onClick={()=>setMobilePanel(mobilePanel==="edit"?null:"edit")}><Layers3/><span>Düzenle</span><small>{current?current.name:"Seçim yok"}</small></button>
<button onClick={()=>{const target=document.querySelector<HTMLButtonElement>(".render-download");if(!canMeasure){setPlacementNote("Render indirmek için aktif Usta Pro erişimi gerekir.");return}if(target?.disabled){setPlacementNote("Görsel almak için duvar dışındaki veya çakışan modülleri düzelt.");window.setTimeout(()=>setPlacementNote(""),4500);return}target?.click()}}><ImageDown/><span>Görseli indir</span><small>{canMeasure?"1920p sunum":"Usta Pro"}</small></button>
  </nav>
  <Dialog open={briefOpen} onOpenChange={setBriefOpen}>
<DialogContent className="design-brief">
<DialogHeader>
<span className="brief-kicker">FOTOĞRAFTA YERLEŞTİR</span>
<DialogTitle>Önce taslağını oluştur</DialogTitle>
<DialogDescription>İstediğini yaz. Taslak oluşur; sonra çalışma ekranında rafları, çekmeceleri ve fotoğraftaki yerini tek tek değiştirirsin.</DialogDescription>
</DialogHeader>
<div className="before-after">
<div>
<b>1 · Başlangıç</b>
<figure>{wallImage?<img src={wallImage} alt="Yüklenen duvar fotoğrafı"/>:<span>Duvar fotoğrafı</span>}</figure>
</div>
<div>
<b>2 · Oluşacak taslak</b>
<figure className="result-model">
<BriefModel need={need}/>
</figure>
</div>
</div>
<div className="need-grid">{([['shelf','Kitaplık / raf'],['wardrobe','Gardırop / dolap'],['kitchen','Mutfak dolabı'],['store','Mağaza rafı'],['custom','Başka bir tasarım']] as const).map(([key,label])=>
<button key={key} className={need===key?"on":""} onClick={()=>setNeed(key)}>
<Box/>
<span>{label}</span>
</button>)}</div>
<label className="brief-text">
<span>Nasıl olmasını istiyorsun?</span>
<textarea value={brief} onChange={e=>setBrief(e.target.value)} rows={4} placeholder="Örnek: Duvar boyunca ceviz renkli, altı kapaklı, üstü açık, iki çekmeceli kitaplık."/>
</label>
<div className="brief-measure">
<span>Duvar</span>
<b>{wallW} × {wallH} cm</b>
<small>Ölçüleri çalışma ekranında değiştirebilirsin.</small>
</div>
<div className="brief-actions">
<button className="brief-skip" onClick={()=>setBriefOpen(false)}>Sadece fotoğrafı kullan</button>
<button className="brief-start" onClick={startFromBrief}>Taslağı oluştur ve fotoğrafta göster <ArrowLeft/>
</button>
</div>
</DialogContent>
</Dialog>
  <Dialog open={cameraOpen} onOpenChange={open=>{if(!open)stopCamera();else setCameraOpen(true)}}>
<DialogContent className="camera-capture">
<DialogHeader><span className="brief-kicker">KAMERA İLE BAŞLA</span><DialogTitle>Duvarını çek</DialogTitle><DialogDescription>Telefonu düz tut. Fotoğrafı çektikten sonra gerçek duvar enini ve boyunu girerek tasarımı doğru ölçekle.</DialogDescription></DialogHeader>
<div className="camera-frame"><video ref={cameraVideo} playsInline muted autoPlay/>{cameraMessage&&<p role="alert">{cameraMessage}</p>}</div>
<div className="camera-actions"><button onClick={stopCamera}><X/>Vazgeç</button><button className="capture-photo" onClick={captureCamera}><Camera/>Fotoğrafı çek</button></div>
</DialogContent>
</Dialog>
 </main>
}
function NumberBox({label,value,set,min=20}:{label:string,value:number,set:(v:number)=>void,min?:number}){const[textValue,setTextValue]=useState(String(value));const[previous,setPrevious]=useState(value);if(previous!==value){setPrevious(value);setTextValue(String(value))}const finish=()=>{const parsed=Number(textValue),safe=Number.isFinite(parsed)?Math.max(min,parsed):Math.max(min,value);setTextValue(String(safe));set(safe)};return <label>
<span>{label}</span>
<div>
<input type="number" min={min} value={textValue} onChange={e=>setTextValue(e.target.value)} onBlur={finish} onKeyDown={e=>{if(e.key==="Enter"){finish();e.currentTarget.blur()}}}/>
<em>cm</em>
</div>
</label>}
function Counter({label,value,set}:{label:string,value:number,set:(v:number)=>void}){return <label className="room-counter">
<span>{label}</span>
<div>
<button aria-label={`${label} azalt`} onClick={()=>set(Math.max(0,value-1))}>
<Minus/>
</button>
<b>{value}</b>
<button aria-label={`${label} artır`} onClick={()=>set(Math.min(20,value+1))}>
<Plus/>
</button>
</div>
</label>}
function BriefModel({need}:{need:"shelf"|"wardrobe"|"kitchen"|"store"|"custom"}){const count=need==="wardrobe"?3:need==="kitchen"?5:need==="store"?4:need==="custom"?2:5;return <div className={`brief-model ${need}`}>{Array.from({length:count},(_,i)=>
<i key={i}>{Array.from({length:need==="kitchen"&&i>2?2:need==="wardrobe"?3:5},(_,j)=>
<span key={j}/>)}</i>)}</div>}
