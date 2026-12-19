/* =========================================================
   gezegenler.js: Güneş Sistemi sayfası
     1. Veriyi yükleme (data.json; yükleniyor ve hata durumları)
     2. Gezegen kartlarını createElement ile oluşturma
     3. Arama (input), tür filtresi (click), sıralama (change)
     4. Yörünge şeridi: gezegenler Güneş'e uzaklığa göre
     5. Favoriler (localStorage)
     6. Detay penceresi (<dialog>)
   Tüm metinler textContent ile yazılır.
   ========================================================= */

(function () {
  "use strict";

  const VERI_ADRESI = "data/data.json";
  const FAVORI_ANAHTARI = "uzay-favoriler";
  const YILDIZ_IKONU = "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z";
  const hareketAzaltSorgusu = window.matchMedia("(prefers-reduced-motion: reduce)");

  const TUR_ADLARI = {
    "kayac": "Kayaç gezegen",
    "gaz-devi": "Gaz devi",
    "buz-devi": "Buz devi",
    "cuce": "Cüce gezegen"
  };

  /* Sıralama seçenekleri: <select> değerine göre karşılaştırma fonksiyonu */
  const SIRALAYICILAR = {
    uzaklik: (a, b) => a.veriler.gunesUzakligiMilyonKm - b.veriler.gunesUzakligiMilyonKm,
    cap: (a, b) => b.veriler.capKm - a.veriler.capKm,
    uydu: (a, b) => b.veriler.uyduSayisi - a.veriler.uyduSayisi || a.sira - b.sira,
    ad: (a, b) => a.ad.localeCompare(b.ad, "tr")
  };

  /* Sayfadaki öğeler */
  const liste = document.getElementById("gezegen-listesi");
  const aracCubugu = document.getElementById("gezegen-arac-cubugu");
  const aramaKutusu = document.getElementById("gezegen-ara");
  const siralamaKutusu = document.getElementById("gezegen-sirala");
  const filtreGrubu = document.getElementById("gezegen-filtreleri");
  const sonucSayisi = document.getElementById("gezegen-sonuc-sayisi");
  const bosSonuc = document.getElementById("gezegen-bos");
  const bosBaslik = document.getElementById("gezegen-bos-baslik");
  const bosIpucu = document.getElementById("gezegen-bos-ipucu");
  const temizleDugmesi = document.getElementById("gezegen-temizle");
  const serit = document.getElementById("yorunge-seridi");
  const seritListesi = document.getElementById("yorunge-listesi");
  const pencere = document.getElementById("gezegen-detay");
  const ozetPaneli = document.getElementById("hud-panel");
  const OZET_ETIKETLERI = ["Gök cismi", "En uzak", "En büyük", "Toplam uydu"];

  if (!liste) {
    return;
  }

  /* Uygulama durumu */
  let gezegenler = [];
  const kartlar = new Map();          // id → { kart, detayDugmesi, favoriDugmesi, veri }
  const favoriler = favorileriOku();
  const durum = {
    arama: "",
    filtre: "tumu",
    siralama: "uzaklik"
  };


  /* ---------------------------------------------------------
     Biçimlendirme yardımcıları
     --------------------------------------------------------- */
  function sayi(deger, basamak = 0) {
    return deger.toLocaleString("tr-TR", {
      minimumFractionDigits: basamak,
      maximumFractionDigits: basamak
    });
  }

  function ikiHane(sayiDegeri) {
    return String(sayiDegeri).padStart(2, "0");
  }


  /* ---------------------------------------------------------
     2. KART OLUŞTURMA
     --------------------------------------------------------- */
  function veriSatiri(etiket, deger) {
    const satir = Uzay.ogeOlustur("div", "veri-satiri");
    satir.append(
      Uzay.ogeOlustur("dt", "veri-satiri__etiket", etiket),
      Uzay.ogeOlustur("dd", "veri-satiri__deger", deger)
    );
    return satir;
  }

  function kartOlustur(gezegen, sira) {
    const v = gezegen.veriler;

    const kart = Uzay.ogeOlustur("article", "gezegen-kart gezegen-kart--giris");
    kart.id = `gezegen-${gezegen.id}`;
    kart.style.setProperty("--gecikme", `${(sira % 6) * 70}ms`);
    // Giriş animasyonu bir kez oynasın; filtre değişince tekrar başlamasın
    kart.addEventListener("animationend", () => {
      kart.classList.remove("gezegen-kart--giris");
    }, { once: true });

    /* Görsel alanı: her zaman koyu "teleskop penceresi" */
    const gorselAlani = Uzay.ogeOlustur("div", "gezegen-kart__gorsel-alani");
    const gorsel = Uzay.ogeOlustur("img", "gezegen-kart__gorsel");
    gorsel.src = gezegen.gorsel;
    gorsel.alt = gezegen.alt;
    gorsel.width = 640;
    gorsel.height = 640;
    gorsel.loading = sira < 3 ? "eager" : "lazy";
    gorsel.decoding = "async";

    const siraNo = Uzay.ogeOlustur("span", "gezegen-kart__sira", ikiHane(gezegen.sira));
    siraNo.setAttribute("aria-hidden", "true");

    // Favori düğmesi: aria-pressed ile açık/kapalı durumu bildirir
    const favoriDugmesi = Uzay.ogeOlustur("button", "favori-dugmesi");
    favoriDugmesi.type = "button";
    favoriDugmesi.dataset.id = gezegen.id;
    favoriDugmesi.setAttribute("aria-label", `Favori: ${gezegen.ad}`);
    favoriDugmesi.appendChild(Uzay.svgIkonOlustur(YILDIZ_IKONU));
    gorselAlani.append(gorsel, siraNo, favoriDugmesi);

    /* Metin alanı */
    const govde = Uzay.ogeOlustur("div", "gezegen-kart__govde");
    const tur = Uzay.ogeOlustur("p", `tur-etiketi tur-etiketi--${gezegen.tur}`, TUR_ADLARI[gezegen.tur] || gezegen.tur);
    const ad = Uzay.ogeOlustur("h3", "gezegen-kart__ad", gezegen.ad);

    const veriler = Uzay.ogeOlustur("dl", "gezegen-kart__veriler");
    veriler.append(
      veriSatiri("Uzaklık", `${sayi(v.gunesUzakligiMilyonKm, 1)} mn km`),
      veriSatiri("Çap", `${sayi(v.capKm)} km`),
      veriSatiri("Uydu", sayi(v.uyduSayisi))
    );

    const altSatir = Uzay.ogeOlustur("div", "gezegen-kart__alt");
    const detayDugmesi = Uzay.ogeOlustur("button", "dugme dugme--ikincil gezegen-kart__detay");
    detayDugmesi.type = "button";
    detayDugmesi.dataset.id = gezegen.id;
    detayDugmesi.append("Detay", Uzay.ogeOlustur("span", "gorsel-gizli", `: ${gezegen.ad}`));
    const ok = Uzay.ogeOlustur("span", "dugme__ok", "→");
    ok.setAttribute("aria-hidden", "true");
    detayDugmesi.appendChild(ok);
    altSatir.appendChild(detayDugmesi);

    govde.append(tur, ad, veriler, altSatir);
    kart.append(gorselAlani, govde);

    favoriGorunumunuAyarla(kart, favoriDugmesi, favoriler.has(gezegen.id));
    return { kart, detayDugmesi, favoriDugmesi };
  }

  function kartlariOlustur() {
    kartlar.clear();
    const ogeler = gezegenler.map((gezegen, sira) => {
      const parcalar = kartOlustur(gezegen, sira);
      kartlar.set(gezegen.id, { ...parcalar, veri: gezegen });
      return parcalar.kart;
    });
    liste.replaceChildren(...ogeler);
    Uzay.yuklemeyiBitir(liste);
  }


  /* ---------------------------------------------------------
     3. ARAMA, FİLTRE, SIRALAMA
     Kartlar bir kez oluşturulur; burada yalnızca gizlenir/gösterilir
     ve yeniden sıralanır (görseller tekrar yüklenmez).
     --------------------------------------------------------- */
  function uygunMu(gezegen) {
    let turUygun;
    if (durum.filtre === "tumu") {
      turUygun = true;
    } else if (durum.filtre === "favoriler") {
      turUygun = favoriler.has(gezegen.id);
    } else {
      turUygun = gezegen.tur === durum.filtre;
    }
    if (!turUygun) {
      return false;
    }
    if (!durum.arama) {
      return true;
    }
    const aranan = Uzay.sadelestir(`${gezegen.ad} ${TUR_ADLARI[gezegen.tur] || ""}`);
    return aranan.includes(durum.arama);
  }

  function listeyiGuncelle() {
    const sirali = [...gezegenler].sort(SIRALAYICILAR[durum.siralama] || SIRALAYICILAR.uzaklik);
    let gorunenSayisi = 0;

    sirali.forEach((gezegen) => {
      const { kart } = kartlar.get(gezegen.id);
      const goster = uygunMu(gezegen);
      kart.hidden = !goster;
      if (goster) {
        gorunenSayisi++;
      }
      liste.appendChild(kart);   // var olan düğüm taşınır → yeni sıra
    });

    sonucBilgisiniGuncelle(gorunenSayisi);
  }

  function sonucBilgisiniGuncelle(gorunenSayisi) {
    if (gorunenSayisi > 0) {
      sonucSayisi.textContent = `${gorunenSayisi} gezegen bulundu`;
      bosSonuc.hidden = true;
      return;
    }

    sonucSayisi.textContent = "Sonuç yok";
    if (durum.filtre === "favoriler" && favoriler.size === 0) {
      bosBaslik.textContent = "Henüz favori gezegenin yok.";
      bosIpucu.textContent = "Kartlardaki yıldız düğmesiyle beğendiğin gezegenleri buraya ekleyebilirsin.";
      temizleDugmesi.textContent = "Tüm gezegenleri göster";
    } else {
      bosBaslik.textContent = durum.arama
        ? `“${aramaKutusu.value.trim()}” ile eşleşen gezegen bulunamadı.`
        : "Bu filtrede gezegen yok.";
      bosIpucu.textContent = "Aramayı değiştirmeyi ya da filtreleri temizlemeyi deneyin.";
      temizleDugmesi.textContent = "Filtreleri temizle";
    }
    bosSonuc.hidden = false;
  }

  function filtreyiAyarla(filtre) {
    durum.filtre = filtre;
    filtreGrubu.querySelectorAll(".filtre").forEach((dugme) => {
      const etkin = dugme.dataset.filtre === filtre;
      dugme.classList.toggle("filtre--etkin", etkin);
      dugme.setAttribute("aria-pressed", String(etkin));
    });
  }

  function filtreleriSifirla() {
    aramaKutusu.value = "";
    durum.arama = "";
    filtreyiAyarla("tumu");
    listeyiGuncelle();
  }

  /** Her filtre düğmesinde o türde kaç gezegen olduğu yazar */
  function filtreSayilariniGuncelle() {
    filtreGrubu.querySelectorAll("[data-sayi]").forEach((alan) => {
      const tur = alan.dataset.sayi;
      if (tur === "favoriler") {
        alan.textContent = favoriler.size;
        return;
      }
      const adet = tur === "tumu"
        ? gezegenler.length
        : gezegenler.filter((gezegen) => gezegen.tur === tur).length;
      alan.textContent = adet;
    });
  }

  function araclariEtkinlestir(etkin) {
    aracCubugu.querySelectorAll("input, select, button").forEach((oge) => {
      oge.disabled = !etkin;
    });
  }

  function olaylariBagla() {
    // Arama: her tuşta anında süz
    aramaKutusu.addEventListener("input", () => {
      durum.arama = Uzay.sadelestir(aramaKutusu.value);
      listeyiGuncelle();
    });

    // Enter'a basınca sayfa yenilenmesin
    aracCubugu.addEventListener("submit", (olay) => {
      olay.preventDefault();
    });

    // Tür filtresi düğmeleri (olay yetkilendirme: tek dinleyici)
    filtreGrubu.addEventListener("click", (olay) => {
      const dugme = olay.target.closest(".filtre");
      if (!dugme || dugme.dataset.filtre === durum.filtre) {
        return;
      }
      filtreyiAyarla(dugme.dataset.filtre);
      listeyiGuncelle();
    });

    // Sıralama
    siralamaKutusu.addEventListener("change", () => {
      durum.siralama = siralamaKutusu.value;
      listeyiGuncelle();
    });

    temizleDugmesi.addEventListener("click", () => {
      filtreleriSifirla();
      aramaKutusu.focus();
    });

    // Kartlardaki düğmeler (olay yetkilendirme: liste üzerinde tek dinleyici)
    liste.addEventListener("click", (olay) => {
      const favoriDugmesi = olay.target.closest(".favori-dugmesi");
      if (favoriDugmesi) {
        favoriDegistir(favoriDugmesi.dataset.id);
        return;
      }
      const detayDugmesi = olay.target.closest(".gezegen-kart__detay");
      if (detayDugmesi) {
        detayAc(detayDugmesi.dataset.id, detayDugmesi);
      }
    });
  }


  /* ---------------------------------------------------------
     4. YÖRÜNGE ŞERİDİ
     Uzaklıklar 58 ile 5.906 milyon km arasında; doğrusal ölçekte
     iç gezegenler üst üste bineceği için logaritmik ölçek kullanılır.
     Nokta boyutu çapın kareköküyle orantılı (temsilî).
     --------------------------------------------------------- */
  function seridiOlustur() {
    if (!serit || !seritListesi) {
      return;
    }

    const uzakliklar = gezegenler.map((g) => Math.log(g.veriler.gunesUzakligiMilyonKm));
    const enYakin = Math.min(...uzakliklar);
    const enUzak = Math.max(...uzakliklar);
    const enBuyukCap = Math.max(...gezegenler.map((g) => g.veriler.capKm));

    const sirali = [...gezegenler].sort(SIRALAYICILAR.uzaklik);
    const ogeler = sirali.map((gezegen) => {
      const v = gezegen.veriler;
      const oran = (Math.log(v.gunesUzakligiMilyonKm) - enYakin) / (enUzak - enYakin);

      const oge = Uzay.ogeOlustur("li", "yorunge-noktasi");
      oge.style.setProperty("--konum", `${(11 + oran * 85).toFixed(2)}%`);
      oge.style.setProperty("--boyut", `${(0.7 + 1.6 * Math.sqrt(v.capKm / enBuyukCap)).toFixed(2)}rem`);

      const dugme = Uzay.ogeOlustur("button", "yorunge-noktasi__dugme");
      dugme.type = "button";
      dugme.dataset.id = gezegen.id;

      const gorsel = Uzay.ogeOlustur("img", "yorunge-noktasi__gorsel");
      gorsel.src = gezegen.gorsel;
      gorsel.alt = "";
      gorsel.width = 64;
      gorsel.height = 64;
      gorsel.decoding = "async";

      const metin = Uzay.ogeOlustur("span", "yorunge-noktasi__metin");
      metin.append(
        Uzay.ogeOlustur("span", "yorunge-noktasi__ad", gezegen.ad),
        Uzay.ogeOlustur("span", "yorunge-noktasi__uzaklik", `${sayi(v.gunesUzakligiMilyonKm)} mn km`)
      );

      dugme.append(gorsel, metin);
      oge.appendChild(dugme);
      return oge;
    });

    seritListesi.replaceChildren(...ogeler);
    serit.hidden = false;
  }

  /** Şeritte bir gezegene tıklanınca kartına kaydır ve kısa süre vurgula */
  function kartaGit(id) {
    const kayit = kartlar.get(id);
    if (!kayit) {
      return;
    }
    if (kayit.kart.hidden) {
      filtreleriSifirla();
    }

    const { kart, detayDugmesi } = kayit;
    kart.scrollIntoView({
      behavior: hareketAzaltSorgusu.matches ? "auto" : "smooth",
      block: "center"
    });
    kart.classList.remove("gezegen-kart--vurgu");
    void kart.offsetWidth;                       // animasyonu baştan başlat
    kart.classList.add("gezegen-kart--vurgu");
    detayDugmesi.focus({ preventScroll: true });
  }

  /** Adres "#gezegen-mars" ile açıldıysa (ör. ana sayfadan) o gezegenin
      kartına git ve detay penceresini aç. Kartlar sonradan oluştuğu
      için tarayıcı bunu kendisi yapamaz. */
  function adrestekiGezegeniAc() {
    const id = decodeURIComponent(window.location.hash.slice(1)).replace(/^gezegen-/, "");
    const kayit = kartlar.get(id);
    if (!kayit) {
      return;
    }
    kartaGit(id);
    detayAc(id, kayit.detayDugmesi);
  }

  /* ---------------------------------------------------------
     Sayfa başı HUD paneli: değerler data.json'dan hesaplanır
     (sayılar elle yazılmaz; veri değişirse panel de değişir)
     --------------------------------------------------------- */
  function enBuyugu(dizi, olcut) {
    return dizi.reduce((enIyi, oge) => (olcut(oge) > olcut(enIyi) ? oge : enIyi));
  }

  function ozetPaneliniDoldur() {
    const cuceSayisi = gezegenler.filter((g) => g.tur === "cuce").length;
    const enUzak = enBuyugu(gezegenler, (g) => g.veriler.gunesUzakligiMilyonKm);
    const enBuyuk = enBuyugu(gezegenler, (g) => g.veriler.capKm);
    const enCokUydu = enBuyugu(gezegenler, (g) => g.veriler.uyduSayisi);
    const toplamUydu = gezegenler.reduce((toplam, g) => toplam + g.veriler.uyduSayisi, 0);

    Uzay.hudPaneliDoldur(ozetPaneli, [
      { etiket: OZET_ETIKETLERI[0], deger: sayi(gezegenler.length), ek: `${gezegenler.length - cuceSayisi} gezegen · ${cuceSayisi} cüce` },
      { etiket: OZET_ETIKETLERI[1], deger: enUzak.ad, ek: `${sayi(enUzak.veriler.gunesUzakligiMilyonKm, 1)} mn km` },
      { etiket: OZET_ETIKETLERI[2], deger: enBuyuk.ad, ek: `çap ${sayi(enBuyuk.veriler.capKm)} km` },
      { etiket: OZET_ETIKETLERI[3], deger: sayi(toplamUydu), ek: `en çok: ${enCokUydu.ad} (${sayi(enCokUydu.veriler.uyduSayisi)})` }
    ]);
  }

  function seridiBagla() {
    if (!seritListesi) {
      return;
    }
    seritListesi.addEventListener("click", (olay) => {
      const dugme = olay.target.closest(".yorunge-noktasi__dugme");
      if (dugme) {
        kartaGit(dugme.dataset.id);
      }
    });
  }


  /* ---------------------------------------------------------
     5. FAVORİLER
     localStorage'da gezegen kimlikleri dizisi olarak saklanır:
     "uzay-favoriler" → ["mars", "saturn"]
     --------------------------------------------------------- */
  function favorileriOku() {
    const kayit = Uzay.depo.oku(FAVORI_ANAHTARI, []);
    // Elle bozulmuş bir kayıt sayfayı çökertmesin
    return new Set(Array.isArray(kayit) ? kayit.filter((id) => typeof id === "string") : []);
  }

  function favoriGorunumunuAyarla(kart, dugme, favoriMi) {
    kart.classList.toggle("gezegen-kart--favori", favoriMi);
    dugme.classList.toggle("favori-dugmesi--etkin", favoriMi);
    dugme.setAttribute("aria-pressed", String(favoriMi));
    dugme.title = favoriMi ? "Favorilerden çıkar" : "Favorilere ekle";
  }

  function favoriDegistir(id) {
    const kayit = kartlar.get(id);
    if (!kayit) {
      return;
    }

    if (favoriler.has(id)) {
      favoriler.delete(id);
    } else {
      favoriler.add(id);
    }
    Uzay.depo.yaz(FAVORI_ANAHTARI, [...favoriler]);

    const favoriMi = favoriler.has(id);
    favoriGorunumunuAyarla(kayit.kart, kayit.favoriDugmesi, favoriMi);
    if (pencere && pencere.dataset.id === id) {
      penceredekiFavoriyiAyarla(favoriMi);
    }
    filtreSayilariniGuncelle();

    // "Favoriler" filtresindeyken çıkarılan kart listeden kalksın
    if (durum.filtre === "favoriler") {
      listeyiGuncelle();
    }
  }


  /* ---------------------------------------------------------
     6. DETAY PENCERESİ
     Yerleşik <dialog> kullanılır: showModal() odağı pencereye
     hapseder, Esc ile kapanır. Ayrıca kapat düğmesi ve dış
     tıklama ile kapanır; kapanınca odak açan düğmeye döner.
     --------------------------------------------------------- */
  let pencereyiAcanDugme = null;

  function sureBicimle(saat) {
    if (saat < 48) {
      return `${sayi(saat, 1)} saat`;
    }
    const gun = saat / 24;
    return `${sayi(saat, 1)} saat (≈ ${sayi(gun, gun < 10 ? 1 : 0)} Dünya günü)`;
  }

  function yilBicimle(gun) {
    if (gun < 1000) {
      return `${sayi(gun, 1)} gün`;
    }
    return `${sayi(gun)} gün (≈ ${sayi(gun / 365.25, 1)} yıl)`;
  }

  /** Penceredeki veri tablosunun satırları: [etiket, değer] */
  function detayVerileri(v) {
    return [
      ["Güneş'e uzaklık", `${sayi(v.gunesUzakligiMilyonKm, 1)} milyon km`],
      ["Çap", `${sayi(v.capKm)} km`],
      ["Kütle", `${v.kutle1024Kg.toLocaleString("tr-TR", { maximumFractionDigits: 3 })} × 10²⁴ kg`],
      ["Yoğunluk", `${sayi(v.yogunlukKgM3)} kg/m³`],
      ["Yüzey çekimi", `${sayi(v.yercekimiMs2, 1)} m/s²`],
      ["Gün uzunluğu", sureBicimle(v.gunUzunluguSaat)],
      ["Yörünge süresi", yilBicimle(v.yorungeSuresiGun)],
      ["Ortalama sıcaklık", `${sayi(v.ortalamaSicaklikC)} °C`],
      ["Uydu sayısı", sayi(v.uyduSayisi)],
      ["Halka sistemi", v.halkaSistemi ? "Var" : "Yok"]
    ];
  }

  function penceredekiFavoriyiAyarla(favoriMi) {
    const dugme = document.getElementById("detay-favori");
    dugme.setAttribute("aria-pressed", String(favoriMi));
    dugme.classList.toggle("gezegen-detay__favori--etkin", favoriMi);
    document.getElementById("detay-favori-metin").textContent = favoriMi ? "Favorilerde" : "Favorilere ekle";
  }

  function pencereyiDoldur(gezegen) {
    pencere.dataset.id = gezegen.id;

    const gorsel = document.getElementById("detay-gorsel");
    gorsel.src = gezegen.gorsel;
    gorsel.alt = gezegen.alt;

    const tur = document.getElementById("detay-tur");
    tur.className = `tur-etiketi tur-etiketi--${gezegen.tur}`;
    tur.textContent = TUR_ADLARI[gezegen.tur] || gezegen.tur;

    document.getElementById("detay-ad").textContent = gezegen.ad;
    document.getElementById("detay-ozet").textContent = gezegen.ozet;

    const tablo = document.getElementById("detay-veriler");
    tablo.replaceChildren(...detayVerileri(gezegen.veriler).map(([etiket, deger]) => veriSatiri(etiket, deger)));

    const ilginc = document.getElementById("detay-ilginc");
    const bilgiler = Array.isArray(gezegen.ilginc) ? gezegen.ilginc : [];
    ilginc.replaceChildren(...bilgiler.map((bilgi) => Uzay.ogeOlustur("li", null, bilgi)));

    // Görsel kaynağı yalnızca https ise bağlantı olarak verilir
    const gorselKaynagi = document.getElementById("detay-gorsel-kaynagi");
    gorselKaynagi.href = /^https:\/\//.test(gezegen.gorselKaynagi || "") ? gezegen.gorselKaynagi : "https://images.nasa.gov/";

    penceredekiFavoriyiAyarla(favoriler.has(gezegen.id));
  }

  function detayAc(id, acanDugme) {
    const kayit = kartlar.get(id);
    if (!kayit || !pencere) {
      return;
    }
    pencereyiAcanDugme = acanDugme || null;
    pencereyiDoldur(kayit.veri);

    if (typeof pencere.showModal === "function") {
      pencere.showModal();
    } else {
      pencere.setAttribute("open", "");   // çok eski tarayıcılar için
    }
    pencere.querySelector(".gezegen-detay__ic").scrollTop = 0;
    // Chrome kaydırılabilir kutuya odaklanabiliyor; odağı açıkça kapat düğmesine ver
    document.getElementById("detay-kapat").focus();
  }

  function pencereyiKapat() {
    if (typeof pencere.close === "function") {
      pencere.close();
    } else {
      pencere.removeAttribute("open");
      pencere.dispatchEvent(new Event("close"));
    }
  }

  function pencereyiBagla() {
    if (!pencere) {
      return;
    }

    document.getElementById("detay-kapat").addEventListener("click", pencereyiKapat);

    document.getElementById("detay-favori").addEventListener("click", () => {
      favoriDegistir(pencere.dataset.id);
    });

    // Karartılmış arka plana tıklanınca kapat (tıklama pencerenin kendisine düşer)
    pencere.addEventListener("click", (olay) => {
      if (olay.target === pencere) {
        pencereyiKapat();
      }
    });

    // Kapanınca (Esc dahil) odak, pencereyi açan düğmeye dönsün
    pencere.addEventListener("close", () => {
      if (pencereyiAcanDugme && pencereyiAcanDugme.isConnected) {
        pencereyiAcanDugme.focus();
      }
      pencereyiAcanDugme = null;
    });
  }


  /* ---------------------------------------------------------
     1. VERİYİ YÜKLE
     --------------------------------------------------------- */
  async function verileriYukle() {
    araclariEtkinlestir(false);
    bosSonuc.hidden = true;
    sonucSayisi.textContent = "";
    Uzay.yukleniyorGoster(liste, 6);
    Uzay.hudPaneliBekliyor(ozetPaneli, OZET_ETIKETLERI);

    try {
      const veri = await Uzay.veriGetir(VERI_ADRESI);
      if (!veri || !Array.isArray(veri.gezegenler) || veri.gezegenler.length === 0) {
        throw new Error("Veri biçimi beklenenden farklı.");
      }

      gezegenler = veri.gezegenler;
      ozetPaneliniDoldur();
      kartlariOlustur();
      seridiOlustur();
      filtreSayilariniGuncelle();
      listeyiGuncelle();
      araclariEtkinlestir(true);
      adrestekiGezegeniAc();
    } catch (hata) {
      Uzay.hudPaneliHata(ozetPaneli, OZET_ETIKETLERI);
      Uzay.hataKutusuGoster(liste, {
        mesaj: "Gezegen verileri yüklenemedi.",
        ipucu: "Siteyi yerel bir sunucuyla veya canlı adresten açmayı deneyin.",
        dosyaIpucu: "Sayfa doğrudan dosyadan açıldığı için veriler yüklenemedi; siteyi yayın adresinden ya da yerel sunucudan açın.",
        tekrarDene: verileriYukle
      });
    }
  }


  /* BAŞLAT */
  olaylariBagla();
  seridiBagla();
  pencereyiBagla();
  window.addEventListener("hashchange", adrestekiGezegeniAc);
  verileriYukle();
})();
