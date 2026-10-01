"use client";
import {useEffect,useState} from "react";
import {Bell,CheckCheck} from "lucide-react";
type Notice={id:string;kind:string;title:string;body:string;entityType:string;entityId:string;readAt:string|null;createdAt:string};
export default function Notifications(){
 const[data,setData]=useState<{items:Notice[];unread:number}>({items:[],unread:0}),[open,setOpen]=useState(false),[error,setError]=useState("");
 const load=()=>fetch("/api/notifications").then(async r=>{if(!r.ok)return;const x=await r.json();if(rOk(x))setData(x)}).catch(()=>{});
 useEffect(()=>{void load();const timer=setInterval(load,30000);return()=>clearInterval(timer)},[]);
 const markRead=async(id?:string)=>{
  try{
   const r=await fetch("/api/notifications",{method:"PATCH",keepalive:true,headers:{"content-type":"application/json"},body:JSON.stringify(id?{id}:{all:true})});
   if(!r.ok)throw Error();
   setData(current=>({...current,unread:id?Math.max(0,current.unread-(current.items.some(x=>x.id===id&&!x.readAt)?1:0)):0,items:current.items.map(item=>!id||item.id===id?{...item,readAt:item.readAt||new Date().toISOString()}:item)}));setError("");
  }catch{setError("Bildirim kaydedilemedi. Tekrar deneyebilirsin.")}
 };
 const href=(item:Notice)=>item.entityType==="subscription"?"/uyelik":item.entityType!=="job"?"/usta":item.kind==="matching_job"?"/usta?tab=isler":"/usta?tab=takip";
 return <div className="notice-center"><button aria-label={`Bildirimler${data.unread?`, ${data.unread} okunmamış`:""}`} aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Bell/>{data.unread>0&&<b>{data.unread>9?"9+":data.unread}</b>}</button>{open&&<section><header><h2>Bildirimler</h2>{data.unread>0&&<button onClick={()=>void markRead()}><CheckCheck/>Tümünü okundu yap</button>}</header>{error&&<p role="alert">{error}</p>}{data.items.length?<div>{data.items.map(item=><a key={item.id} className={item.readAt?"":"unread"} href={href(item)} onClick={()=>{if(!item.readAt)void markRead(item.id)}}><b>{item.title}</b><span>{item.body}</span><small>{new Date(item.createdAt).toLocaleString("tr-TR")}</small></a>)}</div>:<p>Yeni bildirimin yok.</p>}</section>}</div>
}
function rOk(value:unknown):value is {items:Notice[];unread:number}{return Boolean(value&&typeof value==="object"&&"items" in value&&Array.isArray((value as {items:unknown}).items)&&"unread" in value&&typeof value.unread==="number")}
