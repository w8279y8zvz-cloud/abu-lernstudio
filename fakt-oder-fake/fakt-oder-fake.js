/* =====================================================================
   ABU Cockpit – Modul «Fakt oder Fake»
   - Lädt fakt-oder-fake.json (relativer Pfad, keine externen Requests).
   - Sichtbar sind Einträge mit sichtbar_ab <= heute (lokales Gerätedatum).
   - Fall der Woche = sichtbarer Eintrag mit dem spätesten sichtbar_ab.
   - Test: ?datum=JJJJ-MM-TT überschreibt «heute».
   - Speicher (nur lokal, nie Freitext): id, Wahl, richtig, Selbsteinschätzung, Datum.
   Pflege: siehe AGENTS.md › «Fakt oder Fake pflegen».
   ===================================================================== */
(function (ABU) {
  "use strict";

  var DATEN = "fakt-oder-fake.json";
  var SPEICHER = "abu-fakt-oder-fake:fortschritt";
  var MIN_ZEICHEN = 20;
  var PFLICHT = ["id", "thema", "aussage", "antwort", "denkfalle", "hinweis", "erklaerung",
    "quelle", "quelle_2", "stand", "geprueft_am", "sichtbar_ab"];
  var ANTWORTEN = { fakt: "Fakt", fake: "Fake", teilweise: "Teilweise" };
  var SELBST = { treffend: "treffend", teilweise: "teilweise treffend", daneben: "daneben" };
  var MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
    "August", "September", "Oktober", "November", "Dezember"];

  var S = {
    heute: "",
    test: false,
    sichtbar: [],   // aufsteigend nach sichtbar_ab
    woche: null,
    aktuell: null,
    fortschritt: ladeFortschritt()
  };

  /* ---------- Hilfsfunktionen ---------- */
  function $(id) { return document.getElementById(id); }
  function icon(n, k) { return ABU.icon ? ABU.icon(n, k) : ""; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function istDatum(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split("-").map(Number), d = new Date(p[0], p[1] - 1, p[2]);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
  }
  function datumCH(s) { var p = String(s).split("-"); return p.length === 3 ? p[2] + "." + p[1] + "." + p[0] : s; }
  function standText(s) {
    var p = String(s).split("-"), m = MONATE[Number(p[1]) - 1];
    return m ? m + " " + p[0] : s;
  }
  function host(url) {
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return url; }
  }

  /* ---------- Speicher (alle Zugriffe abgesichert) ---------- */
  function ladeFortschritt() {
    try {
      var d = JSON.parse(localStorage.getItem(SPEICHER) || "null");
      if (d && d.faelle && typeof d.faelle === "object") return d;
    } catch (e) { /* kein Speicher verfügbar */ }
    return { v: 1, faelle: {} };
  }
  function speichere() {
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(S.fortschritt));
      return true;
    } catch (e) {
      return false;
    }
  }
  function eintrag(id) { return S.fortschritt.faelle[id] || null; }

  /* ---------- Datum «heute» ---------- */
  function bestimmeHeute() {
    var p = null;
    try { p = new URLSearchParams(location.search).get("datum"); } catch (e) { /* alter Browser */ }
    if (p) {
      if (istDatum(p)) { S.heute = p; S.test = true; return; }
      console.warn("Fakt oder Fake: ?datum=" + p + " ist kein gültiges Datum (JJJJ-MM-TT) und wird ignoriert.");
    }
    S.heute = iso(new Date());
  }

  /* ---------- Daten prüfen ---------- */
  function gueltig(e, nr, ids) {
    var name = (e && e.id) ? e.id : "Eintrag " + nr;
    if (!e || typeof e !== "object") { console.warn("Fakt oder Fake: " + name + " ist kein Objekt, übersprungen."); return false; }
    var fehlt = PFLICHT.filter(function (f) {
      if (typeof e[f] !== "string") return true;
      return f !== "quelle_2" && !e[f].trim();
    });
    if (fehlt.length) {
      console.warn("Fakt oder Fake: " + name + " übersprungen, Pflichtfelder fehlen oder sind leer: " + fehlt.join(", "));
      return false;
    }
    if (!ANTWORTEN.hasOwnProperty(e.antwort)) {
      console.warn("Fakt oder Fake: " + name + " übersprungen, «antwort» ungültig: " + e.antwort);
      return false;
    }
    if (!istDatum(e.sichtbar_ab)) {
      console.warn("Fakt oder Fake: " + name + " übersprungen, «sichtbar_ab» ist kein Datum JJJJ-MM-TT.");
      return false;
    }
    if (ids[e.id]) {
      console.warn("Fakt oder Fake: " + name + " übersprungen, id kommt mehrfach vor.");
      return false;
    }
    ids[e.id] = true;
    return true;
  }

  /* ---------- Fortschritt ---------- */
  function renderFortschritt() {
    var box = $("fortschritt");
    var y = S.sichtbar.length;
    var geloest = 0, z = { treffend: 0, teilweise: 0, daneben: 0 };
    S.sichtbar.forEach(function (f) {
      var r = eintrag(f.id);
      if (r) { geloest++; if (r.selbst && z.hasOwnProperty(r.selbst)) z[r.selbst]++; }
    });
    var pct = y ? Math.round(geloest / y * 100) : 0;
    var einsch = z.treffend + z.teilweise + z.daneben;
    box.innerHTML =
      '<div class="ff-progress__text"><b>' + geloest + " von " + y + " " + (y === 1 ? "Fall" : "Fällen") + " gelöst</b>" +
      (einsch ? "<span>Ihre Begründungen: " + z.treffend + " treffend · " + z.teilweise + " teilweise · " + z.daneben + " daneben</span>" : "") +
      "</div>" +
      '<div class="ff-bar" role="progressbar" aria-label="Gelöste Fälle" aria-valuemin="0" aria-valuemax="' + y +
      '" aria-valuenow="' + geloest + '"><span style="width:' + pct + '%"></span></div>';
    box.hidden = false;
  }

  /* ---------- Archiv ---------- */
  function statusHtml(r) {
    if (!r) return '<span class="ff-status ff-status--open">Offen</span>';
    return r.richtig
      ? '<span class="ff-status ff-status--ok">' + icon("check") + "Gelöst · richtig</span>"
      : '<span class="ff-status ff-status--no">' + icon("x") + "Gelöst · nicht richtig</span>";
  }

  function renderArchiv() {
    var bereich = $("archiv-bereich"), liste = $("archiv");
    var alte = S.sichtbar.filter(function (f) { return f !== S.woche; }).reverse();
    bereich.hidden = false;
    if (!alte.length) {
      liste.innerHTML = '<li class="ff-archiv__empty">Ältere Fälle erscheinen hier, sobald der nächste Fall der Woche freigeschaltet ist.</li>';
      return;
    }
    liste.innerHTML = alte.map(function (f) {
      var aktiv = S.aktuell === f;
      return '<li><button type="button" class="ff-archiv__item" data-fall="' + esc(f.id) + '"' +
        (aktiv ? ' aria-current="true"' : "") + ">" +
        '<span class="ff-archiv__top"><span class="chip chip--aspect">' + esc(f.thema) + "</span>" + statusHtml(eintrag(f.id)) + "</span>" +
        '<span class="ff-archiv__text">' + esc(f.aussage) + "</span>" +
        '<span class="ff-archiv__meta">Fall vom ' + datumCH(f.sichtbar_ab) + "</span>" +
        "</button></li>";
    }).join("");
  }

  /* ---------- Fall ---------- */
  function renderFall() {
    var f = S.aktuell, istWoche = f === S.woche, r = eintrag(f.id);
    $("fall-titel").textContent = istWoche ? "Fall der Woche" : "Fall aus dem Archiv";
    $("fall-meta").textContent = (istWoche ? "Seit " : "Fall vom ") + datumCH(f.sichtbar_ab);

    var optionen = Object.keys(ANTWORTEN).map(function (k) {
      return '<label class="ff-option"><input type="radio" name="wahl" value="' + k + '"><span>' + ANTWORTEN[k] + "</span></label>";
    }).join("");

    $("fall").innerHTML =
      '<article class="card ff-case" aria-labelledby="fall-titel">' +
        (istWoche ? "" : '<div><button type="button" class="btn btn--ghost btn--sm" data-aktion="woche">' + icon("arrow-left") + "Zum Fall der Woche</button></div>") +
        '<div class="post">' +
          '<span class="post__label">' + icon("message-circle", "icon--sm") + "Gesehen auf Social Media</span>" +
          '<div class="post__head"><span class="post__avatar">' + icon("user") + "</span>" +
            '<span class="post__who"><b>Anonymes Konto</b><small>Beispielbeitrag</small></span></div>' +
          '<p class="post__text">' + esc(f.aussage) + "</p>" +
          '<div class="post__foot"><span class="chip chip--aspect">' + esc(f.thema) + "</span></div>" +
        "</div>" +
        (r ? '<p class="ff-note ff-note--info">' + icon("check") + "<span>Bereits gelöst: Ihre Wahl war «" + ANTWORTEN[r.wahl] + "» (" +
          (r.richtig ? "richtig" : "nicht richtig") + "). Sie können den Fall nochmals bearbeiten.</span></p>" : "") +
        '<div class="ff-hint-wrap">' +
          '<button type="button" class="btn btn--ghost btn--sm" data-aktion="hinweis" aria-expanded="false" aria-controls="ff-hinweis">' +
            icon("lightbulb") + '<span>Hinweis anzeigen</span></button>' +
          '<p class="ff-hint" id="ff-hinweis" hidden>' + icon("lightbulb") + "<span>" + esc(f.hinweis) + "</span></p>" +
        "</div>" +
        '<fieldset class="ff-choice"><legend>1. Wie beurteilen Sie die Aussage?</legend>' +
          '<div class="ff-options">' + optionen + "</div></fieldset>" +
        '<div class="ff-field">' +
          '<label class="ff-label" for="ff-begruendung">2. Begründen Sie Ihre Wahl</label>' +
          '<textarea id="ff-begruendung" rows="4" aria-describedby="ff-zaehler ff-privat" ' +
            'placeholder="Ich halte die Aussage für … weil …"></textarea>' +
          '<p class="ff-count" id="ff-zaehler">Noch ' + MIN_ZEICHEN + " Zeichen</p>" +
          '<p class="ff-note" id="ff-privat">' + icon("lock") + "<span>Ihr Text wird weder gespeichert noch übermittelt.</span></p>" +
        "</div>" +
        '<div class="ff-submit">' +
          '<button type="button" class="btn btn--primary" id="ff-aufloesen" disabled aria-describedby="ff-bedingung">Auflösen</button>' +
          '<p id="ff-bedingung">Wählen Sie eine Antwort und schreiben Sie mindestens ' + MIN_ZEICHEN + " Zeichen.</p>" +
        "</div>" +
        '<div class="ff-result" id="ff-ergebnis" aria-live="polite"></div>' +
      "</article>";
    renderArchiv();
  }

  function pruefeBereit() {
    var box = $("fall");
    var wahl = box.querySelector('input[name="wahl"]:checked');
    var text = ($("ff-begruendung").value || "").trim();
    var rest = MIN_ZEICHEN - text.length;
    var zaehler = $("ff-zaehler");
    zaehler.classList.toggle("is-ok", rest <= 0);
    zaehler.textContent = rest > 0 ? "Noch " + rest + (rest === 1 ? " Zeichen" : " Zeichen") : "Genügend Text – danke!";
    var bereit = !!wahl && rest <= 0;
    $("ff-aufloesen").disabled = !bereit;
    $("ff-bedingung").textContent = bereit ? "Bereit zur Auflösung."
      : !wahl ? "Wählen Sie zuerst Fakt, Fake oder Teilweise."
      : "Schreiben Sie noch mindestens " + rest + " Zeichen.";
  }

  function naechsterOffener() {
    var liste = S.sichtbar.slice().reverse();
    for (var i = 0; i < liste.length; i++) {
      if (liste[i] !== S.aktuell && !eintrag(liste[i].id)) return liste[i];
    }
    return null;
  }

  function quellenHtml(f) {
    return [f.quelle, f.quelle_2].filter(function (q) { return q && /^https:\/\//.test(q); }).map(function (q) {
      return '<li><a href="' + esc(q) + '" target="_blank" rel="noopener noreferrer">' + icon("external-link") +
        esc(host(q)) + '<span class="visually-hidden"> (öffnet in neuem Tab)</span></a></li>';
    }).join("");
  }

  function aufloesen() {
    var f = S.aktuell, box = $("fall");
    var wahlEl = box.querySelector('input[name="wahl"]:checked');
    var text = ($("ff-begruendung").value || "").trim();
    if (!wahlEl || text.length < MIN_ZEICHEN) return;
    var wahl = wahlEl.value, richtig = wahl === f.antwort;

    S.fortschritt.faelle[f.id] = { wahl: wahl, richtig: richtig, selbst: null, datum: iso(new Date()) };
    var gespeichert = speichere();

    Array.prototype.forEach.call(box.querySelectorAll('input[name="wahl"]'), function (i) { i.disabled = true; });
    $("ff-begruendung").readOnly = true;
    box.querySelector(".ff-submit").hidden = true;

    var selbstBtns = Object.keys(SELBST).map(function (k) {
      return '<button type="button" class="btn btn--ghost btn--sm" data-selbst="' + k + '" aria-pressed="false">' + SELBST[k] + "</button>";
    }).join("");

    $("ff-ergebnis").innerHTML =
      '<div class="ff-verdict ' + (richtig ? "ff-verdict--ok" : "ff-verdict--no") + '">' +
        '<p class="ff-verdict__title">' + icon(richtig ? "check" : "x") + (richtig ? "Richtig erkannt" : "Nicht ganz") + "</p>" +
        "<p>Ihre Wahl: " + ANTWORTEN[wahl] + " · Richtige Antwort: <b>" + ANTWORTEN[f.antwort] + "</b></p>" +
      "</div>" +
      '<dl class="ff-detail">' +
        '<div class="ff-trap"><dt>' + icon("triangle-alert") + "Denkfalle</dt><dd>" + esc(f.denkfalle) + "</dd></div>" +
        "<div><dt>Erklärung</dt><dd>" + esc(f.erklaerung) + "</dd></div>" +
        "<div><dt>Quellen</dt><dd><ul class=\"ff-sources\">" + quellenHtml(f) + "</ul></dd></div>" +
      "</dl>" +
      '<p class="ff-stand">Stand: ' + esc(standText(f.stand)) + " · geprüft am " + esc(datumCH(f.geprueft_am)) + "</p>" +
      (gespeichert ? "" : '<p class="ff-note">' + icon("lock") + "<span>Hinweis: Auf diesem Gerät kann der Fortschritt nicht gespeichert werden. Die Übung funktioniert trotzdem.</span></p>") +
      '<fieldset class="ff-self"><legend>Vergleichen Sie Ihre Begründung mit der Erklärung. Meine Begründung war:</legend>' +
        '<div class="ff-self__btns">' + selbstBtns + "</div>" +
        '<p class="ff-self__msg" id="ff-selbst-info">Ihre Einschätzung wird nur auf diesem Gerät gezählt.</p>' +
      "</fieldset>" +
      '<div class="ff-next" id="ff-weiter"></div>';

    renderWeiter();
    renderFortschritt();
    renderArchiv();
    $("ff-ergebnis").scrollIntoView({ block: "start" });
  }

  function renderWeiter() {
    var n = naechsterOffener();
    $("ff-weiter").innerHTML =
      (n ? '<button type="button" class="btn btn--primary btn--sm" data-fall="' + esc(n.id) + '">Nächster offener Fall' + icon("arrow-right") + "</button>" : "") +
      '<button type="button" class="btn btn--ghost btn--sm" data-aktion="nochmals">' + icon("rotate-ccw") + "Nochmals bearbeiten</button>";
  }

  function selbst(k) {
    var r = eintrag(S.aktuell.id);
    if (!r || !SELBST.hasOwnProperty(k)) return;
    r.selbst = k;
    var ok = speichere();
    Array.prototype.forEach.call(document.querySelectorAll("[data-selbst]"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-selbst") === k ? "true" : "false");
    });
    $("ff-selbst-info").textContent = ok
      ? "Danke! Ihre Einschätzung «" + SELBST[k] + "» ist auf diesem Gerät gespeichert."
      : "Danke! (Auf diesem Gerät kann nichts gespeichert werden.)";
    renderFortschritt();
  }

  function oeffne(f, fokus) {
    S.aktuell = f;
    renderFall();
    if (fokus) {
      var h = $("fall-titel");
      h.focus({ preventScroll: true });
      h.scrollIntoView({ block: "start" });
    }
  }

  /* ---------- Meldungen ---------- */
  function meldung(html) {
    $("fall").innerHTML = '<div class="card ff-message" role="status">' + html + "</div>";
    $("fall-meta").textContent = "";
  }

  /* ---------- Ereignisse ---------- */
  function binde() {
    document.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("button") : null;
      if (!t) return;
      if (t.hasAttribute("data-fall")) {
        var id = t.getAttribute("data-fall");
        var f = S.sichtbar.filter(function (x) { return x.id === id; })[0];
        if (f) oeffne(f, true);
        return;
      }
      if (t.hasAttribute("data-selbst")) { selbst(t.getAttribute("data-selbst")); return; }
      var a = t.getAttribute("data-aktion");
      if (a === "hinweis") {
        var h = $("ff-hinweis"), offen = h.hidden;
        h.hidden = !offen;
        t.setAttribute("aria-expanded", offen ? "true" : "false");
        t.querySelector("span").textContent = offen ? "Hinweis ausblenden" : "Hinweis anzeigen";
      } else if (a === "woche") {
        oeffne(S.woche, true);
      } else if (a === "nochmals") {
        oeffne(S.aktuell, true);
      } else if (t.id === "ff-aufloesen") {
        aufloesen();
      }
    });
    var fall = $("fall");
    fall.addEventListener("input", function (ev) { if (ev.target.id === "ff-begruendung") pruefeBereit(); });
    fall.addEventListener("change", function (ev) { if (ev.target.name === "wahl") pruefeBereit(); });
  }

  /* ---------- Start ---------- */
  function start(daten) {
    if (!Array.isArray(daten)) throw new Error("Die Datei enthält kein Array.");
    var ids = {};
    var gute = [];
    daten.forEach(function (e, i) { if (gueltig(e, i + 1, ids)) gute.push({ e: e, i: i }); });

    var sichtbar = gute.filter(function (x) { return x.e.sichtbar_ab <= S.heute; });
    // aufsteigend nach Datum; bei gleichem Datum gilt der später angehängte Eintrag als neuer
    sichtbar.sort(function (a, b) {
      return a.e.sichtbar_ab < b.e.sichtbar_ab ? -1 : a.e.sichtbar_ab > b.e.sichtbar_ab ? 1 : a.i - b.i;
    });
    S.sichtbar = sichtbar.map(function (x) { return x.e; });

    if (!S.sichtbar.length) {
      var kuenftig = gute.map(function (x) { return x.e.sichtbar_ab; }).filter(function (d) { return d > S.heute; }).sort();
      meldung("<p><b>Noch kein Fall freigeschaltet.</b></p><p>" +
        (kuenftig.length ? "Der erste Fall erscheint am " + datumCH(kuenftig[0]) + ". Schauen Sie dann wieder vorbei."
                         : "Sobald ein neuer Fall bereitsteht, erscheint er hier.") + "</p>");
      return;
    }
    S.woche = S.sichtbar[S.sichtbar.length - 1];
    renderFortschritt();
    oeffne(S.woche, false);
  }

  function init() {
    bestimmeHeute();
    if (S.test) {
      var t = $("testmodus");
      t.innerHTML = "Testansicht: Die Seite zeigt den Stand vom <b>" + datumCH(S.heute) + "</b>. " +
        '<a href="./">Testansicht beenden</a>';
      t.hidden = false;
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });
    binde();
    requestAnimationFrame(function () { document.body.classList.add("is-ready"); });

    if (!window.fetch) {
      meldung("<p><b>Ihr Browser ist zu alt.</b></p><p>Bitte öffnen Sie die Seite in einem aktuellen Browser.</p>");
      return;
    }
    fetch(DATEN, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(start)
      .catch(function (err) {
        console.warn("Fakt oder Fake: Daten konnten nicht geladen werden.", err);
        meldung("<p><b>Die Fälle konnten gerade nicht geladen werden.</b></p>" +
          "<p>Bitte prüfen Sie die Internetverbindung und laden Sie die Seite neu.</p>");
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window.ABU = window.ABU || {});
