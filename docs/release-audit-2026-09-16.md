# Yayın denetimi — 16 Eylül 2026

## Doğrulanan düzeltmeler
- Tasarım ölçüleri ve açıklaması ayrıntılı iş ilanına ve giriş dönüş adresine aktarılır.
- İş bildirimleri doğru sekmeyi, abonelik bildirimleri üyeliği açar. Başarısız okundu işlemi başarı gibi gösterilmez.
- İş fotoğrafları ilan sahibi, atanmış usta veya ilgili meslekte aktif/onaylı ustayla sınırlıdır.
- Dil tercihi tek ortak durumdan yönetilir; birden çok seçici kayıtlı dili sıfırlamaz. Depolama hatası ekranı kırmaz.
- Başlangıç ve hazır mutfak yerleşiminde üst dolap boy dolabıyla çakışmaz. Yeni/çoğaltılan modül için köşe dahil boş alan aranır.
- WebGL olmadan görsel indirme sessizce başarısız olmaz: açıkça etiketlenmiş ölçülü 2D ön görünüş verir.
- Tekrarlanan React anahtarı, kontrollü sayı alanlarının gecikmeli güncellenmesi, mağaza bağlantı hatasında kilitlenen gönderme ve eski fiyat isteği yanıtı düzeltildi.
- Cloudflare türleri tarayıcı türlerinden ayrıldı. Genel lint kapatma kaldırıldı; yalnız tarayıcı verisini ilk yüklemede alan belirli satırlar gerekçeli istisnadır.

## Kontroller ve kapsam
- 27 otomatik test: üretim parçaları, plaka optimizasyonu, fiyat, proje kayıtları, üyelik, ilan/teklif/sözleşme/değerlendirme/bildirim ve HTTP güvenliği.
- Ek regresyonlar: boy dolabı üstündeki çakışma, duvar köşesi, sığmayan modül ve ilgisiz müşterinin iş fotoğrafına erişememesi.
- TypeScript kontrolü ve üretim derlemesi geçti. Uygulama lint: 0 hata; görsel optimizasyonu, kullanılmayan değişkenler ve effect bağımlılıkları hakkında 22 uyarı.
- Tarayıcı: dil yenilemede korunuyor; Arapça sağdan sola; hazır mutfakta indirme etkin; tasarım verisi teklif bağlantısında mevcut; WebGL olmayan durumda indirme yolu çalışıyor.

## Açık doğrulama sınırları
- Bu tarayıcı WebGL desteklemiyor. Gerçek Android/iOS kamera izni, dokunarak sürükleme, 3D kare hızı ve fotogerçekçi çıktı doğrulanmış değildir.
- Çeviri sözlüğü tüm yeni pazaryeri cümlelerini kapsamıyor; dil seçimi düzeltmesi tam içerik yerelleştirmesi değildir.
- Ödeme, mevcut yönetici onaylı üyelik talebidir; kart tahsilat entegrasyonu değildir.
- Tüm kullanıcıların canlı verileriyle işlem yapılmadı. Otomatik senaryolar izole test veritabanındadır.
- Site erişimi yalnız mevcut sahibinde korunur. Bu çalışma hatasızlık veya genel kullanıma yüzde yüz hazır olma garantisi değildir.
