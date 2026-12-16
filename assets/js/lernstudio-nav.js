/* =====================================================================
   ABU Cockpit – Lernstudio-Übersichten
   Liest ABU.LERNSTUDIO (lernstudio/katalog.js) und rendert je nach
   <body data-ebene="…">:
     data-ebene="lehrjahre"                         → Lehrjahr-Kacheln
     data-ebene="themen" data-lehrjahr="lehrjahr-1" → Themen-Kacheln
       …/lehrjahr-1/#<thema-id>                     → Themenansicht mit Lernzielen
   Die Themenansicht hat eine eigene Adresse (#thema). Zurück-Taste und
   Wischgeste führen deshalb zur Übersicht zurück.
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
  function rlpText(lj) { return (ABU.RLP && ABU.RLP[lj.rlp]) || ""; }
  function $(id) { return document.getElementById(id); }

  function crumbs(items) {
    var sep = ABU.icon("chevron-right");
    return items.map(function (it, i) {
      var last = i === items.length - 1;
      return "<li>" + (i ? sep : "") +
        (last ? '<span aria-current="page">' + esc(it[0]) + "</span>"
              : '<a href="' + esc(it[1]) + '">' + esc(it[0]) + "</a>") + "</li>";
    }).join("");
  }

  function bar(pct, label) {
    return '<div class="tile__progress"><span>' + label + '</span><div class="bar" data-p="' + pct + '"><span></span></div></div>';
  }

  /* ---- Ebene «Lehrjahre» ---- */
  function yearTile(lj, i) {
    var live = 0, total = 0, done = 0, any = false;
    lj.themen.forEach(function (t) {
      if (t.status !== "live") return;
      live++; total += (t.lernziele || []).length;
      var p = prog(t);
      if (p) { any = true; done += p.done; }
    });
    var pct = total ? Math.round(done / total * 100) : 0;
    var meta = live ? n(live, "Thema", "Themen") + " · " + n(total, "Lernziel", "Lernziele") : "In Vorbereitung";
    var inner =
      '<div class="tile__head"><span class="year-badge" aria-hidden="true">' + lj.nr + "</span>" +
      "<div><h2>" + esc(lj.titel) + '</h2><span class="tile__meta">' + esc(rlpText(lj)) + "</span></div></div>" +
      "<p>" + esc(lj.kurz) + "</p>" +
      '<div class="tile__foot">' +
      (any && done ? bar(pct, "Ihr Fortschritt · " + pct + " %") : "<span>" + esc(meta) + "</span>") +
      '<span class="tile__cta">Öffnen' + ABU.icon("arrow-right") + "</span></div>";
    return '<li><a class="card lift tile reveal year-' + lj.nr + (live ? "" : " tile--soon") + '" style="--i:' + (i + 2) + '" href="' + esc(lj.id) + '/">' + inner + "</a></li>";
  }

  /* ---- Ebene «Themen»: Übersicht (nur Themen) ---- */
  function themeTile(t, i) {
    var live = t.status === "live", p = live ? prog(t) : null;
    var count = (t.lernziele || []).length;
    var meta = !live ? "In Vorbereitung" : n(count, "Lernziel", "Lernziele");
    var inner =
      "<div>" + (t.nr ? '<span class="tile__meta">Thema ' + esc(t.nr) + "</span>" : "") + "<h2>" + esc(t.titel) + "</h2></div>" +
      "<p>" + esc(t.kurz) + "</p>" +
      '<div class="tile__foot">' +
      (p ? bar(p.pct, p.done + " von " + p.total + " Lernzielen abgeschlossen") : "<span>" + esc(meta) + "</span>") +
      (live ? '<span class="tile__cta">Öffnen' + ABU.icon("arrow-right") + "</span>" : "") + "</div>";
    var cls = "card tile reveal" + (live ? " lift" : " tile--soon");
    var style = ' style="--i:' + (i + 2) + '"';
    return "<li>" + (live
      ? '<a class="' + cls + '"' + style + ' href="#' + esc(t.id) + '" data-zu-thema="' + esc(t.id) + '">' + inner + "</a>"
      : '<article class="' + cls + '"' + style + ">" + inner + "</article>") + "</li>";
  }

  /* ---- Ebene «Themen»: Themenansicht (Lernziele eines Themas) ---- */
  function themeView(lj, t) {
    var p = prog(t), href = esc(t.id) + "/";
    var goals = (t.lernziele || []).map(function (g) {
      var st = p ? p.goals[g[0]] : "";
      var status = st === "done" ? '<span class="goal-card__status is-done">' + ABU.icon("check") + "Abgeschlossen</span>"
                 : st === "started" ? '<span class="goal-card__status is-started">In Arbeit</span>'
                 : '<span class="goal-card__status">Noch nicht begonnen</span>';
      var ueben = '<a class="btn btn--primary goal-card__main" href="' + href + "#lernziel=" + esc(g[0]) + '" data-thema="' + esc(t.id) + '">' +
        (st ? "Weiter" : "Starten") + ABU.icon("arrow-right", "icon--arrow") + "</a>";
      var begriffe = t.begriffe
        ? '<a class="goal-card__terms" href="../../begriffe/?thema=' + esc(t.begriffe) + "&amp;lernziel=" + esc(g[0]) + '">Begriffe zu ' + esc(g[0]) + " üben</a>"
        : "";
      return '<li class="card goal-card"><div class="goal-card__head"><span class="goal-card__id">' + esc(g[0]) + "</span>" +
        "<h3>" + esc(g[1]) + "</h3></div>" + status + ueben + begriffe + "</li>";
    }).join("");
    return '<div class="theme-view">' +
      (p ? '<div class="theme-view__progress">' + bar(p.pct, p.done + " von " + p.total + " Lernzielen abgeschlossen · " + esc(p.name)) + "</div>" : "") +
      '<h2 class="theme-view__label">' + n((t.lernziele || []).length, "Lernziel", "Lernziele") + ": Üben und/oder Begriffe wiederholen</h2>" +
      '<ul class="goal-grid">' + goals + "</ul>" +
      '<p class="theme-view__note">Jedes Lernziel üben Sie auf vier Niveaustufen. Die Aufgaben passen sich Ihren Antworten an.</p>' +
      "</div>";
  }

  var vonUebersicht = false;   // wurde die Themenansicht aus der Übersicht geöffnet?
  var letztesThema = "";

  function renderThemen(lj) {
    var id = decodeURIComponent(location.hash.slice(1));
    var t = lj.themen.filter(function (x) { return x.id === id && x.status === "live"; })[0];
    var body = document.body;

    if (t) {
      letztesThema = t.id;
      body.classList.add("is-thema");
      document.title = t.titel + " · " + lj.titel + " · ABU Cockpit";
      $("crumbs").innerHTML = '<li><a class="back-link" href="./" data-zurueck>' + ABU.icon("arrow-left") + "Zurück zur Übersicht</a></li>";
      $("page-title").innerHTML = '<span class="page-kicker">' + esc(lj.titel) + (t.nr ? " · Thema " + esc(t.nr) : "") + "</span>" + esc(t.titel);
      $("page-lead").textContent = t.kurz;
      $("content").innerHTML = themeView(lj, t);
      window.scrollTo(0, 0);
      $("page-title").focus({ preventScroll: true });
    } else {
      body.classList.remove("is-thema");
      document.title = lj.titel + " · ABU Lernstudio · ABU Cockpit";
      $("crumbs").innerHTML = crumbs([["ABU Cockpit", "../../"], ["Lehrjahr wählen", "../../#lernstudio"], [lj.titel]]);
      $("page-title").innerHTML = '<span class="page-kicker">' + esc(rlpText(lj)) + "</span>" + esc(lj.titel);
      $("page-lead").textContent = lj.themen.length ? "Wählen Sie ein Thema." : lj.kurz;
      $("content").innerHTML = lj.themen.length
        ? '<ul class="tile-grid">' + lj.themen.map(themeTile).join("") + "</ul>"
        : '<div class="card empty reveal" style="--i:2"><div>' +
          "<h2>Themen in Vorbereitung</h2><p>Für das " + esc(lj.titel) + " werden die Übungen zurzeit erstellt. " +
          'Üben Sie in der Zwischenzeit die Themen der anderen Lehrjahre. <a href="../../#lernstudio">Zur Lehrjahr-Auswahl</a></p></div></div>';
      // zurück aus einer Themenansicht: Kachel des Themas wieder in den Blick nehmen
      var back = letztesThema && document.querySelector('[data-zu-thema="' + letztesThema + '"]');
      if (back) { back.scrollIntoView({ block: "center" }); back.focus({ preventScroll: true }); }
      letztesThema = "";
    }
    if (ABU.fuelleFortschritt) ABU.fuelleFortschritt();
  }

  function render() {
    var data = ABU.LERNSTUDIO, body = document.body;
    var ebene = body.getAttribute("data-ebene");

    if (ebene === "lehrjahre") {
      $("crumbs").innerHTML = crumbs([["ABU Cockpit", "../"], ["Lernstudio"]]);
      $("content").innerHTML = '<ul class="tile-grid tile-grid--3">' + data.lehrjahre.map(yearTile).join("") + "</ul>";
    } else if (ebene === "themen") {
      var lj = data.lehrjahre.filter(function (x) { return x.id === body.getAttribute("data-lehrjahr"); })[0];
      if (!lj) return;
      body.classList.add("year-" + lj.nr);
      $("page-title").setAttribute("tabindex", "-1");
      renderThemen(lj);
      window.addEventListener("hashchange", function () { renderThemen(lj); });
      // Zurückwischen (Safari/Chrome zeigen die Seite aus dem Zwischenspeicher): Fortschritt neu lesen
      window.addEventListener("pageshow", function (e) { if (e.persisted) renderThemen(lj); });
      document.addEventListener("click", function (e) {
        var el = e.target.closest && e.target.closest("a");
        if (!el) return;
        if (el.hasAttribute("data-zu-thema")) vonUebersicht = true;
        if (el.hasAttribute("data-thema") && ABU.merkeThema) ABU.merkeThema(el.getAttribute("data-thema"));
        if (el.hasAttribute("data-zurueck")) {
          e.preventDefault();
          if (vonUebersicht) { vonUebersicht = false; history.back(); }
          else { history.replaceState(null, "", location.pathname + location.search); renderThemen(lj); }
        }
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });
    var topbar = document.querySelector(".topbar");
    function onScroll() { if (topbar) topbar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    requestAnimationFrame(function () {
      body.classList.add("is-ready");
      if (ABU.fuelleFortschritt) setTimeout(ABU.fuelleFortschritt, 250);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})(window.ABU = window.ABU || {});
