# AGENTS.md – ABU Cockpit

Leitfaden für alle, die am ABU Cockpit weiterarbeiten (Menschen und KI-Agenten).
Bitte vor jeder Änderung lesen.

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

### 3a. Aufgabenqualität (verbindlich für jede Aufgabe)

Aufgaben werden aus der Rolle einer erfahrenen ABU-Lehrperson geschrieben: trennscharf,
präzise, genau auf das Lernziel zugeschnitten. Jede Aufgabe wird vor der Abgabe mit
dieser Checkliste geprüft:

**Frage**
- Prüft genau einen Aspekt des Lernziels. Nichts, was nicht im Lernziel bzw. Lerntext steht.
- Eindeutig formuliert, nur eine vertretbare richtige Antwort. Keine Fangfragen, keine doppelte Verneinung.
- Fachbegriffe exakt (z. B. «nachgefragte Menge» statt «Nachfrage», wenn eine Bewegung auf der Kurve gemeint ist).
- Fiktive Zahlen sind als «Fiktives Beispiel» gekennzeichnet; Rechenwege gehen glatt auf.

**Antwortoptionen (mc, match)**
- Ablenker stammen aus **typischen Fehlvorstellungen** (Verwechslung von Begriffen, Fristen, Richtungen),
  nicht aus offensichtlich Unsinnigem («gilt nur für die Farbe der Verpackung»).
- Alle Optionen ähnlich lang und gleich gebaut; die richtige ist nicht die längste oder genaueste.
- Keine absoluten Signalwörter («immer», «nie», «nur»), die Ablenker verraten.
- Bei «match»: ein zusätzlicher Ablenker muss eindeutig zu **keinem** Element passen.

**Hinweis (hint)**
- Denkanstoss, der auf das Konzept lenkt, nicht die Lösung nennt oder übersetzt.

**Erklärung (erk)**
- Begründet die richtige Antwort **und** klärt die naheliegende Fehlvorstellung.
- Rechtsaussagen mit Artikelangabe (siehe 2a).

**Niveau**
- 1 Verstehen: Begriff, Merkmal. 2 Anwenden: Begriff auf einfachen Fall/Rechnung.
  3 Transfer: neue Situation, mehrere Schritte, Unterscheidung ähnlicher Fälle.
  4 Vertiefung: offene Aufgabe mit Beurteilung oder Begründung, Kriterien + Musterantwort.

## 4. Struktur

```
/
├── index.html              Cockpit-Startseite
├── AGENTS.md               dieses Dokument
├── docs/rechtspruefung/    Prüflisten der Rechtsaussagen je Thema (Fedlex-Abgleich)
├── README.md
├── assets/
│   ├── css/
│   │   ├── tokens.css      Design-Tokens (EINZIGE Quelle für Farben, Schrift, Abstände …)
│   │   ├── base.css        Basis + gemeinsame Komponenten
│   │   ├── cockpit.css     nur Startseite
│   │   └── lernstudio.css  Übersichten Lehrjahre/Themen
│   ├── js/
│   │   ├── icons.js        Lucide-Icons (lokal), ABU.icon(name, klasse)
│   │   ├── modules.js      Modulregister – steuert die Karten der Startseite
│   │   ├── cockpit.js      Rendering der Startseite
│   │   └── lernstudio-nav.js Rendering der Lernstudio-Übersichten
│   ├── fonts/dm-sans.woff  DM Sans (variabel, 400–800)
│   └── favicon.svg
├── lernstudio/
│   ├── index.html          Übersicht: Lehrjahre
│   ├── katalog.js          Katalog Lehrjahre › Themen › Lernziele
│   ├── lehrjahr-1/
│   │   ├── index.html      Übersicht: Themen des 1. Lehrjahrs
│   │   └── geld-und-wirtschaft/index.html   Übungs-App (bestehendes Lernstudio)
│   ├── lehrjahr-2/
│   │   ├── index.html
│   │   └── kaufen-und-finanzieren/index.html   Übungs-App G8–G12
│   └── lehrjahr-3/index.html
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

## 5. Designsystem

Inspiration: Linear, Notion, Quizlet – modern, minimalistisch, ruhig, viel Weissraum.

**Regel:** In Modul-CSS keine festen Farb-, Abstands- oder Radiuswerte. Immer
`var(--…)` aus `assets/css/tokens.css` verwenden.

**Ruhig halten (seit 15.12.2026, mobile first, ab 375 px):**
- Pro Karte nur Titel, ein kurzer Satz, eine Zusatzangabe und höchstens ein Handlungsaufruf.
  Keine Chips «Verfügbar», keine Listen von Unterpunkten in Übersichtskarten.
- Akzent- und Lehrjahrfarbe nur für Interaktives (Knöpfe, Links, Pfeile) und Fortschritt.
- Keine Farbverläufe, farbigen Schatten, Punktraster oder Lichtscheine. Abzeichen flach (`--year-soft`).
- Schrift: Titel `--weight-bold`, Text `--weight-regular`, Zusatzangaben `--text-sm` in `--color-muted`.
- Bewegung: nur kurzes Einblenden (`.reveal`) und Pfeil-Verschiebung um 2 px; keine Dauer-Animationen.
  `prefers-reduced-motion` setzt alle Dauern auf 0 (tokens.css).
- Tippflächen mindestens 44 px hoch.

| Token-Gruppe | Wichtigste Werte |
|---|---|
| Akzent | `--color-accent` **#4255FF**, `--color-accent-hover`, `--color-accent-soft` (Flächen), `--color-accent-strong` (Text auf Akzentfläche) |
| Neutral | `--color-bg` #F7F8FB, `--color-surface` #FFF, `--color-ink` (Titel), `--color-text`, `--color-muted`, `--color-line` |
| Rückmeldung | `--color-success(-soft)`, `--color-danger(-soft)`, `--color-warning(-soft)` |
| Schrift | `--font-sans` = **DM Sans**; Grössen `--text-xs` … `--text-display` |
| Abstände | 4er-Raster `--space-1` (4px) … `--space-20` (80px) |
| Radien | `--radius-sm` 8 · `md` 12 · `lg` 16 · `xl` 22 · `full` |
| Schatten | `--shadow-sm`, `--shadow-md`, `--shadow-lg` (dezent) |
| Bewegung | `--duration-fast/base/slow`, `--ease-out`; bei `prefers-reduced-motion` automatisch 0 |

**Lehrjahr-Farben:** `.year-1` Blau, `.year-2` Violett, `.year-3` Grün setzen `--year`, `--year-strong`
(Text, AA) und `--year-soft` (Fläche). Komponenten nutzen diese Variablen mit Akzent als Rückfall.

**Dunkelmodus:** folgt automatisch `prefers-color-scheme`; alle Werte in `tokens.css`. Keine festen
Farben in Komponenten, sonst bricht der Dunkelmodus.

**Themen-Apps im Lernstudio:** binden nach ihrem eingebetteten `<style>` `tokens.css` und
`assets/css/lernstudio-app.css` ein; `<body class="ls-app year-N">`. Die Datei ordnet die App-Variablen
(`--accent`, `--card` …) den Tokens zu (Lehrjahr-Farbe, Dunkelmodus, Erfolgsanimation). Neue Themen-Apps
übernehmen diese drei Zeilen; Lernlogik und `STORE` bleiben unberührt.

**Lernstand mitnehmen (`lernstand/`):** Export/Import des Lernstands als Text-Code oder `.txt`-Datei,
ohne Server. Mitgenommen werden nur Schlüssel, die `erlaubt()` in `lernstand/lernstand.js` kennt
(`abu-lernstudio:`, `abu-begriffe:`, `abu-fakt-oder-fake:`, `abu-cockpit:zuletzt`, `abu-gNN-vN`).
`…_codes` (Ergebnis-Codes der Lehrperson) bleiben bewusst auf dem Gerät. **Ein neues Modul mit eigenem
Speicherschlüssel muss dort ergänzt werden**, ebenso in `zusammenfassung()` und `bereichVon()`.

**Fortschritt:** `assets/js/progress.js` liest den Lernstand der Themen-Apps nur lokal
(Katalogfeld `store` = STORE-Präfix der App). Bausteine `.ring` (`data-p`), `.bar`, `.goal-dots`.

**Komponenten (base.css):** `.container`, `.topbar`, `.brand`, `.btn--primary`,
`.btn--ghost`, `.card`, `.chip` (`--live`, `--soon`, `--aspect`), `.icon-tile`,
`.eyebrow`, `.section-head`, `.site-footer`, `.reveal` (Einblenden).

**Icons:** ausschliesslich Lucide (Strichstärke 1.75, `currentColor`). Neue Icons
als SVG-Inhalt in `assets/js/icons.js` ergänzen. Keine Emojis als Icons.

**Barrierefreiheit:** Kontrast mind. WCAG AA, sichtbarer Fokus
(`:focus-visible`), Tastaturbedienung, semantisches HTML, `lang="de-CH"`,
Mindesthöhe interaktiver Elemente 44 px.

**Responsive:** Mobile-first. Breakpoints 600 / 640 / 768 / 960 / 1040 px.
Kein horizontales Scrollen bei 320 px Breite.

## 6. Neues Modul hinzufügen

1. Ordner anlegen, z. B. `budgetlabor/index.html`, mit diesem Grundgerüst:

   ```html
   <!doctype html>
   <html lang="de-CH">
   <head>
   <meta charset="utf-8">
   <meta name="viewport" content="width=device-width,initial-scale=1">
   <title>ABU Budgetlabor · ABU Cockpit</title>
   <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
   <link rel="stylesheet" href="../assets/css/tokens.css">
   <link rel="stylesheet" href="../assets/css/base.css">
   <style>/* modulspezifisch, nur mit Tokens */</style>
   </head>
   <body>
     <header class="topbar"><div class="container topbar__inner">
       <a class="brand" href="../"><span class="brand__mark" data-icon="gauge"></span>
       <span class="brand__name">ABU <b>Cockpit</b></span></a>
     </div></header>
     <main class="container">…</main>
     <script src="../assets/js/icons.js"></script>
     <script>/* Modul-Logik */</script>
   </body>
   </html>
   ```

2. In `assets/js/modules.js` beim Modul `status: "live"` und `href: "budgetlabor/"` setzen.
3. `localStorage`-Schlüssel mit Präfix `abu-<slug>:` verwenden.
4. Prüfen (Abschnitt 8).

## 7. ABU Lernstudio

### Aufbau: Lehrjahr › Thema › Lernziele

```
lernstudio/                         Lehrjahre wählen
└── lehrjahr-N/                     Themen des Lehrjahrs wählen
    └── <thema-slug>/index.html     Übungs-App: alle Lernziele des Themas
```

- Die Übersichten (Lernstudio, Lehrjahr) werden aus `lernstudio/katalog.js`
  erzeugt. Dort Themen eintragen; HTML der Übersichten nicht von Hand ändern.
- Jedes Thema ist eine eigenständige Übungs-App (Single File). Die Lernziele
  eines Themas sind darin die «Module» (`KATALOG` + `MODULES.push({...})`).
- Rücklink jeder Themen-App: `href="../"` → Themenübersicht des Lehrjahrs.
- **Themenübersicht und Themenansicht:** Die Übersicht eines Lehrjahrs zeigt nur die Themen (Titel,
  Kurzbeschreibung, Anzahl Lernziele). Ein Tipp öffnet die Themenansicht `lehrjahr-N/#<thema-id>` mit der
  Liste der Lernziele (aus `katalog.js`, Feld `lernziele`). Weil sie eine eigene Adresse hat, führen
  Zurück-Taste und Wischgeste zur Übersicht zurück. Neue Themen brauchen dafür keinen Code.
- **Direktsprung zu einem Lernziel:** Die Lernziele der Themenansicht verlinken auf
  `<thema>/#lernziel=<ID>`. Die Themen-App öffnet nach der Eingabe des Pseudonyms direkt dieses Lernziel
  (Zeile in `act("start")`). Neue Themen-Apps übernehmen diese Zeile aus der Vorlage.
- **Lehrpläne:** Das 1. Lehrjahr folgt dem neuen RLP, das 2. und 3. Lehrjahr dem
  bisherigen RLP (Feld `rlp` im Katalog, sichtbar als Etikett). Begriffe und
  Themennummern des jeweiligen Lehrplans unverändert übernehmen, nicht angleichen.
  Wechselt ein Lehrjahr auf den neuen RLP, neue Themen anlegen; alte Themen bis zum
  Abschluss der bisherigen Klassen stehen lassen.
- Stand Themen: 1. LJ Lehreinstieg, Geld und Wirtschaft · 2. LJ 05 Kaufen und
  Finanzieren, 06 Sicherheit und Verantwortung · 3. LJ 07 Bankenwelt und
  Globalisierung, 08 Steuern und Solidarität. Apps vorhanden: «Geld und Wirtschaft» (1. LJ)
  und «Kaufen und Finanzieren» (2. LJ, Lernziele G8–G12; G1–G7 bereits geprüft, daher nicht enthalten)
  sowie «08 Steuern und Solidarität» (3. LJ, Lernziele G1–G11).
- Inhalte von «Kaufen und Finanzieren» stammen aus den Lerntexten der Lehrperson (G8–G12);
  Aufgaben nur auf diese Texte stützen, keine zusätzlichen Rechtsdetails erfinden.

### Neues Thema anlegen

1. `lernstudio/lehrjahr-1/geld-und-wirtschaft/` als Vorlage in
   `lernstudio/lehrjahr-N/<thema-slug>/` kopieren.
2. Oben im Skript anpassen: `THEMA`, `FREIGEGEBEN`, `KATALOG`, Aufgaben in `MODULES`,
   Kopfzeile in `head()` (Lehrjahr-Tag und Rücklinktext).
3. **`STORE` ändern** auf `"abu-lernstudio:<lehrjahr>-<thema>:"`, z. B.
   `"abu-lernstudio:lj2-recht:"`. Sonst überschreiben sich die Lernstände der Themen.
4. Thema in `lernstudio/katalog.js` eintragen (`status: "live"`).

### Bestehendes Thema «Geld und Wirtschaft» (1. Lehrjahr)

- Unverändert übernommen. Ergänzt: Rücklink «1. Lehrjahr», Favicon, Titel.
- Lehrpersonen-Einstellungen: `THEMA`, `LEHRERBEREICH`, `FREIGEGEBEN`, `KATALOG`.
- Aufgabentypen: `mc`, `match`, `num`, `sim`, `open`.
- Speicher: Präfix `abu-lernstudio:` (**nie ändern** – bestehende Lernstände).
  Die Startseite hat keine eigene Lernstudio-Karte mehr (sie führte nur ins 1. Lehrjahr);
  Zugang über den Knopf «Lernstudio öffnen» → `lernstudio/`.
- Alte Links auf `/#lehrperson` leitet die Startseite hierher weiter.
- Die App hat noch eigene CSS-Variablen und eine eingebettete Schrift.
  Geplant: Umstellung auf `tokens.css` (gleiche Werte, kein optischer Bruch).

## 7a. Fakt oder Fake pflegen

- Jede Woche wird automatisch der neueste freigeschaltete Eintrag zum «Fall der Woche»
  (lokales Gerätedatum ≥ `sichtbar_ab`). Am Code muss dafür nichts geändert werden.
- **Neue Einträge:** ans Array in `fakt-oder-fake/fakt-oder-fake.json` anhängen,
  `sichtbar_ab` auf einen Montag setzen, Prüfskript ausführen, Prüfprotokoll in
  `docs/rechtspruefung/` ablegen (z. B. `fakt-oder-fake-2027-02.md`).
- Prüfskript (Windows, ohne Installation):
  `powershell -ExecutionPolicy Bypass -File tools/pruefe-fakt-oder-fake.ps1`
- Pflichtfelder: `id, thema, aussage, antwort, denkfalle, hinweis, erklaerung, quelle,
  quelle_2, stand, geprueft_am, sichtbar_ab` (`quelle_2` darf leer sein);
  `antwort` = `fakt` | `fake` | `teilweise`. Einträge mit Fehlern überspringt die Seite
  (Meldung in der Konsole).
- Vorschau eines künftigen Datums: `fakt-oder-fake/?datum=2027-01-11`.
- Rechtsaussagen wie überall am Fedlex-Text prüfen (Abschnitt 2a).
- Speicher: `abu-fakt-oder-fake:fortschritt` – nur id, Wahl, richtig/falsch,
  Selbsteinschätzung, Datum. Die Begründung (Freitext) wird nie gespeichert.

## 7b. Begriffe & Karteikarten pflegen

- Das Modul sichert Fachbegriffe (Glossar + Karteikarten mit drei Fächern). Es doppelt keine
  Lernstudio-Aufgaben; neue Themen brauchen **keine Codeänderung**.
- **Neues Thema:** `begriffe/daten/<thema-slug>.json` anlegen (Aufbau wie
  `geld-und-wirtschaft.json`: `thema`, `slug`, `stand`, `lernziele[]` mit `id`, `titel`, `begriffe[]`),
  in `begriffe/daten/index.json` eintragen (`slug`, `thema`, `datei`), Prüfskript ausführen:
  `powershell -ExecutionPolicy Bypass -File tools/pruefe-begriffe.ps1`
- Pflichtfelder je Begriff: `id` (eindeutig über alle Themen, z. B. `g01-nettolohn`), `begriff`,
  `erklaerung`, `beispiel`, `situation`, `abgrenzung`, `verwandt` (Liste von IDs). Mindestens
  4 Begriffe pro Thema (sonst funktioniert Kartentyp B nicht).
- Regeln für die Felder:
  - `erklaerung`: 1–3 Sätze in Alltagssprache, ohne unerklärte Fremdwörter.
  - `beispiel`: konkret aus dem Alltag von Lernenden (Lehre, Handy, Ausgang, erster Lohn).
  - `situation`: kurze Szene in der Sie-Form, endet mit einer Frage, enthält den gesuchten Begriff **nicht**.
  - `abgrenzung`: grenzt vom häufigsten Verwechslungsbegriff ab.
  - `verwandt`: 1–3 IDs von oft verwechselten oder eng verbundenen Begriffen (dienen auch als Ablenker).
  - Rechtliche oder aktuelle Angaben (Beträge, Prozentsätze) nur nach Prüfung an Schweizer Quellen
    (Recht: Fedlex, Abschnitt 2a); im Zweifel weglassen, damit Begriffe lange gültig bleiben.
- Deep-Links: `begriffe/?thema=<slug>`, `…&lernziel=G01` (öffnet die Karteikarten für G01),
  `begriffe/?id=<begriff-id>` (öffnet den Begriff im Glossar), Test der Fälligkeit mit `&datum=JJJJ-MM-TT`.
- Lernstudio-Verknüpfung: In einer Themen-App pro Lernziel einen Link
  `…/begriffe/?thema=<slug>&lernziel=<ID>` ergänzen (Beispiel: `BEGRIFFE_LINK` in «Geld und Wirtschaft»).
- Speicher: `abu-begriffe:<slug>` – pro Begriff nur `fach`, `zuletzt`, `richtig`, `falsch`, `aGesehen`.

## 8. Prüfliste vor jeder Veröffentlichung

- [ ] Lokal mit einem statischen Server getestet (z. B. `npx serve` oder `python -m http.server`).
- [ ] Startseite und alle Module bei 375 px, 768 px und ≥ 1280 px geprüft.
- [ ] Kein horizontales Scrollen, keine Konsolenfehler.
- [ ] Lernstudio: Pseudonym, Aufgabe lösen, Rückkehr, Fortschritt bleibt erhalten.
- [ ] Texte: Sie-Form, Schweizer Schreibweise, keine personenbezogenen Daten.
- [ ] Keine externen Ressourcen eingebunden.
- [ ] **Veröffentlichung auf `main` (GitHub Pages) nur nach Freigabe durch die Lehrperson.**

## 9. Arbeitsweise für Agenten

- Kleine, nachvollziehbare Änderungen; bestehende Aufgabeninhalte nicht ohne Auftrag umformulieren.
- Neue Arbeit auf einem eigenen Branch, nie direkt auf `main` pushen.
- Bei Unklarheit über Didaktik oder Inhalte nachfragen statt raten.
