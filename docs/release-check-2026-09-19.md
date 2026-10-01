# RafÇiz doğrulama kaydı — 19 Eylül 2026

Bu kayıt önceki konuşmalardaki vaatleri doğrulama saymaz. Mevcut kaynak ve bu çalışmada alınan sonuçlarla sınırlıdır.

## Yapılan değişiklikler

- Fotoğraf/ön görünüş yerleşimi ile fiziksel 3D konum hesabı aynı normalleştirilmiş modül koordinatlarını kullanıyor.
- Modül taşıma duvar sınırlarını, aynı duvardaki ve köşelerdeki çakışmaları denetliyor.
- 3D sürükleme, eski sıra değiştirme yerine duvar düzleminde konum belirliyor; iptal edilen sürükleme önceki konuma dönüyor.
- Fotoğraf değiştirmek mevcut modül konumlarını sıfırlamıyor.
- Mobil düzenleme paneli için çizimin altında ayrı alan ayrılıyor. Fotoğraf oranı çizim alanı değişince korunuyor.
- Fotoğraf çıktısının oranı kaynak fotoğrafından alınıyor; başarısız fotoğraf yüklemesi boş çıktıyı başarı gibi sunmuyor.
- Tasarım, ölçüler ve fotoğraf JSON dosyası olarak dışarı alınabiliyor; şema kontrolü ve kullanıcı onayı ile geri açılabiliyor. Hesap kaydının veya tüm sunucu yedeğinin yerine geçmez.
- Yeni ilanların veritabanı komisyon varsayılanı sıfır. Mevcut API akışları zaten sıfır kullanıyordu. Tarihî kayıtlar değiştirilmedi.
- Daha önce eklenmiş fiyat tablosunun eksik Drizzle metaverisi mevcut SQL dosyası korunarak tamamlandı; yeni migration yalnız ilan tablosundaki varsayılanı değiştiriyor.
- Üyelik açıklamasına iş bedelinden komisyon alınmadığı ve yalnız Pro paketi satıldığı eklendi.

## Doğrulama

- 34 otomatik test başarılı: üretim/parça listeleri, plaka/testere payları, eksik fiyatı engelleme, üyelik, teklifler/sözleşmeler, özel fotoğraflar ve sahiplik, kötüye kullanım sınırlama, kaynaklı fiyat gözlemleri, yedek şeması, konum eşitliği ve migration veri koruması.
- TypeScript kontrolü ve üretim derlemesi başarılı.
- Genel lint: sıfır hata; görsel optimizasyonu, eski kullanılmayan değişkenler ve hook bağımlılıkları hakkında uyarılar mevcut.
- Önizleme tarayıcısında modül seçimi, soldan konum alanı ve ok tuşuyla taşıma gözlendi. Konum 250 cm'den 255 cm'ye geçti ve çizimin yüzde konumu buna uydu.
- Yedek oluşturma düğmesi başarı durumuna ulaştı. JSON geri okuma testi fotoğrafı ve konumları korudu.
- Görsel indirme düğmesi işlem sonrası tekrar kullanılabilir; tarayıcı indirme olayını yakalama iki denemede zaman aşımına uğradı. İndirilen PNG dosyasının doğrulandığı iddia edilmiyor.

## Henüz tamamlandı sayılmayanlar

- Gerçek Android/iOS telefonunda dokunma, kamera, mobil klavye ve WebGL ile tam kullanıcı senaryosu.
- Fotoğraf çıktısını gerçek telefonda indirip açma ve görsel eşleşmeyi doğrulama.
- Tüm veritabanı ve dosya deposu için canlı yedekten kurtarma tatbikatı.
- Hesap genelindeki kişisel verileri silme/anonimleştirme ve yasal saklama sürelerini uygulama iş akışı. Başvuru e-postası bulunması otomatik silme değildir.
- iyzico canlı ödeme entegrasyonu: kullanıcı tarafından sonraya bırakıldı; manuel paket talebi akışı mevcut.
- İnternetten kendiliğinden güncellenen malzeme fiyatı bağlantısı. Mevcut kaynak/tarih içeren fiyat gözlemleri altyapısı, anlık piyasa akışı değildir.
- Hukuki uygunluk onayı, veri sorumlusunun tam yasal kimliği, saklama ve aktarım düzenlemeleri. Yasal sayfaların içerik testi hukuk onayı değildir.

Bu sınırlar giderilmeden tüm halka açık ticari hizmetin hazır olduğu veya yüzde yüz güvenli olduğu beyan edilmez. Mevcut özel erişim korunur.
