import type {Item} from '../collection/types';
import {canApplyGalleryFilter, emptyGalleryFilters, findGalleryHits, galleryOptions, nextGalleryHit} from './galleryFilters';
import {planPrototypeShelves} from './prototypeLayout';

function game(id: number, overrides: Partial<Item> = {}): Item {
  return {
    id, name: String(id), minPlayers: 2, maxPlayers: 5, bestPlayers_numeric: [3],
    minPlayTime: 20, maxPlayTime: 30, weight: 'Mittel', weight_raw: 2,
    links: [
      {id: 1113, type: 'boardgamecategory', value: 'Space Exploration'},
      {id: 2023, type: 'boardgamemechanic', value: 'Cooperative Game'},
    ],
    ...overrides,
  } as Item;
}

test('combines filters using supported player counts and the upper end of the duration', () => {
  const shelves = planPrototypeShelves([
    game(413246),
    game(284083, {maxPlayTime: 20}),
    game(307002, {maxPlayTime: 40}),
    game(333255, {maxPlayers: 3}),
    game(331265, {links: []}),
    game(121921, {weight: 'Schwer'}),
  ]);
  const hits = findGalleryHits(shelves, {players: '4', minutes: '30', theme: 'Weltall', difficulty: 'Mittel'});
  expect(hits.games.map(hit => hit.game.id)).toEqual([284083, 413246]);
});

test('keeps all matching placements lit and counts each game only once in shelf order', () => {
  const shelves = planPrototypeShelves([game(334986, {weight_raw: 3}), game(413246)]);
  const hits = findGalleryHits(shelves, {...emptyGalleryFilters, players: '4'});
  expect(Array.from(hits.slots)).toEqual(['K1:0', 'K1:1', 'S1:0']);
  expect(hits.games.map(hit => [hit.game.id, hit.key])).toEqual([[334986, 'K1:0'], [413246, 'K1:1']]);
});

test('keeps games with missing data until the corresponding filter is active', () => {
  const shelves = planPrototypeShelves([
    game(284083, {minPlayers: 0, maxPlayTime: 0, weight: '', weight_raw: 0, links: []}),
  ]);
  expect(findGalleryHits(shelves, emptyGalleryFilters).games).toHaveLength(1);
  for (const filter of [{players: '4'}, {minutes: '30'}, {difficulty: 'Mittel'}, {theme: 'Weltall'}]) {
    expect(findGalleryHits(shelves, {...emptyGalleryFilters, ...filter}).games).toHaveLength(0);
  }
});

test('offers supported player counts and themes found in the displayed games', () => {
  const shelves = planPrototypeShelves([game(284083), game(413246, {minPlayers: 7, maxPlayers: 8, links: []})]);
  const options = galleryOptions(shelves);
  expect(options.players).toEqual([2, 3, 4, 5, 7, 8]);
  expect(options.themes.map(theme => theme.label)).toEqual(['Kooperativ', 'Weltall']);
});

test('checks availability when replacing one filter and keeping the others', () => {
  const games = [game(413246), game(284083, {weight: 'Schwer', maxPlayTime: 60})];
  const filters = {...emptyGalleryFilters, theme: 'Kooperativ', difficulty: 'Mittel', minutes: '30'};
  expect(canApplyGalleryFilter(games, filters, 'difficulty', 'Brutal')).toBe(false);
  expect(canApplyGalleryFilter(games, filters, 'difficulty', 'Schwer')).toBe(false);
  expect(canApplyGalleryFilter(games, {...filters, minutes: '60'}, 'difficulty', 'Schwer')).toBe(true);
  expect(canApplyGalleryFilter(games, filters, 'difficulty', '')).toBe(true);
});

test('advances from the open game and wraps without revisiting duplicate placements', () => {
  const shelves = planPrototypeShelves([game(334986, {weight_raw: 3}), game(413246)]);
  const {games} = findGalleryHits(shelves, emptyGalleryFilters);
  expect(nextGalleryHit(games, 334986)?.game.id).toBe(413246);
  expect(nextGalleryHit(games, 413246)?.game.id).toBe(334986);
  expect(nextGalleryHit(games, 42)?.game.id).toBe(334986);
  expect(nextGalleryHit(games.slice(0, 1), 334986)).toBeUndefined();
  expect(nextGalleryHit([], 334986)).toBeUndefined();
});
