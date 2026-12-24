import type {Item} from "./types";

export function getPlayerRecommendation(item: Item) {
  if (item.minPlayers === item.maxPlayers) {
    return item.minPlayers;
  }
  return `${item.minPlayers}-${item.maxPlayers} (${item.bestPlayers})`;
}

export function getPlayTimeRecommendation(item: Item) {
  if (item.minPlayTime === item.maxPlayTime) {
    return `${item.playTime}'`;
  }
  return `${item.minPlayTime}-${item.maxPlayTime}'`;
}
