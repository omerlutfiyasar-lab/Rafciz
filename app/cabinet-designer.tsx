"use client";
import {useEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,Download,DoorOpen,Layers3,Minus,Plus} from "lucide-react";
import DesignStorage from "../components/design-storage";
import {type CabinetDesign} from "../lib/design-schema";
import {compileCabinetManufacturing} from "../lib/manufacturing/cabinet";
import ThreeCabinet from "./three-cabinet";
type Type="wardrobe"|"store"|"base"|"wall"; type Door="hinged"|"sliding"|"glass"|"open"; type Slide="bottom"|"aluminum"|"top"|"custom"; type DrawerRail="white"|"telescopic"|"samet"|"blum"|"custom"; type P={name:string,qty:number,w:number,h:number,t:number};
type DrawerGroup={id:number;qty:number;section:number;level:number};type Estimate={configured:boolean;price:number;cost:number;breakdown:{name:string;amount:number}[];quantities?:{hingeQty:number;shelfPins:number;confirmats:number;handleQty:number;drawers:number}};
const defaults:Record<Type,[number,number,number]>={wardrobe:[180,240,60],store:[120,220,45],base:[80,85,58],wall:[80,72,35]};
const slidePresets:Record<Exclude<Slide,"custom">,{name:string,drop:number,overlap:number,tracks:number}>={bottom:{name:"Alt taşıyıcılı çift ray",drop:4,overlap:3,tracks:2},aluminum:{name:"Alüminyum çerçeveli ray",drop:4.5,overlap:3.5,tracks:2},top:{name:"Üstten askılı ray",drop:5.5,overlap:2.5,tracks:1}};
const drawerPresets:Record<Exclude<DrawerRail,"custom">,{name:string,gap:number,cost:number}>={white:{name:"Beyaz standart ray",gap:1.25,cost:180},telescopic:{name:"Teleskopik bilyalı ray",gap:1.27,cost:450},samet:{name:"Samet frenli gizli ray",gap:2.1,cost:1250},blum:{name:"Blum frenli gizli ray",gap:2.1,cost:2200}};
const tones=[
 {code:"D129",name:"Lake Beyaz",color:"#eeeae1"},{code:"D143",name:"Antrasit",color:"#42454a"},{code:"D107",name:"Siyah",color:"#181818"},
 {code:"D218",name:"Kaşmir",color:"#b8aa99"},{code:"D216",name:"Latte",color:"#aa8b70"},{code:"D260",name:"Tarçın",color:"#a65f43"},
 {code:"D259",name:"Kül Yeşil",color:"#7b8376"},{code:"A402",name:"Naturel Meşe",color:"#bd8c57"},{code:"A414",name:"Antrasit Meşe",color:"#534a43"},
 {code:"A378",name:"Anadolu Ceviz",color:"#7b4a2e"},{code:"A842",name:"Light Sonoma",color:"#d4b98c"},{code:"A316",name:"Wenge",color:"#3c2a23"}
];
export default function CabinetDesigner({onBack}:{onBack:()=>void}){
const[type,setType]=useState<Type>("wardrobe"),[door,setDoor]=useState<Door>("hinged"),[w,setW]=useState(180),[h,setH]=useState(240),[d,setD]=useState(60),[t,setT]=useState(1.8),[shelves,setShelves]=useState(4),[dividers,setDividers]=useState(1),[doorCount,setDoorCount]=useState(2),[hanger,setHanger]=useState(true),[doorsOpen,setDoorsOpen]=useState(false),[tone,setTone]=useState("#8a4d27"),[glassTone,setGlassTone]=useState("#aed9e8"),[doorGap]=useState(.3),[slideSystem,setSlideSystem]=useState<Slide>("bottom"),[slideOverlap,setSlideOverlap]=useState(3),[trackDrop,setTrackDrop]=useState(4),[trackCount,setTrackCount]=useState(2),[drawerRail,setDrawerRail]=useState<DrawerRail>("white"),[drawerGap,setDrawerGap]=useState(1.25),[drawerCost,setDrawerCost]=useState(180),[drawerLength,setDrawerLength]=useState(50);
 const[shelfLevels,setShelfLevels]=useState([20,40,60,80]),[drawerGroups,setDrawerGroups]=useState<DrawerGroup[]>([{id:1,qty:2,section:1,level:2}]),[estimate,setEstimate]=useState<Estimate|null>(null);
 const modelRef=useRef<HTMLDivElement>(null),activeDrag=useRef<{kind:"shelf"|"drawer";index?:number;id?:number}|null>(null),nextDrawerId=useRef(2);
 useEffect(()=>setShelfLevels(old=>Array.from({length:shelves},(_,i)=>old[i]??Math.round((i+1)*100/(shelves+1)))),[shelves]);
 const design:CabinetDesign={type,door,w,h,d,t,shelves,dividers,doorCount,hanger,doorsOpen,tone,glassTone,slideSystem,slideOverlap,trackDrop,trackCount,drawerRail,drawerGap,drawerCost,drawerLength,shelfLevels,drawerGroups};
 const restoreDesign=(x:CabinetDesign)=>{setType(x.type);setDoor(x.door);setW(x.w);setH(x.h);setD(x.d);setT(x.t);setShelves(x.shelves);setDividers(x.dividers);setDoorCount(x.doorCount);setHanger(x.hanger);setDoorsOpen(x.doorsOpen);setTone(x.tone);setGlassTone(x.glassTone);setSlideSystem(x.slideSystem);setSlideOverlap(x.slideOverlap);setTrackDrop(x.trackDrop);setTrackCount(x.trackCount);setDrawerRail(x.drawerRail);setDrawerGap(x.drawerGap);setDrawerCost(x.drawerCost);setDrawerLength(x.drawerLength);setShelfLevels(x.shelfLevels);setDrawerGroups(x.drawerGroups);nextDrawerId.current=Math.max(0,...x.drawerGroups.map(g=>g.id))+1;activeDrag.current=null};
 const chooseSlide=(v:Slide)=>{setSlideSystem(v);if(v!=="custom"){const p=slidePresets[v];setSlideOverlap(p.overlap);setTrackDrop(p.drop);setTrackCount(p.tracks)}};
 const chooseDrawer=(v:DrawerRail)=>{setDrawerRail(v);if(v!=="custom"){const p=drawerPresets[v];setDrawerGap(p.gap);setDrawerCost(p.cost)}};
 const changeType=(v:Type)=>{setType(v);const q=defaults[v];setW(q[0]);setH(q[1]);setD(q[2])};
 const T=t,W=w,H=h,D=d,sections=dividers+1,inside=W-2*T-dividers*T,sectionW=inside/sections;
 const drawers=drawerGroups.reduce((sum,g)=>sum+g.qty,0);
 useEffect(()=>{const timer=window.setTimeout(()=>{fetch("/api/pricing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({source:"cabinet",kind:type,door,width:w,height:h,depth:d,thickness:t,shelves,dividers,doorCount,slideOverlap,trackDrop,trackCount,drawerGroups,drawerGap,drawerLength,drawerRail,drawerCost})}).then(r=>r.json()).then(setEstimate).catch(()=>setEstimate(null))},180);return()=>clearTimeout(timer)},[type,door,w,h,d,t,shelves,dividers,doorCount,slideOverlap,trackDrop,trackCount,drawerGroups,drawerGap,drawerLength,drawerRail,drawerCost]);
 const updateDrawer=(id:number,change:Partial<DrawerGroup>)=>setDrawerGroups(gs=>gs.map(g=>g.id===id?{...g,...change}:g));
 const addDrawerGroup=()=>setDrawerGroups(gs=>[...gs,{id:nextDrawerId.current++,qty:1,section:Math.min(sections,gs.length+1),level:2}]);
 const dragAt=(clientX:number,clientY:number)=>{const r=modelRef.current?.querySelector(".cab-drag-layer")?.getBoundingClientRect(),drag=activeDrag.current;if(!r||!drag)return;const level=100-(clientY-r.top)/r.height*100;if(drag.kind==="shelf"){setShelfLevels(x=>x.map((v,n)=>n===drag.index?Math.round(Math.max(8,Math.min(92,level))):v))}else if(drag.id!=null){updateDrawer(drag.id,{level:Math.round(Math.max(0,Math.min(82,level))),section:Math.max(1,Math.min(sections,Math.floor((clientX-r.left)/r.width*sections)+1))})}};
 useEffect(()=>{const move=(e:PointerEvent)=>{if(!activeDrag.current)return;e.preventDefault();dragAt(e.clientX,e.clientY)},stop=()=>{activeDrag.current=null};window.addEventListener("pointermove",move,{passive:false});window.addEventListener("pointerup",stop);window.addEventListener("pointercancel",stop);return()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",stop);window.removeEventListener("pointercancel",stop)}},[sections]);
 const manufacturing=useMemo(()=>compileCabinetManufacturing({door,w,h,d,t,shelves,dividers,doorCount,slideOverlap,trackDrop,trackCount,drawerGap,drawerLength,drawerRailName:drawerRailName(drawerRail),drawerGroups}),[d,dividers,door,doorCount,drawerGap,drawerGroups,drawerLength,drawerRail,h,shelves,slideOverlap,t,trackCount,trackDrop,w]);
 const parts:P[]=manufacturing.parts.map(part=>({name:part.name,qty:part.qty,w:part.w,h:part.h,t:part.t}));
 const layoutErrors=useMemo(()=>{const errors:string[]=[];if(sectionW<=drawerGap*2+2*T||D<=5||T<=0||H<=2*T)errors.push("Gövde veya bölüm ölçüleri üretime uygun değil.");if(drawers&&drawerLength>D-5)errors.push("Seçilen çekmece rayı dolap derinliğine sığmıyor.");const intervals=drawerGroups.map(g=>({...g,section:Math.min(g.section,sections),bottom:T+(H-2*T)*g.level/100,top:T+(H-2*T)*g.level/100+g.qty*18.3-.3}));for(const g of intervals){if(g.top>H-T)errors.push("Bir çekmece grubu üst paneli aşıyor.");if(shelfLevels.some(level=>{const y=T+(H-2*T)*level/100;return y+T/2>g.bottom&&y-T/2<g.top}))errors.push("Raf ve çekmece çakışıyor; yüksekliği değiştirin.")}if(intervals.some((g,i)=>intervals.slice(i+1).some(other=>g.section===other.section&&g.bottom<other.top&&other.bottom<g.top)))errors.push("Aynı bölümde çekmece grupları üst üste geliyor.");if(shelfLevels.some((a,i)=>shelfLevels.slice(i+1).some(b=>Math.abs(a-b)*(H-2*T)/100<T)))errors.push("İki raf üst üste geliyor.");return [...new Set(errors)]},[sectionW,drawerGap,T,D,H,drawers,drawerLength,drawerGroups,shelfLevels,sections]);
 const area=parts.reduce((s,p)=>s+p.qty*p.w*p.h,0)/10000,boards=Math.ceil(area/(2.1*2.8)*10)/10;
 const csv=()=>{if(layoutErrors.length)return;const rows=["FURNECTO DOLAP KESIM LISTESI",`Olcu;${W} x ${H} x ${D} cm`,"Parca;Adet;En;Boy;Kalinlik",...parts.map(p=>`${p.name};${p.qty};${p.w.toFixed(1)};${p.h.toFixed(1)};${p.t*10} mm`)];const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+rows.join("\n")],{type:"text/csv"}));a.download="dolap-kesim-listesi.csv";a.click()};
 return <main className="cab">
<header>
<div className="brand">
<i>
<DoorOpen/>
</i>
<div>
<b>Furnecto Dolap Atölyesi</b>
<small>Tüm dolap türleri tek ekranda</small>
</div>
</div>
<button className="back" onClick={onBack}>
<ArrowLeft/>Raf atölyesine dön</button>
</header><DesignStorage kind="cabinet" data={design} onLoad={restoreDesign} defaultName="Dolap tasarımım"/>
<div className="cab-grid">
 {drawers>0&&<section className="slide-config drawer-config card">
<div>
<h2>Çekmece rayı ve maliyeti</h2>
<p>Rayın yan boşluğu çekmece kutusu enine otomatik uygulanır.</p>
</div>
<label>
<span>Ray seçimi</span>
<select value={drawerRail} onChange={e=>chooseDrawer(e.target.value as DrawerRail)}>
<option value="white">Beyaz standart ray</option>
<option value="telescopic">Teleskopik bilyalı ray</option>
<option value="samet">Samet frenli gizli ray</option>
<option value="blum">Blum frenli gizli ray</option>
<option value="custom">Özel / başka marka</option>
</select>
</label>
<N label="Her yanda ray boşluğu" v={drawerGap} set={v=>{setDrawerGap(v);setDrawerRail("custom")}} step={.01}/>
<N label="Ray uzunluğu" v={drawerLength} set={v=>setDrawerLength(v)} step={5}/>
<Money label="Takım alış maliyeti" v={drawerCost} set={v=>{setDrawerCost(v);setDrawerRail("custom")}}/>
<div className="slide-result">
<small>Çekmece dış kasa eni</small>
<b>{(sectionW-drawerGap*2).toFixed(1)} cm</b>
<small>{drawers} takım ray maliyeti</small>
<b>{(drawers*drawerCost).toLocaleString("tr-TR")} ₺</b>
</div>
</section>}
 {door==="sliding"&&<section className="slide-config card">
<div>
<h2>Sürgülü kapak ray sistemi</h2>
<p>Seçilen raya göre kapak boşluğu ve bindirme otomatik hesaplanır.</p>
</div>
<label>
<span>Ray tipi</span>
<select value={slideSystem} onChange={e=>chooseSlide(e.target.value as Slide)}>
<option value="bottom">Alt taşıyıcılı çift ray</option>
<option value="aluminum">Alüminyum çerçeveli ray</option>
<option value="top">Üstten askılı ray</option>
<option value="custom">Özel / başka marka</option>
</select>
</label>
<N label="Toplam ray boşluğu" v={trackDrop} set={v=>{setTrackDrop(v);setSlideSystem("custom")}} step={.1}/>
<N label="Kapak bindirmesi" v={slideOverlap} set={v=>{setSlideOverlap(v);setSlideSystem("custom")}} step={.1}/>
<Stepper label="Ray adedi" value={trackCount} set={v=>{setTrackCount(v);setSlideSystem("custom")}} min={1} max={3}/>
<div className="slide-result">
<small>Hesaplanan kapak</small>
<b>{((W+slideOverlap*(Math.max(2,doorCount)-1))/Math.max(2,doorCount)).toFixed(1)} × {(H-trackDrop).toFixed(1)} cm</b>
</div>
</section>}
 <aside className="cab-controls card">
<h2>1. Dolap türü</h2>
<select value={type} onChange={e=>changeType(e.target.value as Type)}>
<option value="wardrobe">Gardırop</option>
<option value="store">Mağaza dolabı</option>
<option value="base">Mutfak alt dolabı</option>
<option value="wall">Mutfak üst dolabı</option>
</select>
<h2>2. Dış ölçüler</h2>
<div className="cab-inputs">
<N label="Genişlik" v={w} set={setW}/>
<N label="Yükseklik" v={h} set={setH}/>
<N label="Derinlik" v={d} set={setD}/>
<N label="Kalınlık" v={t} set={setT} step={.1}/>
</div>
<h2>3. Kapak sistemi</h2>
<select value={door} onChange={e=>{const next=e.target.value as Door;setDoor(next);setDoorsOpen(false);if(next==="sliding"&&doorCount<2)setDoorCount(2)}}>
<option value="hinged">Menteşeli kapak</option>
<option value="sliding">Sürgülü kapak</option>
<option value="glass">Cam kapak</option>
<option value="open">Kapaksız</option>
</select>{door!=="open"&&<Stepper label="Kapak adedi" value={doorCount} set={setDoorCount} min={door==="sliding"?2:1} max={8}/>}<MaterialPicker value={tone} set={setTone}/>{door==="glass"&&<label className="glass-tone">
<span>Cam tonu</span>
<select value={glassTone} onChange={e=>setGlassTone(e.target.value)}>
<option value="#aed9e8">Şeffaf mavi</option>
<option value="#c79a6b">Bronz</option>
<option value="#68747c">Füme</option>
</select>
</label>}<h2>4. İç düzen</h2>
<div className="cab-steppers">
<Stepper label="Her bölümde raf" value={shelves} set={setShelves} min={0} max={12}/>
<Stepper label="Dikey bölme" value={dividers} set={setDividers} min={0} max={5}/>
</div>
{shelves>0&&<div className="level-editor"><b>Raf yükseklikleri</b><small>Her rafı aşağı-yukarı elle ayarla.</small>{shelfLevels.map((level,i)=><label key={i}><span>Raf {i+1}</span><input type="range" min="8" max="92" value={level} onChange={e=>setShelfLevels(x=>x.map((v,n)=>n===i?+e.target.value:v))}/><em>{Math.round((H-2*T)*level/100+T)} cm</em></label>)}</div>}
<div className="drawer-position"><div className="drawer-head"><b>Bağımsız çekmece grupları</b><button type="button" onClick={addDrawerGroup}><Plus/> Grup ekle</button></div><small>Her grubu farklı bölüme koyabilir ve turuncu etiketten sürükleyebilirsin.</small>{drawerGroups.length===0&&<p className="drawer-empty">Henüz çekmece yok.</p>}{drawerGroups.map((g,i)=><div className="drawer-group" key={g.id}><strong>Grup {i+1}</strong><Stepper label="Adet" value={g.qty} set={qty=>updateDrawer(g.id,{qty})} min={1} max={8}/><label><span>Bölüm</span><select value={Math.min(g.section,sections)} onChange={e=>updateDrawer(g.id,{section:+e.target.value})}>{Array.from({length:sections},(_,n)=><option key={n} value={n+1}>{n+1}. bölüm</option>)}</select></label><label><span>Yükseklik</span><input type="range" min="0" max="82" value={g.level} onChange={e=>updateDrawer(g.id,{level:+e.target.value})}/><em>{Math.round((H-2*T)*g.level/100+T)} cm</em></label><button type="button" className="drawer-remove" onClick={()=>setDrawerGroups(gs=>gs.filter(x=>x.id!==g.id))}>Grubu sil</button></div>)}</div>
<label className="hanger">
<input type="checkbox" checked={hanger} onChange={e=>setHanger(e.target.checked)}/> Askılık borusu ekle</label>
</aside>
 <section className="cab-view card">
<div className="cab-title">
<div>
<h1>{labelType(type)}</h1>
<p>{W} × {H} × {D} cm · {labelDoor(door)}</p>
</div>
<Layers3/>
</div>{door!=="open"&&<button className="door-toggle" onClick={()=>setDoorsOpen(v=>!v)}>{doorsOpen?"Kapakları kapat":"Kapakları aç"}</button>}<div className="cab-model" ref={modelRef}>
<ThreeCabinet t={T} w={W} h={H} d={D} sections={sections} shelves={shelves} shelfLevels={shelfLevels} drawerGroups={drawerGroups.map(g=>({...g,section:Math.min(g.section,sections)}))} hanger={hanger} door={door} doorCount={doorCount} trackCount={trackCount} open={doorsOpen} tone={tone} glassTone={glassTone}/>
<div className="cab-drag-layer">{shelfLevels.map((level,i)=><button key={i} className="shelf-handle" style={{top:`${100-level}%`}} title={`Raf ${i+1}: yukarı-aşağı sürükle`} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);activeDrag.current={kind:"shelf",index:i};dragAt(e.clientX,e.clientY)}}><span>R{i+1}</span></button>)}{drawerGroups.map((g,i)=><button key={g.id} className="drawer-handle" style={{left:`${(Math.min(g.section,sections)-.5)/sections*100}%`,top:`${100-g.level}%`}} title={`Çekmece grubu ${i+1}: istediğin bölüme sürükle`} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);activeDrag.current={kind:"drawer",id:g.id};dragAt(e.clientX,e.clientY)}}><span>{g.qty} çekmece</span></button>)}</div>
</div>
<div className="cab-stats">
<span>
<small>Net bölüm eni</small>
<b>{sectionW.toFixed(1)} cm</b>
</span>
<span>
<small>Toplam parça</small>
<b>{parts.reduce((s,p)=>s+p.qty,0)}</b>
</span>
<span>
<small>Ray maliyeti</small>
<b>{(drawers*drawerCost).toLocaleString("tr-TR")} ₺</b>
</span>
</div>
</section>
 <aside className="cab-list card">
<section className="cab-costing"><h2>İmalat maliyet özeti</h2>{estimate?.configured?<><div className="cost-quantities"><span>{estimate.quantities?.shelfPins||0} raf pimi</span><span>{estimate.quantities?.hingeQty||0} menteşe</span><span>{estimate.quantities?.confirmats||0} bağlantı</span><span>{estimate.quantities?.drawers||0} çekmece rayı</span></div><div className="cost-lines">{estimate.breakdown.map(line=><div key={line.name}><span>{line.name}</span><b>{line.amount.toLocaleString("tr-TR")} ₺</b></div>)}</div><div className="cost-total"><span>Tahmini imalat maliyeti</span><b>{estimate.cost.toLocaleString("tr-TR")} ₺</b><span>Önerilen satış (KDV dahil)</span><strong>{estimate.price.toLocaleString("tr-TR")} ₺</strong></div></>:<p className="cost-config-note">Bu özeti görmek için Yönetim → Fiyat Merkezi bölümüne levha, hırdavat, montaj ve nakliye alış fiyatlarını gir.</p>}</section>
<h2>Kesim listesi</h2>{layoutErrors.length>0&&<div role="alert" className="cab-layout-errors"><b>Kesimden önce yerleşimi düzelt</b>{layoutErrors.map(e=><p key={e}>{e}</p>)}</div>}
<table>
<thead>
<tr>
<th>Parça</th>
<th>Adet</th>
<th>En × Boy</th>
</tr>
</thead>
<tbody>{parts.map((p,i)=>
<tr key={i}>
<td>{p.name}</td>
<td>{p.qty}</td>
<td>{p.w.toFixed(1)} × {p.h.toFixed(1)}</td>
</tr>)}</tbody>
</table>
<button className="cab-download" disabled={layoutErrors.length>0} onClick={csv}>
<Download/>Kesim listesini indir</button>
<p>Kesimden önce bağlantı şekli, kapak bindirmesi ve kullanılacak aksesuar ustayla kontrol edilmelidir.</p>
</aside>
</div>
</main>
}
function MaterialPicker({value,set}:{value:string,set:(v:string)=>void}){const chosen=tones.find(x=>x.color===value);return <div className="material-block">
<b>Renk seçenekleri</b>
<div className="swatches">{tones.map(x=>
<button key={x.code} type="button" title={x.name} aria-label={x.name} className={`swatch ${value===x.color?"on":""}`} style={{background:x.color}} onClick={()=>set(x.color)}/>)}<label className="custom-color">
<input type="color" value={value} onChange={e=>set(e.target.value)}/>
<span>+</span>
</label>
</div>
<small className="decor-name">{chosen?chosen.name:"Özel renk"} — ekrandaki ton yaklaşık gösterimdir.</small>
</div>}
function N({label,v,set,step=1}:{label:string,v:number,set:(n:number)=>void,step?:number}){const[draft,setDraft]=useState(String(v));useEffect(()=>setDraft(String(v)),[v]);return <label>
<span>{label}</span>
<div>
<input type="number" min="0" step={step} value={draft} onChange={e=>{setDraft(e.target.value);const n=Number(e.target.value);if(e.target.value!==""&&Number.isFinite(n)&&n>0)set(n)}} onBlur={()=>setDraft(String(v))}/>
<em>cm</em>
</div>
</label>}
function Money({label,v,set}:{label:string,v:number,set:(n:number)=>void}){return <label>
<span>{label}</span>
<div>
<input type="number" min="0" step="10" value={v} onChange={e=>set(Math.max(0,Number(e.target.value)||0))}/>
<em>₺</em>
</div>
</label>}
function Stepper({label,value,set,min,max}:{label:string,value:number,set:(n:number)=>void,min:number,max:number}){const change=(n:number)=>set(Math.max(min,Math.min(max,n)));return <div className="cab-stepper">
<span>{label}</span>
<div>
<button type="button" aria-label={`${label} azalt`} disabled={value<=min} onClick={()=>change(value-1)}>
<Minus/>
</button>
<b>{value}</b>
<button type="button" aria-label={`${label} artır`} disabled={value>=max} onClick={()=>change(value+1)}>
<Plus/>
</button>
</div>
</div>}
function labelType(v:Type){return{wardrobe:"Gardırop",store:"Mağaza dolabı",base:"Mutfak alt dolabı",wall:"Mutfak üst dolabı"}[v]}
function labelDoor(v:Door){return{hinged:"Menteşeli",sliding:"Sürgülü",glass:"Cam kapak",open:"Kapaksız"}[v]}
function drawerRailName(v:DrawerRail){return v==="custom"?"Özel çekmece rayı":drawerPresets[v].name}
