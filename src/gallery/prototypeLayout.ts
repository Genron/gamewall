import type {Collection, Item} from '../collection/types';
import {classifyGalleryAreas, galleryAreas} from './galleryAreas';
import type {AreaId} from './galleryAreas';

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

export const boxSize = {longEdge: 0.3, depth: 0.06, inset: 0.065, clearance: 0.003};
export const pedestal = {radius: 0.58, height: 0.11};
export const detailBox = {scale: 2.75, yaw: 20 * Math.PI / 180};
export const detailCamera = {distance: 1.86, height: 0.585, pitch: -0.5 * Math.PI / 180};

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
  const byArea = new Map<AreaId, Item[]>();
  byId.forEach(game => {
    for (const areaId of classifyGalleryAreas(game)) {
      const titles = byArea.get(areaId) ?? [];
      titles.push(game);
      byArea.set(areaId, titles);
    }
  });
  const capacity = rack.levels * rack.maxColumns;
  const shelves = galleryAreas.flatMap(area => {
    const {id: areaId, name: areaName} = area;
    const titles = byArea.get(areaId) ?? [];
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

export function shelfHalfAngle(columns: number, radius: number) {
  return rackWidth(columns) / (2 * radius);
}

export function shelfRingRadius(shelves: ReadonlyArray<Pick<PrototypeShelf, 'columns'>>) {
  const occupiedArc = shelves.reduce((sum, shelf) => sum + rackWidth(shelf.columns) + shelfClearance, 0);
  return Math.max(rack.radius, occupiedArc / (2 * Math.PI));
}

export function windowMullionAngles(radius: number) {
  const turn = 2 * Math.PI;
  const targetPaneWidth = 1.45;
  const count = Math.max(3, Math.round(turn * radius / targetPaneWidth));
  return Array.from({length: count}, (_, index) => (index + 0.5) * turn / count);
}

export function adjacentShelf(shelves: PrototypeShelf[], id: ShelfId, direction: -1 | 1) {
  const index = shelves.findIndex(shelf => shelf.id === id);
  return shelves[(index + direction + shelves.length) % shelves.length];
}

export function rackHeight() {
  return rack.plinth + rack.board + rack.levels * rack.levelPitch + rack.header;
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
      const halfAngle = shelfHalfAngle(shelf.columns, ringRadius) + 0.02 / ringRadius;
      for (const radius of [ringRadius - 0.02, ringRadius + rack.depth + 0.02]) {
        for (const angle of [shelf.angle - halfAngle, shelf.angle + halfAngle]) {
          const x = radius * Math.sin(angle);
          const depth = detailCamera.distance + radius * Math.cos(angle);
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
