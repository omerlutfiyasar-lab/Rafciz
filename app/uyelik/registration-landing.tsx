import Link from "next/link";
import { ArrowRight, Check, Hammer, House, ShieldCheck } from "lucide-react";

export default function RegistrationLanding({ signIn, customerSignIn, proSignIn, freeAccess, documentFree }: {
  signIn: string; customerSignIn: string; proSignIn: string; freeAccess: boolean; documentFree: boolean;
}) {
  return <main className="registration">
    <div className="registration-nav">
      <Link href="/" className="registration-brand">FURNECTO<span>.</span></Link>
      <a href={signIn} target="_top">Zaten hesabın var mı? <strong>Giriş yap</strong></a>
    </div>
    <section className="registration-intro">
      {freeAccess && <div className="registration-offer"><span>6 AY ÜCRETSİZ</span> Kart bilgisi gerekmez</div>}
      <h1>Fikrini gerçeğe dönüştür.<br/><em>İşini büyüt.</em></h1>
      <p>Furnecto ile yeni mobilyanı tasarla, ihtiyacına uygun ustayı bul veya yeni müşterilerle buluş. Nasıl kullanmak istersin?</p>
    </section>
    <section className="registration-choices" aria-label="Üyelik türünü seç">
      <article className="registration-choice">
        <div className="registration-photo customer-photo"><span><House aria-hidden="true"/> Müşteri</span></div>
        <div className="registration-content">
          <h2>Mobilya, tadilat veya hizmet arıyorum.</h2>
          <p>Hayalindeki mekânı planla, iş talebi oluştur ve teklifleri karşılaştır.</p>
          <ul><li><Check/> Mobilyanı kendi ölçülerine göre tasarla</li><li><Check/> Ustalardan teklif al</li><li><Check/> Projelerini tek yerden yönet</li></ul>
          <a className="registration-button secondary" href={customerSignIn} target="_top">Müşteri olarak başla <ArrowRight/></a>
        </div>
      </article>
      <article className="registration-choice pro-choice">
        <div className="registration-photo pro-photo"><span><Hammer aria-hidden="true"/> Usta / Profesyonel</span></div>
        <div className="registration-content">
          <h2>Yeni işler ve müşteriler istiyorum.</h2>
          <p>İşini tanıt, bölgende talepleri gör ve tekliflerini kolayca yönet.</p>
          <ul><li><Check/> İş ilanlarına ulaş ve teklif gönder</li><li><Check/> Portfolyonu ve hizmetlerini sergile</li><li><Check/> Tasarım, kesim ve maliyet araçlarını kullan</li></ul>
          <a className="registration-button" href={proSignIn} target="_top">Usta olarak başla <ArrowRight/></a>
          {documentFree && <small>Ustalık belgesi yüklemen gerekmez.</small>}
        </div>
      </article>
    </section>
    <div className="registration-assurance"><ShieldCheck aria-hidden="true"/><div><strong>Google hesabınla güvenli giriş</strong><p>{freeAccess ? "İlk girişinden itibaren 6 ay ücretsiz. Süre sonunda kartından otomatik ücret alınmaz. Süre dolduğunda ücretli araçlar sınırlandırılır; ödeme sistemi açıldığında paketle devam edebilirsin." : "Müşteri üyeliği ücretsiz. Usta erişimi mevcut üyelik koşullarına tabidir."}</p></div></div>
    <p className="registration-legal"><Link href="/yasal">Kullanım koşulları ve KVKK</Link> · <Link href="/">Ana sayfaya dön</Link></p>
  </main>;
}
