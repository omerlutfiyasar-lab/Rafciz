import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../../chatgpt-auth";
import {hasActivePro,type ProMembership} from "../../../../lib/pro-access";
import {normalizeServiceCategories} from "../../../../lib/service-catalog";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const user=await getChatGPTUser();if(!user)return new Response("Giriş gerekli",{status:401});
 const{id}=await params;
 const row=await env.DB.prepare("SELECT m.object_key objectKey,m.content_type contentType,j.customer_id customerId,j.assigned_pro_id assignedProId,j.status,j.category FROM job_media m JOIN marketplace_jobs j ON j.id=m.job_id WHERE m.job_id=? ORDER BY m.created_at LIMIT 1").bind(id).first<{objectKey:string;contentType:string;customerId:string;assignedProId:string|null;status:string;category:string}>();
 if(!row)return new Response("Fotoğraf bulunamadı",{status:404});
 if(user.id!==row.customerId&&user.id!==row.assignedProId){
  const member=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,trial_ends_at trialEndsAt,paid_until paidUntil,free_access_until freeAccessUntil,specialties FROM memberships WHERE user_id=?").bind(user.id).first<ProMembership&{specialties:string}>();
  if(row.status!=="open"||!hasActivePro(member)||!normalizeServiceCategories(member?.specialties).includes(row.category))return new Response("Yetkisiz",{status:403});
 }
 const object=await env.MEDIA.get(row.objectKey);if(!object)return new Response("Fotoğraf bulunamadı",{status:404});
 return new Response(object.body,{headers:{"content-type":row.contentType,"cache-control":"private, no-store","x-content-type-options":"nosniff"}});
}
