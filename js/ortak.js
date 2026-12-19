/* =========================================================
   ortak.js: her sayfada çalışan kod
     1. Hamburger menü (aç/kapat, Esc, dışarı tıklama)
     2. Karanlık/aydınlık tema (tercih localStorage'da)
     3. Kaydırınca beliren bölümler (IntersectionObserver)
     4. Yatay kayan filtre şeritleri (telefonda kenar solması, klavye)
     5. Katmanlı yıldız parallax'ı (kaydırınca katmanlar farklı hızda)
     6. Kartlarda 3B eğilme + imleci izleyen ışık (yalnız fareli cihaz)
     7. Görünmeyen animasyonları durdurma (ekran dışı / gizli sekme)
   Her parça ayrı başlatılır; biri hata verse bile diğerleri
   çalışmaya devam eder.
   ========================================================= */

(function () {
  "use strict";

  const TEMA_ANAHTARI = "uzay-tema";
  const AYDINLIK_SINIFI = "tema-aydinlik";
  const masaustuSorgusu = window.matchMedia("(min-width: 1024px)");
  const hareketAzaltSorgusu = window.matchMedia("(prefers-reduced-motion: reduce)");


  /* ---------------------------------------------------------
     1. HAMBURGER MENÜ
     --------------------------------------------------------- */
  function menuyuKur() {
    const menuDugmesi = document.getElementById("menu-dugmesi");
    const menu = document.getElementById("ana-menu");
    if (!menuDugmesi || !menu) {
      return;
    }

    function menuAcikMi() {
      return menu.classList.contains("ana-menu--acik");
    }

    function menuyuAyarla(acilsin) {
      menu.classList.toggle("ana-menu--acik", acilsin);
      menuDugmesi.setAttribute("aria-expanded", String(acilsin));
      menuDugmesi.setAttribute("aria-label", acilsin ? "Menüyü kapat" : "Menüyü aç");
    }

    // Düğmeye tıklayınca aç/kapat
    menuDugmesi.addEventListener("click", () => {
      menuyuAyarla(!menuAcikMi());
    });

    // Menüdeki bir bağlantıya tıklayınca kapat
    menu.addEventListener("click", (olay) => {
      if (olay.target.closest("a")) {
        menuyuAyarla(false);
      }
    });

    // Esc tuşu menüyü kapatır ve odağı düğmeye geri verir
    document.addEventListener("keydown", (olay) => {
      if (olay.key === "Escape" && menuAcikMi()) {
        menuyuAyarla(false);
        menuDugmesi.focus();
      }
    });

    /* Klavye sırası: HTML'de bağlantılar düğmeden ÖNCE gelir (masaüstü
       için doğru sıra). Telefonda menü açıkken Tab, düğmeden ilk
       bağlantıya; ilk bağlantıda Shift+Tab düğmeye geri gider. */
    const menuBaglantilari = () => [...menu.querySelectorAll("a")];

    menuDugmesi.addEventListener("keydown", (olay) => {
      if (olay.key === "Tab" && !olay.shiftKey && menuAcikMi()) {
        olay.preventDefault();
        menuBaglantilari()[0].focus();
      }
    });

    menu.addEventListener("keydown", (olay) => {
      if (olay.key === "Tab" && olay.shiftKey && menuAcikMi()
          && olay.target === menuBaglantilari()[0]) {
        olay.preventDefault();
        menuDugmesi.focus();
      }
    });

    // Odak hem menüden hem düğmeden çıkarsa (ör. son bağlantıdan Tab) kapat
    function odakDisaridaysaKapat(olay) {
      const yeniOdak = olay.relatedTarget;
      if (menuAcikMi() && yeniOdak && !menu.contains(yeniOdak) && yeniOdak !== menuDugmesi) {
        menuyuAyarla(false);
      }
    }
    menu.addEventListener("focusout", odakDisaridaysaKapat);
    menuDugmesi.addEventListener("focusout", odakDisaridaysaKapat);

    // Menünün dışına tıklayınca kapat
    document.addEventListener("click", (olay) => {
      const iceride = menu.contains(olay.target) || menuDugmesi.contains(olay.target);
      if (menuAcikMi() && !iceride) {
        menuyuAyarla(false);
      }
    });

    // Pencere masaüstü genişliğine büyürse açık kalmasın
    masaustuSorgusu.addEventListener("change", (olay) => {
      if (olay.matches) {
        menuyuAyarla(false);
      }
    });
  }


  /* ---------------------------------------------------------
     2. TEMA (karanlık / aydınlık)
     Tema, <html> öğesindeki "tema-aydinlik" sınıfıyla (classList)
     değişir; renklerin hepsi CSS değişkenlerinde. İlk uygulama
     baslangic.js'te yapılır, burada yalnızca düğme bağlanır.
     Düğme bir "aç/kapat" düğmesidir: adı sabit ("Aydınlık tema"),
     durumu aria-pressed ile bildirilir.
     --------------------------------------------------------- */
  function temayiKur() {
    const temaDugmesi = document.getElementById("tema-dugmesi");
    if (!temaDugmesi) {
      return;
    }
    const kok = document.documentElement;
    const temaRengiEtiketi = document.querySelector('meta[name="theme-color"]');

    function aydinlikMi() {
      return kok.classList.contains(AYDINLIK_SINIFI);
    }

    // Düğmenin durumunu, ipucu metnini ve tarayıcı çubuğu rengini güncelle
    function dugmeyiGuncelle() {
      const aydinlik = aydinlikMi();
      temaDugmesi.setAttribute("aria-pressed", String(aydinlik));
      temaDugmesi.setAttribute("title", aydinlik ? "Karanlık temaya geç" : "Aydınlık temaya geç");
      if (temaRengiEtiketi) {
        temaRengiEtiketi.setAttribute("content", aydinlik ? "#f3ecdc" : "#070a1f");
      }
    }

    temaDugmesi.addEventListener("click", () => {
      const aydinlik = kok.classList.toggle(AYDINLIK_SINIFI);
      Uzay.depo.yaz(TEMA_ANAHTARI, aydinlik ? "light" : "dark");
      dugmeyiGuncelle();
    });

    // Tema başka bir sekmede değişirse bu sekme de uysun
    window.addEventListener("storage", (olay) => {
      if (olay.key === TEMA_ANAHTARI) {
        kok.classList.toggle(AYDINLIK_SINIFI, Uzay.depo.oku(TEMA_ANAHTARI, "dark") === "light");
        dugmeyiGuncelle();
      }
    });

    dugmeyiGuncelle();
  }


  /* ---------------------------------------------------------
     3. KAYDIRINCA BELİRME
     "belir" sınıflı öğeler ekrana girince "belir--gorunur"
     sınıfını alır (CSS'te yumuşakça yukarı kayıp görünür).
     Dinamik oluşturulan kartlar için Uzay.belirmeyiIzle(oge)
     kullanılır.
     --------------------------------------------------------- */
  function belirmeyiKur() {
    const kok = document.documentElement;
    const destekleniyor = "IntersectionObserver" in window;

    // Animasyon istenmiyorsa ya da tarayıcı desteklemiyorsa: hepsini hemen göster
    if (!destekleniyor || hareketAzaltSorgusu.matches) {
      Uzay.belirmeyiIzle = (oge) => oge.classList.add("belir--gorunur");
      document.querySelectorAll(".belir").forEach(Uzay.belirmeyiIzle);
      return;
    }

    const gozlemci = new IntersectionObserver((girdiler) => {
      girdiler.forEach((girdi) => {
        if (girdi.isIntersecting) {
          girdi.target.classList.add("belir--gorunur");
          gozlemci.unobserve(girdi.target);   // bir kez belirmesi yeterli
        }
      });
    }, {
      // Öğenin üst kenarı ekranın alt %8'lik kısmını geçince belirir.
      // Eşik 0: çok uzun bölümlerin (ör. zaman çizelgesi) %10'u hiçbir
      // zaman aynı anda ekrana sığmadığı için oran eşiği kullanılmaz.
      rootMargin: "0px 0px -8% 0px",
      threshold: 0
    });

    Uzay.belirmeyiIzle = (oge) => gozlemci.observe(oge);

    // CSS, öğeleri ancak bu sınıf varken gizler; JS çökerse içerik görünür kalır
    kok.classList.add("belirme-hazir");
    document.querySelectorAll(".belir").forEach(Uzay.belirmeyiIzle);
  }


  /* ---------------------------------------------------------
     4. YATAY KAYAN FİLTRE ŞERİTLERİ
     Telefonda .filtre-grubu tek satır olur ve yatay kayar (CSS).
     Burada yalnızca şeridin hangi kenarında gizli düğme kaldığı
     hesaplanır: --sol-gizli / --sag-gizli sınıfları o kenarda
     solma (mask) gösterir. Tab ile odaklanan düğme görünür alana
     kaydırılır. Tablet/masaüstünde şerit kaymadığı için sınıflar
     kendiliğinden düşer.
     --------------------------------------------------------- */
  function filtreSeritleriniKur() {
    document.querySelectorAll(".filtre-grubu").forEach((serit) => {
      let bekleyenKare = false;

      function kenarlariGuncelle() {
        bekleyenKare = false;
        const tasma = serit.scrollWidth - serit.clientWidth;
        serit.classList.toggle("filtre-grubu--sol-gizli", tasma > 1 && serit.scrollLeft > 1);
        serit.classList.toggle("filtre-grubu--sag-gizli", tasma > 1 && serit.scrollLeft < tasma - 1);
      }

      function birazSonraGuncelle() {
        if (!bekleyenKare) {
          bekleyenKare = true;
          window.requestAnimationFrame(kenarlariGuncelle);
        }
      }

      serit.addEventListener("scroll", birazSonraGuncelle, { passive: true });

      // Genişlik değişince (döndürme, pencere) ve düğmeler sonradan
      // eklenince (haber siteleri, onlu yıllar JS ile gelir) yeniden hesapla
      if ("ResizeObserver" in window) {
        new ResizeObserver(birazSonraGuncelle).observe(serit);
      } else {
        window.addEventListener("resize", birazSonraGuncelle);
      }
      new MutationObserver(birazSonraGuncelle).observe(serit, { childList: true, subtree: true, characterData: true });

      // Klavye: odaklanan düğme solma alanının altında kalmasın
      serit.addEventListener("focusin", (olay) => {
        if (serit.scrollWidth > serit.clientWidth && olay.target.matches(".filtre")) {
          olay.target.scrollIntoView({
            block: "nearest",
            inline: "nearest",
            behavior: hareketAzaltSorgusu.matches ? "auto" : "smooth"
          });
        }
      });

      kenarlariGuncelle();
    });
  }


  /* ---------------------------------------------------------
     5. KATMANLI YILDIZ PARALLAX'I
     Kaydırma olayı "passive" dinlenir (tarayıcı kaydırmayı
     beklemeden yapar); hesap requestAnimationFrame içinde, kare
     başına en fazla bir kez. Her katman yalnızca kendi "translate"
     özelliğini değiştirir: sayfanın geri kalanının stili yeniden
     hesaplanmaz. Hız ve desen boyu CSS'ten okunur (tek kaynak).
     --------------------------------------------------------- */
  function yildizParallaxiniKur() {
    if (hareketAzaltSorgusu.matches) {
      return;
    }

    // Aydınlık temada desenler farklı boyda olabilir: değerler her
    // tema değişiminde yeniden okunur (her karede değil)
    function katmanlariOku() {
      return [...document.querySelectorAll(".yildiz-katmani")].map((katman) => {
        const stil = window.getComputedStyle(katman);
        return {
          katman,
          hiz: parseFloat(stil.getPropertyValue("--parallax-hizi")) || 0,
          karo: parseFloat(stil.getPropertyValue("--karo")) || 1
        };
      }).filter(({ hiz }) => hiz > 0);
    }

    let katmanlar = katmanlariOku();

    if (katmanlar.length === 0) {
      return;
    }

    const kok = document.documentElement;
    let aydinlik = kok.classList.contains(AYDINLIK_SINIFI);
    new MutationObserver(() => {
      if (kok.classList.contains(AYDINLIK_SINIFI) !== aydinlik) {
        aydinlik = !aydinlik;
        katmanlar = katmanlariOku();
        konumlariGuncelle();
      }
    }).observe(kok, { attributes: true, attributeFilter: ["class"] });

    let bekleyenKare = false;

    function konumlariGuncelle() {
      bekleyenKare = false;
      const kayma = window.scrollY;
      katmanlar.forEach(({ katman, hiz, karo }) => {
        // Desen her "karo" pikselde tekrarlar: modu almak görüntüyü
        // değiştirmez ama katmanın ekrandan kaymasını önler
        const ofset = -((kayma * hiz) % karo);
        katman.style.translate = `0 ${ofset.toFixed(1)}px`;
      });
    }

    window.addEventListener("scroll", () => {
      if (!bekleyenKare) {
        bekleyenKare = true;
        window.requestAnimationFrame(konumlariGuncelle);
      }
    }, { passive: true });

    konumlariGuncelle();   // sayfa ortadan açılırsa (geri dönüş, #bağlantı)
  }


  /* ---------------------------------------------------------
     6. KARTLARDA 3B EĞİLME + IŞIK
     Fare kartın üzerinde gezdikçe kart o yöne hafifçe eğilir ve
     imlecin altında yumuşak bir ışık belirir (CSS: --isik-x/-y).
     - Yalnızca fareli cihazlarda (hover + ince imleç); dokunmatikte
       ve "hareketi azalt" açıkken hiç bağlanmaz.
     - Kartlar JS ile sonradan oluştuğu için olaylar belgeye bir kez
       bağlanır (event delegation), kartlara tek tek değil.
     - Hesap requestAnimationFrame içinde, kare başına bir kez: önce
       ölç (getBoundingClientRect), sonra yaz (transform).
     --------------------------------------------------------- */
  const EGILEN_KARTLAR = ".gezegen-kart, .serit-kart";
  const EN_FAZLA_EGIM = 7;   // derece

  function egilmeyiKur() {
    const fareliCihaz = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fareliCihaz.matches || hareketAzaltSorgusu.matches) {
      return;
    }

    let aktifKart = null;
    let fareX = 0;
    let fareY = 0;
    let bekleyenKare = false;

    function egimiCiz() {
      bekleyenKare = false;
      if (!aktifKart) {
        return;
      }
      const kutu = aktifKart.getBoundingClientRect();
      // 0–1 arası konum; kenarda taşmasın diye sınırlanır
      const oranX = Math.min(Math.max((fareX - kutu.left) / kutu.width, 0), 1);
      const oranY = Math.min(Math.max((fareY - kutu.top) / kutu.height, 0), 1);
      const egimY = (oranX - 0.5) * 2 * EN_FAZLA_EGIM;
      const egimX = (0.5 - oranY) * 2 * EN_FAZLA_EGIM;

      aktifKart.style.transform =
        `perspective(900px) rotateX(${egimX.toFixed(2)}deg) rotateY(${egimY.toFixed(2)}deg) translateY(-4px)`;
      aktifKart.style.setProperty("--isik-x", `${(oranX * 100).toFixed(1)}%`);
      aktifKart.style.setProperty("--isik-y", `${(oranY * 100).toFixed(1)}%`);
    }

    function kareIste() {
      if (!bekleyenKare) {
        bekleyenKare = true;
        window.requestAnimationFrame(egimiCiz);
      }
    }

    function kartiBirak() {
      if (!aktifKart) {
        return;
      }
      aktifKart.classList.remove("kart--egik");
      aktifKart.style.removeProperty("transform");   // CSS geçişiyle düzelir
      aktifKart = null;
    }

    document.addEventListener("pointerover", (olay) => {
      if (olay.pointerType !== "mouse") {
        return;
      }
      const kart = olay.target.closest(EGILEN_KARTLAR);
      if (kart && kart !== aktifKart) {
        kartiBirak();
        aktifKart = kart;
        kart.classList.add("kart--egik");
      }
    });

    document.addEventListener("pointermove", (olay) => {
      if (aktifKart && olay.pointerType === "mouse") {
        fareX = olay.clientX;
        fareY = olay.clientY;
        kareIste();
      }
    }, { passive: true });

    document.addEventListener("pointerout", (olay) => {
      // Kartın içindeki bir öğeye geçiş "çıkış" sayılmaz
      if (aktifKart && !aktifKart.contains(olay.relatedTarget)) {
        kartiBirak();
      }
    });

    // Fare dururken sayfa kayarsa kartın altındaki nokta değişir
    window.addEventListener("scroll", () => {
      if (aktifKart) {
        kareIste();
      }
    }, { passive: true });
  }


  /* ---------------------------------------------------------
     7. GÖRÜNMEYEN ANİMASYONLARI DURDURMA
     - Sonsuz dönen animasyonu olan öğeler (radar, dönen Jüpiter,
       HUD paneli, canlı göstergeler, zaman çizelgesindeki roket)
       ekrandan çıkınca "animasyon-durdu" sınıfını alır; CSS içlerindeki
       animasyonları duraklatır (IntersectionObserver).
     - Sekme arka plana geçince <html> "sayfa-gizli" sınıfını alır;
       ekrana sabit katmanlar (yıldızlar, bulutsu lekeler) dahil her
       şey durur (visibilitychange). Sayaç gibi JS döngüleri de
       document.hidden'a bakıp boşa çalışmaz (anasayfa.js, iletisim.js).
     --------------------------------------------------------- */
  const DONGULU_OGELER = ".radar, .giris__gorsel, .hud-panel, .canli-nokta, .canli-durum, .zaman-cizelgesi";

  function animasyonDurdurmayiKur() {
    const kok = document.documentElement;
    document.addEventListener("visibilitychange", () => {
      kok.classList.toggle("sayfa-gizli", document.hidden);
    });

    if (!("IntersectionObserver" in window)) {
      return;
    }
    const gozlemci = new IntersectionObserver((girdiler) => {
      girdiler.forEach((girdi) => {
        girdi.target.classList.toggle("animasyon-durdu", !girdi.isIntersecting);
      });
    }, { rootMargin: "100px 0px" });   // ekrana girmeden az önce başlasın

    document.querySelectorAll(DONGULU_OGELER).forEach((oge) => gozlemci.observe(oge));
  }


  /* ---------------------------------------------------------
     BAŞLAT: her parça kendi try/catch'i içinde
     --------------------------------------------------------- */
  [menuyuKur, temayiKur, belirmeyiKur, filtreSeritleriniKur, yildizParallaxiniKur, egilmeyiKur, animasyonDurdurmayiKur].forEach((kurulum) => {
    try {
      kurulum();
    } catch (hata) {
      console.error(`${kurulum.name} başlatılamadı:`, hata);
    }
  });
})();
