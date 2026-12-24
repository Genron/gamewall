import type {Item} from './types';

export function game(id: number, overrides: Partial<Item> = {}): Item {
  return {
    id,
    name: 'Spiel ' + id,
    externalSrc: 'https://boardgamegeek.com/boardgame/' + id + '/',
    rating: 0,
    backgroundImage: '',
    thumbnail: '',
    year: 2024,
    minPlayers: 1,
    maxPlayers: 4,
    minPlayTime: 15,
    maxPlayTime: 30,
    playTime: 30,
    bestPlayers_numeric: [],
    bestPlayers_raw: [],
    bestPlayers: '',
    weight_raw: 2,
    weight: 'Mittel',
    caption: '',
    tags: [],
    links: [],
    status: {
      own: 1,
      prevowned: 0,
      fortrade: 0,
      want: 0,
      wanttoplay: 0,
      wanttobuy: 0,
      wishlist: 0,
      preordered: 0,
      lastmodified: '',
    },
    ...overrides,
  };
}
