import {setTimeout as delay} from 'node:timers/promises';
import {parseStringPromise} from 'xml2js';
import {asList} from './normalize.js';

const API_URL = 'https://boardgamegeek.com/xmlapi2/';
const BATCH_SIZE = 20;
const MAX_ATTEMPTS = 12;

export async function downloadOwnedGames({
    username, token, fetchImpl = fetch, retryDelayMs = 5000,
}) {
    if (!username?.trim() || !token?.trim()) {
        throw new Error('Set USER_NAME and BEARER_TOKEN before importing from BoardGameGeek.');
    }

    async function request(endpoint, params) {
        const url = new URL(endpoint, API_URL);
        url.search = new URLSearchParams(params).toString();
        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            const response = await fetchImpl(url, {
                headers: {Accept: 'application/xml', Authorization: 'Bearer ' + token},
                signal: AbortSignal.timeout(20000),
            });
            if (response.status === 202) {
                await response.body?.cancel();
                if (attempt < MAX_ATTEMPTS) await delay(retryDelayMs);
                continue;
            }
            if (!response.ok) {
                await response.body?.cancel();
                throw new Error('BGG ' + endpoint + ' failed: HTTP ' + response.status);
            }

            const document = await parseStringPromise(await response.text(), {
                explicitArray: false,
                mergeAttrs: true,
            });
            if (document?.items === undefined) {
                throw new Error('BGG ' + endpoint + ' returned XML without an items element.');
            }
            return asList(document.items?.item);
        }
        throw new Error('BGG ' + endpoint + ' is still queued after ' + MAX_ATTEMPTS + ' attempts.');
    }

    const collection = await request('collection', {username, own: '1'});
    const ownedById = new Map(collection.map(item => [String(item.objectid), item.status]));
    const ids = Array.from(ownedById.keys());
    const details = [];

    for (let offset = 0; offset < ids.length; offset += BATCH_SIZE) {
        const batch = ids.slice(offset, offset + BATCH_SIZE);
        const response = await request('thing', {stats: '1', id: batch.join(',')});
        for (const item of response) {
            const id = String(item.id);
            if (ownedById.has(id)) {
                details.push({...item, status: ownedById.get(id)});
            }
        }
    }
    return details;
}
