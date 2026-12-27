import assert from 'node:assert/strict';
import {test} from 'node:test';
import {downloadOwnedGames} from './client.js';
import {normalizeCollection} from './normalize.js';
import {addCoverColors} from './coverColors.js';
import {coverSampleSize} from '../../src/gallery/coverColor.js';

const credentials = {username: 'name & friends', token: 'test-token', retryDelayMs: 0};

test('retries queued collections and imports singleton XML responses', async () => {
    let requests = 0;
    const details = await downloadOwnedGames({
        ...credentials,
        fetchImpl: async (url, options) => {
            assert.equal(options.headers.Authorization, 'Bearer test-token');
            requests++;
            if (requests === 1) return new Response('Queued', {status: 202});
            if (url.pathname.endsWith('/collection')) {
                assert.equal(url.searchParams.get('username'), credentials.username);
                assert.equal(url.searchParams.get('own'), '1');
                return new Response('<items><item objectid="9"><status own="1" preordered="1"/></item></items>');
            }
            assert.equal(url.searchParams.get('id'), '9');
            assert.equal(url.searchParams.get('stats'), '1');
            return new Response('<items><item id="9" type="boardgame"><name type="primary" value="123"/><link type="boardgamemechanic" id="8" value="Auswahl"/><poll-summary><result name="bestwith" value="Best with 2–3, 5+ players"/></poll-summary></item></items>');
        },
    });

    const {items, links} = normalizeCollection(details);
    assert.equal(requests, 3);
    assert.equal(items[0].name, '123');
    assert.equal(items[0].rating, 0);
    assert.equal(items[0].weight, '');
    assert.equal(items[0].status.preordered, 1);
    assert.deepEqual(items[0].bestPlayers_numeric, [2, 3, 5, 99]);
    assert.deepEqual(items[0].tags, ['Auswahl']);
    assert.deepEqual(links, {Auswahl: 1});
});

test('batches IDs and joins statuses by ID when BGG reverses the order', async () => {
    const batchSizes = [];
    const ids = Array.from({length: 21}, (_, index) => index + 1);
    const details = await downloadOwnedGames({
        ...credentials,
        fetchImpl: async url => {
            if (url.pathname.endsWith('/collection')) {
                const items = ids.map(id =>
                    '<item objectid="' + id + '"><status lastmodified="game-' + id + '"/></item>',
                );
                return new Response('<items>' + items.join('') + '</items>');
            }
            const batch = url.searchParams.get('id').split(',');
            batchSizes.push(batch.length);
            const items = batch.reverse().map(id => '<item id="' + id + '" type="boardgame"/>');
            return new Response('<items>' + items.join('') + '</items>');
        },
    });

    assert.deepEqual(batchSizes, [20, 1]);
    assert.equal(details.length, 21);
    for (const item of details) {
        assert.equal(item.status.lastmodified, 'game-' + item.id);
    }
});

test('handles empty collections without a details request', async () => {
    const details = await downloadOwnedGames({
        ...credentials,
        fetchImpl: async url => {
            assert.match(url.pathname, /\/collection$/);
            return new Response('<items totalitems="0"/>');
        },
    });
    assert.deepEqual(normalizeCollection(details), {items: [], links: {}});
});

test('fails fast for HTTP and malformed payload errors and bounds queued retries', async () => {
    await assert.rejects(downloadOwnedGames({
        ...credentials,
        fetchImpl: async () => new Response('Forbidden', {status: 403}),
    }), /HTTP 403/);

    await assert.rejects(downloadOwnedGames({
        ...credentials,
        fetchImpl: async () => new Response('<errors><error>Unknown user</error></errors>'),
    }), /without an items element/);

    let requests = 0;
    await assert.rejects(downloadOwnedGames({
        ...credentials,
        fetchImpl: async () => {
            requests++;
            return new Response(null, {status: 202});
        },
    }), /still queued/);
    assert.equal(requests, 12);
});

test('preserves ranking, tag counts and optional fields in the public catalogue', () => {
    const game = (id, rating, extra) => ({
        id,
        type: 'boardgame',
        name: [{type: 'alternate', value: 'Alias'}, {type: 'primary', value: 'Spiel ' + id}],
        statistics: {ratings: {bayesaverage: {value: rating}, averageweight: {value: '2.7'}}},
        ...extra,
    });
    const card = {type: 'boardgamecategory', id: 1, value: 'Cards'};
    const deck = {type: 'boardgamemechanic', id: 2, value: 'Deck Building'};
    const {items, links} = normalizeCollection([
        game(2, '5.3', {image: 'cover.png'}),
        game(1, '8.4', {link: [deck, card], thumbnail: 'thumb.png', minage: {value: '10'},
            description: 'Explore &amp; build.&#10;Play together &mdash; and win! More rules follow.'}),
        {id: 3, type: 'boardgameexpansion', link: card},
    ]);

    assert.deepEqual(items.map(item => item.id), [1, 2]);
    assert.deepEqual(Object.entries(links), [['Cards', 2], ['Deck Building', 1]]);
    assert.deepEqual(items[0].tags, ['Cards', 'Deck Building']);
    assert.equal(items[0].name, 'Spiel 1');
    assert.equal(items[0].weight, 'Komplex');
    assert.equal(items[0].backgroundImage, 'thumb.png');
    assert.equal(items[0].description, 'Explore & build. Play together — and win!');
    assert.equal(items[0].minAge, 10);
    assert.equal(items[1].thumbnail, 'cover.png');
    assert.equal(items[1].description, undefined);
    assert.equal(items[1].minAge, undefined);
    assert.deepEqual(items[1].links, []);
    assert.deepEqual(items[1].bestPlayers_numeric, []);
});

test('calculates colors for arbitrary games, sharing cover downloads and falling back to larger images', async () => {
    const items = [
        {id: 1, thumbnail: 'red', backgroundImage: 'unused'},
        {id: 2, thumbnail: 'red'},
        {id: 3, thumbnail: 'missing', backgroundImage: 'blue'},
        {id: 4, thumbnail: 'broken'},
        {id: 5},
    ];
    const requests = [];
    await addCoverColors(items, {
        fetchImpl: async url => {
            requests.push(url);
            return url === 'missing' ? new Response(null, {status: 404}) : new Response(url);
        },
        decode: async bytes => {
            const key = bytes.toString();
            if (key === 'broken') throw new Error('Cannot decode');
            const pixel = key === 'red' ? [192, 30, 12, 255] : [20, 60, 170, 255];
            return Uint8Array.from(Array.from({length: coverSampleSize ** 2}, () => pixel).flat());
        },
        warn: () => {},
    });
    assert.deepEqual(items.map(item => item.coverColor), ['#c01e0c', '#c01e0c', '#143caa', undefined, undefined]);
    assert.deepEqual(requests.sort(), ['blue', 'broken', 'missing', 'red']);
});
