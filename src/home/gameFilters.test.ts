import {game} from '../collection/gameFixture';
import {
  IsNew, selectNewAndPreorderedGames, selectPartyGames, selectSocialDeductionGames,
  selectSoloAndCoOpGames, SortBy, SortingFactory,
} from './gameFilters';

const link = (id: number, value: string) => ({id, value, type: 'boardgamemechanic'});

test('filters by BGG link, recommended player count and the 6+ maximum', () => {
  const solo = game(1, {links: [link(2819, 'Solo')], bestPlayers_numeric: [1, 2]});
  const coop = game(2, {links: [link(2023, 'Kooperation')], bestPlayers_numeric: [3]});
  const party = game(3, {maxPlayers: 7, weight_raw: 1.5, links: [link(1023, 'Bluffing')]});
  const items = [solo, coop, party];

  expect(SortingFactory.get({value: 'Kooperation', label: 'Kooperation'})(items)).toEqual([coop]);
  expect(SortingFactory.get(SortBy.TwoPlayer)(items)).toEqual([solo]);
  expect(SortingFactory.get(SortBy.SixPlusPlayer)(items)).toEqual([party]);
  expect(selectSoloAndCoOpGames(items)).toEqual([solo, coop]);
  expect(selectPartyGames(items)).toEqual([party]);
  expect(selectSocialDeductionGames(items)).toEqual([party]);
});

test('sorts difficulty and play time without changing collection order', () => {
  const slow = game(1, {weight_raw: 2, minPlayTime: 40, maxPlayTime: 60});
  const fast = game(2, {weight_raw: 4, minPlayTime: 20, maxPlayTime: 30});
  const slower = game(3, {weight_raw: 3, minPlayTime: 45, maxPlayTime: 60});
  const items = [slow, fast, slower];

  expect(SortingFactory.get(SortBy.WeightMax)(items)).toEqual([fast, slower, slow]);
  expect(SortingFactory.get(SortBy.MinPlaytime)(items)).toEqual([fast, slow, slower]);
  expect(SortingFactory.get(SortBy.MaxPlaytime)(items)).toEqual([slower, slow, fast]);
  expect(items).toEqual([slow, fast, slower]);
});

test('keeps the 90-day window and puts preorders first', () => {
  jest.useFakeTimers();
  try {
    jest.setSystemTime(new Date('2026-04-01T12:00:00Z'));
    const status = game(1).status;
    const recent = game(1, {status: {...status, lastmodified: '2026-01-01T12:00:00Z'}});
    const expired = game(2, {status: {...status, lastmodified: '2026-01-01T11:59:59Z'}});
    const future = game(3, {status: {...status, lastmodified: '2026-04-02T12:00:00Z'}});
    const preorder = game(4, {status: {...status, preordered: 1}});

    expect(IsNew(recent)).toBe(true);
    expect(selectNewAndPreorderedGames([recent, expired, future, preorder])).toEqual([preorder, recent]);
  } finally {
    jest.useRealTimers();
  }
});
