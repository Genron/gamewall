# Gamewall – Entwicklungsplan

Die neue Gamewall zeigt die Sammlung in mehreren eigenständigen hellen Regalen, die nebeneinander einen geschlossenen Kreis bilden. Beim Stöbern steht die Kamera auf dem Podest in der Mitte der Galerie. Durch Scrollen, Ziehen oder Wischen drehst du den Blick durch die Regale. Regalschilder markieren die Bereiche. Die Regalebenen sind nach Spielergruppe beschriftet. Innerhalb einer Spielergruppe stehen die Spiele alphabetisch nach Titel. Die Filter schalten das Licht an den einzelnen Fächern. Wählst du ein Spiel, macht die Kamera einen Schritt zurück und die Schachtel wandert auf das nun sichtbare Podest.

## Freigegebene Designreferenz

[Gamewall-Designreferenz.png](./Gamewall-Designreferenz.png)

- **Ausstellungsraum:** Matte helle Oberflächen, ein niedriges Steinpodest und eine bodentiefe Glasfront. Dahinter liegt ein leicht weichgezeichneter Garten in gedämpften Grüntönen. Das diffuse Tageslicht sorgt für eine helle Grundstimmung. Die kräftigsten Farben kommen von den Spielcovern.
- **Regalring:** Zwei bis drei eigenständige Regale sind gleichzeitig im Blick, mit sichtbaren Abständen. Regale und Glasfront stehen fest im Raum. Beim Scrollen, Ziehen oder Wischen dreht sich die Kamera horizontal um ihre eigene Hochachse. Dadurch ziehen Regale, Fensterrahmen und Garten gemeinsam durchs Bild. Zehn Module mit je acht Fächern sind eine erste Rechengrösse. Anzahl, Fachaufteilung und Abstände ergeben sich aus der Belegung und dem räumlichen Test.
- **Licht und Fokus:** Passende Schachteln stehen in fokussiertem warmem Licht. Fächer ohne Treffer liegen in tieferem, neutralem Schatten. Cover und Titel bleiben im Streulicht erkennbar. Der Raum bleibt auch mit aktiven Filtern hell. Die ausgewählte Schachtel auf dem Podest ist der stärkste Blickfang. Das Podest ist ein festes Objekt in der Raummitte. Beim Stöbern liegt es ausserhalb des Bildes und beim Zurücktreten kommt es in den Fokus.
- **Bedienoberfläche:** Kompakte Filter und Trefferanzeige oben, Spielinformationen rechts, eine dezente Positionsanzeige für den Ring darunter. Die Referenz zeigt die Detailansicht mit einem Spiel auf dem Podest und dient als Vorlage für Komposition und Licht. Die tatsächliche Regalbelegung kommt aus den Spieldaten.

## Kostenlose Werkzeuge

| Aufgabe | Werkzeug | Einsatz |
|---|---|---|
| Kulisse und Modellierung | [Blender](https://www.blender.org/) | Regal, Podest, Beleuchtung und ein wiederverwendbares Schachtelmodell |
| Helles Holz, Stein und Umgebungslicht | [Poly Haven](https://polyhaven.com/) und [ambientCG](https://ambientcg.com/) | Materialien und Lichtbilder unter Creative Commons Zero |
| Interaktive Szene | [Three.js](https://threejs.org/) | Direkt in Gamewall eingebundene 3D-Szene mit Kamera, Beleuchtung und Schachtelanimation |
| Bedienoberfläche und Daten | React 19, TypeScript und RMWC aus dem bestehenden Projekt | Suche und Spieldaten weiterverwenden, Filter, Cover-Raster und Spieldetails als Weboberfläche umsetzen |
| Veröffentlichung | [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) | Bestehenden statischen Veröffentlichungsweg nutzen. Im kostenlosen Tarif für öffentliche Repositories verfügbar. |

Die erste Version kommt mit lokal erstellten Modellen, frei verfügbaren Materialien und statischen Dateien aus. Für die Spielecover prüfst du vor der Veröffentlichung die bestehende Bildquelle und deren Nutzungsbedingungen.

## Ordnung im Regal

Ein Spiel kann in mehreren passenden Bereichen stehen. *Heat* steht zum Beispiel unter **Strategie** und **Wettrennen**. Jedes Vorkommen hat ein eigenes Fach, nutzt aber dieselben Spieldaten und dieselben Coverdateien. Die folgende Einteilung ist ein Vorschlag für die erste Zuordnung.

| Bereich | Beispiel |
|---|---|
| Duelle | Onitama |
| Familie und Gelegenheitsspiele | Sushi Go Party! |
| Kooperation | Bomb Busters, Regicide, The Crew |
| Party und Deduktion | Blood on the Clocktower, Codenames |
| Strategie | Clank! Catacombs, Everdell, Heat |
| Wettrennen | Heat, Jamaica |

Regale eines Bereichs stehen nebeneinander. Innerhalb des Bereichs folgen die beschrifteten Ebenen aufsteigend nach Spielergruppe. Massgeblich ist die höchste von BGG empfohlene Spielerzahl, ersatzweise die höchste unterstützte Spielerzahl. Innerhalb einer Spielergruppe läuft das Alphabet über die Ebenen und Regalgrenzen hinweg weiter. Die Lesereihenfolge pro Regal geht auf jeder Ebene von links nach rechts, die Ebenen folgen von oben nach unten. Suche und Bereichsschilder helfen beim gezielten Sprung. Filter verändern die Anordnung nicht.

## Umsetzung

### 1. Sammlung auf die Regale verteilen

- Die aktuelle Sammlung aus der vorhandenen Datenquelle erfassen. Jedem Spiel seine passenden Bereiche und seine Spielergruppe zuweisen. Die Titel innerhalb der Spielergruppen alphabetisch ordnen. Mehrfach vorkommende Spiele über dieselbe Spielkennung mit ihren einzelnen Regalplätzen verknüpfen.
- Pro Bereich die nötigen Fächer zählen und die Titel auf konkrete Regale und Fachpositionen verteilen. Für jede Schachtelfront das Seitenverhältnis des Spielcovers übernehmen. Die lange Kante auf 30 cm skalieren und die kurze Kante proportional berechnen. Quadratische Schachteln haben damit eine Front von 30 × 30 cm. Pro Fach mit lichten Massen von 40 × 40 × 40 cm rechnen und aus der Belegung die Anzahl und Aufteilung der Regale ableiten.
- Die Belegung als Tabelle mit Bereich, Regal, Ebene, Fach und Spiel festhalten. Die Regale im Grundriss und als grobe räumliche Modelle im Kreis anordnen. Abstände zwischen den Regalen, Radius, Sichtachsen und Freiraum für den kurzen Kameraschritt anhand dieses Aufbaus bestimmen. Die Masse vor der detaillierten Modellierung festlegen.

**Abnahme:** Jedes Spiel hat mindestens ein zugeordnetes Fach. Mehrfachplatzierungen sind erfasst und innerhalb von Bereich und Spielergruppe alphabetisch eingeordnet. Anzahl, Unterteilung und Abstände der Regale sind anhand der vollständigen Belegung nachvollziehbar.

### 2. Galerie und Kamerabewegung erproben

- Im bestehenden Projekt einen separaten Entwicklungszweig anlegen. Einstiegspunkt, verfügbare Cover und bestehende Suche prüfen.
- Parallel zur Sammlungsaufteilung die Kamerafahrt mit drei groben Regalen, einem Podest und einer Schachtel erproben. Three.js dafür direkt in eine React-Komponente einbinden. Die Komponente gibt Filter- und Auswahländerungen an die Szene weiter. Kamera und Schachtel werden im Renderloop von Three.js animiert. Mit einfachen Formen prüfen, ob ein kurzer Rückwärtsschritt das Podest sichtbar macht und die Schachtel neben dem geöffneten Detailpanel genug Platz hat. Die Ergebnisse in den Grundriss und die Masse einfliessen lassen, bevor die Modelle ausgearbeitet werden.
- Früh ein einfaches Cover-Raster an die vorhandenen Spieldaten anbinden. Suche, Filter, Trefferzahl und Spielauswahl in gemeinsam genutzter TypeScript-Logik umsetzen, damit Raster und 3D-Galerie dieselben Ergebnisse liefern. Das Raster mit den vorhandenen Spieldetails bereits bedienbar machen, während Kamerafahrt und Beleuchtung erprobt werden.
- Ein helles Regalmodul anhand der festgelegten Fachaufteilung und das runde Steinpodest in Blender modellieren. Das Podest als räumliches Objekt fest in der Mitte platzieren. Die Fensterrahmen als einfache feste Raumgeometrie anlegen. Den Garten als statisches Panorama hinter den Fenstern darstellen, mit derselben Blickrichtung wie die Raumkamera. Die Module in Three.js im Kreis aufstellen und diffuses Tageslicht verwenden. Statische Lichtanteile nach Möglichkeit in die Materialien einarbeiten.
- Ein Schachtelmodell mit leichter Kantenrundung und Deckelfuge erstellen und als `.glb` exportieren. Das Spielcover proportional auf der Vorderseite abbilden und Breite und Höhe aus seinem Seitenverhältnis und der einheitlichen langen Kante berechnen. Die Schachteltiefe für den Prototyp separat als gemeinsamen Wert festlegen. Fehlende Seitenbilder zunächst aus Titel und Coverfarben gestalten.
- Im Vollbild-Prototyp drei Regale mit je vier Ebenen und drei 40-cm-Fächern pro Ebene aufstellen. Jede belegte Regalebene an der Unterkante mit ihrer Spielergruppe beschriften, auch wenn dieselbe Gruppe mehrere Ebenen belegt. Auf einem Hochformat-Bildschirm soll ein Regal gut lesbar ins Bild passen. Auf breiten Bildschirmen dürfen die Nachbarregale angeschnitten sichtbar bleiben. Die Kamera fürs Stöbern und für die Podestansicht separat einstellen, damit die Cover jeweils möglichst gross ins Bild kommen. Die Lesbarkeit der vier Ebenen prüfen, bevor die gesamte Belegung neu verteilt wird. Mindestens einen Titel in zwei Regalen platzieren, um Beleuchtung und Rückkehr zum Ausgangsfach zu prüfen. Pfeiltasten in der Regalansicht und Bereichsschaltflächen bieten denselben Zugriff wie Scrollen und Ziehen.

| Zustand | Kamera und Spiel |
|---|---|
| Stöbern | Die Kamera steht auf dem Podest in der Mitte und dreht sich am Ort. Regale, Fensterrahmen und Garten ziehen gemeinsam durchs Bild. Das Podest liegt ausserhalb des Blickwinkels. |
| Spiel öffnen | Beim Antippen einer Schachtel fährt die Kamera ein kurzes Stück rückwärts. Das Podest kommt ins Bild und in den Fokus. Gleichzeitig wandert die Schachtel aus dem gewählten Fach aufs Podest und die Spieldetails erscheinen. In der Endposition blickt die Kamera frontal auf die Schachtel. |
| Spiel zurücklegen | Die Schachtel wandert zurück in ihr Ausgangsfach, während die Kamera wieder nach vorn auf ihren Standpunkt auf dem Podest fährt. Das Podest verlässt den Blickwinkel und die Regale sind wieder im Fokus. |

**Abnahme:** Der Blick lässt sich um 360 Grad in beide Richtungen drehen. Jedes Regal ist erreichbar. Die Fensterrahmen gehen mit der Ansicht mit, und der Garten bleibt korrekt hinter der Glasfront. Nach einer vollen Drehung stimmt der Blick wieder mit dem Ausgangspunkt überein. Beim Öffnen und Zurücklegen laufen Kameraschritt und Schachtelbewegung synchron. Das Podest kommt durch die Kamerafahrt ins Bild und verlässt es bei der Rückkehr. Die Kamera bleibt auf ihrer kurzen Strecke frei von Kollisionen mit Regalen und Schachteln. Der Gartenblick wirkt zurückhaltend und die Cover sind die ersten Blickfänge.

### 3. Filtern und Auswählen

- Die Filter aus den vorhandenen Spieldaten berechnen. Gruppengrösse liegt innerhalb der unterstützten Spielerzahl. Eine bevorzugte Gruppengrösse erscheint als zusätzliche Empfehlung. Ein Zeitlimit berücksichtigt das obere Ende der Dauer. Spielart und Schwierigkeit stehen als weitere Filter zur Verfügung.
- Fehlende Werte bewusst behandeln. Ist ein Wert unbekannt, bleibt das Spiel ohne diesen Filter sichtbar. Bei einem aktiven Filter für den fehlenden Wert zählt es nicht als bestätigter Treffer.
- Pro Fach eine sichtbare Lampe vorsehen. Ohne Filter sind alle Fächer beleuchtet. Bei aktiven Filtern bleiben alle Vorkommen passender Spiele beleuchtet. Die übrigen Lampen dimmen aus. Nur die betroffenen Fachinnenräume und Cover gehen in einen tieferen Schatten über. Diffuses Tageslicht hält sie erkennbar. Den Lichteffekt pro Fach über leuchtende Materialien und eine lokale Aufhellung umsetzen. Die Helligkeit der Galerie und des Gartens bei Filterwechseln konstant halten.
- Die Trefferzahl über eindeutige Spielkennungen berechnen. **Nächster Treffer** richtet den Blick auf das nächste beleuchtete Fach eines Spiels, das in diesem Durchlauf noch nicht gezeigt wurde. Nach dem letzten Spiel beginnt der Durchlauf von vorn.
- **Zurück ins Regal** in den Spieldetails anbieten und Escape bei offener Detailansicht unterstützen. Die Schachtel kehrt in das Fach zurück, aus dem du sie ausgewählt hast. Andere Vorkommen bleiben in ihren Regalen. Das Zurücklegen startet dieselbe gemeinsame Rückbewegung von Schachtel und Kamera. Sie beginnt auch dann, wenn das Spiel aus der Filterauswahl fällt. Bei null Treffern das Zurücksetzen direkt anbieten.
- **Überrasch mich** gleichverteilt unter den passenden Spielen ziehen lassen. Wenn ein Spiel in mehreren Regalen steht, erhöht das seine Chance nicht. Filter und Auswahl als normale Webelemente umsetzen, damit Fokus, Tastatur und Screenreader unterstützt werden.

**Abnahme:** *The Crew* und *Bomb Busters* sind bei vier Personen, maximal 30 Minuten und kooperativer Spielart sichtbar. Ein Spiel mit 20–40 Minuten fällt beim Zeitlimit von 30 Minuten heraus. Steht ein passendes Spiel in zwei Regalen, leuchten beide Fächer und es zählt als ein Treffer. Die Schachtel kehrt nach dem Schliessen der Detailansicht an ihren Ausgangsplatz zurück. Wenn im sichtbaren Regalausschnitt genau ein Fach passt, fällt dieses sofort auf. Die Titel der übrigen Schachteln im selben Ausschnitt bleiben im Streulicht lesbar.

### 4. Sammlung anbinden und auf dem Handy testen

- Alle vorhandenen Spiele aus derselben Datenquelle anbinden und die geprüfte Regalbelegung übernehmen. Neuzugänge nach denselben Bereichs- und Sortierregeln einordnen. Cover und Geometrie pro Spiel laden und über seine Regalplätze hinweg wiederverwenden. Hohe Auflösungen für sichtbare und bald benötigte Fächer vorhalten. Mit allen Vorkommen prüfen, wie viele Fächer pro Regal lesbar bleiben, und bei Platzbedarf weitere Regalmodule einfügen.
- Die räumliche Galerie auch im Vollbild und im mobilen Hochformat prüfen. Das früh erstellte Cover-Raster als alternative Ansicht anbieten und anzeigen, wenn der Browser die räumliche Darstellung nicht laden kann. Bei reduzierter Bewegung ohne Kamerafahrt oder Schachtelanimation wechseln.
- Auf einem echten Handy und einem Desktopbrowser prüfen. Die Oberfläche soll reagieren, sobald die Daten da sind. Die räumliche Szene darf separat nachladen.

**Abnahme:** Die vollständige Sammlung lässt sich in beiden Ansichten durchsuchen. Filter, Spielinfos und Zufallsauswahl funktionieren mit Maus, Touch und Tastatur.

### 5. Veröffentlichen

- Die statische Website mit dem vorhandenen Veröffentlichungsprozess bauen. Unter dem Basispfad `/gamewall/` prüfen, ob Cover, Modelle und Skripte laden.
- Auf GitHub Pages veröffentlichen und die zentralen Abläufe auf der bereitgestellten Seite erneut testen. Den letzten funktionierenden Stand als Rücksprungpunkt festhalten.

## Visuelle Ausarbeitung nach dem 3D-Prototyp

Für diese Etappe ist der [dokumentierte 3D-Prototyp](./Gamewall-Prototyp-Stand.md) der Ausgangspunkt. Die Gestaltung orientiert sich an der [Designreferenz](./Gamewall-Designreferenz.png). Der erste Durchgang übernimmt die bestehende Fachaufteilung mit vier Ebenen und einer je Regal von der Belegung abhängigen Spaltenzahl.

| Schritt | Arbeiten | Abnahme |
| --- | --- | --- |
| 1. Raum, Regale und Podest | Weichgezeichnetes Gartenpanorama hinter bodentiefen Fensterrahmen, matter Boden mit eingelegtem Ring, helles Regalmodul mit Sockel, Deckleiste und gerundeten Schildern, rundes Steinpodest mit abgerundeter Kante. | Der Garten bleibt beim Drehen hinter der Fensterfront. Übergänge, Regalschilder und Podest wirken aus Regal- und Detailperspektive stimmig. Alle Fächer bleiben erreichbar. |
| 2. Licht und Schachteln | Diffuses Tageslicht, Kontaktschatten und warmes Fachlicht abstimmen. Schachtelkanten und Deckelfuge ausarbeiten. Den dokumentierten Ausfall des *Heat*-Covers bei der Podestfahrt nachstellen und korrigieren. | Passende Spiele fallen auf, gedimmte Cover bleiben erkennbar, die Schachtel auf dem Podest zieht den Blick an. |
| 3. Kamera und Komposition | Desktop-Ausschnitt mit zwei bis drei Regalen abstimmen. Platz für Podest und Infokarte schaffen. Im mobilen Hochformat ein gut lesbares Hauptregal und eine kompakte Detailansicht vorsehen. | Die Infokarte verdeckt die ausgewählte Schachtel auf Desktop und Handy nicht. |
| 4. Bedienoberfläche | Gamewall-Kopfzeile mit Wortmarke und Suche, kompakte Filter, Trefferanzeige und **Nächster Treffer**, Positionsanzeige für den Regalring und Detailkarte mit **Überrasch mich** und **Zurück ins Regal** umsetzen. | Suche, Filter, Trefferwechsel und Zufallsauswahl sind per Maus, Touch und Tastatur erreichbar. |
| 5. Visuelle Abnahme | Stöbern, Filter, null Treffer, Podestansicht und Rückkehr auf Desktop und einem Handy prüfen. Referenzvergleich mit *The Crew* auf dem Podest. Lange Titel, Mehrfachplatzierungen, reduzierte Bewegung und die Ansicht ohne WebGL prüfen. | Die zentralen Zustände sind visuell geprüft. Tests und Produktionsbuild für `/gamewall/` laufen durch. |

Der erste Durchgang von Schritt 1 ist im 3D-Prototyp umgesetzt. Fensterpfosten stehen zwischen den Regalen. Bodenring, Sockel, Deckleisten, Schilder und Podest sind als Three.js-Geometrien ausgearbeitet. Im lokalen Produktionsbuild wurde der Rundgang durch alle 11 Regale sowie die Auswahl und Rückkehr von *The Crew* in Chrome geprüft.

Beim Farbabgleich mit der Vorlage wurden die Regale auf warmes Weiss, der Garten auf ein helleres Olivgrün und das Raumlicht auf weicheres Tageslicht abgestimmt. Runde Fachlampen und ein lokaler Lichtverlauf heben passende Spiele hervor.

Die Detailkamera zeigt auf breiten Bildschirmen das ausgewählte Regal mit seinen Nachbarn. Sie verwendet mehr Abstand und einen engeren Bildwinkel, damit die Regale am Rand weniger verzerrt erscheinen. Das Podest misst 116 cm im Durchmesser und ist 11 cm hoch. Der Bodenring misst knapp 2 m im Durchmesser. Im mobilen Hochformat liegt die Infokarte unter der Szene, damit das Podest und die Schachtel vollständig sichtbar sind.

### Gartenpanorama

Das [Gartenpanorama](./public/gallery-garden.jpg) wurde mit dem integrierten ImageGen-Werkzeug erzeugt und als JPEG für die Galerie gespeichert. Der verwendete Prompt lautet:

> Generate one environment texture for an interactive 3D board game gallery. Wide seamless 360-degree cylindrical panoramic view from inside a garden, eye level, centered horizon. The whole image is only a slightly soft-focus garden in muted olive and sage green, with low greenery, broad deciduous tree silhouettes at varying distances and soft pale yellow-green overcast daylight peeking through. The garden should match the understated soft-focus view of a modern glazed showroom. Very low contrast and no sharp detail so game covers in front will dominate. Match the left and right edges in color, horizon height and shapes for invisible horizontal wrapping. Landscape, as wide as possible. No architecture, windows, paths, people, lettering or objects.

## Grobe Aufwandsschätzung

| Etappe | Geschätzter Aufwand für eine Person |
|---|---:|
| Sammlungsaufteilung und Massskizze | 1–2 Tage |
| Regalmodule, Beleuchtung und Kameraprototyp | 3–5 Tage |
| Filterbeleuchtung, Treffer-Navigation und Podest | 1–2 Tage |
| Sammlung, mobile Ansicht, Tests und Veröffentlichung | 2–3 Tage |

**Insgesamt 7–12 Arbeitstage**, unter der Annahme, dass die vorhandenen Spieldaten und Cover übernommen werden können. Die grösste Variable ist, wie nah Materialien, Licht und Schatten an den Bildentwurf herankommen sollen. Die Belegung für die gesamte Sammlung planen und die Kamerafahrt parallel mit einfachen Formen prüfen. Der erste Meilenstein ist eine bedienbare Szene mit drei Regalen, einem sichtbaren Filterwechsel und einer vollständigen Hin- und Rückbewegung von Kamera und Schachtel.
