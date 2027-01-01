import type {Collection, Item} from '../collection/types';
import {game as fixtureGame} from '../collection/gameFixture';
import {adjacentShelf, boxSize, browseFieldOfView, coverSize, detailBox, detailCamera, detailFieldOfView, galleryViewportSize, pedestal, planPrototypeShelves, rack, rackHeight, rackWidth, shelfHalfAngle, shelfRingRadius, shortestTurn, slotKey, slotPosition, windowMullionAngles} from './prototypeLayout';

const collection: Collection = require('../../public/gamewall.json');

test.each([
  [390, 844, 390, 844],
  [393, 852, 394, 852],
  [390, 843, 390, 844],
  [393, 701, 394, 702],
  [0, 0, 0, 0],
])('uses an even shared renderer viewport for %i × %i CSS pixels', (width, height, expectedWidth, expectedHeight) => {
  expect(galleryViewportSize(width, height)).toEqual({width: expectedWidth, height: expectedHeight});
});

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

test('zooms in as the ring grows', () => {
  const aspect = 0.56;
  const expandedRadius = shelfRingRadius(Array(14).fill({columns: 3}));
  expect(browseFieldOfView(expandedRadius)).toBeLessThan(browseFieldOfView(rack.radius));
  expect(detailFieldOfView(aspect, expandedRadius)).toBeLessThanOrEqual(detailFieldOfView(aspect, rack.radius));
});

test('frames the shelf vertically even when the widest shelf extends beyond the portrait view', () => {
  const height = rackHeight();
  const cameraHeight = height / 2 + 0.14;
  const pitch = Math.atan2(height / 2 - cameraHeight, rack.radius);
  const halfFovTangent = Math.tan(browseFieldOfView(rack.radius) * Math.PI / 360);
  const viewY = (y: number) => {
    const offset = y - cameraHeight;
    const cameraY = offset * Math.cos(pitch) - rack.radius * Math.sin(pitch);
    const depth = rack.radius * Math.cos(pitch) + offset * Math.sin(pitch);
    return cameraY / (depth * halfFovTangent);
  };
  expect(viewY(0)).toBeGreaterThan(-1);
  expect(viewY(height)).toBeLessThan(1);
  expect(viewY(height) - viewY(0)).toBeGreaterThan(1.7);
  const visibleHalfWidth = halfFovTangent * 0.46 * rack.radius;
  expect(visibleHalfWidth).toBeLessThan(rackWidth(rack.maxColumns) / 2);
});

test.each([0.46, 0.56, 1.55, 1.86])('keeps the main shelf, box and pedestal in the detail frame at aspect ratio %f', aspect => {
  const columns = 5;
  const {height, distance, pitch} = detailCamera;
  const scale = Math.tan(detailFieldOfView(aspect, rack.radius) * Math.PI / 360);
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

test.each([1.5, 1.75, 1.86, 2.4])('keeps the same desktop detail lens at aspect ratio %f', aspect => {
  const radius = shelfRingRadius(planPrototypeShelves(collection));
  expect(detailFieldOfView(aspect, radius)).toBeCloseTo(67);
});

const cooperativeTag = {id: 2023, type: 'boardgamemechanic', value: 'Cooperative Game'};

function game(id: number, name: string, maxPlayers: number, overrides: Partial<Item> = {}): Item {
  return fixtureGame(id, {name, maxPlayers, weight_raw: 0, ...overrides});
}

test('sorts titles across rows regardless of player count', () => {
  const [shelf] = planPrototypeShelves([
    game(1, 'Zug', 2),
    game(2, 'Atlas', 8),
    game(3, 'Mitte', 4),
    game(4, 'Kartenspiel', 2),
    game(5, 'Rallye', 6),
    game(6, 'Burg', 5),
    game(7, 'Fehlende Daten', 0),
  ].map(item => ({...item, links: [cooperativeTag]})));
  expect(shelf.games.map(({name}) => name)).toEqual(['Atlas', 'Burg', 'Fehlende Daten', 'Kartenspiel', 'Mitte', 'Rallye', 'Zug']);
});

test('gives each placement a separate slot without leaving gaps between different player counts', () => {
  const daybreak = game(1, 'Daybreak', 4, {links: [cooperativeTag], weight_raw: 3});
  const crew = game(2, 'The Crew', 5, {links: [cooperativeTag]});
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
  const byId = new Set<number>();
  const radius = shelfRingRadius(shelves);
  for (const shelf of shelves) {
    expect(shelf.games.length).toBeLessThanOrEqual(rack.levels * shelf.columns);
    const next = adjacentShelf(shelves, shelf.id, 1);
    const separation = (next.angle - shelf.angle + 2 * Math.PI) % (2 * Math.PI);
    expect(separation - shelfHalfAngle(shelf.columns, radius) - shelfHalfAngle(next.columns, radius))
      .toBeCloseTo((2 * Math.PI - shelves.reduce((sum, entry) => sum + rackWidth(entry.columns) / radius, 0)) / shelves.length);
    if (!['D', 'F', 'K', 'P', 'S', 'W', 'X'].includes(shelf.areaId)) continue;
    for (const {id} of shelf.games) byId.add(id);
  }
  expect(byId).toEqual(new Set(collection.map(({id}) => id)));
  for (const areaId of Array.from(new Set(shelves.map(shelf => shelf.areaId)))) {
    const games = shelves.filter(shelf => shelf.areaId === areaId).flatMap(shelf => shelf.games);
    expect(new Set(games.map(game => game.id)).size).toBe(games.length);
    const titles = games.map(game => game.name);
    expect(titles).toEqual(titles.slice().sort(new Intl.Collator('de', {numeric: true, sensitivity: 'base'}).compare));
  }
});

test('allocates a fallback shelf for games without classifiable metadata', () => {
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
  const match = {...game(1, 'Passend', 4), links: [...links, links[0]]};
  const other = {...game(2, 'Falscher Typ', 4), links: [{...links[0], type: 'boardgamemechanic'}]};
  const shelves = planPrototypeShelves([match, other]);
  expect(shelves[0].id).toBe('X1');
  expect(shelves.slice(1).map(({name, games}) => [name, games])).toEqual(
    ['Städtebau', 'Push Your Luck', 'Plättchenlegen', 'Stichspiele', 'Deck- & Poolbau']
      .map(name => [name, [match]]),
  );
});

test('replans the main areas as games are added, removed or reclassified', () => {
  const games = Array.from({length: 21}, (_, index) =>
    game(900001 + index, `Spiel ${index + 1}`, 4, {links: [cooperativeTag]}));
  const plan = planPrototypeShelves(games);
  expect(plan.map(shelf => [shelf.id, shelf.columns, shelf.games.length])).toEqual([
    ['K1', 5, 20], ['K2', 1, 1],
  ]);
  expect(planPrototypeShelves(games.slice(0, 4)).map(shelf => [shelf.id, shelf.columns, shelf.games.length]))
    .toEqual([['K1', 1, 4]]);
  const updated = {...games[0], links: [{id: 1030, type: 'boardgamecategory', value: 'Party Game'}]};
  expect(planPrototypeShelves([updated]).map(shelf => [shelf.id, shelf.angle, shelf.games[0].id]))
    .toEqual([['P1', 0, updated.id]]);
  expect(planPrototypeShelves([]).map(shelf => [shelf.id, shelf.games])).toEqual([['X1', []]]);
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
