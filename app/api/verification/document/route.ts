import { isAppAdmin } from "../../../../lib/admin-access";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../../chatgpt-auth";

export async function GET(req:Request){const user=await getChatGPTUser();if(!user||!isAppAdmin(user.email))return new Response("Yetkisiz",{status:403});const id=new URL(req.url).searchParams.get("id");if(!id)return new Response("Belge bulunamadı",{status:404});const row=await env.DB.prepare("SELECT document_key documentKey,document_type documentType FROM pro_verifications WHERE id=?").bind(id).first<{documentKey:string;documentType:string}>();if(!row)return new Response("Belge bulunamadı",{status:404});const object=await env.MEDIA.get(row.documentKey);if(!object)return new Response("Belge bulunamadı",{status:404});return new Response(object.body,{headers:{"content-type":row.documentType,"content-disposition":"attachment; filename=usta-dogrulama-belgesi","cache-control":"private, no-store","x-content-type-options":"nosniff"}})}
