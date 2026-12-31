# CRM: ayrı malzeme ve işçilik hakediş dosyası — tasarım (31.12.2026, KOD YAZILMADI)

Teklif Programı ucu iki dosyada ek `files: [{id, mode, url, periods}]` döner; `url` / `periods` ilk dosyanındır. Tek dosyada yanıt eskisiyle aynıdır.

- **Okuma (`hkTpLoad`):** `files` varsa dönemler tek listede toplanır, her döneme `dosya` (mode) ve `fileUrl` yazılır. `files` yoksa davranış değişmez.
- **Kayıt yuvası = ay + dosya:** aynı ayda öbür dosyanın bağlı kaydı varsa ikinci kayıt `hk_YYYY-AA_malzeme` / `_iscilik` kimliğiyle açılır. Aynı dosyanın bağlı, dosyası bilinmeyen (kayıp) ya da elle gönderilmiş/tutarlı kayıt varsa dokunulmaz. Tek ortak yardımcı: `_hkOtoBagla`, `hkMonthOptions`, `hkLink`.
- **Tuzak:** `_hkOtoBagla` ve `hkLink` ayın BÜTÜN kayıtlarını siliyor (`r.period!==ay`); yalnız devralınan kayıt `id` ile çıkarılmalı.
- **Fatura görevi (`hkFaturaGorev`):** anahtar aya bağlı; ikinci kayıtta kayıt kimliğinden türetilmeli (`hk_2026-10` için eski anahtar AYNI kalır).
- **Kümülatif (`hkKumText`):** yalnız aynı dosyanın dönemleri toplanır.
- **Açma (`openHakedisWithSSO`):** adres dönemin kendi `fileUrl`'inden kurulur.
- **Ekran:** iki dosyada "Malzeme" / "İşçilik" ayrı satır düğmeler; kayıt, görev başlığı ve bağlanmamış dönem listesinde tür adı.
- **Uyarılar:** `projHakedisUyari`, `projGorevUyarilari` (ayın tek kaydını `find` ile alıyor), `projKapanisUyarilari` iki kaydı da görmeli.
- **Sabitleme:** faturalanmış kayıt değişmez; dosya adı yalnız gösterimde dönemden okunur.
- **Testler:** `tests/hakedis-tp-test.js` ve `tests/proj-uyari-test.js`; önce kırmızı test. Kural `CLAUDE.md` HAKEDİŞ KURALLARI'na ve `KULLANIM_KILAVUZU.md`'ye eklenir.
