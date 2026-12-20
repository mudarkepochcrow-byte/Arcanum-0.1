# Arcanum – Konvergenz

Deutschsprachige 3D-Rollenspiel-Demo für den Desktop-Browser. Spielwelt,
Kampf und Spielstand laufen lokal im Browser. Die Demo verwendet V27 für Titel, HUD und Spielstände.

## Verbindliche Git-Regel

Erstelle nach jeder abgeschlossenen Code-Änderung immer automatisch einen
Git-Commit und pushe ihn direkt auf `main`.

## Start und kurzer Funktionstest

Das Projekt braucht keinen Build, Paketmanager oder Datenbankserver.
Im Hauptverzeichnis mit Python 3 starten:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

1. In einem aktuellen Browser mit WebGL 2 und `DecompressionStream`
   die Adresse `http://127.0.0.1:8000/ARCANUM.html` öffnen. Großschreibung
   beachten. Cloud-Chromium blockiert den in der Anleitung genannten Dateistart.
2. In einem frischen Browserprofil warten, bis „Charakter erschaffen“
   aktiv ist. Der Start lädt unter anderem Spielerfigur, Stadtboden,
   Turm und Gondelstation.
3. Figur erstellen. In Asterion sollte „Erwachen im Bernsteinlicht“ mit
   Schwester Elara Voss und der Schaltfläche „Weiter“ erscheinen.

### Automatischer Browsertest

Bei laufendem Server in einem zweiten Terminal im Hauptverzeichnis
`python tests/smoke.py` ausführen. Der Test benötigt Python mit Playwright
und Chromium. Das Spiel selbst benötigt diese Testwerkzeuge nicht.
Der Test verwendet ein frisches Profil und prüft auch das Löschen des
darin erstellten Spielstands. `tests/combat.js` läuft ausschließlich im
Testprofil. Dort steuert es Zeit und Positionen für die sechs Bosskämpfe.
Die Grenzen der Prüfung sind in [PRUEFBERICHT.md](PRUEFBERICHT.md) beschrieben.

## Dateien und Datenfluss

`ARCANUM.html` definiert Canvas-Flächen, Startbildschirm, Dialoge, Menüs
und HUD. `style.css` gestaltet diese Elemente. Die klassischen Skripte
teilen globale Namen und werden in dieser Reihenfolge geladen:

| Datei | Aufgabe |
| --- | --- |
| `data.js` | Definiert `window.ARC` mit Modellkatalog, Dateiliste, Gelände, Platzierungen, Navigation, Kollisionsdaten, Quests, Jobs und Fähigkeiten. |
| `engine.js` | WebGL-2-Renderer, Shader, Matrizen, Licht, Himmel und Sichtbarkeit. `loadAsset` lädt Modellskripte nach. `window.ARC_DATA` entpackt deren Base64- und gzip-kodierte Daten. |
| `hud-art.js` | `createArt` zeichnet unter anderem Lebensanzeige, Jobenergie und Fähigkeitensymbole auf ein 2D-Canvas. |
| `game.js` | Verknüpft Daten, Engine und Oberfläche. `enterGame` startet oder lädt eine Partie. `loop` steuert die laufende Simulation und Darstellung. |

In `game.js` steht `p` für die Spielfigur, `A` für `ARC`, `C` für den Katalog,
`L` für das Weltlayout, `Z` für Regionen, `J` für Jobs und `SK` für Fähigkeiten.
Viele Funktionen stehen jeweils in einer langen Zeile. Für die Navigation
eignen sich die Funktionsnamen in den folgenden Abschnitten.

### Ressourcen

| Pfad | Inhalt |
| --- | --- |
| `models/` | 507 Laufzeitpakete nach dem Schema `<ID>.js`. Die vollständige Liste steht in `ARC.files`. Der Katalog enthält auch Varianten, die in der Welt nicht platziert sind. |
| `sprites/` | 149 Dateien für Job-Symbole, HUD-Zustände, Gegenstände und Ausrüstung. |
| `audio/` | `music/` für Musik, `ambience/` für Umgebung, `steps/` für Schritte, `skills/` für Fähigkeiten und `interactions/` für Aktionen. |
| `Asset_Quellen/` | Modelle und Referenzmaterial in `Dungeon_Aussenanlagen/` und `Lazarett_und_Gondel/`. Änderungen an GLB-Quellen aktualisieren die Laufzeitpakete nicht automatisch. |

### Dokumentation und Prüfberichte

- `README.md` enthält nur den Projektnamen. `START_HIER.txt` beschreibt
  V27, Steuerung, Spielverlauf, Speicherstände und frühere Tests.
- `validation.json` protokolliert Modellinformationen, 159 Animationsclips,
  11 Musikstücke und 36 Fähigkeitensounds.
- `Platzierungspruefung_V27.json` dokumentiert geprüfte Weltobjekte,
  Positionsänderungen, Entfernungen und Gegnerstandorte.

## Implementierte Spielsysteme

Für Änderungen an den unten genannten Systemen den Browsertest ausführen.
Darstellung und Eingaben zusätzlich direkt im Spiel prüfen.

### Prolog, Jobs und Fortschritt

- **Prolog** – Die Figur erwacht ohne Job im Lazarett. Elara führt zum
  Wächter. Nach Gesprächen mit allen sechs Ältesten erhält die Figur vom
  gewählten Ältesten einen Kristall. Der Wächter gibt das Ritual frei.
  Einstiegspunkte sind `intro`, `talk`, `claimCrystal` und `mainObjective`.
- **Konvergenz** – Die Gondel startet nach 2,5 Sekunden in der Kabine.
  Oben führt der Weg über die Absprungplattform zum Ritualportal.
  `autoLift`, `ritualJump` und `finishRitual` steuern diesen Ablauf.
  Erst das Ritual aktiviert Job, Startausrüstung und Kampffähigkeiten.
- **Jobwahl** – Cybermage, Void Knight, Seeleningenieur, Seuchenalchemist,
  Resonator und Chronophage. Level und Erfahrung werden je Job geführt.
  `addXP` begrenzt die Demo auf Level 10, den Testmodus auf Level 50.
- **Quests** – Acht Einträge umfassen Prolog, Hauptgeschichte, Neben-
  und Jobquests. `complete` vermerkt Abschlüsse und vergibt Belohnungen.
  Im Trainingscamp zählt das Erzeugen und Ausgeben von Jobenergie.
  Auf Level 10 gibt es beim passenden Ältesten eine Ausrüstungsbelohnung.

### Welt, Kampf und Dungeons

- **Erkundung** – Asterion verbindet Schimmerhain, Nebelmoor, Glutbruch,
  Frostkamm und Sternenfallöde. `floorAt` und `collides` prüfen Bodenhöhe
  und Hindernisse. Gebäude, Turm und Dungeons haben eigene Bodenabfragen.
  NPC-Bewegung, Tageslicht, Nebel, Gebietsmusik und Geräusche begleiten
  die Erkundung. Am und im Turm sind Reittiere gesperrt.
- **Kampf** – Zielwahl, Grundangriff und fünf weitere Aktionen je Job
  ergeben 36 Fähigkeitsdefinitionen. `useSkill` und `resolveSkill`
  prüfen und verarbeiten Ressourcen, Abklingzeiten und Effekte.
  `bossMove`, `dangerHit` und `hurt` behandeln Bossangriffe,
  Gefahrenflächen, Schaden und Wiederaufstehen.
- **Dungeons** – `enterDungeon` prüft Job und Zugang. Von den fünf
  regionalen Dungeons ist regulär nur das Wurzelgewölbe vorgesehen.
  Höhere Dungeons erfordern den Testmodus in den Einstellungen.
  `startDungeon` und `dungeonHooks` organisieren Gegner, Schalter,
  Tore und Ausgang. Der Sieg über Gravorn schließt M02 ab und bringt
  das Wurzelgewölbe-Siegel sowie einen Titel.
- **Inventar und Begleiter** – Gegenstände sammeln, Waffen und Rüstung
  anlegen, Heiltränke verbrauchen, Reittier und Begleiter rufen.
  Siehe `addItem`, `equip`, `canRide` und `summonPet`.

### Steuerung

| Bereich | Eingaben |
| --- | --- |
| Bewegung | WASD oder Pfeile, Shift sprinten, Leertaste springen, V gehen, X sitzen |
| Kamera und Interaktion | Maus ziehen, Mausrad zoomen, E interagieren oder Dialog fortsetzen |
| Kampf | Tab oder Klick zum Zielen, T Grundangriff, 1–4 und Q Jobaktionen, G Waffe ziehen, H Heiltrank |
| Tiere | M Reittier, P Begleiter, K streicheln |
| Oberfläche | C Charakter, I Inventar, J Questbuch, L Chronik, Esc Menü |

### Spielstand und weitere Prüfung

`save` schreibt in den lokalen Browserspeicher unter `ARCANUM_V27`.
Ohne V27-Spielstand kann das Spiel V26 oder V25 übernehmen, sofern
`ARCANUM_V27_RESET` dies nicht verhindert. Beim Laden eines im Dungeon
gespeicherten Spielstands erscheint die Figur wieder am Eintrittspunkt
in der Außenwelt. Abklingzeiten werden als Restdauer gespeichert.
Für Fortsetzungstests dasselbe Browserprofil, denselben Host und Port
verwenden. Für Neustart- und Migrationstests ein separates Profil nutzen.

`START_HIER.txt` berichtet über frühere Wegtests für 58 Gebäude sowie
Prüfungen von Prolog, Gondel und Portalen. Die JSON-Berichte sind
Momentaufnahmen. Die aktuelle Abnahme ist in `PRUEFBERICHT.md` dokumentiert.
