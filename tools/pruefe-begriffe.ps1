<#
  Prüfskript für begriffe/daten/ (ohne Abhängigkeiten).
  Läuft mit Windows PowerShell 5.1 und PowerShell 7 (auch macOS/Linux).

  Aufruf aus dem Repo-Ordner:
    powershell -ExecutionPolicy Bypass -File tools/pruefe-begriffe.ps1

  Prüft alle Themen aus begriffe/daten/index.json.
  Exit-Code 0 = in Ordnung (Warnungen möglich), 1 = Fehler gefunden.
#>
param(
  [string]$Ordner = (Join-Path $PSScriptRoot "..\begriffe\daten")
)

$fehler = New-Object System.Collections.Generic.List[string]
$warnungen = New-Object System.Collections.Generic.List[string]
$pflicht = @("id", "begriff", "erklaerung", "beispiel", "situation", "abgrenzung")

function Read-Json([string]$pfad) {
  $text = [IO.File]::ReadAllText($pfad, [Text.Encoding]::UTF8)
  return ($text | ConvertFrom-Json -ErrorAction Stop)
}
function Test-Text($wert) { return ($wert -is [string]) -and ($wert.Trim() -ne "") }

$indexPfad = Join-Path $Ordner "index.json"
if (-not (Test-Path -LiteralPath $indexPfad)) {
  Write-Host "FEHLER: index.json nicht gefunden: $indexPfad" -ForegroundColor Red
  exit 1
}
try { $index = @(Read-Json $indexPfad) } catch {
  Write-Host "FEHLER: index.json ist kein gültiges JSON: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

$alle = @{}        # id -> slug
$verweise = @()    # [slug, id, ziel]
$total = 0

foreach ($t in $index) {
  if (-not (Test-Text $t.slug) -or -not (Test-Text $t.thema) -or -not (Test-Text $t.datei)) {
    $fehler.Add("index.json: Eintrag ohne slug, thema oder datei.")
    continue
  }
  $pfad = Join-Path $Ordner $t.datei
  if (-not (Test-Path -LiteralPath $pfad)) { $fehler.Add("$($t.slug): Datei $($t.datei) fehlt."); continue }
  try { $d = Read-Json $pfad } catch {
    $fehler.Add("$($t.datei): kein gültiges JSON: $($_.Exception.Message)")
    continue
  }
  if ($d.slug -ne $t.slug) { $warnungen.Add("$($t.datei): slug «$($d.slug)» weicht von index.json («$($t.slug)») ab.") }
  if (-not (Test-Text $d.thema)) { $fehler.Add("$($t.datei): Feld «thema» fehlt.") }
  $lz = @($d.lernziele)
  if (-not $lz.Count) { $fehler.Add("$($t.datei): keine Lernziele."); continue }

  $anzahl = 0
  foreach ($l in $lz) {
    if (-not (Test-Text $l.id) -or -not (Test-Text $l.titel)) { $fehler.Add("$($t.datei): Lernziel ohne id oder titel.") }
    foreach ($b in @($l.begriffe)) {
      $name = if (Test-Text $b.id) { $b.id } else { "$($l.id): Begriff ohne id" }
      $ok = $true
      foreach ($f in $pflicht) {
        if (-not (Test-Text $b.$f)) { $fehler.Add("${name}: Pflichtfeld «$f» fehlt oder ist leer."); $ok = $false }
      }
      if (@($b.PSObject.Properties.Name) -notcontains "verwandt" -or ($null -ne $b.verwandt -and $b.verwandt -isnot [array] -and $b.verwandt -isnot [string])) {
        $fehler.Add("${name}: Feld «verwandt» fehlt (Liste von IDs, darf leer sein).")
      }
      if (-not (Test-Text $b.id)) { continue }
      if ($alle.ContainsKey($b.id)) { $fehler.Add("$($b.id): id kommt mehrfach vor ($($alle[$b.id]) und $($t.slug)).") }
      else { $alle[$b.id] = $t.slug }
      foreach ($v in @($b.verwandt)) { if ($v) { $verweise += ,@($t.slug, $b.id, [string]$v) } }
      if ($ok) {
        $anzahl++
        $s = $b.situation.ToLowerInvariant()
        $kurz = ($b.begriff -replace '\s*\(.*?\)', '').Trim()
        foreach ($wort in @($b.begriff, $kurz) | Select-Object -Unique) {
          if ($wort -and $s.Contains($wort.ToLowerInvariant())) {
            $warnungen.Add("$($b.id): «situation» enthält den gesuchten Begriff «$wort» – die Lösung wird verraten.")
          }
        }
        $nv = @($b.verwandt).Count
        if ($nv -lt 1 -or $nv -gt 3) { $warnungen.Add("$($b.id): «verwandt» sollte 1–3 IDs enthalten (aktuell $nv).") }
      }
    }
  }
  if ($anzahl -lt 4) { $fehler.Add("$($t.slug): nur $anzahl Begriffe; für Kartentyp B braucht es mindestens 4.") }
  $total += $anzahl
}

foreach ($v in $verweise) {
  $slug, $id, $ziel = $v
  if ($ziel -eq $id) { $warnungen.Add("${id}: verweist in «verwandt» auf sich selbst.") }
  elseif (-not $alle.ContainsKey($ziel)) { $fehler.Add("${id}: «verwandt» zeigt auf unbekannte id «$ziel».") }
  elseif ($alle[$ziel] -ne $slug) { $warnungen.Add("${id}: «verwandt» zeigt auf «$ziel» in einem anderen Thema.") }
}

Write-Host "Geprüft: $($index.Count) Thema/Themen, $total Begriffe in $Ordner"
foreach ($w in $warnungen) { Write-Host "WARNUNG: $w" -ForegroundColor Yellow }
foreach ($f in $fehler) { Write-Host "FEHLER: $f" -ForegroundColor Red }
if ($fehler.Count -gt 0) {
  Write-Host "$($fehler.Count) Fehler gefunden." -ForegroundColor Red
  exit 1
}
Write-Host "In Ordnung." -ForegroundColor Green
exit 0
