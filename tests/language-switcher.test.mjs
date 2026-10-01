import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({ appType: "custom", configFile: false, root, resolve: { alias: { "@": root } }, server: { middlewareMode: true } });
after(() => vite.close());

test("switches repeatedly between TR, EN, DE and AR without keeping the previous language", async () => {
  const { canonicalizeText, translateText } = await vite.ssrLoadModule("/components/language-switcher.tsx");
  const original = "Gövde ve ölçüler";
  const english = translateText(original, "en");
  const german = translateText(english, "de");
  const arabic = translateText(german, "ar");
  const turkish = translateText(arabic, "tr");

  assert.equal(english, "Body and dimensions");
  assert.equal(german, "Korpus und Maße");
  assert.equal(arabic, "الهيكل والقياسات");
  assert.equal(turkish, original);
  assert.equal(canonicalizeText("Boden 3 · Platte 2"), "Raf 3 · Plaka 2");
  for (const original of ["Tasarımı kaydet / aç", "Hesabıma kaydet", "Tasarımlarım", "Yedeği indir", "Kaydetmeden aç"]) {
    assert.notEqual(translateText(original,"en"),original);
    assert.notEqual(translateText(original,"de"),original);
    assert.notEqual(translateText(original,"ar"),original);
  }
  assert.equal(translateText(translateText("Hesabıma kaydet","ar"),"tr"),"Hesabıma kaydet");
});

test("translates the mobile wall studio and complete access notices in every language", async () => {
  const { translateText } = await vite.ssrLoadModule("/components/language-switcher.tsx");
  const cases = [
    ["Duvarı hazırla", "Prepare the wall", "Wand vorbereiten", "جهّز الجدار"],
    ["Arka duvar eni", "Back wall width", "Breite der Rückwand", "عرض الجدار الخلفي"],
    ["Arka", "Back", "Hinten", "الخلف"],
    ["Sol", "Left", "Links", "اليسار"],
    ["Sağ", "Right", "Rechts", "اليمين"],
    ["Görseli indir", "Download image", "Bild herunterladen", "تنزيل الصورة"],
    ["Fotoğraf yükle; ölçü Usta Pro ile açılır", "Upload a photo; dimensions require Usta Pro", "Foto hochladen; Maße erfordern Usta Pro", "ارفع صورة؛ تتطلب المقاسات Usta Pro"],
  ];
  for (const [original, ...translations] of cases) {
    for (const [index, language] of ["en", "de", "ar"].entries()) {
      assert.equal(translateText(original, language), translations[index]);
      assert.equal(translateText(translateText(translations[index], "tr"), language), translations[index]);
    }
  }
  const notice = "Müşteri olarak mobilya ve renk taslağı oluşturabilir, fotoğrafında görebilirsin. Kesin ölçü düzenleme ve render indirme aktif Usta Pro erişimiyle açılır.";
  for (const language of ["en", "de", "ar"]) {
    const translated = translateText(notice, language);
    assert.doesNotMatch(translated, /olarak|ölçü|erişimiyle|görebilirsin/);
    assert.equal(translateText(translated, "tr"), notice);
  }
});
