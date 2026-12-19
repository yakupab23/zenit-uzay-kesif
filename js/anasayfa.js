/* =========================================================
   anasayfa.js: ana sayfa
     1. Canlı görev sayacı (T+SS:DD:SN, sayfa açıldığından beri)
     2. Hero'daki Jüpiter için HUD veri etiketleri (data.json)
     3. Hero görselinde kaydırma parallax'ı
   (Öne çıkan gezegenler ve haber önizlemesi 10. adımda eklenecek.)
   ========================================================= */

(function () {
  "use strict";

  const hareketAzaltSorgusu = window.matchMedia("(prefers-reduced-motion: reduce)");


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
    setInterval(sayaciGuncelle, 1000);
  }


  /* ---------------------------------------------------------
     2. HUD VERİ ETİKETLERİ
     Değerler data.json'daki Jüpiter kaydından gelir. Veri
     yüklenemezse etiketler gösterilmez (görsel süs olduğu için
     burada hata kutusu açılmaz).
     --------------------------------------------------------- */
  const sayiBicimi = new Intl.NumberFormat("tr-TR");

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
      const veri = await Uzay.veriGetir("data/data.json");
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


  /* BAŞLAT: her parça kendi try/catch'i içinde */
  [sayaciBaslat, hudEtiketleriniDoldur, parallaxiKur].forEach((kurulum) => {
    try {
      kurulum();
    } catch (hata) {
      console.error(`${kurulum.name} başlatılamadı:`, hata);
    }
  });
})();
