import type {Item} from '../collection/types';

const mainAreas = [
  {id: 'D', name: 'Duelle'},
  {id: 'F', name: 'Familie und Gelegenheitsspiele'},
  {id: 'K', name: 'Kooperation'},
  {id: 'P', name: 'Party und Deduktion'},
  {id: 'S', name: 'Strategie'},
  {id: 'W', name: 'Wettrennen'},
  {id: 'X', name: 'Weitere Spiele'},
] as const;

const bggAreas = [
  {id: 'C', name: 'Städtebau', tag: {type: 'boardgamecategory', id: 1029}},
  {id: 'R', name: 'Push Your Luck', tag: {type: 'boardgamemechanic', id: 2661}},
  {id: 'L', name: 'Plättchenlegen', tag: {type: 'boardgamemechanic', id: 2002}},
  {id: 'T', name: 'Stichspiele', tag: {type: 'boardgamemechanic', id: 2009}},
  {id: 'B', name: 'Deck- & Poolbau', tag: {type: 'boardgamemechanic', id: 2664}},
] as const;

export const galleryAreas = [...mainAreas, ...bggAreas] as const;
export type AreaId = typeof galleryAreas[number]['id'];

// The imported BGG weight is on a scale of 1–5. These are gallery
// classification thresholds, not the BGG weight labels used by the filters.
const strategyWeight = 2.2;
const tacticalWeight = 2;

export function classifyGalleryAreas(game: Item): AreaId[] {
  const hasTag = (type: string, ...ids: number[]) =>
    (game.links ?? []).some(link => link.type === type && ids.includes(link.id));
  const category = (...ids: number[]) => hasTag('boardgamecategory', ...ids);
  const mechanic = (...ids: number[]) => hasTag('boardgamemechanic', ...ids);

  const duel = game.minPlayers === 2 && game.maxPlayers === 2;
  const cooperative = mechanic(2023); // Cooperative Game
  // Cooperative deduction (such as a shared puzzle) is not social deduction.
  const party = category(1030) // Party Game
    || (!cooperative && (category(1039) // Deduction
      || mechanic(3002, 2891, 2814, 2014))); // Deduction, Hidden Roles, Traitor Game, Betting and Bluffing
  const racing = category(1031) // Racing
    // Race alone can also describe an abstract race to a victory condition.
    || (mechanic(2876) && mechanic(2939)); // Race + Track Movement
  const weight = game.weight_raw;
  const strategy = !party && (category(1009) // Abstract Strategy
    || weight >= strategyWeight
    || (weight >= tacticalWeight && (game.minPlayTime >= 45 || mechanic(
      2080, 2082, 2081, 2664, 2849, // Area Majority, Worker Placement, Network Building, Deck/Pool Building, Tech Trees
    ))));

  const areas = new Set<AreaId>();
  if (duel) areas.add('D');
  if (cooperative) areas.add('K');
  if (party) areas.add('P');
  if (strategy) areas.add('S');
  if (racing) areas.add('W');

  // Family/casual games are accessible titles without a more specific main
  // area. Missing weight (0) must not be interpreted as a light game.
  if (!areas.size) {
    areas.add(category(1041) || (weight > 0 && weight < strategyWeight) ? 'F' : 'X');
  }

  for (const area of bggAreas) {
    if (hasTag(area.tag.type, area.tag.id)) areas.add(area.id);
  }
  return galleryAreas.filter(area => areas.has(area.id)).map(area => area.id);
}
