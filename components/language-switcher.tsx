"use client";import {useSyncExternalStore} from "react";import {Globe2} from "lucide-react";
type Lang="tr"|"en"|"de"|"ar";type Row={en:string;de:string;ar:string};
const d:Record<string,Row>={
"Ana sayfa":{en:"Home",de:"Startseite",ar:"الرئيسية"},"Mağaza":{en:"Store",de:"Shop",ar:"المتجر"},"Duvarında Gör":{en:"View on Your Wall",de:"An deiner Wand",ar:"شاهد على جدارك"},"Kendin Tasarla":{en:"Design It Yourself",de:"Selbst gestalten",ar:"صمم بنفسك"},"Furnecto Yönetim":{en:"Furnecto Admin",de:"Furnecto-Verwaltung",ar:"إدارة فورنيكتو"},"Usta Paneli":{en:"Professional Panel",de:"Handwerkerbereich",ar:"لوحة الحرفي"},"Üyelik":{en:"Membership",de:"Mitgliedschaft",ar:"العضوية"},
"Furnecto Duvar Stüdyosu":{en:"Furnecto Wall Studio",de:"Furnecto Wandstudio",ar:"استوديو فورنيكتو للجدران"},"Otomatik kaydedildi":{en:"Saved automatically",de:"Automatisch gespeichert",ar:"تم الحفظ تلقائياً"},"Kapakları aç":{en:"Open doors",de:"Türen öffnen",ar:"فتح الأبواب"},"Kapakları kapat":{en:"Close doors",de:"Türen schließen",ar:"إغلاق الأبواب"},"Hazır yerleşim:":{en:"Ready layouts:",de:"Fertige Layouts:",ar:"تخطيطات جاهزة:"},"Kitapçı duvarı":{en:"Bookstore wall",de:"Buchladenwand",ar:"جدار مكتبة"},"Mutfak düz hat":{en:"Straight kitchen",de:"Einzeilige Küche",ar:"مطبخ خطي"},"Gardırop duvarı":{en:"Wardrobe wall",de:"Kleiderschrankwand",ar:"جدار خزائن"},"Boş duvar":{en:"Empty wall",de:"Leere Wand",ar:"جدار فارغ"},
"Duvarını hazırla":{en:"Prepare your wall",de:"Wand vorbereiten",ar:"جهّز جدارك"},"Ölçüyü gir veya fotoğraf yükle":{en:"Enter dimensions or upload a photo",de:"Maße eingeben oder Foto hochladen",ar:"أدخل القياسات أو ارفع صورة"},"Duvar eni":{en:"Wall width",de:"Wandbreite",ar:"عرض الجدار"},"Duvar boyu":{en:"Wall height",de:"Wandhöhe",ar:"ارتفاع الجدار"},"Duvar fotoğrafını yükle":{en:"Upload wall photo",de:"Wandfoto hochladen",ar:"ارفع صورة الجدار"},"Fotoğrafı değiştir":{en:"Change photo",de:"Foto ändern",ar:"تغيير الصورة"},"Fotoğrafı kaldır":{en:"Remove photo",de:"Foto entfernen",ar:"حذف الصورة"},"Fotoğraf yükle":{en:"Upload photo",de:"Foto hochladen",ar:"رفع صورة"},"Mobilya ekle":{en:"Add furniture",de:"Möbel hinzufügen",ar:"أضف أثاثاً"},"Alt dolap":{en:"Base cabinet",de:"Unterschrank",ar:"خزانة سفلية"},"Üst dolap":{en:"Wall cabinet",de:"Hängeschrank",ar:"خزانة علوية"},"Boy dolap":{en:"Tall cabinet",de:"Hochschrank",ar:"خزانة طويلة"},"Açık raf":{en:"Open shelf",de:"Offenes Regal",ar:"رف مفتوح"},"Gardırop":{en:"Wardrobe",de:"Kleiderschrank",ar:"خزانة ملابس"},"Kitaplık":{en:"Bookcase",de:"Bücherregal",ar:"مكتبة"},"Dolap":{en:"Cabinet",de:"Schrank",ar:"خزانة"},
"Seçili parçayı ayarla":{en:"Adjust selected item",de:"Ausgewähltes Teil anpassen",ar:"ضبط القطعة المحددة"},"Seçili modül":{en:"Selected module",de:"Ausgewähltes Modul",ar:"الوحدة المحددة"},"Modül adı":{en:"Module name",de:"Modulname",ar:"اسم الوحدة"},"En":{en:"Width",de:"Breite",ar:"العرض"},"Boy":{en:"Height",de:"Höhe",ar:"الارتفاع"},"Derinlik":{en:"Depth",de:"Tiefe",ar:"العمق"},"Kapak":{en:"Door",de:"Tür",ar:"باب"},"Raf":{en:"Shelf",de:"Boden",ar:"رف"},"Renk ve yüzey":{en:"Color and finish",de:"Farbe und Oberfläche",ar:"اللون والتشطيب"},"Yerleşim":{en:"Placement",de:"Platzierung",ar:"الموضع"},"Aynısını yanına ekle":{en:"Duplicate beside it",de:"Daneben duplizieren",ar:"نسخ بجانبه"},"Modülü kaldır":{en:"Remove module",de:"Modul entfernen",ar:"حذف الوحدة"},"Proje raporu":{en:"Project report",de:"Projektbericht",ar:"تقرير المشروع"},"Fiyat teklifi al":{en:"Request a quote",de:"Angebot anfordern",ar:"طلب عرض سعر"},
"Kamera ayarı":{en:"Camera settings",de:"Kameraeinstellungen",ar:"إعدادات الكاميرا"},"Fotoğrafa uydur":{en:"Fit to photo",de:"An Foto anpassen",ar:"مطابقة الصورة"},"Sağ / sol":{en:"Left / right",de:"Links / rechts",ar:"يمين / يسار"},"Yukarı / aşağı":{en:"Up / down",de:"Hoch / runter",ar:"أعلى / أسفل"},"Eğim":{en:"Tilt",de:"Neigung",ar:"الميل"},"Perspektif":{en:"Perspective",de:"Perspektive",ar:"المنظور"},"Yükseklik":{en:"Height",de:"Höhe",ar:"الارتفاع"},"Yakınlık":{en:"Zoom",de:"Zoom",ar:"التقريب"},"Işık":{en:"Light",de:"Licht",ar:"الإضاءة"},
"Usta işleri":{en:"Professional work",de:"Handwerkerarbeiten",ar:"أعمال الحرفيين"},"İş ilanları":{en:"Job listings",de:"Aufträge",ar:"طلبات العمل"},"Topluluk":{en:"Community",de:"Community",ar:"المجتمع"},"Mesajlar":{en:"Messages",de:"Nachrichten",ar:"الرسائل"},"Yeni proje oluştur":{en:"Create new project",de:"Neues Projekt",ar:"إنشاء مشروع جديد"},"Projelerim":{en:"My projects",de:"Meine Projekte",ar:"مشاريعي"},"Gelen teklifler":{en:"Received quotes",de:"Erhaltene Angebote",ar:"العروض المستلمة"},"Çalışma yayınla":{en:"Publish work",de:"Arbeit veröffentlichen",ar:"نشر عمل"},"Mesaj gönder":{en:"Send message",de:"Nachricht senden",ar:"إرسال رسالة"},"Teklif ver":{en:"Send quote",de:"Angebot abgeben",ar:"تقديم عرض"},"Yayınla":{en:"Publish",de:"Veröffentlichen",ar:"نشر"},"Gönder":{en:"Send",de:"Senden",ar:"إرسال"}
};
Object.assign(d,{
"Bir dikey göz":{en:"One vertical compartment",de:"Ein senkrechtes Fach",ar:"خانة عمودية واحدة"},"Orta dikmeli":{en:"With center divider",de:"Mit Mittelwand",ar:"مع فاصل وسطي"},"8° eğimli":{en:"8° inclined",de:"8° geneigt",ar:"مائل 8°"},"12° eğimli":{en:"12° inclined",de:"12° geneigt",ar:"مائل 12°"},"15° eğimli":{en:"15° inclined",de:"15° geneigt",ar:"مائل 15°"},"20° eğimli":{en:"20° inclined",de:"20° geneigt",ar:"مائل 20°"},"Arkalık açıkken her göz için ayrı 18 mm parça kesim listesine eklenir.":{en:"When backs are enabled, a separate 18 mm panel is added for every compartment.",de:"Bei aktivierter Rückwand wird für jedes Fach eine eigene 18-mm-Platte ergänzt.",ar:"عند تفعيل الظهر تُضاف قطعة 18 مم مستقلة لكل خانة."},"Plaka 210 × 280 cm; 1 cm kenar temizleme ve 4 mm testere payı kullanılır. Eğimli rafın kesim ölçüsü değişmez, montaj açısı listede belirtilir.":{en:"The 210 × 280 cm sheet uses 1 cm edge trim and a 4 mm saw kerf. Inclined shelf cutting size stays unchanged; its assembly angle is listed.",de:"Für die Platte 210 × 280 cm gelten 1 cm Randbeschnitt und 4 mm Schnittfuge. Das Zuschnittmaß geneigter Böden bleibt gleich; der Montagewinkel wird angegeben.",ar:"يستخدم لوح 210 × 280 سم تشذيب حافة 1 سم وسماحية منشار 4 مم. لا يتغير مقاس قص الرف المائل وتُذكر زاوية تركيبه."},
"Mağaza rafı atölyesi":{en:"Store shelving workshop",de:"Ladenregal-Werkstatt",ar:"ورشة رفوف المتاجر"},"Dolap Atölyesine Geç":{en:"Open Cabinet Workshop",de:"Zur Schrankwerkstatt",ar:"افتح ورشة الخزائن"},"Gövde ve ölçüler":{en:"Body and dimensions",de:"Korpus und Maße",ar:"الهيكل والقياسات"},"Fotoğraftaki gibi göz göz arkalıklı.":{en:"Individual back panels for every compartment.",de:"Einzelne Rückwand für jedes Fach.",ar:"ظهر مستقل لكل خانة."},"Tek bölmeli":{en:"Single section",de:"Ein Fach",ar:"قسم واحد"},"Çift bölmeli":{en:"Double section",de:"Zwei Fächer",ar:"قسمان"},"Genişlik":{en:"Width",de:"Breite",ar:"العرض"},"Kalınlık":{en:"Thickness",de:"Stärke",ar:"السماكة"},"Baza yüksekliği":{en:"Plinth height",de:"Sockelhöhe",ar:"ارتفاع القاعدة"},"18 mm göz arkalığı":{en:"18 mm compartment backs",de:"18-mm-Fachrückwände",ar:"ظهر خانات 18 مم"},"Ön baza ekle":{en:"Add front plinth",de:"Frontsockel hinzufügen",ar:"إضافة قاعدة أمامية"},"Net göz genişliği":{en:"Clear compartment width",de:"Lichte Fachbreite",ar:"العرض الصافي للخانة"},"Kullanılan yükseklik":{en:"Used height",de:"Genutzte Höhe",ar:"الارتفاع المستخدم"},"Kalan üst boşluk":{en:"Remaining top space",de:"Restlicher Freiraum oben",ar:"المساحة العلوية المتبقية"},
"3D görünüm":{en:"3D view",de:"3D-Ansicht",ar:"عرض ثلاثي الأبعاد"},"Dükkâna yerleştir":{en:"Place in room",de:"Im Raum platzieren",ar:"وضعه في المكان"},"Kesim listesi":{en:"Cut list",de:"Zuschnittliste",ar:"قائمة القص"},"Plaka yerleşimi":{en:"Sheet layout",de:"Plattenbelegung",ar:"توزيع الألواح"},"Renk":{en:"Color",de:"Farbe",ar:"اللون"},"Dış ölçü":{en:"Overall size",de:"Außenmaß",ar:"المقاس الخارجي"},"18 mm plaka":{en:"18 mm sheets",de:"18-mm-Platten",ar:"ألواح 18 مم"},"Tahmini fire":{en:"Estimated waste",de:"Geschätzter Verschnitt",ar:"الهدر التقديري"},"Listeyi indir":{en:"Download list",de:"Liste herunterladen",ar:"تنزيل القائمة"},"Rafları tek tek ayarla":{en:"Adjust each shelf",de:"Jeden Boden einstellen",ar:"ضبط كل رف"},"Boşluk ve eğim her raf için ayrıdır.":{en:"Spacing and angle are set separately for every shelf.",de:"Abstand und Neigung werden je Boden eingestellt.",ar:"يتم ضبط المسافة والميل لكل رف."},"Altındaki boşluk":{en:"Space below",de:"Abstand darunter",ar:"المسافة أسفله"},"Raf duruşu":{en:"Shelf angle",de:"Bodenneigung",ar:"ميل الرف"},"Düz":{en:"Level",de:"Gerade",ar:"مستقيم"},"Yeni raf ekle":{en:"Add shelf",de:"Boden hinzufügen",ar:"إضافة رف"},"Parmağınla döndür":{en:"Drag to rotate",de:"Zum Drehen ziehen",ar:"اسحب للتدوير"},
"Fotoğrafını yükle, fikrini şekillendir, teklifleri karşılaştır.":{en:"Upload your photo, shape your idea and compare quotes.",de:"Foto hochladen, Idee gestalten und Angebote vergleichen.",ar:"ارفع صورتك وشكّل فكرتك وقارن العروض."},"Mekân fotoğrafı":{en:"Room photo",de:"Raumfoto",ar:"صورة المكان"},"Tasarım fikri":{en:"Design idea",de:"Designidee",ar:"فكرة التصميم"},"Teklifler":{en:"Quotes",de:"Angebote",ar:"العروض"},"Anlaşma":{en:"Agreement",de:"Vereinbarung",ar:"الاتفاق"},"Duvarı ve ölçüyü ekle":{en:"Add wall and dimensions",de:"Wand und Maße hinzufügen",ar:"أضف الجدار والقياسات"},"Açık ya da özel fiyat al":{en:"Receive public or private quotes",de:"Öffentliche oder private Angebote erhalten",ar:"احصل على عروض عامة أو خاصة"},"Ustayla özel konuş":{en:"Chat privately with the professional",de:"Privat mit dem Handwerker chatten",ar:"تحدث مع الحرفي بشكل خاص"},"Projenin adı":{en:"Project name",de:"Projektname",ar:"اسم المشروع"},"Şehir":{en:"City",de:"Stadt",ar:"المدينة"},"İhtiyacını anlat":{en:"Describe what you need",de:"Bedarf beschreiben",ar:"اشرح احتياجك"},"Bütün ustalar":{en:"All professionals",de:"Alle Handwerker",ar:"جميع الحرفيين"},"Seçtiğim usta":{en:"Selected professional",de:"Ausgewählter Handwerker",ar:"الحرفي المختار"},"Projeyi kaydet ve teklif al":{en:"Save project and receive quotes",de:"Projekt speichern und Angebote erhalten",ar:"احفظ المشروع واحصل على عروض"},
"İşi göster. Güveni kazan. Doğru insanla çalış.":{en:"Show your work. Build trust. Work with the right people.",de:"Arbeit zeigen. Vertrauen gewinnen. Passende Kunden finden.",ar:"اعرض عملك واكسب الثقة واعمل مع الشخص المناسب."},"Usta vitrini, gerçek işlere bağlı değerlendirme ve güvenli platform içi mesajlaşma.":{en:"Professional portfolios, verified job reviews and secure in-platform messaging.",de:"Handwerker-Portfolios, verifizierte Bewertungen und sichere Nachrichten.",ar:"معرض أعمال وتقييمات موثقة ومراسلة آمنة داخل المنصة."},"Ustaların son işleri":{en:"Latest professional work",de:"Neueste Handwerkerarbeiten",ar:"أحدث أعمال الحرفيين"},"Usta rehberi":{en:"Professional directory",de:"Handwerkerverzeichnis",ar:"دليل الحرفيين"},"Açık işler":{en:"Open jobs",de:"Offene Aufträge",ar:"الأعمال المفتوحة"},"Yeni iş talebi":{en:"New job request",de:"Neue Anfrage",ar:"طلب عمل جديد"},"Topluluk ilkeleri":{en:"Community guidelines",de:"Community-Regeln",ar:"إرشادات المجتمع"},"Bir konuşma seç":{en:"Select a conversation",de:"Unterhaltung auswählen",ar:"اختر محادثة"},
"Hazır modeller, sana özel ölçüler":{en:"Ready models, made to your dimensions",de:"Fertige Modelle nach deinen Maßen",ar:"نماذج جاهزة بمقاساتك"},"Hazır ürünler":{en:"Ready products",de:"Fertige Produkte",ar:"منتجات جاهزة"},"Modelini seç":{en:"Choose your model",de:"Modell auswählen",ar:"اختر نموذجك"},"Başlangıç fiyatı":{en:"Starting price",de:"Startpreis",ar:"السعر الابتدائي"},"Duvarında dene":{en:"Try on your wall",de:"An deiner Wand testen",ar:"جرّبه على جدارك"},"Bu tasarımı fiyatlandır":{en:"Price this design",de:"Design berechnen",ar:"تسعير هذا التصميم"},"Kurulum şablonu":{en:"Installation template",de:"Montagevorlage",ar:"قالب التركيب"},"PDF / Yazdır":{en:"PDF / Print",de:"PDF / Drucken",ar:"PDF / طباعة"}
});
Object.assign(d,{
"Bağımsız Kesim Atölyesi":{en:"Independent Cutting Workshop",de:"Unabhängige Zuschnittwerkstatt",ar:"ورشة قص مستقلة"},"Furnecto’ya dön":{en:"Back to Furnecto",de:"Zurück zu Furnecto",ar:"العودة إلى Furnecto"},"Parçaları gir":{en:"Enter parts",de:"Teile eingeben",ar:"أدخل القطع"},"Dolap veya raf seçmeden doğrudan kesim hesabı yap.":{en:"Calculate cutting directly without choosing a cabinet or shelf.",de:"Zuschnitt direkt berechnen, ohne Schrank oder Regal auszuwählen.",ar:"احسب القص مباشرة دون اختيار خزانة أو رف."},"Testere payı":{en:"Saw kerf",de:"Schnittfuge",ar:"سماحية المنشار"},"Kenar temizleme":{en:"Edge trim",de:"Randbeschnitt",ar:"تشذيب الحواف"},"Adet":{en:"Qty",de:"Anzahl",ar:"العدد"},"Damar":{en:"Grain",de:"Maserung",ar:"اتجاه العروق"},"Parça ekle":{en:"Add part",de:"Teil hinzufügen",ar:"إضافة قطعة"},"Gereken plaka":{en:"Sheets required",de:"Benötigte Platten",ar:"الألواح المطلوبة"},"Net parça alanı":{en:"Net part area",de:"Netto-Teilefläche",ar:"مساحة القطع الصافية"},"Gerçek yerleşim firesi":{en:"Actual layout waste",de:"Tatsächlicher Verschnitt",ar:"هدر التوزيع الفعلي"},"CSV indir":{en:"Download CSV",de:"CSV herunterladen",ar:"تنزيل CSV"},
"Furnecto Dolap Atölyesi":{en:"Furnecto Cabinet Workshop",de:"Furnecto Schrankwerkstatt",ar:"ورشة خزائن Furnecto"},"Tüm dolap türleri tek ekranda":{en:"All cabinet types on one screen",de:"Alle Schranktypen auf einem Bildschirm",ar:"كل أنواع الخزائن في شاشة واحدة"},"Raf atölyesine dön":{en:"Back to shelf workshop",de:"Zur Regalwerkstatt",ar:"العودة إلى ورشة الرفوف"},"Çekmece rayı ve maliyeti":{en:"Drawer runner and cost",de:"Schubladenführung und Kosten",ar:"سكة الدرج والتكلفة"},"Ray seçimi":{en:"Runner selection",de:"Führung wählen",ar:"اختيار السكة"},"Beyaz standart ray":{en:"Standard white runner",de:"Weiße Standardführung",ar:"سكة بيضاء قياسية"},"Teleskopik bilyalı ray":{en:"Telescopic ball-bearing runner",de:"Teleskop-Kugelführung",ar:"سكة تلسكوبية كروية"},"Samet frenli gizli ray":{en:"Samet soft-close concealed runner",de:"Samet Soft-Close-Unterflurführung",ar:"سكة Samet مخفية هادئة"},"Blum frenli gizli ray":{en:"Blum soft-close concealed runner",de:"Blum Soft-Close-Unterflurführung",ar:"سكة Blum مخفية هادئة"},"Özel / başka marka":{en:"Custom / other brand",de:"Andere Marke",ar:"خاص / علامة أخرى"},"Her yanda ray boşluğu":{en:"Runner clearance per side",de:"Führungsspiel je Seite",ar:"خلوص السكة لكل جانب"},"Ray uzunluğu":{en:"Runner length",de:"Führungslänge",ar:"طول السكة"},"Takım alış maliyeti":{en:"Set purchase cost",de:"Einkaufspreis je Satz",ar:"تكلفة شراء الطقم"},"Sürgülü kapak ray sistemi":{en:"Sliding door track system",de:"Schiebetür-Schienensystem",ar:"نظام سكة الأبواب المنزلقة"},"Ray tipi":{en:"Track type",de:"Schienentyp",ar:"نوع السكة"},"Alt taşıyıcılı çift ray":{en:"Bottom-running double track",de:"Unten laufende Doppelschiene",ar:"سكة مزدوجة سفلية"},"Alüminyum çerçeveli ray":{en:"Aluminium-frame track",de:"Aluminium-Rahmenschiene",ar:"سكة بإطار ألمنيوم"},"Üstten askılı ray":{en:"Top-hung track",de:"Oben hängende Schiene",ar:"سكة معلقة علوية"},"Toplam ray boşluğu":{en:"Total track clearance",de:"Gesamter Schienenabzug",ar:"إجمالي خلوص السكة"},"Kapak bindirmesi":{en:"Door overlap",de:"Türüberlappung",ar:"تراكب الباب"},"Ray adedi":{en:"Track count",de:"Schienenanzahl",ar:"عدد السكك"},"Hesaplanan kapak":{en:"Calculated door",de:"Berechnete Tür",ar:"الباب المحسوب"},"1. Dolap türü":{en:"1. Cabinet type",de:"1. Schranktyp",ar:"1. نوع الخزانة"},"2. Dış ölçüler":{en:"2. Overall dimensions",de:"2. Außenmaße",ar:"2. المقاسات الخارجية"},"3. Kapak sistemi":{en:"3. Door system",de:"3. Türsystem",ar:"3. نظام الأبواب"},"4. İç düzen":{en:"4. Interior layout",de:"4. Innenaufteilung",ar:"4. التقسيم الداخلي"},"Mağaza dolabı":{en:"Store cabinet",de:"Ladenschrank",ar:"خزانة متجر"},"Mutfak alt dolabı":{en:"Kitchen base cabinet",de:"Küchenunterschrank",ar:"خزانة مطبخ سفلية"},"Mutfak üst dolabı":{en:"Kitchen wall cabinet",de:"Küchenhängeschrank",ar:"خزانة مطبخ علوية"},"Menteşeli kapak":{en:"Hinged door",de:"Drehtür",ar:"باب مفصلي"},"Sürgülü kapak":{en:"Sliding door",de:"Schiebetür",ar:"باب منزلق"},"Cam kapak":{en:"Glass door",de:"Glastür",ar:"باب زجاجي"},"Kapaksız":{en:"Open front",de:"Offen",ar:"بدون أبواب"},"Kapak adedi":{en:"Door count",de:"Türanzahl",ar:"عدد الأبواب"},"Cam tonu":{en:"Glass tint",de:"Glastönung",ar:"لون الزجاج"},"Her bölümde raf":{en:"Shelves per section",de:"Böden je Fach",ar:"الرفوف لكل قسم"},"Dikey bölme":{en:"Vertical divider",de:"Trennwand",ar:"فاصل عمودي"},"Çekmece":{en:"Drawer",de:"Schublade",ar:"درج"},"Askılık borusu ekle":{en:"Add hanging rail",de:"Kleiderstange hinzufügen",ar:"إضافة قضيب تعليق"},"Net bölüm eni":{en:"Clear section width",de:"Lichte Fachbreite",ar:"العرض الصافي للقسم"},"Toplam parça":{en:"Total parts",de:"Teile gesamt",ar:"إجمالي القطع"},"Ray maliyeti":{en:"Runner cost",de:"Führungskosten",ar:"تكلفة السكك"},"Kesim listesini indir":{en:"Download cut list",de:"Zuschnittliste herunterladen",ar:"تنزيل قائمة القص"},"Renk seçenekleri":{en:"Color options",de:"Farboptionen",ar:"خيارات الألوان"},
"Atölye":{en:"Workshop",de:"Werkstatt",ar:"الورشة"},"Ölçünü seç, fiyatını anında gör":{en:"Choose your size and see the price instantly",de:"Maße wählen und Preis sofort sehen",ar:"اختر مقاسك وشاهد السعر فوراً"},"Duvarına göre üretildi.":{en:"Made for your wall.",de:"Für deine Wand gefertigt.",ar:"صُنع ليلائم جدارك."},"Senin için.":{en:"For you.",de:"Für dich.",ar:"من أجلك."},"Özel ölçü":{en:"Custom size",de:"Sondermaß",ar:"مقاس خاص"},"Şeffaf fiyat":{en:"Transparent pricing",de:"Transparenter Preis",ar:"تسعير واضح"},"Doğrudan atölye":{en:"Direct from workshop",de:"Direkt aus der Werkstatt",ar:"مباشرة من الورشة"},"Özel üretim":{en:"Made to order",de:"Maßanfertigung",ar:"تصنيع حسب الطلب"},"En çok beğenilen":{en:"Most liked",de:"Am beliebtesten",ar:"الأكثر إعجاباً"},"Üretime hazır":{en:"Ready for production",de:"Produktionsbereit",ar:"جاهز للإنتاج"},"Beğen":{en:"Like",de:"Gefällt mir",ar:"إعجاب"},"Başlayan fiyat":{en:"Starting price",de:"Ab-Preis",ar:"السعر يبدأ من"},"Ölçünü seç, fiyatı gör":{en:"Choose size, see price",de:"Maße wählen, Preis sehen",ar:"اختر المقاس وشاهد السعر"},"Tahmini satış fiyatı":{en:"Estimated sale price",de:"Geschätzter Verkaufspreis",ar:"سعر البيع التقديري"},"Size ulaşalım":{en:"Let us contact you",de:"Wir kontaktieren dich",ar:"دعنا نتواصل معك"},"Adınız":{en:"Your name",de:"Name",ar:"الاسم"},"Telefon":{en:"Phone",de:"Telefon",ar:"الهاتف"},"Notunuz":{en:"Your note",de:"Notiz",ar:"ملاحظتك"},"Teklif talebini gönder":{en:"Send quote request",de:"Anfrage senden",ar:"إرسال طلب عرض"},"Ürünü düzenle":{en:"Edit product",de:"Produkt bearbeiten",ar:"تعديل المنتج"},
"Kendi mobilyanı tasarla":{en:"Design your own furniture",de:"Eigene Möbel gestalten",ar:"صمم أثاثك بنفسك"},"Usta atölyesi":{en:"Professional workshop",de:"Handwerkerwerkstatt",ar:"ورشة الحرفي"},"İlham al":{en:"Get inspired",de:"Inspiration",ar:"استلهم"},"En çok beğenilen modeller":{en:"Most popular models",de:"Beliebteste Modelle",ar:"النماذج الأكثر إعجاباً"},"Ölçünü ayarla":{en:"Adjust dimensions",de:"Maße einstellen",ar:"ضبط المقاسات"},"Model adı":{en:"Model name",de:"Modellname",ar:"اسم النموذج"},"Raf sayısı":{en:"Shelf count",de:"Bodenanzahl",ar:"عدد الرفوف"},"Bölüm sayısı":{en:"Section count",de:"Fachanzahl",ar:"عدد الأقسام"},"Senin tasarımın":{en:"Your design",de:"Dein Entwurf",ar:"تصميمك"},
"Üye girişi":{en:"Sign in",de:"Anmelden",ar:"تسجيل الدخول"},"Sade üyelik modeli":{en:"Simple membership",de:"Einfaches Mitgliedschaftsmodell",ar:"عضوية بسيطة"},"Ücretsiz":{en:"Free",de:"Kostenlos",ar:"مجاني"},"Ücretsiz üye ol":{en:"Join free",de:"Kostenlos registrieren",ar:"انضم مجاناً"},"İlk 3 ay ücretsiz":{en:"First 3 months free",de:"Erste 3 Monate kostenlos",ar:"أول 3 أشهر مجاناً"},"İşlerden komisyon alınmaz":{en:"No commission on jobs",de:"Keine Auftragsprovision",ar:"لا عمولة على الأعمال"},
"Şablon hazırlanıyor…":{en:"Preparing template…",de:"Vorlage wird vorbereitet…",ar:"جارٍ إعداد القالب…"},"Ürünlere dön":{en:"Back to products",de:"Zurück zu Produkten",ar:"العودة إلى المنتجات"},"Yazdır":{en:"Print",de:"Drucken",ar:"طباعة"},"18 mm gövde parçaları":{en:"18 mm body parts",de:"18-mm-Korpusteile",ar:"قطع الهيكل 18 مم"},"Yan panel":{en:"Side panel",de:"Seitenwand",ar:"لوح جانبي"},"Montaj sırası":{en:"Assembly sequence",de:"Montagereihenfolge",ar:"تسلسل التركيب"},
"Çizime dön":{en:"Back to design",de:"Zurück zum Entwurf",ar:"العودة إلى التصميم"},"Çizimden otomatik oluşturuldu":{en:"Generated automatically from the design",de:"Automatisch aus dem Entwurf erstellt",ar:"أُنشئ تلقائياً من التصميم"},"Rapor ayarları":{en:"Report settings",de:"Berichtseinstellungen",ar:"إعدادات التقرير"},"Proje adı":{en:"Project name",de:"Projektname",ar:"اسم المشروع"},"Müşteri":{en:"Customer",de:"Kunde",ar:"العميل"},"Malzeme":{en:"Material",de:"Material",ar:"الخامة"},"Plaka":{en:"Sheet",de:"Platte",ar:"اللوح"},"Projeyi düzenle":{en:"Edit project",de:"Projekt bearbeiten",ar:"تعديل المشروع"},"Proje ve modül özeti":{en:"Project and module summary",de:"Projekt- und Modulübersicht",ar:"ملخص المشروع والوحدات"},"Ölçülü ön görünüş":{en:"Dimensioned front view",de:"Bemaßte Vorderansicht",ar:"واجهة أمامية بالأبعاد"},"Parça kesim listesi":{en:"Part cut list",de:"Teile-Zuschnittliste",ar:"قائمة قص القطع"},"Plaka, fire ve hırdavat":{en:"Sheets, waste and hardware",de:"Platten, Verschnitt und Beschläge",ar:"الألواح والهدر والإكسسوارات"},"Gerekli plaka":{en:"Required sheets",de:"Benötigte Platten",ar:"الألواح المطلوبة"},"Frenli menteşe":{en:"Soft-close hinge",de:"Dämpfungsscharnier",ar:"مفصلة هادئة"},
"Mağazaya dön":{en:"Back to store",de:"Zurück zum Shop",ar:"العودة إلى المتجر"},"Satış ve fiyat yönetimi":{en:"Sales and pricing management",de:"Verkaufs- und Preisverwaltung",ar:"إدارة المبيعات والأسعار"},"Çıkış":{en:"Sign out",de:"Abmelden",ar:"تسجيل الخروج"},"Yeni talep":{en:"New requests",de:"Neue Anfragen",ar:"طلبات جديدة"},"Satışa dönen":{en:"Converted sales",de:"Gewonnene Verkäufe",ar:"مبيعات مكتملة"},"Satış toplamı":{en:"Sales total",de:"Umsatz gesamt",ar:"إجمالي المبيعات"},"FİYAT MERKEZİ":{en:"PRICING CENTER",de:"PREISZENTRALE",ar:"مركز التسعير"},"Tüm hesapların tek kaynağı":{en:"One source for every calculation",de:"Eine Quelle für alle Berechnungen",ar:"مصدر واحد لكل الحسابات"},"Fiyatları kaydet":{en:"Save prices",de:"Preise speichern",ar:"حفظ الأسعار"},"Hesap sırası":{en:"Calculation order",de:"Berechnungsreihenfolge",ar:"ترتيب الحساب"},"Henüz müşteri talebi yok":{en:"No customer requests yet",de:"Noch keine Kundenanfragen",ar:"لا توجد طلبات عملاء بعد"}
});
Object.assign(d,{"Modül ekle":{en:"Add module",de:"Modul hinzufügen",ar:"إضافة وحدة"},"Modülü düzenle":{en:"Edit module",de:"Modul bearbeiten",ar:"تعديل الوحدة"},"Düzenle":{en:"Edit",de:"Bearbeiten",ar:"تعديل"},"Fotoğraf / ölçü":{en:"Photo / size",de:"Foto / Maße",ar:"صورة / قياس"},"Render al":{en:"Get render",de:"Render speichern",ar:"حفظ الرندر"},"1920p görsel":{en:"1920p image",de:"1920p-Bild",ar:"صورة 1920p"},"1920p sunum görselini indir":{en:"Download 1920p presentation image",de:"1920p-Präsentationsbild laden",ar:"تنزيل صورة عرض 1920p"},"Hazırlanıyor…":{en:"Preparing…",de:"Wird vorbereitet…",ar:"جارٍ التحضير…"},"Paneli kapat":{en:"Close panel",de:"Panel schließen",ar:"إغلاق اللوحة"},"Seçim yok":{en:"No selection",de:"Keine Auswahl",ar:"لا يوجد تحديد"}});
Object.assign(d,{"Hazır dolaptan başla":{en:"Start with a ready cabinet",de:"Mit einem fertigen Schrank starten",ar:"ابدأ بخزانة جاهزة"},"Modeli seç; ölçü, renk ve iç düzeni istediğin gibi değiştir.":{en:"Choose a model, then freely change its size, colour and interior.",de:"Modell wählen und Maße, Farbe und Innenaufteilung frei ändern.",ar:"اختر النموذج ثم غيّر المقاس واللون والتقسيم الداخلي بحرية."},"2 kapak gardırop":{en:"2-door wardrobe",de:"2-türiger Kleiderschrank",ar:"خزانة ببابين"},"4 kapak gardırop":{en:"4-door wardrobe",de:"4-türiger Kleiderschrank",ar:"خزانة بأربعة أبواب"},"Sürgülü gardırop":{en:"Sliding wardrobe",de:"Schwebetürenschrank",ar:"خزانة منزلقة"},"Camlı teşhir dolabı":{en:"Glass display cabinet",de:"Glasvitrine",ar:"خزانة عرض زجاجية"},"Otomatik · en düşük fire":{en:"Automatic · lowest waste",de:"Automatisch · geringster Verschnitt",ar:"تلقائي · أقل هدر"},"Otomatik seçim:":{en:"Automatic choice:",de:"Automatische Wahl:",ar:"الاختيار التلقائي:"},"Hızlı ölçü değiştirme":{en:"Quick size adjustment",de:"Schnelle Maßänderung",ar:"تعديل سريع للمقاس"},"Ölçü değişince 3D, kesim, maliyet ve plaka planı birlikte yenilenir.":{en:"Changing a size updates the 3D view, cuts, cost and sheet plan together.",de:"Maßänderungen aktualisieren 3D, Zuschnitt, Kosten und Plattenplan gemeinsam.",ar:"عند تغيير المقاس تتحدث الرؤية ثلاثية الأبعاد والقص والتكلفة وخطة الألواح معاً."}});
Object.assign(d,{"Sürgü kapak malzemesi":{en:"Sliding door material",de:"Schiebetürmaterial",ar:"مادة الباب المنزلق"},"18 mm levha":{en:"18 mm board",de:"18-mm-Platte",ar:"لوح 18 مم"},"Alüminyum çerçeve + cam":{en:"Aluminium frame + glass",de:"Aluminiumrahmen + Glas",ar:"إطار ألمنيوم + زجاج"},"Alüminyum çerçeve ve cam":{en:"Aluminium frame and glass",de:"Aluminiumrahmen und Glas",ar:"إطار ألمنيوم وزجاج"},"Profil görünen eni":{en:"Visible profile width",de:"Sichtbare Profilbreite",ar:"عرض المقطع الظاهر"},"Profil derinliği":{en:"Profile depth",de:"Profiltiefe",ar:"عمق المقطع"},"Bir kenar cam düşümü":{en:"Glass deduction per edge",de:"Glasabzug je Kante",ar:"خصم الزجاج لكل حافة"},"Cam kalınlığı":{en:"Glass thickness",de:"Glasstärke",ar:"سماكة الزجاج"},"Ekrana sığdır":{en:"Fit to screen",de:"An Bildschirm anpassen",ar:"ملاءمة للشاشة"},"Normal görünüm":{en:"Normal view",de:"Normalansicht",ar:"العرض العادي"},"Cam ve alüminyum":{en:"Glass and aluminium",de:"Glas und Aluminium",ar:"الزجاج والألمنيوم"},"Kapak camı / m²":{en:"Door glass / m²",de:"Türglas / m²",ar:"زجاج الباب / م²"},"Alüminyum kapak profili / metre":{en:"Aluminium door profile / metre",de:"Aluminium-Türprofil / Meter",ar:"مقطع باب ألمنيوم / متر"}});
Object.assign(d,{"Tek açılım beyaz ray · toplam 2,5 cm":{en:"Single-extension white runner · 2.5 cm total",de:"Einfachauszug weiß · 2,5 cm gesamt",ar:"سكة بيضاء أحادية · 2.5 سم إجمالي"},"Samet frenli gizli ray · toplam 1 cm":{en:"Samet soft-close concealed runner · 1 cm total",de:"Samet Soft-Close Unterflur · 1 cm gesamt",ar:"سكة Samet مخفية هادئة · 1 سم إجمالي"},"Toplam ray payı":{en:"Total runner allowance",de:"Gesamtes Führungsspiel",ar:"إجمالي سماحية السكة"},"Çekmece yan yüksekliği":{en:"Drawer side height",de:"Schubladenseitenhöhe",ar:"ارتفاع جانب الدرج"},"Yan / iç kayıt farkı":{en:"Side / inner rail difference",de:"Differenz Seite / Innenstück",ar:"فرق الجانب / القطعة الداخلية"},"Dolap iç açıklığı":{en:"Cabinet clear opening",de:"Schrank-Innenlichte",ar:"فتحة الخزانة الداخلية"},"Çekmece dış kasa eni":{en:"Drawer box outer width",de:"Schubladen-Außenbreite",ar:"العرض الخارجي لصندوق الدرج"},"İç ön / arka kayıt kesimi":{en:"Inner front / back rail cut",de:"Zuschnitt Innenfront / Rückstück",ar:"قص القطعة الداخلية الأمامية / الخلفية"},"Yan / iç kayıt yüksekliği":{en:"Side / inner rail height",de:"Höhe Seite / Innenstück",ar:"ارتفاع الجانب / القطعة الداخلية"},"Dış klapa eni":{en:"External drawer-front width",de:"Breite der äußeren Schubladenfront",ar:"عرض واجهة الدرج الخارجية"},"Kapak hizası · bölümü örter":{en:"Door aligned · covers section",de:"Türbündig · deckt das Fach",ar:"محاذاة الباب · تغطي القسم"},"İç açıklığa göre":{en:"By clear opening",de:"Nach Innenlichte",ar:"حسب الفتحة الداخلية"},"Özel ölçü sor":{en:"Enter custom size",de:"Sondermaß eingeben",ar:"إدخال مقاس خاص"},"Özel klapa eni":{en:"Custom drawer-front width",de:"Sonderbreite der Front",ar:"عرض واجهة مخصص"},"Bir klapa yüksekliği":{en:"Drawer-front height",de:"Höhe einer Front",ar:"ارتفاع واجهة واحدة"}});
Object.assign(d,{"Kapakla aynı ön düzlemde, 3 mm çevre boşluğuyla.":{en:"Flush with the door face, with a 3 mm perimeter gap.",de:"Bündig mit der Türfront, mit 3 mm umlaufender Fuge.",ar:"على مستوى واجهة الباب مع فراغ محيطي 3 مم."}});
Object.assign(d,{
"Tasarım kaydı":{en:"Design storage",de:"Entwurfsspeicher",ar:"حفظ التصميم"},
"Tasarımı kaydet / aç":{en:"Save / open design",de:"Entwurf speichern / öffnen",ar:"حفظ / فتح التصميم"},
"Kaydedilmemiş değişiklik":{en:"Unsaved changes",de:"Ungespeicherte Änderungen",ar:"تغييرات غير محفوظة"},
"Yeni çizim":{en:"New design",de:"Neuer Entwurf",ar:"تصميم جديد"},
"Tasarım adı":{en:"Design name",de:"Entwurfsname",ar:"اسم التصميم"},
"Hesabıma kaydet":{en:"Save to my account",de:"Im Konto speichern",ar:"الحفظ في حسابي"},
"Kopya kaydet":{en:"Save a copy",de:"Kopie speichern",ar:"حفظ نسخة"},
"Tasarımlarım":{en:"My designs",de:"Meine Entwürfe",ar:"تصاميمي"},
"Kayıtlı tasarım aç":{en:"Open saved design",de:"Gespeicherten Entwurf öffnen",ar:"فتح تصميم محفوظ"},
"Kayıt seç":{en:"Choose saved design",de:"Entwurf auswählen",ar:"اختيار تصميم محفوظ"},
"Tasarım seç":{en:"Select design",de:"Entwurf wählen",ar:"اختر تصميماً"},
"Seçileni aç":{en:"Open selected",de:"Auswahl öffnen",ar:"فتح المحدد"},
"Listeyi yenile":{en:"Refresh list",de:"Liste aktualisieren",ar:"تحديث القائمة"},
"Yedeği indir":{en:"Download backup",de:"Sicherung herunterladen",ar:"تنزيل نسخة احتياطية"},
"Yedekten aç":{en:"Open backup",de:"Sicherung öffnen",ar:"فتح نسخة احتياطية"},
"Yedeği aç":{en:"Open backup",de:"Sicherung öffnen",ar:"فتح نسخة احتياطية"},
"Yedeği aç ve çizimi değiştir":{en:"Open backup and replace design",de:"Sicherung öffnen und Entwurf ersetzen",ar:"فتح النسخة واستبدال التصميم"},
"Vazgeç":{en:"Cancel",de:"Abbrechen",ar:"إلغاء"},
"Çizime dön":{en:"Back to design",de:"Zurück zum Entwurf",ar:"العودة إلى التصميم"},
"Kaydetmeden aç":{en:"Open without saving",de:"Ohne Speichern öffnen",ar:"فتح دون حفظ"},
"Kaydedilmemiş değişiklikler var":{en:"There are unsaved changes",de:"Es gibt ungespeicherte Änderungen",ar:"توجد تغييرات غير محفوظة"},
"Kaydedilmemiş değişiklik var.":{en:"There are unsaved changes.",de:"Es gibt ungespeicherte Änderungen.",ar:"توجد تغييرات غير محفوظة."},
"Bu sürüm hesabında kayıtlı.":{en:"This version is saved to your account.",de:"Diese Version ist in deinem Konto gespeichert.",ar:"هذا الإصدار محفوظ في حسابك."},
"Bu çizim henüz hesabına kaydedilmedi.":{en:"This design is not saved to your account yet.",de:"Dieser Entwurf ist noch nicht in deinem Konto gespeichert.",ar:"لم يُحفظ هذا التصميم في حسابك بعد."},
"İşlem sürüyor…":{en:"Working…",de:"Wird verarbeitet…",ar:"جارٍ التنفيذ…"},
"giriş yap":{en:"sign in",de:"anmelden",ar:"تسجيل الدخول"}
});
Object.assign(d,{
"Bir kayıt açmadan önce ekrandaki değişikliklerini kaydet veya kopya kaydet.":{en:"Save your changes or a copy before opening another design.",de:"Speichere deine Änderungen oder eine Kopie, bevor du einen anderen Entwurf öffnest.",ar:"احفظ تغييراتك أو نسخة منها قبل فتح تصميم آخر."},
"Bu dosya ekrandaki tasarımın yerini alır. Kaydedilmemiş değişiklikleriniz varsa önce yedek indirin.":{en:"This file replaces the current design. Download a backup first if you have unsaved changes.",de:"Diese Datei ersetzt den aktuellen Entwurf. Lade bei ungespeicherten Änderungen zuerst eine Sicherung herunter.",ar:"سيحل هذا الملف محل التصميم الحالي. نزّل نسخة احتياطية أولاً إذا كانت لديك تغييرات غير محفوظة."},
"Seçtiğin kaydı açmak ekrandaki değişikliklerin yerini alır.":{en:"Opening this saved design replaces your current changes.",de:"Das Öffnen dieses Entwurfs ersetzt deine aktuellen Änderungen.",ar:"سيؤدي فتح هذا التصميم المحفوظ إلى استبدال تغييراتك الحالية."},
"Hesaba kayıt için":{en:"To save to your account,",de:"Zum Speichern im Konto",ar:"للحفظ في حسابك،"},
"Önce mevcut çalışmanın kesim listesini indirebilirsin.":{en:"You can download the current cut list first.",de:"Du kannst zuerst die aktuelle Zuschnittliste herunterladen.",ar:"يمكنك تنزيل قائمة القص الحالية أولاً."}
});
Object.assign(d,{
  "Furnecto tasarım alanı": {
    "en": "Furnecto design area",
    "de": "Furnecto Entwurfsbereich",
    "ar": "مساحة تصميم Furnecto"
  },
  "Müşteri olarak mobilya ve renk taslağı oluşturabilir, fotoğrafında görebilirsin. Kesin ölçü düzenleme ve render indirme aktif Usta Pro erişimiyle açılır.": {
    "en": "As a customer, you can create a furniture and colour draft and view it in your photo. Editing exact dimensions and downloading renders require active Usta Pro access.",
    "de": "Als Kunde kannst du Möbel und Farben entwerfen und in deinem Foto ansehen. Exakte Maße bearbeiten und Renderbilder herunterladen erfordert einen aktiven Usta-Pro-Zugang.",
    "ar": "بصفتك عميلاً يمكنك إعداد مسودة للأثاث والألوان وعرضها في صورتك. يتطلب تعديل المقاسات الدقيقة وتنزيل الصور المصيّرة وصول Usta Pro فعالاً."
  },
  "Usta Pro erişimini incele": {
    "en": "Explore Usta Pro access",
    "de": "Usta-Pro-Zugang ansehen",
    "ar": "اطّلع على وصول Usta Pro"
  },
  "Renkler ekrana ve gerçek malzemeye göre değişir. Üretimden önce ölçüleri ve malzemeyi yerinde usta ile doğrulayın. Furnecto tasarım ve eşleşmeyi kolaylaştırır; bağımsız ustanın uygulama ve malzeme seçiminden, kanunun izin verdiği ölçüde, sorumlu değildir.": {
    "en": "Colours vary between screens and actual materials. Before production, verify dimensions and materials on site with the professional. Furnecto facilitates design and matching; to the extent permitted by law, it is not responsible for an independent professional’s workmanship or choice of materials.",
    "de": "Farben können je nach Bildschirm und tatsächlichem Material abweichen. Prüfe vor der Fertigung Maße und Materialien vor Ort mit dem Handwerker. Furnecto erleichtert Entwurf und Vermittlung; soweit gesetzlich zulässig, übernimmt Furnecto keine Verantwortung für die Ausführung oder Materialwahl eines unabhängigen Handwerkers.",
    "ar": "تختلف الألوان بين الشاشات والخامات الفعلية. قبل التصنيع تحقّق من المقاسات والخامات في الموقع مع الحرفي. يسهّل Furnecto التصميم والتواصل؛ ولا يتحمّل مسؤولية تنفيذ الحرفي المستقل أو اختياره للخامات بالقدر الذي يسمح به القانون."
  },
  "Koşullar": {
    "en": "Terms",
    "de": "Nutzungsbedingungen",
    "ar": "الشروط"
  },
  "Duvarı hazırla": {
    "en": "Prepare the wall",
    "de": "Wand vorbereiten",
    "ar": "جهّز الجدار"
  },
  "Arka": {
    "en": "Back",
    "de": "Hinten",
    "ar": "الخلف"
  },
  "Sol": {
    "en": "Left",
    "de": "Links",
    "ar": "اليسار"
  },
  "Sağ": {
    "en": "Right",
    "de": "Rechts",
    "ar": "اليمين"
  },
  "Ön": {
    "en": "Front",
    "de": "Vorne",
    "ar": "الأمام"
  },
  "Üst": {
    "en": "Top",
    "de": "Oben",
    "ar": "الأعلى"
  },
  "ÖN": {
    "en": "FRONT",
    "de": "VORNE",
    "ar": "الأمام"
  },
  "ÜST": {
    "en": "TOP",
    "de": "OBEN",
    "ar": "الأعلى"
  },
  "Arka duvar eni": {
    "en": "Back wall width",
    "de": "Breite der Rückwand",
    "ar": "عرض الجدار الخلفي"
  },
  "Sol duvar eni": {
    "en": "Left wall width",
    "de": "Breite der linken Wand",
    "ar": "عرض الجدار الأيسر"
  },
  "Sağ duvar eni": {
    "en": "Right wall width",
    "de": "Breite der rechten Wand",
    "ar": "عرض الجدار الأيمن"
  },
  "Arka duvar": {
    "en": "Back wall",
    "de": "Rückwand",
    "ar": "الجدار الخلفي"
  },
  "Sol duvar": {
    "en": "Left wall",
    "de": "Linke Wand",
    "ar": "الجدار الأيسر"
  },
  "Sağ duvar": {
    "en": "Right wall",
    "de": "Rechte Wand",
    "ar": "الجدار الأيمن"
  },
  "Paneli kapat": {
    "en": "Close panel",
    "de": "Bereich schließen",
    "ar": "إغلاق اللوحة"
  },
  "Modül ekle": {
    "en": "Add module",
    "de": "Modul hinzufügen",
    "ar": "إضافة وحدة"
  },
  "Modülü düzenle": {
    "en": "Edit module",
    "de": "Modul bearbeiten",
    "ar": "تعديل الوحدة"
  },
  "Düzenle": {
    "en": "Edit",
    "de": "Bearbeiten",
    "ar": "تعديل"
  },
  "Duvarda Gör": {
    "en": "View on wall",
    "de": "An der Wand ansehen",
    "ar": "شاهد على الجدار"
  },
  "Görseli indir": {
    "en": "Download image",
    "de": "Bild herunterladen",
    "ar": "تنزيل الصورة"
  },
  "Fotoğraf yükle; ölçü Usta Pro ile açılır": {
    "en": "Upload a photo; dimensions require Usta Pro",
    "de": "Foto hochladen; Maße erfordern Usta Pro",
    "ar": "ارفع صورة؛ تتطلب المقاسات Usta Pro"
  },
  "Dolapları kendi mekânında gör": {
    "en": "View cabinets in your own room",
    "de": "Schränke in deinem Raum ansehen",
    "ar": "شاهد الخزائن في مكانك"
  },
  "Cihaz taslağı kaydedildi": {
    "en": "Draft saved on this device",
    "de": "Entwurf auf diesem Gerät gespeichert",
    "ar": "حُفظت المسودة على هذا الجهاز"
  },
  "Cihaz taslağı kaydediliyor…": {
    "en": "Saving draft on this device…",
    "de": "Entwurf wird auf diesem Gerät gespeichert…",
    "ar": "جارٍ حفظ المسودة على هذا الجهاز…"
  },
  "Çizilecek duvar": {
    "en": "Wall to design",
    "de": "Wand auswählen",
    "ar": "الجدار المراد تصميمه"
  },
  "Görünüş": {
    "en": "View",
    "de": "Ansicht",
    "ar": "العرض"
  },
  "Fotoğraf / ölçü": {
    "en": "Photo / dimensions",
    "de": "Foto / Maße",
    "ar": "صورة / مقاسات"
  },
  "Ölçüler (Usta Pro)": {
    "en": "Dimensions (Usta Pro)",
    "de": "Maße (Usta Pro)",
    "ar": "المقاسات (Usta Pro)"
  },
  "Ölçülü rapor · Usta Pro": {
    "en": "Dimensioned report · Usta Pro",
    "de": "Maßbericht · Usta Pro",
    "ar": "تقرير بالمقاسات · Usta Pro"
  },
  "1920p sunum": {
    "en": "1920p presentation",
    "de": "1920p-Präsentation",
    "ar": "عرض 1920p"
  },
  "Tasarım araçları": {
    "en": "Design tools",
    "de": "Entwurfswerkzeuge",
    "ar": "أدوات التصميم"
  },
  "Temiz müşteri sunumu": {
    "en": "Clean customer presentation",
    "de": "Übersichtliche Kundenpräsentation",
    "ar": "عرض واضح للعميل"
  },
  "Düzenlemeye dön": {
    "en": "Back to editing",
    "de": "Zurück zur Bearbeitung",
    "ar": "العودة إلى التعديل"
  },
  "Sunum": {
    "en": "Presentation",
    "de": "Präsentation",
    "ar": "عرض تقديمي"
  },
  "Geri al": {
    "en": "Undo",
    "de": "Rückgängig",
    "ar": "تراجع"
  },
  "İleri al": {
    "en": "Redo",
    "de": "Wiederholen",
    "ar": "إعادة"
  },
  "Kamerayı aç": {
    "en": "Open camera",
    "de": "Kamera öffnen",
    "ar": "فتح الكاميرا"
  },
  "Önce duvarı çek. Gerçek en ve boy düzenlemesi Usta Pro ile açılır.": {
    "en": "Photograph the wall first. Editing actual width and height requires Usta Pro.",
    "de": "Fotografiere zuerst die Wand. Tatsächliche Breite und Höhe lassen sich mit Usta Pro bearbeiten.",
    "ar": "صوّر الجدار أولاً. يتطلب تعديل العرض والارتفاع الفعليين Usta Pro."
  },
  "Bir modüle dokun, duvara eklensin. Rengini değiştirebilirsin; kesin ölçüler Usta Pro ile açılır.": {
    "en": "Tap a module to add it to the wall. You can change its colour; exact dimensions require Usta Pro.",
    "de": "Tippe auf ein Modul, um es an der Wand hinzuzufügen. Du kannst die Farbe ändern; exakte Maße erfordern Usta Pro.",
    "ar": "اضغط على وحدة لإضافتها إلى الجدار. يمكنك تغيير لونها؛ تتطلب المقاسات الدقيقة Usta Pro."
  },
  "Kullanılan alt duvar": {
    "en": "Used lower wall space",
    "de": "Belegter unterer Wandbereich",
    "ar": "المساحة السفلية المستخدمة"
  },
  "Seç": {
    "en": "Select",
    "de": "Auswählen",
    "ar": "تحديد"
  },
  "Taşı": {
    "en": "Move",
    "de": "Verschieben",
    "ar": "تحريك"
  },
  "Ölçüler": {
    "en": "Dimensions",
    "de": "Maße",
    "ar": "المقاسات"
  },
  "Seçili mobilyayı sürükle ·": {
    "en": "Drag the selected furniture ·",
    "de": "Ausgewähltes Möbelstück ziehen ·",
    "ar": "اسحب الأثاث المحدد ·"
  },
  "5 cm yakalama açık": {
    "en": "5 cm snapping enabled",
    "de": "5-cm-Raster aktiv",
    "ar": "محاذاة كل 5 سم مفعّلة"
  },
  "serbest taşıma": {
    "en": "free movement",
    "de": "frei verschieben",
    "ar": "تحريك حر"
  },
  "Modül": {
    "en": "Module",
    "de": "Modul",
    "ar": "وحدة"
  },
  "Tahmini parça": {
    "en": "Estimated parts",
    "de": "Geschätzte Teile",
    "ar": "القطع المقدّرة"
  },
  "Kalan duvar": {
    "en": "Remaining wall space",
    "de": "Verbleibender Wandbereich",
    "ar": "مساحة الجدار المتبقية"
  },
  "Ölçü, raf, kapak ve çekmece": {
    "en": "Dimensions, shelves, doors and drawers",
    "de": "Maße, Böden, Türen und Schubladen",
    "ar": "المقاسات والرفوف والأبواب والأدراج"
  },
  "Turuncu çerçeveli modül": {
    "en": "Module with orange outline",
    "de": "Modul mit orangefarbener Umrandung",
    "ar": "الوحدة ذات الإطار البرتقالي"
  },
  "Duvar konumu": {
    "en": "Wall position",
    "de": "Wandposition",
    "ar": "الموضع على الجدار"
  },
  "Yerden yükseklik": {
    "en": "Height above floor",
    "de": "Höhe über dem Boden",
    "ar": "الارتفاع عن الأرض"
  },
  "Çekmece görünümü": {
    "en": "Drawer front style",
    "de": "Schubladenfront",
    "ar": "شكل واجهة الدرج"
  },
  "Kapak arkasında iç çekmece": {
    "en": "Internal drawer behind door",
    "de": "Innenschublade hinter der Tür",
    "ar": "درج داخلي خلف الباب"
  },
  "Dışarıdan görünen çekmece": {
    "en": "Visible external drawer",
    "de": "Sichtbare Außenschublade",
    "ar": "درج خارجي ظاهر"
  },
  "Çekmeceler nereye?": {
    "en": "Where should drawers go?",
    "de": "Wo sollen die Schubladen hin?",
    "ar": "أين توضع الأدراج؟"
  },
  "Alta": {
    "en": "Bottom",
    "de": "Unten",
    "ar": "الأسفل"
  },
  "Ortaya": {
    "en": "Middle",
    "de": "Mitte",
    "ar": "الوسط"
  },
  "Üste": {
    "en": "Top",
    "de": "Oben",
    "ar": "الأعلى"
  },
  "Ayak sayısı": {
    "en": "Leg count",
    "de": "Anzahl der Füße",
    "ar": "عدد الأرجل"
  },
  "Ayak yüksekliği": {
    "en": "Leg height",
    "de": "Fußhöhe",
    "ar": "ارتفاع الأرجل"
  },
  "Baza dört panelden oluşur.": {
    "en": "The plinth consists of four panels.",
    "de": "Der Sockel besteht aus vier Platten.",
    "ar": "تتكون القاعدة من أربعة ألواح."
  },
  "3 çekmeceli alt dolap": {
    "en": "Base cabinet with 3 drawers",
    "de": "Unterschrank mit 3 Schubladen",
    "ar": "خزانة سفلية بثلاثة أدراج"
  },
  "4 çekmeceli şifonyer": {
    "en": "Chest with 4 drawers",
    "de": "Kommode mit 4 Schubladen",
    "ar": "خزانة بأربعة أدراج"
  },
  "Alt çekmece + üst kapak": {
    "en": "Bottom drawers + upper doors",
    "de": "Schubladen unten + Türen oben",
    "ar": "أدراج سفلية + أبواب علوية"
  },
  "Üst çekmece + alt kapak": {
    "en": "Top drawers + lower doors",
    "de": "Schubladen oben + Türen unten",
    "ar": "أدراج علوية + أبواب سفلية"
  },
  "Mağaza bankosu": {
    "en": "Store counter",
    "de": "Ladentheke",
    "ar": "كاونتر المتجر"
  },
  "Mağaza + banko": {
    "en": "Store + counter",
    "de": "Laden + Theke",
    "ar": "متجر + كاونتر"
  },
  "← Sola al": {
    "en": "← Move left",
    "de": "← Nach links",
    "ar": "← تحريك لليسار"
  },
  "Sağa al →": {
    "en": "Move right →",
    "de": "Nach rechts →",
    "ar": "تحريك لليمين →"
  },
  "Render indirmek için aktif Usta Pro erişimi gerekir.": {
    "en": "Active Usta Pro access is required to download renders.",
    "de": "Zum Herunterladen von Renderbildern ist ein aktiver Usta-Pro-Zugang erforderlich.",
    "ar": "يتطلب تنزيل الصور المصيّرة وصول Usta Pro فعالاً."
  },
  "Görsel almak için duvar dışındaki veya çakışan modülleri düzelt.": {
    "en": "Correct modules outside the wall or overlapping other modules before exporting an image.",
    "de": "Korrigiere Module außerhalb der Wand oder überlappende Module vor dem Bildexport.",
    "ar": "صحّح الوحدات خارج الجدار أو المتداخلة قبل تصدير الصورة."
  },
  "Hazırlanıyor…": {
    "en": "Preparing…",
    "de": "Wird vorbereitet…",
    "ar": "جارٍ التحضير…"
  },
  "1920p sunum görselini indir": {
    "en": "Download 1920p presentation image",
    "de": "1920p-Präsentationsbild herunterladen",
    "ar": "تنزيل صورة العرض 1920p"
  },
  "Fotoğraftaki yeri ayarla": {
    "en": "Adjust placement in photo",
    "de": "Platzierung im Foto anpassen",
    "ar": "ضبط الموضع في الصورة"
  },
  "Perspektifi ayarla": {
    "en": "Adjust perspective",
    "de": "Perspektive anpassen",
    "ar": "ضبط المنظور"
  },
  "Köşeleri bitir": {
    "en": "Finish corners",
    "de": "Ecken bestätigen",
    "ar": "إنهاء تحديد الزوايا"
  },
  "1–4 noktalarını fotoğraftaki duvarın köşelerine sürükle.": {
    "en": "Drag points 1–4 to the wall corners in your photo.",
    "de": "Ziehe die Punkte 1–4 zu den Wandecken im Foto.",
    "ar": "اسحب النقاط 1–4 إلى زوايا الجدار في صورتك."
  },
  "Sıfırla": {
    "en": "Reset",
    "de": "Zurücksetzen",
    "ar": "إعادة ضبط"
  },
  "Ayarları aç": {
    "en": "Open settings",
    "de": "Einstellungen öffnen",
    "ar": "فتح الإعدادات"
  },
  "Ayarları küçült": {
    "en": "Collapse settings",
    "de": "Einstellungen einklappen",
    "ar": "طيّ الإعدادات"
  },
  "Yukarıdaki Kitaplık veya Dolap düğmesine dokun.": {
    "en": "Tap the Bookcase or Cabinet button above.",
    "de": "Tippe oben auf Bücherregal oder Schrank.",
    "ar": "اضغط على زر المكتبة أو الخزانة أعلاه."
  },
  "Mobilyayı fotoğrafta istediğin yere sürükle · İndirilen görsel aynı yeri kullanır": {
    "en": "Drag furniture to the desired position in the photo · The downloaded image uses the same placement",
    "de": "Ziehe Möbel an die gewünschte Stelle im Foto · Das heruntergeladene Bild verwendet dieselbe Platzierung",
    "ar": "اسحب الأثاث إلى الموضع المطلوب في الصورة · تستخدم الصورة المنزّلة الموضع نفسه"
  }
});
Object.assign(d,{"Sol panel":{en:"Left panel",de:"Linker Bereich",ar:"اللوحة اليسرى"},"Sağ panel":{en:"Right panel",de:"Rechter Bereich",ar:"اللوحة اليمنى"},"Üst panel":{en:"Top panel",de:"Oberer Bereich",ar:"اللوحة العلوية"},"Panel görünürlüğü":{en:"Panel visibility",de:"Bereiche einblenden",ar:"إظهار اللوحات"}});
Object.assign(d,{"Yanına boy dolap ekle":{en:"Add a tall cabinet beside it",de:"Hochschrank daneben hinzufügen",ar:"أضف خزانة طويلة بجانبها"},"Üst raf ekle":{en:"Add an upper shelf",de:"Oberes Regal hinzufügen",ar:"أضف رفاً علوياً"},"Diğer modüllerle birlikte tasarla":{en:"Design with other modules",de:"Mit weiteren Modulen gestalten",ar:"صمم مع وحدات أخرى"},"Modeller":{en:"Models",de:"Modelle",ar:"النماذج"},"Üst raf":{en:"Upper shelf",de:"Oberes Regal",ar:"رف علوي"},"Baza / ayak":{en:"Plinth / legs",de:"Sockel / Füße",ar:"قاعدة / أرجل"}});
const originals=new WeakMap<Node,string>(),lastRendered=new WeakMap<Node,string>(),attributeOriginals=new WeakMap<Element,Map<string,{original:string;rendered:string}>>(),attributes=["placeholder","title","aria-label"] as const,longKeys=Object.keys(d).filter(k=>k.length>5).sort((a,b)=>b.length-a.length);
const reverseLongKeys=(Object.entries(d).flatMap(([tr,row])=>(["en","de","ar"] as const).map(lang=>({translated:row[lang],tr}))).filter(x=>x.translated.length>5).sort((a,b)=>b.translated.length-a.translated.length));
export function canonicalizeText(raw:string){const key=raw.trim();if(d[key])return raw;for(const[tr,row]of Object.entries(d))for(const lang of ["en","de","ar"] as const)if(row[lang]===key)return raw.replace(key,tr);let next=raw;for(const item of reverseLongKeys)if(next.includes(item.translated))next=next.replaceAll(item.translated,item.tr);return next.replace(/(?:Shelf|Boden|الرف) (\d+)/g,"Raf $1").replace(/(?:Sheet|Platte|اللوح) (\d+)/g,"Plaka $1")}
export function translateText(raw:string,lang:Lang){if(lang==="tr")return canonicalizeText(raw);const original=canonicalizeText(raw),key=original.trim(),row=d[key];if(row)return original.replace(key,row[lang]);let next=original;for(const k of longKeys)if(next.includes(k))next=next.replaceAll(k,d[k][lang]);return next.replace(/Raf (\d+)/g,lang==="en"?"Shelf $1":lang==="de"?"Boden $1":"الرف $1").replace(/Plaka (\d+)/g,lang==="en"?"Sheet $1":lang==="de"?"Platte $1":"اللوح $1")}
function apply(lang:Lang){const root=document.body,w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n:Node|null;while(n=w.nextNode()){const el=n.parentElement,current=n.textContent||"";if(!el||el.closest("[data-no-translate],script,style,textarea,code,.message-list")||/^\s*[\d.,%+×/:-]+\s*$/.test(current))continue;if(!originals.has(n)||current!==lastRendered.get(n))originals.set(n,canonicalizeText(current));const raw=originals.get(n)||"",next=translateText(raw,lang);if(n.textContent!==next)n.textContent=next;lastRendered.set(n,next)}root.querySelectorAll<HTMLElement>("[placeholder],[title],[aria-label]").forEach(el=>{if(el.closest("[data-no-translate]"))return;let known=attributeOriginals.get(el);if(!known){known=new Map();attributeOriginals.set(el,known)}attributes.forEach(a=>{const now=el.getAttribute(a);if(!now)return;let state=known.get(a);if(!state||now!==state.rendered){state={original:canonicalizeText(now),rendered:now};known.set(a,state)}const next=translateText(state.original,lang);if(now!==next)el.setAttribute(a,next);state.rendered=next})})}
const languageListeners=new Set<()=>void>();
let selectedLanguage:Lang="tr";
let stopTranslation:(()=>void)|undefined;
function isLanguage(value:unknown):value is Lang{return value==="tr"||value==="en"||value==="de"||value==="ar"}
function subscribeLanguage(listener:()=>void){
 languageListeners.add(listener);
 if(languageListeners.size===1){
  try{const saved=localStorage.getItem("olur-language");if(isLanguage(saved))selectedLanguage=saved}catch{}
  let frame=0;
  const run=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{document.documentElement.lang=selectedLanguage;document.documentElement.dir=selectedLanguage==="ar"?"rtl":"ltr";apply(selectedLanguage)})};
  const sync=(event:StorageEvent)=>{if(event.key==="olur-language"&&isLanguage(event.newValue)){selectedLanguage=event.newValue;languageListeners.forEach(fn=>fn());run()}};
  const observer=new MutationObserver(run);
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label"]});
  addEventListener("storage",sync);addEventListener("olur-language-change",run);run();
  stopTranslation=()=>{observer.disconnect();cancelAnimationFrame(frame);removeEventListener("storage",sync);removeEventListener("olur-language-change",run)};
 }
 return()=>{languageListeners.delete(listener);if(!languageListeners.size){stopTranslation?.();stopTranslation=undefined}};
}
function chooseLanguage(next:Lang){
 selectedLanguage=next;try{localStorage.setItem("olur-language",next)}catch{}
 languageListeners.forEach(fn=>fn());dispatchEvent(new Event("olur-language-change"));
}
export default function LanguageSwitcher(){
 const lang=useSyncExternalStore(subscribeLanguage,()=>selectedLanguage,()=>"tr" as Lang);
 return <label className="language-picker" data-no-translate><Globe2/><select value={lang} onChange={e=>chooseLanguage(e.target.value as Lang)} aria-label="Language"><option value="tr">TR</option><option value="en">EN</option><option value="de">DE</option><option value="ar">AR</option></select></label>
}
