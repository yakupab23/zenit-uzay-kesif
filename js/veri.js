/* =========================================================
   veri.js: ortak yardımcılar
   Tüm sayfalarda ilk yüklenen dosya. Diğer dosyaların
   kullandığı fonksiyonlar tek bir global nesnede toplanır:
   window.Uzay

     Uzay.veriGetir(adres)            → fetch + async/await, JSON döndürür
     Uzay.ogeOlustur(etiket, sinif, metin)
     Uzay.svgIkonOlustur(yolVerisi)   → çizgi ikonlu <svg> (boyut CSS'ten değiştirilebilir)
     Uzay.yukleniyorGoster(hedef, adet)
     Uzay.yuklemeyiBitir(hedef)
     Uzay.hataKutusuGoster(hedef, ayarlar)
     Uzay.depo.oku / yaz / sil       → güvenli localStorage
     Uzay.tarihBicimle(tarihMetni)    → "19 Aralık 2026"
     Uzay.sadelestir(metin)           → aramada harf/aksan farkını yok sayar
     Uzay.goreceZaman(tarihMetni)     → "3 saat önce" (bir haftadan eskiyse tam tarih)
     Uzay.guvenliAdres(adres)         → yalnızca https: adresleri kabul eder
     Uzay.hudPaneliDoldur(panel, ogeler, durum) → sayfa başı HUD veri paneli
     Uzay.hudPaneliBekliyor / hudPaneliHata(panel, etiketler) → "…" / "—"
     Uzay.belirmeyiIzle(oge)          → kaydırınca belirme (ortak.js doldurur)
   ========================================================= */

(function () {
  "use strict";

  /* İstek bu süreden uzun sürerse iptal edilir (milisaniye) */
  const ISTEK_ZAMAN_ASIMI = 12000;

  /* Sayfa çift tıklanarak (file://) mı açıldı? */
  const dosyadanAcildi = window.location.protocol === "file:";


  /* ---------- Veri çekme ---------- */

  /**
   * Verilen adresten JSON çeker.
   * Başarısız olursa (ağ hatası, 404, zaman aşımı, bozuk JSON)
   * anlaşılır Türkçe mesajlı bir Error fırlatır; çağıran taraf
   * try/catch ile yakalayıp hata kutusunu gösterir.
   */
  async function veriGetir(adres) {
    const iptalDenetcisi = new AbortController();
    const zamanlayici = setTimeout(() => iptalDenetcisi.abort(), ISTEK_ZAMAN_ASIMI);

    try {
      const yanit = await fetch(adres, { signal: iptalDenetcisi.signal });

      if (!yanit.ok) {
        throw new Error(`Sunucu ${yanit.status} durum koduyla yanıt verdi.`);
      }

      return await yanit.json();
    } catch (hata) {
      if (hata.name === "AbortError") {
        throw new Error("İstek zaman aşımına uğradı.");
      }
      throw hata;
    } finally {
      clearTimeout(zamanlayici);
    }
  }


  /* ---------- DOM yardımcıları ---------- */

  /**
   * createElement kısayolu. Metin her zaman textContent ile yazılır,
   * böylece dışarıdan gelen metin HTML olarak yorumlanmaz.
   */
  function ogeOlustur(etiket, sinif, metin) {
    const oge = document.createElement(etiket);
    if (sinif) {
      oge.className = sinif;
    }
    if (metin !== undefined && metin !== null) {
      oge.textContent = metin;
    }
    return oge;
  }

  /** SVG ikonları için (createElementNS gerekir) */
  function svgIkonOlustur(yolVerisi) {
    const svgAdAlani = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgAdAlani, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "28");
    svg.setAttribute("height", "28");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    const yol = document.createElementNS(svgAdAlani, "path");
    yol.setAttribute("d", yolVerisi);
    yol.setAttribute("fill", "none");
    yol.setAttribute("stroke", "currentColor");
    yol.setAttribute("stroke-width", "1.8");
    yol.setAttribute("stroke-linecap", "round");
    yol.setAttribute("stroke-linejoin", "round");
    svg.appendChild(yol);

    return svg;
  }


  /* ---------- Yükleniyor durumu ---------- */

  /**
   * Hedef kapsayıcıya "iskelet" kartlar koyar (parıldayan gri kutular).
   * Ekran okuyucular için gizli bir "Yükleniyor…" metni de eklenir.
   */
  function yukleniyorGoster(hedef, adet = 6) {
    const ogeler = [];

    const gizliMetin = ogeOlustur("p", "gorsel-gizli", "Yükleniyor…");
    ogeler.push(gizliMetin);

    for (let i = 0; i < adet; i++) {
      const iskelet = ogeOlustur("div", "iskelet");
      iskelet.setAttribute("aria-hidden", "true");
      iskelet.appendChild(ogeOlustur("div", "iskelet__gorsel"));
      iskelet.appendChild(ogeOlustur("div", "iskelet__satir iskelet__satir--baslik"));
      iskelet.appendChild(ogeOlustur("div", "iskelet__satir"));
      iskelet.appendChild(ogeOlustur("div", "iskelet__satir iskelet__satir--kisa"));
      ogeler.push(iskelet);
    }

    hedef.replaceChildren(...ogeler);
    hedef.setAttribute("aria-busy", "true");
  }

  /** Yükleme bittiğinde (başarılı ya da hatalı) çağrılır */
  function yuklemeyiBitir(hedef) {
    hedef.removeAttribute("aria-busy");
  }


  /* ---------- Hata kutusu ---------- */

  /** Uyarı üçgeni ikonu */
  const UYARI_IKONU = "M12 3.5 2.5 20h19L12 3.5Zm0 6v5m0 2.6v.4";

  /**
   * Hedefin içeriğini temaya uygun bir hata kutusuyla değiştirir.
   *   ayarlar.mesaj      → "Gezegen verileri yüklenemedi."
   *   ayarlar.ipucu      → kullanıcıya ne yapabileceğini söyler
   *   ayarlar.tekrarDene → "Tekrar dene" düğmesine basılınca çağrılacak fonksiyon
   */
  function hataKutusuGoster(hedef, ayarlar) {
    const kutu = ogeOlustur("div", "hata-kutusu hud-cerceve");
    kutu.setAttribute("role", "alert");

    const ikonAlani = ogeOlustur("div", "hata-kutusu__ikon");
    ikonAlani.appendChild(svgIkonOlustur(UYARI_IKONU));

    const metinAlani = ogeOlustur("div", "hata-kutusu__metin");
    metinAlani.appendChild(ogeOlustur("p", "hata-kutusu__etiket", "Bağlantı hatası"));
    metinAlani.appendChild(ogeOlustur("p", "hata-kutusu__mesaj", ayarlar.mesaj));

    let ipucu = ayarlar.ipucu;
    if (dosyadanAcildi && ayarlar.dosyaIpucu) {
      ipucu = ayarlar.dosyaIpucu;
    }
    if (ipucu) {
      metinAlani.appendChild(ogeOlustur("p", "hata-kutusu__ipucu", ipucu));
    }

    if (typeof ayarlar.tekrarDene === "function") {
      const tekrarDugmesi = ogeOlustur("button", "dugme dugme--ikincil hata-kutusu__dugme", "Tekrar dene");
      tekrarDugmesi.type = "button";
      tekrarDugmesi.addEventListener("click", () => {
        tekrarDugmesi.disabled = true;
        ayarlar.tekrarDene();
      });
      metinAlani.appendChild(tekrarDugmesi);
    }

    kutu.append(ikonAlani, metinAlani);
    hedef.replaceChildren(kutu);
    yuklemeyiBitir(hedef);
  }


  /* ---------- localStorage ---------- */

  /**
   * localStorage bazı durumlarda (gizli sekme, file://, kapalı
   * çerezler) hata fırlatabilir. Bu sarmalayıcı hatayı yutar ve
   * varsayılan değeri döndürür; site çalışmaya devam eder.
   * Değerler JSON olarak saklanır.
   */
  const depo = {
    oku(anahtar, varsayilan = null) {
      try {
        const kayit = window.localStorage.getItem(anahtar);
        return kayit === null ? varsayilan : JSON.parse(kayit);
      } catch (hata) {
        return varsayilan;
      }
    },

    yaz(anahtar, deger) {
      try {
        window.localStorage.setItem(anahtar, JSON.stringify(deger));
        return true;
      } catch (hata) {
        return false;
      }
    },

    sil(anahtar) {
      try {
        window.localStorage.removeItem(anahtar);
      } catch (hata) {
        /* Silinemedi; yapacak bir şey yok */
      }
    }
  };


  /* ---------- Tarih ---------- */

  /** "2026-12-19T08:30:00Z" → "19 Aralık 2026" */
  function tarihBicimle(tarihMetni) {
    const tarih = new Date(tarihMetni);
    if (Number.isNaN(tarih.getTime())) {
      return "";
    }
    return tarih.toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }


  const BIR_HAFTA = 7 * 24 * 60 * 60 * 1000;
  const goreceZamanBicimi = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });

  /** "12 dakika önce", "3 saat önce", "dün"; bir haftadan eskiyse tam tarih */
  function goreceZaman(tarihMetni) {
    const fark = new Date(tarihMetni).getTime() - Date.now();
    if (Number.isNaN(fark)) {
      return "";
    }
    if (Math.abs(fark) >= BIR_HAFTA) {
      return tarihBicimle(tarihMetni);
    }

    const dakika = Math.round(fark / 60000);
    if (Math.abs(dakika) < 1) {
      return "az önce";
    }
    if (Math.abs(dakika) < 60) {
      return goreceZamanBicimi.format(dakika, "minute");
    }
    const saat = Math.round(dakika / 60);
    if (Math.abs(saat) < 24) {
      return goreceZamanBicimi.format(saat, "hour");
    }
    return goreceZamanBicimi.format(Math.round(saat / 24), "day");
  }


  /* ---------- Güvenli bağlantı ---------- */

  /** API'den gelen adresi yalnızca https: ile başlıyorsa kullan
      (javascript: gibi tehlikeli adresler bağlantıya dönüşmesin) */
  function guvenliAdres(adres) {
    try {
      const url = new URL(adres);
      return url.protocol === "https:" ? url.href : null;
    } catch (hata) {
      return null;
    }
  }


  /* ---------- HUD veri paneli ---------- */

  /**
   * Sayfa başındaki HUD panelini (<aside class="hud-panel">) doldurur.
   *   ogeler: [{ etiket: "Görev", deger: "18", ek: "2 görev sürüyor" }]
   *           (ek isteğe bağlı, değerin altına küçük yazılır)
   *   durum:  "yukleniyor" | "hazir" | "hata"
   * Değerler hesaplanmış sayı/metindir; hepsi textContent ile yazılır.
   */
  function hudPaneliDoldur(panel, ogeler, durum = "hazir") {
    const liste = panel && panel.querySelector(".hud-panel__liste");
    if (!liste) {
      return;
    }
    liste.replaceChildren(...ogeler.map(({ etiket, deger, ek }) => {
      const grup = ogeOlustur("div", "hud-panel__oge");
      const degerOgesi = ogeOlustur("dd", "hud-panel__deger", deger);
      if (ek) {
        degerOgesi.appendChild(ogeOlustur("span", "hud-panel__ek", ek));
      }
      grup.append(ogeOlustur("dt", "hud-panel__etiket", etiket), degerOgesi);
      return grup;
    }));
    panel.dataset.durum = durum;
    panel.setAttribute("aria-busy", String(durum === "yukleniyor"));
  }

  /** Yüklenirken etiketler görünsün, değerler "…" olsun */
  function hudPaneliBekliyor(panel, etiketler) {
    hudPaneliDoldur(panel, etiketler.map((etiket) => ({ etiket, deger: "…" })), "yukleniyor");
  }

  /** Veri gelmezse panel kaybolmasın, değerler "—" olsun */
  function hudPaneliHata(panel, etiketler) {
    hudPaneliDoldur(panel, etiketler.map((etiket) => ({ etiket, deger: "—", ek: "veri yok" })), "hata");
  }


  /* ---------- Arama ---------- */

  /** Aramada büyük/küçük harf ve Türkçe karakter farkını yok sayar:
      "dunya", "DÜNYA" ve "Dünya" aynı sonucu verir. */
  function sadelestir(metin) {
    return String(metin)
      .toLocaleLowerCase("tr")
      .replace(/ı/g, "i")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }


  /* ---------- Dışarıya aç ---------- */
  window.Uzay = {
    dosyadanAcildi,
    veriGetir,
    ogeOlustur,
    svgIkonOlustur,
    yukleniyorGoster,
    yuklemeyiBitir,
    hataKutusuGoster,
    depo,
    tarihBicimle,
    sadelestir,
    goreceZaman,
    guvenliAdres,
    hudPaneliDoldur,
    hudPaneliBekliyor,
    hudPaneliHata,
    /* ortak.js bunu IntersectionObserver'lı sürümle değiştirir.
       O dosya çalışmazsa bile öğeler görünür olsun diye varsayılan: */
    belirmeyiIzle(oge) {
      oge.classList.add("belir--gorunur");
    }
  };
})();
