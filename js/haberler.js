/* =========================================================
   haberler.js: Uzay Haberleri sayfası
     1. Haberleri yükleme (Spaceflight News API; yükleniyor ve hata durumları)
     2. Haber kartlarını createElement ile oluşturma
     3. Arama (input) ve haber sitesine göre filtre (click)
     4. Daha fazla yükle (API'nin "next" bağlantısı)
     5. Canlı yayın göstergesi (son güncelleme saati)
   API'den gelen tüm metinler textContent ile yazılır.
   ========================================================= */

(function () {
  "use strict";

  const SAYFA_BOYUTU = 12;
  const ILK_ADRES = `https://api.spaceflightnewsapi.net/v4/articles/?limit=${SAYFA_BOYUTU}`;

  /* Sayfadaki öğeler */
  const liste = document.getElementById("haber-listesi");
  const aracCubugu = document.getElementById("haber-arac-cubugu");
  const aramaKutusu = document.getElementById("haber-ara");
  const filtreGrubu = document.getElementById("haber-filtreleri");
  const tumuSayisi = document.getElementById("haber-tumu-sayi");
  const sonucSayisi = document.getElementById("haber-sonuc-sayisi");
  const bosSonuc = document.getElementById("haber-bos");
  const bosBaslik = document.getElementById("haber-bos-baslik");
  const temizleDugmesi = document.getElementById("haber-temizle");
  const dahaFazlaAlani = document.getElementById("daha-fazla-alani");
  const dahaFazlaDugmesi = document.getElementById("daha-fazla-dugmesi");
  const dahaFazlaMetni = document.getElementById("daha-fazla-metin");
  const dahaFazlaDurumu = document.getElementById("daha-fazla-durum");
  const canliDurum = document.getElementById("canli-durum");
  const canliDurumEtiketi = document.getElementById("canli-durum-etiket");
  const canliDurumMetni = document.getElementById("canli-durum-metin");
  const ozetPaneli = document.getElementById("hud-panel");
  const OZET_ETIKETLERI = ["Arşivde", "Yüklenen", "Kaynak", "En yeni"];
  const sayiBicimi = new Intl.NumberFormat("tr-TR");

  if (!liste) {
    return;
  }

  /* Uygulama durumu */
  const haberler = [];              // { veri, kart, aranan } (yüklenme sırasıyla)
  const yuklenenIdler = new Set();  // aynı haber iki kez gelirse atla
  let sonrakiAdres = null;          // API'nin "next" bağlantısı
  let arsivToplami = null;          // API'nin "count" alanı: arşivdeki toplam haber
  let yukleniyor = false;
  const durum = {
    arama: "",
    site: ""                        // "" = tüm siteler
  };


  /* ---------------------------------------------------------
     Yardımcılar
     --------------------------------------------------------- */

  function saatMetni(tarih) {
    return tarih.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  }

  /** API'den gelen tek bir haberin gerekli alanları var mı? */
  function haberGecerliMi(haber) {
    return haber
      && typeof haber.id === "number"
      && typeof haber.title === "string"
      && haber.title.trim() !== "";
  }


  /* ---------------------------------------------------------
     2. KART OLUŞTURMA
     --------------------------------------------------------- */

  /** Görsel yoksa ya da yüklenemezse yerine HUD desenli boş alan kalır */
  function gorselYokIsaretle(gorselAlani) {
    gorselAlani.classList.add("haber-kart__gorsel-alani--yok");
  }

  function kartOlustur(haber, sira) {
    const kart = Uzay.ogeOlustur("article", "haber-kart haber-kart--giris");
    kart.style.setProperty("--gecikme", `${(sira % SAYFA_BOYUTU) * 60}ms`);
    kart.addEventListener("animationend", () => {
      kart.classList.remove("haber-kart--giris");
    }, { once: true });

    /* Görsel */
    const gorselAlani = Uzay.ogeOlustur("div", "haber-kart__gorsel-alani");
    const gorselAdresi = Uzay.guvenliAdres(haber.image_url);
    if (gorselAdresi) {
      const gorsel = Uzay.ogeOlustur("img", "haber-kart__gorsel");
      gorsel.alt = haber.title;
      gorsel.width = 800;
      gorsel.height = 450;
      gorsel.loading = sira < 3 ? "eager" : "lazy";
      gorsel.decoding = "async";
      gorsel.referrerPolicy = "no-referrer";   // bazı siteler başka sitelerden gelen isteği engelliyor
      gorsel.addEventListener("error", () => {
        gorsel.remove();
        gorselYokIsaretle(gorselAlani);
      }, { once: true });
      gorsel.src = gorselAdresi;
      gorselAlani.appendChild(gorsel);
    } else {
      gorselYokIsaretle(gorselAlani);
    }

    /* Üst bilgi: site · zaman */
    const govde = Uzay.ogeOlustur("div", "haber-kart__govde");
    const ustBilgi = Uzay.ogeOlustur("p", "haber-kart__ust-bilgi");
    const site = Uzay.ogeOlustur("span", "haber-kart__site", haber.news_site || "Bilinmeyen kaynak");
    const zaman = Uzay.ogeOlustur("time", "haber-kart__zaman", Uzay.goreceZaman(haber.published_at));
    zaman.dateTime = haber.published_at;
    zaman.title = Uzay.tarihBicimle(haber.published_at);
    ustBilgi.append(site, zaman);

    /* Başlık: bağlantı tüm kartı kaplar (CSS ::after), böylece kartın
       her yerine tıklanabilir ama ekran okuyucu tek bağlantı duyar */
    const baslik = Uzay.ogeOlustur("h3", "haber-kart__baslik");
    const haberAdresi = Uzay.guvenliAdres(haber.url);
    if (haberAdresi) {
      const baglanti = Uzay.ogeOlustur("a", "haber-kart__baglanti", haber.title);
      baglanti.href = haberAdresi;
      baglanti.target = "_blank";
      baglanti.rel = "noopener noreferrer";
      baglanti.appendChild(Uzay.ogeOlustur("span", "gorsel-gizli", " (yeni sekmede açılır)"));
      baslik.appendChild(baglanti);
    } else {
      baslik.textContent = haber.title;
    }

    const ozet = Uzay.ogeOlustur("p", "haber-kart__ozet", (haber.summary || "").trim());

    govde.append(ustBilgi, baslik, ozet);

    if (haberAdresi) {
      const git = Uzay.ogeOlustur("span", "haber-kart__git", "Habere git");
      git.setAttribute("aria-hidden", "true");
      git.appendChild(Uzay.ogeOlustur("span", "dugme__ok", "↗"));
      govde.appendChild(git);
    }

    kart.append(gorselAlani, govde);
    return kart;
  }

  /** Yeni gelen haberleri listenin sonuna ekler; tekrar edenleri atlar */
  function haberleriEkle(sonuclar) {
    const yeniKartlar = [];

    sonuclar.forEach((haber) => {
      if (!haberGecerliMi(haber) || yuklenenIdler.has(haber.id)) {
        return;
      }
      yuklenenIdler.add(haber.id);

      const kart = kartOlustur(haber, haberler.length);
      haberler.push({
        veri: haber,
        kart,
        aranan: Uzay.sadelestir(`${haber.title} ${haber.summary || ""}`)
      });
      yeniKartlar.push(kart);
    });

    liste.append(...yeniKartlar);
    return yeniKartlar.length;
  }


  /* ---------------------------------------------------------
     3. ARAMA VE SİTE FİLTRESİ
     Kartlar bir kez oluşturulur; burada yalnızca gizlenir/gösterilir.
     --------------------------------------------------------- */
  function uygunMu(kayit) {
    if (durum.site && kayit.veri.news_site !== durum.site) {
      return false;
    }
    return !durum.arama || kayit.aranan.includes(durum.arama);
  }

  function listeyiGuncelle() {
    let gorunenSayisi = 0;
    let mansetBulundu = false;

    haberler.forEach((kayit) => {
      const goster = uygunMu(kayit);
      kayit.kart.hidden = !goster;

      // Görünen ilk haber "manşet" olur: ızgarada büyük durur
      const manset = goster && !mansetBulundu;
      kayit.kart.classList.toggle("haber-kart--manset", manset);
      if (manset) {
        mansetBulundu = true;
      }
      if (goster) {
        gorunenSayisi++;
      }
    });

    sonucBilgisiniGuncelle(gorunenSayisi);
  }

  function sonucBilgisiniGuncelle(gorunenSayisi) {
    if (gorunenSayisi > 0) {
      sonucSayisi.textContent = gorunenSayisi === haberler.length
        ? `${gorunenSayisi} haber gösteriliyor`
        : `${haberler.length} haberden ${gorunenSayisi} tanesi gösteriliyor`;
      bosSonuc.hidden = true;
      return;
    }

    sonucSayisi.textContent = "Sonuç yok";
    const aranan = aramaKutusu.value.trim();
    if (aranan && durum.site) {
      bosBaslik.textContent = `${durum.site} haberlerinde “${aranan}” bulunamadı.`;
    } else if (aranan) {
      bosBaslik.textContent = `“${aranan}” ile eşleşen haber bulunamadı.`;
    } else {
      bosBaslik.textContent = "Bu filtrede haber yok.";
    }
    bosSonuc.hidden = false;
  }

  /** Site düğmelerini yüklü haberlerden yeniden kurar (en çok haberi olan önce) */
  function siteFiltreleriniOlustur() {
    const sayilar = new Map();
    haberler.forEach(({ veri }) => {
      const site = veri.news_site;
      if (site) {
        sayilar.set(site, (sayilar.get(site) || 0) + 1);
      }
    });

    // Seçili site artık listede yoksa (olmaması gerekir) Tümü'ne dön
    if (durum.site && !sayilar.has(durum.site)) {
      durum.site = "";
    }

    const siraliSiteler = [...sayilar.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "tr"));

    const dugmeler = siraliSiteler.map(([site, adet]) => {
      const dugme = Uzay.ogeOlustur("button", "filtre", site);
      dugme.type = "button";
      dugme.dataset.site = site;
      const sayi = Uzay.ogeOlustur("span", "filtre__sayi", String(adet));
      dugme.append(" ", sayi);
      return dugme;
    });

    // "Tümü" düğmesi HTML'de sabit; ondan sonrakiler yenilenir
    const tumuDugmesi = filtreGrubu.querySelector('[data-site=""]');
    tumuSayisi.textContent = haberler.length;
    filtreGrubu.replaceChildren(tumuDugmesi, ...dugmeler);
    filtreDurumunuGoster();
  }

  function filtreDurumunuGoster() {
    filtreGrubu.querySelectorAll(".filtre").forEach((dugme) => {
      const etkin = dugme.dataset.site === durum.site;
      dugme.classList.toggle("filtre--etkin", etkin);
      dugme.setAttribute("aria-pressed", String(etkin));
    });
  }

  function filtreleriSifirla() {
    aramaKutusu.value = "";
    durum.arama = "";
    durum.site = "";
    filtreDurumunuGoster();
    listeyiGuncelle();
  }

  function araclariEtkinlestir(etkin) {
    aracCubugu.querySelectorAll("input, button").forEach((oge) => {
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

    // Site düğmeleri (olay yetkilendirme: düğmeler sonradan eklendiği için tek dinleyici)
    filtreGrubu.addEventListener("click", (olay) => {
      const dugme = olay.target.closest(".filtre");
      if (!dugme || dugme.dataset.site === durum.site) {
        return;
      }
      durum.site = dugme.dataset.site;
      filtreDurumunuGoster();
      listeyiGuncelle();
    });

    temizleDugmesi.addEventListener("click", () => {
      filtreleriSifirla();
      aramaKutusu.focus();
    });

    dahaFazlaDugmesi.addEventListener("click", dahaFazlaYukle);
  }


  /* ---------------------------------------------------------
     5. CANLI YAYIN GÖSTERGESİ
     --------------------------------------------------------- */
  const CANLI_ETIKETLERI = {
    baglaniyor: "Canlı",
    bagli: "Canlı",
    hata: "Çevrimdışı"
  };

  function canliDurumuAyarla(durumAdi, metin) {
    canliDurum.dataset.durum = durumAdi;          // "baglaniyor" | "bagli" | "hata"
    canliDurumEtiketi.textContent = CANLI_ETIKETLERI[durumAdi];
    canliDurumMetni.textContent = metin;
  }


  /* ---------------------------------------------------------
     4. DAHA FAZLA YÜKLE
     --------------------------------------------------------- */
  function dahaFazlaDugmesiniGuncelle() {
    if (sonrakiAdres) {
      dahaFazlaAlani.hidden = false;
      dahaFazlaDugmesi.hidden = false;
      return;
    }
    // Tüm haberler bitti (37.000'den fazla haber olduğu için pratikte olmaz)
    dahaFazlaDugmesi.hidden = true;
    dahaFazlaDurumu.textContent = "Tüm haberler yüklendi.";
  }

  /* ---------------------------------------------------------
     Sayfa başı HUD paneli: değerler API cevabından hesaplanır
     ("count" alanı + yüklenen haberler). "Daha fazla yükle"de
     yeniden hesaplanır.
     --------------------------------------------------------- */
  function ozetPaneliniGuncelle() {
    const siteSayilari = new Map();
    haberler.forEach(({ veri }) => {
      const site = veri.news_site || "Bilinmeyen kaynak";
      siteSayilari.set(site, (siteSayilari.get(site) || 0) + 1);
    });
    const [enCokSite, enCokSayi] = [...siteSayilari].sort((a, b) => b[1] - a[1])[0];
    const enYeni = haberler.reduce((a, b) => (b.veri.published_at > a.veri.published_at ? b : a)).veri;

    Uzay.hudPaneliDoldur(ozetPaneli, [
      {
        etiket: OZET_ETIKETLERI[0],
        deger: Number.isFinite(arsivToplami) ? sayiBicimi.format(arsivToplami) : "—",
        ek: "API'deki toplam haber"
      },
      { etiket: OZET_ETIKETLERI[1], deger: sayiBicimi.format(haberler.length), ek: sonrakiAdres ? "daha fazlası var" : "hepsi yüklendi" },
      { etiket: OZET_ETIKETLERI[2], deger: sayiBicimi.format(siteSayilari.size), ek: `en çok: ${enCokSite} (${enCokSayi})` },
      { etiket: OZET_ETIKETLERI[3], deger: Uzay.goreceZaman(enYeni.published_at), ek: enYeni.news_site || "" }
    ]);
  }

  async function dahaFazlaYukle() {
    if (yukleniyor || !sonrakiAdres) {
      return;
    }
    yukleniyor = true;
    dahaFazlaDugmesi.disabled = true;
    dahaFazlaDugmesi.setAttribute("aria-busy", "true");
    dahaFazlaMetni.textContent = "Yükleniyor…";
    dahaFazlaDurumu.textContent = "";
    dahaFazlaAlani.classList.remove("daha-fazla--hata");

    try {
      const veri = await Uzay.veriGetir(sonrakiAdres);
      if (!veri || !Array.isArray(veri.results)) {
        throw new Error("Veri biçimi beklenenden farklı.");
      }

      const eklenen = haberleriEkle(veri.results);
      sonrakiAdres = Uzay.guvenliAdres(veri.next);
      if (Number.isFinite(veri.count)) {
        arsivToplami = veri.count;
      }
      ozetPaneliniGuncelle();
      siteFiltreleriniOlustur();
      listeyiGuncelle();

      dahaFazlaMetni.textContent = "Daha fazla haber yükle";
      dahaFazlaDurumu.textContent = `${eklenen} yeni haber eklendi.`;
      dahaFazlaDugmesiniGuncelle();
    } catch (hata) {
      // Liste kaybolmasın: hata yalnızca düğmenin yanında gösterilir
      dahaFazlaAlani.classList.add("daha-fazla--hata");
      dahaFazlaMetni.textContent = "Tekrar dene";
      dahaFazlaDurumu.textContent = "Daha fazla haber yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.";
    } finally {
      yukleniyor = false;
      dahaFazlaDugmesi.disabled = false;
      dahaFazlaDugmesi.removeAttribute("aria-busy");
    }
  }


  /* ---------------------------------------------------------
     1. İLK YÜKLEME
     --------------------------------------------------------- */
  async function haberleriYukle() {
    araclariEtkinlestir(false);
    bosSonuc.hidden = true;
    dahaFazlaAlani.hidden = true;
    sonucSayisi.textContent = "";
    canliDurumuAyarla("baglaniyor", "Bağlanılıyor…");
    Uzay.yukleniyorGoster(liste, 6);
    Uzay.hudPaneliBekliyor(ozetPaneli, OZET_ETIKETLERI);

    try {
      const veri = await Uzay.veriGetir(ILK_ADRES);
      if (!veri || !Array.isArray(veri.results) || veri.results.length === 0) {
        throw new Error("Veri biçimi beklenenden farklı.");
      }

      liste.replaceChildren();
      Uzay.yuklemeyiBitir(liste);
      haberleriEkle(veri.results);
      sonrakiAdres = Uzay.guvenliAdres(veri.next);
      arsivToplami = Number.isFinite(veri.count) ? veri.count : null;
      ozetPaneliniGuncelle();

      siteFiltreleriniOlustur();
      listeyiGuncelle();
      araclariEtkinlestir(true);
      dahaFazlaDugmesiniGuncelle();
      canliDurumuAyarla("bagli", `Son güncelleme ${saatMetni(new Date())}`);
    } catch (hata) {
      canliDurumuAyarla("hata", "Bağlantı yok");
      Uzay.hudPaneliHata(ozetPaneli, OZET_ETIKETLERI);
      Uzay.hataKutusuGoster(liste, {
        mesaj: "Haberler yüklenemedi.",
        ipucu: "İnternet bağlantınızı kontrol edip tekrar deneyin.",
        tekrarDene: haberleriYukle
      });
    }
  }


  /* BAŞLAT */
  olaylariBagla();
  haberleriYukle();
})();
