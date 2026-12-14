/* =====================================================================
   ABU Cockpit – Lernfortschritt für die Übersichten (nur lesen)
   Liest den Lernstand der Themen-Apps aus localStorage dieses Geräts.
   Es wird nichts übertragen. Massgebend ist das zuletzt verwendete
   Pseudonym je Thema (Schlüssel <store>_last, siehe Themen-Apps).
   Zusätzlich merkt sich «abu-cockpit:zuletzt» das zuletzt geöffnete
   Thema (nur die Thema-ID), damit die Startseite «Weiterlernen» zeigt.
   ===================================================================== */
(function (ABU) {
  "use strict";

  var LAST_KEY = "abu-cockpit:zuletzt";

  function read(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  /* Fortschritt eines Themas aus dem Katalog.
     Rückgabe: null (kein Lernstand) oder
     { name, total, done, started, pct, goals: { G1: "done"|"started"|"" } } */
  ABU.progress = function (thema) {
    if (!thema || !thema.store || thema.status !== "live") return null;
    var name = read(thema.store + "_last");
    if (!name) return null;
    var data;
    try { data = JSON.parse(read(thema.store + name.toLowerCase()) || "null"); } catch (e) { data = null; }
    if (!data || !data.mods) return null;
    var goals = {}, done = 0, started = 0, total = (thema.lernziele || []).length;
    (thema.lernziele || []).forEach(function (g) {
      var m = data.mods[g[0]];
      var st = !m ? "" : m.done ? "done" : m.started ? "started" : "";
      goals[g[0]] = st;
      if (st === "done") done++;
      if (st) started++;
    });
    if (!started) return null;
    return {
      name: data.name || name, total: total, done: done, started: started,
      pct: total ? Math.round(done / total * 100) : 0, goals: goals
    };
  };

  /* Alle Themen mit Lehrjahr, in Katalog-Reihenfolge */
  ABU.alleThemen = function () {
    var out = [];
    ((ABU.LERNSTUDIO && ABU.LERNSTUDIO.lehrjahre) || []).forEach(function (lj) {
      lj.themen.forEach(function (t) { out.push({ lj: lj, t: t }); });
    });
    return out;
  };

  ABU.merkeThema = function (id) { try { localStorage.setItem(LAST_KEY, id); } catch (e) {} };

  /* Thema für «Weiterlernen»: zuletzt geöffnetes mit Lernstand, sonst das erste begonnene, nicht fertige */
  ABU.weiterlernen = function () {
    var last = read(LAST_KEY), list = ABU.alleThemen(), pick = null;
    list.forEach(function (x) {
      var p = ABU.progress(x.t);
      if (!p) return;
      x.p = p;
      if (x.t.id === last) pick = x;
      else if (!pick && p.done < p.total) pick = x;
    });
    return pick;
  };

  /* Lichtschein auf Karten folgt der Maus (nur Zeigegeräte) */
  ABU.lichtschein = function (root) {
    if (!window.matchMedia || !matchMedia("(hover: hover)").matches) return;
    (root || document).addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest("a.lift");
      if (!el) return;
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  };

  /* Ringe und Balken nach dem Einblenden auf ihren Wert setzen */
  ABU.fuelleFortschritt = function () {
    requestAnimationFrame(function () {
      Array.prototype.forEach.call(document.querySelectorAll("[data-p]"), function (el) {
        var p = el.getAttribute("data-p");
        if (el.classList.contains("ring")) el.style.setProperty("--p", p);
        else if (el.firstElementChild) el.firstElementChild.style.width = p + "%";
      });
    });
  };
})(window.ABU = window.ABU || {});
