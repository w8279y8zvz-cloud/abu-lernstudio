/* =====================================================================
   ABU Cockpit – Lernstand mitnehmen (Export/Import ohne Server)
   Packt die Lernstände dieses Browsers (localStorage) in einen Text-Code.
   Der Code wird nirgends hochgeladen: Die Person teilt, kopiert oder
   speichert ihn selbst und übernimmt ihn auf dem anderen Gerät.

   Format:  ABU-LERNSTAND-1:<base64url(gzip(JSON))>   (gzip verfügbar)
            ABU-LERNSTAND-0:<base64url(JSON)>         (Rückfall)
   JSON:    { v: 1, t: "<ISO-Zeit>", d: { "<Schlüssel>": "<Wert>" } }

   Mitgenommen werden nur bekannte Lernstand-Schlüssel (siehe erlaubt()).
   Ergebnis-Codes der Lehrpersonen (…_codes) bleiben auf dem Gerät.
   Vor jedem Import wird der bisherige Stand der betroffenen Schlüssel
   unter «abu-cockpit:vor-import» gesichert (rückgängig machen möglich).
   ===================================================================== */
(function (ABU) {
  "use strict";

  var PRAEFIX = "ABU-LERNSTAND-";
  var SICHERUNG = "abu-cockpit:vor-import";
  var MAX_BYTES = 4 * 1024 * 1024;
  var BEGRIFFE_TITEL = {};
  var GEPRUEFT = null;   // zuletzt geprüfter Import { t, d }
  var EXPORT_CODE = "";

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* ---------- Welche Schlüssel gehören zum Lernstand? ---------- */
  function erlaubt(k) {
    if (typeof k !== "string" || k.length > 200) return false;
    if (/_codes$/.test(k)) return false;
    return k.indexOf("abu-lernstudio:") === 0 ||
      k.indexOf("abu-begriffe:") === 0 ||
      k.indexOf("abu-fakt-oder-fake:") === 0 ||
      k === "abu-cockpit:zuletzt" ||
      /^abu-g\d{2}-v\d+$/.test(k);
  }

  function lies(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function sammle() {
    var d = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (erlaubt(k)) d[k] = localStorage.getItem(k);
      }
    } catch (e) { /* kein Speicher verfügbar */ }
    return d;
  }

  /* ---------- Zuordnung Schlüssel → Bereich ---------- */
  function themen() {
    return (ABU.alleThemen ? ABU.alleThemen() : []).filter(function (x) { return x.t.store; });
  }
  /* Lernstudio-Thema mit dem längsten passenden STORE-Präfix */
  function themaVon(k) {
    var best = null;
    themen().forEach(function (x) {
      if (k.indexOf(x.t.store) === 0 && (!best || x.t.store.length > best.t.store.length)) best = x;
    });
    return best;
  }
  function begriffeTitel(slug) {
    return BEGRIFFE_TITEL[slug] || slug.replace(/-/g, " ");
  }
  function bereichVon(k) {
    if (k.indexOf("abu-lernstudio:") === 0) {
      var x = themaVon(k);
      return x ? "Lernstudio: " + x.t.titel : "Lernstudio";
    }
    if (k.indexOf("abu-begriffe:") === 0) return "Begriffe: " + begriffeTitel(k.slice(13));
    if (k.indexOf("abu-fakt-oder-fake:") === 0) return "Fakt oder Fake";
    if (/^abu-g\d{2}-v\d+$/.test(k)) return "Übung Preisbildung";
    return null;
  }

  /* ---------- Lesbare Zusammenfassung ---------- */
  function parse(s) { try { return JSON.parse(s); } catch (e) { return null; } }

  function zusammenfassung(d) {
    var zeilen = [];
    // Lernstudio: je Thema alle Pseudonyme
    themen().forEach(function (x) {
      var store = x.t.store, eintraege = [];
      Object.keys(d).forEach(function (k) {
        if (k.indexOf(store) !== 0) return;
        var rest = k.slice(store.length);
        if (!rest || rest.charAt(0) === "_" || rest.indexOf(":") > -1) return;
        var passt = themaVon(k);
        if (!passt || passt.t.store !== store) return;
        var s = parse(d[k]);
        if (!s || !s.mods) return;
        var fertig = 0, begonnen = 0, total = (x.t.lernziele || []).length;
        (x.t.lernziele || []).forEach(function (g) {
          var m = s.mods[g[0]];
          if (m && m.done) fertig++;
          if (m && (m.started || m.done)) begonnen++;
        });
        eintraege.push("«" + esc(s.name || rest) + "»: " + fertig + " von " + total +
          " Lernzielen abgeschlossen" + (begonnen > fertig ? ", " + (begonnen - fertig) + " begonnen" : ""));
      });
      if (eintraege.length) {
        zeilen.push({ icon: x.t.icon || "graduation-cap", titel: x.t.titel, text: x.lj.titel + " · Pseudonym " + eintraege.join("; ") });
      }
    });
    // Fakt oder Fake
    var f = parse(d["abu-fakt-oder-fake:fortschritt"]);
    if (f && f.faelle) {
      var n = Object.keys(f.faelle).length;
      if (n) zeilen.push({ icon: "newspaper", titel: "Fakt oder Fake", text: n + (n === 1 ? " Fall" : " Fälle") + " gelöst" });
    }
    // Begriffe
    Object.keys(d).sort().forEach(function (k) {
      if (k.indexOf("abu-begriffe:") !== 0) return;
      var b = parse(d[k]);
      if (!b || !b.karten) return;
      var ids = Object.keys(b.karten), sitzt = 0;
      ids.forEach(function (id) { if (b.karten[id] && b.karten[id].fach === 3) sitzt++; });
      if (ids.length) zeilen.push({
        icon: "layers", titel: "Begriffe: " + begriffeTitel(k.slice(13)),
        text: ids.length + (ids.length === 1 ? " Karte" : " Karten") + " geübt, davon " + sitzt + " sicher"
      });
    });
    // Einzelübungen
    Object.keys(d).forEach(function (k) {
      if (/^abu-g\d{2}-v\d+$/.test(k) && d[k]) zeilen.push({ icon: "trending-up", titel: "Übung Preisbildung", text: "Stand vorhanden" });
    });
    return zeilen;
  }

  function liste(zeilen) {
    return '<ul class="ls-list">' + zeilen.map(function (z) {
      return '<li><span class="ls-list__icon">' + ABU.icon(z.icon) + '</span><span><b>' + esc(z.titel) +
        '</b><small>' + z.text + '</small></span></li>';
    }).join("") + "</ul>";
  }

  /* ---------- Kodieren ---------- */
  function zuB64url(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function ausB64url(t) {
    t = t.replace(/-/g, "+").replace(/_/g, "/");
    while (t.length % 4) t += "=";
    var s = atob(t), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  function strom(bytes, transform) {
    return new Response(new Blob([bytes]).stream().pipeThrough(transform)).arrayBuffer()
      .then(function (buf) { return new Uint8Array(buf); });
  }

  function packe(d) {
    var bytes = new TextEncoder().encode(JSON.stringify({ v: 1, t: new Date().toISOString(), d: d }));
    if (window.CompressionStream) {
      return strom(bytes, new CompressionStream("gzip"))
        .then(function (z) { return PRAEFIX + "1:" + zuB64url(z); })
        .catch(function () { return PRAEFIX + "0:" + zuB64url(bytes); });
    }
    return Promise.resolve(PRAEFIX + "0:" + zuB64url(bytes));
  }

  function fehler(code) { var e = new Error(code); e.code = code; return e; }

  function entpackeTeil(art, roh) {
    var bytes;
    try { bytes = ausB64url(roh); } catch (e) { return Promise.reject(fehler("kaputt")); }
    var weiter = Promise.resolve(bytes);
    if (art === "1") {
      if (!window.DecompressionStream) return Promise.reject(fehler("browser"));
      weiter = strom(bytes, new DecompressionStream("gzip"));
    }
    return weiter.then(function (b) {
      if (b.length > MAX_BYTES) throw fehler("gross");
      var o = JSON.parse(new TextDecoder().decode(b));
      if (!o || o.v !== 1 || !o.d || typeof o.d !== "object") throw fehler("kaputt");
      var d = {};
      Object.keys(o.d).forEach(function (k) {
        if (erlaubt(k) && typeof o.d[k] === "string" && o.d[k].length < 1024 * 1024) d[k] = o.d[k];
      });
      return { t: o.t, d: d };
    }).catch(function (e) { throw e.code ? e : fehler("kaputt"); });
  }

  function entpacke(text) {
    var m = /ABU-LERNSTAND-([01]):([A-Za-z0-9_\-\s]+)/.exec(text || "");
    if (!m) return Promise.reject(fehler("kein-code"));
    var ganz = m[2].replace(/\s+/g, ""), ersteZeile = m[2].trim().split(/\s+/)[0];
    // Zeilenumbrüche aus Mail oder Chat zuerst mitnehmen, sonst nur den ersten Block
    return entpackeTeil(m[1], ganz).catch(function (e) {
      if (ersteZeile === ganz || e.code === "browser") throw e;
      return entpackeTeil(m[1], ersteZeile);
    });
  }

  var FEHLERTEXT = {
    "kein-code": "Hier ist kein Lernstand-Code. Der Code beginnt mit «ABU-LERNSTAND-».",
    "kaputt": "Der Code ist unvollständig oder beschädigt. Kopieren Sie ihn nochmals ganz, am besten mit «Code kopieren» oder als Datei.",
    "browser": "Dieser Browser ist zu alt, um den Code zu lesen. Aktualisieren Sie den Browser oder verwenden Sie einen anderen.",
    "gross": "Der Code ist zu gross."
  };

  /* ---------- Export ---------- */
  function datumKurz(iso) {
    var d = iso ? new Date(iso) : new Date();
    if (isNaN(d)) return "";
    function z(n) { return (n < 10 ? "0" : "") + n; }
    return z(d.getDate()) + "." + z(d.getMonth() + 1) + "." + d.getFullYear() + ", " + z(d.getHours()) + ":" + z(d.getMinutes());
  }

  function meldeExport(text, art) {
    var el = $("export-meldung");
    el.className = "ls-meldung" + (art ? " ls-meldung--" + art : "");
    el.textContent = text;
    el.hidden = false;
  }

  function zeigeExport() {
    var d = sammle(), zeilen = zusammenfassung(d);
    if (!zeilen.length) {
      $("export-inhalt").innerHTML = '<p class="ls-leer">Auf diesem Gerät ist noch kein Lernstand gespeichert. Üben Sie zuerst im Lernstudio, mit «Fakt oder Fake» oder mit den Begriffen.</p>';
      $("export-aktionen").hidden = true;
      $("export-details").hidden = true;
      return;
    }
    $("export-inhalt").innerHTML = liste(zeilen);
    packe(d).then(function (code) {
      EXPORT_CODE = code;
      $("export-code").value = code;
      $("export-aktionen").hidden = false;
      $("export-details").hidden = false;
      $("btn-teilen").hidden = !navigator.share;
    });
  }

  function kopiere() {
    function alt() {
      var ta = $("export-code");
      $("export-details").open = true;
      ta.focus(); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      meldeExport(ok ? "Code kopiert. Fügen Sie ihn auf dem anderen Gerät ein." : "Markieren Sie den Code unten und kopieren Sie ihn.", ok ? "ok" : "");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(EXPORT_CODE).then(function () {
        meldeExport("Code kopiert. Schicken Sie ihn sich selbst, zum Beispiel per E-Mail oder Notiz.", "ok");
      }, alt);
    } else alt();
  }

  function dateiInhalt() {
    return "ABU Cockpit · Lernstand vom " + datumKurz() + "\n" +
      "So übernehmen Sie ihn: Öffnen Sie auf dem anderen Gerät «Lernstand mitnehmen» im ABU Cockpit\n" +
      "und wählen Sie diese Datei oder fügen Sie den Code unten ein.\n\n" + EXPORT_CODE + "\n";
  }
  function dateiName() {
    var d = new Date();
    function z(n) { return (n < 10 ? "0" : "") + n; }
    return "abu-lernstand-" + d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + ".txt";
  }

  function speichereDatei() {
    var blob = new Blob([dateiInhalt()], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = dateiName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    meldeExport("Die Datei «" + dateiName() + "» wird gespeichert. Sie finden sie in Ihren Downloads.", "ok");
  }

  function teile() {
    var file = null;
    try { file = new File([dateiInhalt()], dateiName(), { type: "text/plain" }); } catch (e) { file = null; }
    var mitDatei = file && navigator.canShare && navigator.canShare({ files: [file] });
    var daten = mitDatei
      ? { title: "ABU Lernstand", files: [file] }
      : { title: "ABU Lernstand", text: EXPORT_CODE };
    navigator.share(daten).then(function () {
      meldeExport("Geteilt. Übernehmen Sie den Lernstand jetzt auf dem anderen Gerät.", "ok");
    }, function (e) {
      if (e && e.name === "AbortError") return;
      kopiere();
    });
  }

  /* ---------- Import ---------- */
  function zeigeImportFehler(code) {
    GEPRUEFT = null;
    $("import-ergebnis").innerHTML = '<p class="ls-meldung ls-meldung--fehler" role="alert">' + esc(FEHLERTEXT[code] || FEHLERTEXT.kaputt) + "</p>";
  }

  function pruefe(text) {
    $("import-ergebnis").innerHTML = "";
    if (!String(text || "").trim()) { zeigeImportFehler("kein-code"); return; }
    entpacke(text).then(function (r) {
      var zeilen = zusammenfassung(r.d);
      if (!zeilen.length) {
        GEPRUEFT = null;
        $("import-ergebnis").innerHTML = '<p class="ls-meldung">Der Code ist gültig, enthält aber keinen Lernstand.</p>';
        return;
      }
      GEPRUEFT = r;
      var ersetzt = [];
      Object.keys(r.d).forEach(function (k) {
        var alt = lies(k), b = bereichVon(k);
        if (alt !== null && alt !== r.d[k] && b && ersetzt.indexOf(b) < 0) ersetzt.push(b);
      });
      var h = '<div class="ls-vorschau"><p class="ls-vorschau__titel">Lernstand vom ' + esc(datumKurz(r.t)) + "</p>" + liste(zeilen);
      if (ersetzt.length) {
        h += '<p class="ls-meldung ls-meldung--warn"><b>Wird auf diesem Gerät ersetzt:</b> ' + ersetzt.map(esc).join(", ") +
          ". Alles andere auf diesem Gerät bleibt. Sie können den Import danach rückgängig machen.</p>";
      }
      h += '<div class="ls-actions"><button type="button" class="btn btn--primary" id="btn-uebernehmen">' +
        ABU.icon("check") + "Lernstand übernehmen</button></div></div>";
      $("import-ergebnis").innerHTML = h;
      $("btn-uebernehmen").addEventListener("click", uebernehme);
    }, function (e) { zeigeImportFehler(e.code); });
  }

  function uebernehme() {
    if (!GEPRUEFT) return;
    var d = GEPRUEFT.d, vorher = {};
    Object.keys(d).forEach(function (k) { vorher[k] = lies(k); });
    try {
      localStorage.setItem(SICHERUNG, JSON.stringify({ t: new Date().toISOString(), d: vorher }));
      Object.keys(d).forEach(function (k) { localStorage.setItem(k, d[k]); });
    } catch (e) {
      stelleWiederHer(vorher);
      $("import-ergebnis").innerHTML = '<p class="ls-meldung ls-meldung--fehler" role="alert">Der Lernstand konnte nicht gespeichert werden. Ist privates Surfen eingeschaltet? Dann speichert der Browser nichts.</p>';
      return;
    }
    GEPRUEFT = null;
    $("import-code").value = "";
    $("import-datei").value = "";
    $("import-ergebnis").innerHTML = '<div class="ls-erfolg" role="status"><span class="ls-erfolg__haken">' + ABU.icon("check") +
      '</span><div><b>Lernstand übernommen.</b><p>Öffnen Sie Ihr Thema und melden Sie sich mit demselben Pseudonym an. Dann üben Sie dort weiter, wo Sie aufgehört haben.</p>' +
      '<a class="btn btn--primary" href="../">Zur Startseite' + ABU.icon("arrow-right", "icon--arrow") + "</a></div></div>";
    zeigeExport();
    zeigeRueckgaengig();
  }

  function stelleWiederHer(vorher) {
    Object.keys(vorher).forEach(function (k) {
      try {
        if (vorher[k] === null) localStorage.removeItem(k);
        else localStorage.setItem(k, vorher[k]);
      } catch (e) { /* weiter */ }
    });
  }

  function zeigeRueckgaengig() {
    var s = parse(lies(SICHERUNG));
    if (!s || !s.d) { $("rueckgaengig").innerHTML = ""; return; }
    $("rueckgaengig").innerHTML = '<p class="ls-undo">Letzter Import: ' + esc(datumKurz(s.t)) +
      ' · <button type="button" class="ls-link" id="btn-undo">' + ABU.icon("rotate-ccw", "icon--sm") + "Rückgängig machen</button></p>";
    $("btn-undo").addEventListener("click", function () {
      if (!window.confirm("Den Stand von vor dem letzten Import wiederherstellen?")) return;
      stelleWiederHer(s.d);
      try { localStorage.removeItem(SICHERUNG); } catch (e) { /* weiter */ }
      $("import-ergebnis").innerHTML = '<p class="ls-meldung ls-meldung--ok" role="status">Der frühere Stand ist wiederhergestellt.</p>';
      zeigeExport();
      zeigeRueckgaengig();
    });
  }

  /* ---------- Start ---------- */
  function start() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-icon]"), function (el) {
      el.insertAdjacentHTML("afterbegin", ABU.icon(el.getAttribute("data-icon"), el.getAttribute("data-icon-class")));
    });

    $("btn-kopieren").addEventListener("click", kopiere);
    $("btn-datei").addEventListener("click", speichereDatei);
    $("btn-teilen").addEventListener("click", teile);
    $("btn-pruefen").addEventListener("click", function () { pruefe($("import-code").value); });
    $("import-code").addEventListener("paste", function () {
      setTimeout(function () { pruefe($("import-code").value); }, 0);
    });
    $("import-datei").addEventListener("change", function () {
      var f = this.files && this.files[0];
      if (!f) return;
      if (f.size > MAX_BYTES * 2) { zeigeImportFehler("gross"); return; }
      var r = new FileReader();
      r.onload = function () { $("import-code").value = String(r.result || "").slice(-MAX_BYTES * 2); pruefe(r.result); };
      r.onerror = function () { zeigeImportFehler("kaputt"); };
      r.readAsText(f);
    });

    var bar = document.querySelector(".topbar");
    function onScroll() { if (bar) bar.classList.toggle("is-scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Themennamen der Begriffe (nur Anzeige); ohne Netz bleibt der Ordnername
    var laden = window.fetch
      ? fetch("../begriffe/daten/index.json").then(function (r) { return r.ok ? r.json() : []; })
        .then(function (l) { (l || []).forEach(function (x) { BEGRIFFE_TITEL[x.slug] = x.thema; }); })
        .catch(function () {})
      : Promise.resolve();
    laden.then(function () { zeigeExport(); zeigeRueckgaengig(); });

    requestAnimationFrame(function () { document.body.classList.add("is-ready"); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(window.ABU = window.ABU || {});
