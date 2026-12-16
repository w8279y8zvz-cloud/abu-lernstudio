/* =====================================================================
   ABU Cockpit – Modul «Begriffe & Karteikarten»
   - Themen: daten/index.json, je Thema eine Datei (relative Pfade, keine externen Requests).
   - Ansichten: Glossar (Nachschlagen) und Karteikarten (Fächer-Prinzip, 3 Fächer).
   - Deep-Links: ?thema=<slug> · &lernziel=G01[,G02] · ?id=<begriff-id> · &ansicht=glossar|karten
   - Test: ?datum=JJJJ-MM-TT überschreibt «heute» (Fälligkeit prüfen).
   - Speicher je Thema «abu-begriffe:<slug>», pro Begriff nur:
     fach, zuletzt, richtig, falsch, aGesehen. Keine Freitexte.
   Pflege: siehe AGENTS.md › «Begriffe & Karteikarten pflegen».
   ===================================================================== */
(function (ABU) {
  "use strict";

  var DATEN = "daten/";
  var SPEICHER = "abu-begriffe:";
  var RUNDE = 10;
  var INTERVALL = { 1: 0, 2: 2, 3: 7 };   // Tage bis zur nächsten Fälligkeit
  var PFLICHT = ["id", "begriff", "erklaerung", "beispiel", "situation", "abgrenzung"];
  var BEWERTUNG = { gewusst: "Gewusst", unsicher: "Unsicher", nicht: "Nicht gewusst" };

  var S = {
    heute: "", test: false,
    themen: [],           // aus index.json
    cache: {},            // slug -> aufbereitetes Thema
    t: null,              // aktuelles Thema
    stand: null,          // Lernstand des Themas
    ansicht: "glossar",
    sort: "lernziel",
    suche: "",
    auswahl: {},          // Lernziel-ID -> true (Karteikarten)
    runde: null,
    resetFrage: false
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
  function alsDatum(s) { var p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function istDatum(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split("-").map(Number), d = alsDatum(s);
    return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
  }
  function tage(von, bis) { return Math.round((alsDatum(bis) - alsDatum(von)) / 864e5); }
  function plusTage(s, n) { var d = alsDatum(s); d.setDate(d.getDate() + n); return iso(d); }
  function datumCH(s) { var p = s.split("-"); return p[2] + "." + p[1] + "." + p[0]; }
  function norm(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function mische(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  function param(n) { try { return new URLSearchParams(location.search).get(n); } catch (e) { return null; } }
  function setzeUrl(werte) {
    try {
      var p = new URLSearchParams(location.search);
      Object.keys(werte).forEach(function (k) { if (werte[k]) p.set(k, werte[k]); else p.delete(k); });
      var q = p.toString();
      history.replaceState(null, "", location.pathname + (q ? "?" + q : ""));
    } catch (e) { /* ohne History-API weiter */ }
  }

  /* ---------- Speicher (alle Zugriffe abgesichert) ---------- */
  function ladeStand(slug) {
    try {
      var d = JSON.parse(localStorage.getItem(SPEICHER + slug) || "null");
      if (d && d.karten && typeof d.karten === "object") return d;
    } catch (e) { /* kein Speicher */ }
    return { v: 1, karten: {} };
  }
  function speichere() {
    try { localStorage.setItem(SPEICHER + S.t.slug, JSON.stringify(S.stand)); return true; }
    catch (e) { return false; }
  }
  function rec(id) { return S.stand.karten[id] || null; }
  function status(id) {
    var r = rec(id);
    if (!r || !r.aGesehen) return "neu";
    return r.fach >= 3 ? "sitzt" : "unsicher";
  }
  var STATUS = { neu: "Neu", unsicher: "Unsicher", sitzt: "Sitzt" };
  function statusHtml(id) {
    var s = status(id);
    return '<span class="st st--' + s + '"><span class="visually-hidden">Lernstand: </span>' + STATUS[s] + "</span>";
  }
  function faellig(id) {
    var r = rec(id);
    if (!r) return false;
    return tage(r.zuletzt, S.heute) >= INTERVALL[r.fach];
  }

  /* ---------- Daten laden und prüfen ---------- */
  function holeJson(pfad) {
    return fetch(pfad, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " für " + pfad);
      return r.json();
    });
  }

  function bereite(roh, eintrag) {
    if (!roh || !Array.isArray(roh.lernziele)) throw new Error("Datei " + eintrag.datei + " hat keine Lernziele.");
    var t = { slug: eintrag.slug, thema: roh.thema || eintrag.thema, stand: roh.stand || "", lernziele: [], begriffe: [], nachId: {} };
    roh.lernziele.forEach(function (l) {
      if (!l || typeof l.id !== "string" || !Array.isArray(l.begriffe)) {
        console.warn("Begriffe: Lernziel ohne id oder Begriffe in " + eintrag.datei + " übersprungen.");
        return;
      }
      var lz = { id: l.id, titel: l.titel || "", begriffe: [] };
      l.begriffe.forEach(function (b, i) {
        var name = (b && b.id) || (l.id + ", Begriff " + (i + 1));
        var fehlt = PFLICHT.filter(function (f) { return !b || typeof b[f] !== "string" || !b[f].trim(); });
        if (fehlt.length) { console.warn("Begriffe: " + name + " übersprungen, es fehlt: " + fehlt.join(", ")); return; }
        if (t.nachId[b.id]) { console.warn("Begriffe: " + b.id + " übersprungen, id kommt mehrfach vor."); return; }
        if (!Array.isArray(b.verwandt)) console.warn("Begriffe: " + b.id + " hat kein Feld «verwandt» (Liste).");
        var e = {
          id: b.id, begriff: b.begriff, erklaerung: b.erklaerung, beispiel: b.beispiel,
          situation: b.situation, abgrenzung: b.abgrenzung,
          verwandt: Array.isArray(b.verwandt) ? b.verwandt.slice() : [], lz: lz
        };
        t.nachId[e.id] = e; lz.begriffe.push(e); t.begriffe.push(e);
      });
      if (lz.begriffe.length) t.lernziele.push(lz);
    });
    t.begriffe.forEach(function (e) {
      e.verwandt = e.verwandt.filter(function (v) {
        if (t.nachId[v] && v !== e.id) return true;
        console.warn("Begriffe: " + e.id + " verweist auf unbekannten Begriff «" + v + "».");
        return false;
      });
    });
    return t;
  }

  function ladeThema(slug) {
    if (S.cache[slug]) return Promise.resolve(S.cache[slug]);
    var e = S.themen.filter(function (x) { return x.slug === slug; })[0];
    if (!e) return Promise.reject(new Error("Unbekanntes Thema " + slug));
    return holeJson(DATEN + e.datei).then(function (roh) {
      var t = bereite(roh, e);
      S.cache[slug] = t;
      return t;
    });
  }

  function findeIdThema(id, i) {
    i = i || 0;
    if (i >= S.themen.length) return Promise.resolve(null);
    return ladeThema(S.themen[i].slug).then(function (t) {
      return t.nachId[id] ? t.slug : findeIdThema(id, i + 1);
    }, function () { return findeIdThema(id, i + 1); });
  }

  /* ---------- Thema wechseln ---------- */
  function setzeThema(t, lernziele) {
    S.t = t;
    S.stand = ladeStand(t.slug);
    S.runde = null;
    S.resetFrage = false;
    S.auswahl = {};
    var gewaehlt = (lernziele || []).filter(function (id) { return t.lernziele.some(function (l) { return l.id === id; }); });
    t.lernziele.forEach(function (l) { S.auswahl[l.id] = !gewaehlt.length || gewaehlt.indexOf(l.id) > -1; });
    $("thema").value = t.slug;
    // Fokus-Ansicht: Aufruf von einem einzelnen Lernziel aus – nur dessen Begriffe, ohne Auswahl
    S.fokus = gewaehlt.length === 1 ? gewaehlt[0] : "";
    document.body.classList.toggle("bg-fokus", !!S.fokus);
    if (S.fokus) richteFokusKopfEin();
    renderGlossar();
    renderKarten();
  }

  function fokusLernziel() {
    return S.fokus ? S.t.lernziele.filter(function (l) { return l.id === S.fokus; })[0] : null;
  }

  function richteFokusKopfEin() {
    var l = fokusLernziel(); if (!l) return;
    var h1 = document.querySelector(".bg-head h1"), lead = document.querySelector(".bg-lead");
    var ey = document.querySelector(".bg-head .eyebrow"), back = document.querySelector(".bg-back");
    if (h1) h1.textContent = "Begriffe zu " + l.id;
    if (lead) lead.textContent = l.titel;
    if (ey) ey.lastChild.textContent = S.t.thema;
    document.title = "Begriffe zu " + l.id + " · " + S.t.thema + " · ABU Cockpit";
    if (back) {
      var ref = document.referrer || "";
      if (ref.indexOf(location.origin) === 0 && ref.indexOf("/begriffe/") === -1) back.href = ref;
      back.lastChild.textContent = "Zurück zum Thema";
    }
  }

  /* ---------- Ansicht (Tabs) ---------- */
  function zeige(ansicht, fokus) {
    S.ansicht = ansicht;
    ["glossar", "karten"].forEach(function (a) {
      var tab = $("tab-" + a), on = a === ansicht;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
      $("ansicht-" + a).hidden = !on;
    });
    if (fokus) $("tab-" + ansicht).focus();
    setzeUrl({ ansicht: ansicht === "karten" ? "karten" : "" });
  }

  /* ---------- Glossar ---------- */
  function termHtml(e, mitLz) {
    var rel = e.verwandt.filter(function (v) { return !S.fokus || S.t.nachId[v].lz.id === S.fokus; }).map(function (v) {
      var z = S.t.nachId[v];
      return '<li><a href="?thema=' + esc(S.t.slug) + "&amp;id=" + esc(v) + '" data-term="' + esc(v) + '">' + esc(z.begriff) + "</a></li>";
    }).join("");
    return '<details class="term" id="b-' + esc(e.id) + '">' +
      "<summary>" + '<span class="term__name">' + esc(e.begriff) +
        (mitLz ? ' <span class="term__lz">' + esc(e.lz.id) + "</span>" : "") + "</span>" +
        statusHtml(e.id) + '<span class="term__chev">' + icon("chevron-right") + "</span></summary>" +
      '<div class="term__body"><dl>' +
        "<div><dt>Erklärung</dt><dd>" + esc(e.erklaerung) + "</dd></div>" +
        "<div><dt>Beispiel</dt><dd>" + esc(e.beispiel) + "</dd></div>" +
        '<div class="term__trap"><dt>Nicht verwechseln mit …</dt><dd>' + esc(e.abgrenzung) + "</dd></div>" +
        (rel ? '<div><dt>Verwandte Begriffe</dt><dd><ul class="term__rel">' + rel + "</ul></dd></div>" : "") +
      "</dl></div></details>";
  }

  function renderGlossar() {
    var p = $("ansicht-glossar");
    if (S.fokus) {
      p.innerHTML = '<div id="fokus-start"></div><p class="bg-count" id="treffer" aria-live="polite"></p><div id="glossar-liste"></div>';
      renderListe();
      return;
    }
    p.innerHTML =
      '<div class="bg-gtools">' +
        '<label class="bg-search"><span>Suchen in Begriff und Erklärung</span>' +
          '<input type="search" id="suche" autocomplete="off" placeholder="z. B. Lohn" value="' + esc(S.suche) + '"></label>' +
        '<fieldset class="bg-seg"><legend class="visually-hidden">Sortierung</legend>' +
          '<label><input type="radio" name="sort" value="lernziel"' + (S.sort === "lernziel" ? " checked" : "") + "><span>Nach Lernziel</span></label>" +
          '<label><input type="radio" name="sort" value="az"' + (S.sort === "az" ? " checked" : "") + "><span>A–Z</span></label>" +
        "</fieldset>" +
      "</div>" +
      '<p class="bg-count" id="treffer" aria-live="polite"></p>' +
      '<div id="glossar-liste"></div>';
    renderListe();
  }

  function treffer(e) {
    if (!S.suche) return true;
    var q = norm(S.suche.trim());
    return norm(e.begriff).indexOf(q) > -1 || norm(e.erklaerung).indexOf(q) > -1;
  }

  function renderListe() {
    var liste = $("glossar-liste"), h = "", n = 0;
    if (S.fokus) {
      var fl = fokusLernziel();
      $("fokus-start").innerHTML = '<button type="button" class="btn btn--primary" data-ueben="' + esc(fl.id) + '">' +
        icon("layers") + "Karteikarten üben</button>";
      liste.innerHTML = '<div class="bg-group">' + fl.begriffe.map(function (e) { return termHtml(e, false); }).join("") + "</div>";
      $("treffer").textContent = fl.begriffe.length + (fl.begriffe.length === 1 ? " Begriff" : " Begriffe");
      return;
    }
    if (S.sort === "lernziel") {
      S.t.lernziele.forEach(function (l) {
        var bs = l.begriffe.filter(treffer);
        if (!bs.length) return;
        n += bs.length;
        h += '<section class="bg-group" aria-labelledby="lz-' + esc(l.id) + '">' +
          '<div class="bg-group__head"><h2 id="lz-' + esc(l.id) + '" tabindex="-1">' + esc(l.id) + '<span class="visually-hidden"> – </span><small>' + esc(l.titel) + "</small></h2>" +
          '<button type="button" class="bg-linkbtn" data-ueben="' + esc(l.id) + '">' + icon("layers", "icon--sm") + "Karten zu " + esc(l.id) + " üben</button></div>" +
          bs.map(function (e) { return termHtml(e, false); }).join("") + "</section>";
      });
    } else {
      var bs = S.t.begriffe.filter(treffer).slice().sort(function (a, b) { return a.begriff.localeCompare(b.begriff, "de-CH"); });
      n = bs.length;
      var buchstabe = "";
      h = bs.map(function (e) {
        var b = norm(e.begriff).charAt(0).toUpperCase(), kopf = "";
        if (b !== buchstabe) { buchstabe = b; kopf = '<h2 class="bg-letter">' + esc(b) + "</h2>"; }
        return kopf + termHtml(e, true);
      }).join("");
      h = '<div class="bg-group">' + h + "</div>";
    }
    liste.innerHTML = h || '<div class="card bg-message"><b>Keine Treffer.</b> Versuchen Sie einen anderen Suchbegriff.</div>';
    $("treffer").textContent = S.suche
      ? (n === 1 ? "1 Treffer" : n + " Treffer") + " für «" + S.suche.trim() + "»"
      : S.t.begriffe.length + " Begriffe · " + S.t.thema;
  }

  function oeffneBegriff(id, scroll) {
    var e = S.t.nachId[id];
    if (!e) return;
    if (S.suche && !treffer(e)) { S.suche = ""; var s = $("suche"); if (s) s.value = ""; renderListe(); }
    zeige("glossar");
    var d = $("b-" + id);
    if (!d) return;
    d.open = true;
    d.classList.remove("is-target"); void d.offsetWidth; d.classList.add("is-target");
    var sum = d.querySelector("summary");
    sum.focus({ preventScroll: true });
    if (scroll !== false) d.scrollIntoView({ block: "center" });
    setzeUrl({ id: id, thema: S.t.slug, lernziel: "" });
  }

  /* ---------- Karteikarten: Auswahl ---------- */
  function gewaehlteBegriffe() {
    var r = [];
    S.t.lernziele.forEach(function (l) { if (S.auswahl[l.id]) r = r.concat(l.begriffe); });
    return r;
  }

  function sitzen(l) { return l.begriffe.filter(function (e) { return status(e.id) === "sitzt"; }).length; }

  function planeRunde(pool) {
    var f1 = [], f2 = [], f3 = [], neu = [];
    pool.forEach(function (e) {
      var r = rec(e.id);
      if (!r) { neu.push(e); return; }
      if (!faellig(e.id)) return;
      (r.fach === 1 ? f1 : r.fach === 2 ? f2 : f3).push(e);
    });
    function alt(a, b) { return rec(a.id).zuletzt < rec(b.id).zuletzt ? -1 : 1; }
    f1.sort(alt); f2.sort(alt); f3.sort(alt);
    return { faellig: f1.length + f2.length + f3.length, neu: neu.length, karten: f1.concat(f2, f3, neu).slice(0, RUNDE) };
  }

  function naechsteFaelligkeit(pool) {
    var min = null;
    pool.forEach(function (e) {
      var r = rec(e.id);
      if (!r || r.fach === 1) return;
      var d = plusTage(r.zuletzt, INTERVALL[r.fach]);
      if (!min || d < min) min = d;
    });
    return min;
  }

  function renderKarten() {
    if (S.runde && S.runde.ende) return renderEnde();
    if (S.runde) return renderKarte();
    var p = $("ansicht-karten"), pool = gewaehlteBegriffe(), plan = planeRunde(pool);
    var fach = { 1: 0, 2: 0, 3: 0 };
    pool.forEach(function (e) { var r = rec(e.id); if (r) fach[r.fach]++; });

    var lz = S.t.lernziele.map(function (l) {
      var s = sitzen(l), n = l.begriffe.length;
      return '<label class="kt-lzitem"><input type="checkbox" data-lz="' + esc(l.id) + '"' + (S.auswahl[l.id] ? " checked" : "") + ">" +
        "<span><b>" + esc(l.id) + "</b><small>" + esc(l.titel) + "</small></span>" +
        '<span class="kt-mini"><span>' + esc(l.id) + ": " + s + " von " + n + " sitzen</span>" +
        '<span class="bar" aria-hidden="true"><i style="width:' + Math.round(s / n * 100) + '%"></i></span></span></label>';
    }).join("");

    var start;
    if (!pool.length) {
      start = '<p>Wählen Sie mindestens ein Lernziel.</p>';
    } else if (plan.karten.length) {
      start = '<button type="button" class="btn btn--primary" data-aktion="start">' + icon("layers") + "Runde starten (" + plan.karten.length + " " + (plan.karten.length === 1 ? "Karte" : "Karten") + ")</button>" +
        "<p>Fällig: " + plan.faellig + " · Neu: " + plan.neu + "</p>";
    } else {
      var nf = naechsteFaelligkeit(pool);
      start = "<p><b>Für heute ist alles wiederholt.</b> " + (nf ? "Die nächste Karte ist am " + datumCH(nf) + " fällig." : "") + "</p>" +
        '<button type="button" class="btn btn--ghost" data-aktion="trotzdem">' + icon("rotate-ccw") + "Trotzdem üben</button>";
    }

    if (S.fokus) {
      p.innerHTML =
        '<div class="card kt-setup">' +
          "<div><h2>Karteikarten zu " + esc(S.fokus) + "</h2></div>" +
          '<div class="kt-facher" aria-label="Fächer">' +
            '<div class="kt-fach"><b>' + fach[1] + "</b><span>Fach 1</span></div>" +
            '<div class="kt-fach"><b>' + fach[2] + "</b><span>Fach 2</span></div>" +
            '<div class="kt-fach"><b>' + fach[3] + "</b><span>Fach 3 · sitzt</span></div></div>" +
          '<div class="kt-start" aria-live="polite">' + start + "</div>" +
          '<p><button type="button" class="bg-linkbtn" data-aktion="zumglossar">Zurück zur Begriffsliste</button></p>' +
        "</div>";
      return;
    }
    p.innerHTML =
      '<div class="card kt-setup">' +
        "<div><h2>Karteikarten</h2></div>" +
        "<p>Eine Runde hat bis zu " + RUNDE + " Karten. Begriffe, die Sie wissen, wandern ein Fach höher und kommen seltener: Fach 1 in jeder Runde, Fach 2 nach 2 Tagen, Fach 3 nach 7 Tagen.</p>" +
        '<fieldset class="kt-lz"><legend>Lernziele – ' + esc(S.t.thema) + "</legend>" +
          '<div class="kt-lz__all"><button type="button" class="bg-linkbtn" data-aktion="alle">Alle wählen</button>' +
          '<button type="button" class="bg-linkbtn" data-aktion="keine">Keine</button></div>' + lz + "</fieldset>" +
        '<div class="kt-facher" aria-label="Fächer der gewählten Lernziele">' +
          '<div class="kt-fach"><b>' + fach[1] + "</b><span>Fach 1</span></div>" +
          '<div class="kt-fach"><b>' + fach[2] + "</b><span>Fach 2</span></div>" +
          '<div class="kt-fach"><b>' + fach[3] + "</b><span>Fach 3 · sitzt</span></div></div>" +
        '<div class="kt-start" aria-live="polite">' + start + "</div>" +
        '<div class="kt-reset">' + (S.resetFrage
          ? "<p>Lernstand für «" + esc(S.t.thema) + "» wirklich löschen?</p>" +
            '<button type="button" class="btn btn--danger btn--sm" data-aktion="reset-ja">Ja, zurücksetzen</button>' +
            '<button type="button" class="btn btn--ghost btn--sm" data-aktion="reset-nein">Abbrechen</button>'
          : '<button type="button" class="btn btn--ghost btn--sm" data-aktion="reset">' + icon("rotate-ccw") + "Lernstand zurücksetzen</button>") +
        "</div>" +
      "</div>";
  }

  /* ---------- Karteikarten: Runde ---------- */
  function kartentyp(e) {
    var r = rec(e.id);
    if (!r || !r.aGesehen || S.t.begriffe.length < 4) return "A";
    return (r.richtig + r.falsch) % 2 === 1 ? "B" : "A";
  }

  function starte(karten) {
    if (!karten.length) return;
    S.runde = {
      karten: mische(karten.slice()).map(function (e) { return { e: e, typ: kartentyp(e) }; }),
      i: 0, ergebnis: [], phase: "frage", wahl: null, optionen: null, ende: false
    };
    renderKarte();
    $("ansicht-karten").scrollIntoView({ block: "start" });
    var k = document.querySelector("#ansicht-karten .kt-top span");
    if (k) k.focus({ preventScroll: true });
  }

  function ablenker(e) {
    var gesehen = {}, raus = [];
    gesehen[e.id] = true; gesehen["b:" + norm(e.begriff)] = true;
    function nimm(liste) {
      liste.forEach(function (x) {
        if (raus.length >= 3 || gesehen[x.id] || gesehen["b:" + norm(x.begriff)]) return;
        gesehen[x.id] = true; gesehen["b:" + norm(x.begriff)] = true; raus.push(x);
      });
    }
    nimm(e.verwandt.map(function (v) { return S.t.nachId[v]; }));
    nimm(mische(e.lz.begriffe.slice()));
    nimm(mische(S.t.begriffe.slice()));
    return raus;
  }

  function renderKarte() {
    var R = S.runde, k = R.karten[R.i], e = k.e, p = $("ansicht-karten");
    var kopf = '<div class="kt-top"><span tabindex="-1">Karte ' + (R.i + 1) + " von " + R.karten.length + "</span>" +
      '<button type="button" class="bg-linkbtn" data-aktion="abbrechen">Runde beenden</button></div>' +
      '<div class="kt-progress" aria-hidden="true"><i style="width:' + Math.round(R.i / R.karten.length * 100) + '%"></i></div>';
    var chip = '<span class="kt-chip">' + esc(e.lz.id) + " · " + (k.typ === "A" ? "Begriff erklären" : "Begriff erkennen") + "</span>";

    if (k.typ === "A") {
      var umgedreht = R.phase === "rueckseite";
      p.innerHTML = kopf +
        '<div class="flip' + (umgedreht ? " is-flipped" : "") + '">' +
          '<div class="flip__inner">' +
            '<div class="face face--front"' + (umgedreht ? ' aria-hidden="true"' : "") + ">" + chip +
              '<p class="face__q">Was bedeutet dieser Begriff?</p>' +
              '<h3 class="face__term">' + esc(e.begriff) + "</h3>" +
              '<p class="face__hint">Überlegen Sie zuerst selbst. Dann drehen Sie die Karte um.</p>' +
              '<button type="button" class="btn btn--primary" data-aktion="drehen"' + (umgedreht ? ' tabindex="-1"' : "") + ">" +
                icon("rotate-ccw") + 'Karte umdrehen <span class="kbd" aria-hidden="true">Leertaste</span></button>' +
            "</div>" +
            '<div class="face face--back" tabindex="-1" role="group" aria-label="Rückseite: ' + esc(e.begriff) + '"' + (umgedreht ? "" : ' aria-hidden="true"') + ">" +
              chip + "<h3>" + esc(e.begriff) + "</h3><dl>" +
                "<div><dt>Erklärung</dt><dd>" + esc(e.erklaerung) + "</dd></div>" +
                "<div><dt>Beispiel</dt><dd>" + esc(e.beispiel) + "</dd></div></dl>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="kt-rate"' + (umgedreht ? "" : " hidden") + ">" +
          "<p>Wie gut wussten Sie es?</p>" +
          '<div class="kt-rate__btns">' +
            Object.keys(BEWERTUNG).map(function (w, i) {
              return '<button type="button" data-wert="' + w + '"><span class="kbd" aria-hidden="true">' + (i + 1) + "</span>" + BEWERTUNG[w] + "</button>";
            }).join("") +
          "</div></div>";
      return;
    }

    if (!R.optionen) R.optionen = mische([e].concat(ablenker(e)));
    var beantwortet = R.phase === "antwort";
    p.innerHTML = kopf +
      '<div class="card kt-q">' + chip +
        '<p class="kt-q__sit">' + esc(e.situation) + "</p>" +
        '<div class="kt-opts" role="group" aria-label="Welcher Begriff passt?">' +
          R.optionen.map(function (o, i) {
            var cls = !beantwortet ? "" : o === e ? "is-correct" : o === R.wahl ? "is-wrong" : "";
            return '<button type="button" data-option="' + i + '"' + (cls ? ' class="' + cls + '"' : "") + (beantwortet ? " disabled" : "") + ">" +
              '<span class="kbd" aria-hidden="true">' + (i + 1) + "</span>" + esc(o.begriff) + "</button>";
          }).join("") +
        "</div>" +
        '<div class="kt-fb" id="kt-fb" aria-live="polite">' + (beantwortet ? feedbackB(e) : "") + "</div>" +
      "</div>";
  }

  function feedbackB(e) {
    var R = S.runde, ok = R.wahl === e;
    return '<p class="kt-verdict ' + (ok ? "kt-verdict--ok" : "kt-verdict--no") + '">' + icon(ok ? "check" : "x") +
        (ok ? "Richtig: " + esc(e.begriff) : "Nicht ganz. <span>Gesucht war: " + esc(e.begriff) + "</span>") + "</p>" +
      '<dl class="kt-dl">' +
        "<div><dt>Erklärung</dt><dd>" + esc(e.erklaerung) + "</dd></div>" +
        '<div class="term__trap"><dt>Nicht verwechseln mit …</dt><dd>' + esc(e.abgrenzung) + "</dd></div>" +
      "</dl>" +
      '<div><button type="button" class="btn btn--primary" data-aktion="weiter">Weiter' + icon("arrow-right") + "</button></div>";
  }

  function drehen() {
    var R = S.runde;
    if (!R || R.phase !== "frage" || R.karten[R.i].typ !== "A") return;
    R.phase = "rueckseite";
    // bestehende Karte drehen (nicht neu aufbauen), damit die Animation sichtbar ist
    var flip = document.querySelector("#ansicht-karten .flip");
    if (!flip) { renderKarte(); return; }
    var front = flip.querySelector(".face--front"), back = flip.querySelector(".face--back");
    flip.classList.add("is-flipped");
    front.setAttribute("aria-hidden", "true");
    front.querySelector('[data-aktion="drehen"]').tabIndex = -1;
    back.removeAttribute("aria-hidden");
    document.querySelector("#ansicht-karten .kt-rate").hidden = false;
    back.focus({ preventScroll: true });
  }

  /* Fächer-Regel: gewusst/richtig → +1 (max. 3) · nicht gewusst/falsch → Fach 1 · unsicher → bleibt */
  function buche(e, wert, typA) {
    var r = rec(e.id) || { fach: 1, zuletzt: S.heute, richtig: 0, falsch: 0, aGesehen: false };
    if (wert === "gewusst") { r.fach = Math.min(3, r.fach + 1); r.richtig++; }
    else if (wert === "nicht") { r.fach = 1; r.falsch++; }
    if (typA) r.aGesehen = true;
    r.zuletzt = S.heute;
    S.stand.karten[e.id] = r;
    speichere();
  }

  function bewerte(wert) {
    var R = S.runde;
    if (!R || R.phase !== "rueckseite" || !BEWERTUNG[wert]) return;
    var e = R.karten[R.i].e;
    buche(e, wert, true);
    R.ergebnis.push({ e: e, wert: wert });
    weiter();
  }

  function waehle(i) {
    var R = S.runde;
    if (!R || R.phase !== "frage" || R.karten[R.i].typ !== "B" || !R.optionen[i]) return;
    var e = R.karten[R.i].e;
    R.wahl = R.optionen[i];
    R.phase = "antwort";
    var ok = R.wahl === e;
    buche(e, ok ? "gewusst" : "nicht", false);
    R.ergebnis.push({ e: e, wert: ok ? "gewusst" : "nicht" });
    renderKarte();
    var w = document.querySelector('[data-aktion="weiter"]');
    if (w) w.focus({ preventScroll: true });
  }

  function weiter() {
    var R = S.runde;
    R.i++; R.phase = "frage"; R.wahl = null; R.optionen = null;
    if (R.i >= R.karten.length) { R.ende = true; renderEnde(); return; }
    renderKarte();
    var b = document.querySelector('[data-aktion="drehen"], [data-option="0"]');
    if (b) b.focus({ preventScroll: true });
  }

  function renderEnde() {
    var R = S.runde, z = { gewusst: 0, unsicher: 0, nicht: 0 };
    R.ergebnis.forEach(function (x) { z[x.wert]++; });
    var schwer = [];
    R.ergebnis.forEach(function (x) { var r = rec(x.e.id); if (r && r.fach === 1 && schwer.indexOf(x.e) < 0) schwer.push(x.e); });
    var text = z.gewusst + " gewusst, " + z.unsicher + " unsicher, " + z.nicht + " nicht gewusst";
    $("ansicht-karten").innerHTML =
      '<div class="card kt-end">' +
        '<h2 tabindex="-1" id="kt-ende-titel">Runde beendet</h2>' +
        '<p aria-live="polite">' + text + ".</p>" +
        '<div class="kt-sum" aria-hidden="true">' +
          '<div class="ok"><b>' + z.gewusst + "</b><span>gewusst</span></div>" +
          '<div class="mid"><b>' + z.unsicher + "</b><span>unsicher</span></div>" +
          '<div class="no"><b>' + z.nicht + "</b><span>nicht gewusst</span></div></div>" +
        '<ul class="kt-list">' + R.ergebnis.map(function (x) {
          var r = rec(x.e.id);
          return "<li><span>" + esc(x.e.begriff) + "</span><span>" + BEWERTUNG[x.wert] + " → Fach " + (r ? r.fach : 1) + "</span></li>";
        }).join("") + "</ul>" +
        '<div class="kt-actions">' +
          (schwer.length ? '<button type="button" class="btn btn--primary" data-aktion="schwer">' + icon("rotate-ccw") + "Schwierige Begriffe nochmals üben (" + schwer.length + ")</button>" : "") +
          '<button type="button" class="btn btn--ghost" data-aktion="auswahl">Zur Übersicht</button>' +
        "</div>" +
      "</div>";
    S.runde.schwer = schwer;
    var h = $("kt-ende-titel"); if (h) h.focus({ preventScroll: true });
    renderListe();
  }

  /* ---------- Ereignisse ---------- */
  function binde() {
    $("thema").addEventListener("change", function () {
      var slug = this.value;
      ladeThema(slug).then(function (t) { setzeThema(t); setzeUrl({ thema: slug, id: "", lernziel: "" }); }, fehler);
    });

    var tabs = [$("tab-glossar"), $("tab-karten")];
    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { zeige(i ? "karten" : "glossar"); });
      tab.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { ev.preventDefault(); zeige(i ? "glossar" : "karten", true); }
      });
    });

    var g = $("ansicht-glossar");
    g.addEventListener("input", function (ev) { if (ev.target.id === "suche") { S.suche = ev.target.value; renderListe(); } });
    g.addEventListener("change", function (ev) { if (ev.target.name === "sort") { S.sort = ev.target.value; renderListe(); } });
    g.addEventListener("click", function (ev) {
      var a = ev.target.closest ? ev.target.closest("a[data-term]") : null;
      if (a) { ev.preventDefault(); oeffneBegriff(a.getAttribute("data-term")); return; }
      var u = ev.target.closest ? ev.target.closest("[data-ueben]") : null;
      if (u) {
        var id = u.getAttribute("data-ueben");
        S.runde = null;
        S.t.lernziele.forEach(function (l) { S.auswahl[l.id] = l.id === id; });
        renderKarten(); zeige("karten", true);
        setzeUrl({ lernziel: id, id: "" });
      }
    });

    var k = $("ansicht-karten");
    k.addEventListener("change", function (ev) {
      var lz = ev.target.getAttribute && ev.target.getAttribute("data-lz");
      if (lz) {
        S.auswahl[lz] = ev.target.checked;
        renderKarten();
        var cb = k.querySelector('[data-lz="' + lz + '"]'); if (cb) cb.focus();
      }
    });
    k.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("button") : null;
      if (!b) return;
      if (b.hasAttribute("data-wert")) { bewerte(b.getAttribute("data-wert")); return; }
      if (b.hasAttribute("data-option")) { waehle(Number(b.getAttribute("data-option"))); return; }
      var a = b.getAttribute("data-aktion");
      if (a === "start") starte(planeRunde(gewaehlteBegriffe()).karten);
      else if (a === "trotzdem") {
        var pool = gewaehlteBegriffe().slice().sort(function (x, y) {
          var rx = rec(x.id), ry = rec(y.id);
          return (rx ? rx.zuletzt : "") < (ry ? ry.zuletzt : "") ? -1 : 1;
        });
        starte(pool.slice(0, RUNDE));
      }
      else if (a === "zumglossar") { zeige("glossar"); window.scrollTo(0, 0); }
      else if (a === "drehen") drehen();
      else if (a === "weiter") weiter();
      else if (a === "schwer") starte(S.runde.schwer || []);
      else if (a === "abbrechen" || a === "auswahl") { S.runde = null; renderKarten(); renderListe(); focusStart(); }
      else if (a === "alle" || a === "keine") {
        S.t.lernziele.forEach(function (l) { S.auswahl[l.id] = a === "alle"; });
        renderKarten();
      }
      else if (a === "reset") { S.resetFrage = true; renderKarten(); focusSel('[data-aktion="reset-nein"]'); }
      else if (a === "reset-nein") { S.resetFrage = false; renderKarten(); focusSel('[data-aktion="reset"]'); }
      else if (a === "reset-ja") {
        S.stand = { v: 1, karten: {} };
        try { localStorage.removeItem(SPEICHER + S.t.slug); } catch (e) { /* kein Speicher */ }
        S.resetFrage = false; renderKarten(); renderListe(); focusSel('[data-aktion="reset"]');
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (S.ansicht !== "karten" || !S.runde || S.runde.ende) return;
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      var t = ev.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      var R = S.runde, typ = R.karten[R.i].typ;
      if (ev.key === " " || ev.key === "Spacebar") {
        if (typ === "A" && R.phase === "frage") {
          if (tag === "BUTTON" && t.getAttribute("data-aktion") !== "drehen") return;
          ev.preventDefault(); drehen();
        }
        return;
      }
      var n = Number(ev.key);
      if (!(n >= 1 && n <= 4)) return;
      if (typ === "A" && R.phase === "rueckseite" && n <= 3) { ev.preventDefault(); bewerte(Object.keys(BEWERTUNG)[n - 1]); }
      else if (typ === "B" && R.phase === "frage") { ev.preventDefault(); waehle(n - 1); }
    });
  }

  function focusSel(sel) { var el = document.querySelector(sel); if (el) el.focus(); }
  function focusStart() { focusSel('[data-aktion="start"], [data-aktion="trotzdem"], [data-lz]'); }

  /* ---------- Start ---------- */
  function fehler(err) {
    console.warn("Begriffe: Daten konnten nicht geladen werden.", err);
    var html = '<div class="card bg-message" role="status"><p><b>Die Begriffe konnten gerade nicht geladen werden.</b></p>' +
      "<p>Bitte prüfen Sie die Internetverbindung und laden Sie die Seite neu.</p></div>";
    $("ansicht-glossar").innerHTML = html;
    $("ansicht-karten").innerHTML = html;
  }

  function init() {
    var d = param("datum");
    if (d && istDatum(d)) { S.heute = d; S.test = true; }
    else { if (d) console.warn("Begriffe: ?datum=" + d + " ist kein gültiges Datum und wird ignoriert."); S.heute = iso(new Date()); }
    if (S.test) {
      $("testmodus").innerHTML = "Testansicht: Die Fälligkeit wird für den <b>" + datumCH(S.heute) + "</b> berechnet. " +
        '<a href="./">Testansicht beenden</a>';
      $("testmodus").hidden = false;
    }
    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });
    binde();
    requestAnimationFrame(function () { document.body.classList.add("is-ready"); });
    if (!window.fetch) { fehler(new Error("fetch fehlt")); return; }

    var wunsch = param("thema"), id = param("id"), ansicht = param("ansicht");
    var lz = (param("lernziel") || "").split(",").map(function (x) { return x.trim().toUpperCase(); }).filter(Boolean);

    holeJson(DATEN + "index.json").then(function (liste) {
      if (!Array.isArray(liste)) throw new Error("index.json ist keine Liste.");
      S.themen = liste.filter(function (x) {
        var ok = x && typeof x.slug === "string" && typeof x.datei === "string";
        if (!ok) console.warn("Begriffe: Eintrag in index.json ohne slug oder datei übersprungen.");
        return ok;
      });
      if (!S.themen.length) throw new Error("Keine Themen in index.json.");
      var sel = $("thema");
      sel.innerHTML = S.themen.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.thema || x.slug) + "</option>"; }).join("");
      sel.disabled = false;
      var gibtWunsch = S.themen.some(function (x) { return x.slug === wunsch; });
      if (wunsch && !gibtWunsch) console.warn("Begriffe: Thema «" + wunsch + "» nicht gefunden.");
      if (id && !gibtWunsch) return findeIdThema(id).then(function (s) { return s || S.themen[0].slug; });
      return gibtWunsch ? wunsch : S.themen[0].slug;
    }).then(ladeThema).then(function (t) {
      setzeThema(t, lz);
      if (id && t.nachId[id]) { oeffneBegriff(id); return; }
      if (S.fokus) { zeige(ansicht === "karten" ? "karten" : "glossar"); return; }
      if (ansicht === "karten" || (lz.length && ansicht !== "glossar")) { zeige("karten"); return; }
      zeige("glossar");
      if (lz.length) {
        var h = $("lz-" + lz[0]);
        if (h) { h.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); }
      }
    }).catch(fehler);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window.ABU = window.ABU || {});
