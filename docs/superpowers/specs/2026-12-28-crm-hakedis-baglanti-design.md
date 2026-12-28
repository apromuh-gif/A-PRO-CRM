# CRM Hakediş sekmesi ↔ Teklif Programı Hakediş — tasarım ve plan

Kullanıcı onayı: 28 Aralık 2026 (seçenek A).

## Amaç
Hakediş Teklif Programı'nda hazırlanır (`/hakedis`), CRM sekmesi takip eder. Tutar tek yerden gelir; hakediş günü, aylık görev, "müşteriye gönderildi" ve tahsilat takibi değişmez.

## Yaklaşımlar
| | Yaklaşım | Sonuç |
|---|---|---|
| **A (seçildi)** | CRM aylık kaydı TP dönemine `id` ile bağlanır | Tek tutar, takip aynı |
| B | Dönemler yalnız ayrı listede | Tutar iki yerde, toplamlar tutmaz |
| C | CRM kayıtları dönemlerden kendiliğinden oluşur | Ekran açılışında yazma; geçmiş dönemlerde yanlış "gönderilmedi" uyarısı |

## Kurallar
- Uç: `GET /api/v1/crm/hakedis?quotationId=` → `{url, periods[{id,no,periodStart,periodEnd,status,currency,amount,netPayable}]}`.
- Eşleme `id` ile; ay önerisi `periodEnd`, kullanıcı değiştirebilir; ayda tek kayıt. Bağlama yalnız tıklamayla.
- Kayda eklenen alanlar: `tpId, tpNo, currency, netPayable` + `amount`. `currency` yoksa ₺ (eski kayıt).
- "Hazırlanıyor"da tutar canlı; "Müşteriye gönderildi" tıklanırken güncel değer kayda sabitlenir (değer alınamazsa gönderilmiş sayılmaz). Sonradan fark çıkarsa uyarı.
- TP durumu yalnız rozet; CRM durumu elle ilerler.
- Bağlı tutar eksi olabilir (gönderilebilir); fatura görevi yalnız tutar > 0 ise açılır. Elle giriş eskisi gibi ₺ ve ≥ 0.
- Toplamlar KDV hariç, döviz bazında ayrı; kur çevrimi yok. Ödenecek tutar yalnız satırda.
- Teklif yok / silinmiş / uç hatası / deneme modunda gerçek teklif: elle akış aynen çalışır.
- Ekran açılışı Firestore'a yazmaz.

## Dokunulacak yerler
- `index.html` "AYLIK HAKEDİŞ KAYITLARI" bloğu: `hkMoney, hkTpQid, hkTpLoad, hkView, hkSumText, hkSummary, hkMonthOptions, hkLink, hkUnlink, openHakedisWithSSO`, `hkAdvance` güncellemesi.
- `index.html` `buildHakedisBlock`, `projKesinHakedisGorevi` açıklaması.
- `tests/hakedis-tp-test.js`, `KULLANIM_KILAVUZU` hakediş bölümü.

## Sınama
Birim testi (blok vm'de çalışır) + yerel sayfada deneme modu. Deneme teklifi "Hazırla"ya alınmaz (numara serisi gerçek hesapla ortak).
