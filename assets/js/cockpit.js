/* =====================================================================
   ABU Cockpit – Startseite
   Rendert die Modulkarten aus ABU.MODULES und die Icons in [data-icon].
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

  /* Lernstudio-Fortschritt (nur lokal, nur Pseudonym) für «Weiterüben». */
  function lernstudioResume() {
    try {
      var name = localStorage.getItem("abu-lernstudio:_last");
      if (!name) return null;
      var data = JSON.parse(localStorage.getItem("abu-lernstudio:" + name.toLowerCase()) || "null");
      if (!data || !data.mods) return null;
      var ids = Object.keys(data.mods);
      var done = ids.filter(function (k) { return data.mods[k] && data.mods[k].done; }).length;
      return { name: data.name || name, started: ids.length, done: done };
    } catch (e) {
      return null;
    }
  }

  function card(m, i) {
    var live = m.status === "live";
    var featured = live && i === 0;
    var aspects = m.aspects.map(function (a) {
      return '<span class="chip chip--aspect">' + esc(a) + "</span>";
    }).join("");
    var status = live
      ? '<span class="chip chip--live">Verfügbar</span>'
      : '<span class="chip chip--soon">' + ABU.icon("clock") + "In Entwicklung</span>";

    var extra = "";
    if (featured) {
      extra = '<ul class="skills" aria-label="Handlungskompetenzen">' +
        m.skills.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
      if (m.id === "lernstudio" && ABU.LERNSTUDIO) {
        extra += '<ul class="years" aria-label="Lehrjahre">' + ABU.LERNSTUDIO.lehrjahre.map(function (lj) {
          var t = lj.themen.filter(function (x) { return x.status === "live"; });
          return '<li class="' + (t.length ? "" : "is-soon") + '"><span class="years__nr">' + lj.nr + "</span>" +
            "<span><b>" + esc(lj.titel) + "</b>" +
            esc(lj.themen.length ? lj.themen.map(function (x) { return x.titel; }).join(" · ") : "Themen in Vorbereitung") + "</span></li>";
        }).join("") + "</ul>";
      }
    }

    var foot, resumed = false;
    if (live) {
      var r = m.id === "lernstudio" ? lernstudioResume() : null;
      resumed = !!r;
      var left = r
        ? '<span class="resume">' + ABU.icon("sparkles", "icon--sm") + "Weiterüben als " + esc(r.name) + "</span>"
        : "<span>" + esc(m.meta || "") + "</span>";
      foot = left + '<span class="module__cta">' + (r ? "Fortsetzen" : "Öffnen") + ABU.icon("arrow-right") + "</span>";
    } else {
      foot = "<span>" + esc(m.skills.join(" · ")) + "</span>";
    }

    var inner =
      '<div class="module__top"><span class="icon-tile">' + ABU.icon(m.icon) + "</span>" + status + "</div>" +
      '<div><h3 class="module__title"><small>ABU</small>' + esc(m.title) + "</h3></div>" +
      '<p class="module__summary">' + esc(m.summary) + "</p>" +
      extra +
      '<div class="module__aspects">' + aspects + "</div>" +
      '<div class="module__foot">' + foot + "</div>";

    var cls = "card module reveal" + (featured ? " module--featured" : "") + (live ? "" : " module--soon");
    var style = ' style="--i:' + (i + 4) + '"';
    return "<li>" + (live
      ? '<a class="' + cls + '"' + style + ' href="' + esc((resumed && m.resumeHref) || m.href) + '">' + inner + "</a>"
      : '<article class="' + cls + '"' + style + ' aria-label="ABU ' + esc(m.title) + ', in Entwicklung">' + inner + "</article>") + "</li>";
  }

  function render() {
    var grid = document.getElementById("module-grid");
    if (grid) {
      // Verfügbare Module zuerst, Reihenfolge sonst wie im Register.
      var list = ABU.MODULES.filter(function (m) { return m.status === "live"; })
        .concat(ABU.MODULES.filter(function (m) { return m.status !== "live"; }));
      grid.innerHTML = list.map(card).join("");
    }

    var live = ABU.MODULES.filter(function (m) { return m.status === "live"; }).length;
    var count = document.getElementById("module-count");
    if (count) count.textContent = live ? live + " von " + ABU.MODULES.length + " Modulen verfügbar" : "Weitere Module";

    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });

    var bar = document.querySelector(".topbar");
    function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    requestAnimationFrame(function () { document.body.classList.add("is-ready"); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
})(window.ABU = window.ABU || {});
