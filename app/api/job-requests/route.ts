import {allowsDocumentFreeRegistration,hasTemporaryFreeAccess} from "../../../lib/pro-access";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {normalizeServiceCategories} from "../../../lib/service-catalog";

const fail=(error:string,status=400)=>Response.json({error},{status});
const text=(form:FormData,key:string,max:number)=>String(form.get(key)||"").trim().slice(0,max);

export async function POST(req:Request){
 const user=await getChatGPTUser();if(!user)return fail("İş ilanı vermek için giriş yapmalısın.",401);
 if(!(req.headers.get("content-type")||"").includes("multipart/form-data"))return fail("İlan bilgileri gönderilemedi.");
 const form=await req.formData(),category=normalizeServiceCategories([form.get("category")])[0]||"Diğer",title=text(form,"title",120),country=text(form,"country",80)||"Türkiye",city=text(form,"city",80),district=text(form,"district",80),preferredDate=text(form,"preferredDate",10),description=text(form,"description",1200),currency=text(form,"currency",3).toUpperCase()||"TRY",budget=Number(form.get("budget")||0),photo=form.get("photo"),allowedCurrencies=new Set(["TRY","EUR","USD","GBP","AED","SAR"]);
 if(title.length<3||country.length<2||city.length<2||district.length<2||description.length<10||!Number.isFinite(budget)||budget<0||!allowedCurrencies.has(currency))return fail("Hizmet, başlık, şehir, ilçe/bölge ve iş açıklamasını kontrol et.");
 if(preferredDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate)||Date.parse(`${preferredDate}T23:59:59Z`)<Date.now()))return fail("Geçerli veya ileri bir tarih seç.");
 let bytes:Uint8Array|null=null,contentType="",mediaId="",objectKey="";
 if(photo instanceof File&&photo.size){
  if(photo.size>10*1024*1024)return fail("Fotoğraf en fazla 10 MB olabilir.");contentType=photo.type;const allowed=new Set(["image/jpeg","image/png","image/webp"]);if(!allowed.has(contentType))return fail("Fotoğraf JPG, PNG veya WebP olmalıdır.");bytes=new Uint8Array(await photo.arrayBuffer());const valid=contentType==="image/jpeg"?bytes[0]===0xff&&bytes[1]===0xd8:contentType==="image/png"?bytes[0]===0x89&&bytes[1]===0x50&&bytes[2]===0x4e&&bytes[3]===0x47:String.fromCharCode(...bytes.slice(0,4))==="RIFF"&&String.fromCharCode(...bytes.slice(8,12))==="WEBP";if(!valid)return fail("Fotoğraf dosyası geçersiz.");
 }
 const now=new Date().toISOString(),jobId=crypto.randomUUID();
 if(bytes){mediaId=crypto.randomUUID();objectKey=`jobs/${user.id}/${jobId}/${mediaId}`;await env.MEDIA.put(objectKey,bytes,{httpMetadata:{contentType}})}
 try{
  const statements=[env.DB.prepare("INSERT INTO marketplace_jobs(id,customer_id,customer_email,category,title,country,city,district,preferred_date,description,budget,currency,status,commission_rate,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,'open',0,?)").bind(jobId,user.id,user.email,category,title,country,city,district,preferredDate||null,description,budget,currency,now),env.DB.prepare("INSERT INTO audit_logs(id,actor_id,entity_type,entity_id,action,details,created_at) VALUES(?,?,'job',?,'job_created',?,?)").bind(crypto.randomUUID(),user.id,jobId,JSON.stringify({category,country,city,district,preferredDate}),now),env.DB.prepare("INSERT INTO notifications(id,user_id,kind,title,body,entity_type,entity_id,created_at) SELECT lower(hex(randomblob(16))),m.user_id,'matching_job','Yeni uygun iş',?,'job',?,? FROM memberships m WHERE m.role='pro' AND m.status='active' AND (?=1 OR m.verification_status='approved') AND ((?=1 AND m.free_access_until>?) OR m.trial_ends_at>? OR m.paid_until>?) AND (INSTR(','||LOWER(REPLACE(m.specialties,' ',''))||',',','||LOWER(REPLACE(?,' ',''))||',')>0 OR INSTR(','||LOWER(REPLACE(m.specialties,' ',''))||',',',diğer,')>0) AND (LOWER(m.country)=LOWER(?) OR m.country='') AND (LOWER(m.city)=LOWER(?) OR m.city='')").bind(`${title} · ${district}, ${city}`,jobId,now,Number(allowsDocumentFreeRegistration()),Number(hasTemporaryFreeAccess()),now,now,now,category,country,city)];
  if(bytes)statements.push(env.DB.prepare("INSERT INTO job_media(id,job_id,owner_id,kind,object_key,content_type,created_at) VALUES(?,?,?,'photo',?,?,?)").bind(mediaId,jobId,user.id,objectKey,contentType,now));await env.DB.batch(statements);return Response.json({ok:true,id:jobId});
 }catch{if(objectKey)await env.MEDIA.delete(objectKey);return fail("İlan kaydedilemedi. Bilgilerin duruyor; tekrar deneyebilirsin.",503)}
}
