import { placePiece, readPanel } from './board.ts';
import type { Draft, Piece } from './board.ts';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const grove: Piece = { kind: 'place', id: 'grove' };
const pip: Piece = { kind: 'cast', id: 'pip' };
const bramble: Piece = { kind: 'cast', id: 'bramble' };
const vex: Piece = { kind: 'cast', id: 'vex' };
const board: Draft[] = [[grove, pip, bramble], [null, vex, null]];
const left = { panel: 0, slot: 1 } as const;
const right = { panel: 0, slot: 2 } as const;
const other = { panel: 1, slot: 1 } as const;

assert(placePiece(board, grove, right) === 'wrong-kind', 'a place cannot occupy a character slot');
assert(placePiece(board, pip, right) === 'duplicate', 'a piece from the tray cannot duplicate a character');
assert(placePiece(board, bramble, left, right) === 'placed', 'characters can swap seats in the same panel');
assert(readPanel(board[0]).characterIds.join(',') === 'bramble,pip', 'the rules receive the new seating order');

board[1][2] = bramble;
assert(placePiece(board, vex, left, other) === 'swap-duplicate', 'a swap cannot duplicate its displaced character');
assert(board[0][1] === bramble && board[1][1] === vex, 'a rejected swap leaves both pieces in place');

board[1][2] = null;
assert(placePiece(board, vex, left, other) === 'placed', 'a valid swap moves both characters');
assert(board[0][1] === vex && board[1][1] === bramble, 'both characters remain on the board after a swap');
console.log('All board placement checks passed.');
