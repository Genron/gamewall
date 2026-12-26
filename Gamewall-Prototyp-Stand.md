# Gamewall – Stand des 3D-Prototyps

## Aufruf und Datenstand

Die Galerie ist auf dem lokalen Branch `feature/3d-gallery-prototype` in die bestehende Gamewall eingebunden. Nach `npm ci` und `npm start` führt **3D-Galerie** in der App-Leiste zum Prototyp. Der direkte Pfad lautet `/gamewall/?ansicht=3d`. Die 3D-Ansicht wird bei Bedarf nachgeladen. React 19, TypeScript und RMWC bilden die Oberfläche. Three.js rendert die Szene direkt.

Die Dateien `public/gamewall.json` und `public/links.json` stammen aus dem veröffentlichten Stand `d0e10f8` auf `gh-pages`. Die Sammlung enthält 59 Spiele. Der Prototyp zeigt davon 17 verschiedene Spiele auf 19 Regalplätzen. *Daybreak* und *Heat: Pedal to the Metal* haben je zwei Plätze.

## Szene und Bedienung

- Drei Regale für **Strategie**, **Kooperation** und **Wettrennen** mit je vier Ebenen und drei lichten **40 × 40 × 40 cm** grossen Fächern. Die angezeigte Regalgruppe wird über die Blickrichtung oder die Bereichsschaltflächen gewählt.
- Die Ebenen gruppieren nach der maximalen Personenzahl laut Verlag. Der Personenfilter verwendet die zugehörige Mindest- und Höchstzahl aus BGG. Innerhalb der Gruppen stehen die Titel alphabetisch. Jede belegte Reihe trägt unten ihr Spielergruppen-Schild, auch bei aufeinanderfolgenden Reihen derselben Gruppe.
- Die Front einer Schachtel übernimmt das Seitenverhältnis des BGG-Covers und skaliert die lange Kante auf **30 cm**. Die Tiefe beträgt im Prototyp einheitlich **6 cm**. Für die Seiten sind zum jeweiligen Cover passende Farben hinterlegt. Für die Podestansicht lädt die App das BGG-Originalcover nach.
- Beim Stöbern dreht sich die Kamera durch Ziehen, Wischen, Scrollen oder per Pfeiltaste. Der Bildausschnitt nutzt fast die gesamte Fensterhöhe und ist auch für mobiles Hochformat abgestimmt.
- Beim Öffnen fährt die Kamera rund **1,14 m** zurück und richtet sich frontal auf das Spiel. Die Schachtel bewegt sich gleichzeitig aufs mittige Podest. **Zurück ins Regal** oder **Escape** legt sie ins ausgewählte Ausgangsfach zurück. Bei reduzierter Bewegung wechselt die Ansicht direkt. Die Spieleauswahl bleibt über die Regalliste auch ohne WebGL bedienbar.
- Die Dropdowns für Personenzahl, maximale Spielzeit, Thema und Schwierigkeit dimmen die Lampen und Cover der übrigen Fächer. Passende Spiele bleiben an allen ihren Regalplätzen beleuchtet. Leere Fächer bleiben dunkel. Bei **Nächster Treffer** fährt die Schachtel zurück, während die Kamera zum nächsten passenden Fach schwenkt und die neue Schachtel aufs Podest fährt. Nach dem letzten Treffer beginnt die Runde wieder von vorn.
- Kulisse, Regale und Podest bestehen aus einfachen Geometrien. Die [Designreferenz](./Gamewall-Designreferenz.png) bleibt der Massstab für die spätere Ausarbeitung.

## Bekannte Darstellungsabweichung

Beim Öffnen von *Robinson Crusoe* wurde in einer Desktop-Ansicht im Wettrennen-Regal oben rechts die rote *Heat*-Schachtel mit Platzhaltertext statt Cover sichtbar. Die Schachtelgeometrie und der Platzhalter liegen in WebGL. Das Browserbild liegt als separate CSS-3D-Ebene darüber. Der sichtbare Platzhalter zeigt, dass diese Bildebene in der aufgezeichneten Ansicht fehlte. Der Bildausschnitt erklärt den Anschnitt am oberen Rand, aber nicht das fehlende Cover auf der noch sichtbaren Schachtel.

In isolierten Chrome-Prüfungen mit normaler und doppelter Pixeldichte wurde der sichtbare Teil des geladenen *Heat*-Covers gezeichnet. Der konkrete Auslöser in der gemeldeten Ansicht bleibt offen. Ein Cachefehler ist bislang unbestätigt.

## Prüfergebnisse und offene Etappen

- Produktionsbuild mit dem GitHub-Pages-Basispfad `/gamewall/` erfolgreich. Die automatisierte Suite umfasst 20 Jest- und 5 Node-Tests.
- In Chrome geprüft wurden Desktop und emuliertes mobiles Hochformat, direkter Aufruf, Drehung, Auswahl per Klick oder Touch, Podestfahrt, Rückkehr, Mehrfachplatzierung, reduzierte Bewegung und Reihenbeschriftung.
- Der [Entwicklungsplan](./Gamewall-Entwicklungsplan.md) beschreibt die weiteren Etappen. Die [erste Regalbelegung für alle 59 Spiele](./Gamewall-Regalbelegung.md) dokumentiert den ursprünglichen Aufbau mit zwei Ebenen. Die vollständige Übertragung auf vier Ebenen mit Spielergruppen steht aus.
