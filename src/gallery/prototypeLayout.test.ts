import type {Collection, Item} from '../collection/types';
import {adjacentShelf, boxSize, cameraFieldOfView, coverSize, detailBox, detailCamera, pedestal, planPrototypeShelves, rack, rackHeight, rackWidth, shelfHalfAngle, shelfRingRadius, shortestTurn, slotKey, slotPosition, windowMullionAngles} from './prototypeLayout';

const collection: Collection = require('../../public/gamewall.json');

test('proportionally scales all cover formats to a 30 cm long edge', () => {
  expect(coverSize(400, 400)).toEqual({width: 0.3, height: 0.3});
  expect(coverSize(600, 400)).toEqual({width: 0.3, height: 0.2});
  expect(coverSize(400, 600)).toEqual({width: 0.2, height: 0.3});
  expect(rack.clearOpening - boxSize.longEdge).toBeCloseTo(0.1);
});

test.each([1, 2, 3, 4, 5])('keeps four rows of 40 cm openings with %i columns', columns => {
  const position = (slot: number) => slotPosition(slot, columns);
  expect(position(columns - 1).x - position(0).x + rack.clearOpening + 2 * rack.divider).toBeCloseTo(rackWidth(columns));
  expect(position(0).bottom - position(columns).bottom - rack.board).toBeCloseTo(0.4);
  expect(position(columns).bottom - position(2 * columns).bottom - rack.board).toBeCloseTo(0.4);
  expect(position(2 * columns).bottom - position(3 * columns).bottom - rack.board).toBeCloseTo(0.4);
  expect(position(3 * columns).bottom).toBeCloseTo(rack.lowerOpening);
  expect(rackHeight()).toBeCloseTo(2.185);
});

test.each([0.56, 1.75])('zooms in as the ring grows at aspect ratio %f', aspect => {
  const original = cameraFieldOfView(aspect, rack.radius, 3);
  const expanded = cameraFieldOfView(aspect, shelfRingRadius(Array(14).fill({columns: 3})), 3);
  expect(expanded.browse).toBeLessThan(original.browse);
  expect(expanded.detail).toBeLessThanOrEqual(original.detail);
});

test('widens the portrait browse view for a wide shelf', () => {
  const narrow = cameraFieldOfView(0.56, rack.radius, 1);
  const wide = cameraFieldOfView(0.56, rack.radius, 5);
  expect(wide.browse).toBeGreaterThan(narrow.browse);
});

test.each([0.46, 0.56, 1.55, 1.86])('keeps the main shelf, box and pedestal in the detail frame at aspect ratio %f', aspect => {
  const columns = 5;
  const {height, distance, pitch} = detailCamera;
  const scale = Math.tan(cameraFieldOfView(aspect, rack.radius, columns).detail * Math.PI / 360);
  function expectInFrame(x: number, y: number, depth: number) {
    const cameraY = (y - height) * Math.cos(pitch) - depth * Math.sin(pitch);
    const cameraDepth = depth * Math.cos(pitch) + (y - height) * Math.sin(pitch);
    expect(Math.abs(x) / (cameraDepth * scale * aspect)).toBeLessThan(0.97);
    expect(Math.abs(cameraY) / (cameraDepth * scale)).toBeLessThan(0.97);
  }
  const shelfDepth = rack.radius + distance;
  const shelfHalfWidth = rackWidth(columns) / 2;
  expectInFrame(shelfHalfWidth, rackHeight() + 0.01, shelfDepth);
  expectInFrame(shelfHalfWidth, 0, shelfDepth);
  expectInFrame(0, 0, distance - pedestal.radius);
  expectInFrame(pedestal.radius, pedestal.height, distance);
  const enlargedSide = boxSize.longEdge * detailBox.scale;
  const enlargedDepth = boxSize.depth * detailBox.scale;
  const halfWidth = (enlargedSide * Math.cos(detailBox.yaw) + enlargedDepth * Math.abs(Math.sin(detailBox.yaw))) / 2;
  const halfDepth = (enlargedDepth * Math.cos(detailBox.yaw) + enlargedSide * Math.abs(Math.sin(detailBox.yaw))) / 2;
  expectInFrame(halfWidth, pedestal.height + enlargedSide, distance - halfDepth);
  expectInFrame(halfWidth, pedestal.height, distance - halfDepth);
});

test('adds room for wide neighboring shelves on desktop without shrinking the portrait subject', () => {
  const neighbors = [{angle: -0.92, columns: 5}, {angle: 0.79, columns: 4}];
  const desktop = cameraFieldOfView(1.75, rack.radius, 2);
  const portrait = cameraFieldOfView(0.56, rack.radius, 2);
  expect(cameraFieldOfView(1.75, rack.radius, 2, neighbors).detail).toBeGreaterThan(desktop.detail);
  expect(cameraFieldOfView(0.56, rack.radius, 2, neighbors).detail).toBe(portrait.detail);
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
  const radius = shelfRingRadius(shelves);
  for (const shelf of shelves) {
    expect(shelf.games.length).toBeLessThanOrEqual(rack.levels * shelf.columns);
    const next = adjacentShelf(shelves, shelf.id, 1);
    const separation = (next.angle - shelf.angle + 2 * Math.PI) % (2 * Math.PI);
    expect(separation - shelfHalfAngle(shelf.columns, radius) - shelfHalfAngle(next.columns, radius))
      .toBeCloseTo((2 * Math.PI - shelves.reduce((sum, entry) => sum + rackWidth(entry.columns) / radius, 0)) / shelves.length);
    if (!['D', 'F', 'K', 'P', 'S', 'W', 'X'].includes(shelf.areaId)) continue;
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
    columns: 1, games: [added],
  }]);
});

test('fills the five BGG areas by tag ID and type, including overlapping placements', () => {
  const links: Item['links'] = [
    {id: 1029, type: 'boardgamecategory', value: 'Städtebau'},
    ...[2661, 2002, 2009, 2664].map(id => ({id, type: 'boardgamemechanic', value: String(id)})),
  ];
  const match = {...game(413246, 'Passend', 4), links: [...links, links[0]]};
  const other = {...game(334986, 'Falscher Typ', 4), links: [{...links[0], type: 'boardgamemechanic'}]};
  const shelves = planPrototypeShelves([match, other]);
  expect(shelves.slice(0, 2).map(shelf => shelf.id)).toEqual(['K1', 'S1']);
  expect(shelves.slice(2).map(({name, games}) => [name, games])).toEqual(
    ['Städtebau', 'Push Your Luck', 'Plättchenlegen', 'Stichspiele', 'Deck- & Poolbau']
      .map(name => [name, [match]]),
  );
});

test.each<[number, number[]]>([[1, [1]], [4, [1]], [5, [2]], [9, [3]], [13, [4]], [17, [5]], [20, [5]], [21, [5, 1]]])(
  'uses the required number of columns for %i matches, with at most five per shelf', (count, columns) => {
    const games = Array.from({length: count}, (_, index): Item => ({
      ...game(index + 1, `Spiel ${index + 1}`, 4),
      links: [{id: 2661, type: 'boardgamemechanic', value: 'Push Your Luck'}],
    }));
    const shelves = planPrototypeShelves(games).filter(shelf => shelf.areaName === 'Push Your Luck');
    expect(shelves.map(shelf => shelf.columns)).toEqual(columns);
    expect(shelves.flatMap(shelf => shelf.games)).toEqual(games);
  },
);

test('takes the shorter turn across the full circle', () => {
  expect(shortestTurn(2 * Math.PI - 0.1, 0.1)).toBeCloseTo(0.2);
  expect(shortestTurn(-3 * Math.PI, 0.2)).toBeCloseTo(-Math.PI + 0.2);
});

test.each([4.52, 7.1])('spaces window mullions evenly across the full circle at radius %f', radius => {
  const angles = windowMullionAngles(radius);
  const turn = 2 * Math.PI;
  const spacing = turn / angles.length;
  expect(angles[0]).toBeCloseTo(spacing / 2);
  angles.forEach((angle, index) => {
    const next = angles[index + 1] ?? angles[0] + turn;
    expect(next - angle).toBeCloseTo(spacing);
  });
});
