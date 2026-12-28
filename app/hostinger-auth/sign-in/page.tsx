import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Hammer, House, ShieldCheck } from "lucide-react";
import { safeRelativeReturnPath } from "@/app/chatgpt-auth";
import { allowsDocumentFreeRegistration, hasTemporaryFreeAccess } from "@/lib/pro-access";
import GoogleForm from "./google-form";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: {
  searchParams: Promise<{ return_to?: string | string[]; error?: string | string[] }>;
}) {
  if (process.env.FURNECTO_RUNTIME !== "hostinger") notFound();
  const { return_to, error } = await searchParams;
  const returnTo = safeRelativeReturnPath(typeof return_to === "string" ? return_to : "/uyelik");
  const target = new URL(returnTo, "https://app.local");
  const pro = target.pathname === "/uyelik" && target.searchParams.get("rol") === "usta";
  const customer = target.pathname === "/musteri";
  const freeAccess = hasTemporaryFreeAccess();
  return <main className="google-registration">
    <div className="google-register-visual">
      <Link href="/" className="registration-brand">FURNECTO<span>.</span></Link>
      <div><h2>İşini ve yaşam alanını<br/>bir adım ileri taşı.</h2><p>Mobilya, tasarım ve hizmet dünyası tek bir yerde.</p></div>
    </div>
    <div className="google-register-body">
      <Link href="/uyelik" className="google-back"><ArrowLeft/> Üyelik seçenekleri</Link>
      <div className="google-register-card">
        <div className="google-role-icon">{pro ? <Hammer/> : customer ? <House/> : <ShieldCheck/>}</div>
        <h1>{pro ? "Usta hesabını aç" : customer ? "Müşteri hesabını aç" : "Furnecto’ya hoş geldin"}</h1>
        <p>{pro ? "Google hesabınla devam et, ardından mesleğini ve hizmet bölgeni seç." : customer ? "Google hesabınla devam et, projelerini oluştur ve teklif al." : "Hesabına erişmek veya yeni hesap oluşturmak için Google ile devam et."}</p>
        {freeAccess && <div className="google-trial"><Check/> İlk girişten itibaren 6 ay ücretsiz erişim</div>}
        {pro && allowsDocumentFreeRegistration() && <div className="google-trial"><Check/> Ustalık belgesi şartı yok</div>}
        {freeAccess && <div className="google-trial"><Check/> Kart gerekmez, otomatik ödeme yok</div>}
        {error && <p role="alert" className="google-signin-error">Giriş tamamlanamadı. Google hesabını doğrulayıp yeniden dene.</p>}
        <GoogleForm returnTo={returnTo}/>
        <p className="google-mobile-hint">Uygulama içi tarayıcıda sorun yaşarsan sayfayı Chrome veya Safari’de aç.</p>
        <p className="google-legal">Kayıt öncesinde <Link href="/yasal">kullanım koşullarını ve KVKK aydınlatma metnini</Link> incele.</p>
      </div>
    </div>
  </main>;
}
