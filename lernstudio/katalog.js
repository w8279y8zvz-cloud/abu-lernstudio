/* =====================================================================
   ABU Lernstudio – Katalog (Lehrjahre › Themen › Lernziele)
   Einzige Quelle für die Übersichtsseiten des Lernstudios.

   Ordnerstruktur:
     lernstudio/
       index.html                      → Übersicht Lehrjahre
       lehrjahr-1/index.html           → Themen des 1. Lehrjahrs
       lehrjahr-1/<thema>/index.html   → Übungs-App eines Themas (Lernziele)

   Neues Thema freischalten:
     1. Ordner lernstudio/lehrjahr-N/<id>/ anlegen
        (Vorlage: lehrjahr-1/geld-und-wirtschaft/index.html kopieren,
         THEMA, KATALOG, MODULES und STORE anpassen – siehe AGENTS.md)
     2. Hier beim Thema lernziele eintragen und status auf "live" setzen.

   Felder eines Lehrjahrs:
     rlp       "neu" | "alt"  – Lehrplan, nach dem die Themen aufgebaut sind
   Felder eines Themas:
     id        Ordnername (kebab-case, ohne Umlaute)
     nr        Themennummer gemäss Schullehrplan (optional, z. B. "05")
     titel     Anzeigename
     icon      Name aus assets/js/icons.js
     kurz      ein Satz, Sie-Form
     lernziele [Kürzel, Titel] – nur zur Anzeige; massgebend ist die App
     store     STORE-Präfix der App (nur «live»), für die Fortschrittsanzeige
     begriffe  Slug aus begriffe/daten/index.json (optional): zeigt «Begriffe zu Gxx üben»
     status    "live" (Ordner mit App vorhanden) | "soon"
   ===================================================================== */
(function (ABU) {
  "use strict";

  ABU.RLP = {
    neu: "Neuer RLP",
    alt: "Bisheriger RLP"
  };

  ABU.LERNSTUDIO = {
    lehrjahre: [
      {
        id: "lehrjahr-1",
        nr: 1,
        titel: "1. Lehrjahr",
        rlp: "neu",
        kurz: "Gut in die Lehre starten und den Umgang mit Geld lernen.",
        themen: [
          {
            id: "lehreinstieg",
            titel: "Lehreinstieg",
            icon: "briefcase",
            kurz: "Sie klären Ihre Rechte und Pflichten in der Lehre und finden sich im Betrieb und in der Berufsfachschule zurecht.",
            lernziele: [],
            status: "soon"
          },
          {
            id: "geld-und-wirtschaft",
            titel: "Geld und Wirtschaft",
            icon: "wallet",
            store: "abu-lernstudio:",
            begriffe: "geld-und-wirtschaft",
            kurz: "Vom ersten Lohn über das Budget bis zur Preisbildung: Sie üben, wie Geld und Wirtschaft Ihren Alltag prägen.",
            lernziele: [
              ["G01", "Lohnabrechnung"],
              ["G02", "Zahlungsmittel"],
              ["G03", "Budget"],
              ["G04", "Preisbildung"],
              ["G05", "Wirtschaftskreislauf und Anspruchsgruppen"],
              ["G06", "Wirtschaftliche Entwicklung"]
            ],
            status: "live"
          }
        ]
      },
      {
        id: "lehrjahr-2",
        nr: 2,
        titel: "2. Lehrjahr",
        rlp: "alt",
        kurz: "Bewusst konsumieren und Verantwortung übernehmen.",
        themen: [
          {
            id: "kaufen-und-finanzieren",
            nr: "05",
            titel: "Kaufen und Finanzieren",
            icon: "shopping-cart",
            store: "abu-lernstudio:lj2-kaufen-und-finanzieren:",
            begriffe: "kaufen-und-finanzieren",
            kurz: "Sie verstehen, wie Kaufverträge und Konsumkredite funktionieren, erkennen Ursachen und Folgen von Schulden, verstehen die Betreibung und erklären, wie Preise entstehen.",
            lernziele: [
              ["G1", "Bedingungen für gültige Vertragsentstehung"],
              ["G2", "Verbindlichkeit von Offerten"],
              ["G3", "AGB und AVB kennen"],
              ["G4", "Kaufvertragsarten erklären"],
              ["G5", "Störungen beim Kaufvertrag"],
              ["G6", "Konsumkreditgesetz (KKG)"],
              ["G8", "Ursachen und Folgen von Verschuldung"],
              ["G9", "Betreibungsarten unterscheiden"],
              ["G10", "Ablauf der Betreibung auf Pfändung"],
              ["G11", "Angebot, Nachfrage und Preisbildung"],
              ["G12", "Eingriffe in die Preisbildung"]
            ],
            status: "live"
          },
          {
            id: "sicherheit-und-verantwortung",
            nr: "06",
            titel: "Sicherheit und Verantwortung",
            icon: "shield-check",
            kurz: "Sie beurteilen Risiken im Alltag und entscheiden, wie Sie sich und andere absichern.",
            lernziele: [],
            status: "soon"
          }
        ]
      },
      {
        id: "lehrjahr-3",
        nr: 3,
        titel: "3. Lehrjahr",
        rlp: "alt",
        kurz: "Wirtschaft und Gesellschaft im grösseren Zusammenhang verstehen.",
        themen: [
          {
            id: "bankenwelt-und-globalisierung",
            nr: "07",
            titel: "Bankenwelt und Globalisierung",
            icon: "globe",
            kurz: "Sie nutzen Bankdienstleistungen gezielt und erklären, wie die Schweiz mit der Welt verflochten ist.",
            lernziele: [],
            status: "soon"
          },
          {
            id: "steuern-und-solidaritaet",
            nr: "08",
            titel: "Steuern und Solidarität",
            icon: "receipt",
            store: "abu-lernstudio:lj3-steuern-und-solidaritaet:",
            begriffe: "steuern-und-solidaritaet",
            kurz: "Sie erklären, wie sich der Staat finanziert, berechnen Ihre Steuerrechnung und planen die Steuern im Budget ein.",
            lernziele: [
              ["G1", "Steuerarten unterscheiden"],
              ["G2", "Staatsausgaben vergleichen"],
              ["G3", "Mehrwertsteuer erklären"],
              ["G4", "Steuerwettbewerb und Folgen erklären"],
              ["G5", "Finanzausgleich beurteilen"],
              ["G6", "Nationale und internationale Steuern vergleichen"],
              ["G7", "Steuerbelastung nach Schicht und Wohnort vergleichen"],
              ["G8", "Einkommens- und Vermögenssteuer zuordnen"],
              ["G9", "Lohnausweis erklären"],
              ["G10", "Steuerrechnung berechnen"],
              ["G11", "Steuern budgetieren"]
            ],
            status: "live"
          }
        ]
      }
    ]
  };
})(window.ABU = window.ABU || {});
