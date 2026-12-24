import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../../../chatgpt-auth";
import {hasActivePro} from "../../../../../lib/pro-access";

export async function GET(_:Request,{params}:{params:Promise<{id:string;kind:string}>}){
 const {id,kind}=await params,u=await getChatGPTUser();if(!u)return new Response("Giriş gerekli",{status:401});
 const p=await env.DB.prepare("SELECT customer_id,visibility,invited_pro_id,photo_key,design_key,status FROM customer_projects WHERE id=?").bind(id).first<{customer_id:string;visibility:string;invited_pro_id:string|null;photo_key:string;design_key:string|null;status:string}>();if(!p)return new Response("Bulunamadı",{status:404});
 if(p.customer_id!==u.id){
  const member=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,trial_ends_at trialEndsAt,paid_until paidUntil,free_access_until freeAccessUntil FROM memberships WHERE user_id=?").bind(u.id).first<{role:string;status:string;verificationStatus:string;trialEndsAt:string|null;paidUntil:string|null}>();
  const assigned=await env.DB.prepare("SELECT 1 ok FROM marketplace_jobs WHERE id=? AND assigned_pro_id=?").bind(`project-${id}`,u.id).first();
  const mayView=Boolean(assigned)||(hasActivePro(member)&&p.status==="collecting"&&(p.visibility==="public"||p.invited_pro_id===u.id));if(!mayView)return new Response("Yetkisiz",{status:403});
 }
 const key=kind==="design"?p.design_key:kind==="room"?p.photo_key:null;if(!key)return new Response("Bulunamadı",{status:404});const obj=await env.MEDIA.get(key);if(!obj)return new Response("Bulunamadı",{status:404});
 const headers=new Headers({"cache-control":"private, no-store","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; sandbox"});obj.writeHttpMetadata(headers);return new Response(obj.body,{headers});
}
