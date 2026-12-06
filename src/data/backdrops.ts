import type { BackdropColors, BackdropId } from './types.ts';
import { BACKDROP_IDS } from './types.ts';

export interface BackdropDef {
  id: BackdropId;
  name: string;
  place: string;
  rule: string;
  blurb: string;
  colors: BackdropColors;
}

export const backdrops: Record<BackdropId, BackdropDef> = {
  grove: {
    id: 'grove',
    name: 'Grove',
    place: 'grove',
    rule: 'Love blooms, or calms',
    blurb: 'Two living people fall in love. If they already love each other, they calm down. Anyone else who loves one of them turns jealous.',
    colors: {
      sky: 0xc5dfb8,
      ground: 0x6e8f55,
      accent: 0x3f6b45,
      detail: 0x6b4a32,
    },
  },
  arena: {
    id: 'arena',
    name: 'Arena',
    place: 'arena',
    rule: 'Anger duels. Knights win',
    blurb: 'Jealousy or shaking starts a duel. A knight wins if present. The loser becomes a ghost. The winner is shaken.',
    colors: {
      sky: 0xf6d7a2,
      ground: 0xe6c48a,
      accent: 0xa33b3b,
      detail: 0x3d6f8f,
    },
  },
  throne: {
    id: 'throne',
    name: 'Throne',
    place: 'throne room',
    rule: 'Weds settled true love',
    blurb: 'Weds two settled lovers, unless some living person still loves one of them.',
    colors: {
      sky: 0xefe4f4,
      ground: 0xd9c4e6,
      accent: 0x6e4b86,
      detail: 0xe3b23c,
    },
  },
};

export function isBackdropId(id: string): id is BackdropId {
  return (BACKDROP_IDS as readonly string[]).includes(id);
}
