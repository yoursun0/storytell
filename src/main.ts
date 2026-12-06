import Phaser from 'phaser';
import './style.css';
import { gameConfig } from './game/config.ts';

const globalKey = '__panelwright__';

async function main(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('700 64px Fraunces'),
      document.fonts.load('800 22px Nunito'),
    ]);
  } catch {
    // Canvas text falls back to Georgia and Segoe UI if the webfonts are blocked.
  }
  const host = globalThis as typeof globalThis & { [globalKey]?: Phaser.Game };
  host[globalKey]?.destroy(true);
  host[globalKey] = new Phaser.Game(gameConfig);
}

void main();
