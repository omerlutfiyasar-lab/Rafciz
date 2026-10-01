"use client";
import {useEffect,useState} from "react";
import {serviceGroups,serviceCategories} from "../../lib/service-catalog";

type FormState={displayName:string;country:string;city:string;serviceRadiusKm:string;languages:string;specialties:string[];bio:string};

export default function ProfileForm({name}:{name:string}){
 const[form,setForm]=useState<FormState>({displayName:name,country:"",city:"",serviceRadiusKm:"50",languages:"",specialties:[],bio:""}),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 useEffect(()=>{fetch("/api/membership").then(r=>r.json()).then(x=>setForm({displayName:x.displayName||name,country:x.country||"",city:x.city||"",serviceRadiusKm:String(x.serviceRadiusKm||50),languages:x.languages||"",specialties:String(x.specialties||"").split(",").map((v:string)=>v.trim()).filter((v:string)=>serviceCategories.includes(v)),bio:x.bio||""})).catch(()=>setNotice("Profil bilgileri yüklenemedi."))},[name]);
 const toggle=(service:string)=>setForm(current=>({...current,specialties:current.specialties.includes(service)?current.specialties.filter(item=>item!==service):current.specialties.length<8?[...current.specialties,service]:current.specialties}));
 return <form className="profile-form" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const r=await fetch("/api/membership",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify(form)}),x=await r.json();setNotice(r.ok?"Profilin, mesleklerin ve hizmet bölgen kaydedildi.":x.error)}catch{setNotice("Bağlantı kurulamadı. Bilgilerin burada duruyor; tekrar deneyebilirsin.")}finally{setBusy(false)}}}>
  <h2>Profilim ve hizmet bölgem</h2><p>Mesleklerin ve konumun, sana uygun müşteri işlerinin önce gösterilmesini sağlar.</p>
  <div>{([['displayName','Görünen ad'],['country','Ülke'],['city','Şehir / bölge'],['serviceRadiusKm','Hizmet yarıçapı (km)'],['languages','Konuşulan diller']] as const).map(([key,label])=><label key={key}>{label}<input value={form[key]} inputMode={key==='serviceRadiusKm'?'numeric':undefined} maxLength={key==='languages'?200:80} required={key==='displayName'} onChange={e=>setForm({...form,[key]:key==='serviceRadiusKm'?e.target.value.replace(/\D/g,"").slice(0,4):e.target.value})}/></label>)}</div>
  <fieldset className="service-picker"><legend>Hizmet verdiğin meslekler <small>En fazla 8 seçim</small></legend>{serviceGroups.map(group=><section key={group.name}><b>{group.name}</b><div>{group.services.map(service=><label key={service} className={form.specialties.includes(service)?"selected":""}><input type="checkbox" checked={form.specialties.includes(service)} onChange={()=>toggle(service)}/><span>{service}</span></label>)}</div></section>)}<label className={form.specialties.includes("Diğer")?"selected":""}><input type="checkbox" checked={form.specialties.includes("Diğer")} onChange={()=>toggle("Diğer")}/><span>Diğer</span></label></fieldset>
  <label>Kendini ve yaptığın işleri anlat<textarea maxLength={600} value={form.bio} onChange={e=>setForm({...form,bio:e.target.value})}/></label><button disabled={busy}>{busy?"Kaydediliyor…":"Profili kaydet"}</button>{notice&&<p role="status">{notice}</p>}
 </form>
}
