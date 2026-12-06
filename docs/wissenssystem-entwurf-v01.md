# Terranova – Wissens- und Forschungssystem (Entwurf v0.1)

> Stand: 06.12.2026 · Status: **v0.1, Konzept, alle Fragen aus Kap. 13 entschieden, noch kein Code** · Gilt zuerst für den Browser-Prototyp `prototypen/goldberg/`, ist aber so geschnitten, dass er alle 29 Epochen trägt und nach Unity (C#) übertragbar ist.
>
> Bezüge: `docs/research.md` (v0.8), `docs/epochs.md` (v0.8), `docs/deep-epoch-i1-design-v02.md` (Universeller Game Loop, Ergebnis-Typen), `docs/deep-epoch-i1-answers.md` (Frage 9: Stammestod), Aktionssystem-Entwurf v0.2 (Feld `voraussetzung.wissen`, `wirkung.entdeckung`, Ortsgedächtnis).

---

## 0. Kurzfassung

Wissen ist in Terranova **keine Liste freigeschalteter Technologien**, sondern eine Sammlung von **Erkenntnissen**: kleinen Aussagen über die Welt, die jemand gewonnen hat, die irgendwo **gespeichert** sind, die **weitergegeben** und **vergessen** werden können und die das Handeln verändern.

Das ganze System besteht aus sechs Bausteinen, die in jeder Epoche gleich bleiben:

1. **Erkenntnis**: eine Aussage über die Welt (Datensatz).
2. **Gewissheit**: wie sicher die Gruppe ist (unbekannt, vermutet, erprobt, gesichert).
3. **Hinweise**: was man auf dem Weg zu einer Erkenntnis sammelt. Forschung heißt immer: Hinweise erzeugen.
4. **Träger**: wo Wissen liegt (Kopf, Gruppe, Zeichen, Schrift, Druck, Netz, Maschine).
5. **Wissensflüsse**: gewinnen, prüfen, weitergeben, speichern, vergessen, anwenden.
6. **Wirkung**: was eine Erkenntnis im Spiel verändert (Etikett, Klappbuch-Wort, Aktion, Tempo, neuer Träger, neue Methode).

**Epochen fügen keine neue Mechanik hinzu. Sie fügen neue Träger und neue Methoden hinzu.** Steinzeit und Raumfahrt unterscheiden sich darin, *wo* Wissen liegt und *wie* Hinweise entstehen, nicht darin, *was* Wissen ist.

---

## 1. Leitlinien

1. **Abstrakt zuerst, dann füllen.** Wie beim Aktionssystem: Der Ablauf wird einmal gebaut, konkrete Erkenntnisse sind Daten.
2. **Kein sichtbarer Tech Tree** (GDD-Entscheidung bleibt). Intern gibt es Voraussetzungen, aber immer mit alternativen Wegen.
3. **Der Spieler steuert Rahmenbedingungen, nicht Ergebnisse.** Mit jeder Epoche bekommt er mehr Einfluss, aber nie eine Garantie.
4. **Scheitern ist Lernen.** Fehlschläge erzeugen mehr Hinweise als Erfolge.
5. **Wissen ist verlierbar.** Wo es liegt, entscheidet, wie leicht es verloren geht. Das macht Träger wertvoll.
6. **Nie nur Farbe, nie nur Ton.** Gewissheit, Nutzen und Wissensträger werden über Symbol, Wort und Form gezeigt.
7. **Eine Formel für alle Epochen.** Neue Inhalte dürfen nur neue Datensätze, Träger und Methoden sein, keine Sonderlogik.

---

## 2. Baustein 1: Die Erkenntnis

Jede Erkenntnis ist ein Datensatz mit denselben Feldern:

```
Erkenntnis {
  id             "fliegenpilz_giftig"
  art            Eigenschaft            // Was / Wo / Wie / Warum (siehe unten)
  gegenstand     "Fliegenpilz"          // Sorte, Material, Tier, Ort, Vorgang
  aussage        Nutzen = Giftig        // was man danach weiß
  wahr           ja                     // Vermutungen können falsch sein (Kap. 3)

  voraussetzung  [ ]                    // andere Erkenntnisse, als UND/ODER-Gruppen
  gelegenheiten  [ Hinweisquellen, siehe Kap. 4 ]
  schwelle       1                      // Hinweise bis zur Erkenntnis (Essen = sofort)
  gebiete        [ nahrung, koerper ]   // feste interne Wissensgebiete (Kap. 2a)
  themen         [ Kälteschutz ]        // optionale Epochen-Themen für Übergänge (Kap. 9)
  gewicht        klein | groß           // groß = "major discovery", eigene Inszenierung

  wirkung        [ Etikett "Giftig" an Fliegenpilz, Siedler meiden ihn beim Sammeln ]
  darstellung    { symbol, wort, satz: "{wer} hat erkannt: Fliegenpilze sind giftig." }
}
```

### Die vier Arten von Erkenntnissen

Alles, was eine Zivilisation je weiß, lässt sich auf vier Fragen zurückführen. Das ist die eigentliche Abstraktion, die bis Ära IV trägt:

| Art | Frage | Steinzeit | Antike | Moderne | Zukunft |
|---|---|---|---|---|---|
| **Eigenschaft** (Was?) | Wofür taugt etwas, was ist es? | Haselnuss = Nahrung, Fliegenpilz = Giftig | Zinn ist weich, Kupfer schmilzt | Uran strahlt | Exo-Mineral X ist supraleitend |
| **Ort** (Wo?) | Wo ist etwas? | Beerenbusch am Bach (Ortsgedächtnis) | Erzader im Gebirge, Seeweg | Ölfeld per Satellit | anderes Sternsystem |
| **Verfahren** (Wie?) | Wie macht man etwas? | Grabstock, Reibungsfeuer | Bronze gießen, Segeln | Dampfmaschine bauen | Terraforming |
| **Zusammenhang** (Warum, wann?) | Was folgt woraus, was kommt? | Hirsche ziehen im Herbst ins Tal; Winter kommt | Jahreskalender, Fruchtfolge | Keimtheorie, Mechanik | Bewusstseinsmodelle |

- **Eigenschaft** erzeugt meist **Etiketten** (Nahrung, Brennholz, Rohstoff, Wasser, Giftig, Unbekannt) und verändert die Zielsuche im Aktionssystem.
- **Ort** füllt das Ortsgedächtnis und später die Karte (I.3 Höhlenkarte, II.7 Kartographie, III.5 Satellit).
- **Verfahren** schaltet **Prädikate und Objekte im Klappbuch** frei (TUT „Graben mit Grabstock“, WAS „Bronze“).
- **Zusammenhang** macht Vorhersagen möglich: Warnungen vor dem Winter, Wanderwege, später Forschungsmultiplikatoren. Wissenschaft ist im Kern die Fabrik für Zusammenhänge.

### Erkenntnisse über Erkenntnisse

Ein Sonderfall, der das System zukunftsfest macht: Einige Erkenntnisse verändern **nicht die Welt, sondern das Wissenssystem selbst**. Höhlenmalerei, Schrift, Buchdruck, wissenschaftliche Methode, Internet und KI sind keine Werkzeuge für Nahrung oder Bau, sondern **neue Träger** oder **neue Methoden**. Sie sind normale Erkenntnisse der Art Verfahren, deren Wirkung „Träger hinzufügen“ oder „Methode hinzufügen“ ist (Kap. 5 und 7).

---

## 2a. Wissensgebiete: feste Kategorien, Namen wachsen mit der Epoche

**Entschieden (Christian, 06.12.2026):** Intern gibt es feste, abstrakte Wissensgebiete, die über alle Epochen gleich bleiben. Der **angezeigte Name** wechselt mit der Epoche. So bleibt das System stabil, und die Steinzeit klingt trotzdem nicht nach Universität.

Gebiete und Arten (Was, Wo, Wie, Warum) sind zwei Achsen: Die Art sagt, *welche Form* das Wissen hat, das Gebiet sagt, *worüber* es ist. „Fliegenpilz ist giftig“ ist Art Eigenschaft, Gebiet Leben und Körper.

| Interne ID | Worüber | Ära I | Ära II | Ära III | Ära IV (Platzhalter) | Symbol (Form) |
|---|---|---|---|---|---|---|
| `leben` | Pflanzen, Tiere, Pilze | Pflanzen- und Tierkunde | Botanik, Zoologie | Biologie, Genetik | Synthetisches Leben | Blatt |
| `nahrung` | Essen, Vorrat, Anbau, Zucht | Nahrungskunde | Landbau, Kochkunst | Agrar- und Ernährungswissenschaft | Nahrungssynthese | Schale |
| `koerper` | Gesundheit, Gift, Heilung | Heilkunde | Medizin | Medizin, Pharmazie | Körpererweiterung | Hand mit Kreuz |
| `stoffe` | Stein, Holz, Erz, Feuer, Umwandlung | Stein- und Feuerkunde | Metallkunde, Alchemie | Chemie, Materialwissenschaft | Nanomaterialien | Kristall |
| `technik` | Werkzeuge, Maschinen, Energie | Handwerk | Mechanik, Baukunst | Ingenieurwesen, Elektrotechnik | Robotik, Megastrukturen | Hammer |
| `land` | Orte, Wege, Wasser, Wetter, Himmel | Spuren- und Wegkunde | Geographie, Sternkunde, Navigation | Geologie, Meteorologie, Astronomie | Planetologie | Kompassrose |
| `gemeinschaft` | Zusammenleben, Regeln, Tausch | Brauchtum | Recht, Verwaltung, Handel | Ökonomie, Soziologie | Gesellschaftsdesign | Zwei Figuren |
| `zeichen` | Sprache, Kunst, Wissen über Wissen | Erzählkunst | Schrift, Philosophie | Mathematik, Informatik | Bewusstseinskunde | Auge |

Regeln:

- Eine Erkenntnis gehört zu **einem bis zwei** Gebieten.
- Die Anzeigenamen sind **Daten je Epoche** (Tabelle `gebietName[epoche]`), kein Code. Wechselt die Epoche, wechselt die Beschriftung im Wissensbuch, sichtbar als kleiner Moment („Aus Pflanzenkunde wird Botanik“).
- Jedes Gebiet hat ein **eigenes Symbol (Form)** und seinen Namen als Text. Farbe darf höchstens zusätzlich verstärken.
- Die **Forschungsfelder** ab Ära II (`research.md`) sind genau diese Gebiete. Ein Gelehrter forscht „in Metallkunde“, intern `stoffe`.
- Gebiete sind bewusst grob. Feinere Gliederung (z. B. Seefahrt, Waffen, Energie) läuft über `themen`, nicht über neue Gebiete.

---

## 3. Baustein 2: Gewissheit

Jede Erkenntnis steht für die Gruppe auf einer von vier Stufen. Jede Stufe hat Symbol **und** Wort, nie nur Farbe:

| Stufe | Symbol (Form) | Wort | Bedeutung | Wie man hinkommt |
|---|---|---|---|---|
| 0 | Fragezeichen im Kreis | **Unbekannt** | Niemand weiß etwas | Ausgangszustand |
| 1 | Fragezeichen mit halbem Rahmen | **Vermutet** | Es gibt einen Hinweis, aber keine Erfahrung | Beobachtung: Hirsche fressen davon, ein anderer hat es erzählt |
| 2 | Einfacher Haken | **Erprobt** | Jemand hat es selbst erlebt | Probieren, Ergebnis am eigenen Leib |
| 3 | Doppelter Haken | **Gesichert** | Mehrfach bestätigt oder gelehrt | Wiederholung, Lehre, später Experiment |

Regeln:

- **Vermutungen können falsch sein.** Wer sieht, dass Vögel Eibenbeeren fressen, vermutet „Nahrung“, und das stimmt für Menschen nicht. Erprobte Erkenntnisse sind fast immer richtig, gesicherte immer. So entsteht ganz natürlich **Aberglaube**, und spätere Epochen (systematische Wissenschaft) haben einen echten Nutzen: Sie räumen Irrtümer schneller ab.
- Im Prototyp startet man mit **Vermutet** und **Erprobt**. **Gesichert** ist der Haken für spätere Epochen (Lehre, Schrift, Experiment), muss in I.1 noch nicht sichtbar sein.
- Siedler handeln nach der Stufe: Unbekanntes essen sie nur bei großem Hunger oder als Auftrag „Probieren“, Vermutetes zögerlich, Erprobtes normal.

---

## 4. Baustein 3: Hinweise, die gemeinsame Forschungswährung

**Forschung ist in jeder Epoche dasselbe: Hinweise auf eine Erkenntnis sammeln, bis eine Schwelle erreicht ist.** Was sich über die Epochen ändert, ist nur, *woher* die Hinweise kommen und *wie viel* man steuern kann.

```
              Gelegenheit                 Methode
 (Aktivität, Material, Biom, Ereignis)  (Beobachten, Probieren, Lehre,
                 \                       Experiment, Simulation ...)
                  \                        /
                   ---->  HINWEIS  <------
                            |  × Person (Neugier, Erfahrung)
                            |  × Träger-Bonus (Malerei, Schrift ...)
                            v
                 Hinweis-Zähler je Erkenntnis
                            |
                   Schwelle erreicht?
                            v
                       ERKENNTNIS
```

### Hinweisquellen (Gelegenheiten)

Eine Erkenntnis beschreibt, welche Ereignisse Hinweise liefern. Diese Ereignisse kommen aus dem Aktionssystem (Phase „arbeiten“, „abliefern“, Abbruch, Ergebnis), aus der Welt (Tiere, Wetter) und später aus Forschungsaufträgen:

| Quelle | Beispiel I.1 | Hinweise | Später |
|---|---|---|---|
| **Tun** (Erfolg) | Holz sammeln, Steine schlagen | +1 | Werkstattarbeit |
| **Scheitern** | Stein zerbricht, Beere macht krank | +1,5 | Unfall im Labor |
| **Schwerer Fehlschlag** | Vergiftung, Verletzung | +2 | Katastrophe |
| **Beobachten** | Hirsch frisst Pilz, Blitz trifft Baum | +0,5, führt nur bis „Vermutet“ | Instrumente, Satellit |
| **Probieren** | Neue Beere kosten | sofort „Erprobt“ (Schwelle 1) | Experiment |
| **Hören** | Am Feuer erzählt bekommen | übernimmt die Stufe des Erzählers, höchstens „Vermutet“ bei schlechter Weitergabe | Lesen, Lehre |
| **Forschungsauftrag** | (gibt es in Ära I nicht) | Hinweise im gewählten Feld | Ab II.3 |

Die Zahlen übernehmen die Gewichtung aus dem I.1-Design (success +1, failure +1,5, critical +2).

### Schwelle statt Würfel, Pechschutz eingebaut

Statt bei jeder Aktion neu zu würfeln, sammelt jede mögliche Erkenntnis Hinweise. Die Schwelle wird zu Partiebeginn **leicht zufällig** gezogen (z. B. Basis ± 30 %). So gilt:

- Jede Partie verläuft anders (GDD: Zufall),
- aber wer genug tut, entdeckt garantiert etwas (GDD F.1 Pechschutz, ohne Sonderregel),
- und der Spieler kann Fortschritt **spüren**, ohne eine Zahl zu sehen (Kap. 10: Ahnungen).

### Biom und Voraussetzungen

- Eine Gelegenheit kann an ein **Material** gebunden sein. Feuerstein liefert nur Hinweise, wo Feuerstein liegt. So entsteht Biom-Abhängigkeit ohne eigene Biom-Regel.
- Voraussetzungen sind **ODER-Gruppen**: „Kontrolliertes Feuer“ braucht *(Holzarten unterscheiden UND viel Holzarbeit)* ODER *(Feuerstein UND Steinbearbeitung)* ODER *(Blitzfeuer beobachtet)*. Das ist der Grund, warum es keinen Baum, sondern Pfade gibt.

---

## 5. Baustein 4: Träger, wo Wissen liegt

Jede Erkenntnis liegt auf einem oder mehreren Trägern. Ein Träger hat immer dieselben fünf Eigenschaften:

| Eigenschaft | Bedeutung |
|---|---|
| **Haltbarkeit** | Wann geht Wissen verloren? (Tod, Verfall, Brand, Vergessen) |
| **Reichweite** | Wer kann darauf zugreifen? (eine Person, wer am Feuer sitzt, wer den Ort besucht, alle Siedlungen) |
| **Treue** | Wie verlustfrei ist die Weitergabe? (Stufe bleibt oder sinkt, Irrtümer schleichen sich ein) |
| **Tempo** | Wie schnell verbreitet es sich? |
| **Kosten** | Was braucht der Träger? (Zeit am Feuer, Wand, Schreiber, Papier, Strom) |

### Die Träger-Leiter durch die Epochen

| Träger | Ab | Haltbarkeit | Reichweite | Treue | Wird zur Erkenntnis durch |
|---|---|---|---|---|---|
| **Kopf** | I.1 | stirbt mit dem Siedler | nur er selbst | voll | (immer da) |
| **Erzählung** (Gruppe) | I.1 | solange einer lebt, der es weiß | wer abends am Feuer sitzt | mittel, Stufe kann sinken | (immer da) |
| **Zeichen** (Höhlenmalerei, Ritual) | I.3 | überlebt den Tod, bleibt am Ort | wer den Ort besucht | mittel | Erkenntnis „Höhlenmalerei“ |
| **Schrift** | II.3 | lange, solange das Archiv steht | wer lesen kann, am Ort | hoch | Erkenntnis „Schrift“ |
| **Druck** | II.8 | sehr lange, viele Kopien | alle Siedlungen mit Bücherei | hoch | Erkenntnis „Buchdruck“ |
| **Netz** | III.7 | fast unbegrenzt | alle Siedlungen sofort | voll | Erkenntnis „Internet“ |
| **Maschine** (KI) | III.8 | unbegrenzt | alle | voll, **forscht selbst** | Erkenntnis „KI“ |

Damit ergeben sich die Wissensmultiplikatoren aus `research.md` von selbst: Höhlenmalerei schützt vor Verlust, Schrift macht gezielte Forschung möglich, Druck und Netz verbreiten. Sie sind keine Prozent-Boni mehr, sondern **andere Werte derselben fünf Eigenschaften**.

### Was das für den Stammestod bedeutet

GDD Frage 9 sagt: Wenn alle sterben, ist das Wissen weg. Mit Trägern wird daraus eine feinere, spielbare Regel:

- Wissen nur im Kopf stirbt mit dem Siedler.
- Wissen in der Erzählung stirbt, wenn der letzte stirbt, der es kennt.
- Wissen an einer bemalten Wand **bleibt**. Ein neuer Stamm, der die Höhle findet, bekommt es als „Vermutet“ (er versteht die Zeichen nur halb). Das ist genau die Geschichte „Spuren des Vorgängers“, nur jetzt mit Mechanik.

---

## 6. Baustein 5: Wissensflüsse

Sechs Verben beschreiben alles, was mit Wissen passiert. Jedes davon ist im Aktionssystem eine Aktion oder ein Ereignis:

| Fluss | Was passiert | I.1-Form | Spätere Form |
|---|---|---|---|
| **Gewinnen** | Hinweise erreichen die Schwelle | Tun, Scheitern, Beobachten, Probieren | Experiment, Expedition, Simulation |
| **Prüfen** | Stufe steigt, Irrtum wird erkannt | Nochmal probieren | Experiment, Peer Review |
| **Weitergeben** | Wissen wandert von Träger zu Träger | Zuschauen bei der Arbeit, Erzählen am Feuer, Eltern an Kinder | Lehre, Schule, Bücher, Netz |
| **Speichern** | Wissen auf haltbaren Träger legen | (noch nicht) | Malen, Schreiben, Drucken, Hochladen |
| **Vergessen** | Wissen verschwindet | Tod, lange nicht gebraucht | Archivbrand, Zensur, Datenverlust |
| **Anwenden** | Wissen verändert Handeln | Etikett, Zielsuche, neues Prädikat | Gebäude, Produktionsketten |

### Weitergabe im Prototyp

Das Bedürfnis **Gemeinschaft** (Aktion „Plaudern“) gibt es schon. Daran hängt die Weitergabe:

- Wer am Abend am Feuer plaudert, gibt **eine** Erkenntnis an die Zuhörer weiter, bevorzugt frische und gefährliche (Giftig vor Nahrung).
- Wer einem anderen bei der Arbeit zusieht, kann ein **Verfahren** übernehmen (Nachahmung).
- Kinder übernehmen beim Heranwachsen das Wissen der Eltern.

So hat der Abend am Feuer einen echten Zweck, und der Spieler sieht: „Mira erzählt den anderen von den giftigen Pilzen.“

---

## 7. Baustein 6: Wirkung

Eine Erkenntnis wirkt über eine kleine, feste Liste von Wirkungsarten. Neue Epochen brauchen neue Einträge, aber keine neuen Wirkungsarten:

| Wirkung | Beispiel |
|---|---|
| **Etikett setzen** | Haselstrauch: Nahrung, Brennholz |
| **Ziel bewerten** | Siedler meiden giftige Pilze bei der Zielsuche |
| **Prädikat / Objekt freischalten** | Klappbuch TUT „Graben mit Grabstock“, WAS „Korb“ |
| **Aktion verbessern** | Takt −20 %, Last +50 % (Werte aus der Aktionsdefinition) |
| **Ort aufdecken** | Fundstelle ins Ortsgedächtnis, Karte |
| **Vorhersage** | „Winter kommt“ wird früher angezeigt |
| **Träger hinzufügen** | Höhlenmalerei, Schrift, Netz |
| **Methode hinzufügen** | Forschungsauftrag, Experiment, Simulation |
| **Gelegenheit öffnen** | Neue Hinweisquellen werden aktiv (Bronze erst nach Kupfer *und* Zinn bekannt) |

Damit ist `voraussetzung.wissen` in der Aktionsdefinition einfach eine Liste von Erkenntnis-IDs, und `wirkung.entdeckung` in der Aktion ist eine Hinweisquelle.

---

## 8. Methoden: wie sich Forschen über die Epochen entwickelt

Methoden sind die Antwort auf „Wie viel kann der Spieler steuern?“. Jede Methode ist nur eine andere Art, Hinweise zu erzeugen:

| Methode | Ab | Woher kommen Hinweise? | Steuerung durch den Spieler |
|---|---|---|---|
| **Beiläufig** | I.1 | Als Nebenprodukt jeder Aktion | Indirekt: was er sammeln lässt, wo er siedelt |
| **Probieren** | I.1 | Aktion „Probieren“ an einer unbekannten Sache | Gezielt *ein Ding*, mit Risiko |
| **Überliefern** | I.3 | Rituale und Malereien wiederholen Wissen, Stufe steigt | Ritualplatz bauen |
| **Forschungsauftrag** | II.3 | Gelehrte erzeugen Hinweise in einem **Feld** | Feld wählen (Materialien, Nahrung, Seefahrt ...), Ergebnis offen |
| **Experiment** | III.1 | Labor erzeugt viele Hinweise, Irrtümer werden erkannt | Feld und Frage wählen |
| **Simulation / KI-Forschung** | III.8 | Maschinen erzeugen Hinweise selbst, auch ohne Siedler | Ziele setzen, Prioritäten |

Das **Forschungsfeld** aus `research.md` (Ära II) ist dabei ein Wissensgebiet (Kap. 2a). Ein Gelehrter im Feld „Metallkunde“ (intern `stoffe`) erzeugt Hinweise auf alle Erkenntnisse dieses Gebiets, deren Voraussetzungen erfüllt sind und deren Gelegenheiten (Rohstoffe) erreichbar sind. Welche davon zuerst die Schwelle erreicht, bleibt offen. Mehr Kontrolle, aber nie eine Garantie.

### Probieren als erste echte Forschung

Für den aktuellen Prototyp ist **Probieren** die Brücke: Unbekannte Sorten tragen das Etikett **Unbekannt**. Isst jemand davon, wird daraus sofort **Nahrung** oder **Giftig** (Stufe Erprobt). Zwei Varianten, die das Abwägen spannend machen:

- **Vorsichtig probieren** (Merkmal „Vorsichtig“ oder Auftrag): kleine Menge, bei Gift nur leicht krank, aber dauert einen ganzen Abend.
- **Beobachten statt probieren**: Wer sieht, dass Tiere etwas fressen, hält es für **Vermutet: Nahrung**. Meist stimmt das, manchmal nicht.

---

## 9. Epochenübergänge

Bleibt wie in `epochs.md` (Schwelle statt Schalter), nur jetzt genau definiert:

- Jede Erkenntnis trägt `themen`. Jede Epoche hat eine Liste von Zielthemen (I.2: Kälteschutz, Mobilität).
- Der Fortschritt zur nächsten Epoche ist die Summe der Erkenntnisse mit passenden Themen, gewichtet nach `gewicht` und **Gewissheit** (Vermutetes zählt halb).
- Der Übergang passiert bei einer Schwelle. Welche Erkenntnisse es waren, ist von Partie zu Partie verschieden.
- Das IAP-Gate wirkt an genau einer Stelle: Erkenntnisse, deren Themen nur zu einer nicht gekauften Epoche gehören, sammeln keine Hinweise.

---

## 10. Darstellung und Barrierefreiheit

### Etiketten an Dingen

Was man über ein Ding weiß, steht am Ding, als **Symbol und Wort**, nie nur als Farbe:

> Haselstrauch: Nahrung, Brennholz
> Fliegenpilz: Giftig
> Rote Beere: Unbekannt
> Helle Beere: Nahrung? (vermutet)

Etiketten: **Nahrung**, **Brennholz**, **Rohstoff**, **Wasser**, **Giftig**, **Unbekannt** (siehe paralleler Prototyp-Thread). Vermutetes bekommt ein Fragezeichen am Wort und das Symbol mit halbem Rahmen.

### Der Moment der Erkenntnis

- **Kleine Erkenntnis**: Symbol über dem Kopf (Form: Funke), Satz in der Chronik-Zeile, kurzer Ton. Spiel läuft weiter.
- **Große Erkenntnis** (Feuer, Werkzeug, Schrift): eigene Inszenierung, Spiel pausiert, Satz mit Name und Grund („Kael hat beim Steineschlagen Funken gesehen.“). Das ist das „staunen“ aus dem GDD.

### Wissensbuch statt Tech Tree

Ein Buch (später: Wand, Archiv, Bibliothek, Datenbank, die Darstellung wechselt mit dem Träger). Es lässt sich nach **Wissensgebieten** (Symbol + epochengerechter Name, Kap. 2a) oder nach den vier Arten **Was, Wo, Wie, Warum** ordnen. Jede Zeile zeigt:

- Erkenntnis als Satz,
- Gewissheit (Symbol und Wort),
- **wer es weiß** (Köpfe der Siedler) oder **wo es liegt** (Wand, Schriftrolle),
- Warnung, wenn nur ein einziger Siedler es weiß („Nur Mira weiß das“).

### Ahnungen

Unentdeckte Erkenntnisse sind nie aufgelistet. Wenn eine Erkenntnis über die Hälfte ihrer Hinweise hat, erscheint eine **Ahnung** als vager Satz ohne Ergebnis: „Kael grübelt über die Funken beim Steineschlagen.“ So spürt der Spieler Fortschritt und kann die Bedingungen verstärken, ohne einen Baum zu sehen.

---

## 11. Umsetzung in Schritten (Prototyp)

Jeder Schritt ein PR auf einem `claude/`-Branch, mit Screenshots, wie bisher.

| Schritt | Inhalt | Ergebnis, das man sieht |
|---|---|---|
| **W1** | Kern: Erkenntnis-Datensatz, Gewissheit, Hinweis-Zähler mit zufälliger Schwelle, Wissen je Kopf + Gruppenwissen. Etiketten lesen ihr Wissen aus dem System (statt fest verdrahtet) | Etiketten wie im Parallel-Thread, aber Unbekannt → Nahrung/Giftig entsteht durch Probieren |
| **W2** | Weitergabe am Feuer (Plaudern), Wissen stirbt mit dem Siedler, Hinweis „Nur X weiß das“ | Abends erzählt jemand, die Etiketten der Gruppe wachsen |
| **W3** | Beobachten → Vermutet, mögliche Irrtümer | „Helle Beere: Nahrung?“ nach Hirsch-Beobachtung |
| **W4** | Erste Verfahrens-Erkenntnis aus Hinweisen (z. B. Holzarten unterscheiden, Flechtwerk → Korb), Ahnungen, Erkenntnis-Moment | Neues Klappbuch-Wort, Korb in der Hand |
| **W5** | Wissensbuch (nach Gebieten oder Was/Wo/Wie/Warum) | Spieler kann nachsehen, was der Stamm weiß und wer es weiß |

Höhlenmalerei, Schrift und Forschungsaufträge kommen erst mit den entsprechenden Epochen, brauchen dann aber nur neue Träger- und Methoden-Einträge.

---

## 12. Übertragbarkeit nach Unity

- Erkenntnisse, Träger und Methoden als **ScriptableObjects** (wie PrefabDatabase), Laufzeitstand als reine Daten (Hinweise je Erkenntnis, Stufe je Träger).
- Ereignisse aus dem Aktionssystem laufen über den **Event-Bus**, den das GDD für GenAI-Events vorsieht. Spontane Entdeckungen und generierte Ereignisse sind damit nur weitere Hinweisquellen.
- Keine Logik prüft je eine konkrete Erkenntnis-ID im Code, nur Felder.

---

## 13. Entscheidungen (06.12.2026)

Christian hat entschieden, dass die Empfehlungen ohne Rückfrage gelten. Alle Punkte sind damit entschieden.

| Nr. | Frage | Entscheidung |
|---|---|---|
| W.1 | Liegt Wissen im Prototyp schon im Kopf einzelner Siedler, oder gleich bei der ganzen Gruppe? | **Im Kopf**, mit Weitergabe am Feuer. Das macht Tod, Abende und Höhlenmalerei bedeutsam. Etiketten zeigen, was irgendein lebender Siedler weiß. |
| W.2 | Dürfen Vermutungen falsch sein? | **Ja, selten** (ca. jede fünfte Beobachtung bei Pflanzen). Gibt späterer Wissenschaft ihren Sinn. |
| W.3 | Pausiert jede Erkenntnis das Spiel (GDD: Modal)? | **Nur große.** Kleine laufen über Symbol und Chronik-Zeile. |
| W.4 | Zählt Vermutetes für den Epochenübergang? | **Halb.** |
| W.6 | Wissensgebiete wie Wissenschaften benennen oder je Epoche? | **Entschieden 06.12.:** feste interne Gebiete, Anzeigenamen je Epoche (Kap. 2a). |
| W.5 | Ära IV: Wissen über andere Planeten, Bewusstsein? | Bewusst offen gelassen. Das Modell trägt es (Ort, Zusammenhang, Träger „Maschine“), Inhalte erst später. |
