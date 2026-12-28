"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./hayalet-home-showcase.module.css";
type Article={title:string;excerpt:string;url:string;image:string|null;date:string};
function internal(v:unknown):v is string{return typeof v==="string"&&/^\/rehber\?(?:id=[a-z0-9_-]+|mode=cover&id=[a-z0-9_-]+)$/.test(v);}
const formatter=new Intl.DateTimeFormat("tr-TR",{dateStyle:"long",timeZone:"Europe/Istanbul"});
function dateLabel(s:string){const d=new Date(s+"T12:00:00+03:00");return isNaN(d.getTime())?"":formatter.format(d)}
export default function HayaletHomeShowcase(){
 const pathname=usePathname();const [articles,setArticles]=useState<Article[]>([]);
 useEffect(()=>{
 if(pathname!=="/")return;
 let active=true;let busy=false;const controller=new AbortController();
 async function refresh(){if(busy)return;busy=true;try{
 const res=await fetch("/rehber?mode=latest",{cache:"no-store",signal:controller.signal});
 if(!res.ok)return;const data=await res.json();
 if(active&&Array.isArray(data.articles))setArticles(data.articles.filter((a:Article)=>a&&typeof a.title==="string"&&internal(a.url)).slice(0,3));
 }catch{}finally{busy=false}}
 const visible=()=>{if(!document.hidden)void refresh()};
 void refresh();document.addEventListener("visibilitychange",visible);
 return()=>{active=false;controller.abort();document.removeEventListener("visibilitychange",visible)};
 },[pathname]);
 if(pathname!=="/"||!articles.length)return null;
 return <section className={styles.root} aria-label="Mobilya rehberi"><div className={styles.head}><h2>Mobilya rehberinden</h2><a href="/rehber">Tüm yazılar →</a></div><div className={styles.grid}>{articles.map(a=><a key={a.url} className={styles.card} href={a.url}>{internal(a.image)&&<img className={styles.cover} src={a.image} alt="" loading="lazy" decoding="async" onError={e=>e.currentTarget.style.display="none"}/>}<div className={styles.copy}><time>{dateLabel(a.date)}</time><h3>{a.title}</h3><p>{a.excerpt}</p><span>Yazıyı oku →</span></div></a>)}</div></section>;
}
