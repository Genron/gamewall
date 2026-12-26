# Gamewall – Stand des 3D-Prototyps

## Aufruf und Datenstand

Die Galerie ist auf dem lokalen Branch `feature/3d-gallery-prototype` in die bestehende Gamewall eingebunden. Nach `npm ci` und `npm start` führt **3D-Galerie** in der App-Leiste zum Prototyp. Der direkte Pfad lautet `/gamewall/?ansicht=3d`. Die 3D-Ansicht wird bei Bedarf nachgeladen. React 19, TypeScript und RMWC bilden die Oberfläche. Three.js rendert die Szene direkt.

Die Dateien `public/gamewall.json` und `public/links.json` stammen aus dem veröffentlichten Stand `d0e10f8` auf `gh-pages`. Die Galerie zeigt alle 59 Spiele auf 91 belegten Regalplätzen. Davon liegen 63 in den redaktionell zugeordneten Bereichen und 28 in den zusätzlichen BGG-Regalen. Ein Spiel kann in mehreren Regalen stehen.

## Szene und Bedienung

- Elf Regale bilden einen geschlossenen Ring. Jedes Regal hat vier Ebenen mit je nach Belegung einer bis fünf Spalten. Die lichten Fachmasse betragen **40 × 40 × 40 cm**. Zu den sechs Sammlungsbereichen kommen die BGG-Regale **Städtebau**, **Push Your Luck**, **Plättchenlegen**, **Stichspiele** und **Deck- & Poolbau**. Die Bereichsschaltflächen springen ins jeweils erste Regal. Die Pfeile wechseln zum Nachbarregal.
- Die Titel stehen pro Bereich durchgehend alphabetisch, von links nach rechts und von oben nach unten über die Regalgrenzen hinweg. Der Personenfilter verwendet die Mindest- und Höchstzahl laut Verlag aus BGG.
- Die Front einer Schachtel übernimmt das Seitenverhältnis des BGG-Covers und skaliert die lange Kante auf **30 cm**. Die Tiefe beträgt im Prototyp einheitlich **6 cm**. Für die Seiten sind zum jeweiligen Cover passende Farben hinterlegt. Für die Podestansicht lädt die App das BGG-Originalcover nach.
- Beim Stöbern dreht sich die Kamera durch Ziehen, Wischen, Scrollen oder per Pfeiltaste. Der Bildausschnitt nutzt fast die gesamte Fensterhöhe und ist auch für mobiles Hochformat abgestimmt.
- Beim Öffnen wächst die Szenenfläche. Die Kamera fährt rund **1,86 m** zurück und blickt mit engerem Bildwinkel fast waagerecht auf das Ausgangsregal. Die Schachtel wird für die Podestansicht so skaliert, dass sie trotz des grösseren Kameraabstands etwa gleich gross im Bild erscheint. Sie dreht sich dabei leicht, sodass auch ihre Tiefe sichtbar ist. Auf breiten Bildschirmen passen die Nachbarregale in den Ausschnitt. **Zurück ins Regal** oder **Escape** legt die Schachtel in ihrer normalen Grösse ins ausgewählte Ausgangsfach zurück. Bei reduzierter Bewegung wechselt die Ansicht direkt. Die Spieleauswahl bleibt über die Regalliste auch ohne WebGL bedienbar.
- Die Dropdowns für Personenzahl, maximale Spielzeit, Thema und Schwierigkeit dimmen die Lampen und Cover der übrigen Fächer. Passende Spiele bleiben an allen ihren Regalplätzen beleuchtet. Leere Fächer bleiben dunkel. Bei **Nächster Treffer** fährt die Schachtel zurück, während die Kamera zum nächsten passenden Fach schwenkt und die neue Schachtel aufs Podest fährt. Nach dem letzten Treffer beginnt die Runde wieder von vorn.
- Warme weisse Regale, weiches Tageslicht und runde Fachlampen greifen die [Designreferenz](./Gamewall-Designreferenz.png) auf. Hinter der Fensterfront liegt ein [Gartenpanorama](./public/gallery-garden.jpg). Das Steinpodest misst **116 cm** im Durchmesser und **11 cm** in der Höhe. Der Bodenring misst knapp **2 m** im Durchmesser.

## Bekannte Darstellungsabweichungen

Beim Öffnen von *Robinson Crusoe* wurde in einer Desktop-Ansicht im Wettrennen-Regal oben rechts die rote *Heat*-Schachtel mit Platzhaltertext statt Cover sichtbar. Die Schachtelgeometrie und der Platzhalter liegen in WebGL. Das Browserbild liegt als separate CSS-3D-Ebene darüber. Der sichtbare Platzhalter zeigt, dass diese Bildebene in der aufgezeichneten Ansicht fehlte. Der Bildausschnitt erklärt den Anschnitt am oberen Rand, aber nicht das fehlende Cover auf der noch sichtbaren Schachtel.

In isolierten Chrome-Prüfungen mit normaler und doppelter Pixeldichte wurde der sichtbare Teil des geladenen *Heat*-Covers gezeichnet. Der konkrete Auslöser in der gemeldeten Ansicht bleibt offen. Ein Cachefehler ist bislang unbestätigt.

Beim Öffnen der Detailansicht vergrössert sich die Szenenfläche sofort. Der Browser scrollt bei Bedarf nach, damit die grössere Ansicht sichtbar wird. Dadurch kann der Wechsel als Sprung auffallen.

## Prüfergebnisse und offene Etappen

- Produktionsbuild mit dem GitHub-Pages-Basispfad `/gamewall/` erfolgreich. Die automatisierte Suite umfasst 42 Jest- und 5 Node-Tests.
- Für diesen Stand wurden in Chrome der direkte Aufruf, der Rundgang durch alle elf Regale, die Podestansicht mit *The Crew*, der Trefferwechsel und die Rückkehr ins Regal geprüft. Der Vergleich mit der Vorlage erfolgte am Desktop und wurde durch eine Prüfung im emulierten mobilen Hochformat ergänzt.
- Der [Entwicklungsplan](./Gamewall-Entwicklungsplan.md) beschreibt die weiteren Etappen. Die [erste Regalbelegung für alle 59 Spiele](./Gamewall-Regalbelegung.md) dokumentiert die ursprünglichen Bereichszuordnungen.
