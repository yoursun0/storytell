import { characters } from './characters.ts';
import type { CastState, CharacterId, CharacterState, Mood } from './types.ts';
import { CHARACTER_IDS } from './types.ts';

export function createCast(initial: Partial<Record<CharacterId, Partial<CharacterState>>>): CastState {
  const cast = {} as CastState;
  for (const id of CHARACTER_IDS) {
    const extra = initial[id];
    cast[id] = {
      alive: extra?.alive ?? true,
      mood: extra?.mood ?? 'calm',
      loves: extra?.loves ?? null,
      marriedTo: extra?.marriedTo ?? null,
    };
  }
  return cast;
}

export function cloneCast(cast: CastState): CastState {
  return structuredClone(cast);
}

export function describePerson(id: CharacterId, state: CharacterState): string {
  const name = characters[id].name;
  if (!state.alive) return `${name} is a ghost`;
  if (state.marriedTo) return `${name} is married to ${characters[state.marriedTo].name}`;
  return phraseForMood(name, state.mood, state.loves);
}

export function describeCast(state: CastState): string {
  const phrases = CHARACTER_IDS.map((id) => describePerson(id, state[id]));
  return `By the end of the page: ${phrases.join('   ·   ')}`;
}

function phraseForMood(name: string, mood: Mood, loves: CharacterId | null): string {
  const beloved = loves ? characters[loves].name : null;
  switch (mood) {
    case 'lovestruck':
      return beloved ? `${name} loves ${beloved}` : `${name} is lovestruck`;
    case 'jealous':
      return beloved ? `${name} is jealous over ${beloved}` : `${name} is jealous`;
    case 'shaken':
      return beloved ? `${name} loves ${beloved}, but is shaken` : `${name} is shaken`;
    case 'calm':
      return beloved ? `${name} is promised to ${beloved}` : `${name} is calm`;
    default: {
      const exhaustive: never = mood;
      return exhaustive;
    }
  }
}
