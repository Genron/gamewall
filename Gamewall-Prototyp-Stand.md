# Gamewall – Stand des 3D-Prototyps

## Aufruf und Datenstand

Die Galerie ist auf dem lokalen Branch `feature/3d-gallery-prototype` in die bestehende Gamewall eingebunden. Nach `npm ci` und `npm start` führt **3D-Galerie** in der App-Leiste zum Prototyp. Der direkte Pfad lautet `/gamewall/?ansicht=3d`. Die 3D-Ansicht wird bei Bedarf nachgeladen. React 19, TypeScript und RMWC bilden die Oberfläche. Three.js rendert die Szene direkt.

Die Dateien `public/gamewall.json` und `public/links.json` stammen aus dem veröffentlichten Stand `d0e10f8` auf `gh-pages`. Die Galerie zeigt alle 59 Spiele auf 63 Regalplätzen. *Daybreak*, *Heat: Pedal to the Metal*, *Robinson Crusoe: Adventures on the Cursed Island* und *The Lord of the Rings: Duel for Middle-earth* haben je zwei Plätze.

## Szene und Bedienung

- Neun Regale im geschlossenen Ring mit je vier Ebenen und drei lichten **40 × 40 × 40 cm** grossen Fächern. **Familie und Gelegenheitsspiele**, **Party und Deduktion** und **Strategie** belegen je zwei benachbarte Regale. **Duelle**, **Kooperation** und **Wettrennen** belegen je eines. Die Bereichsschaltflächen springen ins jeweils erste Regal. Die Pfeile wechseln zum Nachbarregal.
- Die Titel stehen pro Bereich durchgehend alphabetisch, von links nach rechts und von oben nach unten über die Regalgrenzen hinweg. Der Personenfilter verwendet die Mindest- und Höchstzahl laut Verlag aus BGG.
- Die Front einer Schachtel übernimmt das Seitenverhältnis des BGG-Covers und skaliert die lange Kante auf **30 cm**. Die Tiefe beträgt im Prototyp einheitlich **6 cm**. Für die Seiten sind zum jeweiligen Cover passende Farben hinterlegt. Für die Podestansicht lädt die App das BGG-Originalcover nach.
- Beim Stöbern dreht sich die Kamera durch Ziehen, Wischen, Scrollen oder per Pfeiltaste. Der Bildausschnitt nutzt fast die gesamte Fensterhöhe und ist auch für mobiles Hochformat abgestimmt.
- Beim Öffnen fährt die Kamera rund **1,14 m** zurück und richtet sich frontal auf das Spiel. Die Schachtel bewegt sich gleichzeitig aufs mittige Podest. **Zurück ins Regal** oder **Escape** legt sie ins ausgewählte Ausgangsfach zurück. Bei reduzierter Bewegung wechselt die Ansicht direkt. Die Spieleauswahl bleibt über die Regalliste auch ohne WebGL bedienbar.
- Die Dropdowns für Personenzahl, maximale Spielzeit, Thema und Schwierigkeit dimmen die Lampen und Cover der übrigen Fächer. Passende Spiele bleiben an allen ihren Regalplätzen beleuchtet. Leere Fächer bleiben dunkel. Bei **Nächster Treffer** fährt die Schachtel zurück, während die Kamera zum nächsten passenden Fach schwenkt und die neue Schachtel aufs Podest fährt. Nach dem letzten Treffer beginnt die Runde wieder von vorn.
- Kulisse, Regale und Podest bestehen aus einfachen Geometrien. Die [Designreferenz](./Gamewall-Designreferenz.png) bleibt der Massstab für die spätere Ausarbeitung.

## Bekannte Darstellungsabweichung

Beim Öffnen von *Robinson Crusoe* wurde in einer Desktop-Ansicht im Wettrennen-Regal oben rechts die rote *Heat*-Schachtel mit Platzhaltertext statt Cover sichtbar. Die Schachtelgeometrie und der Platzhalter liegen in WebGL. Das Browserbild liegt als separate CSS-3D-Ebene darüber. Der sichtbare Platzhalter zeigt, dass diese Bildebene in der aufgezeichneten Ansicht fehlte. Der Bildausschnitt erklärt den Anschnitt am oberen Rand, aber nicht das fehlende Cover auf der noch sichtbaren Schachtel.

In isolierten Chrome-Prüfungen mit normaler und doppelter Pixeldichte wurde der sichtbare Teil des geladenen *Heat*-Covers gezeichnet. Der konkrete Auslöser in der gemeldeten Ansicht bleibt offen. Ein Cachefehler ist bislang unbestätigt.

## Prüfergebnisse und offene Etappen

- Produktionsbuild mit dem GitHub-Pages-Basispfad `/gamewall/` erfolgreich. Die automatisierte Suite umfasst 22 Jest- und 5 Node-Tests.
- In Chrome geprüft wurden Desktop und emuliertes mobiles Hochformat, direkter Aufruf, Drehung, Auswahl per Klick oder Touch, Podestfahrt, Rückkehr, Mehrfachplatzierung und reduzierte Bewegung.
- Der [Entwicklungsplan](./Gamewall-Entwicklungsplan.md) beschreibt die weiteren Etappen. Die [erste Regalbelegung für alle 59 Spiele](./Gamewall-Regalbelegung.md) dokumentiert die ursprünglichen Bereichszuordnungen.
