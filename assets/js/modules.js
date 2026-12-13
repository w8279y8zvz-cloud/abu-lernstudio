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
   ===================================================================== */
(function (ABU) {
  "use strict";

  ABU.MODULES = [
    /* Das Lernstudio hat keine eigene Karte mehr: Zugang über «Lernstudio öffnen» im Kopfbereich
       (index.html) → lernstudio/ mit allen Lehrjahren. */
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
    },
    {
      id: "pruefungstrainer",
      title: "Prüfungstrainer",
      icon: "graduation-cap",
      aspects: ["Alle Aspekte"],
      summary: "Bereiten Sie sich gezielt und mit sofortiger Rückmeldung auf die Schlussprüfung vor.",
      skills: ["Wissen abrufen", "Lücken erkennen"],
      status: "soon"
    }
  ];
})(window.ABU = window.ABU || {});
