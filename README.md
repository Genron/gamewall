# Gamewall

Gamewall visualisiert meine Brettspielsammlung aus BoardGameGeek. Die Galerie läuft auf [GitHub Pages](https://genron.github.io/gamewall/).

## Entwicklung

Node.js 25 entspricht der Version in GitHub Actions.

- `npm ci` installiert die Abhängigkeiten.
- `npm start` startet die App mit den eingecheckten Sammlungsdaten.
- `npm run test:ci` prüft Frontend und BGG-Import mit lokalen Testdaten.
- `npm run build` erzeugt den Produktionsbuild in `build/` für `/gamewall/`.

Der optionale Import mit `node scripts/fetchCollection.js` benötigt `USER_NAME` und `BEARER_TOKEN` in der Umgebung und aktualisiert `public/gamewall.json` und `public/links.json`. GitHub Actions importiert auf `main` und veröffentlicht den Build in `gh-pages`. Pull Requests werden mit den eingecheckten Daten geprüft.

Der Import ermittelt die Schachtelfarben automatisch anhand der Cover und benötigt dafür FFmpeg im Suchpfad. Mit `npm run covers:refresh` lassen sich die Farben für die vorhandene Sammlung ohne erneuten BoardGameGeek-Import aktualisieren.

[AGENTS.md](AGENTS.md) enthält die Einstiegspunkte für Änderungen.
