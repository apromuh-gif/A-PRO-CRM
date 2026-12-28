# A-PRO Mühendislik CRM — Claude Code Talimatları

## Proje Özeti
- **Ana dosya:** `index.html` (tek dosya uygulama, ~900KB) — CANLI ve tek gerçek kaynak. `APRO_CRM_Firebase.html` ESKİ kopyadır (21 Eki 2026, Kasım değişiklikleri yok): düzenleme, `index.html`'in üzerine KOPYALAMA.
- **Canlı site:** https://apromuh-gif.github.io/A-PRO-CRM
- **GitHub:** apromuh-gif/A-PRO-CRM → `index.html` doğrudan yayınlanır
- **Firebase:** a-pro-crm projesi
- **NextAura:** Ticari marka adı

## Teklif Programı Entegrasyonu
Bu CRM, A-PRO Teklif Programı (Next.js/PostgreSQL) ile entegre edilmektedir.
Tam entegrasyon planı ve teknik detaylar:
`/Users/erkankaracakale/Desktop/CLAUDE-HAZIRLANAN PROJE DATABASE/A-PRO PLATFORM/A-PRO TEKLİF PROGRAMI/docs/crm-integration.md`

## Teknik Mimari
- Tek HTML dosyası — Firebase + Vanilla JS, framework yok
- Virtual DOM: `h(tag, attrs, ...children)` fonksiyonu
- State yönetimi: `state` objesi + `render()` + `setState()`
- Firebase Firestore: realtime sync
- PWA: iOS/Android ana ekrana eklenebilir

## Kritik Kurallar

### index.html okuma kuralı (ZORUNLU)
`index.html` komple okunmaz (~900KB, bağlam dolar). Yöntem:
1. `grep -n "aranacak_ifade" index.html | head -20` ile satır numarasını bul
2. `Read` ile `offset` ve `limit` parametrelerini kullanarak yalnızca ilgili bölümü oku
3. Birden fazla bölüm gerekiyorsa ayrı ayrı oku

### Değişiklik yaparken
1. Her değişikten sonra JS syntax test et:
```bash
node -e "
const fs=require('fs');
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
const main=scripts.sort((a,b)=>b[1].length-a[1].length)[0];   // ANA betik = en büyük <script> (son script küçük bir yardımcıdır)
const vm=require('vm');
try{new vm.Script(main[1]);console.log('✅ SYNTAX OK');}
catch(e){console.log('❌',e.message);}
"
```

2. String içinde Türkçe karakter varken tırnak sorununa dikkat et:
   - `'` (tek tırnak) içinde `'` kullanma
   - Türkçe karakterler için template literal veya HTML entity kullan

3. `h()` fonksiyonu `className` ve `id` özelliklerini destekler:
   - `className` → `el.className = v`
   - `id` → `el.setAttribute('id', v)`
   - `style` → `Object.assign(el.style, v)` (inline style, CSS'i ezer!)
   - **Uyarı:** CSS class ile gizleme çalışmaz, inline style kullan

4. Mobil kontrol: `window.innerWidth <= 768` (JS inline)
   - `orientationchange` ve `resize` event'lerde `render()` çağrılıyor

### GitHub'a yükleme
```bash
# index.html doğrudan düzenlenir (kopyalama adımı YOK — eski Firebase.html üzerine yazar)
git add index.html
git commit -m "v2.5+ güncelleme"
git push
```

## Önemli Fonksiyonlar

| Fonksiyon | Açıklama |
|---|---|
| `render()` | Tüm UI'ı yeniden çizer |
| `setState(obj)` | State günceller + render çağırır |
| `h(tag, attrs, ...children)` | DOM element oluşturur |
| `btn(label, onClick, bg, color, padding, extraStyle)` | Buton |
| `field(label, el, half?)` | Form alanı wrapper |
| `row(...children)` | Flex satır (mobilde column) |
| `modal(title, content, onClose, maxWidth)` | Modal pencere |
| `showNotification(key, title, body, type, targetUser)` | Bildirim |
| `playBeep(type)` | Ses çal (urgent/warning/info/win/lose) |
| `_toISO(d)` | Tarih → ISO format |
| `_toTR(d)` | Tarih → Türkçe format |
| `_toDate(d)` | Tarih → JS Date (timezone-safe) |
| `_diffDays(d)` | Bugüne kaç gün kaldı |
| `genId()` | Benzersiz ID üret |
| `today()` | Bugünün ISO tarihi |
| `stamp()` | `{updatedAt: today()}` |

## Firebase Koleksiyonları
- `customers`, `suppliers`, `opportunities`, `proposals`
- `services`, `serviceOpps`, `maintenances`
- `visits`, `appointments`, `users`
- `settings/config` (Gemini API key)
- `settings/targets` (yıllık hedefler)

## EmailJS Ayarları
- Service: `service_xm7vpad`
- Template: `template_tfhbxqv`
- Public Key: `aFlqv_CSdq9QliGtN`
- Template'te: `{{{body}}}` HTML render, `{{to_email}}` alıcı

## Dosya Yapısı
```
A-PRO CRM/
├── index.html               ← Ana CRM dosyası (canlı; bunu düzenle)
├── APRO_CRM_Firebase.html   ← ESKİ kopya (21 Eki) — kullanma
├── CLAUDE.md                ← Bu dosya
├── progress.md              ← Proje dokümantasyonu
├── KULLANIM_KILAVUZU.html   ← Kullanım kılavuzu (HTML)
└── KULLANIM_KILAVUZU.md     ← Kullanım kılavuzu (Markdown)
```

## Sık Yapılan Hatalar
1. `h()` içinde `className` ile CSS gizleme → inline style kullan
2. Tırnak içinde Türkçe kesme (') → `&#39;` veya template literal
3. `new Date("ISO")` → UTC sorunu → `_toDate()` kullan
4. `async/await` IIFE dışında → function'ı `async` yap
5. CSS `!important` inline style'ı ezemez → JS'de kontrol et

## FORM / PENCERE KURALLARI (ZORUNLU — bundan sonra açılacak TÜM form ve pencereler için)
Kullanıcı kararı (18 Kasım 2026): yeni yazılan her form/modal/açılır pencere şu kurallara uyar; eski kodda görürsen düzelt.
1. **Boşluğa (arka plana) tıklayınca KAPANMAZ.** Pencere yalnız Kaydet / İptal / Vazgeç / ✕ ile kapanır. `bg.addEventListener('click', …)` ile kapatma YAZMA. Yeni pencere için daima `modal(title, content, onClose, maxWidth)` kullan (kendi `position:fixed` overlay'ini yazma; yazarsan da boşluk tıklaması kapatmaz).
2. **Esc tuşu pencereyi/formu KAPATMAZ** (`keydown` + `Escape` ile kapatma yazma). (Yalnız küçük açılır menüler/bildirim paneli dış tıklama veya Esc ile kapanabilir; bunlar form değildir.)
3. **Doğrulama uyarısı formu sıfırlamaz.** Uyarı için `showToast(...)` kullan (pencere açıkken yeniden çizim yapmaz). Form açıkken `setState/render()` ile yeniden çizim tetikleme; yeniden çizim gerekiyorsa taslağı `PMOD`/üst kapsamda tut ki girilen bilgiler kaybolmasın. Kaydet başarısız olursa (hata) form AÇIK ve DOLU kalır, hata kırmızı uyarıyla gösterilir.
4. **Eksik/hatalı alan** adıyla söylenir ("… girilmelidir"); doğrulama Kaydet'e basınca yapılır, girilenler silinmez.
5. Yazdır / PDF ekranları da aynı: yalnız ✕ Kapat ile kapanır.
6. **Çalışılan alan kaymaz (19 Kasım 2026):** pencere açıkken yeniden çizim (`setState`/`render()`; sistem seç, satır ekle, madde işaretle…) pencerenin kaydırma konumunu başa SARMAZ. `render()` bunu otomatik korur (`_modalScrollSnap` / `_modalScrollRestore`; pencere `data-apro-modal` işaretli `modal()` ile çizilmelidir). Bu yüzden: yeni pencere daima `modal()` ile yazılır (kendi `position:fixed` overlay'ini yazma; yazarsan kendi kaydırma korumanı ekle); pencere içinden `render()` çağıran işlemler pencereyi sökmeden yeniden çizer.
7. **Yeniden çizimde pencere durumu bozulmaz:** yeniden çizimden sonra `item` id'siz kopya olarak gelir; "yeni mi / düzenleme mi" ayrımı `item` varlığına DEĞİL `item && item.id`'ye bakar (başlık, Kaydet). Yeni form yazınca dene: alttaki bir alanda sistem seç / satır ekle → ekran yerinde kalmalı, başlık ve girilen değerler değişmemeli.


## FIRESTORE KURALI DEĞİŞİNCE (ZORUNLU)
Kullanıcı kararı (24 Kasım 2026): `firestore.rules` dosyasında her değişiklikte, kullanıcıya **dosyanın TAMAMI tek bir kod bloğunda**, Firebase Console → Firestore Database → Rules sekmesine **komple kopyala-yapıştır** edilecek şekilde verilir. Yalnız değişen satırları/parçayı verme — Console'da kısmi yapıştırma kuralı bozar. Blokla birlikte kısaca ne değiştiği ve yayınlanmazsa hangi ekranın etkileneceği yazılır.

## DEPLOY SONRASI CANLI DOĞRULAMA (ZORUNLU)
Kullanıcı kararı (18 Kasım 2026): her `git push` sonrası değişikliğin **canlıya geçtiği kontrol edilir** ve geçince kullanıcıya haber verilir ("canlıya geçti" demeden önce doğrula).
- Canlı adres: `https://apromuh-gif.github.io/A-PRO-CRM/` (GitHub Pages; yayın ~1–3 dk).
- Doğrulama: değişikliğe özgü bir ifadeyi (yeni fonksiyon/etiket adı) canlı sayfada ara: `curl -s "https://apromuh-gif.github.io/A-PRO-CRM/?cb=$RANDOM" | grep -q "<ifade>"` döngüsüyle 20 sn arayla (en fazla ~20 dk) arka planda (`run_in_background`) bekle; bulununca haber ver. Zaman aşımında "doğrulanamadı" de.
- Kullanıcıya hatırlat: sayfayı sert yenile (Cmd+Shift+R) ve neyi kontrol edeceğini kısaca söyle.
- Teklif Programı değişikliği de varsa ayrıca doğrulanır (bkz. Teklif Programı `CLAUDE.md`).


## ÇIKTI / MÜŞTERİYE GİDEN FORM TASARIM KURALLARI (ZORUNLU)
Kullanıcı kararı (18 Kasım 2026): **yazdırılabilen ve/veya müşteriye gönderilebilen TÜM form/rapor/belge** Teklif Programı teklif çıktısının tasarımını kullanır (kaynak: Teklif Programı `src/app/(print)/quotations/[id]/print/page.tsx`). CRM'de referans uygulama: **İş Programı** (`ipBuildPages`) ve **Periyodik Bakım Raporu** (`rpBuildPages`). Yeni çıktı yazarken bunların CSS sınıflarını (`ipg-*`, `rpg-*`, `ipEnsureStyle()`) ve aynı sayfa yapısını kullan; renk/ölçü uydurma.
- **Renkler:** marka kırmızısı **`#c00000`**, koyu metin **`#333`**, gövde `#1a1a1a`, etiket zemini `#f5f5f5`, ince çerçeve `#d4d4d4` / `#e0e0e0`, tablo başlığı `#e9e9e9`. Lacivert/mavi başlık bandı KULLANMA.
- **Antet (her sayfanın en üstü):** solda **A-PRO logosu, yükseklik 78px** (`APRO_LOGO_B64`; Teklif Programı'nda 72px / yazdırmada 22mm), sağda sağa yaslı firma bloğu: **"A-PRO MÜHENDİSLİK LTD. ŞTİ." kırmızı (`#c00000`), 11px, 800 kalın**, altında ayrı satırlarda `Batı Sitesi Mah. 2307/2. Sk. No:13 Yenimahalle — Ankara / Türkiye`, `Tel: +90 (312) 481 25 00`, `E-posta: info@a-pro.com.tr`, `www.a-pro.com.tr` (8.5px, `#555`, satır aralığı 1.7). Antetin altında **3px kırmızı (`#c00000`) ayırıcı çizgi**.
- **Başlık:** kırmızı, 15px, 800, büyük harf, harf aralığı .06em (örn. "PERİYODİK BAKIM RAPORU"), altında 9.5px gri alt başlık.
- **Bilgi bloğu:** teklifteki `doc-info` tablosu: etiket hücresi `#f5f5f5` zemin, **kalın**, `#333`, **solunda 3px kırmızı çizgi**; değer hücresi beyaz; 9.5px; hücre dolgusu 4px 8px. (İşveren, Proje adı, Tarih… etiketleri.)
- **Bölüm/sistem bantları:** kırmızı zemin, beyaz yazı, 9.5px, 700, büyük harf. (Anlam taşıyan renkler — örn. iş programı faz renkleri — istisna olarak korunabilir.)
- **Tablo:** başlık `#e9e9e9`, `#111`, 800, **altında 2px koyu (`#333`) çizgi**; gövde ince `#e0e0e0` çizgiler; sayısal/durum sütunları ortalı.
- **Özet / not kutuları:** sol 3px kırmızı çizgi, başlık kırmızı büyük harf. **İmza kutuları:** kırmızı başlıklı (Hazırlayan / Kontrol / Onay, Teknik servis ilgilisi / Müşteri ilgilisi), sol 3px kırmızı çizgi, ad-ünvan-tarih satırları + imza çizgisi.
- **Altbilgi:** **2px kırmızı çizgi**, solda belge adı, ortada `www.a-pro.com.tr`, sağda `Sayfa n / N` (8px, `#999`). Çok sayfalıda antet ve tablo başlığı her sayfada tekrarlanır.
- **Sayfa:** A4 (iş programı gibi geniş tablolar YATAY 1123×793px, rapor/yazı DİKEY 794×1123px), font `Helvetica Neue, Arial`; çıktı ekranında **🖨️ Yazdır, ⬇️ PDF indir, ✕ Kapat** (`ipOpenPrint` / `rpOpenPrint`, html2canvas + jsPDF).
- **Bu tasarıma geçmiş çıktılar (18 Kasım 2026):** İş Programı, Periyodik Bakım Raporu, Arıza/Devreye Alma/Bakım **Servis Formu** (`printServiceForm`), tüm **Checklist** türleri (`printChecklist` → `rpOpenPrint`), **Saha Raporu** (`printFieldReport`), **Prim Bordrosu** (`printPrimBordro`), **Personel Performans Raporu** (`printPersonelReport`). Serbest içerikli yeni belge için `docPaginate(blocks, ad)` + `docShowOverlay(...)` kullan (bloklar gerçek yükseklikle ölçülüp sayfalara dizilir; `docInfoTable`, `docSignBoxes`, `.dc-*` sınıfları).
- **Bilinçli olarak eski kalanlar (iç/yönetim çıktıları, müşteriye gitmez):** Aylık/3 Aylık Yönetici Raporu (`buildReportWindow`), Kullanıcı Listesi yazdır (admin), sağ alt "🖨️ Yazdır" (sayfa/seçili alan). Bunlardan biri müşteriye gönderilecekse bu tasarıma taşınır.

## GÖREV KURALLARI (ZORUNLU — 23 Aralık 2026, kullanıcı kararları)
1. **Talep görevi:** yönetici olmayan kişi başkasına görev açar ya da kendi görevini devrederse görev **talep**tir (`talep:true` + `perfDisi:true`) ve atanan kişinin performansına SAYILMAZ. Performansa sayılan görevi yalnız yönetici ya da sistem açar. Elle görev yazan/devreden her yeni kod `_taskTalepFields(atanan, yazan, isAdmin)` sonucunu kayda ekler; eklemezse Firestore kuralı (`taskCreateOk` / `taskApproveOk`) kaydı REDDEDER.
2. **Onay yetkisi tek fonksiyondan:** görevi veren kişi (atanandan farklıysa) ya da yönetici onaylar; kişi kendine açtığı görevi onaylayamaz → yönetici. Onay / revizyon düğmesi, onay bekleyen listesi ve bildirimler `taskCanApprove(t, ad, isAdmin)` kullanır; `assignedBy===me` gibi yeni kontrol yazılmaz. Devirde `assignedBy` (onaylayıcı) değişmez.
3. **Otomatik görevler `autoGenerated:true` ile açılır** (`autoCreateTask`). Kendiliğinden kapanmalar (saha raporu, sevk talebi, plan görevleri) o an CRM'i açık olan kişinin tarayıcısında çalışır; bu yüzden Firestore kuralı autoGenerated görevlerin durumunu kısıtlamaz. Sistemin kapatacağı yeni görev türü daima autoGenerated açılır; elle açılmış görevi sistem kodu "onaylandı" YAPAMAZ (kural reddeder).
4. **Performans dışı görev `perfDisi:true`** taşır (`_perfTasks` saymaz). Yeni görev türü eklenince Performansım bandı (`perfMeOpenTasks`, `perfTaskEtki`, `perfTaskNasil`) kendiliğinden kapsar; talep görevleri bantta görünmez.
5. **Dış sisteme bağlı görev ekran açılmasına bağlı kalmaz:** durumu Teklif Programı'ndan gelen görev (örn. sevk talebi) `planSync` zincirinde eşitlenir (`shipReqTaskSync` kalıbı: en sık 5 dk, toplu istek, bağlantı hatasında hiçbir göreve dokunma, deneme/test modunda çalışma, sistemin kapattığını `…Auto:true` ile işaretle ki durum geri dönerse yeniden açılabilsin).
6. **Firestore kuralı testi:** kural değişince `tests/talep-onay-test.js` kalıbıyla test yazılır (kural metni `firestore.rules`'tan okunup çalıştırılır; Java yok → emülatör yok). Test, kuralı bilerek gevşetince düşmelidir. **Yayın sırası:** önce CRM (`git push` + canlı doğrulama), SONRA kural Console'a; ters sıra eski ekranın yazmalarını reddeder.
7. **Canlı veriye elle kayıt** (silinmiş fırsatı geri açma vb.) yalnız kullanıcı onayıyla: aynı kimlikle yazılır (bağlı teklif kaydı `opportunityId` ile kendiliğinden bağlanır), arayüz kaydı KULLANILMAZ çünkü `applyWonFlow` bitmiş işe sipariş/sevk/fatura görevi açar; nota neden yazılır, `progress.md`'ye işlenir, geri okunarak ve ekranda doğrulanır.
8. **Canlı A-PRO'ya deneme kaydı girilmez** (stok hareketi, görev, fırsat). Süreç denemeleri yerelde izole kurumla (Teklif Programı `scripts/e2e-stok-local.mjs`) ya da `demo-org`'da yapılır; canlıda yalnız okunur.

## HAKEDİŞ KURALLARI (ZORUNLU — 28 Aralık 2026, kullanıcı kararları)
1. **Mükerrer iş yok:** hakediş Teklif Programı'nda hazırlanır; tutar, gönderim ve onay oradan okunur. CRM'de yalnız fatura ve tahsilat işaretlenir; bağlı projede elle tutar ya da ikinci kayıt istenmez.
2. **Eşleştirme kimlikle:** CRM kaydı ↔ Teklif Programı dönemi `tpId` ile, CRM satırları `id` ile eşlenir (`no` ile değil). Faturalanmış / tahsil edilmiş kayıt eşitlemede değişmez.
3. **Kendiliğinden bağlama** ekran açılmasına bağlı kalmaz; kapanmış ya da tümü tahsil edilmiş projeleri de atlamaz (`080bb88`'de yaşanan hata).
4. **Açma:** kullanıcı dönemi seçerek açar (`openHakedisWithSSO(oppId, periodId)` → `/hakedis/<dosyaId>/<dönemId>`); dönem yoksa dosya açılır. Teklif Programı adres biçimiyle birlikte değiştirilir.
5. Hakediş değişikliğinde `node tests/hakedis-tp-test.js` çalıştırılır.
6. **Ortak klasör:** başka oturumun commit edilmemiş ya da yayınlanmamış parçaları alınmaz (`git apply --cached` ile yalnız kendi parçaları); push öncesi `git log origin/main..HEAD` yalnız kendi commit'ini göstermelidir.
