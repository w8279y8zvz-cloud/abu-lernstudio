<#
  Prüfskript für fakt-oder-fake/fakt-oder-fake.json (ohne Abhängigkeiten).
  Läuft mit Windows PowerShell 5.1 und PowerShell 7 (auch macOS/Linux).

  Aufruf aus dem Repo-Ordner:
    powershell -ExecutionPolicy Bypass -File tools/pruefe-fakt-oder-fake.ps1
  oder mit anderer Datei:
    powershell -ExecutionPolicy Bypass -File tools/pruefe-fakt-oder-fake.ps1 -Pfad pfad/zur/datei.json

  Ergebnis: Exit-Code 0 = in Ordnung (Warnungen möglich), 1 = Fehler gefunden.
#>
param(
  [string]$Pfad = (Join-Path $PSScriptRoot "..\fakt-oder-fake\fakt-oder-fake.json")
)

$fehler = New-Object System.Collections.Generic.List[string]
$warnungen = New-Object System.Collections.Generic.List[string]
$pflicht = @("id", "thema", "aussage", "antwort", "denkfalle", "hinweis", "erklaerung",
             "quelle", "quelle_2", "stand", "geprueft_am", "sichtbar_ab")
$antworten = @("fakt", "fake", "teilweise")

function Test-Datum([string]$wert, [string]$format) {
  $d = [datetime]::MinValue
  return [datetime]::TryParseExact($wert, $format, [Globalization.CultureInfo]::InvariantCulture,
    [Globalization.DateTimeStyles]::None, [ref]$d)
}

if (-not (Test-Path -LiteralPath $Pfad)) {
  Write-Host "FEHLER: Datei nicht gefunden: $Pfad" -ForegroundColor Red
  exit 1
}

$text = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $Pfad), [Text.Encoding]::UTF8)
try {
  $daten = $text | ConvertFrom-Json -ErrorAction Stop
} catch {
  Write-Host "FEHLER: Kein gültiges JSON: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

if (-not $text.TrimStart().StartsWith("[")) {
  Write-Host "FEHLER: Die Datei muss ein Array sein ( [ ... ] )." -ForegroundColor Red
  exit 1
}

$eintraege = @($daten)
$ids = @{}
$termine = @{}
$nr = 0

foreach ($e in $eintraege) {
  $nr++
  $name = if ($e.id) { $e.id } else { "Eintrag $nr" }
  $felder = @($e.PSObject.Properties.Name)

  foreach ($f in $pflicht) {
    if ($felder -notcontains $f) {
      $fehler.Add("${name}: Pflichtfeld «$f» fehlt.")
      continue
    }
    $wert = $e.$f
    if ($null -eq $wert -or ($wert -isnot [string])) {
      $fehler.Add("${name}: Feld «$f» muss Text sein.")
      continue
    }
    if ($f -ne "quelle_2" -and $wert.Trim() -eq "") {
      $fehler.Add("${name}: Feld «$f» ist leer.")
    }
  }

  if ($e.antwort -and ($antworten -cnotcontains $e.antwort)) {
    $fehler.Add("${name}: «antwort» ist «$($e.antwort)», erlaubt sind fakt, fake, teilweise.")
  }

  foreach ($f in @("geprueft_am", "sichtbar_ab")) {
    $w = [string]$e.$f
    if ($w -and -not ($w -match '^\d{4}-\d{2}-\d{2}$' -and (Test-Datum $w "yyyy-MM-dd"))) {
      $fehler.Add("${name}: «$f» = «$w» ist kein gültiges Datum JJJJ-MM-TT.")
    }
  }
  $s = [string]$e.stand
  if ($s -and -not ($s -match '^\d{4}-\d{2}$' -and (Test-Datum $s "yyyy-MM"))) {
    $fehler.Add("${name}: «stand» = «$s» hat nicht das Format JJJJ-MM.")
  }

  foreach ($f in @("quelle", "quelle_2")) {
    $q = [string]$e.$f
    if ($q -and -not $q.StartsWith("https://")) {
      $fehler.Add("${name}: «$f» beginnt nicht mit https://")
    }
  }

  if ($e.id) {
    if ($ids.ContainsKey($e.id)) { $fehler.Add("$($e.id): id kommt mehrfach vor.") }
    else { $ids[$e.id] = $true }
  }

  $ab = [string]$e.sichtbar_ab
  if ($ab -match '^\d{4}-\d{2}-\d{2}$' -and (Test-Datum $ab "yyyy-MM-dd")) {
    if ($termine.ContainsKey($ab)) { $termine[$ab] += @($name) } else { $termine[$ab] = @($name) }
    $tag = [datetime]::ParseExact($ab, "yyyy-MM-dd", [Globalization.CultureInfo]::InvariantCulture)
    if ($tag.DayOfWeek -ne [DayOfWeek]::Monday) {
      $warnungen.Add("${name}: «sichtbar_ab» $ab ist kein Montag.")
    }
  }
}

foreach ($k in $termine.Keys) {
  if ($termine[$k].Count -gt 1) {
    $warnungen.Add("Gleiches «sichtbar_ab» $k bei: $($termine[$k] -join ', ')")
  }
}

Write-Host "Geprüft: $($eintraege.Count) Einträge in $Pfad"
foreach ($w in $warnungen) { Write-Host "WARNUNG: $w" -ForegroundColor Yellow }
foreach ($f in $fehler) { Write-Host "FEHLER: $f" -ForegroundColor Red }

if ($fehler.Count -gt 0) {
  Write-Host "$($fehler.Count) Fehler gefunden." -ForegroundColor Red
  exit 1
}
Write-Host "In Ordnung." -ForegroundColor Green
exit 0
