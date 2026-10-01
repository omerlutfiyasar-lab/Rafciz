import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const root=new URL("../",import.meta.url);

test("legal hub contains verified operator details and required notices",async()=>{
  const page=await readFile(new URL("app/yasal/page.tsx",root),"utf8");
  assert.match(page,/title:\"Yasal Bilgilendirme \| Furnecto/);
  assert.match(page,/Furnecto hizmetlerini işleten/);
  assert.match(page,/Olur Mobilya/);
  assert.match(page,/Atatürk Caddesi No: 23\/B, Pursaklar\/Ankara/);
  assert.match(page,/omerlutfiyasar@gmail\.com/);
  assert.match(page,/KVKK Aydınlatma Metni/);
  assert.match(page,/Gizlilik Politikası/);
  assert.match(page,/Çerez ve Yerel Depolama Politikası/);
  assert.match(page,/Kullanım Koşulları/);
  assert.match(page,/Pazaryeri ve Üyelik Bilgilendirmesi/);
  assert.doesNotMatch(page,/Ltd\.|A\.Ş\.|MERSİS|Vergi No|Telefon:/);
});

test("legal footer is present in the shared layout",async()=>{
  const [layout,footer]=await Promise.all([readFile(new URL("app/layout.tsx",root),"utf8"),readFile(new URL("components/legal-footer.tsx",root),"utf8")]);
  assert.match(layout,/<LegalFooter\/>/);
  assert.match(footer,/\/yasal#kvkk/);
  assert.match(footer,/\/yasal#kullanim/);
});
