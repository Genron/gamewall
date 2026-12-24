import {renderHook, waitFor} from '@testing-library/react';
import {game} from './gameFixture';
import {useCollection} from './useCollection';

const originalFetch = global.fetch;
const originalEnv = process.env;
const fetchMock = jest.fn();

beforeEach(() => {
  process.env = {...originalEnv, PUBLIC_URL: '/gamewall/'};
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

afterEach(() => {
  global.fetch = originalFetch;
  process.env = originalEnv;
});

test('loads both snapshots under the GitHub Pages base path', async () => {
  const items = [game(1)];
  const links = {Kooperation: 9};
  fetchMock.mockResolvedValueOnce({ok: true, json: async () => items})
    .mockResolvedValueOnce({ok: true, json: async () => links});

  const {result} = renderHook(useCollection);
  expect(result.current).toEqual({status: 'loading'});
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    '/gamewall/gamewall.json', '/gamewall/links.json',
  ]);
  await waitFor(() => expect(result.current).toEqual({status: 'ready', items, links}));
});

test('moves to the error state when either snapshot fails', async () => {
  fetchMock.mockResolvedValueOnce({ok: true, json: async () => []})
    .mockResolvedValueOnce({ok: false, status: 404});

  const {result} = renderHook(useCollection);
  await waitFor(() => expect(result.current).toEqual({status: 'error'}));
});

test('aborts both requests when the component unmounts', () => {
  fetchMock.mockImplementation(() => new Promise(() => {}));

  const {unmount} = renderHook(useCollection);
  unmount();

  for (const [, options] of fetchMock.mock.calls) {
    expect(options.signal.aborted).toBe(true);
  }
});
