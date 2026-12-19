/* =========================================================
   gezegenler.js: Güneş Sistemi sayfası
     1. Veriyi yükleme (data.json; yükleniyor ve hata durumları)
     2. Gezegen kartlarını createElement ile oluşturma
     3. Arama (input), tür filtresi (click), sıralama (change)
     4. Yörünge şeridi: gezegenler Güneş'e uzaklığa göre
   Tüm metinler textContent ile yazılır.
   ========================================================= */

(function () {
  "use strict";

  const VERI_ADRESI = "data/data.json";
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

  if (!liste) {
    return;
  }

  /* Uygulama durumu */
  let gezegenler = [];
  const kartlar = new Map();          // id → { kart, veri }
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

  /** Aramada büyük/küçük harf ve Türkçe karakter farkını yok sayar:
      "dunya", "DÜNYA" ve "Dünya" aynı sonucu verir. */
  function sadelestir(metin) {
    return metin
      .toLocaleLowerCase("tr")
      .replace(/ı/g, "i")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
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
    gorselAlani.append(gorsel, siraNo);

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

    return { kart, detayDugmesi };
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
    const turUygun = durum.filtre === "tumu" || gezegen.tur === durum.filtre;
    if (!turUygun) {
      return false;
    }
    if (!durum.arama) {
      return true;
    }
    const aranan = sadelestir(`${gezegen.ad} ${TUR_ADLARI[gezegen.tur] || ""}`);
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
    bosBaslik.textContent = durum.arama
      ? `“${aramaKutusu.value.trim()}” ile eşleşen gezegen bulunamadı.`
      : "Bu filtrede gezegen yok.";
    bosIpucu.textContent = "Aramayı değiştirmeyi ya da filtreleri temizlemeyi deneyin.";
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
      durum.arama = sadelestir(aramaKutusu.value);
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
      oge.style.setProperty("--konum", `${(8 + oran * 88).toFixed(2)}%`);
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
     1. VERİYİ YÜKLE
     --------------------------------------------------------- */
  async function verileriYukle() {
    araclariEtkinlestir(false);
    bosSonuc.hidden = true;
    sonucSayisi.textContent = "";
    Uzay.yukleniyorGoster(liste, 6);

    try {
      const veri = await Uzay.veriGetir(VERI_ADRESI);
      if (!veri || !Array.isArray(veri.gezegenler) || veri.gezegenler.length === 0) {
        throw new Error("Veri biçimi beklenenden farklı.");
      }

      gezegenler = veri.gezegenler;
      kartlariOlustur();
      seridiOlustur();
      filtreSayilariniGuncelle();
      listeyiGuncelle();
      araclariEtkinlestir(true);
    } catch (hata) {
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
  verileriYukle();
})();
