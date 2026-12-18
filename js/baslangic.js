/* =========================================================
   baslangic.js: sayfa çizilmeden ÖNCE çalışan küçük betik
   <head> içinde defer OLMADAN yüklenir. İki iş yapar:
     1. <html> öğesine "js" sınıfı ekler (CSS, hamburger menüyü
        ancak JS çalışıyorsa gizler).
     2. Kayıtlı tema tercihini hemen uygular; böylece aydınlık
        temayı seçen kullanıcı sayfa açılırken karanlık bir
        "flaş" görmez.
   ========================================================= */

(function () {
  "use strict";

  const kok = document.documentElement;
  kok.classList.add("js");

  let kayitliTema = null;
  try {
    kayitliTema = JSON.parse(window.localStorage.getItem("uzay-tema"));
  } catch (hata) {
    /* localStorage kapalıysa varsayılan (karanlık) tema kalır */
  }

  if (kayitliTema === "light") {
    kok.dataset.theme = "light";
  }
})();
