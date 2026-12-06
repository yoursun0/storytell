import type Phaser from 'phaser';
import type { VisualState } from '../data/types.ts';
import { BACKDROP_IDS, CHARACTER_IDS, MOODS } from '../data/types.ts';

export const PARCHMENT_KEY = 'parchment';

export function characterTextureKey(id: string, view: VisualState): string {
  return view.alive ? `${id}-${view.mood}` : `${id}-ghost`;
}

export function queueStoryArt(scene: Phaser.Scene): void {
  const queue = (key: string, url: string): void => {
    if (!scene.textures.exists(key)) scene.load.image(key, url);
  };

  for (const id of CHARACTER_IDS) {
    for (const mood of MOODS) {
      queue(`${id}-${mood}`, `/assets/characters/${id}-${mood}.png`);
    }
    queue(`${id}-ghost`, `/assets/characters/${id}-ghost.png`);
  }
  for (const id of BACKDROP_IDS) {
    queue(id, `/assets/places/${id}.jpg`);
  }
  queue(PARCHMENT_KEY, '/assets/ui/parchment.jpg');
}
