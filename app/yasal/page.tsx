import type {Metadata} from "next";
import Link from "next/link";

export const metadata:Metadata={
  title:"Yasal Bilgilendirme | Furnecto",
  description:"Furnecto KVKK aydınlatma metni, gizlilik ve çerez politikası ile kullanım koşulları.",
};

const email="omerlutfiyasar@gmail.com";

export default function LegalPage(){
  return <main className="legal-page">
    <header className="legal-hero"><div className="legal-hero__inner">
      <Link className="legal-back" href="/">← Ana sayfaya dön</Link>
      <h1>Yasal bilgilendirme</h1>
      <p>Furnecto tasarım araçlarını ve hizmet pazaryerini kullanırken hangi verilerin işlendiğini, haklarınızı ve hizmet koşullarını burada açıkça bulabilirsiniz.</p>
      <div className="legal-meta"><span>İşletmeci: Olur Mobilya</span><span>Son güncelleme: 29 Eylül 2026</span></div>
    </div></header>
    <nav className="legal-jump" aria-label="Yasal metin bölümleri"><a href="#kvkk">KVKK</a><a href="#gizlilik">Gizlilik</a><a href="#cerez">Çerezler</a><a href="#kullanim">Kullanım koşulları</a><a href="#pazaryeri">Pazaryeri</a></nav>
    <div className="legal-content">
      <section className="legal-card" id="kvkk">
        <h2>KVKK Aydınlatma Metni</h2>
        <p>6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu, Furnecto hizmetlerini işleten <strong>Olur Mobilya</strong> işletmesidir.</p>
        <h3>İşlenen veri kategorileri</h3>
        <ul><li>Hesap ve kimlik bilgileri: ad, soyad, hesap kimliği ve e-posta.</li><li>Profil, ustalık başvurusu, uzmanlık, hizmet bölgesi ve doğrulama için kullanıcı tarafından sunulan kayıtlar.</li><li>Tasarım ve proje verileri, ölçüler, yüklenen fotoğraf ve dosyalar, kesim ve maliyet kayıtları.</li><li>İlan, teklif, sözleşme, mesaj, değerlendirme, şikâyet ve destek kayıtları.</li><li>Üyelik/paket talepleri ile güvenlik, oturum, hata ve işlem günlükleri.</li><li>Kullanıcının verdiği şehir ve ilçe bilgisi. İlan aşamasında açık adresin herkese gösterilmesi amaçlanmaz.</li></ul>
        <h3>İşleme amaçları ve hukuki sebepler</h3>
        <p>Veriler; hesabı ve talep edilen hizmetleri sunmak, tasarımları saklamak, müşteri–usta eşleşmesini ve iletişimi sağlamak, üyelik taleplerini yönetmek, güvenliği ve kötüye kullanım önlemlerini işletmek, destek sağlamak ve hukuki yükümlülükleri yerine getirmek için işlenir. İşleme; sözleşmenin kurulması veya ifası, hukuki yükümlülük, bir hakkın tesisi/kullanılması/korunması, meşru menfaat ve gerektiği yerde açık rıza sebeplerine dayanır.</p>
        <h3>Aktarım, saklama ve güvenlik</h3>
        <p>Veriler yalnız hizmetin işletilmesi için gerekli ölçüde barındırma, kimlik doğrulama, depolama ve güvenlik altyapısı sağlayıcılarıyla veya yasal zorunluluk halinde yetkili kurumlarla paylaşılabilir. Veriler hizmet ilişkisi, hukuki yükümlülükler ve zamanaşımı süreleri boyunca saklanır; amaç sona erdiğinde uygulanabilir yöntemle silinir, yok edilir veya anonimleştirilir.</p>
        <h3>KVKK kapsamındaki haklarınız</h3>
        <p>Kişisel verinizin işlenip işlenmediğini öğrenme; işlenmişse bilgi isteme; amacına uygun kullanılıp kullanılmadığını öğrenme; aktarılan kişileri bilme; eksik veya yanlış verinin düzeltilmesini, şartları varsa silinmesini/yok edilmesini ve bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme; otomatik analiz sonucu aleyhinize bir sonuca itiraz etme ve kanuna aykırı işlem nedeniyle zararın giderilmesini talep etme haklarına sahipsiniz.</p>
        <div className="legal-contact"><div><b>Başvuru e-postası</b><span><a href={`mailto:${email}`}>{email}</a></span></div><div><b>Yazılı başvuru adresi</b><span>Olur Mobilya, Atatürk Caddesi No: 23/B, Pursaklar/Ankara, Türkiye</span></div></div>
      </section>

      <section className="legal-card" id="gizlilik">
        <h2>Gizlilik Politikası</h2>
        <p>Hesap, proje, yükleme ve pazaryeri kayıtları yalnız hizmetin çalışması ve güvenliği için kullanılır. Kullanıcı verileri satılmaz. Yetki kontrolleriyle özel tasarımlar, fotoğraflar, mesajlar ve başvuru belgeleri ilgili kullanıcılar ile görevli yönetici erişimine sınırlandırılır.</p>
        <h3>Kullanıcının sorumluluğu</h3>
        <ul><li>Fotoğraf, belge ve metin yüklerken gerekli kullanım hakkına sahip olmalısınız.</li><li>Başkasına ait kimlik, iletişim, adres veya özel nitelikli verileri gereksiz yere yüklememelisiniz.</li><li>Hesabınızı ve cihaz erişiminizi korumalı, şüpheli işlemleri gecikmeden bildirmelisiniz.</li></ul>
        <h3>Fotoğraf ve tasarım kayıtları</h3>
        <p>Mekân fotoğrafları, tasarlanan modülleri görsel olarak yerleştirmek ve proje çıktısı üretmek amacıyla işlenir. Tarayıcıda tutulan geçici tasarım verileri ve sunucuya kaydedilen hesap projeleri, kullanılan özelliğe göre farklı saklama alanlarında bulunabilir.</p>
      </section>

      <section className="legal-card" id="cerez">
        <h2>Çerez ve Yerel Depolama Politikası</h2>
        <p>Furnecto; oturum açma, güvenlik, dil tercihi, arayüz konumu ve cihazdaki tasarım taslaklarını hatırlamak için zorunlu çerezler veya tarayıcı yerel depolaması kullanabilir. Bunlar kapatılırsa oturum, proje saklama veya arayüz tercihleri doğru çalışmayabilir.</p>
        <p><strong>Mevcut sürümde reklam veya davranışsal hedefleme çerezi kullanılmamaktadır.</strong> İleride zorunlu olmayan analiz ya da reklam teknolojisi eklenirse gerekli bilgilendirme ve tercih/izin mekanizması ayrıca sunulur.</p>
      </section>

      <section className="legal-card" id="kullanim">
        <h2>Kullanım Koşulları</h2>
        <p>Furnecto; mobilya/raf tasarımı, ölçülendirme, kesim listesi, plaka yerleşimi, maliyet ve müşteri sunumu için yardımcı araçlar sağlar. Furnecto bölümü, müşteri ile bağımsız hizmet sağlayıcıları bir araya getiren bir pazaryeri işlevi görür.</p>
        <h3>Tasarım ve üretim sorumluluğu</h3>
        <p className="legal-note"><strong>Önemli:</strong> Ekran, görsel, kesim listesi, plaka yerleşimi ve maliyet çıktıları karar desteğidir. Ekrandaki renk ve dokular ışık, ekran ayarı, boya/levha partisi ve gerçek malzemeye göre farklılık gösterebilir. Üretimden önce yerinde ölçü, duvar/zemin durumu, malzeme örneği, malzeme kalınlığı, damar yönü, bağlantı elemanı, mekanizma üretici verisi, testere payı ve montaj boşlukları yetkin kişi tarafından doğrulanmalıdır. Furnecto tasarım ve müşteri–usta eşleşmesini kolaylaştırır. Ölçü girişinin ve üretim onayının doğruluğu kullanıcı ile işi üstlenen ustanın sorumluluğundadır; Furnecto, bağımsız ustanın uygulama ve malzeme tercihinden kanunun izin verdiği ölçüde sorumlu değildir. Bu açıklama tüketicinin kanuni haklarını ortadan kaldırmaz.</p>
        <ul><li>Kullanıcı doğru ve güncel bilgi girmeli; hukuka aykırı, yanıltıcı veya başkasının hakkını ihlal eden içerik yüklememelidir.</li><li>Sistemin güvenliğini aşma, başka hesaplara erişme, otomatik kötüye kullanım ve hizmeti bozma girişimleri yasaktır.</li><li>Hizmetin sürekliliği için bakım ve güvenlik güncellemeleri yapılabilir. Önemli değişiklikler uygun kanaldan duyurulur.</li><li>18 yaşından küçük kişiler sözleşme kuran müşteri/usta hesabını yasal temsilci onayı olmadan kullanmamalıdır.</li></ul>
        <p>Müşteri hesabında görsel taslak oluşturulabilir. Kesin ölçü düzenleme ve render indirme, doğrulanmış ve aktif Usta Pro erişiminde açılır. Paket başvurusu veya ödeme talebi tek başına erişim sağlamaz.</p>
        <h3>Fikri haklar</h3>
        <p>Kullanıcı yüklediği içerik üzerindeki haklarını korur; hizmetin sunulabilmesi için içeriğin saklanması, işlenmesi ve seçtiği taraflarla gösterilmesi ölçüsünde kullanım izni verir. Furnecto yazılımı, arayüzü ve markasına ilişkin haklar saklıdır.</p>
      </section>

      <section className="legal-card" id="pazaryeri">
        <h2>Pazaryeri ve Üyelik Bilgilendirmesi</h2>
        <p><strong>Platform, müşteri ile usta arasındaki iş bedelinden komisyon almaz.</strong> Ücretli hizmetimiz Usta Pro paketidir. Müşterinin ustaya yapacağı iş ödemesi platform tarafından tahsil edilmez veya emanet hesapta tutulmaz. Usta Pro talebi, müşteri adına yapılan bir iş ödemesi değildir.</p>
        <p>Ustalar bağımsız hizmet sağlayıcıdır; işin kapsamı, bedeli, tarihi, garanti ve uygulama şartları müşteri ile usta arasındaki teklif ve sözleşmeyle belirlenir. Olur Mobilya, açıkça kendi adına sunduğu ürün veya hizmetler dışında tarafların işinin uygulayıcısı değildir.</p>
        <ul><li>Teklif kabulü platform içinde iş akışını başlatır; kendi başına çevrim içi ödeme tahsilatı anlamına gelmez.</li><li>Usta Pro paket talepleri mevcut sürümde yönetici tarafından ödeme doğrulandıktan sonra etkinleştirilir.</li><li>Taraflar işe başlamadan önce kapsamı, toplam bedeli, malzemeyi, teslim tarihini ve iptal/ayıp koşullarını yazılı olarak netleştirmelidir.</li><li>Şikâyet ve uyuşmazlık kayıtları platform güvenliği için incelenebilir; yasal başvuru yolları saklıdır.</li></ul>
        <p>Sorularınız için <a href={`mailto:${email}`}>{email}</a> adresinden bize ulaşabilirsiniz.</p>
      </section>
    </div>
  </main>;
}
