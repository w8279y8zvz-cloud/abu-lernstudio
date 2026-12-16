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

  /* Grosse Kachel «Weiterlernen» – nur wenn auf diesem Gerät schon geübt wurde */
  function mainTile(i) {
    var w = ABU.weiterlernen && ABU.weiterlernen();
    if (!w) return "";
    var p = w.p;
    return '<a class="card lift bento__main reveal year-' + w.lj.nr + '" style="--i:' + i + '" href="' + esc(themeHref(w.lj, w.t)) + '">' +
      '<span class="eyebrow">Weiterlernen als ' + esc(p.name) + "</span>" +
      "<h3>" + esc(w.t.titel) + "</h3>" +
      '<div class="tile-progress"><span>' + esc(w.lj.titel) + " · " + p.done + " von " + p.total + " Lernzielen abgeschlossen</span>" +
      '<div class="bar" data-p="' + p.pct + '"><span></span></div></div>' +
      '<span class="btn btn--primary">Weiter im ' + w.lj.nr + '. Lehrjahr' + ABU.icon("arrow-right", "icon--arrow") + "</span></a>";
  }

  function yearTile(lj, i) {
    var done = 0, total = 0, any = false, live = 0;
    var rows = lj.themen.map(function (t) {
      var isLive = t.status === "live";
      if (isLive) live++;
      var p = ABU.progress ? ABU.progress(t) : null;
      if (p) { any = true; done += p.done; }
      if (isLive) total += (t.lernziele || []).length;
      var info = !isLive ? "bald" : p ? p.done + " von " + p.total : (t.lernziele || []).length + " Lernziele";
      return '<li class="' + (isLive ? "" : "is-soon") + '"><span>' + esc(t.titel) + "</span><em>" + esc(info) + "</em></li>";
    }).join("");
    var pct = total ? Math.round(done / total * 100) : 0;
    var foot = any && done
      ?'<div class="tile-progress"><span>Ihr Fortschritt · ' + pct + ' %</span><div class="bar" data-p="' + pct + '"><span></span></div></div>'
      : "";
    var open = live
      ? '<a class="card lift year-tile reveal year-' + lj.nr + '" style="--i:' + i + '" href="lernstudio/' + esc(lj.id) + '/">'
      : '<div class="card year-tile year-tile--soon reveal year-' + lj.nr + '" style="--i:' + i + '" aria-disabled="true">';
    return open +
      '<div class="year-tile__top"><span class="year-badge" aria-hidden="true">' + lj.nr + "</span>" +
      "<div><h3>" + esc(lj.titel) + '</h3><span class="year-tile__rlp">' + esc((ABU.RLP && ABU.RLP[lj.rlp]) || "") + "</span></div></div>" +
      '<ul class="theme-list">' + rows + "</ul>" + foot +
      (live ? '<span class="year-tile__cta">Themen ansehen' + ABU.icon("arrow-right") + "</span></a>"
            : '<span class="year-tile__cta">In Vorbereitung</span></div>');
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
    return '<li><a class="card lift tool reveal" style="--i:' + i + '" href="' + esc(m.href) + '">' +
      '<div class="tool__top"><span class="icon-tile" aria-hidden="true">' + ABU.icon(m.icon) + "</span>" +
      '<h3 class="tool__title">' + esc(m.title) + "</h3></div>" +
      '<p class="tool__summary">' + esc(m.summary) + "</p>" +
      '<div class="tool__foot"><span>' + (stand ? '<b class="tool__stand">' + esc(stand) + "</b>" : esc(m.meta || "")) + "</span>" +
      '<span class="tool__cta">' + (stand ? "Weitermachen" : "Öffnen") + ABU.icon("arrow-right") + "</span></div></a></li>";
  }

  function moduleCard(m, i) {
    return '<li class="module" aria-label="ABU ' + esc(m.title) + ', in Entwicklung">' +
      '<h3 class="module__title">' + esc(m.title) + "</h3>" +
      '<p class="module__summary">' + esc(m.summary) + "</p></li>";
  }

  function render() {
    var lehrjahre = (ABU.LERNSTUDIO && ABU.LERNSTUDIO.lehrjahre) || [];
    var bento = document.getElementById("bento");
    if (bento) {
      bento.innerHTML = mainTile(1) +
        lehrjahre.map(function (lj, k) { return yearTile(lj, k + 2); }).join("");
    }

    var tools = document.getElementById("tool-grid");
    if (tools) tools.innerHTML = ABU.MODULES.filter(function (m) { return m.status === "live" && !m.hidden; }).map(toolCard).join("");

    var grid = document.getElementById("module-grid");
    if (grid) grid.innerHTML = ABU.MODULES.filter(function (m) { return m.status !== "live"; }).map(moduleCard).join("");

    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });

    var bar = document.querySelector(".topbar");
    function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    requestAnimationFrame(function () {
      document.body.classList.add("is-ready");
      if (ABU.fuelleFortschritt) setTimeout(ABU.fuelleFortschritt, 250);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})(window.ABU = window.ABU || {});
