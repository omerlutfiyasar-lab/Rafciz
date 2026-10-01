"use client";
import {useState} from "react";
import Link from "next/link";
import {ArrowLeft,CalendarDays,Camera,MapPin,ShieldCheck} from "lucide-react";
import {serviceGroups} from "../../lib/service-catalog";
const today=new Date().toISOString().slice(0,10);

export default function JobRequestForm({initialCategory,initialTitle="",initialDescription=""}:{initialCategory:string;initialTitle?:string;initialDescription?:string}){
 const[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const submit=async(e:React.FormEvent<HTMLFormElement>)=>{e.preventDefault();if(busy)return;setBusy(true);setMessage("");try{const form=e.currentTarget,data=new FormData(form),response=await fetch("/api/job-requests",{method:"POST",body:data}),result=await response.json();if(!response.ok){setMessage(result.error||"İlan kaydedilemedi.");return}setMessage("İlanın yayınlandı. Uygun ustalara bildirim gönderildi.");form.reset();setTimeout(()=>{location.href="/usta?tab=takip"},900)}catch{setMessage("Bağlantı kurulamadı. Bilgilerin ekranda duruyor; tekrar deneyebilirsin.")}finally{setBusy(false)}};
 return <main className="job-request"><header><Link href="/usta"><ArrowLeft/>Usta pazarına dön</Link><b>FURNECTO</b></header><section className="request-heading"><small>YENİ İŞ TALEBİ</small><h1>İhtiyacını anlat, uygun ustalardan teklif al.</h1><p>Açık adresin paylaşılmaz. Ustalar yalnızca seçtiğin şehir ve bölgeyi görür.</p></section><form onSubmit={submit}>
  <label>Hizmet alanı<select required name="category" defaultValue={serviceGroups.some(group=>Array.from<string>(group.services).includes(initialCategory))?initialCategory:""}><option value="" disabled>Meslek seç</option>{serviceGroups.map(group=><optgroup key={group.name} label={group.name}>{group.services.map(service=><option key={service} value={service}>{service}</option>)}</optgroup>)}<option>Diğer</option></select></label>
  <label>İşin kısa başlığı<input required name="title" defaultValue={initialTitle} minLength={3} maxLength={120} placeholder="Örn. Mutfak musluğu değişecek"/></label>
  <div className="request-location"><label>Ülke<input required name="country" defaultValue="Türkiye" maxLength={80}/></label><label>Şehir<input required name="city" maxLength={80} placeholder="Ankara"/></label><label>İlçe / bölge<input required name="district" maxLength={80} placeholder="Pursaklar"/></label></div>
  <div className="request-details"><label><CalendarDays/>Tercih edilen tarih<input name="preferredDate" type="date" min={today}/></label><label>Para birimi<select name="currency" defaultValue="TRY">{["TRY","EUR","USD","GBP","AED","SAR"].map(value=><option key={value}>{value}</option>)}</select></label><label>Tahmini bütçe<input name="budget" inputMode="numeric" pattern="[0-9]*" placeholder="Bilmiyorsan boş bırak"/></label></div>
  <label>İşin ayrıntıları<textarea required name="description" defaultValue={initialDescription} minLength={10} maxLength={1200} placeholder="Sorunu, ölçüyü, malzemeyi ve beklentini anlat. Telefon ve açık adres yazma."/></label>
  <label className="job-photo"><Camera/><span><b>Fotoğraf ekle</b><small>Ustanın doğru teklif vermesini kolaylaştırır · en fazla 10 MB</small></span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"/></label>
  <div className="request-safety"><MapPin/><span><b>Konum gizliliği</b>Açık adres, usta seçilene kadar paylaşılmaz.</span><ShieldCheck/><span><b>Güvenli teklif</b>Yalnız doğrulanmış ve ilgili meslekteki ustalar teklif verebilir.</span></div>
  <button disabled={busy} type="submit">{busy?"İlan yayınlanıyor…":"İlanı yayınla ve teklif al"}</button>{message&&<p className="request-message" role="status">{message}</p>}
 </form></main>
}
