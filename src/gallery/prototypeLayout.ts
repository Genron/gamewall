import type {Collection, Item} from '../collection/types';

const opening = 0.4;
const columns = 3;
const levels = 4;
const divider = 0.032;
const board = 0.06;
const plinth = 0.14;
const header = 0.145;

export const rack = {
  width: columns * opening + (columns + 1) * divider,
  depth: 0.45,
  radius: 2.45,
  pitch: Math.PI / 5,
  clearOpening: opening,
  divider,
  board,
  columns,
  levels,
  plinth,
  header,
  lowerOpening: plinth + board,
  levelPitch: opening + board,
};

export const boxSize = {longEdge: 0.3, depth: 0.06, inset: 0.065, clearance: 0.003, coverOffset: 0.51};
export const pedestal = {radius: 0.55, height: 0.35};

export const prototypeShelves = [
  {id: 'S1', name: 'Strategie', angle: -rack.pitch, games: [382158, 359871, 365717, 334986, 441850, 199792, 366013, 356033, 1927]},
  {id: 'K1', name: 'Kooperation', angle: 0, games: [413246, 334986, 333255, 331265, 307002, 121921, 228855, 284083]},
  {id: 'W1', name: 'Wettrennen', angle: rack.pitch, games: [366013, 28023]},
] as const;

type ShelfDefinition = typeof prototypeShelves[number];
export type ShelfId = ShelfDefinition['id'];
export interface PlayerRow {
  label: string;
  games: Item[];
}
export type PrototypeShelf = Pick<ShelfDefinition, 'id' | 'name' | 'angle'> & {rows: PlayerRow[]};

const playerGroups = [
  {upTo: 2, label: '1–2 Personen'},
  {upTo: 4, label: '3–4 Personen'},
  {upTo: 6, label: '5–6 Personen'},
  {upTo: Infinity, label: 'Ab 7 Personen'},
];
const sortByName = new Intl.Collator('de', {numeric: true, sensitivity: 'base'});

export function groupPlayerRows(games: Item[]): PlayerRow[] {
  const groups = [...playerGroups, {label: 'Spielerzahl offen'}];
  const grouped = groups.map(() => [] as Item[]);
  for (const game of games) {
    const count = Math.max(0, ...game.bestPlayers_numeric.filter(n => Number.isInteger(n) && n > 0)) || game.maxPlayers;
    const group = count > 0 ? playerGroups.findIndex(entry => count <= entry.upTo) : groups.length - 1;
    grouped[group].push(game);
  }
  return groups.flatMap(({label}, group) => {
    const titles = grouped[group].sort((a, b) => sortByName.compare(a.name, b.name) || a.id - b.id);
    const rows: PlayerRow[] = [];
    for (let first = 0; first < titles.length; first += rack.columns) {
      rows.push({label, games: titles.slice(first, first + rack.columns)});
    }
    return rows;
  });
}

export function planPrototypeShelves(items: Collection): PrototypeShelf[] {
  const byId = new Map(items.map(game => [game.id, game]));
  return prototypeShelves.map(({id, name, angle, games}) => ({
    id, name, angle,
    rows: groupPlayerRows(Array.from(games).flatMap(gameId => {
      const game = byId.get(gameId);
      return game ? [game] : [];
    })),
  }));
}

export function rackHeight(levelCount: number) {
  return rack.plinth + rack.board + levelCount * rack.levelPitch + rack.header;
}

const boxColors: Partial<Record<number, string>> = {
  382158: '#ad652e', // Almighty
  359871: '#252633', // Arcs
  365717: '#30274d', // Clank!
  334986: '#386a86', // Daybreak
  441850: '#343956', // Echoes of Time
  199792: '#706341', // Everdell
  366013: '#963525', // Heat
  356033: '#1d6475', // Libertalia
  1927: '#9b6238', // Munchkin
  413246: '#45444b', // Bomb Busters
  333255: '#224f4b', // Keep the Heroes Out!
  331265: '#9b6927', // Port Royal
  307002: '#56726d', // Regicide
  121921: '#595a43', // Robinson Crusoe
  228855: '#2e5d60', // Set a Watch
  284083: '#182b4c', // The Crew
  28023: '#704738', // Jamaica
};

export function boxColor(id: number) {
  return boxColors[id] ?? '#75604d';
}

export function slotKey(shelf: ShelfId, slot: number) {
  return `${shelf}:${slot}`;
}

export function slotPosition(slot: number, levelCount = rack.levels) {
  return {
    x: (slot % rack.columns - (rack.columns - 1) / 2) * (rack.clearOpening + rack.divider),
    bottom: rack.lowerOpening + (levelCount - 1 - Math.floor(slot / rack.columns)) * rack.levelPitch,
  };
}

export function coverSize(width: number, height: number) {
  const scale = boxSize.longEdge / Math.max(width, height);
  return {width: width * scale, height: height * scale};
}

export function cameraFieldOfView(aspect: number, levelCount = rack.levels) {
  const verticalFov = (horizontalHalfAngle: number) =>
    2 * Math.atan(Math.tan(horizontalHalfAngle * Math.PI / 180) / aspect) * 180 / Math.PI;
  return {
    browse: Math.max(53 + 6 * (levelCount - rack.levels), verticalFov(17)),
    detail: Math.max(38, verticalFov(13)),
  };
}

export function shortestTurn(from: number, to: number) {
  const turn = 2 * Math.PI;
  return ((to - from + Math.PI) % turn + turn) % turn - Math.PI;
}
