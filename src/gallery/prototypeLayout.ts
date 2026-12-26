import type {Collection, Item} from '../collection/types';

const opening = 0.4;
const levels = 4;
const divider = 0.032;
const board = 0.06;
const plinth = 0.14;
const header = 0.145;

export const rack = {
  depth: 0.45,
  radius: 2.45,
  clearOpening: opening,
  divider,
  board,
  maxColumns: 5,
  levels,
  plinth,
  header,
  lowerOpening: plinth + board,
  levelPitch: opening + board,
};

export const boxSize = {longEdge: 0.3, depth: 0.06, inset: 0.065, clearance: 0.003, coverOffset: 0.51};
export const pedestal = {radius: 0.58, height: 0.11};
export const detailBox = {scale: 2.75, yaw: -8 * Math.PI / 180};
export const detailCamera = {distance: 1.86, height: 0.585, pitch: -0.5 * Math.PI / 180};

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

const bggAreas = [
  {id: 'C', name: 'Städtebau', tag: {type: 'boardgamecategory', id: 1029}},
  {id: 'R', name: 'Push Your Luck', tag: {type: 'boardgamemechanic', id: 2661}},
  {id: 'L', name: 'Plättchenlegen', tag: {type: 'boardgamemechanic', id: 2002}},
  {id: 'T', name: 'Stichspiele', tag: {type: 'boardgamemechanic', id: 2009}},
  {id: 'B', name: 'Deck- & Poolbau', tag: {type: 'boardgamemechanic', id: 2664}},
] as const;

const assignedIds = new Set<number>(galleryAreas.flatMap(area => Array.from<number>(area.games)));
type AreaId = typeof galleryAreas[number]['id'] | typeof bggAreas[number]['id'] | 'X';
export type ShelfId = `${AreaId}${number}`;
export const initialShelfId: ShelfId = 'K1';

export interface PrototypeShelf {
  id: ShelfId;
  areaId: AreaId;
  areaName: string;
  name: string;
  angle: number;
  columns: number;
  games: Item[];
}

const sortByName = new Intl.Collator('de', {numeric: true, sensitivity: 'base'});

export function planPrototypeShelves(items: Collection): PrototypeShelf[] {
  const byId = new Map(items.map(game => [game.id, game]));
  const areas = [...galleryAreas, {
    id: 'X', name: 'Weitere Spiele', games: Array.from(byId.keys()).filter(id => !assignedIds.has(id)),
  }, ...bggAreas] as const;
  const capacity = rack.levels * rack.maxColumns;
  const shelves = areas.flatMap(area => {
    const {id: areaId, name: areaName} = area;
    const titles = 'tag' in area
      ? Array.from(byId.values()).filter(game => game.links?.some(link =>
        link.type === area.tag.type && link.id === area.tag.id))
      : Array.from<number>(area.games).flatMap(gameId => {
        const game = byId.get(gameId);
        return game ? [game] : [];
      });
    titles.sort((a, b) => sortByName.compare(a.name, b.name) || a.id - b.id);
    const count = Math.ceil(titles.length / capacity);
    return Array.from({length: count}, (_, index): Omit<PrototypeShelf, 'angle'> => {
      const games = titles.slice(index * capacity, (index + 1) * capacity);
      return {
        id: `${areaId}${index + 1}`,
        areaId,
        areaName,
        name: count > 1 ? `${areaName} ${index + 1}` : areaName,
        columns: Math.ceil(games.length / rack.levels),
        games,
      };
    });
  });
  if (shelves.length === 0) {
    return [{id: 'X1', areaId: 'X', areaName: 'Weitere Spiele', name: 'Weitere Spiele', angle: 0, columns: 1, games: []}];
  }
  const start = Math.max(0, shelves.findIndex(shelf => shelf.id === initialShelfId));
  const radius = shelfRingRadius(shelves);
  const halfAngles = shelves.map(shelf => shelfHalfAngle(shelf.columns, radius));
  const gap = (2 * Math.PI - halfAngles.reduce((sum, angle) => sum + 2 * angle, 0)) / shelves.length;
  let edge = 0;
  const angles = halfAngles.map(halfAngle => {
    const centre = edge + halfAngle;
    edge += 2 * halfAngle + gap;
    return centre;
  });
  return shelves.map((shelf, index) => ({...shelf, angle: angles[index] - angles[start]}));
}

const shelfClearance = 0.2;

export function rackWidth(columns: number) {
  return columns * rack.clearOpening + (columns + 1) * rack.divider;
}

function shelfHalfAngle(columns: number, radius: number) {
  return Math.atan((rackWidth(columns) + shelfClearance) / (2 * radius));
}

export function shelfRingRadius(shelves: ReadonlyArray<Pick<PrototypeShelf, 'columns'>>) {
  const circumference = 2 * Math.PI;
  const fits = (radius: number) => shelves.reduce((sum, shelf) =>
    sum + 2 * shelfHalfAngle(shelf.columns, radius), 0) <= circumference;
  if (fits(rack.radius)) return rack.radius;

  let lower = rack.radius;
  let upper = shelves.reduce((sum, shelf) => sum + rackWidth(shelf.columns) + shelfClearance, 0) / circumference;
  while (upper - lower > 0.001) {
    const middle = (lower + upper) / 2;
    if (fits(middle)) upper = middle;
    else lower = middle;
  }
  return upper;
}

export function adjacentShelf(shelves: PrototypeShelf[], id: ShelfId, direction: -1 | 1) {
  const index = shelves.findIndex(shelf => shelf.id === id);
  return shelves[(index + direction + shelves.length) % shelves.length];
}

export function rackHeight() {
  return rack.plinth + rack.board + rack.levels * rack.levelPitch + rack.header;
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

export function slotPosition(slot: number, columns: number) {
  return {
    x: (slot % columns - (columns - 1) / 2) * (rack.clearOpening + rack.divider),
    bottom: rack.lowerOpening + (rack.levels - 1 - Math.floor(slot / columns)) * rack.levelPitch,
  };
}

export function coverSize(width: number, height: number) {
  const scale = boxSize.longEdge / Math.max(width, height);
  return {width: width * scale, height: height * scale};
}

export function cameraFieldOfView(aspect: number, ringRadius: number, columns: number,
  neighbors: ReadonlyArray<Pick<PrototypeShelf, 'angle' | 'columns'>> = []) {
  const angleTangent = (halfAngle: number) => Math.tan(halfAngle * Math.PI / 180);
  const verticalFov = (halfAngleTangent: number) => 2 * Math.atan(halfAngleTangent) * 180 / Math.PI;
  const browseScale = Math.max(0.8, Math.sqrt(rack.radius / ringRadius));
  const horizontalFit = (rackWidth(columns) / 2 + 0.14) / ((ringRadius - 0.14) * aspect);
  const detailShelfFit = (rackWidth(columns) / 2 + 0.14) / ((ringRadius + detailCamera.distance - 0.14) * aspect);
  // The tangent from the camera to the round pedestal leaves a margin on narrow screens.
  const pedestalFit = pedestal.radius / Math.sqrt(detailCamera.distance ** 2 - pedestal.radius ** 2) / (aspect * 0.94);
  const portrait = Math.max(0, Math.min(1, (1 - aspect) / 0.35));
  const detailLens = angleTangent(33.5 - 2 * portrait);
  let neighborFit = 0;
  if (aspect >= 1.5) {
    const sinPitch = Math.sin(detailCamera.pitch);
    const cosPitch = Math.cos(detailCamera.pitch);
    for (const shelf of neighbors) {
      if (Math.abs(shelf.angle) > Math.PI / 3) continue;
      const sinAngle = Math.sin(shelf.angle);
      const cosAngle = Math.cos(shelf.angle);
      const halfWidth = rackWidth(shelf.columns) / 2 + 0.02;
      // Project the cabinet corners, including the back and the projecting cornice.
      for (const radius of [ringRadius - 0.02, ringRadius + rack.depth + 0.02]) {
        for (const side of [-halfWidth, halfWidth]) {
          const x = radius * sinAngle + side * cosAngle;
          const depth = detailCamera.distance + radius * cosAngle - side * sinAngle;
          for (const y of [-detailCamera.height, rackHeight() + 0.01 - detailCamera.height]) {
            const cameraDepth = depth * cosPitch + y * sinPitch;
            if (cameraDepth <= 0) continue;
            const cameraY = y * cosPitch - depth * sinPitch;
            neighborFit = Math.max(neighborFit, Math.abs(x) / (aspect * cameraDepth), Math.abs(cameraY) / cameraDepth);
          }
        }
      }
    }
  }
  return {
    browse: verticalFov(Math.max(angleTangent(26.5) * browseScale, horizontalFit)),
    detail: verticalFov(Math.max(detailLens, detailShelfFit, pedestalFit,
      Math.min(angleTangent(41), neighborFit / 0.94))),
  };
}

export function shortestTurn(from: number, to: number) {
  const turn = 2 * Math.PI;
  return ((to - from + Math.PI) % turn + turn) % turn - Math.PI;
}
