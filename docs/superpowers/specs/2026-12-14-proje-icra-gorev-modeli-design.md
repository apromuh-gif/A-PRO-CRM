# Proje İcra Görev Modeli — Sürüm 2 (ONAYLANDI · 1. adım uygulandı: görev yapısı ve aşama kilitleri · 2. adım uygulandı: "Yeni plana geçir" ekranı · kalan: proje bazlı süre planı)

## Amaç
Ofis ve satın alma işleri kazanım günü başlasın; saha ve İdari İşler görevleri iş başına bağlansın; bir aşamaya onsuz yapılamayacak iş bitmeden geçilemesin.

## Yaklaşımlar (aşama kapısı)
| | Kural | Sonuç |
|---|---|---|
| A | Yalnız saha sorumlusunun görevleri kilitler | Malzemesiz montaja geçilir. Elendi (kodda yayınlanmamış hali duruyor). |
| B | Aşamanın tüm görevleri kilitler | Sevkiyat saha hazırlığını durdurur. Elendi. |
| **C** | Her görev, hangi aşamadan önce bitmesi gerektiğini taşır | Seçilen öneri. |

## Kurallar
1. Saha Hazırlık'a geçiş = ekibin sahaya çıktığı gün (İB).
2. Bir aşamaya, onu veya öncesini kilitleyen açık görev varken geçilemez; kime ait olduğu fark etmez. Diğerleri devreder.
3. Ön koşulu bitmeyen görev listede "bekliyor" görünür.
4. Ofis ve saha süreleri **iş günü** (İş Programı'ndaki `ipHolidays` tatil takvimi; arife planlamada tatil sayılır), tedarik süresi **takvim günü**.
5. Süreler varsayılandır, proje bazında değiştirilir ve ilk iş programında teyit edilir.
6. Kazanımda icra başlar. İB ve MB (varsayılan İB+5 iş günü) "İş başı tarihi ve sorumlular" görevinde girilir; tahmini olabilir. İş programı MB'yi netleştirince açık sevkiyat vadeleri güncellenir.
7. Mevcut iki otomatik akış İB'ye bağlanır: aylık hakediş İB'den önce açılmaz; ilk iş programı "icra+7 gün" yerine keşiften sonra açılır.
8. Malzeme ikiye ayrılır: uzun tedarikli (pompa grubu, pano, özel vana) erken onay ve sipariş; genel malzeme (boru, fitting) çizim onayından sonra.
9. Asgari MB = genel sipariş + tedarik süresi + 2 iş günü. Girilen MB bundan erkense uyarı verilir.
10. Projede olmayan iş gerekçeyle "kapsam dışı" işaretlenir. İstisna geçişi yalnız yönetici, yazılı gerekçeyle.
11. Proje kapatma tüm görevleri ister (kesin kabul hariç).

## Görevler ve örnek takvim (10 görev, paralel)
Kazanım 04.01.2027 · tedarik 10 takvim günü · en erken İB 08.02, montaj 15.02. 08–11.03 Ramazan Bayramı. Süreler iş günü.

Kural: birbirini beklemesi gerekmeyen işler kazanım günü birlikte başlar. Aşama şeridi projenin nerede olduğunu gösterir; görevler aşama sırasını beklemeden açılır.

| # | Görev | Kime | Kontrol maddeleri (ara tarih) | Aktif | Vade | Kilitlediği |
|---|---|---|---|---|---|---|
| 1 | İş başlangıcı | Yönetici | sözleşme / iş emri · İB ve MB · sorumlular | 04.01 | 06.01 | Satın Alma |
| 2 | Keşif, tasarım, çizim ve işveren onayı (15 gün) | Proje (saha katılır) | keşif (07.01) · hesap ve malzeme listesi (12.01) · uzun tedarikli model onayı (15.01) · çizim sunumu (18.01) · onay | 04.01 | 25.01 | Montaj |
| 3 | Malzeme satın alma | Satın alma | teklifler (04.01'den itibaren) · uzun tedarikli ekipman siparişi, varsa (19.01) · avans (varsa) · kesin sipariş · tedarikçiden yazılı teslim tarihi | 04.01 | 27.01 | Montaj |
| 4 | Saha planı | Saha sorumlusu | ilk iş programı · taşeron · iş makinesi | 04.01 | 18.01 | Saha Hazırlık |
| 5 | İSG ve saha mobilizasyonu | İdari İşler | İSG, giriş izinleri · konaklama · yemek · ulaşım · araç · ekipman | 25.01 (İB−10) | 04.02 | Saha Hazırlık |
| 6 | Sevkiyat ve teslim takibi | Depo | irsaliye · sayım (ilk parti) | sipariş verilince | 11.02 (beklenen 08.02) | Montaj |
| 7 | Saha teslimi | Saha sorumlusu | teslim tutanağı · güzergâh ve altyapı tespiti | 05.02 | 09.02 | Montaj |
| 8 | İmalat ve montaj | Saha sorumlusu | iş programı kalemleri | 15.02 | 12.03 | Kapanış aşaması |
| 9 | Test ve devreye alma | Saha sorumlusu | basınç testi · devreye alma listesi | 12.03 | 19.03 | Kapanış aşaması |
| 10 | Teslim ve geçici kabul | Saha (as-built: proje) | as-built · eğitim · dosya · tutanak | 19.03 | 30.03 | Proje kapatma |

**Erken sipariş:** standart boru ve fitting, onay beklenmeden malzeme listesinden (12.01) yönetici onayıyla sipariş edilebilir.

**Risk:** 2 numaralı görevin 15 günü işveren onayını da içerir. Onay gecikirse kesin sipariş ve sevkiyat aynı kadar kayar. Uzun tedarik 52 takvim gününü aşarsa devreye alma kayar.

Sevkiyat tek görev türüdür, kısa ve uzun tedarikli tüm malzemeyi kapsar. İlk parti gelince görev kapanır ve Montaj'ın kilidi açılır. Kalan malzeme varsa (uzun tedarikli ekipman dahil) aynı görevin devamı yeni vadeyle açılır; aşama geçişini ve hakedişi kilitlemez, yalnız proje kapatılmadan önce bitmelidir. Eksik ekipman testi etkiliyorsa test görevi onsuz kapatılamaz. Teslim tarihi 12.03'ü aşıyorsa satın alma kapatılırken uyarı çıkar.

Sözleşmedeki iş başı daha geçse yalnız 5–10 ona göre kayar; ofis ve satın alma işleri yine kazanımda başlar.

## Rivulis
Sevkiyat açıkken saha planı ile İSG/mobilizasyon tamamsa Saha Hazırlık'a geçilir; kazı yürür. İlk parti HDPE gelmeden Montaj'a geçilmez.

## Hakediş
Hakediş, yapılan imalat üzerinden parti parti, İB'den sonra her ay alınır. Hiçbir malzeme, görev ya da aşama hakedişi kilitlemez. Son aşamanın adı "Hakediş/Kapanış" yerine **"Kapanış"** olur.

## Proje bazlı görev planı
- Yukarıdaki süreler yalnız **şablon önerisidir**; her projenin kendi planı vardır ve projede saklanır.
- "İş başlangıcı" görevinde İB, MB, tedarik süresi ve ölçek (küçük / orta / büyük) girilir; sistem 10 görevin süre, vade ve sorumlusunu önerir.
- Plan tek ekranda düzeltilir (süre, vade, kişi, kapsam dışı) ve onaylanır; diğer görevler onaydan sonra açılır.
- Sonradan değişiklik: İB/MB kayarsa açılmamış ve açık görevlerin vadeleri yeniden önerilir; elle değiştirilmiş vade korunur, İB/MB ile çelişirse uyarılır.
- Vade değişikliği kim, ne zaman, neden bilgisiyle kaydedilir. Görevi yapan kişi kendi vadesini değiştiremez; gerekçeyle erteleme ister.

## Görev yükünü sınırlayan kurallar
- Kişinin listesinde yalnız **aktif** görevler görünür; "bekliyor" olanlar proje penceresinde kalır.
- Yönetici onayı yalnız üç görevde: malzeme satın alma, test ve devreye alma, teslim ve geçici kabul.
- Görev başına bir ön hatırlatma (vadeden 3 gün önce), gecikince bir yönetici bildirimi.
- Tekrarlayan: aylık tek görev "hakediş ve iş programı güncellemesi" (mevcut 15 günlük revizyon görevinin yerine; İB'den sonra).

## Mevcut aktif projelerin geçişi
Proje başına, yöneticinin onayladığı tek seferlik "Yeni plana geçir" ekranı. Otomatik toplu dönüşüm yapılmaz.
- Her projede 10 görev için seçilir: **tamamlandı** / **devam ediyor** (kişi, vade) / **kapsam dışı**.
- Eski açık görevler karşılık gelen yeni görevin kontrol maddesine taşınır; kayıt silinmez, "yeni plana taşındı" olarak kapanır ve performansa sayılmaz.
- Tamamlanmış görevler olduğu gibi kalır; "tamamlandı" işaretlenen yeni görevler performans puanı üretmez.
- Vadeler bugünden itibaren verilir; geriye dönük gecikmiş görev oluşmaz.
- Projenin aşaması, hakediş kayıtları ve iş programı değişmez.

- Uygulama notu: "tamamlandı" sayılanlar için görev kaydı açılmaz, projede `planDone` tutulur; "sırası gelince" dördüncü seçenektir.

## Uygulama fazları
1. **Kapı:** göreve "kilitlediği aşama" alanı ve kontrol maddeleri; mevcut açık görevlere başlık eşlemesiyle atanır. Yayınlanmamış saha-sorumlusu kapısının yerine geçer; `tests/proj-gate-test.js` yeniden yazılır.
2. **Takvim:** İB/MB alanları, görev açılış pencereleri, "bekliyor" durumu, tatil takvimli vade hesabı (`_bizOffsetDay` tatilleri atlamıyor), yeni şablonlar.

Eski mobilizasyon/İSG kayıtları için: yeni görevlerde `mobilizasyon_` anahtarı ve "İSG / izin dosyası" başlığı kullanılmaz (`_retiredStageTask` kapıdan muaf tutar).
