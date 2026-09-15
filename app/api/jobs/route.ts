import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {hasActivePro} from "../../../lib/pro-access";
import {maskContactInfo} from "../../../lib/contact-mask";

const clean=(v:unknown,n=120)=>String(v??"").trim().slice(0,n);
const fail=(error:string,status=400)=>Response.json({error},{status});
const audit=(actorId:string,entityId:string,action:string,details="{}")=>env.DB.prepare("INSERT INTO audit_logs(id,actor_id,entity_type,entity_id,action,details,created_at) VALUES(?,?,'job',?,?,?,?)").bind(crypto.randomUUID(),actorId,entityId,action,details,new Date().toISOString());
async function sha256(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes)).map(v=>v.toString(16).padStart(2,"0")).join("")}

export async function GET(){
 const u=await getChatGPTUser();if(!u)return fail("Giriş gerekli",401);
 try{
  const [jobs,offers,mine,myOffers,pros,reviews,contracts,milestones,disputes]=await Promise.all([
   env.DB.prepare("SELECT j.id,j.customer_id,j.category,j.title,j.country,j.city,j.description,j.budget,j.currency,j.status,(SELECT COUNT(*) FROM job_offers o WHERE o.job_id=j.id) offer_count,CASE WHEN LOWER(j.country)=LOWER(COALESCE((SELECT country FROM memberships WHERE user_id=?),'')) AND LOWER(j.city)=LOWER(COALESCE((SELECT city FROM memberships WHERE user_id=?),'')) THEN 2 WHEN LOWER(j.country)=LOWER(COALESCE((SELECT country FROM memberships WHERE user_id=?),'')) THEN 1 ELSE 0 END match_rank FROM marketplace_jobs j WHERE j.status='open' ORDER BY match_rank DESC,j.created_at DESC LIMIT 100").bind(u.id,u.id,u.id).all(),
   env.DB.prepare("SELECT o.*,j.title job_title,j.status job_status,COALESCE(NULLIF(m.display_name,''),o.pro_email) pro_name FROM job_offers o JOIN marketplace_jobs j ON j.id=o.job_id LEFT JOIN memberships m ON m.user_id=o.pro_id WHERE j.customer_id=? ORDER BY o.created_at DESC LIMIT 200").bind(u.id).all(),
   env.DB.prepare("SELECT j.*,r.rating,r.comment,c.id contract_id,c.status contract_status,c.customer_accepted_at,c.pro_accepted_at,(SELECT status FROM disputes d WHERE d.job_id=j.id AND d.status='open' LIMIT 1) dispute_status FROM marketplace_jobs j LEFT JOIN pro_reviews r ON r.job_id=j.id LEFT JOIN job_contracts c ON c.job_id=j.id WHERE j.customer_id=? OR j.assigned_pro_id=? ORDER BY j.created_at DESC LIMIT 100").bind(u.id,u.id).all(),
   env.DB.prepare("SELECT o.*,j.title job_title,j.status job_status FROM job_offers o JOIN marketplace_jobs j ON j.id=o.job_id WHERE o.pro_id=? ORDER BY o.created_at DESC LIMIT 100").bind(u.id).all(),
   env.DB.prepare("SELECT m.user_id,m.email,m.display_name,m.country,m.city,m.service_radius_km,m.languages,m.specialties,COUNT(r.id) review_count,ROUND(AVG(r.rating),1) rating FROM memberships m LEFT JOIN pro_reviews r ON r.pro_id=m.user_id WHERE m.role='pro' AND m.status='active' AND m.verification_status='approved' GROUP BY m.user_id ORDER BY rating DESC").all(),
   env.DB.prepare("SELECT r.id,r.pro_id,r.rating,r.comment,r.created_at,j.category,CASE WHEN j.id LIKE 'project-%' THEN 'Özel mobilya projesi' ELSE j.title END job_title,COALESCE(NULLIF(m.display_name,''),'Usta') pro_name FROM pro_reviews r JOIN marketplace_jobs j ON j.id=r.job_id LEFT JOIN memberships m ON m.user_id=r.pro_id WHERE j.status='completed' ORDER BY r.created_at DESC LIMIT 60").all(),
   env.DB.prepare("SELECT id,job_id,status,customer_accepted_at,pro_accepted_at,terms_hash FROM job_contracts WHERE customer_id=? OR pro_id=? ORDER BY created_at DESC LIMIT 100").bind(u.id,u.id).all(),
   env.DB.prepare("SELECT m.id,m.job_id,m.position,m.title,m.amount,m.status FROM job_milestones m JOIN marketplace_jobs j ON j.id=m.job_id WHERE j.customer_id=? OR j.assigned_pro_id=? ORDER BY m.job_id,m.position").bind(u.id,u.id).all(),
   env.DB.prepare("SELECT d.id,d.job_id,d.opened_by,d.reason,d.description,d.status,d.resolution,d.created_at FROM disputes d JOIN marketplace_jobs j ON j.id=d.job_id WHERE j.customer_id=? OR j.assigned_pro_id=? ORDER BY d.created_at DESC LIMIT 100").bind(u.id,u.id).all()
  ]);
  return Response.json({jobs:jobs.results,offers:offers.results,mine:mine.results,myOffers:myOffers.results,pros:pros.results,reviews:reviews.results,contracts:contracts.results,milestones:milestones.results,disputes:disputes.results,userId:u.id});
 }catch{return fail("İşler yüklenemedi. Lütfen tekrar deneyin.",503)}
}

export async function POST(req:Request){
 const u=await getChatGPTUser();if(!u)return fail("Giriş gerekli",401);
 let x:Record<string,unknown>;try{x=await req.json();if(!x||typeof x!=="object")return fail("Geçersiz istek")}catch{return fail("Geçersiz istek")}
 const action=clean(x.action||"job"),now=new Date().toISOString(),jobId=clean(x.jobId);
 try{
  if(action==="job"){
   const title=clean(x.title),country=clean(x.country||"Türkiye",80),city=clean(x.city,80),description=clean(x.description,1200),budget=Number(x.budget||0),currency=clean(x.currency||"TRY",3).toUpperCase();
   const allowedCurrencies=new Set(["TRY","EUR","USD","GBP","AED","SAR"]);
   if(title.length<3||country.length<2||city.length<2||description.length<5||!Number.isFinite(budget)||budget<0||!allowedCurrencies.has(currency))return fail("Başlık, ülke, şehir/bölge ve en az 5 karakter iş açıklaması gerekli. Para birimini ve bütçeyi kontrol edin.");
   const id=crypto.randomUUID();await env.DB.batch([env.DB.prepare("INSERT INTO marketplace_jobs(id,customer_id,customer_email,category,title,country,city,description,budget,currency,status,commission_rate,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'open',0,?)").bind(id,u.id,u.email,clean(x.category||"Diğer",60),title,country,city,description,budget,currency,now),audit(u.id,id,"job_created",JSON.stringify({country,city,currency}))]);return Response.json({ok:true,id});
  }
  if(action==="offer"){
   const m=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,trial_ends_at trialEndsAt,paid_until paidUntil FROM memberships WHERE user_id=?").bind(u.id).first<{role:string;status:string;verificationStatus:string;trialEndsAt:string|null;paidUntil:string|null}>();
   if(!hasActivePro(m))return fail("Teklif vermek için doğrulanmış ve süresi devam eden Usta Pro üyeliği gerekir.",403);
   const price=Number(x.price),message=maskContactInfo(clean(x.message,1200)).text;if(!Number.isFinite(price)||price<=0||message.length<5)return fail("Geçerli fiyat ve en az 5 karakter açıklama girin.");
   const offerId=crypto.randomUUID(),result=await env.DB.prepare("INSERT INTO job_offers(id,job_id,pro_id,pro_email,price,message,status,created_at) SELECT ?,j.id,?,?,?,?,'pending',? FROM marketplace_jobs j WHERE j.id=? AND j.status='open' AND j.customer_id<>? AND NOT EXISTS(SELECT 1 FROM job_offers o WHERE o.job_id=j.id AND o.pro_id=?)").bind(offerId,u.id,u.email,price,message,now,jobId,u.id,u.id).run();
   if(!result.meta.changes)return fail("İş kapalı, size ait veya bu işe zaten teklif verdiniz.",409);await audit(u.id,jobId,"offer_created",JSON.stringify({offerId})).run();return Response.json({ok:true});
  }
  if(action==="accept"){
   const offerId=clean(x.offerId),selected=await env.DB.prepare("SELECT o.id,o.pro_id proId,o.price,o.message,j.id jobId,j.customer_id customerId,j.title,j.description,j.country,j.city,j.currency FROM job_offers o JOIN marketplace_jobs j ON j.id=o.job_id WHERE o.id=? AND j.id=? AND j.customer_id=? AND j.status='open' AND o.status='pending'").bind(offerId,jobId,u.id).first<{id:string;proId:string;price:number;message:string;jobId:string;customerId:string;title:string;description:string;country:string;city:string;currency:string}>();
   if(!selected)return fail("Bu teklif seçilemedi. İşin durumu değişmiş olabilir.",409);
   const terms=JSON.stringify({version:1,jobId,title:selected.title,description:selected.description,country:selected.country,city:selected.city,price:selected.price,currency:selected.currency,offerNote:selected.message,milestones:[10,40,30,20],createdAt:now}),termsHash=await sha256(terms),contractId=crypto.randomUUID();
   const amounts=[Math.round(selected.price*.1),Math.round(selected.price*.4),Math.round(selected.price*.3)];amounts.push(selected.price-amounts.reduce((a,b)=>a+b,0));const titles=["Ölçü ve tasarım onayı","Malzeme ve üretim başlangıcı","Üretim tamamlanma kanıtı","Montaj ve müşteri kabulü"];
   const statements=[env.DB.prepare("INSERT INTO job_contracts(id,job_id,customer_id,pro_id,terms_snapshot,terms_hash,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'awaiting_signatures',?,?) ON CONFLICT(job_id) DO NOTHING").bind(contractId,jobId,u.id,selected.proId,terms,termsHash,now,now),...titles.map((title,i)=>env.DB.prepare("INSERT INTO job_milestones(id,job_id,position,title,amount,status,created_at,updated_at) SELECT ?,?,?,?,?, 'pending',?,? WHERE EXISTS(SELECT 1 FROM job_contracts WHERE id=? AND job_id=?) ON CONFLICT(job_id,position) DO NOTHING").bind(crypto.randomUUID(),jobId,i+1,title,amounts[i],now,now,contractId,jobId)),env.DB.prepare("UPDATE marketplace_jobs SET status='awaiting_contract',assigned_pro_id=?,agreed_price=?,commission_rate=0,commission_amount=0 WHERE id=? AND customer_id=? AND status='open' AND EXISTS(SELECT 1 FROM job_contracts WHERE id=? AND pro_id=?)").bind(selected.proId,selected.price,jobId,u.id,contractId,selected.proId),env.DB.prepare("UPDATE job_offers SET status=CASE WHEN id=? THEN 'accepted' ELSE 'rejected' END WHERE job_id=? AND EXISTS(SELECT 1 FROM marketplace_jobs WHERE id=? AND status='awaiting_contract' AND assigned_pro_id=?)").bind(offerId,jobId,jobId,selected.proId),audit(u.id,jobId,"contract_created",JSON.stringify({contractId,termsHash}))];
   const results=await env.DB.batch(statements);return results[0].meta.changes&&results[5].meta.changes?Response.json({ok:true,contractId}):fail("Sözleşme oluşturulamadı; işin durumu değişmiş olabilir.",409);
  }
  if(action==="accept_contract"){
   const contract=await env.DB.prepare("SELECT id,customer_id customerId,pro_id proId,status FROM job_contracts WHERE job_id=? AND (customer_id=? OR pro_id=?)").bind(jobId,u.id,u.id).first<{id:string;customerId:string;proId:string;status:string}>();if(!contract||contract.status!=="awaiting_signatures")return fail("İmzalanacak sözleşme bulunamadı.",409);
   const column=u.id===contract.customerId?"customer_accepted_at":"pro_accepted_at",results=await env.DB.batch([env.DB.prepare(`UPDATE job_contracts SET ${column}=?,updated_at=? WHERE id=? AND ${column} IS NULL`).bind(now,now,contract.id),env.DB.prepare("UPDATE job_contracts SET status='active',updated_at=? WHERE id=? AND customer_accepted_at IS NOT NULL AND pro_accepted_at IS NOT NULL").bind(now,contract.id),env.DB.prepare("UPDATE marketplace_jobs SET status='in_progress' WHERE id=? AND status='awaiting_contract' AND EXISTS(SELECT 1 FROM job_contracts WHERE id=? AND status='active')").bind(jobId,contract.id),audit(u.id,jobId,"contract_accepted",JSON.stringify({contractId:contract.id}))]);
   return results[0].meta.changes?Response.json({ok:true,active:Boolean(results[2].meta.changes)}):fail("Sözleşmeyi daha önce onayladınız.",409);
  }
  if(action==="open_dispute"){
   const reason=clean(x.reason,80),description=clean(x.description,1000);if(reason.length<3||description.length<10)return fail("Uyuşmazlık nedeni ve en az 10 karakter açıklama gereklidir.");const disputeId=crypto.randomUUID();const results=await env.DB.batch([env.DB.prepare("INSERT INTO disputes(id,job_id,opened_by,reason,description,status,resolution,created_at,updated_at) SELECT ?,id,?,?,?,'open','',?,? FROM marketplace_jobs WHERE id=? AND (customer_id=? OR assigned_pro_id=?) AND status IN ('in_progress','awaiting_confirmation') AND NOT EXISTS(SELECT 1 FROM disputes WHERE job_id=? AND status='open')").bind(disputeId,u.id,reason,description,now,now,jobId,u.id,u.id,jobId),env.DB.prepare("UPDATE marketplace_jobs SET status='disputed' WHERE id=? AND EXISTS(SELECT 1 FROM disputes WHERE id=? AND status='open')").bind(jobId,disputeId),audit(u.id,jobId,"dispute_opened",JSON.stringify({disputeId,reason}))]);return results[0].meta.changes?Response.json({ok:true,disputeId}):fail("Bu iş için uyuşmazlık açılamadı.",409);
  }
  if(["request_complete","complete","reopen","cancel"].includes(action)){
   const config:Record<string,[string,string,string]>={request_complete:["awaiting_confirmation","in_progress","assigned_pro_id"],complete:["completed","awaiting_confirmation","customer_id"],reopen:["in_progress","awaiting_confirmation","customer_id"],cancel:["cancelled","open","customer_id"]};
   const [next,previous,owner]=config[action];const result=await env.DB.prepare(`UPDATE marketplace_jobs SET status=? WHERE id=? AND status=? AND ${owner}=? AND NOT EXISTS(SELECT 1 FROM disputes WHERE job_id=marketplace_jobs.id AND status='open')`).bind(next,jobId,previous,u.id).run();if(!result.meta.changes)return fail("Bu işlemi yapma yetkiniz yok veya işin durumu değişti.",409);await audit(u.id,jobId,action).run();return Response.json({ok:true});
  }
  if(action==="review"){
   const rating=Number(x.rating),comment=clean(x.comment,600);if(!Number.isInteger(rating)||rating<1||rating>5||comment.length<3)return fail("1–5 arası puan ve en az 3 karakter yorum girin.");
   const result=await env.DB.prepare("INSERT INTO pro_reviews(id,job_id,pro_id,customer_id,rating,comment,created_at) SELECT ?,id,assigned_pro_id,customer_id,?,?,? FROM marketplace_jobs WHERE id=? AND customer_id=? AND status='completed' AND assigned_pro_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM pro_reviews WHERE job_id=marketplace_jobs.id)").bind(crypto.randomUUID(),rating,comment,now,jobId,u.id).run();return result.meta.changes?Response.json({ok:true}):fail("Yalnız tamamlanan kendi işinize bir kez yorum yapabilirsiniz.",409);
  }
  return fail("Geçersiz işlem");
 }catch{return fail("İşlem kaydedilemedi. Lütfen tekrar deneyin.",503)}
}
