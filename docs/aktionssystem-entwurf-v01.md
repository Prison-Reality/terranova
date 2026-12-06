# Terranova – Aktionssystem der Siedler (Entwurf v0.2)

> Stand: 06.12.2026 · Status: **v0.2, Entscheidungen aus Kap. 15 getroffen, S1 umgesetzt** · Gilt zuerst für den Browser-Prototyp `prototypen/goldberg/index.html`, ist aber so geschnitten, dass er später nach Unity (C#) übertragbar ist.
>
> Bezüge: Klappbuch und Auftrags-Grammatik (`docs/deep-epoch-i1-answers.md`, Frage 12; `docs/deep-epoch-i1-design-v02.md`, Kap. 3, 7.3, 13), Gesten-Lexikon v0.4 (`docs/terranova-gesture-lexicon-v04.md`), Sound-Produktionsliste (`docs/terranova-sound-library-productionlist.md`).

---

## 0. Kurzfassung

Jede Tätigkeit eines Siedlers ist eine **Aktion**, beschrieben durch **dieselbe Datenstruktur**: Ziel finden, hingehen, arbeiten, etwas aufnehmen, tragen, abliefern, Wirkung. Jede Phase hat eine **Animation**, einen **Ton** und ein **sichtbares Zeichen, das nicht von Farbe abhängt**. Was ein Siedler gerade tut, entscheidet ein **Prioritäten-Auswähler** aus Bedürfnissen (Durst, Hunger, Wärme), Spieler-Aufträgen (Klappbuch WER/TUT/WAS-WO) und dem Bedarf der Gruppe (z. B. Holz fürs Feuer).

Neue Aktionen entstehen dann nicht durch neuen Ablauf-Code, sondern durch einen neuen **Eintrag** in der Aktionstabelle. Ausnahmen gibt es nur bei Animationen und Tönen, die neu sind.

Reihenfolge der Ausprägung: **Feuerholz sammeln → Beeren sammeln → Wasser holen** (davor Trinken als Bedürfnis-Aktion).

---

## 1. Leitlinien

1. **Abstrakt zuerst, dann füllen.** Der Ablauf (Zustandsautomat, Auswahl, Abbruch, Ton-Hooks) wird einmal gebaut. Konkrete Aktionen sind Daten.
2. **Ton ist Pflichtbestandteil.** Eine Aktion gilt erst als fertig, wenn jede ihrer Phasen einen Ton-Hook hat. Er kann bewusst stumm sein, das wird dann aber ausdrücklich vermerkt.
3. **Nie nur Farbe.** Status, Last, Fortschritt und Gültigkeit werden über Form, Symbol, Text, Zahl oder Bewegung gezeigt. Farbe darf zusätzlich verstärken.
4. **Nie nur Ton.** Umgekehrt gilt das Gleiche: Alles, was man hört, sieht man auch. Ton gibt Stimmung und Ortung, er ist nie der einzige Informationsträger.
5. **Sichtbare Wirtschaft.** Güter werden körperlich getragen (laut GDD). Was gesammelt wird, sieht man in der Hand, auf der Schulter und auf dem Stapel am Feuer.
6. **Kleine Schritte.** Jede Ausprägung ist ein eigener PR mit Vorher/Nachher-Screenshots, wie bei den Biomen.

---

## 2. Hintergrund: Wie verbrachten Jäger und Sammler ihren Tag?

Ethnografische Studien heutiger Wildbeuter (u. a. !Kung, Hadza) kommen auf grob **4 bis 6 Stunden am Tag für Nahrungsbeschaffung**, wobei Sammeln den größten Teil ausmacht und Jagd seltener, aber ergiebiger ist. Dazu kommen kleinere Posten: **Feuerholz, Wasser, Steinwerkzeuge herstellen, Felle bearbeiten**. Der Rest ist Ruhe, Gespräch, Kinderbetreuung und Wanderung.

Für das Spiel nutzen wir das als **Balance-Ziel**, nicht als starre Regel:

| Posten | Anteil an der hellen Tageszeit (Zielwert) | Im Prototyp (Tag = 6 min, hell ≈ 240 s) |
|---|---|---|
| Nahrung (Sammeln, später Jagd) | ca. 30 % | ca. 80 s je Siedler |
| Feuerholz | ca. 8 % | ca. 20 s |
| Wasser (Trinken, später Holen) | ca. 5 % | ca. 13 s |
| Werkzeug, Felle (später) | ca. 10 % | ca. 25 s |
| Erkunden, Ruhe, Freizeit | Rest | Rest |

Umrechnung (entschieden 06.12.): Ein Spieltag dauert **6 Minuten** (360 s) und entspricht 24 Spielstunden, also **1 Spielstunde = 15 s**. Die Nacht ist ein Viertel des Spieltags und läuft **3× schneller** (kurze Nächte, rund 30 s echte Zeit). Ein ganzer Tag-Nacht-Zyklus dauert damit etwa 5 Minuten. Die Werte werden nach dem ersten Durchlauf justiert. Zielbild: Ein Siedler ohne Auftrag verbringt ungefähr so seinen Tag, und das sieht und hört man.

---

## 3. Begriffe und Schichten

```
 Bedürfnis        Auftrag (Klappbuch)        Gruppenbedarf
 (Durst, Hunger,  WER + TUT + WAS/WO          (Holzstapel leer,
  Wärme, Ruhe)                                 Vorrat knapp)
      \                 |                        /
       \                |                       /
        ---------> AUSWÄHLER (Prioritäten) <----
                         |
                         v
                 AKTION (Definition, Daten)
                 z. B. "Feuerholz sammeln"
                         |
                         v
                 AUSFÜHRUNG (Job, je Siedler)
                 Zustand, Ziel, Last, Fortschritt
                         |
                         v
                 PHASEN (Zustandsautomat)
                 suchen → gehen → arbeiten → aufnehmen
                 → tragen → abliefern → fertig
                         |
        +----------------+----------------+
        v                v                v
   Animation        Ton-Hooks        Sichtzeichen
   (Gelenke)        (Web Audio)      (Symbol, Text)
```

- **Aktion**: unveränderliche Beschreibung, eine pro Tätigkeit.
- **Job**: eine laufende Ausführung einer Aktion durch genau einen Siedler.
- **Phase**: ein Abschnitt des Jobs mit eigener Animation, eigenem Ton und eigenen Abbruchregeln.
- **Auftrag**: was der Spieler im Klappbuch zusammenbaut. Ein Auftrag erzeugt Jobs, er ist selbst kein Job.

---

## 4. Die Aktionsdefinition

Jede Aktion ist ein Datensatz mit denselben Feldern. Hier als Pseudostruktur, nicht als fertiger Code:

```
Aktion {
  id            "feuerholz_sammeln"
  verb          "Sammeln"            // Klappbuch-Spalte TUT
  objekt        "Feuerholz"          // Klappbuch-Spalte WAS
  ortFilter     ["hier", "am Bach", "am Waldrand", ...]   // Spalte WO
  symbol        Holzbündel-Piktogramm (Form, nicht Farbe)
  satz          "{wer} sammelt Feuerholz {wo}"   // Ergebnis-Zeile im Klappbuch

  voraussetzung { wissen: [], werkzeug: null, behaelter: null }

  zielSuche {
    quelle      "baum.totholz > 0"   // welche Weltobjekte infrage kommen
    nurErkundet true                  // nie in den Nebel
    bewertung   Entfernung, Menge, Gefahr (Tiere), Reservierung
    reservieren true                  // zwei Siedler nie am selben Ziel
  }

  phasen [ gehen, arbeiten, aufnehmen, tragen, abliefern ]  // siehe Kap. 5

  arbeit {
    takt        1.2 s                // ein Arbeitsschritt (Ast aufheben)
    takte       3..5                 // bis die Last voll ist
    erfahrung   verkürzt den Takt bis −30 %
  }

  transport {
    kapazitaet  4 Einheiten
    haltung     "Bündel unter dem Arm"   // bestimmt Arm-Animation
    tempo       0.85                     // Faktor auf Gehtempo mit Last
  }

  wirkung {
    lager       +4 Holz am Feuer
    welt        baum.totholz −1, regeneriert 1 pro Spieltag
    beduerfnis  keine
    entdeckung  kleine Chance auf "Hartholz/Weichholz unterscheiden"
  }

  abbruch       [ nacht, beduerfnisKritisch, zielWeg, gefahr, neuerAuftrag, verbot ]
  prioritaet    Gruppenbedarf (Stufe 3), als Auftrag Stufe 2

  animation     { gehen: "gang", arbeiten: "buecken_aufheben", tragen: "gang_last_arm", abliefern: "abwerfen" }
  ton           { siehe Kap. 9: je Phase start / takt / ende / abbruch }
  sichtzeichen  { kopf: Symbol, hand: Lastmodell, lager: Stapel + Zahl }
}
```

**Grundsatz:** Was hier nicht steht, darf der Ablauf-Code nicht stillschweigend annehmen. Neue Felder kommen nur dazu, wenn eine zweite Aktion sie auch braucht.

---

## 5. Phasen: der gemeinsame Zustandsautomat

```
            +-----------+
  Start --> |  SUCHEN   |--kein Ziel--> FEHLGESCHLAGEN (kurz warten, Auswahl neu)
            +-----------+
                  | Ziel gefunden + reserviert
                  v
            +-----------+
            |  GEHEN    |--Weg blockiert > 3 s--> SUCHEN (neues Ziel)
            +-----------+
                  | angekommen
                  v
            +-----------+   Takt für Takt
            | ARBEITEN  |<------------+
            +-----------+             |
                  | Takt fertig       |
                  v                   |
            +-----------+  Last nicht voll und Ziel nicht leer
            | AUFNEHMEN |-------------+
            +-----------+
                  | Last voll oder Ziel leer
                  v
            +-----------+
            |  TRAGEN   |  (Gehen mit Last, langsamer, andere Arme)
            +-----------+
                  | am Lager
                  v
            +-----------+
            | ABLIEFERN |
            +-----------+
                  |
                  v
               FERTIG --> Auswähler fragt: weitermachen (Dauerauftrag) oder etwas anderes?

  Jede Phase kann jederzeit in ABBRECHEN wechseln (Kap. 8).
```

Jede Phase hat vier Einstiegspunkte, die der Ablauf-Code aufruft:

| Hook | Wann | Typische Nutzung |
|---|---|---|
| `beginn` | beim Eintritt | Animation umblenden, Ton starten, Symbol setzen |
| `tick` | jedes Bild | Bewegung, Fortschritt, Abbruchprüfung |
| `takt` | bei jedem Arbeitsschritt | Einzelgeräusch (Knacken, Pflücken), kleine Partikel |
| `ende` | beim Verlassen | Loop-Töne stoppen, Last übergeben |

Varianten werden über **Weglassen** gebildet, nicht über neue Phasen: *Trinken* hat kein TRAGEN und kein ABLIEFERN, die Wirkung trifft den Siedler selbst. *Erkunden* (wie heute im Prototyp) besteht nur aus SUCHEN und GEHEN.

---

## 6. Ziel und Weg

**Zielsuche** nimmt nur Objekte im **erkundeten Gebiet** (Fog-of-War-Maske `fmAt`). Kandidaten werden bewertet nach:

- Entfernung zum Siedler und zum Lager (Hin- und Rückweg),
- verfügbarer Menge,
- Gefahr (Abstand zu Tieren; später Raubtiere),
- Ortsfilter aus dem Auftrag („am Bach“ = Abstand zum Bach unter einer Schwelle),
- Erfahrung des Siedlers mit diesem Ort (später).

Ein gewähltes Ziel wird **reserviert**, bis der Job endet oder abbricht. So stehen nie zwei Siedler am selben Busch.

**Weg:** Der Prototyp hat schon eine brauchbare Fortbewegung (Schritt in Blickrichtung mit Ausweichwinkeln, `walkable` meidet Wasser und steile Hänge, Sprung über schmale Bäche). Sie wird unverändert als Phase GEHEN übernommen. Ein echter Wegfinder (A* auf einem Raster um das Lager) kommt erst, wenn Siedler sich sichtbar festlaufen.

**Merken statt suchen:** Gefundene Quellen (Beerenbusch, Totholz-Baum, Wasserstelle) landen in einem kleinen **Ortsgedächtnis** der Gruppe. Das passt zum GDD („Wissen ist Fortschritt“) und spart Rechenzeit.

---

## 7. Transport, Lager und Wirkung

**Last** ist eine Zahl von Einheiten und eine **Haltung**, die die Arm-Animation bestimmt:

| Haltung | Beispiel | Sichtbar als |
|---|---|---|
| Hand | Handvoll Beeren | Faust geschlossen, Arm angewinkelt vor dem Körper |
| Arm | Holzbündel | Bündel (3 bis 5 Stäbe) unter dem Arm, dieser Arm schwingt nicht |
| Schulter | großer Ast, später Wild | Objekt auf der Schulter, Oberkörper leicht geneigt |
| Behälter | Wasserbeutel, Korb | Objekt hängt an der Hand oder auf dem Rücken |

Mit Last geht der Siedler langsamer (Faktor aus der Aktion) und neigt sich je nach Haltung.

**Lager:** In I.1 ist das Lager einfach der Platz am Feuer. Jede Ware hat dort einen **eigenen Stapel mit eigener Form** (Holzstapel, Beerenhaufen auf einem Blatt, Wasserbeutel). Der Stapel wächst sichtbar in Stufen. Antippen zeigt Name und Zahl als Text.

**Wirkung** gibt es in drei Arten:

1. **Lager** ändert sich (Holz +4).
2. **Welt** ändert sich (Busch hat weniger Beeren, Totholz unter dem Baum nimmt ab). Das muss man sehen: Der Busch verliert seine Beeren-Punkte, unter dem Baum liegen weniger Äste. Die Welt **regeneriert** langsam.
3. **Siedler** ändert sich (Durst sinkt, Erfahrung steigt).

**Verbrauch** schließt den Kreis: Das Feuer verbrennt Holz (tagsüber 1 Einheit je Spielstunde, nachts 2). Hat es kein Holz mehr, wird es sichtbar kleiner (weniger, niedrigere Flammen) und hörbar leiser. Ohne Feuer frieren die Siedler nachts (Bedürfnis Wärme). So entsteht der Bedarf, der die Holz-Aktion auslöst, ohne dass der Spieler etwas tun muss.

---

## 8. Dauer und Abbruch

**Dauer** ergibt sich aus Weg plus Takte plus Rückweg. Feste Dauern gibt es nur für Takte. Erfahrung verkürzt Takte, Erschöpfung (Hunger) verlängert sie (GDD: Hungrig −20 %, Erschöpft −50 %).

**Abbruchgründe** und was dann passiert:

| Grund | Verhalten | Last | Ton |
|---|---|---|---|
| Abend/Nacht | Job endet geordnet: Wer schon Last hat, liefert sie am Feuer ab (liegt ohnehin am Weg) | wird abgeliefert | kein eigener |
| Bedürfnis kritisch (Durst) | Job pausiert, Bedürfnis-Aktion läuft, danach weiter, falls das Ziel noch frei ist | wird behalten | kurzer Atem-/Seufzlaut (optional) |
| Ziel weg (Busch leer, anderer war schneller) | zurück zu SUCHEN | bleibt | keiner |
| Gefahr (Tier nah, später Raubtier) | Flucht Richtung Feuer | wird **fallen gelassen**, liegt sichtbar am Boden und kann aufgehoben werden | Fallgeräusch |
| neuer Auftrag vom Spieler | Job endet, neuer beginnt | wird zuerst abgeliefert, wenn das Lager auf dem Weg liegt, sonst behalten | keiner |
| Verbot („Alle sammeln NICHT“) | sofortiger Abbruch | wird behalten und beim nächsten Lagerbesuch abgegeben | keiner |

Reservierungen werden bei jedem Abbruch freigegeben. Loop-Töne werden immer im `ende`-Hook beendet, damit nichts „hängen bleibt“.

---

## 9. Prioritäten und Bedürfnisse

### 9.1 Stufen

Entspricht GDD Kap. 13.1 („Bedürfnisse überstimmen Aufträge“):

| Stufe | Quelle | Beispiele | Vom Spieler überstimmbar? |
|---|---|---|---|
| 0 | Lebensgefahr | Flucht vor Raubtier | nein |
| 1 | Bedürfnis kritisch | Durst über 80, Hunger über 85, Kälte nachts ohne Feuer | nein |
| 2 | Spieler-Auftrag | „Kael sammelt Feuerholz am Waldrand“ | ja (neuer Auftrag, Verbot) |
| 3 | Gruppenbedarf | Holzstapel reicht nicht für die Nacht, Beerenvorrat leer | ja |
| 4 | Bedürfnis normal | Durst über 50: beim nächsten Halt trinken | ja |
| 5 | Freizeit | Erkunden (heutiges Verhalten), Ruhe, am Feuer sitzen | ja |

Innerhalb einer Stufe entscheidet ein **Nutzwert** (Dringlichkeit × Nähe × Erfahrung). Damit Siedler nicht hin- und herspringen, gibt es **Hysterese**: Ein laufender Job bekommt einen Bonus, bis er fertig ist.

### 9.2 Bedürfnisse

Werte von 0 (versorgt) bis 100 (kritisch), sie steigen mit der Zeit:

| Bedürfnis | Anstieg | Wird gestillt durch | Schwellen |
|---|---|---|---|
| Durst | ca. 100 in 1 Spieltag | Trinken an Wasser, später aus Behälter | 50 durstig, 80 kritisch |
| Hunger | ca. 100 in 2 Spieltagen | Beeren essen (aus Lager oder direkt am Busch) | 50 hungrig, 85 kritisch |
| Wärme | steigt nur nachts und ohne Feuer | am brennenden Feuer sitzen | 60 friert |
| Ruhe | steigt tagsüber | nachts am Feuer sitzen (heutiges Verhalten) | Nacht erzwingt Ruhe |

Die Werte werden nie nur als Farbe gezeigt: Beim Antippen eines Siedlers erscheinen sie als **Text mit Zahl und Symbol** (Tropfen, Beere, Flamme, Mond). Wird ein Bedürfnis kritisch, erscheint das Symbol über dem Kopf mit **Umriss und langsamem Pulsieren**.

### 9.2a Bedürfnissystem (umgesetzt 06.12.2026)

Christian hat die Grundbedürfnisse festgelegt: **Schlafen, Essen, Trinken, Fortpflanzung, Sicherheit, Wärme, Gemeinschaft** (Notdurft entfällt, Gesundheit vielleicht später). Im Prototyp hat jeder Siedler dafür einen Wert von 0 (erfüllt) bis 100 (kritisch):

| Bedürfnis | Steigt | Wird erfüllt durch | Wirkung ab 50 / 85 |
|---|---|---|---|
| Hunger | ca. 100 in 2 Spieltagen | Abendessen am Feuer, tagsüber Essen am Vorrat | langsamer (-20 % / -50 %) |
| Durst | ca. 85 je Spieltag | Trinken am Tümpel oder Bach (knien, schöpfen) | wie Hunger |
| Müdigkeit | tagsüber, nachts Abbau durch Schlaf | Schlaf, tagsüber kurz Ausruhen (z. B. nach der Wache) | ab 85 langsamer |
| Kälte | nachts fern vom Feuer oder wenn es aus ist | am brennenden Feuer | ab 85 langsamer |
| Angst | Wölfe in der Nacht, allein weit draußen | Nähe zu Feuer und Gruppe | weniger Erkunden, bleibt beim Feuer |
| Einsamkeit | lange ohne andere | Plaudern (hingehen, Gemurmel), Abend am Feuer | sucht Gesellschaft |
| Nähe | langsam (Erwachsene) | Zweisamkeit unter dem Fell | Paar mit größter Sehnsucht zieht sich zurück, nur wenn Hunger, Durst, Kälte und Angst erfüllt sind |

| Gesundheit (krank) | Wunden (Kratzer beim Sammeln, Stürze), Entzündung, Gift (giftige Pilze/Beeren), Verdorbenes | Wunden heilen, Gift baut sich ab; Ausruhen beschleunigt | ab 50 langsamer (-30 %), keine Zweisamkeit ab 40 |

Giftiges lernt die Gruppe beim ersten Vorfall („Wissen ist Fortschritt“): danach lässt sie die Sorte stehen und wirft sie aus dem Vorrat. Giftige Varianten sind an der Form erkennbar (Pilz: hoch, flacher Hut mit Punkten, Ring; Beeren: große Einzelbeeren).

**Ausgewogen statt fester Reihenfolge:** Wer frei ist, bewertet alle Möglichkeiten mit einem Wert von 0 bis 1 (eigene Bedürfnisse nach Dringlichkeit, Gruppenbedarf Feuerholz und Nahrung, Feuer nachlegen) und nimmt die höchste. Erkunden ist der Rest, den Angst kleiner macht. So trinkt, wer durstig ist, und arbeitet für die Gruppe, wer versorgt ist.

**Anzeige:** Namensschild und Klappbuch zeigen die zwei dringendsten Bedürfnisse als Text („durstig, müde“, sonst „zufrieden“). Ab 85 schwebt ein Symbol über dem Kopf, jedes mit eigener Form: Schale (Hunger), Tropfen (Durst), Schlafblasen (Müdigkeit), Eiskreuz (Kälte), Ausrufezeichen (Angst), zwei Köpfe, einer dunkel (Einsamkeit).

### 9.3 Die Nacht

Entschieden 06.12.: Nächte sind kurz, aber nicht leer.

| Element | Regel | Sichtbar und hörbar |
|---|---|---|
| Kurze Nacht | ein Viertel des Spieltags, läuft 3× schneller; später zusätzlich manuell vorspulbar | Sternenhimmel, Mond (mit Tag-Nacht-Licht, eigener Schritt) |
| Feuer hüten | Das Feuer verbrennt nachts 2 Holz je Spielstunde. Ein Siedler hält **Wache** und legt nach. Fehlt Holz, wird das Feuer kleiner und **geht aus**. | Flammenhöhe, Holzstapel, Knistern wird leiser; Lichtkreis schrumpft (mit Tag-Nacht-Licht) |
| Gefahr | **Wölfe** heulen in der Ferne und schleichen sich an. Ein starkes Feuer hält sie am Rand des Lichtkreises. Geht das Feuer aus, kommen sie näher. | Augen am Rand des Lichtkreises (als helle Punktpaare, also Form und Bewegung), Heulen räumlich aus ihrer Richtung |
| Werkstatt am Feuer | Wer wach ist, schlägt Steinwerkzeuge oder flickt Felle (später, mit Entdeckungen) | Klopfen von Stein auf Stein |
| Kuscheln | Wer schläft, rückt eng an andere heran: Paare und Familien liegen beieinander. Das wärmt (Bedürfnis Wärme). | Liegende, eng beieinander liegende Figuren |
| Stimmung | Eule, Grillen, Frösche je nach Biom (Kap. 11.4), Glühwürmchen in warmen Biomen | Ambiente-Ebene Nacht |

### 9.4 Männer, Frauen und Nachwuchs

- Jeder Siedler ist **Mann oder Frau**. Das ist an der Figur erkennbar, **nicht an der Farbe**: Frauen tragen langes Haar mit Zopf über den Rücken und einen Rock bis zum Knie und sind schmaler gebaut, Männer sind breitschultriger, haben kurzes Haar und Bart. Beim Antippen steht es zusätzlich als Text da. (Umgesetzt in S1; Startgruppe: 2 Männer, 3 Frauen.)
- **Nachwuchs** entsteht nur, wenn **ein Mann und eine Frau** nachts beieinander liegen und **alle Bedürfnisse erfüllt** sind: niemand durstig oder hungrig, das Feuer hat die Nacht durchgebrannt (warm), keine Gefahr in der Nacht. Dann gibt es pro Nacht eine kleine Chance.
- Darstellung **abstrakt und familientauglich**: Es gibt keine Szene, nur am Morgen ein **Ereignis** mit Symbol und Text: „Ein Kind wird geboren“ (Name des Kindes, Namen der Eltern). Eine Schwangerschaft wird nicht gezeigt; zwischen Nacht und Geburt liegt eine kurze Wartezeit in Spieltagen.
- Kinder sind kleinere Figuren, folgen tagsüber einem Elternteil, sammeln noch nicht und brauchen Nahrung und Wärme. Nach einigen Spieltagen werden sie erwachsene Siedler. Damit wächst die Gruppe aus eigener Kraft, das ist der Fortschritt der frühen Epoche.

### 9.5 Autonomie

Ohne Auftrag handeln Siedler selbst: Bedürfnisse zuerst, dann Gruppenbedarf, dann Erkunden. Der Spieler greift über das Klappbuch ein. Das ist der Kern des Spielgefühls: **Die Gruppe lebt von allein, der Spieler lenkt.**

---

## 10. Befehle: Klappbuch und Gesten

### 10.1 Abbildung der Grammatik

| Klappbuch-Spalte | Im Aktionssystem |
|---|---|
| **WER** | Auswahl der Siedler: Name, „Alle“, „Nächster Freier“. „Alle“ erzeugt pro Siedler einen Job. |
| **TUT** | `verb` der Aktion. Eine Aktion wird nur angeboten, wenn ihre `voraussetzung` erfüllt ist. Sonst steht sie gesperrt in der Liste, mit Text „Erfordert: …“. |
| **WAS/WO** | `objekt` und `ortFilter` der Aktion. Die Liste wird nach dem gewählten Verb gefiltert. |
| **NICHT** | Verbot: setzt einen Filter, der im Auswähler alle passenden Jobs für die betroffenen Siedler sperrt. |
| Ergebnis-Zeile | aus `satz` der Aktion, z. B. „Kael sammelt Feuerholz am Waldrand“ |

Gültig oder ungültig zeigt die Ergebnis-Zeile nicht nur über Grün oder Orange, sondern mit **Symbol und Text** („✓ möglich“ oder „✗ Erfordert: Behälter“). Der Knopf „Auftrag erteilen“ ist im ungültigen Fall durchgestrichen.

Ein Auftrag ist standardmäßig ein **Dauerauftrag** (wiederholen, bis Nacht oder neuer Auftrag). Einmal-Aufträge kommen später.

### 10.2 Einstieg über Gesten

Laut Gesten-Lexikon ist ein Auftrag ein **Direktbefehl** (kostenlos, reversibel), also kein OK-Dialog außer „Auftrag erteilen“ im Klappbuch selbst.

| Geste | Klappbuch öffnet mit |
|---|---|
| Tap auf Siedler (SEL-01) → Knopf „Auftrag“ | WER = dieser Siedler |
| Tap auf Ressource (Busch, Baum, Wasser) | WAS = diese Ressource |
| Tap auf Boden | WO = hier |
| Knopf „Aufträge“ im HUD | leer |

**Widerspruch, der zu klären ist:** `Claude.md` nennt *Long Press auf Boden* als Einstieg ins Klappbuch, das Gesten-Lexikon belegt Long Press (SEL-03) mit *Info-Panel*. Vorschlag: Long Press bleibt Info, das Klappbuch öffnet über Tap und Panel-Knopf.

### 10.3 Im Goldberg-Prototyp

Zuerst **ohne UI**: Die Siedler wählen ihre Aktionen selbst (Stufen 1, 3, 4, 5). Danach ein schlichtes Klappbuch als HTML-Overlay mit drei Spalten, Mindestgröße der Touch-Ziele 44 px.

---

## 11. Ton

### 11.1 Aufbau im Browser (Web Audio)

```
 Quellen                        Busse                 Ausgang
 ----------------------------   -------------------   --------
 Wind (Synth)          -------> Ambiente  --+
 Bach/Fluss (Synth, räumlich) ->            |
 Feuer (Synth, räumlich) -----> Welt     --+--> Master --> Kompressor --> Lautsprecher
 Schritte, Arbeit (räumlich) ->            |      (Stumm-Schalter)
 Tierlaute (CC0, räumlich) --->            |
 Klappbuch-Klick, Hinweise ---> UI       --+
```

- **Ein AudioContext**, gestartet beim ersten Tippen (Browser erlauben Ton erst nach einer Geste). Auf dem iPad schaltet der Lautlos-Schalter Web-Audio-Ton ab. Das kommt als Hinweis in die README.
- **Räumlich:** Jede Tonquelle hat einen Ort auf dem Planeten. Lautstärke folgt dem Abstand zum Bildmittelpunkt, links/rechts der Lage im Bild (StereoPanner reicht, volles 3D-Panning ist nicht nötig).
- **Zoom bestimmt die Mischung:** ganz nah hört man Schritte und Arbeit, mittel Feuer, Bach und Tiere, weit draußen nur Wind (Höhenwind). In der Planetenansicht bleibt nur ein leises, tiefes Rauschen.
- **Stimmenbudget:** höchstens etwa 12 gleichzeitige Einzelgeräusche, leise und ferne werden zuerst weggelassen.
- **Variation:** Jede Wiedergabe bekommt eine kleine Zufallsabweichung in Tonhöhe (±5 %) und Lautstärke (±2 dB) sowie eine von mehreren Varianten, damit nichts mechanisch klingt.

### 11.2 Synthese oder Aufnahme

| Klang | Quelle | Umsetzung |
|---|---|---|
| Wind | **Synth** | Rauschen durch Tief- und Bandpass, langsame Böen per LFO, Stärke nach Zoomhöhe und Biom (Gebirge, Tundra lauter) |
| Feuer | **Synth** | tiefes Rumpeln (gefiltertes Rauschen) plus zufällige kurze Knister-Impulse, Lautstärke und Knisterdichte nach Feuergröße (Holzvorrat!) |
| Bach, Fluss | **Synth** | Bandpass-Rauschen plus zufällige kurze Sinus-Glissandi („Blubbern“), Lautstärke nach Abstand zum Wasserlauf, nutzt die vorhandene Fließrichtung |
| Ast knacken, Holz abwerfen | **Synth** | kurzer Rauschstoß durch Resonanzfilter, beim Abwerfen tiefer und dumpfer |
| Laub rascheln, Pflücken | **Synth** | kurzes hochpassgefiltertes Rauschen mit schneller Hüllkurve |
| Wasser schöpfen, trinken | **Synth** | wenige Blubber-Glissandi, gedämpft |
| Schritte (Gras, Erde, Stein, Ufer) | **CC0-Aufnahmen** | je Untergrund 4 bis 6 Varianten, ausgelöst exakt beim Fersenauftritt im Gangzyklus (die Gangphase gibt es im Prototyp schon) |
| Tierlaute (Hirsch, Ente, Vögel, Kaninchen-Flucht) | **CC0-Aufnahmen** | selten und unregelmäßig, räumlich am Tier, Flucht löst einen eigenen Laut aus |
| Klappbuch-Einrasten | **Synth** | leises Klicken wie ein Zahlenschloss (aus dem Klappbuch-Konzept) |

**CC0-Quellen:** Freesound (Suche mit Lizenzfilter „Creative Commons 0“) und Kenney-Audio-Pakete (CC0). Jede Datei wird mit Quelle, Autor und Lizenz in `prototypen/goldberg/sounds/QUELLEN.md` eingetragen, auch wenn CC0 keine Nennung verlangt. Dateien als kurze OGG/MP3 im Repo, zusammen unter etwa 2 MB.

Für Unity bleibt die Sound-Produktionsliste gültig. Die Ton-Hooks hier heißen bewusst so wie die Kategorien dort (`RES_*`, `UNIT_*`, `AMB_*`), damit später nur die Quelle getauscht wird.

### 11.3 Ambiente je Biom

Entschieden 06.12. (Christian): Jedes Biom hat eine eigene Ambiente-Ebene. Sie richtet sich nach der **Bildmitte**, mischt die Biome rund um die Bildmitte nach Abstand (weiche Übergänge an Biomgrenzen) und ändert sich zwischen **Tag und Nacht**. Alles synthetisiert.

| Biom | Dauer-Ebenen | Ereignisse tags | Ereignisse nachts |
|---|---|---|---|
| Grasland | Wind, etwas Laub | Vögel | viele Grillen |
| Steppe | kräftiger Wind | wenige Vögel | Grillen |
| Savanne | Wind, Insektensirren | Vögel | Grillen |
| Wüste | trockener Wind | – | wenige Grillen |
| Wald | Blätterrauschen, wenig Wind | viele Vögel | Eule, Grillen |
| Regenwald | dichtes Laub, Insekten | sehr viele Vögel, Frösche | Frösche |
| Taiga | Wind, Nadelrauschen, leises Pfeifen | Vögel | Eule |
| Tundra | starker Wind, Pfeifen | sehr selten Vögel | – |
| Gletscher | Sturm, Pfeifen | – | – |
| Gebirge | starker Wind, Pfeifen | selten Vögel | – |
| Hochplateau | Wind, leises Pfeifen | wenige Vögel | Grillen |
| Vulkanisch | Wind, tiefes Grollen | – | – |
| Karst | Wind, etwas Laub und Wasser | Vögel | Grillen |
| Sumpf/Moor | Insekten, Wasser | Frösche, Vögel | viele Frösche |
| Mangroven | leise Brandung, Insekten | Vögel, Frösche | Frösche |
| Flusstal | fließendes Wasser, Wind | Vögel | Grillen, Frösche |
| Fjord | Wind, Brandung, Pfeifen | Möwen | – |
| Küste | Brandung in Wellen, Wind | Möwen | – |
| Korallenriff | Brandung | Möwen | – |
| Ozean | Wind, tiefes Meeresrauschen | selten Möwen | – |

Dazu: Zoom-Mischung (nah Tiere und Laub, weit draußen nur Höhenwind), Böen, Brandung im Wellentakt von etwa 7,5 s, Bach und Tümpel im Startgebiet mit Blubbern nach Abstand.

### 11.4 Ton-Hooks je Aktion

Jede Aktion füllt diese Tabelle aus. Leere Felder sind nicht erlaubt; stumm wird ausdrücklich als „stumm“ eingetragen.

| Phase | Hook | Pflicht |
|---|---|---|
| GEHEN, TRAGEN | Schritt je Fersenauftritt (Untergrund aus dem Biom), mit Last etwas schwerer | ja |
| ARBEITEN | `takt`: ein Arbeitsgeräusch je Takt | ja |
| AUFNEHMEN | kurzer Aufnahme-Laut | ja (darf leise sein) |
| ABLIEFERN | Ablege-Laut am Lager | ja |
| ABBRECHEN | Fallgeräusch, falls Last fallen gelassen wird | nur bei Fallenlassen |
| Wirkung | Reaktion der Welt (Feuer knistert auf, wenn Holz nachgelegt wird) | wenn sichtbar, dann auch hörbar |

---

## 12. Sichtbarkeit und Barrierefreiheit

| Information | Zeichen (ohne Farbe lesbar) |
|---|---|
| Was tut der Siedler? | Pose und Animation, beim Antippen Text: „Kael – sammelt Feuerholz (3/4)“ |
| Was trägt er? | Lastmodell in Hand, unter dem Arm oder auf der Schulter |
| Fortschritt eines Takts | kleine Strichleiste über dem Kopf (ein Strich je Takt), nur nah sichtbar |
| Kritisches Bedürfnis | Symbol mit Umriss über dem Kopf (Tropfen, Beere, Flamme), pulsiert |
| Vorrat am Feuer | Stapelgröße in Stufen, Antippen zeigt Zahl als Text |
| Ressource erschöpft | Busch ohne Beeren-Punkte, kein Totholz am Baumfuß |
| Auftrag gültig/ungültig | Symbol und Text in der Ergebnis-Zeile, Knopf durchgestrichen |

Der Schalter „Text“ (Biom-Kürzel aus) bleibt davon unberührt. Siedler-Informationen erscheinen beim Antippen immer.

---

## 13. Erste konkrete Aktionen

### 13.1 Feuerholz sammeln (zuerst)

| Feld | Wert |
|---|---|
| Klappbuch | TUT „Sammeln“, WAS „Feuerholz“, WO frei („am Waldrand“, „hier“) |
| Ziel | Bäume und Baumgruppen im erkundeten Gebiet mit Totholz (Startwert 2 bis 4 Einheiten je Baum) |
| Voraussetzung | keine |
| Arbeiten | bücken, Ast aufheben (Takt 1,2 s); jeder 3. Takt bricht einen Ast über dem Knie (Knacken) |
| Last | 4 Einheiten, Haltung „Arm“ (Bündel unter dem linken Arm) |
| Tragen | Tempo ×0,85, Oberkörper leicht zur Lastseite geneigt |
| Abliefern | Bündel auf den Holzstapel neben dem Feuer werfen |
| Wirkung | Lager +4 Holz; Baum −1 Totholz je Ast, +1 je Spieltag; Feuer knistert kurz auf |
| Verbrauch | Feuer: 1 Holz je Spielstunde tags, 2 nachts → ca. 40 Holz je Spieltag, also etwa 10 Gänge für die Gruppe |
| Auslöser ohne Auftrag | Stufe 3, wenn der Stapel am Nachmittag unter dem Nachtbedarf liegt |
| Animation (neu) | Bücken (Hüfte und Knie beugen, Arm greift zum Boden), Aufheben, Bündel-Arm (Arm fest am Körper), Abwurf |
| Ton | Schritte; Rascheln beim Aufheben; Knacken beim Brechen; dumpfes Holz beim Abwerfen; Feuer wird lauter und knistert dichter, sobald Holz nachgelegt ist |
| Sichtbar | Totholz-Äste am Baumfuß (verschwinden beim Sammeln), Bündel im Arm, Holzstapel wächst, Flammenhöhe folgt dem Vorrat |

### 13.2 Beeren sammeln (danach)

| Feld | Wert |
|---|---|
| Klappbuch | TUT „Sammeln“, WAS „Beeren“, WO frei |
| Ziel | Büsche (vorhandene Art 7) mit Beeren; Bestand 6 bis 10 je Busch |
| Arbeiten | am Busch stehen, Hand greift in den Busch (Takt 0,8 s), Busch zittert kurz |
| Last | ohne Korb nur 3 Einheiten (Haltung „Hand“); nach Entdeckung „Flechtwerk“ mit Korb 12 (Haltung „Behälter“) |
| Eigenverbrauch | Ein hungriger Siedler isst einen Teil direkt am Busch (zählt als Bedürfnis-Wirkung) |
| Wirkung | Lager +Beeren; Busch verliert sichtbar Beeren-Punkte, regeneriert über mehrere Spieltage |
| Neu im System | Bedürfnis Hunger, Essen aus dem Lager am Feuer am Abend |
| Ton | Rascheln je Takt, leises Pflücken; Ablegen am Lager weich |
| Später | Giftbeeren und Entdeckung „Essbar oder nicht“ (GDD-Rückschläge) |

### 13.3 Trinken und Wasser holen (danach)

| Feld | Wert |
|---|---|
| Trinken | Bedürfnis-Aktion (Stufe 1 oder 4) ohne TRAGEN und ABLIEFERN: zum nächsten Ufer (Tümpel oder Bach), hinknien, mit den Händen trinken (3 Takte à 1 s), Durst −60 |
| Wasser holen | Erst nach Entdeckung „Behälter“ (GDD-Entscheidung Nr. 1). Dann: Ufer, Behälter füllen (1 Takt, 2 s), tragen (Haltung „Behälter“), Wasserbeutel am Feuer abhängen. Siedler am Feuer trinken daraus, statt zum Wasser zu gehen. |
| Ziel | Uferpunkt, an dem man laut `walkable` stehen kann und direkt daneben Wasser ist; bevorzugt Bach (fließend) vor Tümpel |
| Wirkung | Durst sinkt; der Aktionsradius der Gruppe wächst, weil Wasser mitgenommen werden kann (GDD-Entscheidung Nr. 6) |
| Ton | Schritte werden am Ufer nass; Schöpfen und Trinken als Blubbern; Bach wird beim Näherkommen lauter |

---

## 14. Umsetzung in Schritten

Jeder Schritt ist ein PR auf einem `claude/`-Branch mit Screenshots, nach Freigabe nach `main`.

| Schritt | Inhalt | Ergebnis, das man sieht und hört |
|---|---|---|
| **S1** ✓ | Aktionskern (Auswähler, Job, Phasen, Reservierung, Abbruch) + **Feuerholz** + Holzstapel + Feuerverbrauch; das heutige Erkunden wird als Aktion „Erkunden“ (Stufe 5) eingeordnet | Siedler holen nachmittags Holz, Stapel wächst, Feuer wird nachts kleiner, wenn Holz fehlt |
| **S2** ✓ (mit S1) | **Ton-Grundgerüst**: AudioContext, Busse, Zoom-Mischung, Synth für Wind, Feuer, Bach, Knacken, Schritte (vorläufig synthetisch), Ambiente je Biom mit Tag/Nacht; Stumm-Taste M, im Debug-Modus Knopf | Man hört Wind, Feuer und Bach je nach Zoom, beim Holzsammeln knackt es |
| **S3** | **Schritte und Tierlaute** aus CC0, Quellenliste | Schritte passen zum Gangzyklus, Hirsche und Enten sind hörbar |
| **S4** | Bedürfnis Hunger + **Beeren sammeln** + Essen am Abend | Büsche werden leer gepflückt, Siedler essen am Feuer |
| **S5** | Bedürfnis Durst + **Trinken**; danach Entdeckung Behälter + **Wasser holen** | Siedler gehen zum Bach trinken, später mit Beutel |
| **S7** ✓ | **Nacht**: Tag-Nacht-Licht, Lichtkreis, Wache am Feuer, Wölfe, Kuscheln, Nachwuchs als Ereignis | Feuer ausgehen lassen hat Folgen, die Gruppe wächst |
| **S6** | Schlichtes **Klappbuch** (WER/TUT/WAS-WO, NICHT) und Antippen von Siedlern mit Statustext | Spieler kann „Kael sammelt Feuerholz am Waldrand“ erteilen |

S6a (Klappbuch, erste Stufe) und S7 (Nacht) sind umgesetzt. Abweichung: Das Feuer hat eigene Glut, der Holzstapel ist Vorrat; die Aktion „Feuer nachlegen“ (Stapel → Feuer) nutzt denselben Ablauf wie Feuerholz. S1 und S2 kamen zusammen in einem PR, damit die erste Aktion gleich mit Ton erscheint. Reihenfolge danach: S3, S4, S5, S7, S6.

---

## 15. Entscheidungen (06.12.2026)

1. **Autonomie zuerst:** Ja. Die Siedler sammeln selbst nach Bedarf; das Klappbuch (S6) übersteuert später.
2. **Ton gleich mit der ersten Aktion:** Ja (S1 + S2 in einem PR).
3. **Synth + CC0** statt ElevenLabs im Browser: Ja.
4. **Zeitskala:** Tag = 6 Minuten, Nacht ein Viertel davon und 3× schneller.
5. **Long Press** bleibt Info, das Klappbuch öffnet über Tap und Panel-Knopf: Ja.
6. **Feuer darf nachts ausgehen**, wenn Holz fehlt, mit Wache und Wölfen als Folge (S7).
7. **Neu:** Männer und Frauen an der Figur erkennbar; Nachwuchs nur bei einem Paar, abstrakt als Ereignis (Kap. 9.4).
8. **Neu:** Ambiente je Biom mit Tag/Nacht und weichen Übergängen (Kap. 11.3).
