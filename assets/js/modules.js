/* =====================================================================
   ABU Cockpit – Modulregister (einzige Quelle für die Startseite)
   Ein neues Modul aktivieren:
     1. Ordner /<slug>/index.html anlegen (Vorlage: AGENTS.md)
     2. Hier status auf "live" setzen und href eintragen.
   Felder:
     id        technischer Schlüssel (kebab-case)
     title     Anzeigename (ohne Präfix «ABU»)
     icon      Name aus assets/js/icons.js
     aspects   ABU-Aspekte gemäss Rahmenlehrplan
     summary   ein Satz, Sie-Form, Handlungsbezug
     skills    zwei bis drei Handlungskompetenzen (Kurzform)
     status    "live" | "soon"
     href      relativer Pfad (nur bei "live")
     resumeHref direkter Pfad, wenn ein lokaler Lernstand gefunden wird (optional)
     meta      kurze Zusatzinfo auf der Karte (optional)
     hidden    true = keine Karte auf der Startseite, Modul bleibt erreichbar (optional)
   ===================================================================== */
(function (ABU) {
  "use strict";

  ABU.MODULES = [
    /* Das Lernstudio hat keine eigene Karte mehr: Zugang über die Lehrjahr-Kacheln auf der Startseite
       (index.html, Abschnitt #lernstudio). */
    {
      id: "fakt-oder-fake",
      title: "Fakt oder Fake",
      icon: "search",
      aspects: ["Sprache und Kommunikation", "Recht", "Wirtschaft"],
      summary: "Prüfen Sie jede Woche eine Behauptung aus den sozialen Medien und begründen Sie Ihr Urteil.",
      skills: ["Aussagen kritisch prüfen", "Quellen beurteilen", "Urteil begründen"],
      status: "live",
      href: "fakt-oder-fake/",
      meta: "Jede Woche ein neuer Fall"
    },
    {
      id: "begriffe",
      title: "Begriffe & Karteikarten",
      icon: "layers",
      aspects: ["Wirtschaft", "Sprache und Kommunikation"],
      summary: "Schlagen Sie Fachbegriffe nach und wiederholen Sie sie mit Karteikarten, bis sie sitzen.",
      skills: ["Fachbegriffe erklären", "Begriffe unterscheiden"],
      status: "live",
      href: "begriffe/",
      meta: "Glossar und Karteikarten",
      hidden: true   /* keine Karte auf der Startseite: erreichbar über die Lernziele im Lernstudio */
    },
    {
      id: "rechtslabor",
      title: "Rechtslabor",
      icon: "scale",
      aspects: ["Recht"],
      summary: "Lösen Sie Rechtsfälle aus Lehre, Wohnen und Konsum Schritt für Schritt.",
      skills: ["Gesetzesartikel anwenden", "Fälle begründet beurteilen"],
      status: "soon"
    },
    {
      id: "budgetlabor",
      title: "Budgetlabor",
      icon: "wallet",
      aspects: ["Wirtschaft"],
      summary: "Planen Sie Ihr erstes eigenes Budget und spielen Sie Szenarien durch.",
      skills: ["Budget erstellen", "Ausgaben priorisieren"],
      status: "soon"
    },
    {
      id: "boersenlabor",
      title: "Börsenlabor",
      icon: "trending-up",
      aspects: ["Wirtschaft"],
      summary: "Legen Sie in einer Simulation ohne echtes Geld an und lernen Sie Risiken kennen.",
      skills: ["Anlageformen vergleichen", "Risiko einschätzen"],
      status: "soon"
    },
    {
      id: "politikstudio",
      title: "Politikstudio",
      icon: "landmark",
      aspects: ["Politik"],
      summary: "Verstehen Sie Abstimmungen und Wahlen und bilden Sie sich eine begründete Meinung.",
      skills: ["Vorlagen analysieren", "Standpunkte vertreten"],
      status: "soon"
    }
    /* Prüfungstrainer vorläufig ausgeblendet (Entscheid Lehrperson 14.12.2026). Bei Bedarf wieder ergänzen:
       { id: "pruefungstrainer", title: "Prüfungstrainer", icon: "graduation-cap", aspects: ["Alle Aspekte"],
         summary: "Bereiten Sie sich gezielt und mit sofortiger Rückmeldung auf die Schlussprüfung vor.",
         skills: ["Wissen abrufen", "Lücken erkennen"], status: "soon" } */
  ];
})(window.ABU = window.ABU || {});
