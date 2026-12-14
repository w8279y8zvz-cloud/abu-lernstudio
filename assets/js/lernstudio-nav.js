/* =====================================================================
   ABU Cockpit – Lernstudio-Übersichten
   Liest ABU.LERNSTUDIO (lernstudio/katalog.js) und rendert je nach
   <body data-ebene="…">:
     data-ebene="lehrjahre"                         → Lehrjahr-Kacheln
     data-ebene="themen" data-lehrjahr="lehrjahr-1" → Themen-Kacheln
   Erwartet im HTML: #crumbs, #page-title, #page-lead, #content
   Fortschritt (nur lokal) über assets/js/progress.js.
   ===================================================================== */
(function (ABU) {
  "use strict";

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function n(count, one, many) { return count + " " + (count === 1 ? one : many); }
  function prog(t) { return ABU.progress ? ABU.progress(t) : null; }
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
    var live = 0, total = 0, done = 0, any = false;
    lj.themen.forEach(function (t) {
      if (t.status !== "live") return;
      live++; total += (t.lernziele || []).length;
      var p = prog(t);
      if (p) { any = true; done += p.done; }
    });
    var pct = total ? Math.round(done / total * 100) : 0;
    var inner =
      '<div class="tile__top"><span class="year-badge" aria-hidden="true">' + lj.nr + "</span>" +
      (live ? '<span class="chip chip--live">' + n(live, "Thema", "Themen") + " verfügbar</span>"
            : '<span class="chip chip--soon">' + ABU.icon("clock") + "In Vorbereitung</span>") + "</div>" +
      "<div><h2>" + esc(lj.titel) + "</h2>" + rlp(lj) + "</div>" +
      "<p>" + esc(lj.kurz) + "</p>" +
      '<ul class="theme-pills">' + lj.themen.map(function (t) {
        return '<li class="' + (t.status === "live" ? "" : "is-soon") + '">' + ABU.icon(t.icon) + esc(t.titel) + "</li>";
      }).join("") + "</ul>" +
      '<div class="tile__foot">' +
      (any ? '<div class="tile__progress"><span>Ihr Fortschritt · ' + pct + ' %</span><div class="bar" data-p="' + pct + '"><span></span></div></div>'
           : "<span>" + (lj.themen.length ? n(lj.themen.length, "Thema", "Themen") : "Themen folgen") + "</span>") +
      '<span class="tile__cta">Öffnen' + ABU.icon("arrow-right") + "</span></div>";
    return '<li><a class="card lift tile reveal year-' + lj.nr + (live ? "" : " tile--soon") + '" style="--i:' + (i + 2) + '" href="' + esc(lj.id) + '/">' + inner + "</a></li>";
  }

  function themeTile(t, i) {
    var live = t.status === "live", p = live ? prog(t) : null;
    var goals = (t.lernziele || []).map(function (g) {
      var st = p ? p.goals[g[0]] : "";
      var mark = st === "done" ? ABU.icon("check") : "";
      var label = st === "done" ? ", abgeschlossen" : st === "started" ? ", begonnen" : "";
      return '<li class="' + (st ? "is-" + st : "") + '"><b>' + esc(g[0]) + "</b><span>" + esc(g[1]) +
        (label ? '<span class="visually-hidden">' + label + "</span>" : "") + "</span>" + mark + "</li>";
    }).join("");
    var head = '<div class="tile__top"><span class="icon-tile">' + ABU.icon(t.icon) + "</span>" +
      (p ? '<span class="ring" data-p="' + p.pct + '" role="img" aria-label="' + p.pct + ' Prozent abgeschlossen">' + p.pct + "%</span>"
         : live ? '<span class="chip chip--live">Verfügbar</span>'
                : '<span class="chip chip--soon">' + ABU.icon("clock") + "In Entwicklung</span>") + "</div>";
    var foot = p
      ? "<span>" + p.done + " von " + p.total + " abgeschlossen · " + esc(p.name) + "</span>"
      : "<span>" + ((t.lernziele || []).length ? n(t.lernziele.length, "Lernziel", "Lernziele") + " · 4 Niveaustufen" : "Lernziele folgen") + "</span>";
    var inner = head +
      "<div>" + (t.nr ? '<span class="theme-nr">Thema ' + esc(t.nr) + "</span>" : "") + "<h2>" + esc(t.titel) + "</h2></div>" +
      "<p>" + esc(t.kurz) + "</p>" +
      (goals ? '<ul class="goals" aria-label="Lernziele">' + goals + "</ul>" : "") +
      '<div class="tile__foot">' + foot +
      (live ? '<span class="tile__cta">' + (p ? "Weiterüben" : "Üben") + ABU.icon("arrow-right") + "</span>" : "") + "</div>";
    var cls = "card tile reveal" + (live ? " lift" : " tile--soon");
    var style = ' style="--i:' + (i + 2) + '"';
    return "<li>" + (live
      ? '<a class="' + cls + '"' + style + ' href="' + esc(t.id) + '/" data-thema="' + esc(t.id) + '">' + inner + "</a>"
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
      body.classList.add("year-" + lj.nr);
      document.title = lj.titel + " · ABU Lernstudio · ABU Cockpit";
      $("crumbs").innerHTML = crumbs([["ABU Cockpit", "../../"], ["Lernstudio", "../"], [lj.titel]]);
      $("page-title").innerHTML = '<span class="year-badge year-badge--lg" aria-hidden="true">' + lj.nr + "</span>" +
        "<span>" + esc(lj.titel) + " " + rlp(lj) + "</span>";
      $("page-lead").textContent = lj.themen.length
        ? "Wählen Sie ein Thema. Innerhalb des Themas üben Sie die einzelnen Lernziele auf vier Niveaustufen."
        : lj.kurz;
      $("content").innerHTML = lj.themen.length
        ? '<ul class="tile-grid">' + lj.themen.map(themeTile).join("") + "</ul>"
        : '<div class="card empty reveal" style="--i:2"><span class="icon-tile">' + ABU.icon("calendar") + "</span><div>" +
          "<h2>Themen in Vorbereitung</h2><p>Für das " + esc(lj.titel) + " werden die Übungen zurzeit erstellt. " +
          'Üben Sie in der Zwischenzeit die Themen der anderen Lehrjahre. <a href="../">Zur Übersicht</a></p></div></div>';
      $("content").addEventListener("click", function (e) {
        var a = e.target.closest && e.target.closest("a[data-thema]");
        if (a && ABU.merkeThema) ABU.merkeThema(a.getAttribute("data-thema"));
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });
    var bar = document.querySelector(".topbar");
    function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (ABU.lichtschein) ABU.lichtschein();
    requestAnimationFrame(function () {
      body.classList.add("is-ready");
      if (ABU.fuelleFortschritt) setTimeout(ABU.fuelleFortschritt, 250);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})(window.ABU = window.ABU || {});
