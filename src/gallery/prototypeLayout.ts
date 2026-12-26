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

// Editorial area assignments from Gamewall-Regalbelegung.md.
const galleryAreas = [
  {id: 'D', name: 'Duelle', games: [406652, 345584, 160477, 421006]},
  {id: 'F', name: 'Familie und Gelegenheitsspiele', games: [
    423517, 6249, 416851, 105593, 158899, 402283, 169654, 15512, 360177, 336755,
    40398, 12942, 414107, 381249, 372559, 192291, 123540, 2223, 180020,
  ]},
  {id: 'K', name: 'Kooperation', games: [413246, 334986, 333255, 331265, 307002, 121921, 228855, 284083]},
  {id: 'P', name: 'Party und Deduktion', games: [
    135779, 240980, 130592, 178900, 131357, 434172, 343282, 311322, 331685, 437581,
    400498, 1115, 9220, 206915, 25821,
  ]},
  {id: 'S', name: 'Strategie', games: [
    382158, 359871, 365717, 334986, 441850, 199792, 366013, 356033, 1927, 399941,
    121921, 245655, 421006, 465286, 241724,
  ]},
  {id: 'W', name: 'Wettrennen', games: [366013, 28023]},
] as const;

const assignedIds = new Set<number>(galleryAreas.flatMap(area => Array.from<number>(area.games)));
type AreaId = typeof galleryAreas[number]['id'] | 'X';
export type ShelfId = `${AreaId}${number}`;
export const initialShelfId: ShelfId = 'K1';

export interface PrototypeShelf {
  id: ShelfId;
  areaId: AreaId;
  areaName: string;
  name: string;
  angle: number;
  games: Item[];
}

const sortByName = new Intl.Collator('de', {numeric: true, sensitivity: 'base'});

export function planPrototypeShelves(items: Collection): PrototypeShelf[] {
  const byId = new Map(items.map(game => [game.id, game]));
  const areas = [...galleryAreas, {
    id: 'X', name: 'Weitere Spiele', games: Array.from(byId.keys()).filter(id => !assignedIds.has(id)),
  }] as const;
  const capacity = rack.levels * rack.columns;
  const shelves = areas.flatMap(({id: areaId, name: areaName, games}) => {
    const titles = Array.from<number>(games).flatMap(gameId => {
      const game = byId.get(gameId);
      return game ? [game] : [];
    }).sort((a, b) => sortByName.compare(a.name, b.name) || a.id - b.id);
    const count = Math.ceil(titles.length / capacity);
    return Array.from({length: count}, (_, index): Omit<PrototypeShelf, 'angle'> => ({
      id: `${areaId}${index + 1}`,
      areaId,
      areaName,
      name: count > 1 ? `${areaName} ${index + 1}` : areaName,
      games: titles.slice(index * capacity, (index + 1) * capacity),
    }));
  });
  if (shelves.length === 0) {
    return [{id: 'X1', areaId: 'X', areaName: 'Weitere Spiele', name: 'Weitere Spiele', angle: 0, games: []}];
  }
  const start = Math.max(0, shelves.findIndex(shelf => shelf.id === initialShelfId));
  return shelves.map((shelf, index) => ({
    ...shelf,
    angle: (index - start) * 2 * Math.PI / shelves.length,
  }));
}

export function shelfRingRadius(shelfCount: number) {
  return shelfCount < 3 ? rack.radius : Math.max(rack.radius, (rack.width + 0.2) / (2 * Math.tan(Math.PI / shelfCount)));
}

export function adjacentShelf(shelves: PrototypeShelf[], id: ShelfId, direction: -1 | 1) {
  const index = shelves.findIndex(shelf => shelf.id === id);
  return shelves[(index + direction + shelves.length) % shelves.length];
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
