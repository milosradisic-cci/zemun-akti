// Ситна логика екрана „три корака“ (22.08.2026). Сва израда аката је у
// js/app.js и овде се НЕ дира — ово само отвара подешавања и попуњава датуме.
(function () {
  function $(id) { return document.getElementById(id); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function danas() {
    var d = new Date();
    return pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "." + d.getFullYear();
  }

  // Подешавања су у dialog-у; дугме у заглављу их отвара.
  var dlg = $("dlgSettings");
  $("btnSettings").addEventListener("click", function () {
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
  });

  // Датуми који су били „пример“ (08.06.2026, 11.06.2021…) сада крећу
  // ПРАЗНИ, па се на првом отварању попуне данашњим даном. Кад је нешто
  // већ уписано (или враћено из меморије прегледача), не дира се.
  ["datum", "datumLep", "datumRes"].forEach(function (id) {
    var el = $(id);
    if (el && !el.value.trim()) el.value = danas();
  });
})();
