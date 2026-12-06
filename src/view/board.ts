import type { BackdropId, CharacterId } from '../data/types.ts';
import type { PanelInput } from '../rules/evaluate.ts';

export type Piece = { kind: 'place'; id: BackdropId } | { kind: 'cast'; id: CharacterId };
export type SlotIndex = 0 | 1 | 2;
export type Draft = [Piece | null, Piece | null, Piece | null];

export interface Address {
  panel: number;
  slot: SlotIndex;
}

export function readPanel([place, left, right]: Draft): PanelInput {
  return {
    backdropId: place?.kind === 'place' ? place.id : null,
    characterIds: [left, right].flatMap((piece) => piece?.kind === 'cast' ? [piece.id] : []),
  };
}

export function sameSlot(a: Address, b: Address): boolean {
  return a.panel === b.panel && a.slot === b.slot;
}

export function slotKind(slot: SlotIndex): Piece['kind'] {
  return slot === 0 ? 'place' : 'cast';
}

export function placePiece(
  board: Draft[],
  piece: Piece,
  target: Address,
  origin?: Address,
): 'wrong-kind' | 'duplicate' | 'swap-duplicate' | 'placed' {
  if (piece.kind !== slotKind(target.slot)) return 'wrong-kind';
  if (origin && sameSlot(origin, target)) return 'placed';

  const destination = board[target.panel];
  const previous = destination[target.slot];
  const partner = target.slot === 1 ? 2 : 1;
  if (piece.kind === 'cast' && origin?.panel !== target.panel && destination[partner]?.id === piece.id) {
    return 'duplicate';
  }
  if (origin) {
    const other = origin.slot === 1 ? 2 : 1;
    if (previous?.kind === 'cast' && origin.panel !== target.panel && board[origin.panel][other]?.id === previous.id) {
      return 'swap-duplicate';
    }
    board[origin.panel][origin.slot] = previous;
  }
  destination[target.slot] = piece;
  return 'placed';
}
