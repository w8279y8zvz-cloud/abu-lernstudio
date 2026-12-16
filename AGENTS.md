# AGENTS.md – ABU Cockpit

Leitfaden für alle, die am ABU Cockpit weiterarbeiten (Menschen und KI-Agenten).
Bitte vor jeder Änderung lesen. Detailregeln stehen in `.claude/rules/` (siehe Abschnitt 0).

## 0. Sparsam arbeiten (Kontingent schonen)

- **Themen-Apps nie ganz einlesen.** Die Dateien `lernstudio/lehrjahr-N/<thema>/index.html` sind
  sehr gross (bis 230 KB). Zeile 10 enthält die eingebettete Schrift (`@font-face`, rund 33’000 Zeichen
  Base64) – **diese Zeile nie lesen oder ausgeben**.
  Vorgehen: zuerst mit der Suche die Stelle finden, dann nur diesen Ausschnitt lesen.
  Suchanker: `var THEMA`, `var KATALOG`, `var STORE`, `var BEGRIFFE_LINK`, `MODULES.push({id:"G05"`
  (ein Block pro Lernziel), `id:"A1"` (einzelne Aufgabe), `function head(`, `function act(`.
- Nur die Dateien lesen, die für den Auftrag nötig sind. Die Struktur in Abschnitt 4 ersetzt das
  Durchsuchen des ganzen Projekts.
- Keine ganzen Dateien in der Antwort wiedergeben; Änderungen gezielt vornehmen und kurz zusammenfassen.
- Datendateien mit den Prüfskripten in `tools/` prüfen statt von Hand durchzulesen.
- Detailregeln laden automatisch, sobald passende Dateien bearbeitet werden. Wird eine Regel ohne
  passende Datei gebraucht (z. B. neues Modul anlegen), die Datei gezielt lesen:

| Datei in `.claude/rules/` | Inhalt | lädt bei |
|---|---|---|
| `design.md` | Designsystem, Tokens, Komponenten, Lernstand, Fortschritt | CSS, HTML, `assets/`, `lernstand/` |
| `neues-modul.md` | Grundgerüst und Schritte für ein neues Modul | `assets/js/modules.js` |
| `lernstudio.md` | Aufbau Lernstudio, neues Thema anlegen | `lernstudio/` |
| `aufgabenqualitaet.md` | Checkliste für jede Aufgabe, Niveaustufen | `lernstudio/`, `docs/rechtspruefung/` |
| `fakt-oder-fake.md` | Pflege «Fakt oder Fake» | `fakt-oder-fake/`, Prüfskript |
| `begriffe.md` | Pflege «Begriffe & Karteikarten» | `begriffe/`, Prüfskript |

## 1. Zweck

Das ABU Cockpit ist eine modulare, interaktive Lernplattform für den
allgemeinbildenden Unterricht (ABU) an Schweizer Berufsfachschulen. Es ist aus
dem Repository `abu-lernstudio` hervorgegangen und wird über GitHub Pages
ausgeliefert.

## 2. Nicht verhandelbare Grundsätze

| Bereich | Regel |
|---|---|
| Sprache | Schweizer Standardsprache: «ss» statt «ß», Anführungszeichen «…», Tausendertrennzeichen ’ (z. B. 3’000), Beträge als «CHF 1’200» oder «Fr.». |
| Ansprache | Lernende immer in der **Sie-Form**. |
| Datenschutz | Keine Benutzerkonten, keine Anmeldung, kein Tracking, keine Analytics, keine Cookies. Keine personenbezogenen Schülerdaten. Nur Pseudonyme. Speicherung ausschliesslich in `localStorage` des Geräts. Nichts wird an Server übertragen. |
| Abhängigkeiten | Keine CDNs, keine externen Schriften oder Skripte, kein Build-Schritt. Alles liegt im Repository (GitHub-Pages-kompatibel, offlinefähig im Schulnetz). |
| Bestehendes | Bestehende Funktionen bleiben vollständig erhalten. `localStorage`-Schlüssel nie umbenennen (sonst geht der Fortschritt der Lernenden verloren). |
| Design | In Modul-CSS keine festen Farb-, Abstands- oder Radiuswerte, immer `var(--…)` aus `assets/css/tokens.css`. Mobile first ab 375 px, ruhig und minimalistisch. Details: `.claude/rules/design.md`. |
| Lernstand | Ein neues Modul mit eigenem Speicherschlüssel muss in `lernstand/lernstand.js` ergänzt werden (`erlaubt()`, `zusammenfassung()`, `bereichVon()`). |

## 2a. Rechtsquellen (verbindlich)

Aufgaben mit Gesetzesbezug (OR, ZGB, SchKG, BV usw.) werden **nur am amtlichen Gesetzestext** geprüft:

1. Quelle: **Fedlex** (<https://www.fedlex.admin.ch>), aktuelle Fassung der Systematischen Rechtssammlung.
   Keine Kommentare, Ratgeberseiten oder KI-Wissen als alleinige Grundlage.
2. Jede Rückmeldung mit Rechtsaussage nennt den Artikel, z. B. «(Art. 74 SchKG)».
3. Pro Thema eine Prüfliste in `docs/rechtspruefung/<thema>.md`: Aussage · Artikel · Ergebnis · Stand des Gesetzes.
4. Didaktische Vereinfachungen sind erlaubt, müssen aber in der Prüfliste als solche vermerkt sein.
5. Vor der Freigabe prüft die Lehrperson die Prüfliste.
6. Bei Gesetzesänderungen (Fedlex «Stand am …») betroffene Themen erneut abgleichen.

## 3. Didaktische Leitlinien

Jedes Modul erfüllt diese Punkte:

1. **Handlungskompetenzorientierung** – Aufgaben gehen von realen Situationen aus
   (Lehre, Wohnen, Konsum, Politik) und verlangen ein Handeln/Entscheiden.
2. **Selbstständiges Lernen** – Lernende wählen Reihenfolge und Tempo; der Stand
   bleibt lokal gespeichert.
3. **Binnendifferenzierung** – vier Niveaustufen: *Verstehen · Anwenden ·
   Transfer · Vertiefung*. Aufgaben passen sich adaptiv an.
4. **Lebensweltnahe Simulationen** – fiktive, aber realistische Zahlen; als
   «fiktiv» gekennzeichnet.
5. **Unmittelbare Rückmeldung** – nach jeder Antwort: richtig/falsch, Hinweis,
   zweiter Versuch, Begründung. Offene Aufgaben: Musterantwort zum Selbstvergleich.

Jede neue oder geänderte Aufgabe wird mit der Checkliste in `.claude/rules/aufgabenqualitaet.md` geprüft.

## 4. Struktur

```
/
├── index.html              Cockpit-Startseite
├── AGENTS.md               dieses Dokument
├── CLAUDE.md               verweist auf AGENTS.md
├── .claude/rules/          Detailregeln (siehe Abschnitt 0)
├── docs/rechtspruefung/    Prüflisten der Rechtsaussagen je Thema (Fedlex-Abgleich)
├── README.md
├── assets/
│   ├── css/
│   │   ├── tokens.css      Design-Tokens (EINZIGE Quelle für Farben, Schrift, Abstände …)
│   │   ├── base.css        Basis + gemeinsame Komponenten
│   │   ├── cockpit.css     nur Startseite
│   │   ├── lernstudio.css  Übersichten Lehrjahre/Themen
│   │   └── lernstudio-app.css  Zuordnung der Themen-App-Variablen zu den Tokens
│   ├── js/
│   │   ├── icons.js        Lucide-Icons (lokal), ABU.icon(name, klasse)
│   │   ├── modules.js      Modulregister – steuert die Karten der Startseite
│   │   ├── cockpit.js      Rendering der Startseite
│   │   ├── lernstudio-nav.js Rendering der Lernstudio-Übersichten
│   │   └── progress.js     Fortschrittsanzeige (liest Lernstand lokal)
│   ├── fonts/dm-sans.woff  DM Sans (variabel, 400–800)
│   └── favicon.png
├── lernstudio/
│   ├── index.html          Weiterleitung auf die Lehrjahr-Auswahl der Startseite (alte Links)
│   ├── katalog.js          Katalog Lehrjahre › Themen › Lernziele
│   ├── lehrjahr-1/
│   │   ├── index.html      Übersicht: Themen des 1. Lehrjahrs
│   │   └── geld-und-wirtschaft/index.html   Übungs-App (bestehendes Lernstudio)
│   ├── lehrjahr-2/
│   │   ├── index.html
│   │   └── kaufen-und-finanzieren/index.html   Übungs-App G1–G6, G8–G12
│   └── lehrjahr-3/
│       ├── index.html
│       └── steuern-und-solidaritaet/index.html   Übungs-App G1–G11
├── lernstand/              Lernstand mitnehmen (Export/Import ohne Server)
├── fakt-oder-fake/         Modul «Fakt oder Fake» (Fall der Woche + Archiv)
│   ├── index.html, fakt-oder-fake.css, fakt-oder-fake.js
│   └── fakt-oder-fake.json  Datendatei (Array, neue Einträge anhängen)
├── begriffe/               Modul «Begriffe & Karteikarten» (Glossar + Trainer)
│   ├── index.html, begriffe.css, begriffe.js
│   └── daten/index.json, daten/<thema-slug>.json
├── tools/pruefe-fakt-oder-fake.ps1  Prüfskript für die Datendatei
├── tools/pruefe-begriffe.ps1        Prüfskript für begriffe/daten/
└── preisbildung/index.html ältere Einzelübung G04 (Bestand, nicht verlinkt)
```

Jedes Modul liegt in einem eigenen Ordner `/<slug>/index.html`. Module sind
voneinander unabhängig; gemeinsam sind nur `assets/`.

## 8. Prüfliste vor jeder Veröffentlichung

- [ ] Lokal mit einem statischen Server getestet (z. B. `npx serve` oder `python -m http.server`).
- [ ] Startseite und alle Module bei 375 px, 768 px und ≥ 1280 px geprüft.
- [ ] Kein horizontales Scrollen, keine Konsolenfehler.
- [ ] Lernstudio: Pseudonym, Aufgabe lösen, Rückkehr, Fortschritt bleibt erhalten.
- [ ] Texte: Sie-Form, Schweizer Schreibweise, keine personenbezogenen Daten.
- [ ] Keine externen Ressourcen eingebunden.
- [ ] Bei geänderten CSS- oder JS-Dateien: Versionsnummer `?v=JJJJMMTT` in **allen** HTML-Seiten auf das
      heutige Datum setzen (alle Vorkommen ersetzen). Sonst zeigen Browser bis zu 10 Minuten lang die alte
      Fassung (GitHub Pages: `Cache-Control: max-age=600`). Neue Verweise immer mit `?v=` einbinden.
- [ ] **Veröffentlichung auf `main` (GitHub Pages) nur nach Freigabe durch die Lehrperson.**

## 9. Arbeitsweise für Agenten

- Kleine, nachvollziehbare Änderungen; bestehende Aufgabeninhalte nicht ohne Auftrag umformulieren.
- Neue Arbeit auf einem eigenen Branch, nie direkt auf `main` pushen.
- Bei Unklarheit über Didaktik oder Inhalte nachfragen statt raten.
