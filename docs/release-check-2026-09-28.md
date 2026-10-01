# Furnecto kontrol kaydı — 28 Eylül 2026

Bu kayıt yalnız mevcut kaynak ve bu turdaki test sonuçlarını kapsar.

## Düzeltilen sorun

Dolap editörünün raf/çekmece çakışma kontrolleri maliyet API'sinde uygulanmıyordu. Kontroller ortak üretim modeline taşındı. Raf konumları artık maliyet isteğine ekleniyor. Üst üste raflar, raf/çekmece ve çekmece/çekmece çakışması, üst paneli aşma, geçersiz raf konumu ve çekmece kutusunun düşey aralığa sığmaması maliyet API'sinde 422 ile engelleniyor. Editör aynı hataları kullanarak kesim dışa aktarımını durduruyor.

## Doğrulananlar

- TypeScript, lint ve üretim derlemesi başarılı.
- 57 otomatik test başarılı, 0 başarısız.
- Yeni maliyet API testi: çakışan raf reddedildi; raf güvenli konuma taşınınca istek kabul edildi; üst üste raflar, yüksek çekmece kutusu ve üst paneli aşan çekmece reddedildi.
- Test seti ayrıca iki yönetici hesabının erişimini, normal kullanıcının reddedilmesini, proje kaydet/aç revizyon ve sahiplik kontrollerini, çekmece kesim ölçülerini, arkalık ve kapak paylarını ve plaka yerleşimini kapsar. Bu testler canlı kullanıcı oturumu testi değildir.

## Doğrulanmayanlar

- Tarayıcı önizlemesinde HTML açıldı fakat `virtual:vinext-app-browser-entry` dinamik modülü yüklenemedi. Bu nedenle buton tıklamasının işlem yaptığı, 3D render üretildiği veya PNG indirildiği doğrulanmadı. Bu önizleme sonucu canlı sitedeki aynı hatayı kanıtlamaz.
- Gerçek Android/iOS cihazında render, dokunma ve indirilmiş PNG açma testi tamamlanmadı.
- Canlı veritabanı/depo yedeğinden geri dönüş testi yapılmadı.
- Önceki kayıtlardaki ödeme, hukuki onay ve tüm dillerin uçtan uca doğrulanması açık konular olmaya devam eder.

Sonuç: Belirli üretim doğrulama hatası düzeltildi; tüm ürünün yüzde yüz çalıştığı beyan edilmez. Mevcut sınırlı erişim korunur.
