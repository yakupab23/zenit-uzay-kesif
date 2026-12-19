/* =========================================================
   gorevler.js: Uzay Görevleri sayfası
     1. Veriyi yükleme (data.json; yükleniyor ve hata durumları)
     2. Görev kartlarını createElement ile oluşturma
     3. Onlu yıl (click) ve ajans (change) filtresi
     4. Kart genişletme (classList.toggle)
     5. Kaydırdıkça dolan çizgi ve ilerleyen roket
   Tüm metinler textContent ile yazılır.
   ========================================================= */

(function () {
  "use strict";

  const VERI_ADRESI = "data/data.json";

  const TUR_ADLARI = {
    "uydu": "Uydu",
    "insanli": "İnsanlı",
    "robotik": "Robotik",
    "istasyon": "Uzay istasyonu",
    "teleskop": "Teleskop"
  };

  const DURUM_ADLARI = {
    "tamamlandi": "Tamamlandı",
    "suruyor": "Sürüyor"
  };

  /* Sayfadaki öğeler */
  const cizelge = document.getElementById("zaman-cizelgesi");
  const liste = document.getElementById("gorev-listesi");
  const aracCubugu = document.getElementById("gorev-arac-cubugu");
  const ajansKutusu = document.getElementById("gorev-ajans");
  const filtreGrubu = document.getElementById("gorev-filtreleri");
  const tumuSayisi = document.getElementById("gorev-tumu-sayi");
  const sonucSayisi = document.getElementById("gorev-sonuc-sayisi");
  const bosSonuc = document.getElementById("gorev-bos");
  const bosBaslik = document.getElementById("gorev-bos-baslik");
  const temizleDugmesi = document.getElementById("gorev-temizle");
  const dolgu = document.getElementById("cizelge-dolgu");
  const roket = document.getElementById("cizelge-roket");
  const ozetPaneli = document.getElementById("hud-panel");
  const OZET_ETIKETLERI = ["Görev", "Yıl aralığı", "Ajans", "En yeni"];

  if (!liste) {
    return;
  }

  /* Uygulama durumu */
  let gorevler = [];
  const ogeler = new Map();       // id → { oge, gorev }
  const durum = {
    onluk: "",                    // "" = tüm yıllar, yoksa "1960" gibi
    ajans: ""                     // "" = tüm ajanslar
  };


  /* ---------------------------------------------------------
     Yardımcılar
     --------------------------------------------------------- */
  function yilAl(gorev) {
    return Number(gorev.tarih.slice(0, 4));
  }

  function onlukAl(gorev) {
    return String(Math.floor(yilAl(gorev) / 10) * 10);
  }

  /** Türkçe ünlü uyumu: 1950'ler, 1960'lar, 2010'lar, 2020'ler
      (son rakamın okunuşuna göre: elli, altmış, on, yirmi...) */
  function onlukAdi(onluk) {
    const ekler = ["ler", "lar", "ler", "lar", "lar", "ler", "lar", "ler", "ler", "lar"];
    const basamak = Number(onluk.slice(-2, -1));
    // 1900, 2000 gibi "bin"le bitenler: "ler"
    return `${onluk}'${onluk.endsWith("00") ? "ler" : ekler[basamak]}`;
  }


  /* ---------------------------------------------------------
     2. KART OLUŞTURMA
     Her görev bir <li>: çizgi üstünde nokta + yıl + kart.
     --------------------------------------------------------- */
  function bilgiSatiri(etiket, deger) {
    const satir = Uzay.ogeOlustur("div", "gorev-kart__bilgi");
    satir.append(
      Uzay.ogeOlustur("dt", "gorev-kart__bilgi-etiket", etiket),
      Uzay.ogeOlustur("dd", "gorev-kart__bilgi-deger", deger)
    );
    return satir;
  }

  function gorevOlustur(gorev, sira) {
    const oge = Uzay.ogeOlustur("li", "zaman-ogesi belir");
    oge.classList.add(sira % 2 === 0 ? "zaman-ogesi--sol" : "zaman-ogesi--sag");
    oge.id = `gorev-${gorev.id}`;

    // Çizgi üzerindeki nokta; süren görevlerde nabız atar
    const nokta = Uzay.ogeOlustur("span", `zaman-ogesi__nokta zaman-ogesi__nokta--${gorev.durum}`);
    nokta.setAttribute("aria-hidden", "true");

    // Masaüstünde kartın karşı tarafında duran büyük yıl
    const buyukYil = Uzay.ogeOlustur("span", "zaman-ogesi__yil", String(yilAl(gorev)));
    buyukYil.setAttribute("aria-hidden", "true");

    const kart = Uzay.ogeOlustur("article", "gorev-kart");
    const ozetId = `gorev-ozet-${gorev.id}`;

    /* Üst satır: tarih türü · tarih  |  durum rozeti */
    const ust = Uzay.ogeOlustur("div", "gorev-kart__ust");
    const tarih = Uzay.ogeOlustur("time", "gorev-kart__tarih", `${gorev.tarihTuru} · ${Uzay.tarihBicimle(gorev.tarih)}`);
    tarih.dateTime = gorev.tarih;
    const rozet = Uzay.ogeOlustur("span", `durum-rozeti durum-rozeti--${gorev.durum}`, DURUM_ADLARI[gorev.durum] || gorev.durum);
    ust.append(tarih, rozet);

    const tur = Uzay.ogeOlustur("p", `tur-etiketi tur-etiketi--gorev-${gorev.tur}`, TUR_ADLARI[gorev.tur] || gorev.tur);
    const ad = Uzay.ogeOlustur("h3", "gorev-kart__ad", gorev.ad);

    /* Ajans ve hedef */
    const bilgiler = Uzay.ogeOlustur("dl", "gorev-kart__bilgiler");
    const ajansDegeri = Uzay.ogeOlustur("dd", "gorev-kart__bilgi-deger gorev-kart__ajanslar");
    gorev.ajanslar.forEach((ajans) => {
      ajansDegeri.appendChild(Uzay.ogeOlustur("span", "ajans-etiketi", ajans));
    });
    const ajansSatiri = Uzay.ogeOlustur("div", "gorev-kart__bilgi");
    ajansSatiri.append(
      Uzay.ogeOlustur("dt", "gorev-kart__bilgi-etiket", gorev.ajanslar.length > 1 ? "Ajanslar" : "Ajans"),
      ajansDegeri
    );
    bilgiler.append(ajansSatiri, bilgiSatiri("Hedef", gorev.hedef));

    /* Özet: kapalıyken iki satır; düğmeyle açılır */
    const ozet = Uzay.ogeOlustur("div", "gorev-kart__ozet");
    ozet.id = ozetId;
    ozet.appendChild(Uzay.ogeOlustur("p", null, gorev.ozet));

    const kaynakAdresi = gorev.kaynak && gorev.kaynak.startsWith("https://") ? gorev.kaynak : null;
    if (kaynakAdresi) {
      const kaynak = Uzay.ogeOlustur("p", "gorev-kart__kaynak", "Kaynak: ");
      const baglanti = Uzay.ogeOlustur("a", null, new URL(kaynakAdresi).hostname.replace(/^www\./, ""));
      baglanti.href = kaynakAdresi;
      baglanti.target = "_blank";
      baglanti.rel = "noopener noreferrer";
      baglanti.appendChild(Uzay.ogeOlustur("span", "gorsel-gizli", " (yeni sekmede açılır)"));
      kaynak.appendChild(baglanti);
      ozet.appendChild(kaynak);
    }

    const acDugmesi = Uzay.ogeOlustur("button", "gorev-kart__ac");
    acDugmesi.type = "button";
    acDugmesi.dataset.id = gorev.id;
    acDugmesi.setAttribute("aria-expanded", "false");
    acDugmesi.setAttribute("aria-controls", ozetId);
    acDugmesi.append(
      Uzay.ogeOlustur("span", "gorev-kart__ac-metin", "Devamını oku"),
      Uzay.ogeOlustur("span", "gorsel-gizli", `: ${gorev.ad}`)
    );
    const ok = Uzay.ogeOlustur("span", "gorev-kart__ac-ok", "+");
    ok.setAttribute("aria-hidden", "true");
    acDugmesi.appendChild(ok);

    kart.append(ust, tur, ad, bilgiler, ozet, acDugmesi);
    oge.append(nokta, buyukYil, kart);
    return oge;
  }

  function kartlariOlustur() {
    ogeler.clear();
    const sirali = [...gorevler].sort((a, b) => a.tarih.localeCompare(b.tarih));
    const yeniOgeler = sirali.map((gorev, sira) => {
      const oge = gorevOlustur(gorev, sira);
      ogeler.set(gorev.id, { oge, gorev });
      return oge;
    });
    liste.replaceChildren(...yeniOgeler);
    Uzay.yuklemeyiBitir(liste);
    yeniOgeler.forEach((oge) => Uzay.belirmeyiIzle(oge));
  }


  /* ---------------------------------------------------------
     3. FİLTRELER
     --------------------------------------------------------- */
  function uygunMu(gorev) {
    if (durum.onluk && onlukAl(gorev) !== durum.onluk) {
      return false;
    }
    return !durum.ajans || gorev.ajanslar.includes(durum.ajans);
  }

  function listeyiGuncelle() {
    let gorunenSayisi = 0;

    ogeler.forEach(({ oge, gorev }) => {
      const goster = uygunMu(gorev);
      oge.hidden = !goster;
      if (goster) {
        // Sağ-sol sırası görünen öğelere göre yeniden dağıtılır
        oge.classList.toggle("zaman-ogesi--sol", gorunenSayisi % 2 === 0);
        oge.classList.toggle("zaman-ogesi--sag", gorunenSayisi % 2 === 1);
        gorunenSayisi++;
      }
    });

    sonucBilgisiniGuncelle(gorunenSayisi);
    ilerlemeyiGuncelle();
  }

  function sonucBilgisiniGuncelle(gorunenSayisi) {
    cizelge.hidden = gorunenSayisi === 0;

    if (gorunenSayisi > 0) {
      sonucSayisi.textContent = gorunenSayisi === gorevler.length
        ? `${gorunenSayisi} görev gösteriliyor`
        : `${gorevler.length} görevden ${gorunenSayisi} tanesi gösteriliyor`;
      bosSonuc.hidden = true;
      return;
    }

    sonucSayisi.textContent = "Sonuç yok";
    const parcalar = [];
    if (durum.onluk) {
      parcalar.push(onlukAdi(durum.onluk));
    }
    if (durum.ajans) {
      parcalar.push(durum.ajans);
    }
    bosBaslik.textContent = `${parcalar.join(" · ")} için görev bulunamadı.`;
    bosSonuc.hidden = false;
  }

  /** Onlu yıl düğmeleri: verideki yıllardan, her birinde görev sayısı */
  function onlukFiltreleriniOlustur() {
    const sayilar = new Map();
    gorevler.forEach((gorev) => {
      const onluk = onlukAl(gorev);
      sayilar.set(onluk, (sayilar.get(onluk) || 0) + 1);
    });

    const dugmeler = [...sayilar.keys()].sort().map((onluk) => {
      const dugme = Uzay.ogeOlustur("button", "filtre", onlukAdi(onluk));
      dugme.type = "button";
      dugme.dataset.onluk = onluk;
      dugme.setAttribute("aria-pressed", "false");
      dugme.append(" ", Uzay.ogeOlustur("span", "filtre__sayi", String(sayilar.get(onluk))));
      return dugme;
    });

    const tumuDugmesi = filtreGrubu.querySelector('[data-onluk=""]');
    tumuSayisi.textContent = gorevler.length;
    filtreGrubu.replaceChildren(tumuDugmesi, ...dugmeler);
  }

  /** Ajans seçenekleri: en çok görevi olan önce ("NASA (11)") */
  function ajansSecenekleriniOlustur() {
    const sayilar = new Map();
    gorevler.forEach((gorev) => {
      gorev.ajanslar.forEach((ajans) => {
        sayilar.set(ajans, (sayilar.get(ajans) || 0) + 1);
      });
    });

    const secenekler = [...sayilar.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr"))
      .map(([ajans, adet]) => {
        const secenek = Uzay.ogeOlustur("option", null, `${ajans} (${adet})`);
        secenek.value = ajans;
        return secenek;
      });

    const tumuSecenegi = ajansKutusu.querySelector('option[value=""]');
    ajansKutusu.replaceChildren(tumuSecenegi, ...secenekler);
  }

  function onlukDurumunuGoster() {
    filtreGrubu.querySelectorAll(".filtre").forEach((dugme) => {
      const etkin = dugme.dataset.onluk === durum.onluk;
      dugme.classList.toggle("filtre--etkin", etkin);
      dugme.setAttribute("aria-pressed", String(etkin));
    });
  }

  function filtreleriSifirla() {
    durum.onluk = "";
    durum.ajans = "";
    ajansKutusu.value = "";
    onlukDurumunuGoster();
    listeyiGuncelle();
  }

  function araclariEtkinlestir(etkin) {
    aracCubugu.querySelectorAll("select, button").forEach((oge) => {
      oge.disabled = !etkin;
    });
  }


  /* ---------------------------------------------------------
     4. KART GENİŞLETME
     --------------------------------------------------------- */
  function kartiAcKapat(dugme) {
    const kart = dugme.closest(".gorev-kart");
    const acik = kart.classList.toggle("gorev-kart--acik");
    dugme.setAttribute("aria-expanded", String(acik));
    dugme.querySelector(".gorev-kart__ac-metin").textContent = acik ? "Kapat" : "Devamını oku";
    ilerlemeyiGuncelle();   // kart uzayınca çizelge yüksekliği değişir
  }


  /* ---------------------------------------------------------
     5. KAYDIRDIKÇA DOLAN ÇİZGİ VE ROKET
     Ekranın ortası çizelgenin neresindeyse çizgi oraya kadar dolar.
     Yalnızca transform değişir (performans için).
     --------------------------------------------------------- */
  let cerceveIstendi = false;

  function ilerlemeyiCiz() {
    cerceveIstendi = false;
    if (!dolgu || cizelge.hidden) {
      return;
    }
    const kutu = cizelge.getBoundingClientRect();
    const ekranOrtasi = window.innerHeight / 2;
    const oran = Math.min(1, Math.max(0, (ekranOrtasi - kutu.top) / kutu.height));

    dolgu.style.transform = `scaleY(${oran.toFixed(4)})`;
    roket.style.transform = `translate(-50%, ${(oran * kutu.height).toFixed(1)}px)`;
    cizelge.classList.toggle("zaman-cizelgesi--basladi", oran > 0);
    cizelge.classList.toggle("zaman-cizelgesi--bitti", oran >= 1);
  }

  function ilerlemeyiGuncelle() {
    if (!cerceveIstendi) {
      cerceveIstendi = true;
      window.requestAnimationFrame(ilerlemeyiCiz);
    }
  }


  /** Adres "#gorev-apollo-11" ile açıldıysa o görevi aç ve ona kaydır.
      Kartlar sonradan oluştuğu için tarayıcı bunu kendisi yapamaz. */
  function adrestekiGoreveGit() {
    const hedefId = decodeURIComponent(window.location.hash.slice(1));
    const kayit = ogeler.get(hedefId.replace(/^gorev-/, ""));
    if (!kayit) {
      return;
    }
    const { oge } = kayit;
    oge.classList.add("belir--gorunur");
    const dugme = oge.querySelector(".gorev-kart__ac");
    if (dugme.getAttribute("aria-expanded") === "false") {
      kartiAcKapat(dugme);
    }
    oge.scrollIntoView({ block: "center" });
    dugme.focus({ preventScroll: true });
  }


  /* ---------------------------------------------------------
     OLAYLAR
     --------------------------------------------------------- */
  function olaylariBagla() {
    aracCubugu.addEventListener("submit", (olay) => {
      olay.preventDefault();
    });

    // Onlu yıl düğmeleri (olay yetkilendirme: düğmeler sonradan eklendiği için tek dinleyici)
    filtreGrubu.addEventListener("click", (olay) => {
      const dugme = olay.target.closest(".filtre");
      if (!dugme || dugme.dataset.onluk === durum.onluk) {
        return;
      }
      durum.onluk = dugme.dataset.onluk;
      onlukDurumunuGoster();
      listeyiGuncelle();
    });

    ajansKutusu.addEventListener("change", () => {
      durum.ajans = ajansKutusu.value;
      listeyiGuncelle();
    });

    temizleDugmesi.addEventListener("click", () => {
      filtreleriSifirla();
      filtreGrubu.querySelector(".filtre").focus();
    });

    liste.addEventListener("click", (olay) => {
      const dugme = olay.target.closest(".gorev-kart__ac");
      if (dugme) {
        kartiAcKapat(dugme);
      }
    });

    // Sayfa açıkken adresteki #gorev-... değişirse de o göreve git
    window.addEventListener("hashchange", adrestekiGoreveGit);

    window.addEventListener("scroll", ilerlemeyiGuncelle, { passive: true });
    window.addEventListener("resize", ilerlemeyiGuncelle);
  }


  /* ---------------------------------------------------------
     1. VERİYİ YÜKLE
     --------------------------------------------------------- */
  /* ---------------------------------------------------------
     Sayfa başı HUD paneli: değerler data.json'dan hesaplanır
     --------------------------------------------------------- */
  function ozetPaneliniDoldur() {
    const yillar = gorevler.map((g) => Number(g.tarih.slice(0, 4)));
    const ilkYil = Math.min(...yillar);
    const sonYil = Math.max(...yillar);
    const surenSayisi = gorevler.filter((g) => g.durum === "suruyor").length;

    // Ajans başına görev sayısı (ortak görevler her ajansa sayılır)
    const ajansSayilari = new Map();
    gorevler.forEach((g) => g.ajanslar.forEach((ajans) => {
      ajansSayilari.set(ajans, (ajansSayilari.get(ajans) || 0) + 1);
    }));
    const [enCokAjans, enCokSayi] = [...ajansSayilari].sort((a, b) => b[1] - a[1])[0];

    const enYeni = gorevler.reduce((a, b) => (b.tarih > a.tarih ? b : a));

    Uzay.hudPaneliDoldur(ozetPaneli, [
      { etiket: OZET_ETIKETLERI[0], deger: String(gorevler.length), ek: `${surenSayisi} görev hâlâ sürüyor` },
      { etiket: OZET_ETIKETLERI[1], deger: `${ilkYil}–${sonYil}`, ek: `${sonYil - ilkYil} yıl` },
      { etiket: OZET_ETIKETLERI[2], deger: String(ajansSayilari.size), ek: `en çok: ${enCokAjans} (${enCokSayi})` },
      { etiket: OZET_ETIKETLERI[3], deger: enYeni.ad, ek: Uzay.tarihBicimle(enYeni.tarih) }
    ]);
  }

  async function verileriYukle() {
    araclariEtkinlestir(false);
    bosSonuc.hidden = true;
    sonucSayisi.textContent = "";
    cizelge.classList.add("zaman-cizelgesi--yukleniyor");
    Uzay.yukleniyorGoster(liste, 3);
    Uzay.hudPaneliBekliyor(ozetPaneli, OZET_ETIKETLERI);

    try {
      const veri = await Uzay.veriGetir(VERI_ADRESI);
      if (!veri || !Array.isArray(veri.gorevler) || veri.gorevler.length === 0) {
        throw new Error("Veri biçimi beklenenden farklı.");
      }

      gorevler = veri.gorevler;
      ozetPaneliniDoldur();
      cizelge.classList.remove("zaman-cizelgesi--yukleniyor");
      kartlariOlustur();
      onlukFiltreleriniOlustur();
      ajansSecenekleriniOlustur();
      onlukDurumunuGoster();
      listeyiGuncelle();
      araclariEtkinlestir(true);
      adrestekiGoreveGit();
    } catch (hata) {
      Uzay.hudPaneliHata(ozetPaneli, OZET_ETIKETLERI);
      Uzay.hataKutusuGoster(liste, {
        mesaj: "Görev verileri yüklenemedi.",
        ipucu: "Siteyi yerel bir sunucuyla veya canlı adresten açmayı deneyin.",
        dosyaIpucu: "Sayfa doğrudan dosyadan açıldığı için veriler yüklenemedi; siteyi yayın adresinden ya da yerel sunucudan açın.",
        tekrarDene: verileriYukle
      });
    }
  }


  /* BAŞLAT */
  olaylariBagla();
  verileriYukle();
})();
