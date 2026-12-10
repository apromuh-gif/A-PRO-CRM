# A-PRO Mühendislik CRM — Aktif Durum
> Son güncelleme: 10 Aralık 2026 — CRM son commit `a431a79` · Teklif Programı `b480c5f` (ikisi de canlı)
> Geliştirme geçmişi (Mayıs–Kasım 2026): `progress-arsiv-2026.md`

---

## 🔗 Bağlantılar

| | |
|---|---|
| **Canlı Site** | https://apromuh-gif.github.io/A-PRO-CRM |
| **GitHub Repo** | apromuh-gif/A-PRO-CRM |
| **Firebase Proje** | a-pro-crm |
| **Teklif Programı** | apromuh-gif/apro-platform (Vercel) |
| **Teklif Programı Canlı** | https://apro-teklif.nextaura.tr (eski adres: https://apro-platform.vercel.app) |

---

## 🏗️ Teknik Mimari

- **Tek dosya HTML** (`index.html`) — Firebase + Vanilla JS, framework yok
- **Virtual DOM** — `h()` ile render; state = `state` objesi + `setState()` + `render()`
- **Firebase Firestore** — gerçek zamanlı senkronizasyon
- **GitHub Pages** — canlı yayın (~1–3 dk sonra)
- **PWA** — iOS/Android ana ekrana eklenebilir

### CDN Bağımlılıkları
| Kütüphane | Amaç |
|---|---|
| Firebase 10.7.1 | Veritabanı |
| EmailJS v4 | Mail bildirimleri |
| SheetJS 0.20.1 | Excel import |
| html2canvas + jsPDF | PDF çıktı |

---

## 📱 Firebase Koleksiyonları

| Koleksiyon | İçerik |
|---|---|
| `customers` | Müşteri firmaları ve kişiler |
| `suppliers` | Tedarikçiler |
| `opportunities` | Satış fırsatları |
| `proposals` | Teklifler |
| `services` | Teknik servis kayıtları |
| `serviceOpps` | ESKİ T.Servis iş takip — menüden kaldırıldı (7 Aralık); canlıda 0 kayıt |
| `maintenances` | Bakım sözleşmeleri (Periyodik Bakım) |
| `visits` | Saha ziyaretleri |
| `appointments` | Randevular |
| `users` | Kullanıcılar (şifre, rol, hedef, departman) |
| `checklists` | NFPA checklist kayıtları |
| `serviceForms` | Servis formları |
| `fieldReports` | Saha raporları |
| `evaluations` | Personel değerlendirme kayıtları |
| `prim` | Çeyrek prim defterleri |
| `reports` | İmzalı belgeler |
| `settings/config` | Firebase yapılandırma |
| `settings/targets` | Yıllık hedefler |
| `settings/ai` | Groq/Gemini API anahtarı (admin-only) |
| `settings/primLedger` / `evalConfig` / `strategy` | Admin-only |

---

## 🔒 Güvenlik Durumu (15 Kasım 2026 — K5+Y1 kapatıldı)

| Kalem | Durum | Not |
|---|---|---|
| **K5 · API Auth** | ✅ Kapatıldı | Firebase ID token (Bearer), Neon anahtarı yenilendi |
| **K5 · Firestore okuma** | ✅ Kapatıldı | evaluations/prim/reports yalnız admin; settings/ai admin-only |
| **Y1 · İmzalı belge** | ✅ Kapatıldı | Firestore kuralı Console'da yayınlandı (15.11 19:06) |
| **evaluations çalışan görünümü** | ✅ Kapatıldı | Çalışan kendi kaydını okur; yazma yalnız admin (24 Kasım) |
| Görev silme logu | 🔴 Açık | Arayüzde yalnız admin görür ama Firestore kuralı yok |
| İmzalı belge create | 🟡 Kısmi | Sahte imza görseli uydurulabilir; `_editedBy` ile izlenir |

---

## 📋 Kasım 2026 Özet Değişiklikleri

### 14 Kasım (canlı)
- Domain güncelleme: CRM → `apro-platform-git-main-…vercel.app` yerine yeni URL; iPhone 5G sorunu çözüldü
- Silinenler: toplu kalıcı silme (yönetici, 2-aşamalı onay); Teklif Talepleri'nden çıkarıldı
- Fırsatlar: mevcut teklifi açan düğme (Taslağı Aç / Teklif Programı); mobil kart `🗑️` kalıcı silme hatası düzeltildi
- Araçlar menüsü 27 → 11 madde (Mail Testi, Ses Testi, Geri Yükle ve tek seferlik araçlar kaldırıldı)

### 15 Kasım (canlı — K5+Y1)
- CRM → Teklif Programı: `x-crm-key` → Firebase ID token; Neon `default-org` anahtarı yenilendi
- Firestore: `settings/ai` (Groq/Gemini), `evaluations/prim/reports` admin-only
- Teklif Programı yönetici kontrolü: `set-fiscal-year`, `backfill-salesrep`, `users` yalnız CRM admin
- Sahte "tamam" imzalı belge Firestore kuralıyla engellendi

### 15–16 Kasım (canlı)
- Deneme modu: sol altta "DENEME · Ad" hapı; `demo-org` izole teklif; bildirimler gerçek geçmişe karışmaz
- Servis menüsü ayrıldı: Servis Talepleri / T.Servis Teklif Takip / Servis İcra / Periyodik Bakım
- Görevler: proje rozeti, proje/arama süzgeci, Gruplu varsayılan, 30 gün+ kapalı gizli
- Periyodik Bakım: ziyaret başına ayrı görev, vadeden 30 gün önce açılır, telafili uyarılar, randevu butonu

### 17 Kasım (yerelde → 18 Kasım canlıya alındı)
- Aşama kapısı: tüm görevler kapanmadan sonraki aşamaya geçilemez
- Sipariş formu / Mobilizasyon / İSG görevleri kaldırıldı
- Aylık hakediş kaydı: dönem/tutar/durum akışı; proje başına zorunlu hakediş günü

### 18 Kasım (canlı — büyük sürüm)
- **İş programı:** "İş programı hazırla" görevi → 15 günde bir revizyon; takvim ızgarası editörü (haftalık boya); A4 yatay antetli Yazdır/PDF; Revizyon olarak kaydet
- **Proje icra penceresi sekmeli:** Görevler / İş Programı / Hakediş / Formlar
- **Periyodik Bakım Raporu:** Checklist + Servis Formu yerine tek belge; NFPA maddeleri Uygun/Uygun Değil/N/A
- **Tüm çıktı tasarımı** Teklif Programı teklif formatına taşındı (kırmızı #c00000, logo, antet, `docPaginate`)
- Form/pencere kuralları: boşluğa tıklayınca/Esc ile kapanmaz; uyarı formu sıfırlamaz; kaydırma korunur
- Dashboard: Win Rate formülü güncellendi; bakım cirosu eklendi; Teklif Takibi sadeleştirildi
- Servis durumları: Kazanıldı/Kaçtı; "İcrayı başlat" akışı; Satış Temsilcisi zorunlu
- Checklist/Servis Formu personel menüsü: CRM aktif kullanıcılar listesi

### 19 Kasım (canlı)
- NFPA 25 (2026 ed.) bakım maddeleri: Sprinkler 63, Pompa 30, Hidrant/dolap 26, Su deposu 12, Köpük 16
- NFPA 72 (2025) algılama: 6 → 30 madde; NFPA 2001 (2025) gazlı: 6 → 19 madde; NFPA 17A (2027) davlumbaz: 6 → 23 madde
- Müşteri Kontrol Föyü: haftalık/aylık kontroller müşteriye teslim belgesi; teslim onayı zorunlu (kayıt kaydedilemez)
- Yıllık testlerin ziyaret numarasına göre dağıtımı: 3 aylık → 4. bakımda, 6 aylık → 2. bakımda
- Ziyaret frekansı listesinden Haftalık/Aylık kaldırıldı; bitiş tarihi zorunlu ve otomatik doldu

### 23 Kasım (canlı — Teklif Programı)
- Modül kalem sırası korunuyor: güncelleme sonrası kalemler bölüm sonuna düşmüyordu — `item-order.ts` ile düzeltildi (commit `658c7fc`)

### 24 Kasım (canlı — commit `3796be8`)
- Prim hesap hatası: servis/bakım fırsatları yıllık hedef oranını şişiriyordu → `_isSalesOpp` filtresi
- Görev tamamlama: payda = kapanan + vadesi geçmiş açık + performance nedeniyle alınan
- Aşım tavanı: 1,0 altı kapatıldı; Tam Prim=0 uyarısı; departman zorunlu (ekle/düzenle/pasif→aktif)

### 25 Kasım — devam (canlı — `0f958ce`)
- **Bildirim açıklamaları:** `teklifOlustur` ve `convertQuotationFormat` artık bildirimde firma · teklif başlığı · format · para birimi gösteriyor; hata bildirimleri "Neden: …" satırı içeriyor; eski sabit key'ler (`teklif-aciliyor`, `convert-teklif`) geçmişten filtrelendi
- **Performansım notu:** "Prim tutarları ve" ifadesi kaldırıldı; yönetici notu gizli kalıyor
- **Geliştirme ortamı optimizasyonu:** 268 kullanılmayan skill ve 178 ajan yedek klasöre taşındı; 11 GSD hook + statusLine kaldırıldı; claude-mem kapatıldı; `CLAUDE.md`'ye `index.html` bölümlü okuma kuralı eklendi (token tasarrufu)

### 25 Kasım (canlı — `411a43c`, `767687f`)
- **Stok departmanı:** `DEPARTMENTS` listesine eklendi → kullanıcı düzenleme formunda görünür; `DEFAULT_EVAL_CONFIG.stok` oluşturuldu (8 kriter, `stok_takip/sevkiyat/depo_duzen` auto:false); `CRIT_METRIC_NOTE` güncellendi
- **Muhasebe kriterleri:** `yasal_uyum` (%15) kaldırıldı; ağırlık `raporlama` (%15) + `gorev` (%16) olarak dağıtıldı
- **Çeyreklik performans hatırlatma görevi:** `evalManagerScoreSync()` eklendi — Mart/Haziran/Eylül/Aralık 15'inden itibaren Erkan KARACAKALE'ye yüksek öncelikli "Performans — manuel kriter girişi Q{n} {yıl}" görevi otomatik oluşur; görev açıklaması tüm departmanların `auto:false` kriterlerini listeler (Satış: Yönetici Puanı; Saha: malzeme_verim + Yönetici; Teknik: ilk_cozum + Yönetici; Proje: teknik_dogruluk + Yönetici; Muhasebe: evrak_duzen + Yönetici; Stok: stok_takip + sevkiyat + depo_duzen + evrak_duzen + Yönetici)

### 24 Kasım (canlı — `87f4379`, `6bbfaf0`, `0d74ca0`)
- **#2 Eşik kapısı:** kriter başına %100 tavanlı skor + veri kapsamı ≥%70 (iki koşullu)
- **#3 Aşım zamanlaması:** yalnız Aralık'ta hak edilir; Ekim-Kasım'da tahmin gösterilir
- **#4 Yıllık ortalama:** manuel kriterler ve Yönetici Puanı → yıl başından puan girilmiş ayların ortalaması
- **#6 Çeyrek kaydı:** çeyrek kapanmadan kayıt yok; ikinci kayıt üzerine yazma onayı; eski tutar `prev{amount,date,by}`
- **#8 Kriter etiketi:** her kriterin neyi ölçtüğü kriter satırının altında yazar
- **#1 Çalışan "Performansım":** ana menüde kendi skoru + kriterleri; prim/defteri/yönetici notu gizli
- **Firestore kuralı:** `evaluations` — çalışan kendi kaydını okur; `firestore.rules` güncellendi, **Console'da henüz yayınlanmadı**
- **A1 Kriter N/A:** yapısal olarak uygulanamayan kriter için N/A (gerekçe zorunlu, mali yıl boyunca); ağırlık kapsam paydasından da düşer
- **A2 Değerlendirme tekilleştirme:** kişi+dönem başına en son güncellenen kayıt; Admin aracı: "Kopya değerlendirme kayıtlarını temizle"

---

## 📋 Aralık 2026 Özet Değişiklikleri

### 10 Aralık — Özet (canlı — `2d19436` … `a431a79`)
**Konu:** periyodik bakım teklifinin tekliften sözleşmeye uçtan uca kurulması.

| Adım | Nerede |
|---|---|
| 1. Teklif: il, sistem, adet, bakım sayısı | Servis Talepleri → "+ Yeni Bakım Teklifi" |
| 2. Fiyat ve çıktı (kapsam, hizmet içeriği) | Teklif Programı (A-Pro-BT) |
| 3. Değişiklik / revizyon | Yalnız CRM: taslakta Düzenle, sonrasında "📝 Revize Et" |
| 4. Gönderildi → fırsat otomatik açılır | Fırsatlar (satış cirosuna girmez, servis hedefine yazılır) |
| 5. KAZANILDI → lokasyon başına sözleşme taslağı | Bakım Sözleşmeleri |
| 6. Yenileme teklifi (tüm lokasyonlar tek teklifte) | Bakım Sözleşmeleri → "🔄 Yenileme Teklifi" |

**Kullanıcı kararları:** 2,66 liste katsayısı bakım ve servis tekliflerinde de KALIR (girilen fiyat = maliyet) · bakım teklifi yalnız CRM'den, diğerleri yalnız Teklif Programı'ndan revize edilir · gazlı söndürmede tüp sayısı istenmez.

**Canlı kontrol (Chrome, deneme modu):** çok illi teklif açma, taslakta il/adet değişikliği, fiyat koruma, il bazında tutar ve yazdırma sayfası çalıştı.

### 10 Aralık — Servis Talepleri ve Fırsatlar listeleri (canlı — `3ab5fa8`, `1211065`, `a431a79`)
- Servis Talepleri: teklif düğmeleri yalnız İşlem sütununda; iş adında yalnız proje adı; "Teklif" sütunu yerine Fırsatlar ile aynı **Ref.** (`servRef`, `refCell`). Hazırlanmış teklifin numarası talebe de eşitlenir (`proposal.quotationRef`).
- Fırsatlar: **Satış Türü** filtresi — Servis + Bakım, Satış (türü boş eski kayıtlar dahil, `_isSalesOpp`) ve tek tek türler.

### 10 Aralık — CRM: bakım teklifleri Servis Talepleri'nde
- **Servis Talepleri:** "+ Yeni Bakım Teklifi" + Tümü / Arıza-Servis / Periyodik Bakım Teklifleri sekmeleri. Bakım satırları Teklif Talebi kaydıdır (`mtPropList`), ayrı servis kaydı açılmaz. Teklif türü A-Pro-BT'ye sabit.
- **Bakım Sözleşmeleri** (eski Periyodik Bakım): yalnız sözleşmeler; "Bakım Teklifi İste" kaldırıldı, satıra "Yenileme Teklifi" eklendi (`proposal.maintenanceId`). Kazanılınca yeni kayıt açılmaz: `mtRenewal` → "Programı Yenile" ile uygulanır.
- **Dönem bazlı ciro:** önceki dönemler `mtTerms`'te dondurulur; her dönem kazanıldığı yılda sayılır (`_maintWonEntries`).
- Yenileme ve garanti sonu görevleri telafili (son 60 gün içinde CRM ne zaman açılırsa); yenileme görevi dönem başına ayrı.

### 10 Aralık — Bakım tekliflerinde sistem bazlı periyot
- **Önerilen yıllık bakım sayısı** (`SYS_META.rec`, `mtRecVisits` — tek kaynak): sprinkler, hidrant/dolap, su deposu, köpük 4 · dizel pompa 4 (tesiste dizel varsa elektrikli de 4), yalnız elektrikli pompa 2 · algılama, gazlı (CO₂ dahil), davlumbaz 2.
- Bakım teklifi formunda kapsam zorunlu (`proposal.mtScope`); önerinin altı gerekçe ister. Teklif Programı'na `maintenanceScope` gider → hazır kalemler (kod `BKM-<sistem>-<adet>`) + çıktıda "Bakım Kapsamı ve Periyotları" tablosu.
- **Revizyon:** yalnız bakım teklifleri CRM'den revize edilir ("📝 Revize Et", `buildMtReviseModal` → `crm/maintenance-scope`); taslakta kapsam değişince Teklif Programı otomatik güncellenir. Diğer türlerde revizyon yalnız Teklif Programı'nda.
- Kazanılınca sistemler sözleşmeye geçer (`mtNeedDates`: yalnız tarih onayı); yenilemede mevcut sistemler hazır gelir.
- Gazlı söndürmeye alt tip: Temiz Gaz / CO₂ (NFPA 12). CO₂ kontrol listesi ortak gazlı maddeler + tüp tartımı. 6 ayda bir tartım ve %10 kayıp sınırı NFPA 302 Ek E'deki NFPA 12 alıntısından doğrulandı (4.8.3.5.1–2, 2017 tarihli belge); güncel baskı numaraları değişebileceği için raporda madde no yazılmaz.

### 10 Aralık — Bakım tekliflerinde lokasyon (il) ve sistem adedi
- Teklif formunda il ve sistem büyüklüğü zorunlu (`SYS_META.qty`: gazlı = mahal, algılama = cihaz, sprinkler = zon, pompa, hidrant/dolap, depo, köpük, davlumbaz; tüp sayısı istenmez). Kapsam satırı: `lid` (sabit lokasyon kimliği), `il`, `site`, `qty`.
- Kazanılınca **lokasyon başına ayrı sözleşme** (`mt_<fırsat>_<lid>`, `mtGroupId`); tutar Teklif Programı lokasyon toplamları oranında bölünür (`mtLocShares`). Yenileme: grubun tüm lokasyonları tek teklifte (`maintenanceIds`).
- Pompa bakım raporu: haftalık/aylık maddeler her ziyarette (ara ziyarette rapor boştu).

### 7 Aralık — Teklif Programı (canlı — `f7bc4f7`)
- **"Hazırla" → "Islem basarisiz" / referans gelmiyor:** numara üreteci son numarayı org'a göre ve metin sırasıyla arıyordu; `Quotation.number` DB genelinde benzersiz olduğundan çakışma oluyordu. Artık önek eşleşen tüm numaralar sayısal karşılaştırılıyor, kullanılan numara atlanıyor (`src/lib/quotation/number.ts`).
- `status` ve `send` route'larına try-catch eklendi → hata olursa ekranda gerçek mesaj görünür.
- Not: kök neden canlı log/DB ile kesinleştirilemedi (Vercel log erişimi yok); kullanıcı testi bekleniyor.

### 7 Aralık — CRM (canlı — `0dcff7a` … `233e7a4`)
- **Satış Türü:** Teklif Talebi'nde her durumda zorunlu; türsüz talepten "Teklif Oluştur" yapılamaz (düzenleme penceresi açılır).
- **Eksik alan uyarısı:** Teklif Talebi ve Teknik Servis formunda Kaydet'te eksik alanların tamamı adıyla listelenir (form içi kırmızı kutu + toast), alanlar kırmızı çerçevelenir (`_formMissing`). Boş başlıkta sessiz kalma hatası ve tanımsız `showCustom` değişkeni düzeltildi.
- **Teknik Servis formu:** Müşteri zorunlu; "Dead Line" → "Son Gönderim Tarihi"; Satış Türü sabit "Teknik Servis" (salt-okunur). Servis kaydından açılan teklif talebinde de Satış Türü Teknik Servis'e kilitli.
- **Servis yapısı sadeleştirildi (3 form → 2 giriş + sözleşme):**
  - "T. Servis Teklif Takip" (`serviceOpps`) menüden kaldırıldı — hiçbir ciro/hedef/prim/icra hesabına bağlı değildi. Yönetici taşıma ekranı eklendi (`soMigrateBanner` / `buildSoMigrateModal`, orijinal kayıt silinmez); canlıda kayıt olmadığı doğrulandı (0 belge).
  - Periyodik Bakım: **"📋 Bakım Teklifi İste"** (Satış Türü Periyodik Bakım ile teklif talebi; kazanılınca taslak sözleşme + görev) ve **"+ Yeni Bakım Sözleşmesi"** (eski "Yeni Periyodik Bakım Takip").
- **Teknik departman primi:** %25'lik "Bireysel satış hedefi" yerine **"Bireysel servis hedefi (servis + bakım cirosu)"** (`servis_hedef`, `_svcRepWonYtd`); aşım primi dahil. Personel raporuna "Bireysel Servis Hedefi" kartı eklendi. Satış/proje primi değişmedi.
- **Sekme atlama hatası:** Teklif talebi formu (Bakım Teklifi İste / servisten teklif / potansiyelden teklif) açılırken Teklif Talepleri sekmesine geçiyordu; artık bulunulan ekranda açılır, İptal/Kaydet sonrası ekran değişmez.

---

## ⚠️ Açık / İzlenecek Maddeler

### Acil / Veri Girişi Gerekli
- [ ] Her aktif projede **hakediş günü** seçilmeli (zorunlu alan — seçilmeden aşama geçişi ve aylık görev kapalı)
- [x] **Bakım tutarları** girildi (üç sözleşmede ₺ ve € karşılığı var — 10 Aralık)
- [x] Canlı **Firestore kuralı** yayınlandı: `evaluations` çalışan görünümü (25 Kasım 1:43)

- [ ] Teknik servis personeline **servis hedefi** girilmeli (Hedefler ekranı) — yoksa `servis_hedef` kriteri "veri yok" sayılır, prim kapsam eşiği düşebilir (7 Aralık)

### Teknik / Tasarım
- [ ] **İlk gerçek bakım teklifinde kontrol:** "📝 Revize Et" ve KAZANILDI sonrası lokasyon başına sözleşme/tutar bölünmesi (yalnız test ortamında denendi; canlı deneme gerçek A-Pro-BT numarası harcar)
- [ ] **Deneme modunda teklifi "Hazırla"ya almayın:** numara serisi demo ve gerçek hesapta ortak, gerçek seriden numara atlar
- [ ] **Kârlılık KDV düzeltmesi** (Teklif Programı `078468a`): bir sonraki prim ödemesinden önce kârlılık ve hak edişler yeniden gözden geçirilmeli; kaç teklifin etkilendiği bakılmadı
- [ ] Mahal / tüp bazında bakım raporu ve tartım tablosu (bugün tüm mahaller tek kontrol listesinde)
- [ ] Ticari site (teklif.nextaura.tr) `main` yayınlarını almıyor; Vercel proje bağlantısı kontrol edilmeli (A-PRO etkilenmez)
- [ ] "rr" deneme teklifi (gerçek hesapta, numarasız taslak) işi bitince silinebilir
- [ ] Teklif Programı "Hazırla" düzeltmesi (Limak ATY teklifi) **kullanıcı tarafından test edilmedi** (7 Aralık)
- [x] 7 Aralık CRM form değişiklikleri (eksik alan uyarısı, Satış Türü kilidi) bakım teklifi formunda denendi (10 Aralık); "Bakım Teklifi İste" kaldırıldı
- [x] Servis Talepleri listesindeki "Dead Line" sütun başlığı → "Son Gönderim Tarihi" (9 Aralık, canlı — `91ead13`)
- [ ] PDF indirme canlı tarayıcıda kullanıcı tarafından **henüz teyit edilmedi** (html2canvas + jsPDF, cdnjs)
- [ ] Dinî bayram tarihleri **2028+** için tanımlı değil (iş programı tatilleri — özel tatil ekle kullanılır)
- [ ] Canlı veritabanındaki **eski görevler** (Sipariş formu / Mobilizasyon / İSG) elle silinebilir
- [ ] NFPA şablonları (Sprinkler 63, Pompa 30) **uygulamada görsel/sayfalama testi** yapılmadı
- [ ] TP `/api/version` endpoint eklenmedi (onay bekleniyor; `gh` ile doğrulanıyor)

### Kayıt / Veri
- [ ] **RİVULİS SULAMA SİSTEMLERİ** (KAZANILDI) fırsatı Teklif Programı'nda bulunmayan teklife bağlı (`cmue2movv…`) → kullanıcı kararı (9 Ara): yeni teklif oluşturulacak; oluşturulup onaylanınca proje bütçesi / sevk talebi çalışır. (TP'deki A-Pro-T-26-0080 "Burdur fabrika depo" ayrı bir teklif — SENT.)
- [ ] **Vitra Karo Eczacıbaşı**: 2/2 bakım tamamlandı, program bitti → yenileme teklifi hazırlanmalı (Bakım Sözleşmeleri → "🔄 Yenileme Teklifi")
- [x] **The Bodrum Edition Hotel** bakım kaydı tamamlandı (1/4. bakım 30.12.2026)
- [ ] Bakım programı **en fazla 12 ay** üretir; 2+ yıllık sözleşmelerde yıl sonunda "Programı Yenile" kullanılmalı
- [ ] **TİCARİ CRM & TEKLİF** A-PRO `default-org` anahtarı kullanıyor mu? (anahtar dönüşü bozabilir)
- [x] Görev **yumuşak silme** (9 Aralık): elle silme → `softDeleteTask` (`deletedAt/deletedBy/deletedByEmail/deletedAtTs/deleteReason`, sebep zorunlu); yönetici "Silinenler"de görür, 30 gün geri yükler, sonra otomatik kalıcı silinir. Personel vadesi geçmiş kendi görevini silemez (`canDeleteTask`). Silinen otomatik görev (aynı `dedupeKey`) yeniden doğmaz. Sistem temizlikleri (bağlı kayıt silinince otomatik görevler, sevk talebi iptali) kalıcı silmeye devam eder.
- [x] **firestore.rules (görev yumuşak silme: `taskDelMarkOk`, kalıcı silme yalnız yönetici/otomatik görev) Console'da YAYINLANDI** (9 Aralık 15:46).
- [x] Canlı test (9 Aralık, Chrome, yönetici): hedefler e-postaya taşındı (aktif 5 kişi, değerler birebir; eski çalışan ad kayıtları korundu) · görev sil → Silinenler (silen/saat/sebep) → geri yükle çalıştı · vadesi geçmiş kendi görevi engeli doğrulandı. Bulunan çift satır hatası (canlı dinleyici + yerel ekleme) düzeltildi. Personel hesabıyla (yönetici olmayan) Firestore kuralı denenmedi.
- [x] **Hedefler e-posta anahtarlı** (9 Aralık): `settings/targets` depoda e-posta; bellekte güncel ada çevrilir (`_tgtFromStore`/`_tgtToStore`), ekran okuyucuları değişmedi. Yönetici girişinde eski ad anahtarları tek sefer taşınır (`targetsEmailBackfill`). Eşleşmeyen ad anahtarı olduğu gibi korunur.

### Performans/Prim (Onay Bekleyen)
- [x] **Stok departmanı** oluşturuldu; Emrah TOPTAŞ departmanı CRM'den güncellendi (25 Kasım)
- [x] **Muhasebe kriterleri** güncellendi: yasal_uyum kaldırıldı (25 Kasım)
- [x] **Çeyreklik manuel kriter hatırlatma görevi** eklendi: `evalManagerScoreSync()` tüm departmanları kapsar (25 Kasım)
- [ ] Çalışan Performansım sekmesi canlı tarayıcıda **gerçek kullanıcıyla test** edilmedi
- [ ] Ahsen TEKE ve diğer saha/proje/muhasebe personeli için **N/A kriter** işaretlemesi yapılmalı
- [ ] 10 kopya değerlendirme kaydı (Erkan KARACAKALE / 2026-07) **Admin → Kopya temizle** aracıyla silinmeli
- [ ] Yeni veri kapsamı kapısı mevcut personelde **primi düşürebilir/sıfırlayabilir** — kullanıcı bilgilendirilmeli
- [x] **YENİ PERFORMANS/PRİM YAPISI — UYGULANDI ve 2026'DAN İTİBAREN GEÇERLİ (9 Aralık; kullanıcı kararı: prim deneme aşamasında, `EVAL_NEW_FROM_YEAR = 2026`, commit `6c2e92a`).** Çift sayım ayıklandı: `GD_EXCLUDE` — Görev disiplini muhasebe tip görevlerini (tahsilat/fatura/sipariş/vergi/rapor), depo sevk talebi görevlerini, proje bağlamlı görevleri ve teklif takibi görevlerini saymaz · proje `km_tasi` = proje bağlamlı görevler vadesinde (İş Programı termini yalnız saha `termin_uyum`) · satış `teklif_takip` = "📄 Teklif takibi" görevleri 7 gün içinde · teknik `cozum_suresi`/`acik_servis` AYRI kaldı (kullanıcı kararı). Testler: `tests/perf-prim-harness.js` 292/292, `tests/perf-prim-ui-harness.js` 2334/2334 (canlı, 9 Ara). Yardım: KULLANIM_KILAVUZU.html → Performans & Prim (Yönetici / Personel yapılacaklar).
  - **9 Aralık — devam (canlı, `be2aefb` → `5c6f0a8`):**
    - **Personel → 📋 Veri Kontrol** sekmesi (`renderPersonelVeri`, `dataGapsFor`, `GAP_INFO`): kişi bazında boş kriter, neden, kim girer (Personel / Yönetici / Teklif Programı), `Git →`; saha kriterlerinde eksik projeler adıyla.
    - **Çeyrek Primini Kaydet:** kapsam %70 altındaysa eksikler listelenir, **gerekçe zorunlu** (defterde `coverage` + `coverageNote`).
    - **📊 Performansım yeniden tasarlandı (motive edici):** skor halkası + geçen aya göre değişim + teşvik cümlesi · **prim kapısı durumu personelde görünür (tutar YOK — kullanıcı kararı)** · renkli "PUANINI YÜKSELTEN İŞLER" bandı (gecikmiş/bu haftaki görevler, açık İSG kapatmaları, açılacak veriler, depoda açık sevk talepleri; `Hemen yap →`) · kısa kriter listesi (tıklayınca "Nasıl yükseltirim") · 🏅 Başarılarım (vadesinde seri, tam puan, saha raporu).
    - **Saha raporu → 💶 Harcama kalemleri** (`fr.expenses`: tür / tutar € / belge no / açıklama; `budgetSpent` = toplam; eski tek tutar "Diğer" kalemi olarak açılır; yazdırmada tablo). **Proje → Formlar → 💶 Proje Bütçesi** (`projBudgetBlock`; yönetici + saha sorumlusu).
    - **Proje bütçe kriteri düzeltildi** (`projBudgetInfo`): harcama 0 ise ÖLÇÜLMEZ (eskiden harcamasız proje %100 alıyordu) · süren projede beklenen = max(plan × İş Programı ilerlemesi, sevk edilen malzeme) · kapanan/ilerlemesiz projede planın tamamı.
    - **Sayım doğruluğu ve Mal kabul KİŞİYE göre** (`_pIsMine`: Teklif Programı kaydını giren e-posta). 19 Ekim'deki yönetici deneme mal kabulü artık depo personeline yazılmıyor. Sevk süresi depo ortak ölçüsü kaldı.
    - **Departman düzeni (kullanıcı kararı):** Servet SAVAŞÇI ana = saha (ek: teknik, proje) · Mehmet Eren ÖZGÜVEN ana = saha (ek: proje, satış; saha işi azalınca teklif hazırlayacak — teklif işi asıl iş olursa ana departman çeyrek başında Proje yapılır) · **Limak Ergani saha sorumlusu = Servet**, Henkel = Mehmet Eren.
    - Testler (canlı, 9 Ara): hesap 302/302 (bütçe + kişiye göre stok senaryoları dahil), ekran/bordro 2334/2334. Yardım güncellendi (Veri Kontrol, Performansım, harcama kalemleri, depo kuralı).
    - **Gerçek veri durumu (Aralık 2026):** Erkan %51 / kapsam %100 · Ahsen %45 / %100 · Ilgın %35 / %50 · Ayça %16 / %30 · Mehmet Eren %15 / %20 · Servet %15 / %20 · Emrah %12 / %20. Düşük kapsam = sahada saha raporu / harcama / İş Programı Rev0 yok, depoda sayım yok, muhasebede tahsilat/fatura/sipariş görevi yok.
  - **Açık işler:** (a) 19 Ekim'den kalan AÇIK sayım Teklif Programı'nda tamamlanmalı/iptal edilmeli (kullanıcı) · (b) Veri eksikliği için kaynağında otomatik görev (İş Programı Rev0 hatırlatma, saha raporu hatırlatma, fatura/tahsilat atama, aylık sayım görevi) — kullanıcı sonraya bıraktı · (c) "Çeyrek Primini Kaydet" gerekçe penceresi canlıda tıklanarak denenmedi (dialog) · (d) Rivulis için yeni teklif (kullanıcı).
  - _Tasarım notu (eski başlık):_ 2027 PERFORMANS/PRİM TASARIMI — KESİNLEŞTİ (9 Aralık).
  - **İlkeler:** aynı görev havuzu tek "Görev disiplini" ailesinde (tamamlama + zamanında + doğruluk; `is_emri`/`km_tasi`/`raporlama` genel görev ölçümü kalkar) · kişinin kendi bildirdiği kötü veri cezalandırmaz (ceza = kapatmama/gecikme/dış tespit) · her kriterde dönem penceresi, "vadesi geçmiş" dönem sonuna göre · manuel ≤ ~%25 · veri yoksa null (0 değil).
  - **Satış:** Bireysel hedef 35 · Karlılık 25 · Şirket hedefi 10 · Teklif takip 5 (Son Gönderim Tarihi zorunlu) · Aktivite 5 · Hedefe yönelim 5 · Görev disiplini 5 · Yönetici 10.
  - **Saha:** Termin uyumu (İş Programı fazları ↔ aşama geçişleri) 20 · Proje bütçesi (gerçek maliyet: sevk + taşeron faturası) 25 · İSG disiplini (İSG kontrol listesi doldurma + uygunsuzluk kapatma süresi; kayıplı kaza yönetici kesintisi) 10 · İşçilik kalitesi (kabul tutanağı eksikleri + garanti arızaları) 15 · Saha raporu 5 · Malzeme verimi (oto, stok sevk ÷ metraj) 5 · Görev disiplini 10 (4+4+2) · Yönetici 10.
  - **Teknik:** Servis hedefi 25 · SLA 15 · Periyodik bakım 20 · Açık servis 10 · İlk seferde çözüm 15 (OTO: aynı müşteri+sistemde 30 gün içinde yeni arıza yok) · Görev disiplini 5 · Yönetici 10.
  - **Proje:** Teklif katkısı (hazırladığı tekliflerin kazanılan cirosu ÷ hedef) 20 · Kilometre taşı (İş Programı uyumu) 20 · Keşif/teklif süresi 15 · Teknik doğruluk (TP revizyon nedeni "İç hata" oranı, yarı oto) 25 · Görev disiplini 10 · Yönetici 10.
  - **Muhasebe:** Tahsilat 20 · Faturalama 15 · Sipariş/PO 15 · Yasal & raporlama takvimi (dedupeKey `tax_`/`rapor_`) 15 · Görev disiplini 15 (6+6+3) · Evrak 5 · Yönetici 15.
  - **Stok:** Sayım doğruluğu (TP sayım farkı) 25 · Sevk hazırlama süresi 20 · Mal kabul zamanında 10 · Depo düzeni (manuel) 10 · Görev disiplini 10 · Evrak (manuel) 5 · Yönetici 20. → TP'de `/api/v1/crm/stock-kpi` gerekir.
  - **Diğer:** Hedefe yönelim = sektör 0,5 + asgari büyüklük 0,5, tutar ağırlıklı · Aktivite hedefi kişi bazında (varsayılan 20; ziyaret 1, randevu 1, yeni fırsat 2) · Prim defteri + değerlendirmeler ad yerine e-posta anahtarı (taşıma aracı) · Kişiye özel Tam Prim (yıl bazında, boşsa departman).
  - **Sıra:** (1) 1–6 kesin hata düzeltmeleri (2026 kapanmadan) → (2) CRM-içi değişiklikler 2027 öncesi → (3) TP bağımlı ölçümler 2027 Q1.
  - **(1) TAMAMLANDI (9 Aralık):** çeyrek kaydı çeyreğin son ayı verisiyle (`_qEndPeriod`/`prQ`) · kayıt başarısızsa ✅ yok, defter yalnız başarıda güncellenir · `state.profitStatus` — kâr verisi yoksa karlılık hedefli kişide kayıt kapalı · görev oranı payda 0 → null · `_pTaskOnTimeBy` (tahsilat/fatura/sipariş/vergi: YTD + geciken açık paydada + null) · `siteOwnedProjects(name,onlyActive,period)` yıl filtresi + İSG/kalite raporları YTD.
  - **(2) TAMAMLANDI (9 Aralık, CRM):** `EVAL_CRITERIA_2027` + `evalCriteriaFor(dept, yıl)` (2026 eski yapıyla kapanır) · `personelGorevDisiplin` · `teklif_katki` (`_teklifKatkiWonYtd`, hedef = Hedefler bireysel satış hedefi, aşım dahil) · `ilk_cozum` oto (30 gün aynı müşteride tekrar arıza yok) · `isg_disiplin` (uygunsuzluğa "Kapatma tarihi" alanı; ≤7 gün) · `yasal_takvim` · 2027 aktivite (kişi hedefi `targets.activityReps`, ziyaret 1/randevu 1/fırsat 2) · 2027 hedefe yönelim (sektör 0,5 + büyüklük 0,5, tutar ağırlıklı) · 2027 teklif takip/keşif (`_pPropOnTime`: yalnız bu yıl, vade boşsa talep+7) · kişiye özel Tam Prim (`users.primBaseByYear`, bordroda kaynak) · e-posta anahtarı (`personEmail`, `_evalWho/_evalMatch`, defter e-posta anahtarı + ad kaydı birleşir, `evalEmailBackfill` yönetici oturumunda tek sefer) · manuel kriter hatırlatma görevi kriter yapısından üretilir.
    - Geçici ölçümler (Faz 3'e kadar): termin uyumu / km taşı = proje-saha görevleri vadesinde; bütçe & işçilik kalitesi mevcut ölçüm; malzeme verimi, teknik doğruluk, stok 3 kriteri manuel.
    - Son Gönderim Tarihi formda zaten zorunluydu (taslak); otomatik açılan taleplerde boşsa ölçüm talep+7 gün sayar.
    - **İSG kapatma (karar A, 9 Aralık):** proje → Saha Raporu → "🦺 İSG Uygunsuzlukları": saha sorumlusu notla kapatır (`frIsgClose`, `safetyClosures.iN` + `safetyLastClosure`, sunucu saati `atTs`); yönetici geri alır (`frIsgReopen`). Kural `frClosureOk`: yalnız yeni kapatma eklenir, başka alan değişmez, kapatan = saha sorumlusu. Puan: rapor tarihinden ≤7 gün içinde kaydedilen kapatma; açık ve 7 günü dolmamış olan hesaba girmez. Fotoğraf eki YOK (yalnız not).
    - **firestore.rules (personEmail okuma + frClosureOk) Console'da YAYINLANDI (9 Aralık 13:05; 159. satırda frClosureOk doğrulandı).** Yayınlanmazsa ad değişen çalışan Performansım'da kaydını göremez (ad eşleşmesi çalışmaya devam eder).
    - Hedefler (reps/serviceReps/profitReps/activityReps) artık E-POSTA anahtarlı (9 Aralık) — ad değişse de hedef korunur.
  - **(3) FAZ 3 (9 Aralık, CRM + Teklif Programı):** kullanıcı kararları: bütçe = teklif net maliyeti vs (onaylı sevk stok maliyeti + saha raporu "Harcama"); sevk süresi = yeni SEVK TALEBİ (istenen gün); revizyon nedeni = açan seçer, yönetici düzeltir; nedenler 4'e indirildi (Müşteri talebi [kapsam dahil] / Fiyat-kur / İç hata / Diğer) — puanı yalnız İç hata düşürür.
    - TP: `QuotationRevision.revisionReason*` + `StockShipmentRequest` (migration `20261209120000_revision_reason_shipment_request`); Revize Et → neden penceresi (zorunlu), Revizyon Geçmişi'nde neden rozeti + yönetici "Nedeni düzelt" (PATCH); `/api/v1/crm/shipment-request` (GET/POST/PATCH), `/api/v1/stock/shipment-requests` (depo sevk ekranında "Açık sevk talepleri"), sevk hazırlanınca en eski açık talep karşılanır (iptal edilen sevk talebi yeniden açar); `/api/v1/crm/perf-kpi?year=`.
    - CRM: `loadPerfKpi`/`perfKpiFor` (yıl bazında; yüklenemezse kriter null + `kpiMissing` → prim kaydı kapalı) · `termin_uyum`/`km_tasi` = `_ipScheduleScore` (İLK PROGRAM temel; süren proje SPI, kapanan proje plan süre ÷ gerçek süre) · `proje_butce` 2027 · `teknik_dogruluk` = 1 − İç hata ÷ teklif · stok: `sayim_dogruluk` (birebir satır oranı), `sevk_sure` (istenen güne kadar hazırlanan), `mal_kabul` (geliş + 2 gün içinde kayıt) — depo bölümü ortak ölçüsü · Proje → Formlar → "📦 Sevk Talepleri" (talep + depoya görev; hazırlanınca görev kendiliğinden kapanır).
    - **Manuel kalanlar:** malzeme verimi (stok sistemi metrajı aşan sevke izin vermediği için fire görünmez), işçilik kalitesi mevcut ölçümle (kabul tutanağı eksikleri ayrı veri değil), depo düzeni, evrak.
    - İlk programı (Rev 0) plan anlık görüntüsü olmadan kaydedilmiş projelerde termin ölçülmez (null).
  - **Kesin hatalar (9 Aralık analizi):** çeyrek kaydı seçili aya göre (13399) · kayıt hatasında ✅ (13426) · kâr verisi gelmezse karlılık sessizce düşer · görev %0 tuzağı (8810/8971) · tahsilat/fatura/sipariş pencere yok + %0 (8993–9024) · saha kriterlerinde yıl filtresi yok (9088).
- [ ] **Teknik servis ↔ satış kâr marjı ayrımı — ERTELENDİ** (kullanıcı kararı, 25 Kasım; kullanıcı açmadan başlanmaz): (1) servis marjı hedefi + ciro ağırlıklı birleşik kriter [öneri, yalnız CRM]; (2) ayrı "Servis karlılığı" kriteri (ağırlıklar yeniden dağıtılır); (3) proje ↔ ürün/sistem ayrımı (Teklif Programı'nda alan + migration + profit ucu, sonra)
- [ ] Çalışan Performansım sekmesi canlı tarayıcıda **gerçek kullanıcıyla test** edilmedi
- [ ] Ahsen TEKE ve diğer saha/proje/muhasebe personeli için **N/A kriter** işaretlemesi yapılmalı
- [ ] 10 kopya değerlendirme kaydı (Erkan KARACAKALE / 2026-07) **Admin → Kopya temizle** aracıyla silinmeli
- [ ] Yeni veri kapsamı kapısı mevcut personelde **primi düşürebilir/sıfırlayabilir** — kullanıcı bilgilendirilmeli

---

## 🏷️ Versiyon ve Yapılandırma

| Alan | Değer |
|---|---|
| **CRM_BUILD** | `'25Kas-EVAL1'` |
| **Aktif dal** | `main` (doğrudan commit) |
| **GitHub Pages yayın** | ~1–3 dk |
| **Teklif Programı** | Vercel otomatik deploy |

### Önemli Sabitler
- `ALERT_B_CUTOFF` = `'2026-11-18'` (teklif uyarıları B kuralı başlangıcı)
- `IP_OZELLIK_TARIHI` = `'2026-11-18'` (iş programı özelliği devreye giriş tarihi)
- `PROPOSALSTALE_CUTOFF` = `'2026-10-14'` (teklifsiz fırsat uyarı başlangıcı)

---

## 🔗 Referanslar

- **Geliştirme geçmişi (tüm Kasım 2026 + Mayıs–Ekim):** [`progress-arsiv-2026.md`](progress-arsiv-2026.md)
- **CRM teknik kurallar:** [`CLAUDE.md`](CLAUDE.md)
- **Teklif Programı entegrasyon:** `A-PRO TEKLİF PROGRAMI/docs/crm-integration.md`
- **Proje haritası:** `CLAUDE-HAZIRLANAN PROJE DATABASE/PROJE-HARITASI.md`
