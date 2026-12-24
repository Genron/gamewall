import {game} from '../collection/gameFixture';
import {findGames} from './findGames';

test('ranks exact matches ahead of prefixes, title substrings and tags', () => {
  const tagged = game(1, {name: 'Siedler', tags: ['Azul']});
  const substring = game(2, {name: 'Mein Azul'});
  const prefix = game(3, {name: 'Azul Sommerpavillon'});
  const exact = game(4, {name: 'Azul'});
  const collection = [tagged, substring, prefix, exact];
  expect(findGames(collection, 'azul')).toEqual([exact, prefix, substring, tagged]);
  expect(findGames(collection, '  ')).toEqual(collection);
});

test('matches all tokens across title, tags, caption and year with German normalization', () => {
  const match = game(1, {name: 'Die große Höhle', year: 2024, tags: ['Kooperation'], caption: 'Abenteuer'});
  const wrongYear = game(2, {...match, id: 2, year: 2023});
  expect(findGames([wrongYear, match], 'GROSSE hohle 2024 kooperation abenteuer')).toEqual([match]);
  expect(findGames([match], 'Höhle unbekannt')).toEqual([]);
});

test('orders equal scores by German title order', () => {
  const zoo = game(1, {name: 'Zoo', tags: ['Familie']});
  const apples = game(2, {name: 'Äpfel', tags: ['Familie']});
  expect(findGames([zoo, apples], 'familie')).toEqual([apples, zoo]);
});
