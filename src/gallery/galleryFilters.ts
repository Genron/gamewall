import type {Item} from '../collection/types';
import {rack, slotKey} from './prototypeLayout';
import type {PrototypeShelf, ShelfId} from './prototypeLayout';

export interface GalleryFilters {
  players: string;
  minutes: string;
  theme: string;
  difficulty: string;
}

export const emptyGalleryFilters: GalleryFilters = {
  players: '',
  minutes: '',
  theme: '',
  difficulty: '',
};

interface GalleryHit {
  game: Item;
  shelfId: ShelfId;
  key: string;
}

const themes = [
  {label: 'Fantasy', categories: ['Fantasy']},
  {label: 'Piraten', categories: ['Pirates']},
  {label: 'Weltall', categories: ['Space Exploration']},
  {label: 'Wilder Westen', categories: ['American West']},
];

function hasTheme(game: Item, categories: string[]) {
  return game.links.some(link => link.type === 'boardgamecategory' && categories.includes(link.value));
}

function supportsPlayerCount(game: Item, count: number) {
  return game.minPlayers > 0 && game.minPlayers <= count && count <= game.maxPlayers;
}

export function galleryOptions(shelves: PrototypeShelf[]) {
  const games = shelves.flatMap(shelf => shelf.rows.flatMap(row => row.games));
  const maxPlayers = Math.max(0, ...games.map(game => game.maxPlayers));
  return {
    players: Array.from({length: maxPlayers}, (_, index) => index + 1)
      .filter(count => games.some(game => supportsPlayerCount(game, count))),
    themes: themes.filter(theme => games.some(game => hasTheme(game, theme.categories))),
  };
}

function matches(game: Item, filters: GalleryFilters) {
  const players = Number(filters.players);
  const minutes = Number(filters.minutes);
  return (!players || supportsPlayerCount(game, players))
    && (!minutes || (game.maxPlayTime > 0 && game.maxPlayTime <= minutes))
    && (!filters.theme || themes.some(theme => theme.label === filters.theme && hasTheme(game, theme.categories)))
    && (!filters.difficulty || game.weight === filters.difficulty);
}

export function findGalleryHits(shelves: PrototypeShelf[], filters: GalleryFilters) {
  const slots = new Set<string>();
  const byGame = new Map<number, GalleryHit>();
  for (const shelf of shelves) {
    shelf.rows.forEach(({games}, row) => games.forEach((game, column) => {
      if (!matches(game, filters)) return;
      const slot = row * rack.columns + column;
      const key = slotKey(shelf.id, slot);
      slots.add(key);
      if (!byGame.has(game.id)) byGame.set(game.id, {game, shelfId: shelf.id, key});
    }));
  }
  return {slots, games: Array.from(byGame.values())};
}

export function nextGalleryHit(hits: GalleryHit[], selectedId: number) {
  const current = hits.findIndex(hit => hit.game.id === selectedId);
  const next = hits[current + 1] ?? hits[0];
  return next?.game.id === selectedId ? undefined : next;
}
