import { isAppAdmin } from "../../../lib/admin-access";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";
import {hasTemporaryFreeAccess,hasActivePro,type ProMembership} from "../../../lib/pro-access";

export async function GET(){const u=await getChatGPTUser();if(!u)return Response.json({signedIn:false,allowed:false,reason:"signin"});if(hasTemporaryFreeAccess()||isAppAdmin(u.email))return Response.json({signedIn:true,allowed:true,unlimited:true});const pro=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,trial_ends_at trialEndsAt,paid_until paidUntil FROM memberships WHERE user_id=?").bind(u.id).first<ProMembership>();return Response.json({signedIn:true,allowed:hasActivePro(pro),unlimited:hasActivePro(pro)})}
export async function POST(){return Response.json({error:"Ölçü ve render çıktıları için aktif Usta Pro üyeliği gerekir. Müşteri olarak görsel taslak oluşturabilirsin."},{status:403})}
