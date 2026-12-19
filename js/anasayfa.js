/* =========================================================
   anasayfa.js: ana sayfa
     1. Canlı görev sayacı (T+SS:DD:SN, sayfa açıldığından beri)
     2. Hero'daki Jüpiter için HUD veri etiketleri (data.json)
     3. Hero görselinde kaydırma parallax'ı
     4. Öne çıkan gezegenler: yatay kayan kart şeridi (data.json)
     5. Son haberler: akış listesi (Spaceflight News API)
     6. Dönüm noktaları: üç görevlik mini zaman çizelgesi (data.json)
   Her bölüm kendi yükleniyor/hata durumunu gösterir; biri
   çalışmazsa diğerleri etkilenmez. Metinler textContent ile yazılır.
   ========================================================= */

(function () {
  "use strict";

  const hareketAzaltSorgusu = window.matchMedia("(prefers-reduced-motion: reduce)");
  const VERI_ADRESI = "data/data.json";
  const HABER_ADRESI = "https://api.spaceflightnewsapi.net/v4/articles/?limit=4";
  const FAVORI_ANAHTARI = "uzay-favoriler";

  /* Ana sayfada gösterilecek gezegenler ve görevler (sırasıyla).
     Kullanıcının favori gezegenleri varsa şeridin başına onlar gelir. */
  const ONE_CIKAN_GEZEGENLER = ["saturn", "mars", "dunya", "neptun", "venus"];
  const SERIT_KART_SAYISI = 5;
  const DONUM_GOREVLERI = ["sputnik-1", "apollo-11", "jwst"];

  const TUR_ADLARI = {
    "kayac": "Kayaç gezegen",
    "gaz-devi": "Gaz devi",
    "buz-devi": "Buz devi",
    "cuce": "Cüce gezegen"
  };

  /* data.json'u bir kez çek, birden çok bölüm aynı sonucu kullansın.
     Hata olursa önbellek temizlenir; "Tekrar dene" yeni istek atar. */
  let veriSozu = null;

  function siteVerisiniGetir() {
    if (!veriSozu) {
      veriSozu = Uzay.veriGetir(VERI_ADRESI).catch((hata) => {
        veriSozu = null;
        throw hata;
      });
    }
    return veriSozu;
  }

  const sayiBicimi = new Intl.NumberFormat("tr-TR");


  /* ---------------------------------------------------------
     1. CANLI GÖREV SAYACI
     --------------------------------------------------------- */
  function sayaciBaslat() {
    const sayac = document.getElementById("gorev-sayaci");
    if (!sayac) {
      return;
    }

    const baslangicZamani = Date.now();

    function ikiHane(sayi) {
      return String(sayi).padStart(2, "0");
    }

    function sayaciGuncelle() {
      const gecenSaniye = Math.floor((Date.now() - baslangicZamani) / 1000);
      const saat = Math.floor(gecenSaniye / 3600);
      const dakika = Math.floor((gecenSaniye % 3600) / 60);
      const saniye = gecenSaniye % 60;
      sayac.textContent = `T+${ikiHane(saat)}:${ikiHane(dakika)}:${ikiHane(saniye)}`;
    }

    sayaciGuncelle();
    // Sekme arka plandayken boşa çalışmasın; geri gelince hemen düzelsin
    setInterval(() => {
      if (!document.hidden) {
        sayaciGuncelle();
      }
    }, 1000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        sayaciGuncelle();
      }
    });
  }


  /* ---------------------------------------------------------
     2. HUD VERİ ETİKETLERİ
     Değerler data.json'daki Jüpiter kaydından gelir. Veri
     yüklenemezse etiketler gösterilmez (görsel süs olduğu için
     burada hata kutusu açılmaz).
     --------------------------------------------------------- */
  function etiketOlustur(metin, siraNo) {
    const oge = Uzay.ogeOlustur("li", `hud-etiket hud-etiket--${siraNo}`);
    oge.appendChild(Uzay.ogeOlustur("span", "hud-etiket__metin", metin));

    const cizgi = Uzay.ogeOlustur("span", "hud-etiket__cizgi");
    const nokta = Uzay.ogeOlustur("span", "hud-etiket__nokta");
    cizgi.setAttribute("aria-hidden", "true");
    nokta.setAttribute("aria-hidden", "true");
    oge.append(cizgi, nokta);

    return oge;
  }

  async function hudEtiketleriniDoldur() {
    const liste = document.getElementById("hud-etiketler");
    if (!liste) {
      return;
    }

    try {
      const veri = await siteVerisiniGetir();
      const jupiter = veri.gezegenler.find((gezegen) => gezegen.id === "jupiter");
      if (!jupiter) {
        return;
      }

      const bilgi = jupiter.veriler;
      const ad = jupiter.ad.toLocaleUpperCase("tr-TR");
      const metinler = [
        `${ad} · ${sayiBicimi.format(bilgi.gunesUzakligiMilyonKm)} MİLYON KM`,
        `${bilgi.uyduSayisi} UYDU · ÇAP ${sayiBicimi.format(bilgi.capKm)} KM`,
        `1 GÜN · ${sayiBicimi.format(bilgi.gunUzunluguSaat)} SAAT`
      ];

      liste.replaceChildren(...metinler.map((metin, i) => etiketOlustur(metin, i + 1)));
    } catch (hata) {
      liste.replaceChildren();   // süs öğesi: sessizce boş bırak
    }
  }


  /* ---------------------------------------------------------
     3. PARALLAX
     Sayfa kaydırıldıkça gezegen daha yavaş yukarı kayar.
     requestAnimationFrame ile kare başına en fazla bir güncelleme.
     --------------------------------------------------------- */
  function parallaxiKur() {
    const katman = document.getElementById("giris-parallax");
    if (!katman || hareketAzaltSorgusu.matches) {
      return;
    }

    let bekleyenKare = false;

    function konumuGuncelle() {
      const kayma = Math.min(window.scrollY, window.innerHeight);
      katman.style.transform = `translate3d(0, ${kayma * 0.25}px, 0)`;
      bekleyenKare = false;
    }

    window.addEventListener("scroll", () => {
      if (!bekleyenKare) {
        bekleyenKare = true;
        window.requestAnimationFrame(konumuGuncelle);
      }
    }, { passive: true });
  }


  /* ---------------------------------------------------------
     4. ÖNE ÇIKAN GEZEGENLER (yatay kayan şerit)
     Kullanıcının favorileri (gezegenler sayfasında yıldızladıkları)
     başa gelir; şerit sabit listeden 5 karta tamamlanır.
     --------------------------------------------------------- */
  function ondalik(deger, basamak) {
    return deger.toLocaleString("tr-TR", {
      minimumFractionDigits: basamak,
      maximumFractionDigits: basamak
    });
  }

  function oneCikanlariSec(gezegenler) {
    const kayitliFavoriler = Uzay.depo.oku(FAVORI_ANAHTARI, []);
    const favoriler = new Set(Array.isArray(kayitliFavoriler) ? kayitliFavoriler : []);
    const kimlikle = new Map(gezegenler.map((gezegen) => [gezegen.id, gezegen]));

    // Favoriler Güneş'e uzaklık sırasıyla, sonra varsayılan liste
    const secilenler = gezegenler.filter((gezegen) => favoriler.has(gezegen.id));
    ONE_CIKAN_GEZEGENLER.forEach((id) => {
      const gezegen = kimlikle.get(id);
      if (gezegen && secilenler.length < SERIT_KART_SAYISI && !secilenler.includes(gezegen)) {
        secilenler.push(gezegen);
      }
    });
    return { secilenler, favoriler };
  }

  function seritKartiOlustur(gezegen, favoriMi, sira) {
    const v = gezegen.veriler;
    const kart = Uzay.ogeOlustur("article", "serit-kart");

    const gorselAlani = Uzay.ogeOlustur("div", "serit-kart__gorsel-alani");
    const gorsel = Uzay.ogeOlustur("img", "serit-kart__gorsel");
    gorsel.src = gezegen.gorsel;
    gorsel.alt = gezegen.alt;
    gorsel.width = 640;
    gorsel.height = 640;
    gorsel.loading = sira < 2 ? "eager" : "lazy";
    gorsel.decoding = "async";
    const siraNo = Uzay.ogeOlustur("span", "serit-kart__sira", String(gezegen.sira).padStart(2, "0"));
    siraNo.setAttribute("aria-hidden", "true");
    gorselAlani.append(gorsel, siraNo);

    if (favoriMi) {
      gorselAlani.appendChild(Uzay.ogeOlustur("span", "serit-kart__favori", "Favorin"));
    }

    const govde = Uzay.ogeOlustur("div", "serit-kart__govde");
    const tur = Uzay.ogeOlustur("p", `tur-etiketi tur-etiketi--${gezegen.tur}`, TUR_ADLARI[gezegen.tur] || gezegen.tur);

    // Başlıktaki bağlantı tüm kartı kaplar (CSS ::after)
    const baslik = Uzay.ogeOlustur("h3", "serit-kart__ad");
    const baglanti = Uzay.ogeOlustur("a", "serit-kart__baglanti", gezegen.ad);
    baglanti.href = `gezegenler.html#gezegen-${gezegen.id}`;
    baslik.appendChild(baglanti);

    const veri = Uzay.ogeOlustur("p", "serit-kart__veri");
    veri.append(
      Uzay.ogeOlustur("span", null, `${ondalik(v.gunesUzakligiMilyonKm, 1)} mn km`),
      Uzay.ogeOlustur("span", null, `${sayiBicimi.format(v.uyduSayisi)} uydu`)
    );

    const git = Uzay.ogeOlustur("span", "serit-kart__git", "İncele");
    git.setAttribute("aria-hidden", "true");
    git.appendChild(Uzay.ogeOlustur("span", "dugme__ok", "→"));

    govde.append(tur, baslik, veri, git);
    kart.append(gorselAlani, govde);
    return kart;
  }

  const serit = document.getElementById("one-cikan-liste");
  const seritGeri = document.getElementById("serit-geri");
  const seritIleri = document.getElementById("serit-ileri");

  /** Şeridin başında/sonunda ilgili düğmeyi devre dışı bırak */
  function seritDugmeleriniGuncelle() {
    const kartVar = serit.querySelector(".serit-kart") !== null;
    const sonaKalan = serit.scrollWidth - serit.clientWidth - serit.scrollLeft;
    seritGeri.disabled = !kartVar || serit.scrollLeft <= 2;
    seritIleri.disabled = !kartVar || sonaKalan <= 2;
  }

  function seridiKaydir(yon) {
    const kart = serit.querySelector(".serit-kart");
    if (!kart) {
      return;
    }
    const aralik = parseFloat(getComputedStyle(serit).columnGap) || 0;
    serit.scrollBy({
      left: yon * (kart.getBoundingClientRect().width + aralik),
      behavior: hareketAzaltSorgusu.matches ? "auto" : "smooth"
    });
  }

  function seritOlaylariniBagla() {
    if (!serit) {
      return;
    }
    seritGeri.addEventListener("click", () => seridiKaydir(-1));
    seritIleri.addEventListener("click", () => seridiKaydir(1));
    serit.addEventListener("scroll", seritDugmeleriniGuncelle, { passive: true });
    window.addEventListener("resize", seritDugmeleriniGuncelle);
  }

  async function oneCikanlariYukle() {
    if (!serit) {
      return;
    }
    Uzay.yukleniyorGoster(serit, 3);
    seritDugmeleriniGuncelle();

    try {
      const veri = await siteVerisiniGetir();
      if (!veri || !Array.isArray(veri.gezegenler) || veri.gezegenler.length === 0) {
        throw new Error("Veri biçimi beklenenden farklı.");
      }

      const { secilenler, favoriler } = oneCikanlariSec(veri.gezegenler);
      serit.replaceChildren(...secilenler.map((gezegen, sira) => seritKartiOlustur(gezegen, favoriler.has(gezegen.id), sira)));
      Uzay.yuklemeyiBitir(serit);

      if (secilenler.some((gezegen) => favoriler.has(gezegen.id))) {
        document.getElementById("one-cikan-aciklama").textContent =
          "Favori gezegenlerin başta. Bir gezegene dokun, ayrıntıları gezegenler sayfasında açılsın.";
      }
      seritDugmeleriniGuncelle();
    } catch (hata) {
      Uzay.hataKutusuGoster(serit, {
        mesaj: "Gezegen verileri yüklenemedi.",
        ipucu: "Siteyi yerel bir sunucuyla veya canlı adresten açmayı deneyin.",
        dosyaIpucu: "Sayfa doğrudan dosyadan açıldığı için veriler yüklenemedi; siteyi yayın adresinden ya da yerel sunucudan açın.",
        tekrarDene: oneCikanlariYukle
      });
      seritDugmeleriniGuncelle();
    }
  }


  /* ---------------------------------------------------------
     5. SON HABERLER (akış listesi)
     --------------------------------------------------------- */
  function akisSatiriOlustur(haber, sira) {
    const satir = Uzay.ogeOlustur("article", "akis-satiri");

    const no = Uzay.ogeOlustur("span", "akis-satiri__no", String(sira + 1).padStart(2, "0"));
    no.setAttribute("aria-hidden", "true");

    const metin = Uzay.ogeOlustur("div", "akis-satiri__metin");
    const ust = Uzay.ogeOlustur("p", "akis-satiri__ust");
    const zaman = Uzay.ogeOlustur("time", "akis-satiri__zaman", Uzay.goreceZaman(haber.published_at));
    zaman.dateTime = haber.published_at;
    ust.append(Uzay.ogeOlustur("span", "akis-satiri__site", haber.news_site || "Bilinmeyen kaynak"), zaman);

    const baslik = Uzay.ogeOlustur("h3", "akis-satiri__baslik");
    const adres = Uzay.guvenliAdres(haber.url);
    if (adres) {
      const baglanti = Uzay.ogeOlustur("a", "akis-satiri__baglanti", haber.title);
      baglanti.href = adres;
      baglanti.target = "_blank";
      baglanti.rel = "noopener noreferrer";
      baglanti.appendChild(Uzay.ogeOlustur("span", "gorsel-gizli", " (yeni sekmede açılır)"));
      baslik.appendChild(baglanti);
    } else {
      baslik.textContent = haber.title;
    }
    metin.append(ust, baslik);

    const gorselAlani = Uzay.ogeOlustur("div", "akis-satiri__gorsel-alani");
    const gorselAdresi = Uzay.guvenliAdres(haber.image_url);
    if (gorselAdresi) {
      const gorsel = Uzay.ogeOlustur("img", "akis-satiri__gorsel");
      gorsel.alt = haber.title;
      gorsel.width = 320;
      gorsel.height = 180;
      gorsel.loading = "lazy";
      gorsel.decoding = "async";
      gorsel.referrerPolicy = "no-referrer";
      gorsel.addEventListener("error", () => gorsel.remove(), { once: true });
      gorsel.src = gorselAdresi;
      gorselAlani.appendChild(gorsel);
    }

    satir.append(no, metin, gorselAlani);
    return satir;
  }

  async function haberleriYukle() {
    const liste = document.getElementById("haber-onizleme-liste");
    if (!liste) {
      return;
    }
    Uzay.yukleniyorGoster(liste, 2);

    try {
      const veri = await Uzay.veriGetir(HABER_ADRESI);
      const haberler = veri && Array.isArray(veri.results)
        ? veri.results.filter((haber) => haber && typeof haber.title === "string" && haber.title.trim())
        : [];
      if (haberler.length === 0) {
        throw new Error("Haber bulunamadı.");
      }
      liste.replaceChildren(...haberler.map(akisSatiriOlustur));
      Uzay.yuklemeyiBitir(liste);
    } catch (hata) {
      Uzay.hataKutusuGoster(liste, {
        mesaj: "Haberler yüklenemedi.",
        ipucu: "İnternet bağlantınızı kontrol edip tekrar deneyin.",
        tekrarDene: haberleriYukle
      });
    }
  }


  /* ---------------------------------------------------------
     6. DÖNÜM NOKTALARI (mini zaman çizelgesi)
     Her görev zaman çizelgesindeki kartına bağlanır:
     gorevler.html#gorev-apollo-11 → o kart açılır.
     --------------------------------------------------------- */
  function ilkCumle(metin) {
    const bitis = metin.search(/[.!?](\s|$)/);
    return bitis === -1 ? metin : metin.slice(0, bitis + 1);
  }

  function donumNoktasiOlustur(gorev, oncekiYil) {
    const yil = Number(gorev.tarih.slice(0, 4));
    const oge = Uzay.ogeOlustur("article", "donum-noktasi");

    if (oncekiYil !== null) {
      // İki dönüm noktası arasındaki süre: çizginin üstünde "+12 yıl"
      oge.appendChild(Uzay.ogeOlustur("p", "donum-noktasi__ara", `${yil - oncekiYil} yıl sonra`));
    }

    const nokta = Uzay.ogeOlustur("span", "donum-noktasi__nokta");
    nokta.setAttribute("aria-hidden", "true");

    const yilYazisi = Uzay.ogeOlustur("p", "donum-noktasi__yil", String(yil));
    const baslik = Uzay.ogeOlustur("h3", "donum-noktasi__ad");
    const baglanti = Uzay.ogeOlustur("a", "donum-noktasi__baglanti", gorev.ad);
    baglanti.href = `gorevler.html#gorev-${gorev.id}`;
    baslik.appendChild(baglanti);

    const tarih = Uzay.ogeOlustur("time", "donum-noktasi__tarih", `${gorev.tarihTuru} · ${Uzay.tarihBicimle(gorev.tarih)}`);
    tarih.dateTime = gorev.tarih;

    const ozet = Uzay.ogeOlustur("p", "donum-noktasi__ozet", ilkCumle(gorev.ozet));

    const git = Uzay.ogeOlustur("span", "donum-noktasi__git", "Görevi aç");
    git.setAttribute("aria-hidden", "true");
    git.appendChild(Uzay.ogeOlustur("span", "dugme__ok", "→"));

    oge.append(nokta, yilYazisi, baslik, tarih, ozet, git);
    return oge;
  }

  async function donumNoktalariniYukle() {
    const liste = document.getElementById("donum-liste");
    if (!liste) {
      return;
    }
    Uzay.yukleniyorGoster(liste, 3);

    try {
      const veri = await siteVerisiniGetir();
      const gorevler = veri && Array.isArray(veri.gorevler) ? veri.gorevler : [];
      const secilenler = DONUM_GOREVLERI
        .map((id) => gorevler.find((gorev) => gorev.id === id))
        .filter(Boolean);
      if (secilenler.length === 0) {
        throw new Error("Görev bulunamadı.");
      }

      let oncekiYil = null;
      const ogeler = secilenler.map((gorev) => {
        const oge = donumNoktasiOlustur(gorev, oncekiYil);
        oncekiYil = Number(gorev.tarih.slice(0, 4));
        return oge;
      });
      liste.replaceChildren(...ogeler);
      Uzay.yuklemeyiBitir(liste);
    } catch (hata) {
      Uzay.hataKutusuGoster(liste, {
        mesaj: "Görev verileri yüklenemedi.",
        ipucu: "Siteyi yerel bir sunucuyla veya canlı adresten açmayı deneyin.",
        dosyaIpucu: "Sayfa doğrudan dosyadan açıldığı için veriler yüklenemedi; siteyi yayın adresinden ya da yerel sunucudan açın.",
        tekrarDene: donumNoktalariniYukle
      });
    }
  }


  /* BAŞLAT: her parça kendi try/catch'i içinde */
  [
    sayaciBaslat,
    hudEtiketleriniDoldur,
    parallaxiKur,
    seritOlaylariniBagla,
    oneCikanlariYukle,
    haberleriYukle,
    donumNoktalariniYukle
  ].forEach((kurulum) => {
    try {
      kurulum();
    } catch (hata) {
      console.error(`${kurulum.name} başlatılamadı:`, hata);
    }
  });
})();
