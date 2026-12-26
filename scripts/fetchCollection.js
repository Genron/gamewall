import {writeFile} from 'node:fs/promises';
import {downloadOwnedGames} from './bgg/client.js';
import {normalizeCollection} from './bgg/normalize.js';
import {addCoverColors} from './bgg/coverColors.js';

const details = await downloadOwnedGames({
    username: process.env.USER_NAME,
    token: process.env.BEARER_TOKEN,
});
const {items, links} = normalizeCollection(details);
await addCoverColors(items);

await writeFile(new URL('../public/gamewall.json', import.meta.url), JSON.stringify(items, null, 4));
await writeFile(new URL('../public/links.json', import.meta.url), JSON.stringify(links, null, 4));
console.log('Imported ' + items.length + ' board games.');
