"use client";
import {useEffect,useRef,useState} from "react";
import {GripHorizontal,Menu,X} from "lucide-react";
import LanguageSwitcher from "./language-switcher";
const links=[["/magaza","Mağaza"],["/oda-tasarim","Duvarında Gör"],["/tasarla","Kendin Tasarla"],["/uyelik","Üyelik"],["/usta","Usta Paneli"]];

export default function FloatingQuickLinks(){
  const ref=useRef<HTMLDivElement>(null),drag=useRef({active:false,dx:0,dy:0}),latest=useRef<{x:number,y:number}|null>(null);
  const [pos,setPos]=useState<{x:number,y:number}|null>(null),[small,setSmall]=useState(false),[mobile,setMobile]=useState(false);
  useEffect(()=>{
    const sync=()=>{const isMobile=innerWidth<=700;setMobile(isMobile);if(isMobile)setSmall(true);setPos(current=>{if(!current)return null;const r=ref.current?.getBoundingClientRect(),w=r?.width||70,h=r?.height||46,next={x:Math.max(8,Math.min(innerWidth-w-8,current.x)),y:Math.max(8,Math.min(innerHeight-h-8,current.y))};latest.current=next;return next})};
    const frame=requestAnimationFrame(()=>{try{const p=localStorage.getItem("olur-menu-pos");if(p){const saved=JSON.parse(p);latest.current=saved;setPos(saved)}setSmall(innerWidth<=700||localStorage.getItem("olur-menu-small")==="1")}catch{}sync()});
    addEventListener("resize",sync);
    return()=>{cancelAnimationFrame(frame);removeEventListener("resize",sync)};
  },[]);
  const down=(e:React.PointerEvent<HTMLDivElement>)=>{const target=e.target as HTMLElement;if(target.closest("a,select,input,label,.quick-toggle")||mobile&&!small)return;const r=ref.current?.getBoundingClientRect();if(!r)return;drag.current={active:true,dx:e.clientX-r.left,dy:e.clientY-r.top};e.currentTarget.setPointerCapture(e.pointerId)};
  const move=(e:React.PointerEvent<HTMLDivElement>)=>{if(!drag.current.active||!ref.current)return;const r=ref.current.getBoundingClientRect(),next={x:Math.max(8,Math.min(innerWidth-r.width-8,e.clientX-drag.current.dx)),y:Math.max(8,Math.min(innerHeight-r.height-8,e.clientY-drag.current.dy))};latest.current=next;setPos(next)};
  const up=()=>{drag.current.active=false;if(latest.current)localStorage.setItem("olur-menu-pos",JSON.stringify(latest.current))};
  const toggle=()=>{const value=!small;setSmall(value);if(!mobile)localStorage.setItem("olur-menu-small",value?"1":"0")};
  const moved=!!pos&&(!mobile||small);
  return <div ref={ref} className={`quick-links ${small?"quick-small":""} ${moved?"quick-moved":""}`} style={moved?{left:pos!.x,top:pos!.y,right:"auto",bottom:"auto",transform:"none"}:undefined} aria-label="Hızlı menü" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><LanguageSwitcher/><button className="quick-grip" aria-label="Menüyü taşı"><GripHorizontal/></button>{!small&&links.map(([href,label])=><a href={href} key={href}>{label}</a>)}<button className="quick-toggle" onClick={toggle} aria-label={small?"Menüyü aç":"Menüyü küçült"}>{small?<Menu/>:<X/>}</button></div>;
}
