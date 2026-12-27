export interface Item {
  id: number;
  externalSrc: string;
  rating: number;
  backgroundImage: string;
  thumbnail: string;
  coverColor?: string;
  name: string;
  year: number;
  minAge?: number;
  description?: string;
  minPlayers: number;
  maxPlayers: number;
  minPlayTime: number;
  maxPlayTime: number;
  playTime: number;
  bestPlayers_numeric: number[];
  bestPlayers_raw: string[];
  bestPlayers: string;
  weight_raw: number;
  weight: string;
  caption: string;
  tags: string[];
  links: Array<{
    type: string;
    id: number;
    value: string;
    inbound?: boolean;
  }>;
  status: {
    own: number;
    prevowned: number;
    fortrade: number;
    want: number;
    wanttoplay: number;
    wanttobuy: number;
    wishlist: number;
    preordered: number;
    lastmodified: string;
  };
}

export type Collection = Item[];
export type Links = Record<string, number>;
