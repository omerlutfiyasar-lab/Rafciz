export const serviceGroups=[
 {name:"Ev ve yapı",services:["Mobilya & Marangoz","Elektrik","Su Tesisatı","Boya & Dekorasyon","Tadilat","Fayans & Seramik","Alçıpan & Sıva","Çatı & İzolasyon","Cam & Pencere","Demir & Kaynak","Kombi & Klima","Güneş Enerjisi"]},
 {name:"Bakım ve teknik servis",services:["Beyaz Eşya","Çilingir","Bilgisayar & Teknik Servis","Telefon & Elektronik","Güvenlik Sistemleri","Asansör Bakımı","Havuz Bakımı"]},
 {name:"Taşıma ve araç",services:["Nakliyat","Kurye & Teslimat","Oto Servis","Oto Elektrik","Oto Kuaför","Yol Yardım"]},
 {name:"Yaşam ve günlük hizmet",services:["Temizlik","Bahçe","Evcil Hayvan","Terzi & Tekstil","Güzellik & Bakım","Çocuk & Yaşlı Bakımı"]},
 {name:"Eğitim, etkinlik ve iş",services:["Özel Ders","Fotoğraf & Video","Organizasyon","Yazılım & Web","Grafik Tasarım","Muhasebe","Kurumsal Hizmetler"]},
] as const;

export const serviceCategories=[...serviceGroups.flatMap(group=>group.services),"Diğer"] as string[];

export function normalizeServiceCategories(value:unknown){
 const requested=Array.isArray(value)?value:String(value??"").split(",");
 const allowed=new Set(serviceCategories);
 return [...new Set(requested.map(item=>String(item).trim()).filter(item=>allowed.has(item)))].slice(0,8);
}

export function serializeServiceCategories(value:unknown){return normalizeServiceCategories(value).join(",")}
