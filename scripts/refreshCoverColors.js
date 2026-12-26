import {readFile, writeFile} from 'node:fs/promises';
import {addCoverColors} from './bgg/coverColors.js';

const path = new URL('../public/gamewall.json', import.meta.url);
const items = JSON.parse(await readFile(path, 'utf8'));
await addCoverColors(items);
await writeFile(path, JSON.stringify(items, null, 4));
console.log('Cover colors available for ' + items.filter(game => game.coverColor).length + ' of ' + items.length + ' board games.');
