# Gamewall

Gamewall visualisiert eine persönliche Brettspielsammlung aus BoardGameGeek. Die deutschsprachige Galerie nutzt React 19, TypeScript und RMWC. Der Google Book Store diente als visuelle Orientierung. Die statische App läuft auf [GitHub Pages](https://genron.github.io/gamewall/) unter `/gamewall/`.

## Einstiegspunkte

| Änderung | Hier anfangen |
| --- | --- |
| React-Einstieg, App-Shell und Router | `src/index.tsx`, `src/app/App.tsx` |
| Galerie, Kategorien, Filter und Sortierung | `src/home/Home.tsx`, `src/home/gameFilters.ts` |
| Suche, Trefferreihenfolge und Such-CSS | `src/search/SearchDrawer.tsx`, `src/search/findGames.ts`, `src/search/SearchDrawer.css` |
| Laden, Typen und Anzeigen der Sammlungsdaten | `src/collection/useCollection.ts`, `src/collection/types.ts`, `src/collection/formatGame.ts` |
| Theme und globale CSS-Regeln | `src/app/theme-picker.tsx`, `src/styles.css`, `src/styles.ts` |
| BGG-Import | `scripts/fetchCollection.js`, `scripts/bgg/client.js`, `scripts/bgg/normalize.js` |
| CI und Deploy | `.github/workflows/build-and-deploy.yml` |

## Lokal arbeiten

- Nutze Node.js 25 wie in CI. `npm ci` installiert aus dem Lockfile. `npm start` startet die App, `npm run build` baut nach `build/`.
- `npm run test:ci` führt Jest und die Node-Tests für BGG aus. Für Frontend-Änderungen reicht häufig `npm test -- --watchAll=false --runInBand <Testdatei>`, für den Import `node --test scripts/bgg/import.test.js`.
- Start, Build und Tests verwenden eingecheckte Daten oder kleine Fixtures. Beginne bei den passenden Einstiegspunkten und folge deren Imports. Nutze für Datenfragen Typen und gezielt ausgewählte Datensätze.

## Architektur und Deployment

- Die App-Shell lädt `gamewall.json` und `links.json` relativ zu `PUBLIC_URL` und übergibt die Daten an Galerie und Suche. Halte Fachlogik wie Trefferreihenfolge und Filter unabhängig von React und RMWC. Prüfe bei Änderungen an Routing oder Assets den Produktionspfad `/gamewall/`.
- Der Node-Import ruft die offizielle BGG XML API 2 ab, normalisiert die Daten und aktualisiert die beiden JSON-Dateien unter `public/`. Ändere den JSON-Vertrag und seine Verbraucher gemeinsam. Rohdaten und ältere Exporte liegen unter `data/archive/`. CRA veröffentlicht den gesamten Inhalt von `public/`.
- BGG-Zugangsdaten `BEARER_TOKEN` und `USER_NAME` gehören in die Laufzeitumgebung des Imports. Pull Requests nach `main` prüfen Tests und Build mit den eingecheckten Daten. Auf `main` oder bei manueller Ausführung veröffentlicht GitHub Actions nach erfolgreichem Import und Build mit `peaceiris/actions-gh-pages@v4` in `gh-pages`.
- Erhalte bei Strukturänderungen Galerie, deutsche UI-Texte, Suche, Filter und Sortierung. Nutze die bestehenden RMWC-Komponenten und ergänze gezielte Regressionstests für geändertes Verhalten.
