import type {Item} from "../collection/types";

export function findGames(items: Item[], query: string): Item[] {
    const normalizedQuery = normalize(query);
    if (!normalizedQuery) {
        return items;
    }

    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return items
        .map((item) => ({item, score: getSearchScore(item, normalizedQuery, tokens)}))
        .filter(({score}) => score > 0)
        .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'de'))
        .map(({item}) => item);
}

function getSearchScore(item: Item, query: string, tokens: string[]): number {
    const name = normalize(item.name);
    const tags = item.tags.map(normalize);
    const caption = normalize(item.caption);
    const year = String(item.year);

    const allTokensMatch = tokens.every((token) =>
        name.includes(token) ||
        tags.some((tag) => tag.includes(token)) ||
        caption.includes(token) ||
        year.includes(token)
    );

    if (!allTokensMatch) {
        return 0;
    }

    let score = 0;
    if (name === query) score += 1000;
    if (name.startsWith(query)) score += 800;
    if (name.includes(query)) score += 600;

    tokens.forEach((token) => {
        if (name.startsWith(token)) score += 180;
        else if (name.includes(token)) score += 120;

        if (tags.some((tag) => tag.startsWith(token))) score += 45;
        else if (tags.some((tag) => tag.includes(token))) score += 25;

        if (caption.includes(token)) score += 15;
        if (year.includes(token)) score += 10;
    });

    return score;
}

function normalize(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ß/g, 'ss')
        .toLocaleLowerCase('de')
        .trim();
}
