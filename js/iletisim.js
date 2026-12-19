/* =========================================================
   iletisim.js: Gözlem Bildirimi formu
     1. Alan kuralları ve Türkçe hata mesajları
     2. Anlık doğrulama (blur, input, change)
     3. Gönderim (submit + preventDefault), başarı kartı
     4. Taslak: her değişiklikte localStorage'a kaydedilir,
        sayfa açılınca geri yüklenir
     5. Açıklama için canlı karakter sayacı
   Kullanıcının yazdıkları ekrana yalnızca textContent ile yazılır.
   ========================================================= */

(function () {
  "use strict";

  const TASLAK_ANAHTARI = "uzay-form-taslagi";
  const GONDERIM_SURESI = 1200;      // sahte gönderimin süresi (ms)
  const ACIKLAMA_EN_AZ = 20;
  const ACIKLAMA_EN_COK = 500;

  const form = document.getElementById("gozlem-formu");
  if (!form) {
    return;
  }

  const formOzeti = document.getElementById("form-ozet");
  const gonderDugmesi = document.getElementById("gonder-dugmesi");
  const gonderMetni = document.getElementById("gonder-metni");
  const taslakDurumu = document.getElementById("taslak-durumu");
  const taslakBildirimi = document.getElementById("taslak-bildirimi");
  const taslakBildirimiMetni = document.getElementById("taslak-bildirimi-metin");
  const taslakTemizleDugmesi = document.getElementById("taslak-temizle");
  const sayac = document.getElementById("aciklama-sayac");
  const basariKarti = document.getElementById("basari-karti");
  const basariBaslik = document.getElementById("basari-baslik");
  const basariOzet = document.getElementById("basari-ozet");
  const yeniBildirimDugmesi = document.getElementById("yeni-bildirim");

  const alanlar = {
    ad: form.elements.ad,
    eposta: form.elements.eposta,
    tarih: form.elements.tarih,
    tur: form.elements.tur,
    konum: form.elements.konum,
    aciklama: form.elements.aciklama,
    onay: form.elements.onay
  };

  /* Kullanıcı bir alana dokunduysa (blur) o alanın hatası anında gösterilir;
     dokunmadığı alanlar ancak "Gönder"e basınca kontrol edilir. */
  const dokunulanlar = new Set();   // hatası gösterilmeye başlanan alanlar
  const degisenler = new Set();     // kullanıcının en az bir kez değiştirdiği alanlar
  let gonderiliyor = false;


  /* ---------------------------------------------------------
     Yardımcılar
     --------------------------------------------------------- */

  /** Bugünün tarihi "2026-12-19" biçiminde (yerel saate göre; toISOString UTC verir) */
  function bugununTarihi() {
    const simdi = new Date();
    const ay = String(simdi.getMonth() + 1).padStart(2, "0");
    const gun = String(simdi.getDate()).padStart(2, "0");
    return `${simdi.getFullYear()}-${ay}-${gun}`;
  }

  function saatMetni() {
    return new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  }

  function seciliTurAdi() {
    const secenek = alanlar.tur.selectedOptions[0];
    return secenek && secenek.value ? secenek.textContent : "";
  }


  /* ---------------------------------------------------------
     1. ALAN KURALLARI
     Her fonksiyon hata mesajı döndürür; alan geçerliyse "".
     --------------------------------------------------------- */
  const EPOSTA_KALIBI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const kurallar = {
    ad(alan) {
      const deger = alan.value.trim();
      if (!deger) {
        return "Adını ve soyadını yaz.";
      }
      if (deger.length < 3) {
        return "Ad soyad en az 3 karakter olmalı.";
      }
      return "";
    },

    eposta(alan) {
      const deger = alan.value.trim();
      if (!deger) {
        return "E-posta adresini yaz.";
      }
      if (alan.validity.typeMismatch || !EPOSTA_KALIBI.test(deger)) {
        return "Geçerli bir e-posta adresi yaz (ör. ad@ornek.com).";
      }
      return "";
    },

    tarih(alan) {
      // Tarayıcı geçersiz bir tarihi boş değer olarak verir
      if (alan.validity.badInput) {
        return "Geçerli bir tarih gir.";
      }
      const deger = alan.value;
      if (!deger) {
        return "Gözlem tarihini seç.";
      }
      if (deger > bugununTarihi()) {
        return "Gözlem tarihi bugünden ileri olamaz.";
      }
      if (deger < alan.min) {
        return "1900'den sonraki bir tarih seç.";
      }
      return "";
    },

    tur(alan) {
      return alan.value ? "" : "Gözlem türünü seç.";
    },

    konum(alan) {
      return alan.value.trim().length >= 2 ? "" : "Gözlemi nereden yaptığını yaz (şehir ya da ilçe).";
    },

    aciklama(alan) {
      const uzunluk = alan.value.trim().length;
      if (uzunluk === 0) {
        return "Ne gördüğünü kısaca anlat.";
      }
      if (uzunluk < ACIKLAMA_EN_AZ) {
        return `Açıklama en az ${ACIKLAMA_EN_AZ} karakter olmalı (şu an ${uzunluk}).`;
      }
      return "";
    },

    onay(alan) {
      return alan.checked ? "" : "Devam etmek için onay kutusunu işaretle.";
    }
  };


  /* ---------------------------------------------------------
     2. DOĞRULAMA VE HATA GÖSTERME
     --------------------------------------------------------- */
  function hataGoster(ad, mesaj) {
    const alan = alanlar[ad];
    const hataAlani = document.getElementById(`${ad}-hata`);
    const kapsayici = alan.closest(".alan");

    hataAlani.textContent = mesaj;
    kapsayici.classList.toggle("alan--hatali", Boolean(mesaj));
    kapsayici.classList.toggle("alan--gecerli", !mesaj && dokunulanlar.has(ad));
    if (mesaj) {
      alan.setAttribute("aria-invalid", "true");
    } else {
      alan.removeAttribute("aria-invalid");
    }
  }

  /** Alanı kontrol eder; hata varsa gösterir. Geçerliyse true döner. */
  function alaniDogrula(ad) {
    const mesaj = kurallar[ad](alanlar[ad]);
    hataGoster(ad, mesaj);
    return !mesaj;
  }

  function tumAlanlariDogrula() {
    const hatalilar = [];
    Object.keys(alanlar).forEach((ad) => {
      dokunulanlar.add(ad);
      if (!alaniDogrula(ad)) {
        hatalilar.push(ad);
      }
    });
    return hatalilar;
  }

  function formOzetiniGuncelle(hataSayisi) {
    if (hataSayisi === 0) {
      formOzeti.hidden = true;
      formOzeti.textContent = "";
      return;
    }
    formOzeti.textContent = hataSayisi === 1
      ? "Bir alanda düzeltilmesi gereken bir şey var."
      : `${hataSayisi} alanda düzeltilmesi gereken bir şey var.`;
    formOzeti.hidden = false;
  }

  /** Özet görünürken kullanıcı hataları düzelttikçe sayıyı güncel tut */
  function formOzetiniYenile() {
    if (formOzeti.hidden) {
      return;
    }
    const kalan = Object.keys(alanlar).filter((ad) => kurallar[ad](alanlar[ad])).length;
    formOzetiniGuncelle(kalan);
  }


  /* ---------------------------------------------------------
     5. KARAKTER SAYACI
     --------------------------------------------------------- */
  function sayaciGuncelle() {
    const uzunluk = alanlar.aciklama.value.length;
    sayac.textContent = `${uzunluk} / ${ACIKLAMA_EN_COK}`;
    sayac.classList.toggle("alan__sayac--yetersiz", uzunluk > 0 && alanlar.aciklama.value.trim().length < ACIKLAMA_EN_AZ);
    sayac.classList.toggle("alan__sayac--sinirda", uzunluk >= ACIKLAMA_EN_COK - 50);
  }


  /* ---------------------------------------------------------
     4. TASLAK (localStorage)
     --------------------------------------------------------- */
  let taslakZamanlayicisi = null;

  function taslakVerisi() {
    return {
      ad: alanlar.ad.value,
      eposta: alanlar.eposta.value,
      tarih: alanlar.tarih.value,
      tur: alanlar.tur.value,
      konum: alanlar.konum.value,
      aciklama: alanlar.aciklama.value,
      onay: alanlar.onay.checked
    };
  }

  function taslakBosMu(veri) {
    return !["ad", "eposta", "tarih", "tur", "konum", "aciklama"].some((ad) => String(veri[ad] || "").trim());
  }

  function taslagiKaydet() {
    taslakZamanlayicisi = null;
    const veri = taslakVerisi();
    if (taslakBosMu(veri)) {
      Uzay.depo.sil(TASLAK_ANAHTARI);
      taslakDurumu.textContent = "Taslağın bu tarayıcıda otomatik kaydedilir.";
      return;
    }
    veri.kayitZamani = new Date().toISOString();
    if (Uzay.depo.yaz(TASLAK_ANAHTARI, veri)) {
      taslakDurumu.textContent = `Taslak kaydedildi · ${saatMetni()}`;
    }
  }

  /** Her tuşta değil, yazmaya ara verince kaydet */
  function taslagiBirazSonraKaydet() {
    clearTimeout(taslakZamanlayicisi);
    taslakZamanlayicisi = setTimeout(taslagiKaydet, 400);
  }

  /** Bekleyen kaydı iptal et (taslak silinirken ya da form gönderilirken) */
  function bekleyenKaydiIptalEt() {
    clearTimeout(taslakZamanlayicisi);
    taslakZamanlayicisi = null;
  }

  function taslagiYukle() {
    const veri = Uzay.depo.oku(TASLAK_ANAHTARI);
    if (!veri || typeof veri !== "object" || taslakBosMu(veri)) {
      return;
    }

    ["ad", "eposta", "tarih", "konum", "aciklama"].forEach((ad) => {
      if (typeof veri[ad] === "string") {
        alanlar[ad].value = veri[ad];
      }
    });
    // Seçenek listede yoksa (eski bir taslak) boş bırak
    if ([...alanlar.tur.options].some((secenek) => secenek.value === veri.tur)) {
      alanlar.tur.value = veri.tur;
    }
    alanlar.onay.checked = veri.onay === true;
    sayaciGuncelle();

    const kayit = new Date(veri.kayitZamani);
    const ne = Number.isNaN(kayit.getTime())
      ? ""
      : ` (${Uzay.tarihBicimle(veri.kayitZamani)}, ${kayit.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })})`;
    taslakBildirimiMetni.textContent = `Yarım kalan taslağın geri yüklendi${ne}.`;
    taslakBildirimi.hidden = false;
  }

  function taslagiTemizle() {
    bekleyenKaydiIptalEt();
    Uzay.depo.sil(TASLAK_ANAHTARI);
    form.reset();
    dokunulanlar.clear();
    degisenler.clear();
    Object.keys(alanlar).forEach((ad) => hataGoster(ad, ""));
    formOzetiniGuncelle(0);
    sayaciGuncelle();
    taslakBildirimi.hidden = true;
    taslakDurumu.textContent = "Taslak silindi.";
    alanlar.ad.focus();
  }


  /* ---------------------------------------------------------
     3. GÖNDERİM VE BAŞARI KARTI
     Sunucu olmadığı için gönderim kısa bir bekleme ile taklit edilir.
     --------------------------------------------------------- */
  function ozetSatiri(etiket, deger) {
    const satir = Uzay.ogeOlustur("div", "basari-karti__satir");
    satir.append(
      Uzay.ogeOlustur("dt", null, etiket),
      Uzay.ogeOlustur("dd", null, deger)
    );
    return satir;
  }

  function basariKartiniGoster(veri) {
    const ilkAd = veri.ad.trim().split(/\s+/)[0];
    basariBaslik.textContent = `Teşekkürler, ${ilkAd}!`;

    const aciklama = veri.aciklama.trim();
    const kisaAciklama = aciklama.length > 160 ? `${aciklama.slice(0, 157).trimEnd()}…` : aciklama;

    basariOzet.replaceChildren(
      ozetSatiri("Tür", veri.turAdi),
      ozetSatiri("Tarih", Uzay.tarihBicimle(veri.tarih)),
      ozetSatiri("Yer", veri.konum.trim()),
      ozetSatiri("Açıklama", kisaAciklama)
    );

    form.hidden = true;
    taslakBildirimi.hidden = true;
    basariKarti.hidden = false;
    basariBaslik.focus();
  }

  function gonderimiBaslat() {
    gonderiliyor = true;
    gonderDugmesi.disabled = true;
    gonderDugmesi.setAttribute("aria-busy", "true");
    gonderMetni.textContent = "Gönderiliyor…";

    const veri = { ...taslakVerisi(), turAdi: seciliTurAdi() };

    setTimeout(() => {
      bekleyenKaydiIptalEt();
      Uzay.depo.sil(TASLAK_ANAHTARI);
      basariKartiniGoster(veri);

      gonderiliyor = false;
      gonderDugmesi.disabled = false;
      gonderDugmesi.removeAttribute("aria-busy");
      gonderMetni.textContent = "Bildirimi gönder";
    }, GONDERIM_SURESI);
  }

  function yeniBildirim() {
    form.reset();
    dokunulanlar.clear();
    degisenler.clear();
    Object.keys(alanlar).forEach((ad) => hataGoster(ad, ""));
    formOzetiniGuncelle(0);
    sayaciGuncelle();
    taslakDurumu.textContent = "Taslağın bu tarayıcıda otomatik kaydedilir.";
    basariKarti.hidden = true;
    form.hidden = false;
    alanlar.ad.focus();
  }


  /* ---------------------------------------------------------
     OLAYLAR
     --------------------------------------------------------- */
  function olaylariBagla() {
    form.addEventListener("submit", (olay) => {
      olay.preventDefault();
      if (gonderiliyor) {
        return;
      }

      const hatalilar = tumAlanlariDogrula();
      formOzetiniGuncelle(hatalilar.length);
      if (hatalilar.length > 0) {
        alanlar[hatalilar[0]].focus();   // ilk hatalı alana git
        return;
      }
      gonderimiBaslat();
    });

    Object.entries(alanlar).forEach(([ad, alan]) => {
      // Alandan çıkınca kontrol et; ama yalnızca kullanıcı alanı değiştirdiyse.
      // Tab ile boş alanların üzerinden geçmek hata göstermesin.
      alan.addEventListener("blur", () => {
        if (!degisenler.has(ad) && !dokunulanlar.has(ad)) {
          return;
        }
        dokunulanlar.add(ad);
        alaniDogrula(ad);
        formOzetiniYenile();
      });

      // Yazarken: daha önce kontrol edildiyse anında yeniden kontrol et
      const olayAdi = alan.type === "checkbox" || alan.tagName === "SELECT" ? "change" : "input";
      alan.addEventListener(olayAdi, () => {
        degisenler.add(ad);
        if (dokunulanlar.has(ad)) {
          alaniDogrula(ad);
          formOzetiniYenile();
        }
        taslagiBirazSonraKaydet();
      });
    });

    alanlar.aciklama.addEventListener("input", sayaciGuncelle);
    taslakTemizleDugmesi.addEventListener("click", taslagiTemizle);
    yeniBildirimDugmesi.addEventListener("click", yeniBildirim);

    // Sayfadan çıkarken henüz yazılmamış (bekleyen) bir kayıt varsa hemen yaz
    window.addEventListener("pagehide", () => {
      if (taslakZamanlayicisi !== null && !gonderiliyor) {
        clearTimeout(taslakZamanlayicisi);
        taslagiKaydet();
      }
    });
  }


  /* ---------------------------------------------------------
     Sayfa başı HUD paneli: "Bu geceki gök"
     Bu sayfanın veri dosyası yok; değerler bugünün tarihinden
     hesaplanır. Ay evresi: bilinen bir yeni Ay anından (6 Ocak
     2000, 18:14 UTC) bu yana geçen günlerin, sinodik aya
     (29,53 gün: yeni Ay'dan yeni Ay'a) bölümünden kalan
     "Ay yaşı". Aydınlık oranı yaşın kosinüsünden bulunur.
     --------------------------------------------------------- */
  const gokPaneli = document.getElementById("hud-panel");
  const SINODIK_AY = 29.530588853;              // gün
  const REFERANS_YENI_AY = Date.UTC(2000, 0, 6, 18, 14);
  const BIR_GUN = 24 * 60 * 60 * 1000;
  const AY_EVRELERI = [                         // [Ay yaşının üst sınırı (gün), evre]
    [1.85, "Yeni Ay"],
    [5.54, "Büyüyen hilal"],
    [9.23, "İlk dördün"],
    [12.92, "Büyüyen şişkin Ay"],
    [16.61, "Dolunay"],
    [20.3, "Küçülen şişkin Ay"],
    [23.99, "Son dördün"],
    [27.68, "Küçülen hilal"],
    [Infinity, "Yeni Ay"]
  ];

  function ayDurumu(tarih) {
    const gecenGun = (tarih.getTime() - REFERANS_YENI_AY) / BIR_GUN;
    const yas = ((gecenGun % SINODIK_AY) + SINODIK_AY) % SINODIK_AY;
    const aydinlik = (1 - Math.cos((2 * Math.PI * yas) / SINODIK_AY)) / 2;
    const evre = AY_EVRELERI.find(([sinir]) => yas < sinir)[1];
    return { yas, aydinlik, evre };
  }

  /** Ay ne kadar parlaksa sönük cisimler o kadar zor görünür */
  function gozlemKosulu(aydinlik) {
    if (aydinlik < 0.35) {
      return ["Karanlık gök", "sönük meteorlar için uygun"];
    }
    if (aydinlik < 0.75) {
      return ["Orta", "parlak gezegenler rahat görünür"];
    }
    return ["Parlak Ay", "sönük cisimler zor seçilir"];
  }

  function gokPaneliniGuncelle() {
    const simdi = new Date();
    const ay = ayDurumu(simdi);
    const [kosul, kosulNotu] = gozlemKosulu(ay.aydinlik);
    const gunAdi = simdi.toLocaleDateString("tr-TR", { weekday: "long" });
    const saatDilimi = Intl.DateTimeFormat().resolvedOptions().timeZone || "";

    Uzay.hudPaneliDoldur(gokPaneli, [
      {
        etiket: "Bugün",
        deger: simdi.toLocaleDateString("tr-TR", { day: "numeric", month: "long" }),
        ek: `${simdi.getFullYear()}, ${gunAdi}`
      },
      {
        etiket: "Yerel saat",
        deger: simdi.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
        ek: saatDilimi.replace(/_/g, " ")
      },
      {
        etiket: "Ay evresi",
        deger: ay.evre,
        ek: `%${Math.round(ay.aydinlik * 100)} aydınlık · ${ay.yas.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} günlük`
      },
      { etiket: "Gözlem koşulu", deger: kosul, ek: kosulNotu }
    ]);
  }


  /* BAŞLAT */
  gokPaneliniGuncelle();
  // Saat güncel kalsın; sekme arka plandayken boşa çalışmasın
  window.setInterval(() => {
    if (!document.hidden) {
      gokPaneliniGuncelle();
    }
  }, 30 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      gokPaneliniGuncelle();
    }
  });
  alanlar.tarih.max = bugununTarihi();   // takvimde gelecek günler seçilemesin
  olaylariBagla();
  taslagiYukle();
  sayaciGuncelle();
})();
