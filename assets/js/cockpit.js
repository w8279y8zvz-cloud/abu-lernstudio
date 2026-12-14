/* =====================================================================
   ABU Cockpit – Startseite
   Rendert das Lernstudio-Bento (Weiterlernen, Kennzahlen, Lehrjahre)
   aus ABU.LERNSTUDIO, die verfügbaren Module und die Module in Entwicklung aus ABU.MODULES und
   die Icons in [data-icon]. Fortschritt nur lokal (progress.js).
   ===================================================================== */
(function (ABU) {
  "use strict";

  // Alte Lehrpersonen-Links (…/#lehrperson) führen weiterhin zum bisherigen Lernstudio.
  if (location.hash === "#lehrperson") {
    location.replace("lernstudio/lehrjahr-1/geld-und-wirtschaft/#lehrperson");
    return;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function themeHref(lj, t) { return "lernstudio/" + lj.id + "/" + t.id + "/"; }

  /* Grosse Kachel: Weiterlernen (mit Lernstand) oder Einstieg */
  function mainTile(lehrjahre, i) {
    var w = ABU.weiterlernen && ABU.weiterlernen();
    if (w) {
      var p = w.p, dots = w.t.lernziele.map(function (g) {
        var st = p.goals[g[0]];
        return '<li class="' + (st ? "is-" + st : "") + '" title="' + esc(g[0] + " " + g[1]) + '"></li>';
      }).join("");
      return '<a class="card lift bento__main reveal year-' + w.lj.nr + '" style="--i:' + i + '" href="' + esc(themeHref(w.lj, w.t)) + '">' +
        "<div>" +
        '<span class="eyebrow">' + ABU.icon("play", "icon--sm") + "Weiterlernen als " + esc(p.name) + "</span>" +
        "<h3>" + esc(w.t.titel) + "</h3>" +
        "<p>" + esc(w.lj.titel) + " · " + p.done + " von " + p.total + " Lernzielen abgeschlossen" +
        (p.started > p.done ? ", " + (p.started - p.done) + " begonnen" : "") + ".</p>" +
        '<ul class="goal-dots" aria-hidden="true">' + dots + "</ul>" +
        '<span class="btn btn--primary">Weiterüben' + ABU.icon("arrow-right", "icon--arrow") + "</span>" +
        "</div>" +
        '<span class="ring" data-p="' + p.pct + '" role="img" aria-label="' + p.pct + ' Prozent abgeschlossen">' +
        "<span>" + p.pct + "%<small>erledigt</small></span></span></a>";
    }
    var years = lehrjahre.map(function (lj) {
      return '<a class="year-' + lj.nr + '" href="lernstudio/' + esc(lj.id) + '/"><b>' + lj.nr + "</b>" + esc(lj.titel) + "</a>";
    }).join("");
    return '<div class="card bento__main reveal" style="--i:' + i + '">' +
      "<div>" +
      '<span class="eyebrow">' + ABU.icon("rocket", "icon--sm") + "Los geht’s</span>" +
      "<h3>In welchem Lehrjahr sind Sie?</h3>" +
      "<p>Wählen Sie Ihr Lehrjahr, dann ein Thema. Sie üben mit einem Pseudonym – ohne Konto, ohne Anmeldung.</p>" +
      '<div class="start-years">' + years + "</div>" +
      "</div>" +
      '<span class="bento__hero-icon" aria-hidden="true">' + ABU.icon("book-open") + "</span></div>";
  }

  function statTile(lehrjahre, i) {
    var live = 0, ziele = 0;
    lehrjahre.forEach(function (lj) {
      lj.themen.forEach(function (t) {
        if (t.status === "live") { live++; ziele += (t.lernziele || []).length; }
      });
    });
    return '<div class="card bento__stat reveal" style="--i:' + i + '">' +
      '<div><span class="big">' + ziele + "</span><p>Lernziele zum Üben, verteilt auf " + live + " Themen</p></div>" +
      '<div class="stat-row"><div><b>4</b>Niveaustufen</div><div><b>0</b>Konten nötig</div><div><b>100 %</b>lokal</div></div>' +
      "</div>";
  }

  function yearTile(lj, i) {
    var done = 0, total = 0, any = false, live = 0;
    var rows = lj.themen.map(function (t) {
      var isLive = t.status === "live";
      if (isLive) live++;
      var p = ABU.progress ? ABU.progress(t) : null;
      if (p) { any = true; done += p.done; }
      if (isLive) total += (t.lernziele || []).length;
      var info = !isLive ? "bald" : p ? p.done + "/" + p.total : (t.lernziele || []).length + " Lernziele";
      return '<li class="' + (isLive ? "" : "is-soon") + '">' + ABU.icon(t.icon) + "<span>" + esc(t.titel) + "</span><em>" + esc(info) + "</em></li>";
    }).join("");
    var pct = total ? Math.round(done / total * 100) : 0;
    var foot = any
      ? '<div><span>Ihr Fortschritt</span><b>' + pct + " %</b></div>" + '<div class="bar" data-p="' + pct + '"><span></span></div>'
      : "<div><span>" + (live ? live + (live === 1 ? " Thema" : " Themen") + " verfügbar" : "Themen in Vorbereitung") + "</span>" +
        '<span class="year-tile__cta">Öffnen' + ABU.icon("arrow-right") + "</span></div>";
    return '<a class="card lift year-tile reveal year-' + lj.nr + '" style="--i:' + i + '" href="lernstudio/' + esc(lj.id) + '/">' +
      '<div class="year-tile__top"><span class="year-badge" aria-hidden="true">' + lj.nr + "</span>" +
      '<span class="chip">' + esc((ABU.RLP && ABU.RLP[lj.rlp]) || "") + "</span></div>" +
      "<div><h3>" + esc(lj.titel) + "</h3></div>" +
      "<p>" + esc(lj.kurz) + "</p>" +
      '<ul class="theme-list">' + rows + "</ul>" +
      '<div class="year-tile__foot">' + foot + "</div></a>";
  }

  /* Lokaler Stand der Module (nur lesen, nur auf diesem Gerät) */
  function toolStand(m) {
    try {
      if (m.id === "fakt-oder-fake") {
        var f = JSON.parse(localStorage.getItem("abu-fakt-oder-fake:fortschritt") || "null");
        var n = f && f.faelle ? Object.keys(f.faelle).length : 0;
        return n ? n + (n === 1 ? " Fall" : " Fälle") + " gelöst" : "";
      }
      if (m.id === "begriffe") {
        var sitzt = 0;
        for (var k = 0; k < localStorage.length; k++) {
          var key = localStorage.key(k);
          if (key.indexOf("abu-begriffe:") !== 0) continue;
          var d = JSON.parse(localStorage.getItem(key) || "null");
          if (d && d.karten) Object.keys(d.karten).forEach(function (id) { if (d.karten[id].fach === 3) sitzt++; });
        }
        return sitzt ? sitzt + (sitzt === 1 ? " Begriff sitzt" : " Begriffe sitzen") : "";
      }
    } catch (e) { /* kein Speicher verfügbar */ }
    return "";
  }

  function toolCard(m, i) {
    var stand = toolStand(m);
    return '<li><a class="card lift tool reveal tool--' + (i % 3 + 1) + '" style="--i:' + i + '" href="' + esc(m.href) + '">' +
      '<div class="tool__top"><span class="tool__icon" aria-hidden="true">' + ABU.icon(m.icon) + "</span>" +
      '<span class="chip chip--live">Verfügbar</span></div>' +
      '<h3 class="tool__title">' + esc(m.title) + "</h3>" +
      '<p class="tool__summary">' + esc(m.summary) + "</p>" +
      '<ul class="tool__skills" aria-label="Handlungskompetenzen">' +
      m.skills.map(function (s) { return "<li>" + ABU.icon("check", "icon--sm") + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<div class="tool__foot"><span>' + (stand ? '<b class="tool__stand">' + esc(stand) + "</b>" : esc(m.meta || "")) + "</span>" +
      '<span class="tool__cta">' + (stand ? "Weitermachen" : "Öffnen") + ABU.icon("arrow-right") + "</span></div></a></li>";
  }

  function moduleCard(m, i) {
    return '<li><article class="card module reveal" style="--i:' + i + '" aria-label="ABU ' + esc(m.title) + ', in Entwicklung">' +
      '<span class="icon-tile">' + ABU.icon(m.icon) + "</span>" +
      '<h3 class="module__title">' + esc(m.title) + "</h3>" +
      '<p class="module__summary">' + esc(m.summary) + "</p>" +
      '<span class="module__aspect">' + esc(m.aspects.join(" · ")) + "</span></article></li>";
  }

  function render() {
    var lehrjahre = (ABU.LERNSTUDIO && ABU.LERNSTUDIO.lehrjahre) || [];
    var bento = document.getElementById("bento");
    if (bento) {
      bento.innerHTML = mainTile(lehrjahre, 1) + statTile(lehrjahre, 2) +
        lehrjahre.map(function (lj, k) { return yearTile(lj, k + 3); }).join("");
    }

    var tools = document.getElementById("tool-grid");
    if (tools) tools.innerHTML = ABU.MODULES.filter(function (m) { return m.status === "live"; }).map(toolCard).join("");

    var grid = document.getElementById("module-grid");
    if (grid) grid.innerHTML = ABU.MODULES.filter(function (m) { return m.status !== "live"; }).map(moduleCard).join("");

    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });

    var bar = document.querySelector(".topbar");
    function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (ABU.lichtschein) ABU.lichtschein();
    requestAnimationFrame(function () {
      document.body.classList.add("is-ready");
      if (ABU.fuelleFortschritt) setTimeout(ABU.fuelleFortschritt, 250);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})(window.ABU = window.ABU || {});
