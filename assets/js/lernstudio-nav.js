/* =====================================================================
   ABU Cockpit – Lernstudio-Übersichten
   Liest ABU.LERNSTUDIO (lernstudio/katalog.js) und rendert je nach
   <body data-ebene="…">:
     data-ebene="lehrjahre"                       → Lehrjahr-Kacheln
     data-ebene="themen" data-lehrjahr="lehrjahr-1" → Themen-Kacheln
   Erwartet im HTML: #crumbs, #page-title, #page-lead, #content
   ===================================================================== */
(function (ABU) {
  "use strict";

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function n(count, one, many) { return count + " " + (count === 1 ? one : many); }
  function rlp(lj) {
    var label = ABU.RLP && ABU.RLP[lj.rlp];
    return label ? '<span class="rlp rlp--' + esc(lj.rlp) + '">' + esc(label) + "</span>" : "";
  }

  function crumbs(items) {
    var sep = ABU.icon("chevron-right");
    return items.map(function (it, i) {
      var last = i === items.length - 1;
      return "<li>" + (i ? sep : "") +
        (last ? '<span aria-current="page">' + esc(it[0]) + "</span>"
              : '<a href="' + esc(it[1]) + '">' + esc(it[0]) + "</a>") + "</li>";
    }).join("");
  }

  function yearTile(lj, i) {
    var live = lj.themen.filter(function (t) { return t.status === "live"; }).length;
    var ok = live > 0;
    var inner =
      '<div class="tile__top"><span class="year-nr" aria-hidden="true">' + lj.nr + "</span>" +
      (ok ? '<span class="chip chip--live">' + n(live, "Thema", "Themen") + " verfügbar</span>"
          : '<span class="chip chip--soon">' + ABU.icon("clock") + "In Vorbereitung</span>") + "</div>" +
      "<div><h2>" + esc(lj.titel) + "</h2>" + rlp(lj) + "</div>" +
      "<p>" + esc(lj.kurz) + "</p>" +
      '<div class="tile__foot"><span>' + esc(lj.themen.map(function (t) { return t.titel; }).join(" · ") || "Themen folgen") + "</span>" +
      '<span class="tile__cta">Öffnen' + ABU.icon("arrow-right") + "</span></div>";
    return '<li><a class="card tile reveal' + (ok ? "" : " tile--soon") + '" style="--i:' + (i + 2) + '" href="' + esc(lj.id) + '/">' + inner + "</a></li>";
  }

  function themeTile(t, i) {
    var live = t.status === "live";
    var goals = (t.lernziele || []).map(function (g) {
      return "<li><b>" + esc(g[0]) + "</b>" + esc(g[1]) + "</li>";
    }).join("");
    var inner =
      '<div class="tile__top"><span class="icon-tile">' + ABU.icon(t.icon) + "</span>" +
      (live ? '<span class="chip chip--live">Verfügbar</span>'
            : '<span class="chip chip--soon">' + ABU.icon("clock") + "In Entwicklung</span>") + "</div>" +
      "<div>" + (t.nr ? '<span class="theme-nr">Thema ' + esc(t.nr) + "</span>" : "") + "<h2>" + esc(t.titel) + "</h2></div>" +
      "<p>" + esc(t.kurz) + "</p>" +
      (goals ? '<ul class="goals" aria-label="Lernziele">' + goals + "</ul>" : "") +
      '<div class="tile__foot"><span>' + ((t.lernziele || []).length ? n(t.lernziele.length, "Lernziel", "Lernziele") + " · 4 Niveaustufen" : "Lernziele folgen") + "</span>" +
      (live ? '<span class="tile__cta">Üben' + ABU.icon("arrow-right") + "</span>" : "") + "</div>";
    var cls = "card tile reveal" + (live ? "" : " tile--soon");
    var style = ' style="--i:' + (i + 2) + '"';
    return "<li>" + (live
      ? '<a class="' + cls + '"' + style + ' href="' + esc(t.id) + '/">' + inner + "</a>"
      : '<article class="' + cls + '"' + style + ">" + inner + "</article>") + "</li>";
  }

  function render() {
    var data = ABU.LERNSTUDIO, body = document.body;
    var ebene = body.getAttribute("data-ebene");
    var $ = function (id) { return document.getElementById(id); };

    if (ebene === "lehrjahre") {
      $("crumbs").innerHTML = crumbs([["ABU Cockpit", "../"], ["Lernstudio"]]);
      $("content").innerHTML = '<ul class="tile-grid tile-grid--3">' + data.lehrjahre.map(yearTile).join("") + "</ul>";
    } else if (ebene === "themen") {
      var lj = data.lehrjahre.filter(function (x) { return x.id === body.getAttribute("data-lehrjahr"); })[0];
      if (!lj) return;
      document.title = lj.titel + " · ABU Lernstudio · ABU Cockpit";
      $("crumbs").innerHTML = crumbs([["ABU Cockpit", "../../"], ["Lernstudio", "../"], [lj.titel]]);
      $("page-title").innerHTML = esc(lj.titel) + " " + rlp(lj);
      $("page-lead").textContent = lj.themen.length
        ? "Wählen Sie ein Thema. Innerhalb des Themas üben Sie die einzelnen Lernziele auf vier Niveaustufen."
        : lj.kurz;
      $("content").innerHTML = lj.themen.length
        ? '<ul class="tile-grid">' + lj.themen.map(themeTile).join("") + "</ul>"
        : '<div class="card empty reveal" style="--i:2"><span class="icon-tile">' + ABU.icon("calendar") + "</span><div>" +
          "<h2>Themen in Vorbereitung</h2><p>Für das " + esc(lj.titel) + " werden die Übungen zurzeit erstellt. " +
          'Üben Sie in der Zwischenzeit die Themen der anderen Lehrjahre. <a href="../">Zur Übersicht</a></p></div></div>';
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });
    var bar = document.querySelector(".topbar");
    function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    requestAnimationFrame(function () { body.classList.add("is-ready"); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})(window.ABU = window.ABU || {});
