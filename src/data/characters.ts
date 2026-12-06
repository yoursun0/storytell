import type { CharacterColors, CharacterId, Trait } from './types.ts';
import { CHARACTER_IDS } from './types.ts';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  blurb: string;
  traits: readonly Trait[];
  colors: CharacterColors;
}

export const characters: Record<CharacterId, CharacterDef> = {
  pip: {
    id: 'pip',
    name: 'Pip',
    role: 'Baker',
    blurb: 'The baker in the title.',
    traits: [],
    colors: {
      skin: 0xf2c1a0,
      hair: 0xc4542c,
      cloth: 0xfff6ea,
      accent: 0xe07a3d,
      extra: 0xf6d48a,
    },
  },
  bramble: {
    id: 'bramble',
    name: 'Bramble',
    role: 'Knight',
    blurb: 'The knight in the title. Knights win duels.',
    traits: ['knight'],
    colors: {
      skin: 0xf0c2a4,
      hair: 0x3d4c57,
      cloth: 0x5d6b73,
      accent: 0x8e3d38,
      extra: 0xe3b23c,
    },
  },
  vex: {
    id: 'vex',
    name: 'Vex',
    role: 'Rival',
    blurb: 'Starts promised to Bramble, who does not love Vex back.',
    traits: [],
    colors: {
      skin: 0xe8b89a,
      hair: 0x2a2340,
      cloth: 0x5c3d73,
      accent: 0xc46b8a,
      extra: 0xf2d2dc,
    },
  },
  nettle: {
    id: 'nettle',
    name: 'Nettle',
    role: 'Queen',
    blurb: 'A queen who can love, duel, and wed like anyone else.',
    traits: [],
    colors: {
      skin: 0xf0c4a4,
      hair: 0x1f3d32,
      cloth: 0x2f6d4f,
      accent: 0xe3b23c,
      extra: 0xf7f1dc,
    },
  },
  luma: {
    id: 'luma',
    name: 'Luma',
    role: 'Fox',
    blurb: 'If Luma is in a panel, the moment becomes a prank.',
    traits: ['trickster'],
    colors: {
      skin: 0xf6d7a8,
      hair: 0xe07a32,
      cloth: 0xc45a22,
      accent: 0xe25b45,
      extra: 0x2a2118,
    },
  },
};

export function isCharacterId(id: string): id is CharacterId {
  return (CHARACTER_IDS as readonly string[]).includes(id);
}

export function hasTrait(id: CharacterId, trait: Trait): boolean {
  return characters[id].traits.includes(trait);
}
