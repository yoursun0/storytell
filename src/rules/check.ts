import { openingLevel } from '../data/levels.ts';
import type { BackdropId, CharacterId } from '../data/types.ts';
import { evaluateLevel } from './evaluate.ts';
import type { PanelInput } from './evaluate.ts';

function panel(backdropId: BackdropId | null, ...characterIds: CharacterId[]): PanelInput {
  return { backdropId, characterIds };
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const duel = evaluateLevel(openingLevel, [
  panel('grove', 'pip', 'bramble'),
  panel('arena', 'vex', 'bramble'),
  panel('grove', 'pip', 'bramble'),
  panel('throne', 'pip', 'bramble'),
]);
assert(duel.won, 'the duel tale should win');
assert(duel.panels[0]?.cast.vex.mood === 'jealous', 'love should make Vex jealous');
assert(duel.panels[1]?.cast.vex.alive === false, 'Vex should become a ghost');
assert(duel.panels[1]?.cast.bramble.alive === true, 'the knight should survive');
assert(duel.panels[1]?.cast.bramble.mood === 'shaken', 'the winner should be shaken');
assert(duel.panels[2]?.cast.bramble.mood === 'lovestruck', 'the grove should calm Bramble');
assert(duel.finalState.pip.marriedTo === 'bramble', 'Pip should be married to Bramble');
assert(duel.finalState.bramble.marriedTo === 'pip', 'Bramble should be married to Pip');

const kindness = evaluateLevel(openingLevel, [
  panel('grove', 'pip', 'bramble'),
  panel('grove', 'vex', 'nettle'),
  panel('throne', 'pip', 'bramble'),
  panel('grove', 'pip', 'bramble'),
]);
assert(kindness.won, 'the kindness tale should win');
assert(kindness.finalState.vex.alive, 'Vex can survive by loving someone else');
assert(kindness.finalState.vex.loves === 'nettle', 'Vex should love Nettle');
assert(kindness.finalState.nettle.loves === 'vex', 'Nettle should love Vex');

const unfinished = evaluateLevel(openingLevel, [
  panel('grove', 'pip', 'bramble'),
  panel('grove', 'vex', 'nettle'),
  panel('throne', 'pip', 'bramble'),
  panel(null),
]);
assert(!unfinished.won, 'a blank panel should leave the page unfinished');
assert(unfinished.finalState.pip.marriedTo === 'bramble', 'the couple can still be wed');

const tooSoon = evaluateLevel(openingLevel, [
  panel('grove', 'pip', 'bramble'),
  panel('throne', 'pip', 'bramble'),
  panel('grove', 'pip', 'bramble'),
  panel('grove', 'pip', 'bramble'),
]);
assert(!tooSoon.won, 'a living claim should block the wedding');

const shaken = evaluateLevel(openingLevel, [
  panel('grove', 'pip', 'bramble'),
  panel('arena', 'vex', 'bramble'),
  panel('throne', 'pip', 'bramble'),
  panel('grove', 'pip', 'bramble'),
]);
assert(!shaken.won, 'a shaken knight should not wed before calming');
assert(shaken.finalState.pip.marriedTo === null, 'the refused vow should not stick');

const prank = evaluateLevel(openingLevel, [
  panel('grove', 'luma', 'pip'),
  panel('grove', 'pip', 'bramble'),
  panel('grove', 'vex', 'nettle'),
  panel('throne', 'pip', 'bramble'),
]);
assert(prank.panels[0]?.cast.pip.loves === null, 'Luma should block the first grove');
assert(prank.won, 'a later true tale should still win');

const haunted = evaluateLevel(openingLevel, [
  panel('grove', 'pip', 'bramble'),
  panel('arena', 'vex', 'bramble'),
  panel('arena', 'vex', 'pip'),
  panel('throne', 'pip', 'bramble'),
]);
assert(haunted.panels[2]?.caption.includes('ghost') === true, 'a ghost should stall the arena');
assert(haunted.finalState.pip.alive, 'Pip should not die to a ghost');
assert(!haunted.won, 'the shaken wedding should fail');

console.log('All tale checks passed.');
console.log('Duel:');
for (const beat of duel.panels) console.log(`  ${beat.tone}: ${beat.caption}`);
console.log('Kindness:');
for (const beat of kindness.panels) console.log(`  ${beat.tone}: ${beat.caption}`);
