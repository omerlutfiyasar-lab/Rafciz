import Link from "next/link";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../app/chatgpt-auth";
import {isAppAdmin} from "../lib/admin-access";
import {hasTemporaryFreeAccess,hasActiveFreeAccess,hasActivePro,type ProMembership} from "../lib/pro-access";

export default async function ProToolGate({children,title}:{children:React.ReactNode;title:string}){
 const user=await getChatGPTUser();
 const freeAccess=hasTemporaryFreeAccess();
 let allowed=Boolean(user&&isAppAdmin(user.email));
 if(user&&!allowed){
  const member=await env.DB.prepare("SELECT role,status,verification_status verificationStatus,trial_ends_at trialEndsAt,paid_until paidUntil,free_access_until freeAccessUntil FROM memberships WHERE user_id=?").bind(user.id).first<ProMembership>();
  allowed=hasActiveFreeAccess(member)||hasActivePro(member);
 }
 if(allowed)return children;
 if(freeAccess)return <main className="paid-report-gate"><h1>{title}</h1><p>{user?"6 aylık ücretsiz erişimin sona erdi. Kayıtlı tasarımlarını açabilirsin.":"Bu aracı 6 ay ücretsiz kullanmak için hesabına giriş yap."}</p><Link href={user?"/tasarimlar":"/uyelik"}>{user?"Kayıtlı tasarımlarım":"Giriş yap"}</Link></main>;
 return <main className="paid-report-gate"><h1>{title} · Usta Pro</h1><p>Müşteri olarak duvar tasarım alanında görsel taslak oluşturabilirsin. Kesin ölçü, kesim ve render araçları için doğrulanmış aktif Usta Pro erişimi gerekir.</p><Link href="/uyelik">Usta Pro erişimini incele</Link><Link href="/oda-tasarim">Görsel tasarım alanına git</Link></main>;
}
