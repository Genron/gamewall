# Gamewall – Erste Regalbelegung

Stand der Sammlung ist der Deploy `d0e10f8` auf `gh-pages`. Die Daten in `public/gamewall.json` enthalten **59 Spiele**. Vier davon stehen in je zwei Bereichen. Im ursprünglichen Entwurf ergab das **63 belegte und 17 freie Fächer in zehn Regalen**.

Die Zuordnung orientiert sich an den BGG-Kategorien, Mechaniken und Spielerzahlen sowie an den Beispielen im Entwicklungsplan. Unter **Duelle** stehen Spiele für genau zwei Personen. **Wettrennen** umfasst Spiele mit einem Rennen als Thema oder zentralem Spielziel. **Kooperation** schliesst bei *Port Royal: Big Box* den kooperativen Spielmodus ein. Grenzfälle sind redaktionell eingeordnet. Die Regalplätze sind unabhängig von aktiven Filtern.

**Aktuelle 3D-Galerie.** Die Regalbelegung wird bei jedem Laden aus den BGG-Metadaten der aktuellen Sammlung neu berechnet. Die unten dokumentierten redaktionellen Zuordnungen sind nur noch ein historischer Entwurf. Jedes Regal hat vier Ebenen und je nach Belegung eine bis fünf Spalten. Spiele werden innerhalb eines Bereichs alphabetisch sortiert, und bei Platzmangel entsteht ein weiteres Regal.

Die Regeln in `src/gallery/galleryAreas.ts` verwenden keine fest hinterlegten Spielidentifikatoren:

- **Duelle:** genau zwei Personen.
- **Kooperation:** Mechanik Cooperative Game.
- **Party und Deduktion:** Kategorie Party Game, ansonsten bei nicht kooperativen Spielen Deduktion, verdeckte Rollen, Verrat oder Wetten und Bluffen als Mechanik.
- **Strategie:** keine Partyspiele; abstrakte Strategie, BGG-Schwierigkeit ab 2,2 oder ab 2,0 bei mindestens 45 Minuten Mindestspielzeit oder einer strategischen Mechanik (Gebietsmehrheit, Arbeitereinsatz, Netzwerkbau, Deck- und Poolbau oder Technologiebäume).
- **Wettrennen:** Kategorie Racing oder die Kombination Race und Track Movement.
- **Familie und Gelegenheitsspiele:** Kinderspiele oder Spiele mit bekannter Schwierigkeit unter 2,2, sofern kein spezifischerer Hauptbereich passt.
- **Weitere Spiele:** kein passender Hauptbereich (etwa bei fehlender Schwierigkeit).
- **Städtebau, Push Your Luck, Plättchenlegen, Stichspiele und Deck- & Poolbau:** passende BGG-Kategorie beziehungsweise Mechanik, zusätzlich zu den Hauptbereichen.

Mehrfachplatzierungen sind möglich; jedes Spiel wird pro Bereich höchstens einmal platziert. Die Regeln sind bewusst Näherungen, weil BGG-Metadaten nicht alle redaktionellen Grenzfälle eindeutig entscheiden.

## Regalring

Die Winkel laufen im Grundriss im Uhrzeigersinn. Alle Regale sind zur Mitte ausgerichtet. Von W1 geht es weiter zu D1. Zusammengehörige Regale stehen nebeneinander.

| Winkel | Regal | Bereich | Belegt | Frei |
| ---: | --- | --- | ---: | ---: |
| 0° | D1 | Duelle | 4 | 4 |
| 36° | F1 | Familie und Gelegenheitsspiele | 8 | 0 |
| 72° | F2 | Familie und Gelegenheitsspiele | 8 | 0 |
| 108° | F3 | Familie und Gelegenheitsspiele | 3 | 5 |
| 144° | K1 | Kooperation | 8 | 0 |
| 180° | P1 | Party und Deduktion | 8 | 0 |
| 216° | P2 | Party und Deduktion | 7 | 1 |
| 252° | S1 | Strategie | 8 | 0 |
| 288° | S2 | Strategie | 7 | 1 |
| 324° | W1 | Wettrennen | 2 | 6 |

### Vorläufige Masse für den räumlichen Test

| Element | Ansatz |
| --- | --- |
| Regalmodul | 176 × 119 × 45 cm (Breite × Höhe × Tiefe) als vorläufiges Aussenmass, vier Fächer pro Ebene und zwei Ebenen |
| Lichte Fachmasse | 40 × 40 × 40 cm (Breite × Höhe × Tiefe) für frontal gezeigte Schachteln |
| Schachteln im Prototyp | 30 cm an der langen Kante der Front. Die kurze Kante folgt dem Cover-Seitenverhältnis. Quadratische Schachteln haben eine Front von 30 × 30 cm. Als separaten Startwert 6 cm einheitliche Tiefe verwenden. |
| Ring | 3,10 m von der Mitte bis zu den Regalfronten, 36° zwischen benachbarten Regalen und rund 24 cm zwischen ihren inneren Vorderkanten |
| Podest und Kamera | Podest mittig mit 1,10 m Durchmesser und 35 cm Höhe. Kamerastand beim Stöbern mittig, für die Detailansicht einen Rückweg von ca. 1,40 m und eine leichte Abwärtsneigung erproben. Bei voller Rückfahrt bleiben radial ca. 1,70 m bis zur nächsten Regalfront. |
| Bildausschnitt | Mit ca. 80° horizontalem Blickwinkel beginnen und im Prototyp prüfen, wie viel von den beiden Nachbarregalen sichtbar und lesbar bleibt. |

Die Abstände ergeben sich aus zehn gleichmässig am Kreis angeordneten, tangentialen Regalfronten. Die 30 cm für die lange Schachtelkante und die lichten Fachmasse von 40 cm sind die Planungsgrundlage. Aussenmasse, Ringradius und Schachteltiefe sind Startwerte für den Grobaufbau. Für die Schachtelfront die Pixelbreite und Pixelhöhe des Covers mit demselben Faktor skalieren. Der Faktor ist 30 cm geteilt durch die längere Bildkante in Pixeln. Eine mittig platzierte quadratische Schachtel hat damit links und rechts je 5 cm Platz. Bei Hoch- und Querformaten bleibt das Seitenverhältnis erhalten. Im Grobaufbau die Lesbarkeit und die Übergänge zur Schachtelseite an allen drei Formaten prüfen.

## Mehrfachplatzierungen

| Spiel | BGG-ID | Regal · Ebene/Fach |
| --- | ---: | --- |
| Daybreak | 334986 | K1 · 1/2 und S1 · 1/4 |
| Heat: Pedal to the Metal | 366013 | S1 · 2/3 und W1 · 1/1 |
| Robinson Crusoe: Adventures on the Cursed Island | 121921 | K1 · 2/2 und S2 · 1/3 |
| The Lord of the Rings: Duel for Middle-earth | 421006 | D1 · 1/4 und S2 · 2/1 |

## Fachbelegung

Die Titel folgen pro Bereich dem Alphabet über die Regalgrenzen hinweg. Ebene 1 ist oben. Die Fächer 1 bis 4 laufen von links nach rechts. Die in der Tabelle fehlenden Fächer bleiben frei.

| Bereich | Regal | Ebene | Fach | Spiel | BGG-ID |
| --- | --- | ---: | ---: | --- | ---: |
| Duelle | D1 | 1 | 1 | Compile: Main 1 | 406652 |
| Duelle | D1 | 1 | 2 | Mindbug: First Contact | 345584 |
| Duelle | D1 | 1 | 3 | Onitama | 160477 |
| Duelle | D1 | 1 | 4 | The Lord of the Rings: Duel for Middle-earth | 421006 |
| Familie und Gelegenheitsspiele | F1 | 1 | 1 | 3 Chapters | 423517 |
| Familie und Gelegenheitsspiele | F1 | 1 | 2 | Alhambra | 6249 |
| Familie und Gelegenheitsspiele | F1 | 1 | 3 | Castle Combo | 416851 |
| Familie und Gelegenheitsspiele | F1 | 1 | 4 | Cheating Moth | 105593 |
| Familie und Gelegenheitsspiele | F1 | 2 | 1 | Colt Express | 158899 |
| Familie und Gelegenheitsspiele | F1 | 2 | 2 | Courtisans | 402283 |
| Familie und Gelegenheitsspiele | F1 | 2 | 3 | Deep Sea Adventure | 169654 |
| Familie und Gelegenheitsspiele | F1 | 2 | 4 | Diamant | 15512 |
| Familie und Gelegenheitsspiele | F2 | 1 | 1 | Future Me Problems | 360177 |
| Familie und Gelegenheitsspiele | F2 | 1 | 2 | King of Tokyo: Monster Box | 336755 |
| Familie und Gelegenheitsspiele | F2 | 1 | 3 | Monopoly Deal Card Game | 40398 |
| Familie und Gelegenheitsspiele | F2 | 1 | 4 | No Thanks! | 12942 |
| Familie und Gelegenheitsspiele | F2 | 2 | 1 | Ratjack | 414107 |
| Familie und Gelegenheitsspiele | F2 | 2 | 2 | Rebel Princess | 381249 |
| Familie und Gelegenheitsspiele | F2 | 2 | 3 | Spots | 372559 |
| Familie und Gelegenheitsspiele | F2 | 2 | 4 | Sushi Go Party! | 192291 |
| Familie und Gelegenheitsspiele | F3 | 1 | 1 | Tokaido | 123540 |
| Familie und Gelegenheitsspiele | F3 | 1 | 2 | UNO | 2223 |
| Familie und Gelegenheitsspiele | F3 | 1 | 3 | Virus! | 180020 |
| Kooperation | K1 | 1 | 1 | Bomb Busters | 413246 |
| Kooperation | K1 | 1 | 2 | Daybreak | 334986 |
| Kooperation | K1 | 1 | 3 | Keep the Heroes Out! | 333255 |
| Kooperation | K1 | 1 | 4 | Port Royal: Big Box | 331265 |
| Kooperation | K1 | 2 | 1 | Regicide | 307002 |
| Kooperation | K1 | 2 | 2 | Robinson Crusoe: Adventures on the Cursed Island | 121921 |
| Kooperation | K1 | 2 | 3 | Set a Watch | 228855 |
| Kooperation | K1 | 2 | 4 | The Crew: The Quest for Planet Nine | 284083 |
| Party und Deduktion | P1 | 1 | 1 | A Fake Artist Goes to New York | 135779 |
| Party und Deduktion | P1 | 1 | 2 | Blood on the Clocktower | 240980 |
| Party und Deduktion | P1 | 1 | 3 | Clue | 130592 |
| Party und Deduktion | P1 | 1 | 4 | Codenames | 178900 |
| Party und Deduktion | P1 | 2 | 1 | Coup | 131357 |
| Party und Deduktion | P1 | 2 | 2 | Excalibur | 434172 |
| Party und Deduktion | P1 | 2 | 3 | Exploding Kittens: Recipes for Disaster | 343282 |
| Party und Deduktion | P1 | 2 | 4 | Herd Mentality | 311322 |
| Party und Deduktion | P2 | 1 | 1 | Hit the Silk! | 331685 |
| Party und Deduktion | P2 | 1 | 2 | La Cuenta | 437581 |
| Party und Deduktion | P2 | 1 | 3 | Light Speed: Arena | 400498 |
| Party und Deduktion | P2 | 1 | 4 | Poker | 1115 |
| Party und Deduktion | P2 | 2 | 1 | Saboteur | 9220 |
| Party und Deduktion | P2 | 2 | 2 | Tempel des Schreckens | 206915 |
| Party und Deduktion | P2 | 2 | 3 | The Werewolves of Miller's Hollow | 25821 |
| Strategie | S1 | 1 | 1 | Almighty | 382158 |
| Strategie | S1 | 1 | 2 | Arcs | 359871 |
| Strategie | S1 | 1 | 3 | Clank!: Catacombs | 365717 |
| Strategie | S1 | 1 | 4 | Daybreak | 334986 |
| Strategie | S1 | 2 | 1 | Echoes of Time | 441850 |
| Strategie | S1 | 2 | 2 | Everdell | 199792 |
| Strategie | S1 | 2 | 3 | Heat: Pedal to the Metal | 366013 |
| Strategie | S1 | 2 | 4 | Libertalia: Winds of Galecrest | 356033 |
| Strategie | S2 | 1 | 1 | Munchkin | 1927 |
| Strategie | S2 | 1 | 2 | River of Gold | 399941 |
| Strategie | S2 | 1 | 3 | Robinson Crusoe: Adventures on the Cursed Island | 121921 |
| Strategie | S2 | 1 | 4 | The King's Dilemma | 245655 |
| Strategie | S2 | 2 | 1 | The Lord of the Rings: Duel for Middle-earth | 421006 |
| Strategie | S2 | 2 | 2 | Trash Poker | 465286 |
| Strategie | S2 | 2 | 3 | Villagers | 241724 |
| Wettrennen | W1 | 1 | 1 | Heat: Pedal to the Metal | 366013 |
| Wettrennen | W1 | 1 | 2 | Jamaica | 28023 |
