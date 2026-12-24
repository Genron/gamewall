import type {Item} from '../collection/types';
import {boxSize, cameraFieldOfView, coverSize, groupPlayerRows, planPrototypeShelves, rack, rackHeight, shortestTurn, slotKey, slotPosition} from './prototypeLayout';

test('proportionally scales all cover formats to a 30 cm long edge', () => {
  expect(coverSize(400, 400)).toEqual({width: 0.3, height: 0.3});
  expect(coverSize(600, 400)).toEqual({width: 0.3, height: 0.2});
  expect(coverSize(400, 600)).toEqual({width: 0.2, height: 0.3});
  expect(rack.clearOpening - boxSize.longEdge).toBeCloseTo(0.1);
});

test('stacks four 40 cm high openings and keeps three 40 cm openings across', () => {
  expect(slotPosition(1).x - slotPosition(0).x - rack.divider).toBeCloseTo(0.4);
  expect(slotPosition(0).bottom - slotPosition(3).bottom - rack.board).toBeCloseTo(0.4);
  expect(slotPosition(3).bottom - slotPosition(6).bottom - rack.board).toBeCloseTo(0.4);
  expect(slotPosition(6).bottom - slotPosition(9).bottom - rack.board).toBeCloseTo(0.4);
  expect(slotPosition(9).bottom).toBeCloseTo(rack.lowerOpening);
  expect(rackHeight(4)).toBeCloseTo(2.185);
});

test('frames the full rack on portrait screens and narrows the view for the pedestal', () => {
  const portrait = cameraFieldOfView(0.56);
  const landscape = cameraFieldOfView(1.75);
  expect(portrait.browse).toBeGreaterThan(landscape.browse);
  expect(portrait.detail).toBeLessThan(portrait.browse);
  expect(landscape.detail).toBeLessThan(landscape.browse);
});

function game(id: number, name: string, bestPlayers_numeric: number[], maxPlayers: number): Item {
  return {id, name, bestPlayers_numeric, maxPlayers} as Item;
}

test('groups by the highest recommendation and continues alphabetically across row boundaries', () => {
  const rows = groupPlayerRows([
    game(1, 'Zug', [1, 2], 4),
    game(2, 'Atlas', [2], 4),
    game(3, 'Mitte', [], 2),
    game(4, 'Kartenspiel', [2], 3),
    game(5, 'Rallye', [4, 5, 6], 6),
    game(6, 'Burg', [3, 4], 5),
    game(7, 'Fehlende Daten', [], 0),
  ]);
  expect(rows.map(row => [row.label, row.games.map(({name}) => name)])).toEqual([
    ['1–2 Personen', ['Atlas', 'Kartenspiel', 'Mitte']],
    ['1–2 Personen', ['Zug']],
    ['3–4 Personen', ['Burg']],
    ['5–6 Personen', ['Rallye']],
    ['Spielerzahl offen', ['Fehlende Daten']],
  ]);
});

test('gives each placement a separate slot and starts each group on its own level', () => {
  const daybreak = game(334986, 'Daybreak', [2], 4);
  const crew = game(284083, 'The Crew', [4], 5);
  const shelves = planPrototypeShelves([daybreak, crew]);
  const placements = shelves.flatMap(shelf => shelf.rows.flatMap(({games}, row) => (
    games.map(({id}, column) => ({id, key: slotKey(shelf.id, row * rack.columns + column)}))
  )));
  expect(placements).toEqual([
    {id: daybreak.id, key: 'S1:0'},
    {id: daybreak.id, key: 'K1:0'},
    {id: crew.id, key: 'K1:3'},
  ]);
});

test('takes the shorter turn across the full circle', () => {
  expect(shortestTurn(2 * Math.PI - 0.1, 0.1)).toBeCloseTo(0.2);
  expect(shortestTurn(-3 * Math.PI, 0.2)).toBeCloseTo(-Math.PI + 0.2);
});
