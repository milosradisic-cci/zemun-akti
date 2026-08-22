// Ситна логика екрана „три корака“ (22.08.2026). Сва израда аката је у
// js/app.js и овде се НЕ дира — ово само отвара подешавања, склапа поља
// управника и попуњава датуме.
(function () {
  function $(id) { return document.getElementById(id); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function danas() {
    var d = new Date();
    return pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "." + d.getFullYear();
  }
  var NL = String.fromCharCode(10);

  // Подешавања су у dialog-у; дугме у заглављу их отвара.
  var dlg = $("dlgSettings");
  $("btnSettings").addEventListener("click", function () {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  });

  // ПРОФЕСИОНАЛНИ УПРАВНИК — четири поља → један ред у скривеном #upravnici
  // (app.js чита тај textarea и не мења се). Власник (22.08.2026): један ред
  // са тачка-зарезима „збуњује њих“. Додатни управници за кружни распоред
  // иду из Подешавања као наредни редови.
  var polja = ["upIme", "upAdresa", "upJmbg", "upLicenca"];
  function slozi() {
    var red = polja.map(function (id) { return ($(id).value || "").trim(); });
    var prvi = red[0] ? red.join("; ") : "";
    var ostali = (($("upravniciVise") || {}).value || "").trim();
    $("upravnici").value = [prvi, ostali].filter(Boolean).join(NL);
  }
  // На првом отварању после промене: ако textarea има ред а поља су празна,
  // растави га — подешавања из претходне верзије не смеју да се изгубе.
  (function rastavi() {
    var t = ($("upravnici").value || "").split(/\r?\n/).filter(function (x) { return x.trim(); });
    if (!t.length || polja.some(function (id) { return $(id).value; })) return;
    var c = t[0].split(/\s*;\s*/);
    polja.forEach(function (id, i) { $(id).value = (c[i] || "").trim(); });
    if (t.length > 1 && $("upravniciVise")) $("upravniciVise").value = t.slice(1).join(NL);
  })();
  polja.concat(["upravniciVise"]).forEach(function (id) {
    var el = $(id);
    if (el) el.addEventListener("input", slozi);
  });
  slozi();

  // Датуми који су били „пример“ (08.06.2026, 11.06.2021…) сада крећу
  // ПРАЗНИ, па се на првом отварању попуне данашњим даном. Кад је нешто
  // већ уписано (или враћено из меморије прегледача), не дира се.
  ["datum", "datumLep", "datumRes"].forEach(function (id) {
    var el = $(id);
    if (el && !el.value.trim()) el.value = danas();
  });
})();
