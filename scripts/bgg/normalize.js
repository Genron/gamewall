const TAG_TYPES = new Set(['boardgamecategory', 'boardgamemechanic']);
const WEIGHT_LABELS = ['','Leicht', 'Mittel', 'Komplex', 'Schwer', 'Brutal'];
const STATUS_FLAGS = ['own', 'prevowned', 'fortrade', 'want', 'wanttoplay', 'wanttobuy', 'wishlist', 'preordered'];
const DESCRIPTION_LIMIT = 360;
const sentences = new Intl.Segmenter('en', {granularity: 'sentence'});
const descriptionEntities = new Map(Object.entries({
    amp: '&', apos: "'", quot: '"', lt: '<', gt: '>', nbsp: ' ',
    bull: '•', eacute: 'é', hellip: '…', lsquo: '‘', mdash: '—', ndash: '–',
    ouml: 'ö', rsquo: '’', uuml: 'ü', zwnj: '',
}));

export function asList(value) {
    if (Array.isArray(value)) return value;
    return value == null ? [] : [value];
}

function number(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

function text(value) {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function label(value) {
    return text(value).replaceAll('–', '-');
}

export function normalizeGameDetails(item) {
    const minAge = number(item.minage?.value);
    const plainText = text(item.description)
        .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, name) => {
            if (!name.startsWith('#')) return descriptionEntities.get(name) ?? entity;
            const codePoint = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
            return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : entity;
        })
        .replace(/<\/?(?:br|p|div|li|ul|ol|strong|em|b|i|a)\b[^>]*>/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const opening = [...sentences.segment(plainText)].slice(0, 2).map(({segment}) => segment.trim());
    const excerpt = opening.join(' ');
    const description = excerpt.length <= DESCRIPTION_LIMIT ? excerpt
        : opening[0].length <= DESCRIPTION_LIMIT ? opening[0]
        : opening[0].slice(0, DESCRIPTION_LIMIT).replace(/\s+\S*$/, '') + '…';
    return {...(description ? {description} : {}), ...(minAge > 0 ? {minAge} : {})};
}

function parsePlayerRecommendations(summary) {
    const bestWith = asList(summary?.result).find(result => result.name === 'bestwith');
    const best = label(bestWith?.value).match(/\d+\+|\d+-\d+|\d+/g) ?? [];
    const numeric = best.flatMap(value => {
        if (value.endsWith('+')) return [Number(value.slice(0, -1)), 99];
        const [start, end = start] = value.split('-').map(Number);
        return Array.from({length: Math.max(0, end - start + 1)}, (_, index) => start + index);
    });
    return {bestPlayers_raw: best, bestPlayers_numeric: numeric, bestPlayers: best.join(', ')};
}

function getLinks(item) {
    return asList(item.link).map(link => ({
        type: text(link.type),
        id: number(link.id),
        value: label(link.value),
        ...(link.inbound === undefined ? {} : {inbound: link.inbound === true || link.inbound === 'true' || link.inbound === '1'}),
    }));
}

function getTagCounts(games) {
    const occurrences = new Map();
    for (const {links} of games) {
        for (const link of links) {
            if (!TAG_TYPES.has(link.type)) continue;
            const key = link.type + ':' + link.id;
            const count = occurrences.get(key) ?? {label: link.value, total: 0};
            count.total++;
            occurrences.set(key, count);
        }
    }

    const totals = new Map();
    for (const {label, total} of occurrences.values()) {
        totals.set(label, (totals.get(label) ?? 0) + total);
    }
    return Object.fromEntries([...totals].sort(([a, aCount], [b, bCount]) =>
        bCount - aCount || a.localeCompare(b),
    ));
}

function normalizeGame(item, links, tagCounts) {
    const id = number(item.id);
    const ratings = item.statistics?.ratings;
    const names = asList(item.name);
    const weight = number(ratings?.averageweight?.value);
    const tags = new Set(links.filter(link => TAG_TYPES.has(link.type)).map(link => link.value));
    const status = Object.fromEntries(STATUS_FLAGS.map(flag => [flag, number(item.status?.[flag])]));
    const image = text(item.image);
    const thumbnail = text(item.thumbnail);
    return {
        id,
        externalSrc: 'https://boardgamegeek.com/boardgame/' + id + '/',
        rating: number(ratings?.bayesaverage?.value),
        name: label((names.find(name => name.type === 'primary') ?? names[0])?.value),
        year: number(item.yearpublished?.value),
        ...normalizeGameDetails(item),
        backgroundImage: image || thumbnail,
        thumbnail: thumbnail || image,
        minPlayers: number(item.minplayers?.value),
        maxPlayers: number(item.maxplayers?.value),
        minPlayTime: number(item.minplaytime?.value),
        maxPlayTime: number(item.maxplaytime?.value),
        playTime: number(item.playingtime?.value),
        ...parsePlayerRecommendations(item['poll-summary']),
        weight_raw: weight,
        weight: WEIGHT_LABELS[Math.round(weight)] ?? '',
        caption: '',
        tags: [...tags].sort((a, b) => tagCounts[b] - tagCounts[a]).slice(0, 6),
        links,
        status: {...status, lastmodified: text(item.status?.lastmodified)},
    };
}

export function normalizeCollection(details) {
    const entries = details.map(item => ({item, links: getLinks(item)}));
    const links = getTagCounts(entries);
    const items = entries
        .filter(({item}) => item.type === 'boardgame')
        .map(({item, links: gameLinks}) => normalizeGame(item, gameLinks, links))
        .sort((a, b) => b.rating - a.rating);
    return {items, links};
}
