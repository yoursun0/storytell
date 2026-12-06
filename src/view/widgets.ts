import Phaser from 'phaser';
import { FONT_BODY, INK, TEXT_RESOLUTION } from '../theme.ts';
import { PARCHMENT_KEY } from './art.ts';
import { containerHitRect, padBounds } from './hitArea.ts';
import { GAME_HEIGHT, GAME_WIDTH } from './metrics.ts';

export function drawTable(scene: Phaser.Scene): void {
  const shadow = scene.add.graphics().setDepth(0);
  shadow.fillStyle(0x2a2118, 0.22);
  shadow.fillRoundedRect(24, 26, GAME_WIDTH - 32, GAME_HEIGHT - 32, 28);

  if (scene.textures.exists(PARCHMENT_KEY)) {
    const page = scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, PARCHMENT_KEY).setDepth(1);
    page.setDisplaySize(GAME_WIDTH - 32, GAME_HEIGHT - 32);
    const maskGraphics = scene.make.graphics({ x: 0, y: 0 }, false);
    maskGraphics.fillStyle(0xffffff, 1);
    maskGraphics.fillRoundedRect(16, 16, GAME_WIDTH - 32, GAME_HEIGHT - 32, 28);
    page.setMask(maskGraphics.createGeometryMask());
  } else {
    const page = scene.add.graphics().setDepth(1);
    page.fillStyle(0xf6edd8, 1);
    page.fillRoundedRect(16, 16, GAME_WIDTH - 32, GAME_HEIGHT - 32, 28);
  }

  const frame = scene.add.graphics().setDepth(2);
  frame.lineStyle(5, INK, 1);
  frame.strokeRoundedRect(16, 16, GAME_WIDTH - 32, GAME_HEIGHT - 32, 28);
  frame.lineStyle(2, 0xfff6e4, 0.9);
  frame.strokeRoundedRect(22, 22, GAME_WIDTH - 44, GAME_HEIGHT - 44, 24);
}

export function drawPlaque(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  depth: number,
): Phaser.GameObjects.Graphics {
  const card = scene.add.graphics().setDepth(depth);
  card.fillStyle(0x2a2118, 0.16);
  card.fillRoundedRect(x + 5, y + 7, width, height, 22);
  card.fillStyle(0xfffaf0, 1);
  card.fillRoundedRect(x, y, width, height, 22);
  card.lineStyle(4, INK, 1);
  card.strokeRoundedRect(x, y, width, height, 22);
  card.lineStyle(2, 0xf3e2c2, 1);
  card.strokeRoundedRect(x + 7, y + 7, width - 14, height - 14, 16);
  return card;
}

export function addButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  onPress: () => void,
  options?: { fill?: number; fontSize?: number },
): Phaser.GameObjects.Container {
  const fill = options?.fill ?? 0x2a2118;
  const hover = 0x4a3828;
  const root = scene.add.container(x, y);
  const shadow = scene.add.rectangle(3, 4, width, height, 0x1a140f, 0.28);
  const background = scene.add.rectangle(0, 0, width, height, fill).setStrokeStyle(3, INK);
  const sheen = scene.add.rectangle(0, -height / 2 + 5, width - 12, 5, 0xfff3dd, 0.22);
  const text = scene.add.text(0, 1, label, {
    fontFamily: FONT_BODY,
    fontSize: `${options?.fontSize ?? 18}px`,
    color: '#fffaf0',
    fontStyle: 'bold',
    resolution: TEXT_RESOLUTION,
  }).setOrigin(0.5);
  root.add([shadow, background, sheen, text]);
  root.setSize(width, height);
  const face = padBounds(
    { left: -width / 2, top: -height / 2, right: width / 2, bottom: height / 2 },
    2,
  );
  const hit = containerHitRect(face, width, height);
  root.setInteractive(
    new Phaser.Geom.Rectangle(hit.x, hit.y, hit.width, hit.height),
    Phaser.Geom.Rectangle.Contains,
  );
  if (root.input) root.input.cursor = 'pointer';

  let pressed = false;
  root.on('pointerover', () => background.setFillStyle(hover));
  root.on('pointerout', () => {
    pressed = false;
    root.setScale(1);
    background.setFillStyle(fill);
  });
  root.on('pointerdown', () => {
    pressed = true;
    root.setScale(0.96);
  });
  root.on('pointerup', () => {
    root.setScale(1);
    if (!pressed) return;
    pressed = false;
    onPress();
  });
  return root;
}
