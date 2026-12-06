import type { BackdropId, CharacterId, CharacterState, WinCondition } from './types.ts';

export interface LevelDef {
  id: string;
  title: string;
  premise: string;
  panels: number;
  characterIds: readonly CharacterId[];
  backdropIds: readonly BackdropId[];
  initial: Partial<Record<CharacterId, Partial<CharacterState>>>;
  hints: readonly string[];
  win: WinCondition;
}

/**
 * Two tales both make the title true:
 * - Vex falls for Nettle instead, then Pip and Bramble wed, then any quiet last panel.
 * - Vex duels Bramble and becomes a ghost, the grove calms Bramble, then they wed.
 */
const bakerWedsKnight: LevelDef = {
  id: 'baker-weds-knight',
  title: 'The Baker Marries the Knight',
  premise: 'Vex is promised to Sir Bramble, who does not love them back. Make the title true.',
  panels: 4,
  characterIds: ['pip', 'bramble', 'vex', 'nettle', 'luma'],
  backdropIds: ['grove', 'arena', 'throne'],
  initial: {
    vex: { loves: 'bramble' },
  },
  hints: [
    'The page is read from left to right. Earlier panels change who people are later.',
    'Vex begins promised to Bramble. Select a place in the tray to read its rule.',
    'A grove makes two living people fall in love, and turns their old loves jealous.',
    'The throne will not marry Pip and Bramble while a living person still loves one of them.',
    'A new grove meeting can give that person someone else to love.',
    'In the arena, jealousy starts a duel. If Bramble is there, the knight wins and the loser becomes a ghost.',
    'A duel leaves the winner shaken. The throne refuses a shaken heart until the grove calms them.',
    'Leave Luma out of serious panels. Fill all four. More than one tale can make the title true.',
  ],
  win: {
    type: 'married',
    a: 'pip',
    b: 'bramble',
    requireFullPage: true,
  },
};

export const levels: readonly LevelDef[] = [bakerWedsKnight];
export const openingLevel: LevelDef = bakerWedsKnight;
