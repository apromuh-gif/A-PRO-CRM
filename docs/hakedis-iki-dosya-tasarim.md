# CRM: ayrı malzeme ve işçilik hakediş dosyası — kurallar (31.12.2026)

Teklif Programı ucu iki dosyada ek `files: [{id, mode, url, periods}]` döner; `url` / `periods` ilk dosyanındır. `mode` ilk dosyanın türüdür.

- **Okuma (`hkTpLoad`):** `files` varsa dönemler tek listede toplanır, her döneme `dosya` (mode) ve `fileUrl` yazılır. `files` yoksa ve `mode` tek taraflıysa dönemler yalnız `dosya` taşır (düğmeler tek satır kalır); malzeme + işçilik dosyasında `dosya` yazılmaz.
- **Kayıt yuvası = ay + dosya:** aynı ayda öbür dosyanın bağlı kaydı varsa ikinci kayıt `hk_YYYY-AA_malzeme` / `_iscilik` kimliğiyle açılır. Aynı dosyanın bağlı, dosyası bilinmeyen (kayıp) ya da elle gönderilmiş/tutarlı kayıt varsa dokunulmaz. Tek kural `_hkYuva`; `_hkOtoBagla`, `hkMonthOptions` ve `hkLink` onu kullanır.
- **Tuzak:** ayın BÜTÜN kayıtları süzülerek (`r.period!==ay`) silinmez; yalnız devralınan boş kayıt çıkarılır, yoksa öbür dosyanın kaydı kaybolur.
- **Fatura görevi (`hkFaturaGorev`):** anahtar aya bağlı; ikinci kayıtta kayıt kimliğinden türetilir (`hk_2026-10` için eski anahtar AYNI kalır).
- **Kümülatif (`hkKumText`):** yalnız aynı dosyanın dönemleri toplanır.
- **Açma (`openHakedisWithSSO`):** adres dönemin kendi `fileUrl`'inden kurulur.
- **Ekran:** iki dosyada "Malzeme" / "İşçilik" ayrı satır düğmeler; kayıt, görev başlığı ve bağlanmamış dönem listesinde tür adı.
- **Uyarılar:** `projHakedisUyari`, `projGorevUyarilari` (ayın tek kaydını `find` ile alıyor), `projKapanisUyarilari` iki kaydı da görür.
- **Sabitleme:** faturalanmış kayıt değişmez; dosya adı yalnız gösterimde dönemden okunur.
- **Testler:** `tests/hakedis-tp-test.js` ve `tests/proj-uyari-test.js`.
