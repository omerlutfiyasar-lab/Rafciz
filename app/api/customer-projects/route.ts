import {hasActivePro} from "../../../lib/pro-access";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {maskContactInfo} from "../../../lib/contact-mask";

const allowed=new Set(["image/jpeg","image/png","image/webp"]),clean=(v:unknown,n:number)=>String(v||"").trim().slice(0,n);
async function sha256(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return Array.from(new Uint8Array(bytes)).map(v=>v.toString(16).padStart(2,"0")).join("")}

export async function GET(){
 const u=await getChatGPTUser();if(!u)return Response.json({error:"Giriş gerekli"},{status:401});
 const member=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,display_name,trial_ends_at trialEndsAt,paid_until paidUntil,free_access_until freeAccessUntil FROM memberships WHERE user_id=?").bind(u.id).first<{role:string;status:string;verificationStatus:string;display_name:string;trialEndsAt:string|null;paidUntil:string|null}>();
 const mine=await env.DB.prepare("SELECT p.*,(SELECT COUNT(*) FROM project_quotes q WHERE q.project_id=p.id) quote_count FROM customer_projects p WHERE p.customer_id=? ORDER BY p.created_at DESC").bind(u.id).all();
 const quotes=await env.DB.prepare("SELECT q.*,p.title project_title,p.customer_id project_customer_id,p.status project_status FROM project_quotes q JOIN customer_projects p ON p.id=q.project_id WHERE p.customer_id=? OR q.pro_id=? ORDER BY q.created_at DESC").bind(u.id,u.id).all();
 const activePro=hasActivePro(member),available=activePro?await env.DB.prepare("SELECT p.*,(SELECT COUNT(*) FROM project_quotes q WHERE q.project_id=p.id) quote_count FROM customer_projects p WHERE p.status='collecting' AND (p.visibility='public' OR p.invited_pro_id=?) ORDER BY p.created_at DESC LIMIT 80").bind(u.id).all():{results:[]};
 return Response.json({mine:mine.results,quotes:quotes.results,available:available.results,role:activePro?"pro":member?.role||"customer",userId:u.id});
}

export async function POST(req:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:"Giriş gerekli"},{status:401});const content=req.headers.get("content-type")||"",now=new Date().toISOString();
 if(content.includes("multipart/form-data")){
  const f=await req.formData(),photo=f.get("photo"),design=f.get("design");if(f.get("legalAccepted")!=="on")return Response.json({error:"Proje oluşturmak için KVKK aydınlatma metni ve kullanım koşullarını onaylamalısın."},{status:400});if(!(photo instanceof File)||!allowed.has(photo.type)||photo.size>10*1024*1024)return Response.json({error:"Duvar fotoğrafı JPG, PNG veya WebP ve en fazla 10 MB olmalı."},{status:400});
  const id=crypto.randomUUID(),photoKey=`projects/${u.id}/${id}/room`;await env.MEDIA.put(photoKey,await photo.arrayBuffer(),{httpMetadata:{contentType:photo.type}});let designKey:null|string=null;
  if(design instanceof File&&design.size&&allowed.has(design.type)&&design.size<=10*1024*1024){designKey=`projects/${u.id}/${id}/design`;await env.MEDIA.put(designKey,await design.arrayBuffer(),{httpMetadata:{contentType:design.type}})}
  const m=await env.DB.prepare("SELECT display_name FROM memberships WHERE user_id=?").bind(u.id).first<{display_name:string}>();await env.DB.prepare("INSERT INTO customer_projects(id,customer_id,customer_name,title,description,city,width,height,depth,photo_key,design_key,visibility,invited_pro_id,status,legal_accepted_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'collecting',?,?,?)").bind(id,u.id,m?.display_name||u.displayName,clean(f.get("title"),100)||"Mobilya projem",clean(f.get("description"),1000),clean(f.get("city"),80),Math.max(0,Number(f.get("width"))||0),Math.max(0,Number(f.get("height"))||0),Math.max(0,Number(f.get("depth"))||0),photoKey,designKey,clean(f.get("visibility"),20)==="private"?"private":"public",clean(f.get("invitedProId"),100)||null,now,now,now).run();return Response.json({ok:true,id});
 }
 const x=await req.json() as Record<string,unknown>,action=clean(x.action,30);
 if(action==="accept_quote"){
  const quoteId=clean(x.quoteId,100),projectId=clean(x.projectId,100),jobId=`project-${projectId}`,selected=await env.DB.prepare("SELECT q.id,q.pro_id proId,q.amount,q.note,p.customer_id customerId,p.title,p.description,p.city,p.width,p.height,p.depth FROM project_quotes q JOIN customer_projects p ON p.id=q.project_id WHERE q.id=? AND p.id=? AND p.customer_id=? AND p.status='collecting' AND q.status='pending'").bind(quoteId,projectId,u.id).first<{id:string;proId:string;amount:number;note:string;customerId:string;title:string;description:string;city:string;width:number;height:number;depth:number}>();
  if(!selected)return Response.json({error:"Teklif seçilemedi; proje daha önce bir ustaya verilmiş olabilir."},{status:409});
  const terms=JSON.stringify({version:1,projectId,title:selected.title,description:selected.description,city:selected.city,measurements:{width:selected.width,height:selected.height,depth:selected.depth},price:selected.amount,currency:"TRY",offerNote:selected.note,milestones:[10,40,30,20],createdAt:now}),termsHash=await sha256(terms),contractId=crypto.randomUUID(),amounts=[Math.round(selected.amount*.1),Math.round(selected.amount*.4),Math.round(selected.amount*.3)];amounts.push(selected.amount-amounts.reduce((a,b)=>a+b,0));const titles=["Ölçü ve tasarım onayı","Malzeme ve üretim başlangıcı","Üretim tamamlanma kanıtı","Montaj ve müşteri kabulü"];
  const results=await env.DB.batch([
   env.DB.prepare("INSERT INTO marketplace_jobs(id,customer_id,customer_email,category,title,city,description,budget,status,assigned_pro_id,agreed_price,commission_rate,commission_amount,created_at) VALUES(?,?,?,'Mobilya & Marangoz',?,?,?,?, 'awaiting_contract',?,?,0,0,?) ON CONFLICT(id) DO NOTHING").bind(jobId,u.id,u.email,selected.title,selected.city,selected.description,selected.amount,selected.proId,selected.amount,now),
   env.DB.prepare("INSERT INTO job_contracts(id,job_id,customer_id,pro_id,terms_snapshot,terms_hash,status,created_at,updated_at) SELECT ?,?,?,?,?,?,'awaiting_signatures',?,? WHERE EXISTS(SELECT 1 FROM marketplace_jobs WHERE id=? AND customer_id=?) ON CONFLICT(job_id) DO NOTHING").bind(contractId,jobId,u.id,selected.proId,terms,termsHash,now,now,jobId,u.id),
   ...titles.map((title,i)=>env.DB.prepare("INSERT INTO job_milestones(id,job_id,position,title,amount,status,created_at,updated_at) SELECT ?,?,?,?,?, 'pending',?,? WHERE EXISTS(SELECT 1 FROM job_contracts WHERE id=? AND job_id=?) ON CONFLICT(job_id,position) DO NOTHING").bind(crypto.randomUUID(),jobId,i+1,title,amounts[i],now,now,contractId,jobId)),
   env.DB.prepare("UPDATE customer_projects SET status='contracted',updated_at=? WHERE id=? AND customer_id=? AND EXISTS(SELECT 1 FROM job_contracts WHERE id=? AND job_id=?)").bind(now,projectId,u.id,contractId,jobId),
   env.DB.prepare("UPDATE project_quotes SET status=CASE WHEN id=? THEN 'accepted' ELSE 'rejected' END WHERE project_id=? AND EXISTS(SELECT 1 FROM marketplace_jobs WHERE id=? AND assigned_pro_id=?)").bind(quoteId,projectId,jobId,selected.proId),
   env.DB.prepare("INSERT INTO audit_logs(id,actor_id,entity_type,entity_id,action,details,created_at) VALUES(?,?,'job',?,'contract_created',?,?)").bind(crypto.randomUUID(),u.id,jobId,JSON.stringify({contractId,termsHash,projectId}),now)
  ]);
  return results[0].meta.changes&&results[1].meta.changes&&results[6].meta.changes?Response.json({ok:true,jobId,contractId}):Response.json({error:"Teklif seçilemedi; proje daha önce bir ustaya verilmiş olabilir."},{status:409});
 }
 if(action==="quote"){
  const m=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,display_name,email,trial_ends_at trialEndsAt,paid_until paidUntil,free_access_until freeAccessUntil FROM memberships WHERE user_id=?").bind(u.id).first<{role:string;status:string;verificationStatus:string;display_name:string;email:string;trialEndsAt:string|null;paidUntil:string|null}>();if(!m||!hasActivePro(m))return Response.json({error:"Teklif için etkin usta erişimi gerekir."},{status:403});
  const amount=Number(x.amount);if(!Number.isFinite(amount)||amount<=0)return Response.json({error:"Geçerli bir teklif fiyatı girin."},{status:400});const projectId=clean(x.projectId,100),p=await env.DB.prepare("SELECT id,customer_id,visibility,invited_pro_id,status FROM customer_projects WHERE id=?").bind(projectId).first<{id:string;customer_id:string;visibility:string;invited_pro_id:string;status:string}>();if(!p||p.customer_id===u.id||p.status!=="collecting"||(p.visibility==="private"&&p.invited_pro_id!==u.id))return Response.json({error:"Bu projeye teklif veremezsiniz."},{status:403});
  await env.DB.prepare("INSERT INTO project_quotes(id,project_id,pro_id,pro_name,amount,visibility,note,status,created_at) VALUES(?,?,?,?,?,?,?,'pending',?)").bind(crypto.randomUUID(),projectId,u.id,m.display_name||m.email.split("@")[0],Math.max(1,Number(x.amount)||0),clean(x.visibility,20)==="public"?"public":"private",maskContactInfo(clean(x.note,600)).text,now).run();return Response.json({ok:true});
 }
 return Response.json({error:"Geçersiz işlem"},{status:400});
}
