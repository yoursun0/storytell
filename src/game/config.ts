import Phaser from 'phaser';
import { MenuScene } from '../scenes/MenuScene.ts';
import { PlayScene } from '../scenes/PlayScene.ts';
import { GAME_HEIGHT, GAME_WIDTH } from '../view/metrics.ts';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#c6ae86',
  banner: false,
  render: {
    preserveDrawingBuffer: true,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [MenuScene, PlayScene],
};
