import type {Collection, Item} from '../collection/types';
import {adjacentShelf, boxSize, cameraFieldOfView, coverSize, planPrototypeShelves, rack, rackHeight, shortestTurn, slotKey, slotPosition} from './prototypeLayout';

const collection: Collection = require('../../public/gamewall.json');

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

function game(id: number, name: string, maxPlayers: number): Item {
  return {id, name, maxPlayers} as Item;
}

test('sorts titles across rows regardless of player count', () => {
  const [shelf] = planPrototypeShelves([
    game(413246, 'Zug', 2),
    game(334986, 'Atlas', 8),
    game(333255, 'Mitte', 4),
    game(331265, 'Kartenspiel', 2),
    game(307002, 'Rallye', 6),
    game(121921, 'Burg', 5),
    game(228855, 'Fehlende Daten', 0),
  ]);
  expect(shelf.games.map(({name}) => name)).toEqual(['Atlas', 'Burg', 'Fehlende Daten', 'Kartenspiel', 'Mitte', 'Rallye', 'Zug']);
});

test('gives each placement a separate slot without leaving gaps between different player counts', () => {
  const daybreak = game(334986, 'Daybreak', 4);
  const crew = game(284083, 'The Crew', 5);
  const shelves = planPrototypeShelves([daybreak, crew]);
  const placements = shelves.flatMap(shelf => shelf.games.map(({id}, slot) => ({id, key: slotKey(shelf.id, slot)})));
  expect(placements).toEqual([
    {id: daybreak.id, key: 'K1:0'},
    {id: crew.id, key: 'K1:1'},
    {id: daybreak.id, key: 'S1:0'},
  ]);
});

test('places the full catalogue around the ring and preserves row order across shelves', () => {
  const shelves = planPrototypeShelves(collection);
  const first = shelves[0].id;
  const last = shelves[shelves.length - 1].id;
  expect(adjacentShelf(shelves, last, 1).id).toBe(first);
  expect(adjacentShelf(shelves, first, -1).id).toBe(last);
  const byId = new Map<number, number>();
  for (const shelf of shelves) {
    expect(shelf.games.length).toBeLessThanOrEqual(rack.levels * rack.columns);
    for (const {id} of shelf.games) byId.set(id, (byId.get(id) ?? 0) + 1);
  }
  const doublePlacements = [121921, 334986, 366013, 421006];
  expect(byId).toEqual(new Map(collection.map(({id}) => [id, doublePlacements.includes(id) ? 2 : 1])));
  for (const areaId of Array.from(new Set(shelves.map(shelf => shelf.areaId)))) {
    const titles = shelves.filter(shelf => shelf.areaId === areaId).flatMap(shelf => shelf.games.map(game => game.name));
    expect(titles).toEqual(titles.slice().sort(new Intl.Collator('de', {numeric: true, sensitivity: 'base'}).compare));
  }
});

test('allocates a shelf for games added since the editorial assignments', () => {
  const added = game(12, 'Neu', 5);
  const shelves = planPrototypeShelves([added]);
  expect(shelves).toEqual([{
    id: 'X1', areaId: 'X', name: 'Weitere Spiele', areaName: 'Weitere Spiele', angle: 0,
    games: [added],
  }]);
});

test('takes the shorter turn across the full circle', () => {
  expect(shortestTurn(2 * Math.PI - 0.1, 0.1)).toBeCloseTo(0.2);
  expect(shortestTurn(-3 * Math.PI, 0.2)).toBeCloseTo(-Math.PI + 0.2);
});
