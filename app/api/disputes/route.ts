import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";

const owner="omerlutfiyasar@gmail.com";
async function isOwner(){const user=await getChatGPTUser();return Boolean(user&&user.email.toLowerCase()===owner)}

export async function GET(){
 if(!await isOwner())return Response.json({error:"Yetkisiz"},{status:403});
 const rows=await env.DB.prepare("SELECT d.id,d.job_id jobId,d.opened_by openedBy,d.reason,d.description,d.status,d.resolution,d.created_at createdAt,j.title,j.customer_id customerId,j.assigned_pro_id proId,j.agreed_price agreedPrice FROM disputes d JOIN marketplace_jobs j ON j.id=d.job_id ORDER BY CASE d.status WHEN 'open' THEN 0 ELSE 1 END,d.created_at DESC LIMIT 100").all();
 return Response.json({disputes:rows.results});
}

export async function PATCH(req:Request){
 const user=await getChatGPTUser();if(!user||user.email.toLowerCase()!==owner)return Response.json({error:"Yetkisiz"},{status:403});
 let x:Record<string,unknown>;try{x=await req.json()}catch{return Response.json({error:"Geçersiz istek"},{status:400})}
 const id=String(x.id||""),outcome=String(x.outcome||""),resolution=String(x.resolution||"").trim().slice(0,1000),next:Record<string,string>={resume:"in_progress",cancel:"cancelled",complete:"completed"};
 if(!id||!next[outcome]||resolution.length<10)return Response.json({error:"Karar ve en az 10 karakter gerekçe gereklidir."},{status:400});const now=new Date().toISOString();
 const dispute=await env.DB.prepare("SELECT job_id jobId FROM disputes WHERE id=? AND status='open'").bind(id).first<{jobId:string}>();if(!dispute)return Response.json({error:"Açık uyuşmazlık bulunamadı."},{status:409});
 const results=await env.DB.batch([
  env.DB.prepare("UPDATE disputes SET status='resolved',resolution=?,updated_at=? WHERE id=? AND status='open'").bind(resolution,now,id),
  env.DB.prepare("UPDATE marketplace_jobs SET status=? WHERE id=? AND status='disputed' AND EXISTS(SELECT 1 FROM disputes WHERE id=? AND status='resolved')").bind(next[outcome],dispute.jobId,id),
  env.DB.prepare("INSERT INTO audit_logs(id,actor_id,entity_type,entity_id,action,details,created_at) VALUES(?,?,'job',?,'dispute_resolved',?,?)").bind(crypto.randomUUID(),user.id,dispute.jobId,JSON.stringify({disputeId:id,outcome,resolution}),now)
 ]);
 return results[0].meta.changes&&results[1].meta.changes?Response.json({ok:true}):Response.json({error:"Uyuşmazlığın durumu değişti."},{status:409});
}
