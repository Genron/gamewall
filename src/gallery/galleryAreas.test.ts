import type {Item} from '../collection/types';
import {game} from '../collection/gameFixture';
import {classifyGalleryAreas} from './galleryAreas';

function category(id: number): Item['links'][number] {
  return {type: 'boardgamecategory', id, value: 'Category ' + id};
}

function mechanic(id: number): Item['links'][number] {
  return {type: 'boardgamemechanic', id, value: 'Mechanic ' + id};
}

test('classifies games by metadata regardless of their identifier or title', () => {
  const metadata = {minPlayers: 2, maxPlayers: 2, weight_raw: 2.5, links: [mechanic(2023)]};
  expect(classifyGalleryAreas(game(900001, {...metadata, name: 'New title'}))).toEqual(['D', 'K', 'S']);
  expect(classifyGalleryAreas(game(413246, {...metadata, name: 'Renamed title'}))).toEqual(['D', 'K', 'S']);
  expect(classifyGalleryAreas(game(900002, {...metadata, maxPlayers: 4}))).toEqual(['K', 'S']);
});

test('separates cooperative deduction from social deduction and bluffing', () => {
  const deduction = [category(1039), mechanic(3002)];
  expect(classifyGalleryAreas(game(1, {links: [...deduction, mechanic(2023)]}))).toEqual(['K']);
  expect(classifyGalleryAreas(game(2, {links: deduction}))).toEqual(['P']);
  expect(classifyGalleryAreas(game(3, {links: [mechanic(2891)]}))).toEqual(['P']);
  expect(classifyGalleryAreas(game(4, {links: [mechanic(2014)]}))).toEqual(['P']);
  expect(classifyGalleryAreas(game(5, {links: [category(1023)]}))).toEqual(['F']);
  expect(classifyGalleryAreas(game(6, {links: [category(1030)], weight_raw: 3.5}))).toEqual(['P']);
});

test('recognizes actual racing without mistaking an abstract race to a goal for racing', () => {
  expect(classifyGalleryAreas(game(1, {links: [category(1031)]}))).toEqual(['W']);
  expect(classifyGalleryAreas(game(2, {links: [mechanic(2876), mechanic(2939)]}))).toEqual(['W']);
  expect(classifyGalleryAreas(game(3, {links: [mechanic(2876)]}))).toEqual(['F']);
  expect(classifyGalleryAreas(game(4, {links: [mechanic(2939)]}))).toEqual(['F']);
});

test('recognizes strategic games from categories, weight, mechanics and duration', () => {
  expect(classifyGalleryAreas(game(1, {links: [category(1009)], weight_raw: 1.5}))).toEqual(['S']);
  expect(classifyGalleryAreas(game(2, {weight_raw: 2.2}))).toEqual(['S']);
  expect(classifyGalleryAreas(game(3, {weight_raw: 2, links: [mechanic(2082)]}))).toEqual(['S']);
  expect(classifyGalleryAreas(game(4, {weight_raw: 2, minPlayTime: 45}))).toEqual(['S']);
  expect(classifyGalleryAreas(game(5, {weight_raw: 1.5, links: [mechanic(2082)]}))).toEqual(['F']);
  expect(classifyGalleryAreas(game(6, {weight_raw: 2, minPlayTime: 44}))).toEqual(['F']);
});

test('does not treat missing weight as an easy game and never omits unclassified games', () => {
  expect(classifyGalleryAreas(game(1, {weight_raw: 0}))).toEqual(['X']);
  expect(classifyGalleryAreas(game(2, {weight_raw: 0, links: [category(1041)]}))).toEqual(['F']);
  expect(classifyGalleryAreas(game(3, {weight_raw: 0, links: [mechanic(2009)]}))).toEqual(['X', 'T']);
});

test('matches typed BGG metadata rather than tag labels, game IDs or unrelated link types', () => {
  const links = [category(1029), mechanic(2661), mechanic(2002), mechanic(2009), mechanic(2664)];
  expect(classifyGalleryAreas(game(1, {weight_raw: 1, links: [...links, ...links]})))
    .toEqual(['F', 'C', 'R', 'L', 'T', 'B']);
  expect(classifyGalleryAreas(game(2023, {weight_raw: 1, links: [category(2023), mechanic(1029), category(2661)]})))
    .toEqual(['F']);
});
