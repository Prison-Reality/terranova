# Goldberg-Prototyp – Architektur

Stand 06.12.2026. Browser-Prototyp (three.js r128 von cdnjs), ohne Build-Schritt. `index.html` enthält nur Seitengerüst, CSS und die Bedien-Elemente. Der Code liegt in `js/` und wird als **klassische Skripte in fester Reihenfolge** geladen. Alle Dateien teilen sich einen globalen Gültigkeitsbereich: Was eine Datei oben auf oberster Ebene definiert, sehen alle späteren Dateien.

**Regel:** Eine Datei darf beim Laden (oberste Ebene) nur Dinge aus *früheren* Dateien aufrufen. Funktionen aus späteren Dateien darf sie nur *innerhalb* von Funktionen benutzen, die erst zur Laufzeit laufen. Der Start (`build(); loop();`) steht deshalb ganz am Ende in `12-…`.

## Module

| Datei | Inhalt | Wichtige Namen |
|---|---|---|
| `01-welt.js` | Goldberg-Polyeder (Dual des geodätischen Ikosaeders), Rauschen, Kontinentalplatten, Klima → 20 Biome, Startwert (`?seed=`) | `faces`, `BIOMES`, `seed`, `N` |
| `02-darstellung.js` | three.js-Szene, Planetenmesh, Terrain-Shader je Biom, Sonnen-Shadowmap, LOD-Kacheln, Facettenbeschriftung | `scene`, `camera`, `planet`, `sample(fid,d)`, `scaleOf`, `SHU`, `tMatS` |
| `03-flora-wolken.js` | Gras und Bäume (instanziert, nur nah), Kronendach, Wolkendecke | `grassMat`, `treeGeo`, `trees` |
| `04-startgebiet-fauna.js` | Startgebiet (Tümpel, Bach, Bäume, Steine, Blumen), Fauna, Hilfen `partsGeo`, `placeAnimal`, `offsetDir`, `walkable` | `startFx`, `startProps`, `fauna`, `animMat` |
| `05-siedler.js` | Siedlerfiguren und Lager, `settlerTick` (Tagesuhr, Bewegung, Gang, Posen, Nebel aufdecken), Erkunden am Nebelrand | `settlers` (= `S`), `makeSettlers`, `frontier` |
| `06-aktionen-beduerfnisse.js` | Aktionssystem (Daten + Phasen-Automat), Nahrung, Bedürfnisse, Gesundheit, Auswahl nach Dringlichkeit | `ACTIONS`, `jobStart/jobTick/jobEnd`, `chooseAction`, `FOOD`, `needTick` |
| `07-ton.js` | Web Audio: Busse, Synthese-Bausteine, Einzelklänge `SFX`, Biom-Ambiente, CC0-Aufnahmen aus `sounds/` | `AU`, `SFX`, `auSfx(k,d)` |
| `08-klappbuch.js` | Befehle: Siedler antippen → WER / TUT / WAS-WO; Ausführung | `TUT`, `KB`, `kbRender`, `kbGive`, `orderStep`, `orderTap`, `IC` (Symbole) |
| `09-kombinieren.js` | Rohstoffe, freies Kombinieren, Rezepte, Hinweise bis zur Erkenntnis, Werkzeuge in der Hand | `ITEM`, `REZ`, `HINT`, `mixStart`, `invN/invAdd` |
| `10-antippen-entdecken.js` | Antippen von Dingen (Name, Info, Etiketten), Entdeckungen mit Meldung | `objFind`, `TAG`, `discover`, `DISC` |
| `11-nacht-tag.js` | Nacht (Wache, Schlafplätze, Wölfe, Zweisamkeit, Nachwuchs), Sonnenstand, Nachtdunkel | `nightTick`, `trystTick`, `dayTick` |
| `12-nebel-steuerung-start.js` | Fog of War, Zoomgrenzen, Schatten-Pass, Gesten, UI, Hauptschleife, `window.__gb` für Tests | `fmPaint/fmAt`, `zoomTo`, `loop`, `build` |
| `13-wissen.js` | Wissensbuch am Feuer (Lagerfeuer antippen): Einträge aus dem Spielzustand, 8 Wissensgebiete mit Epochennamen, Gewissheit als Symbol + Wort | `learn`, `wbEntries`, `wbToggle` |
| `14-spielstand.js` | Spielstand: automatisch sichern (localStorage + Artifact-Datenbank `data/users/<id>/spielstand`), beim Start fortsetzen, Format `SAVE_V`, Kopieren/Einfügen, Neue Welt; `?neu` startet frisch | `saveGather`, `saveApply`, `saveNow`, `newWorld` |
| `15-jagd.js` | Jagd: geduckt pirschen, Wurf oder Stich aus dem Versteck (Übung `o.sk`), Großwild mit Faustkeil zerlegen, Teile in Gängen ans Feuer tragen | `huntStart`, `huntTick`, `huntPrey`, `huntPose` |
| `16-hilfe.js` | Verletzte (`o.down`) zu zweit ans Feuer tragen (Auftrag oder von selbst), Meldung antippen = Kamera springt hin | `downNow`, `rescueOrder`, `rescueTick`, `evtGo` |

## Kernsysteme

**Spieluhr.** `S.clock` in Spielsekunden, `DAY` = 360. `tod` (0..1) = Tageszeit. Abend ab 0,66, Nacht ab 0,75. Die Nacht läuft `NIGHT_FF`-mal schneller.

**Aktionen** (`ACTIONS`, Entwurf `docs/aktionssystem-entwurf-v01.md`). Eine Aktion ist ein Datensatz mit `ziel`, `nimm`, `hat`, `wirkung`, `takt`, `kap`, `haltung`, `ton`, optional `lager`/`ablage` (wohin geliefert wird), `direkt` (Wirkung sofort ohne Tragen) und `tmul` (Takt-Faktor, z. B. durch Werkzeug). Alle Aktionen durchlaufen denselben Automaten: suchen → gehen → arbeiten → tragen → abliefern. Eine neue Aktion braucht also nur einen neuen Eintrag.

**Bedürfnisse** (`needTick`). Jeder Siedler hat die Werte `hun, dur, mud, kalt, angst, allein, nahe, krank` mit 0 = erfüllt und 100 = kritisch. Sie bremsen über `hunF`, erscheinen als Text (`hunTxt`) und ab 85 als Form-Symbol über dem Kopf (`NEED_SYM`).

**Auswahl** (`chooseAction`). Wer frei ist, bewertet alle Möglichkeiten mit einem Wert von 0 bis 1 und nimmt die höchste. Weitere Möglichkeiten hängen sich über `craftChoices` an. Erkunden ist der Rest.

**Wissen** (Entwurf `docs/wissenssystem-entwurf-v01.md`). Hinweise (`hint(key,v,o)`) sammeln sich bis zu einer leicht zufälligen Schwelle. Dann probiert ein Siedler die Kombination selbst. Gelingt sie, wird sie Gruppenwissen (`S.rez`), und die Gruppe stellt sie künftig nach Bedarf her. Wissen pro Kopf und die Weitergabe am Feuer stehen noch aus (W1/W2 im Entwurf).

**Nebel** (`fogMask`, 2048² über ±0,2 rad um den Start). Siedler decken ihn mit `fmPaint` auf. Was unter dem Nebel liegt (Fundstellen, Rohstoffe, Totholz, Tiere), bleibt unsichtbar, bis es aufgedeckt ist (`fogVisTick`).

**Darstellungsregel.** Information nie nur über Farbe, sondern immer mit Form, Text oder Bewegung (Christian ist farbenblind). In der Standardansicht gibt es keine dauerhafte Bedienleiste. Meldungen verschwinden von selbst.

## Erweitern

- **Neue Aktion:** Eintrag in `ACTIONS` anlegen, Ton in `SFX` ergänzen, Text in `kbDoing` ergänzen und in `chooseAction` oder `craftChoices` bewerten.
- **Neues Rezept:** In `REZ` (Schlüssel = sortierte Zutaten mit `+`) eintragen, das Ergebnis in `ITEM` ergänzen, optional eine Hinweisquelle in `HINT` und an passender Stelle `hint(...)` aufrufen.
- **Neues Bedürfnis:** Wert in `needInit`/`needTick` anlegen, Eintrag in `NEEDS`, ein Symbol in `NEED_SYM` und eine Bewertung in `chooseAction`.

## Tests

`tests/` enthält Playwright-Skripte. Chromium läuft headless, der Code wird ohne Echtzeit schrittweise über `__gb.stick(dt,t)` simuliert:

- `node tests/sim-tage.js [Tage] [Welt]` simuliert N Spieltage und gibt Bedürfnis-Mittelwerte, Vorrat, Meldungen und JavaScript-Fehler aus (Exit-Code 1 bei Fehlern).
- `node tests/screenshot.js [Welt]` speichert ein Bild vom Lager nach `tests/out/`.

Öffnet man die Datei direkt von der Festplatte (`file://`), lädt der Browser die Aufnahmen in `sounds/` nicht. Dann bleibt es bei synthetischem Ton.

## Ergänzungen (06.12. abends)
- Werkzeuge werden sichtbar aus der Ablage geholt (Job-Phase `holen`, `TOOLFOR`, `o.tool`), abends am Feuer zurückgelegt; Tempo-Boni hängen am getragenen Werkzeug.
- Haltbarkeit über `shelf(k)` (nicht direkt `SHELF`), Fliegen in `fliesTick`, Fackel `o.torch` im Halbdunkel, Nachzügler nachts ohne Licht: Wolfsgefahr.
- Schlafplätze (`bedsPlan`) mit Abstand, nie auf Stapel/Vorrat/Ablage/Steinen. Schwangerschaft `o.due/o.dueS` mit wachsendem Bauch.
- Klappbuch mit Reitern (Aktionen · Fähigkeiten & Bedürfnisse · Aufträge), Wissen am Feuer mit Reitern je Wissensgebiet.
- Echte CC0-Aufnahmen in `sounds/` (Quellen in `sounds/QUELLEN.md`), abgespielt mit `auShot`.
