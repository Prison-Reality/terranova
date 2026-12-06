# Goldberg-Planet – Browser-Prototyp

Einzelne HTML-Datei (three.js r128 via cdnjs). Im Browser öffnen, keine Build-Schritte.

- Goldberg-Polyeder GP(n,0) als Dual des geodätischen Ikosaeders, Standard GP(11,0) = 1212 Facetten (wählbar: 362/642/812/1002/1212).
- 14 Kontinentalplatten bestimmen Höhe; Klima (Temperatur, Feuchte) ergibt 20 GDD-Biome.
- Ansichten: Biome, Höhe, Temperatur, Feuchte, Platten. Beschriftung der Facetten mit Abkürzungen (Information nie nur über Farbe).
- Nahzoom: Terrain-Kacheln mit LOD, Shader für Grasland, Steppe, Wüste, Gebirge, Tundra, Küste (Strand, Flachwasser, Brandung), Gletscher und Meereis, Sumpf/Moor, Mangroven, Korallenriff, Vulkan, Fjord, Flusstal, Karst, Hochplateau (Stufen, Canyons, geschichtete Wände), Tiefsee (Dünung, Schaumkronen), Wald, Regenwald, Savanne und Taiga (Kronendach fern, instanzierte Bäume und Palmen nah); animiertes Gras. Sonnenschatten in der Nahansicht (Terrain, Bäume, Gras), weiche Überblendung Planet ↔ Terrain. Kürzel, Legende und Facettenlinien standardmäßig aus (Schalter „Text“). Standard: Planetenansicht ohne Bedienelemente und Texte, GP(11,0) fest, Terrain-Shader auch weit draußen, Atmosphärensaum, Wolkendecke aus dem Klima (Breitengürtel × Feuchte, zieht mit Zonalwind, blendet beim Reinzoomen aus); Fog of War: Start ganz nah an einem Landpunkt, aufgedeckt nur ein Radius um besuchte Orte (Start: kleiner Kreis), Unerkundetes unter dunklem bewegtem Nebel, Herauszoomen nur bis das Erkundete gerade ganz im Bild ist (Debug: Aufdecken / Alles aufdecken); Startgebiet mit Tümpel, Bach, Baumgruppen, Büschen, Steinen, Felsbrocken und Blumen; alte Werkzeuge über `index.html?debug`. Flora nah an der Kamera mit Detailgeometrie (Äste, viele Laubballen, gezackte Nadelstufen, Fiederwedel), eigene Büsche, Blumen mit Blütenblättern. Fauna im Startgebiet: Hirschherde (ein Hirsch mit Geweih, grasen/ziehen), Kaninchen (hoppeln), Enten auf dem Tümpel, kreisender Vogelschwarm; nur im erkundeten Bereich sichtbar.
- Steuerung: Ziehen = drehen, Pinch/Mausrad = zoomen, 2 Finger drehen / Q, E / Rechtsklick = Ansicht drehen, 2-Finger-Doppeltipp = Norden oben.

Stand: 05.12.2026. Live-Version als privates Claude-Artifact.
