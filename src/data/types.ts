export const CHARACTER_IDS = ['pip', 'bramble', 'vex', 'nettle', 'luma'] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];

export const BACKDROP_IDS = ['grove', 'arena', 'throne'] as const;
export type BackdropId = (typeof BACKDROP_IDS)[number];

export const MOODS = ['calm', 'lovestruck', 'jealous', 'shaken'] as const;
export type Mood = (typeof MOODS)[number];

export type Trait = 'knight' | 'trickster';

export type Tone = 'idle' | 'shift' | 'good' | 'bad';

export interface CharacterColors {
  skin: number;
  hair: number;
  cloth: number;
  accent: number;
  extra: number;
}

export interface BackdropColors {
  sky: number;
  ground: number;
  accent: number;
  detail: number;
}

export interface CharacterState {
  alive: boolean;
  mood: Mood;
  loves: CharacterId | null;
  marriedTo: CharacterId | null;
}

export type CastState = Record<CharacterId, CharacterState>;

export interface VisualState {
  alive: boolean;
  mood: Mood;
}

export const BASE_VISUAL: VisualState = { alive: true, mood: 'calm' };

export interface WinCondition {
  type: 'married';
  a: CharacterId;
  b: CharacterId;
  requireFullPage: boolean;
}
