# Zenit: Uzay Keşif Sitesi

- **Canlı site:** https://yakupcicek.com
- **GitHub deposu:** https://github.com/yakupab23/zenit-uzay-kesif

CEN303 dersi final projesi. Yalnızca HTML, CSS ve saf JavaScript ile yapıldı; framework ya da kütüphane kullanılmadı.

## Sitenin amacı

Zenit; Güneş Sistemi'ni, tarihî uzay görevlerini ve güncel uzay haberlerini tek yerde toplayan, Türkçe bir uzay keşif sitesidir. Amacı, uzaya meraklı herkesin gezegenleri karşılaştırabileceği, uzay tarihini sırasıyla izleyebileceği ve son gelişmeleri takip edebileceği sade ama etkileyici bir deneyim sunmaktır.

Adını gökbilimdeki **zenit** (başucu noktası) teriminden alır: gözlemcinin tam tepesinde, ufuktan 90 derece yukarıda bulunan nokta. Kelimenin kökeni Arapça *semtü'r-re's* (başın yönü) ifadesine dayanır. Ana sayfadaki "Göğün tepesi" başlığı da buradan gelir.

## Sayfalar

| Sayfa | Açıklama |
|---|---|
| [Ana Sayfa](index.html) | Siteyi tanıtan giriş bölümü, öne çıkan gezegenler, son dört haber ve uzay tarihinden üç dönüm noktası. |
| [Gezegenler](gezegenler.html) | Sekiz gezegen ve Plüton'un kartları. Arama, türe göre filtreleme, sıralama, detay penceresi ve favorilere ekleme içerir. |
| [Haberler](haberler.html) | Spaceflight News API'den gelen güncel haberler. Arama, haber sitesine göre filtreleme ve "daha fazla yükle" düğmesi vardır. |
| [Görevler](gorevler.html) | 1957'den 2022'ye 18 uzay görevinin zaman çizelgesi. Onlu yıla ve ajansa göre filtrelenebilir. |
| [İletişim](iletisim.html) | Doğrulamalı gözlem bildirim formu. Taslak tarayıcıda saklanır. Sunucu olmadığı için gönderim taklit edilir, veriler hiçbir yere iletilmez. |

## Gereksinimler ve karşılandıkları yerler

Satır bağlantılarına tıklayınca ilgili kod GitHub'da açılır.

### HTML

| Gereksinim | Dosya ve satır |
|---|---|
| En az 3 ayrı sayfa (5 sayfa) | [index.html](index.html), [gezegenler.html](gezegenler.html), [haberler.html](haberler.html), [gorevler.html](gorevler.html), [iletisim.html](iletisim.html) |
| Tüm sayfalarda ortak gezinme menüsü | [index.html, 44. satır](index.html#L44); diğer dört sayfada da 44. satır |
| `header` | [index.html, 37. satır](index.html#L37); diğer dört sayfada da 37. satır |
| `nav` | [index.html, 44. satır](index.html#L44) (ana menü), [index.html, 174. satır](index.html#L174) (alt menü) |
| `main` | [index.html, 74. satır](index.html#L74); diğer dört sayfada da 74. satır |
| `section` | [index.html, 75. satır](index.html#L75), [gezegenler.html, 101. satır](gezegenler.html#L101) |
| `article` | [iletisim.html, 175. satır](iletisim.html#L175); kartlarda [js/gezegenler.js, 97. satır](js/gezegenler.js#L97), [js/haberler.js, 81. satır](js/haberler.js#L81), [js/gorevler.js, 105. satır](js/gorevler.js#L105) |
| `footer` | [index.html, 167. satır](index.html#L167), [gezegenler.html, 188. satır](gezegenler.html#L188), [haberler.html, 143. satır](haberler.html#L143), [gorevler.html, 136. satır](gorevler.html#L136), [iletisim.html, 199. satır](iletisim.html#L199) |
| Her sayfada meta viewport | [index.html, 5. satır](index.html#L5); diğer dört sayfada da 5. satır |
| Doğrulama nitelikleri olan form | [iletisim.html, 103. satır](iletisim.html#L103) |
| `required` ve `minlength` | [iletisim.html, 109. satır](iletisim.html#L109), [iletisim.html, 149. satır](iletisim.html#L149) |
| `type="email"` | [iletisim.html, 115. satır](iletisim.html#L115) |
| Görsellerde anlamlı alt metni | [index.html, 40. satır](index.html#L40), [index.html, 95. satır](index.html#L95); dinamik görsellerde [js/gezegenler.js, 109. satır](js/gezegenler.js#L109), [js/haberler.js, 92. satır](js/haberler.js#L92) |

### CSS

| Gereksinim | Dosya ve satır |
|---|---|
| Tek harici stil dosyası | [css/style.css](css/style.css); bağlandığı yer [index.html, 17. satır](index.html#L17), diğer dört sayfada da 17. satır |
| Flexbox | [css/style.css, 162. satır](css/style.css#L162) (sayfa düzeni), [css/style.css, 570. satır](css/style.css#L570) (üst çubuk) |
| CSS Grid | [css/style.css, 1752. satır](css/style.css#L1752) (gezegen kartları), [css/style.css, 2500. satır](css/style.css#L2500) (haber kartları) |
| Medya sorgusu: tablet | [css/style.css, 4181. satır](css/style.css#L4181) (`min-width: 600px`) |
| Medya sorgusu: masaüstü | [css/style.css, 4334. satır](css/style.css#L4334) (`min-width: 1024px`); temel stiller telefon içindir |
| Mobilde açılıp kapanan menü | [css/style.css, 709. satır](css/style.css#L709) (kapalı), [css/style.css, 725. satır](css/style.css#L725) (açık), [js/ortak.js, 44. satır](js/ortak.js#L44) (düğme) |
| CSS değişkenleri (`:root`) | [css/style.css, 29. satır](css/style.css#L29); aydınlık tema değerleri [css/style.css, 104. satır](css/style.css#L104) |
| `transition` | [css/style.css, 173. satır](css/style.css#L173), [css/style.css, 722. satır](css/style.css#L722) |
| Animasyon (`@keyframes`) | [css/style.css, 419. satır](css/style.css#L419) (yıldızlar), [css/style.css, 1868. satır](css/style.css#L1868) (kart girişi) |
| `:hover` durumları | [css/style.css, 225. satır](css/style.css#L225), [css/style.css, 1770. satır](css/style.css#L1770) |
| `:focus` durumları | [css/style.css, 230. satır](css/style.css#L230), [css/style.css, 1547. satır](css/style.css#L1547) |
| Hareket azaltma tercihine uyum (ek) | [css/style.css, 4944. satır](css/style.css#L4944) |

### JavaScript: DOM ve olaylar

| Gereksinim | Dosya ve satır |
|---|---|
| Harici `.js` dosyası | [js/](js/) klasöründe 8 dosya; bağlandığı yer [index.html, 18. satır](index.html#L18) |
| `click` olayı | [js/ortak.js, 140. satır](js/ortak.js#L140) (tema düğmesi) |
| `input` olayı | [js/gezegenler.js, 269. satır](js/gezegenler.js#L269) (arama) |
| `submit` olayı | [js/iletisim.js, 377. satır](js/iletisim.js#L377) (form) |
| Diğer olaylar | [js/gezegenler.js, 290. satır](js/gezegenler.js#L290) (`change`), [js/ortak.js, 56. satır](js/ortak.js#L56) (`keydown`), [js/ortak.js, 308. satır](js/ortak.js#L308) (`scroll`) |
| JSON verisinden `createElement` ile öğe oluşturma | [js/veri.js, 72. satır](js/veri.js#L72) (yardımcı fonksiyon); [js/gezegenler.js, 157. satır](js/gezegenler.js#L157) (gezegenler), [js/haberler.js, 157. satır](js/haberler.js#L157) (haberler), [js/gorevler.js, 92. satır](js/gorevler.js#L92) (görevler) |
| Arama | [js/gezegenler.js, 188. satır](js/gezegenler.js#L188), [js/haberler.js, 179. satır](js/haberler.js#L179) |
| Filtreleme | [js/gezegenler.js, 179. satır](js/gezegenler.js#L179) (tür), [js/haberler.js, 176. satır](js/haberler.js#L176) (haber sitesi), [js/gorevler.js, 184. satır](js/gorevler.js#L184) (onlu yıl), [js/gorevler.js, 187. satır](js/gorevler.js#L187) (ajans) |
| `classList` ile karanlık/aydınlık mod | [js/ortak.js, 141. satır](js/ortak.js#L141); sayfa açılışında [js/baslangic.js, 26. satır](js/baslangic.js#L26) |
| `classList` ile menü | [js/ortak.js, 38. satır](js/ortak.js#L38) |

### JavaScript: veri

| Gereksinim | Dosya ve satır |
|---|---|
| `fetch` + `async/await` | [js/veri.js, 42. satır](js/veri.js#L42), [js/veri.js, 47. satır](js/veri.js#L47) |
| Yerel JSON'dan veri çekme (`data/data.json`) | [js/gezegenler.js, 621. satır](js/gezegenler.js#L621), [js/gorevler.js, 440. satır](js/gorevler.js#L440), [js/anasayfa.js, 40. satır](js/anasayfa.js#L40) |
| API'den veri çekme (Spaceflight News API) | [js/haberler.js, 424. satır](js/haberler.js#L424), [js/anasayfa.js, 360. satır](js/anasayfa.js#L360) |
| Yükleniyor durumu | [js/veri.js, 111. satır](js/veri.js#L111); kullanımı [js/haberler.js, 420. satır](js/haberler.js#L420) |
| Hata durumu ("Tekrar dene" düğmesiyle) | [js/veri.js, 148. satır](js/veri.js#L148); kullanımı [js/haberler.js, 444. satır](js/haberler.js#L444) |
| `localStorage` (okuma ve yazma) | [js/veri.js, 194. satır](js/veri.js#L194), [js/veri.js, 203. satır](js/veri.js#L203) |
| Saklananlar | [js/gezegenler.js, 465. satır](js/gezegenler.js#L465) (favori gezegenler), [js/ortak.js, 142. satır](js/ortak.js#L142) (tema tercihi), [js/iletisim.js, 248. satır](js/iletisim.js#L248) (form taslağı) |

### JavaScript: form

| Gereksinim | Dosya ve satır |
|---|---|
| Gönderimde `preventDefault` | [js/iletisim.js, 378. satır](js/iletisim.js#L378) |
| JavaScript ile doğrulama | [js/iletisim.js, 83. satır](js/iletisim.js#L83) (alan kuralları), [js/iletisim.js, 174. satır](js/iletisim.js#L174) (tüm alanların kontrolü) |
| Hata mesajı ilgili alanın yanında | [js/iletisim.js, 157. satır](js/iletisim.js#L157); mesaj alanı [iletisim.html, 110. satır](iletisim.html#L110) |
| Başarılı gönderimde geri bildirim | [js/iletisim.js, 319. satır](js/iletisim.js#L319); başarı kartı [iletisim.html, 175. satır](iletisim.html#L175) |

### Güvenli kodlama

| Gereksinim | Dosya ve satır |
|---|---|
| Kullanıcı girdisi ekrana `textContent` ile yazılır, `innerHTML` ile yazılmaz | Form girdisi: [js/iletisim.js, 321. satır](js/iletisim.js#L321); ortak öğe oluşturucu: [js/veri.js, 77. satır](js/veri.js#L77); API metni: [js/haberler.js, 129. satır](js/haberler.js#L129). `innerHTML` hiçbir dosyada kullanılmaz |
| API anahtarı gerektiren servis kullanılıyorsa anahtar herkese açık depoya konmaz (anahtarsız API tercih edin) | Anahtarsız Spaceflight News API kullanılır, depoda anahtar yoktur: [js/haberler.js, 15. satır](js/haberler.js#L15) |

### Kod yönetimi

| Gereksinim | Nerede |
|---|---|
| GitHub deposu | https://github.com/yakupab23/zenit-uzay-kesif |
| Düzenli ve anlamlı commit mesajları | [Commit geçmişi](https://github.com/yakupab23/zenit-uzay-kesif/commits/main) (50'den fazla Türkçe commit) |
| Düzenli klasör yapısı (css/, js/, img/) | [css/](css/), [js/](js/), [img/](img/); ayrıntısı [Klasör yapısı](#klasör-yapısı) bölümünde |
| Açıklayıcı değişken ve fonksiyon adları | Fonksiyonlar: `favoriDegistir` [js/gezegenler.js, 454. satır](js/gezegenler.js#L454), `onlukFiltreleriniOlustur` [js/gorevler.js, 232. satır](js/gorevler.js#L232), `haberleriYukle` [js/anasayfa.js, 352. satır](js/anasayfa.js#L352); değişkenler: `aramaKutusu` [js/gezegenler.js, 38. satır](js/gezegenler.js#L38), `dahaFazlaDugmesi` [js/haberler.js, 28. satır](js/haberler.js#L28) |

## Kullanılan API ve veri kaynakları

- **Haberler:** [Spaceflight News API](https://api.spaceflightnewsapi.net/v4/articles/). API anahtarı gerektirmez.
- **Gezegen ve görev verileri:** [data/data.json](data/data.json). Gezegenler [data/data.json, 7. satır](data/data.json#L7), görevler [data/data.json, 243. satır](data/data.json#L243) itibarıyla başlar.
  - Gezegen verileri [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) sayfasından alındı.
  - Her görevin kaynağı (NASA, ESA, ISRO, CAS) dosyada kendi `kaynak` alanında yazılıdır.
- **Gezegen görselleri:** [NASA Image and Video Library](https://images.nasa.gov/)

  | Gezegen | Kaynak |
  |---|---|
  | Merkür | [PIA15162](https://images.nasa.gov/details/PIA15162) |
  | Venüs | [PIA23791](https://images.nasa.gov/details/PIA23791) |
  | Dünya | [as17-148-22727](https://images.nasa.gov/details/as17-148-22727) |
  | Mars | [PIA00407](https://images.nasa.gov/details/PIA00407) |
  | Jüpiter | [PIA02873](https://images.nasa.gov/details/PIA02873) |
  | Satürn | [PIA06193](https://images.nasa.gov/details/PIA06193) |
  | Uranüs | [PIA18182](https://images.nasa.gov/details/PIA18182) |
  | Neptün | [PIA01492](https://images.nasa.gov/details/PIA01492) |
  | Plüton | [PIA20291](https://images.nasa.gov/details/PIA20291) |

- **Yazı tipleri:** [Google Fonts](https://fonts.google.com/): [Syne](https://fonts.google.com/specimen/Syne) (başlıklar), [Manrope](https://fonts.google.com/specimen/Manrope) (metin), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) (veri etiketleri)

## Ekran görüntüleri

### Ana sayfa

| Koyu tema | Aydınlık tema |
|---|---|
| ![Ana sayfa, masaüstü, koyu tema](ekran-goruntuleri/anasayfa-masaustu.png) | ![Ana sayfa, masaüstü, aydınlık tema](ekran-goruntuleri/anasayfa-masaustu-aydinlik.png) |

### Gezegenler

| Genel görünüm | Filtre seçili | Detay penceresi |
|---|---|---|
| ![Gezegenler sayfası, masaüstü](ekran-goruntuleri/gezegenler-masaustu.png) | ![Kayaç gezegenler filtresi seçili kart ızgarası](ekran-goruntuleri/gezegenler-filtre-masaustu.png) | ![Satürn'ün detay penceresi](ekran-goruntuleri/gezegenler-detay-masaustu.png) |

### Haberler

| Genel görünüm | Haber listesi |
|---|---|
| ![Haberler sayfası, masaüstü](ekran-goruntuleri/haberler-masaustu.png) | ![Haber kartlarının listesi](ekran-goruntuleri/haberler-liste-masaustu.png) |

### Görevler

| Genel görünüm | Zaman çizelgesi |
|---|---|
| ![Görevler sayfası, masaüstü](ekran-goruntuleri/gorevler-masaustu.png) | ![Zaman çizelgesinin orta bölümü](ekran-goruntuleri/gorevler-cizelge-masaustu.png) |

### İletişim

| Genel görünüm | Hata mesajları |
|---|---|
| ![İletişim sayfası, masaüstü](ekran-goruntuleri/iletisim-masaustu.png) | ![Boş gönderilen formda alanların altındaki hata mesajları](ekran-goruntuleri/iletisim-hatalar-masaustu.png) |

### Telefon

| Ana sayfa | Açık menü | Gezegenler |
|---|---|---|
| ![Ana sayfa, telefon](ekran-goruntuleri/anasayfa-telefon.png) | ![Hamburger menü açık, telefon](ekran-goruntuleri/anasayfa-menu-telefon.png) | ![Gezegenler sayfası, telefon](ekran-goruntuleri/gezegenler-telefon.png) |

| Haberler | Görevler | İletişim |
|---|---|---|
| ![Haberler sayfası, telefon](ekran-goruntuleri/haberler-telefon.png) | ![Görevler sayfası, telefon](ekran-goruntuleri/gorevler-telefon.png) | ![İletişim sayfası, telefon](ekran-goruntuleri/iletisim-telefon.png) |

## Klasör yapısı

```
├── index.html            Ana sayfa
├── gezegenler.html       Gezegenler
├── haberler.html         Haberler
├── gorevler.html         Görevler
├── iletisim.html         İletişim
├── favicon.ico
├── css/
│   └── style.css         Tek stil dosyası
├── js/
│   ├── baslangic.js      Temayı sayfa çizilmeden uygular
│   ├── veri.js           Ortak veri çekme, localStorage ve DOM yardımcıları
│   ├── ortak.js          Menü, tema ve kaydırma efektleri
│   ├── anasayfa.js
│   ├── gezegenler.js
│   ├── haberler.js
│   ├── gorevler.js
│   └── iletisim.js
├── data/
│   └── data.json         Gezegen ve görev verileri
├── img/                  Logo ve gezegen görselleri
└── ekran-goruntuleri/    README görselleri
```

## Yapay Zekâ ve Kaynak Kullanımı

Bu projeyi, ödev kurallarının izin verdiği şekilde yapay zekâ araçlarıyla birlikte geliştirdim. Projenin yönünü, kapsamını ve tüm kararlarını ben belirledim; kodlamada Claude Code'u (Anthropic) bir geliştirme aracı olarak kullandım.

### Proje yönetimi ve kararlar
- **Konu ve kimlik:** Konuyu seçtim, siteye "Zenit" adını verdim. Ana sayfa başlığını birkaç turda değiştirerek ("Evreni keşfet" ve "Başını kaldır." yerine) "Göğün Tepesi." başlığında karar kıldım.
- **Planlama:** Ödev gereksinimlerinden çıkarılan sayfa planını inceledim; eksik ve çelişkili noktaları (footer içeriği, kırılma noktaları, gezegen görselleri) düzelttirdim.
- **Teknik kararlar:** JavaScript'in ES modülü yerine klasik betik olarak yüklenmesi (site zip'ten açıldığında da çalışsın diye), veri yüklenemezse yedek dosya yerine "Tekrar dene" düğmeli hata kutusu gösterilmesi, Plüton'un "cüce gezegen" kategorisinde yer alması ve haberlerin kaynak dilinde gösterilmesi gibi kararları ben verdim.
- **Tasarım yönetimi:** Önerilen tasarım yönleri arasından koyu "buzlu cam + HUD" temasını seçtim. Sitenin "şablon gibi" durduğunu fark edip tasarımı eleştirtip yeniden düzenlettim; beğenmediğim aydınlık temayı "Yıldız Atlası" konseptiyle baştan yaptırdım; mobil görünümdeki sorunları tespit edip düzelttirdim.
- **Test ve kontrol:** Her adımın sonunda siteyi telefonda ve masaüstünde test ettim; onaylamadığım hiçbir adıma geçilmedi.

### Yayına alma ve altyapı
- yakupcicek.com alan adını aldım, Cloudflare'e bağladım ve DNS ayarlarını yaptım.
- GitHub deposunu Cloudflare'e bağlayarak her push'ta otomatik güncellenen yayın düzenini kurdum.
- Git ve GitHub CLI kurulumunu ve yapılandırmasını yaptım.

### Yapay zekâ araçlarının kullanımı
- **Claude Code:** Verdiğim kararlar doğrultusunda HTML, CSS ve JavaScript kodunu Claude Code'a yazdırdım. Erişilebilirlik ve ekran genişliği testlerinde, README'deki satır numaralarının bulunmasında ve ekran görüntülerinin alınmasında da kullandım.
- **Gemini:** Logoyu, hazırladığım tarif doğrultusunda Gemini ile ürettim.

### Diğer kaynaklar
- **Görseller:** Gezegen görselleri NASA'nın kamu malı görsellerinden alındı (kaynak adresleri yukarıda).
- **Veri:** Haberler Spaceflight News API'den (anahtarsız) çekiliyor; gezegen ve görev verileri NASA kaynaklı bilgilerle hazırlanan data/data.json dosyasında.
- **Yazı tipleri:** Google Fonts (Syne, Manrope, JetBrains Mono).
- Hazır şablon veya CSS/JS kütüphanesi kullanılmadı.
