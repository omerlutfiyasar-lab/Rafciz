import Link from "next/link";

export default function LegalFooter(){
  return <footer className="legal-footer" aria-label="Yasal ve iletişim bilgileri">
    <div className="legal-footer__inner">
      <div><strong>Furnecto</strong><span>Olur Mobilya işletmesi · Atatürk Caddesi No: 23/B, Pursaklar/Ankara, Türkiye</span></div>
      <nav aria-label="Yasal bağlantılar">
        <Link href="/yasal#kvkk">KVKK</Link>
        <Link href="/yasal#gizlilik">Gizlilik</Link>
        <Link href="/yasal#cerez">Çerezler</Link>
        <Link href="/yasal#kullanim">Kullanım koşulları</Link>
        <a href="mailto:omerlutfiyasar@gmail.com">İletişim</a>
      </nav>
    </div>
  </footer>;
}
