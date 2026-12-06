import { backdrops } from '../data/backdrops.ts';
import { cloneCast, createCast } from '../data/cast.ts';
import { characters, hasTrait } from '../data/characters.ts';
import type { LevelDef } from '../data/levels.ts';
import type { BackdropId, CastState, CharacterId, Mood, Tone } from '../data/types.ts';

export interface PanelInput {
  backdropId: BackdropId | null;
  characterIds: CharacterId[];
}

export interface RuleResult {
  caption: string;
  tone: Tone;
  filled: boolean;
}

export interface PanelOutcome extends RuleResult {
  cast: CastState;
}

export interface LevelEval {
  panels: PanelOutcome[];
  finalState: CastState;
  complete: boolean;
  won: boolean;
}

interface ResolvedPanel {
  backdropId: BackdropId;
  pair: [CharacterId, CharacterId];
}

interface Rule {
  id: string;
  match: (state: CastState, panel: ResolvedPanel) => boolean;
  apply: (state: CastState, panel: ResolvedPanel) => RuleResult;
}

/**
 * First matching rule wins and may mutate `state`.
 * Add a new interaction by inserting a rule above the place rules.
 * Ghosts currently stall a panel; a future "ghost scares someone" rule
 * belongs above `haunted`.
 */
const rules: readonly Rule[] = [
  {
    id: 'haunted',
    match: (state, panel) => panel.pair.some((id) => !state[id].alive),
    apply: () => beat('A ghost fills the panel. Nothing changes.', 'idle', true),
  },
  {
    id: 'trickster',
    match: (_state, panel) => panel.pair.some((id) => hasTrait(id, 'trickster')),
    apply: (_state, panel) => {
      const trickster = panel.pair.find((id) => hasTrait(id, 'trickster')) ?? panel.pair[0];
      return beat(`${characters[trickster].name} pranks the moment. Nothing sticks.`, 'idle', true);
    },
  },
  {
    id: 'grove',
    match: (_state, panel) => panel.backdropId === 'grove',
    apply: applyGrove,
  },
  {
    id: 'arena',
    match: (_state, panel) => panel.backdropId === 'arena',
    apply: applyArena,
  },
  {
    id: 'throne',
    match: (_state, panel) => panel.backdropId === 'throne',
    apply: applyThrone,
  },
];

export function evaluateLevel(level: LevelDef, panels: readonly PanelInput[]): LevelEval {
  const state = createCast(level.initial);
  const outcomes: PanelOutcome[] = [];
  for (const panel of panels) {
    const result = evaluatePanel(state, panel);
    outcomes.push({ ...result, cast: cloneCast(state) });
  }
  const complete = outcomes.length === level.panels && outcomes.every((panel) => panel.filled);
  return {
    panels: outcomes,
    finalState: cloneCast(state),
    complete,
    won: meetsWin(level, state, complete),
  };
}

export function evaluatePanel(state: CastState, panel: PanelInput): RuleResult {
  const backdropId = panel.backdropId;
  const ids = panel.characterIds;
  if (!backdropId && ids.length === 0) return beat('Blank panel.', 'idle', false);
  if (!backdropId) return beat('Add a place.', 'idle', false);
  if (ids.length === 0) return beat(`Empty ${backdrops[backdropId].place}.`, 'idle', false);
  const left = ids[0];
  const right = ids[1];
  if (!left) return beat('Add a person.', 'idle', false);
  if (!right) return beat(`${characters[left].name} waits in the ${backdrops[backdropId].place}.`, 'idle', false);
  if (left === right) return beat('Pick two different people.', 'bad', false);

  const resolved: ResolvedPanel = { backdropId, pair: [left, right] };
  for (const rule of rules) {
    if (rule.match(state, resolved)) return rule.apply(state, resolved);
  }
  return beat('Nothing happens.', 'idle', true);
}

function applyGrove(state: CastState, panel: ResolvedPanel): RuleResult {
  const [left, right] = panel.pair;
  if (mutualLove(state, left, right)) {
    const needsCalm = state[left].mood !== 'lovestruck' || state[right].mood !== 'lovestruck';
    if (!needsCalm) return beat('Already in love. The grove is quiet.', 'idle', true);
    state[left].mood = 'lovestruck';
    state[right].mood = 'lovestruck';
    return beat('The grove calms them.', 'good', true);
  }

  const jealous = markJealousy(state, panel.pair);
  bindLove(state, left, right);
  const jealousLine = jealousSentence(jealous);
  return beat(`${joinNames(panel.pair)} fall in love.${jealousLine}`, 'shift', true);
}

function applyArena(state: CastState, panel: ResolvedPanel): RuleResult {
  const [left, right] = panel.pair;
  if (!isRiled(state[left].mood) && !isRiled(state[right].mood)) {
    return beat('No anger here. They walk away.', 'idle', true);
  }

  const winner = duelWinner(state, panel.pair);
  const loser = winner === left ? right : left;
  state[loser].alive = false;
  state[loser].mood = 'calm';
  clearMarriage(state, loser);
  state[winner].mood = 'shaken';
  clearMarriage(state, winner);
  return beat(
    `${characters[winner].name} wins the duel. ${characters[loser].name} becomes a ghost. ${characters[winner].name} is shaken.`,
    'shift',
    true,
  );
}

function applyThrone(state: CastState, panel: ResolvedPanel): RuleResult {
  const [left, right] = panel.pair;
  if (!mutualLove(state, left, right)) return beat('The throne needs true love.', 'bad', true);

  const claim = livingClaim(state, panel.pair);
  if (claim) return beat(`${characters[claim].name} still has a living claim.`, 'bad', true);

  const unsettled = panel.pair.filter((id) => state[id].mood !== 'lovestruck');
  if (unsettled.length > 0) {
    const shaken = unsettled.every((id) => state[id].mood === 'shaken');
    const verb = unsettled.length > 1 ? 'are' : 'is';
    const why = shaken ? 'shaken' : 'unsettled';
    return beat(`${joinNames([unsettled[0], unsettled[1]].filter(isCharacter))} ${verb} too ${why} to wed.`, 'bad', true);
  }

  state[left].marriedTo = right;
  state[right].marriedTo = left;
  const titlePair = isTitlePair(left, right);
  const caption = titlePair
    ? `The queen weds ${characters[left].name} and ${characters[right].name}.`
    : `The queen weds ${characters[left].name} and ${characters[right].name}. That is not the title.`;
  return beat(caption, titlePair ? 'good' : 'shift', true);
}

function meetsWin(level: LevelDef, state: CastState, complete: boolean): boolean {
  const win = level.win;
  switch (win.type) {
    case 'married':
      return (!win.requireFullPage || complete) && isMarried(state, win.a, win.b);
    default: {
      const exhaustive: never = win.type;
      return exhaustive;
    }
  }
}

function isMarried(state: CastState, a: CharacterId, b: CharacterId): boolean {
  return state[a].alive && state[b].alive && state[a].marriedTo === b && state[b].marriedTo === a;
}

function isTitlePair(a: CharacterId, b: CharacterId): boolean {
  return (a === 'pip' && b === 'bramble') || (a === 'bramble' && b === 'pip');
}

function mutualLove(state: CastState, a: CharacterId, b: CharacterId): boolean {
  return state[a].loves === b && state[b].loves === a;
}

function markJealousy(state: CastState, pair: [CharacterId, CharacterId]): CharacterId[] {
  const jealous: CharacterId[] = [];
  for (const id of Object.keys(state) as CharacterId[]) {
    if (id === pair[0] || id === pair[1]) continue;
    const person = state[id];
    if (person.alive && (person.loves === pair[0] || person.loves === pair[1])) {
      person.mood = 'jealous';
      jealous.push(id);
    }
  }
  return jealous;
}

function bindLove(state: CastState, a: CharacterId, b: CharacterId): void {
  clearMarriage(state, a);
  clearMarriage(state, b);
  state[a].loves = b;
  state[b].loves = a;
  state[a].mood = 'lovestruck';
  state[b].mood = 'lovestruck';
}

function clearMarriage(state: CastState, id: CharacterId): void {
  const spouse = state[id].marriedTo;
  state[id].marriedTo = null;
  if (spouse && state[spouse].marriedTo === id) state[spouse].marriedTo = null;
}

function livingClaim(state: CastState, pair: [CharacterId, CharacterId]): CharacterId | null {
  for (const id of Object.keys(state) as CharacterId[]) {
    if (id === pair[0] || id === pair[1]) continue;
    const person = state[id];
    if (person.alive && (person.loves === pair[0] || person.loves === pair[1])) return id;
  }
  return null;
}

function duelWinner(state: CastState, pair: [CharacterId, CharacterId]): CharacterId {
  const knights = pair.filter((id) => hasTrait(id, 'knight'));
  const knight = knights[0];
  if (knights.length === 1 && knight) return knight;
  const riled = pair.filter((id) => isRiled(state[id].mood));
  const angry = riled[0];
  if (riled.length === 1 && angry) return angry;
  return pair[0];
}

function isRiled(mood: Mood): boolean {
  switch (mood) {
    case 'jealous':
    case 'shaken':
      return true;
    case 'calm':
    case 'lovestruck':
      return false;
    default: {
      const exhaustive: never = mood;
      return exhaustive;
    }
  }
}

function jealousSentence(ids: CharacterId[]): string {
  if (ids.length === 0) return '';
  const verb = ids.length === 1 ? 'turns' : 'turn';
  return ` ${joinNames(ids)} ${verb} jealous.`;
}

function joinNames(ids: readonly (CharacterId | undefined)[]): string {
  const names = ids.filter(isCharacter).map((id) => characters[id].name);
  if (names.length === 0) return 'Someone';
  if (names.length === 1) return names[0] ?? 'Someone';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

function isCharacter(id: CharacterId | undefined): id is CharacterId {
  return id !== undefined;
}

function beat(caption: string, tone: Tone, filled: boolean): RuleResult {
  return { caption, tone, filled };
}
