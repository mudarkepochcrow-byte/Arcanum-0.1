# ARCANUM – Konvergenz · Prüfbericht zur Demo V27

Ausgangspunkt war der Git-Stand `144ab3f`. Vor Änderungen wurde der Projektordner
einschließlich der lokalen `AGENTS.md` als TAR gesichert und mit der Quelle
verglichen. Die Git-Historie liegt separat im Repository. Die vorhandenen
Modellpakete, GLB-Quellen, Sprites, Audiodateien und Spieldaten blieben erhalten.

**Ergebnis:** Start, Prolog, Konvergenz, Kampf und Spielstand wurden in Chromium
mit WebGL 2 und Software-Rendering geprüft. Automatisierte Tests decken alle
sechs Jobs und Bossgegner ab. Die visuelle Abnahme erfolgte an ausgewählten
Szenen. Eine vollständige Sichtprüfung jedes Objekts in jeder Spielsituation
steht aus.

## Fehler und Korrekturen

| Bereich | Beobachtung und Korrektur |
| --- | --- |
| Figur und Kamera | Beim Nachladen einer Rüstung verschwand der Körper kurzzeitig. Die Zivilkleidung bleibt jetzt sichtbar, bis die Rüstung verfügbar ist. Das Haar verschwindet nur unter einem vorhandenen Kopfschutz. Die Kamera zielt bei sehr kurzem Abstand höher, damit der Kopf im Bild bleibt. |
| Bewegung | Viele Monster und Bosse hatten keine eigenen Laufclips. Bewegliche Gliedmaßen schwingen nun abhängig von der zurückgelegten Strecke um aus den Meshgrenzen abgeleitete Ansatzpunkte. Schlangenartige Modelle erhalten eine seitliche Bewegung. Begleiter verwenden ihren Bewegungsclip, orientieren sich am Boden und werden während der Turmfahrt und des Rituals ausgeblendet. |
| Bosswarnungen | Bei langen Gefahrenstreifen verschwanden Seitenlinien, wenn ihre Endpunkte außerhalb des Blickfelds lagen. Der Umriss wird in Teilstücken projiziert und beginnt am tatsächlichen hinteren Rand der Trefferfläche. In Gravorns und Skaldrins Arena anschließend visuell kontrolliert. |
| Dungeonzugänge | Ein gemeinsamer Zähler ließ beliebige Schalter Sperren öffnen. Die geschlossenen Durchgänge prüfen jetzt die zugehörigen Mechanismen. Gegner, Angriffe und Flächenschaden berücksichtigen die Dungeonwege und geschlossenen Tore. Die Minikarte der Obsidianfestung verwendet ihre fünf wirklichen Räume. Die Weltkarte zeigt im Dungeon den Eintrittspunkt. |
| Kampfzustand | Ein altes Ziel konnte aus der Ferne Schaden durch Unterstützungsfähigkeiten erhalten. Reichweite und Höhenunterschied werden beim Einsatz und beim Treffer geprüft. Kurze Teleports prüfen den Weg in Teilschritten. Tod, Wechselszenen und Jobwechsel entfernen laufende Angriffe, Gefahrenfelder und Zeitabdrücke. |
| Jobmechaniken | Knoten, Automaten, Sporenfelder und Rissmarken berücksichtigen die angegebenen Obergrenzen. Ketten nutzen nur aktive, erreichbare Objekte in der Nähe. Arkanarchitektur entlädt Knoten, Seelenopfer verbraucht den ältesten aktiven Automaten, Ereignishorizont entfernt getroffene Marken. Zeitabdruck und Schutzfähigkeiten verwenden die in den Jobdaten genannten Fristen. |
| Quests | Ein früher Abschluss der Verbandsquest verlor 30 EP, wenn noch kein Job aktiv war. Sie werden bei der ersten Konvergenz gutgeschrieben. Questabschlüsse prüfen Voraussetzungen. Ein vorzeitiges Gespräch mit dem Späher überspringt M01 nicht. Der Abschluss von M02 erfordert den Späher und den Sieg über Gravorn. Kristall, Wächterfreigabe und Verbrauch werden auch beim Jobwechsel berücksichtigt. |
| Oberfläche | Versionsanzeige und aktuelle EP waren falsch. Auf Stufe 2 zeigt das HUD beispielsweise 135 von 200 EP statt einer festen Skala bis 450. Die sechs kleinen Symbole unter den Angriffen sind anklickbar. HUD, Protokoll und Menü erhalten getrennten Platz. Das Questbuch unterscheidet die verfügbare von der angenommenen Nebenquest. Escape funktioniert nach der Bedienung eines Reglers. |
| Ton | Eine laufende Überblendung konnte neue Lautstärkeeinstellungen überschreiben. Sie liest jetzt den aktuellen Zielwert. Pro Kanal bleibt höchstens ein ausblendender Vorgänger. Der Generator berücksichtigt den Atmosphäreregler und stoppt beim Dungeonwechsel. |
| Spielstand | Nach „Neues Spiel“ schrieb das Verlassen der Seite den gelöschten Stand erneut. Der Reset unterbindet das. Restzeiten überstehen Seitenwechsel unabhängig von der Laufzeit des vorherigen Tabs. Beim Laden geht es aus einem Dungeon an den gespeicherten Eintrittspunkt zurück, aus einer laufenden Gondelfahrt oder einem Ritual zur unteren Station. Fehlgeschlagenes Speichern meldet keinen Erfolg mehr. |

### Zuordnung der Sperren

Die erste, bereits offene Sperre der regionalen Dungeons bleibt offen.
Die Zuordnung für geschlossene Sperren folgt den Mechaniktypen und
Raumbeschreibungen in `data.js`. Die Daten enthalten keine explizite
Verknüpfung jedes Schalters mit einer Tür.

| Gebiet | Bedingung in der geprüften Version |
| --- | --- |
| Wurzelgewölbe | Beide Wurzelriegel |
| Sporenkatakomben | Beide Ventile |
| Schmelzherz | Beide Kühlkreisläufe |
| Gletscherspiegel | Drei Spiegel, danach beide Anker der Ankerkammer |
| Kathedrale des Risses | Drei Relais, danach beide Anker der inneren Kammer |
| Obsidianfestung | Beide Wachposten besiegen |

Die Haupttasten, Jobnamen, Schadensgrundformel und Demo-Grenze bleiben erhalten.
Als Auslegung der leichten Heilung beim Harmonieschild wurden 5 % der maximalen
Vitalität angesetzt. Die sechs kleinen HUD-Symbole lösen von links nach rechts
Heiltrank, Inventar, Charakter, Questbuch, Chronik und Einstellungen aus.

## Durchgeführte Prüfungen

| Test | Ergebnis und Umfang |
| --- | --- |
| Start mit laufender Spielschleife | Figur benannt und erstellt, Elara-Dialog über Tastatur fortgesetzt, aufgestanden, gelaufen und Questbuch geöffnet. Zusätzlich wurden Screenshots aus Charaktererstellung, Lazarett, Turm, fünf Regionen, sechs Bossarenen und den Menüs geprüft. |
| Durchgehender Prolog | Eine neue Figur lief mit der Spielbewegung und ihren Kollisionsprüfungen vom Lazarett über Apotheke und Elara zum Wächter, zu allen sechs Ältesten und erneut zum Wächter. Danach folgten Einstieg zu Fuß, automatische Fahrt, Ausstieg, Plattform und Sprung per Leertaste. Ergebnis waren P00, S01, P01, P02, Cybermage, 30 EP und beide Startgegenstände ohne Restkristall. Der Test berechnete Wege und steuerte die Simulationsschritte, ohne die Figur auf der Strecke umzusetzen. |
| Stadt und Welt | Das vom Lazarett aus erreichbare Raster mit 20 cm Abstand erreichte Innenflächen aller 58 Stadtgebäude. In der Stichprobe der NPC- und Gegner-Startpunkte wurde keine Überschneidung mit der statischen Kollisionskarte gemeldet. In allen fünf regionalen Stichproben wurde der Turm in Blickrichtung der Stadt gezeichnet. |
| Turm | Alle sechs Treppenläufe erreichten im Sprint die vorgesehenen Höhen 8,45 / 16 / 23 / 30 / 37 / 44 m. Auf- und Abfahrt endeten innerhalb der jeweiligen Kabinenposition. Automatik nach rund 2,5 Simulationssekunden sowie Absteigen am Turm geprüft. |
| Modelle und Texturen | 507 GLB-Pakete entpackt, Header und Puffergrenzen geprüft, 3.319 Meshes und 3.364 Materialeinträge gezählt. 3.662 eingebettete Bilder und 149 PNG-Sprites dekodiert. Alle 507 Modelle mit WebGL aufgerufen, ohne registrierten Ladefehler oder WebGL-Fehler. Für 159 Clips wurden am Anfang, in der Mitte und am Ende endliche Transformationsmatrizen berechnet. |
| Aussehen und Ausrüstung | 144 Kombinationen aus drei Gesichtern, sechs Frisuren und drei Schaltern gerendert. 46 Rüstungs-/Waffenpaare bei jeweils drei Körperproportionen gezeichnet. Eine Frontansicht pro Paar wurde als Übersicht kontrolliert. |
| Jobs und Fähigkeiten | Sechs Kristall-/Jobzuweisungen, Verbrauch, Ausrüstung und HUDs geprüft. Alle 36 Fähigkeiten an einer Trainingspuppe mit vorgegebener Energie ausgelöst. Animationsreferenz, Energiekosten und sofortige erneute Ausführung während der Abklingzeit geprüft. Ein separater Test prüfte den Reichweitenverlust zwischen Start und Treffer. |
| KI und Dungeons | Die Weltliste umfasst 139 Einträge einschließlich Trainingspuppen. Für die Nicht-Puppen wurden Aggro, Nahkontakt und Wiedererscheinen mit kontrollierten Zuständen geprüft. Alle sechs Portale, Rückwege, erreichbaren Schalter und Bossräume wurden getestet. Zugang und Mechaniken wurden getrennt von den Kämpfen geprüft. |
| Quests und UI | Alle acht Questkennungen wurden in einem gesteuerten Lauf abgeschlossen. Für J02 wurden EP vorgegeben. Händlerkauf, Heiltrank, Begleiter, Reittier, Emote-Eingaben, Karten, Chronik und Einstellungen wurden geprüft. Bei acht Fensterbreiten von 800 bis 1.920 px überschnitten sich HUD-Rahmen, Menü und Protokoll nicht. |
| Audio | Alle 92 OGG-Dateien mit FFmpeg dekodiert. Die auf Mono und 24 kHz umgerechneten Signale enthielten weder vollständige Stille noch Spitzen ab Vollaussteuerung. Musikzuordnung, 60 schnelle Umschaltungen und Reglereinstellung während einer Überblendung zusätzlich im Browser geprüft. |
| Speichern und Stabilität | Echter Seitenwechsel mit Fortsetzen, Restzeitprüfung und bestätigtem Reset im frischen Browserprofil. Außerdem 90.000 simulierte 40-ms-Schritte über eine Spielstunde mit wechselnden Gebieten, Kampf und wiederholtem Lesen des lokalen Spielstands. Keine registrierten Ladefehler oder ungültigen geprüften Zustandswerte. Für diesen Test waren 3D-Zeichnung und Audioausgabe abgeschaltet. |

### Bosskämpfe

Der wiederholbare Kampftest setzt Job, Ausrüstung, Stufe und Position vor,
beschleunigt die Uhr und verwendet Grundangriffe sowie die jeweilige
Ultimativfähigkeit. Schaden, gegnerische Angriffe und Beute laufen über
die Spielfunktionen. Kein direkter Abzug von Boss-HP im Kampftest.

| Job | Stufe | Gegner | Ergebnis |
| --- | ---: | --- | --- |
| Cybermage | 10 | Gravorn | Sieg |
| Void Knight | 20 | Myrkatha | Sieg |
| Seeleningenieur | 30 | Varkesh | Sieg |
| Seuchenalchemist | 40 | Skaldrin | Sieg |
| Resonator | 50 | Nhalor | Sieg |
| Chronophage | 10 | Vorak mit beiden Wachposten | Sieg |

## Leistung

Beim Durchlauf über alle Pakete teilten sich **3.677 lokale Texturverweise
204 WebGL-Texturen**. Vor der Änderung legte der Loader je lokalem
Textureintrag ein eigenes Objekt an. Der neue Cache vergleicht alle
kodierten Bytes und behält Auflösung, Filterung und Mipmaps bei.
Die maximale anisotrope Filterung wird einmal ermittelt. Der Loader kann
bereits wartende Modelle höher priorisieren. Die Kamerasuche nutzt die
vorhandenen räumlichen Zellen und der Generatorabstand benötigt keine
wiederholte Sortierung der Weltobjekte.

Die Objektzahlen belegen die vermiedenen Mehrfachanlagen. Für reale FPS,
Gesamtspeicherverbrauch und GPU-Last auf einem Spielerechner gibt es
keinen belastbaren Vorher-Nachher-Vergleich.

## Offene Abnahme

- Die Prüfung lief in Chromium mit Software-Rendering. Native GPUs, Firefox,
  Edge, Mobilgeräte und eine mehrstündige Sitzung mit vollem Rendering
  wurden nicht geprüft. Das Software-Rendering war in der Stadt langsam.
- Die 3D-Sichtprüfung deckt ausgewählte Blickwinkel und
  Ausrüstungskombinationen ab. Einzelne Durchdringungen, schwebende Details,
  Z-Fighting, Schatten-, Transparenz- oder Griffprobleme können verbleiben.
  Der Turm bleibt von der Distanzbegrenzung ausgenommen. Hügel und Gebäude
  können die Sicht auf ihn verdecken.
- Auf dem letzten Treppenabsatz auf 44 m meldete die Kollisionsprüfung
  gegen Ende des Weges eine Wand am Geländer. Die Mitte der Galerie war
  erreichbar. Die vorhandene Begrenzung blieb deshalb bestehen.
  Nicht jede Außenkante und jede Zuschauerposition wurde abgelaufen.
- Die Testkämpfe prüfen sechs Paarungen. Sie belegen keine vollständige
  Balance aller 36 Kombinationen von Job und Boss. Detailbeschreibungen
  wie autonome Automaten, dynamische Wasserstände und wechselnde Brücken
  sind nicht in allen Einzelheiten als eigenständige Simulation bestätigt.
- Die Audioprüfung misst Signale und Ansteuerung. Räumliche Wirkung,
  wahrgenommene Lautheit, Rauschen und Schleifenübergänge benötigen eine
  Hörprobe. Historische Spielstände aus V25 und V26 wurden nicht mit
  Originalprofilen getestet.

## Wiederholen

Im Projektordner `python -m http.server 8000 --bind 127.0.0.1` ausführen.
Im Browser `http://127.0.0.1:8000/ARCANUM.html` öffnen. Für den
automatisierten Kernlauf in einem zweiten Terminal im Projektordner
`python tests/smoke.py` mit Playwright und Chromium starten.
Dieser Test enthält die Quest-, Tor-, Speicher- und Kampfregressionen
aus `tests/smoke.py` und `tests/combat.js`. Er verwendet ein frisches
Browserprofil. Die zusätzlichen Sicht-, Raster-, Audio- und Lastprüfungen
gehören zur separaten Abnahme.
