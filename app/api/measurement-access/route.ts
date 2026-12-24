import { isAppAdmin } from "../../../lib/admin-access";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {hasActiveFreeAccess,hasActivePro,type ProMembership} from "../../../lib/pro-access";

export async function GET(){const u=await getChatGPTUser();if(!u)return Response.json({signedIn:false,allowed:false,reason:"signin"});if(isAppAdmin(u.email))return Response.json({signedIn:true,allowed:true,unlimited:true});const pro=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,trial_ends_at trialEndsAt,paid_until paidUntil,free_access_until freeAccessUntil FROM memberships WHERE user_id=?").bind(u.id).first<ProMembership>();const allowed=hasActiveFreeAccess(pro)||hasActivePro(pro);return Response.json({signedIn:true,allowed,unlimited:allowed})}
export async function POST(){return Response.json({error:"Ölçü ve render çıktıları için aktif Usta Pro üyeliği gerekir. Müşteri olarak görsel taslak oluşturabilirsin."},{status:403})}
