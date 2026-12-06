import { backdrops } from '../data/backdrops.ts';
import { characters } from '../data/characters.ts';
import type { BackdropId, CharacterId, VisualState } from '../data/types.ts';
import { PLACE_ART } from './metrics.ts';
import { INK } from '../theme.ts';

const FACE = 0x241c16;

export function paintCharacter(
  g: Phaser.GameObjects.Graphics,
  id: CharacterId,
  view: VisualState,
): void {
  const colors = characters[id].colors;
  const skin = soften(colors.skin, !view.alive);
  const hair = soften(colors.hair, !view.alive);
  const cloth = soften(colors.cloth, !view.alive);
  const accent = soften(colors.accent, !view.alive);
  const extra = soften(colors.extra, !view.alive);
  const kit: Kit = { skin, hair, cloth, accent, extra };

  g.clear();
  shadow(g);
  switch (id) {
    case 'pip':
      drawPip(g, kit, view);
      break;
    case 'bramble':
      drawBramble(g, kit, view);
      break;
    case 'vex':
      drawVex(g, kit, view);
      break;
    case 'nettle':
      drawNettle(g, kit, view);
      break;
    case 'luma':
      drawLuma(g, kit, view);
      break;
    default: {
      const exhaustive: never = id;
      void exhaustive;
      break;
    }
  }
  paintBadge(g, view);
  if (!view.alive) paintWisps(g);
}

export function paintBackdrop(g: Phaser.GameObjects.Graphics, id: BackdropId): void {
  g.clear();
  switch (id) {
    case 'grove':
      drawGrove(g);
      break;
    case 'arena':
      drawArena(g);
      break;
    case 'throne':
      drawThrone(g);
      break;
    default: {
      const exhaustive: never = id;
      void exhaustive;
      break;
    }
  }
}

export function characterName(id: CharacterId, alive: boolean): { text: string; color: string } {
  return {
    text: characters[id].name,
    color: alive ? '#241c16' : '#6d7c86',
  };
}

export function backdropName(id: BackdropId): string {
  return backdrops[id].name;
}

interface Kit {
  skin: number;
  hair: number;
  cloth: number;
  accent: number;
  extra: number;
}

function drawPip(g: Phaser.GameObjects.Graphics, kit: Kit, view: VisualState): void {
  blob(g, 0, 18, 62, 50, kit.cloth);
  blob(g, 0, 22, 36, 34, kit.extra);
  blob(g, 0, -24, 40, 36, kit.skin);
  blob(g, 0, -44, 20, 16, kit.hair);
  blob(g, -16, -30, 14, 12, kit.hair);
  blob(g, 16, -30, 14, 12, kit.hair);
  paintFace(g, view, -26, -14);
  blob(g, 28, 16, 18, 12, kit.accent);
  g.lineStyle(2, FACE, 1);
  g.beginPath();
  g.moveTo(22, 16);
  g.lineTo(34, 16);
  g.strokePath();
}

function drawBramble(g: Phaser.GameObjects.Graphics, kit: Kit, view: VisualState): void {
  tri(g, -8, -8, -34, 40, 8, 28, kit.accent);
  blob(g, 4, 16, 34, 58, kit.cloth);
  blob(g, 2, -24, 34, 32, kit.skin);
  blob(g, 16, -46, 12, 22, kit.extra);
  blob(g, -30, 18, 22, 26, kit.extra);
  g.lineStyle(3, FACE, 1);
  g.strokeCircle(-30, 18, 8);
  paintFace(g, view, -26, -14);
}

function drawVex(g: Phaser.GameObjects.Graphics, kit: Kit, view: VisualState): void {
  tri(g, 0, -58, -22, -24, 22, -24, kit.hair);
  blob(g, 0, 18, 30, 56, kit.cloth);
  blob(g, 0, -22, 32, 30, kit.skin);
  blob(g, -14, -34, 16, 14, kit.hair);
  blob(g, 14, -34, 16, 14, kit.hair);
  g.lineStyle(3, kit.accent, 1);
  g.beginPath();
  g.moveTo(24, 8);
  g.lineTo(24, 28);
  g.strokePath();
  blob(g, 24, 4, 10, 10, kit.accent);
  paintFace(g, view, -24, -12);
}

function drawNettle(g: Phaser.GameObjects.Graphics, kit: Kit, view: VisualState): void {
  tri(g, 0, -10, -36, 46, 36, 46, kit.cloth);
  g.lineStyle(3, FACE, 1);
  g.strokeTriangle(0, -10, -36, 46, 36, 46);
  blob(g, 0, -28, 32, 30, kit.skin);
  blob(g, 0, -46, 28, 14, kit.hair);
  tri(g, -14, -52, -8, -66, -2, -52, kit.accent);
  tri(g, -4, -54, 0, -70, 4, -54, kit.accent);
  tri(g, 2, -52, 8, -66, 14, -52, kit.accent);
  paintFace(g, view, -30, -18);
}

function drawLuma(g: Phaser.GameObjects.Graphics, kit: Kit, view: VisualState): void {
  g.lineStyle(3, FACE, 1);
  g.beginPath();
  g.arc(-36, 28, 18, 0.2 * Math.PI, 1.35 * Math.PI, false);
  g.strokePath();
  tri(g, -16, -36, -30, -62, 0, -40, kit.hair);
  tri(g, 16, -36, 30, -62, 0, -40, kit.hair);
  tri(g, -14, -40, -24, -56, -4, -42, kit.accent);
  tri(g, 14, -40, 24, -56, 4, -42, kit.accent);
  blob(g, 0, 16, 48, 40, kit.hair);
  blob(g, 0, 20, 24, 22, kit.skin);
  blob(g, 0, -16, 36, 30, kit.skin);
  blob(g, 0, -8, 16, 12, kit.hair);
  paintFace(g, view, -18, -6);
  blob(g, 0, -4, 8, 6, kit.extra);
}

function drawGrove(g: Phaser.GameObjects.Graphics): void {
  const colors = backdrops.grove.colors;
  card(g, colors.sky);
  g.fillStyle(colors.ground, 1);
  g.fillEllipse(0, 34, 230, 58);
  tree(g, -62, 8, colors.accent, colors.detail);
  tree(g, 58, 4, colors.accent, colors.detail);
  blob(g, -20, 30, 8, 8, 0xe25b8a);
  blob(g, 18, 36, 7, 7, 0xe3b23c);
  banner(g);
}

function drawArena(g: Phaser.GameObjects.Graphics): void {
  const colors = backdrops.arena.colors;
  card(g, colors.sky);
  g.fillStyle(colors.ground, 1);
  g.fillEllipse(0, 22, 180, 52);
  g.lineStyle(3, FACE, 1);
  g.strokeEllipse(0, 22, 180, 52);
  pennant(g, -78, colors.accent);
  pennant(g, 78, colors.detail);
  banner(g);
}

function drawThrone(g: Phaser.GameObjects.Graphics): void {
  const colors = backdrops.throne.colors;
  card(g, colors.sky);
  g.fillStyle(colors.ground, 1);
  g.fillRect(-124, 18, 248, 38);
  g.fillStyle(colors.accent, 1);
  g.fillRoundedRect(-28, -18, 56, 48, 8);
  g.lineStyle(3, FACE, 1);
  g.strokeRoundedRect(-28, -18, 56, 48, 8);
  g.fillStyle(colors.detail, 1);
  g.fillCircle(0, -30, 8);
  g.lineStyle(2, FACE, 1);
  g.strokeCircle(0, -30, 8);
  banner(g);
}

function paintFace(g: Phaser.GameObjects.Graphics, view: VisualState, eyeY: number, mouthY: number): void {
  if (!view.alive) {
    g.lineStyle(2.5, FACE, 1);
    g.strokeCircle(-8, eyeY, 4);
    g.strokeCircle(8, eyeY, 4);
    g.strokeEllipse(0, mouthY, 8, 10);
    return;
  }

  switch (view.mood) {
    case 'lovestruck':
      squint(g, -8, eyeY);
      squint(g, 8, eyeY);
      g.fillStyle(0xf09aa0, 0.95);
      g.fillEllipse(-16, eyeY + 6, 8, 5);
      g.fillEllipse(16, eyeY + 6, 8, 5);
      smile(g, mouthY);
      break;
    case 'jealous':
      dotEyes(g, eyeY, 2.6);
      angryBrows(g, eyeY);
      frown(g, mouthY);
      break;
    case 'shaken':
      dotEyes(g, eyeY, 3.4);
      g.fillStyle(0xfffaf0, 1);
      g.fillCircle(-7, eyeY - 1, 1.2);
      g.fillCircle(9, eyeY - 1, 1.2);
      g.lineStyle(2.5, FACE, 1);
      g.strokeCircle(0, mouthY, 3);
      g.fillStyle(0x7eb6d6, 1);
      g.fillEllipse(20, eyeY + 8, 5, 8);
      break;
    case 'calm':
      dotEyes(g, eyeY, 2.8);
      smile(g, mouthY);
      break;
    default: {
      const exhaustive: never = view.mood;
      void exhaustive;
      break;
    }
  }
}

function paintBadge(g: Phaser.GameObjects.Graphics, view: VisualState): void {
  const x = 46;
  const y = -6;
  if (!view.alive) {
    g.fillStyle(0xd5e4ee, 1);
    g.fillCircle(x, y, 8);
    g.lineStyle(2, FACE, 1);
    g.strokeCircle(x, y, 8);
    g.strokeCircle(x - 3, y - 1, 1.4);
    g.strokeCircle(x + 3, y - 1, 1.4);
    return;
  }
  switch (view.mood) {
    case 'calm':
      return;
    case 'lovestruck':
      heart(g, x, y, 9, 0xe25b8a);
      return;
    case 'jealous':
      g.fillStyle(0xa33b3b, 1);
      g.fillCircle(x, y, 8);
      g.lineStyle(2, FACE, 1);
      g.strokeCircle(x, y, 8);
      g.lineStyle(2, 0xfffaf0, 1);
      g.beginPath();
      g.moveTo(x - 3, y - 3);
      g.lineTo(x + 3, y + 3);
      g.moveTo(x + 3, y - 3);
      g.lineTo(x - 3, y + 3);
      g.strokePath();
      return;
    case 'shaken':
      g.fillStyle(0x7eb6d6, 1);
      g.fillEllipse(x, y, 8, 12);
      g.lineStyle(2, FACE, 1);
      g.strokeEllipse(x, y, 8, 12);
      return;
    default: {
      const exhaustive: never = view.mood;
      void exhaustive;
    }
  }
}

function paintWisps(g: Phaser.GameObjects.Graphics): void {
  g.lineStyle(2, 0x8eafc4, 0.95);
  g.beginPath();
  g.arc(-34, 8, 14, 0.7 * Math.PI, 1.45 * Math.PI, false);
  g.strokePath();
  g.beginPath();
  g.arc(36, 18, 12, 1.6 * Math.PI, 2.2 * Math.PI, false);
  g.strokePath();
}

function squint(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
  g.lineStyle(2.5, FACE, 1);
  g.beginPath();
  g.arc(x, y + 3, 4.5, 1.18 * Math.PI, 1.82 * Math.PI, false);
  g.strokePath();
}

function dotEyes(g: Phaser.GameObjects.Graphics, y: number, radius: number): void {
  g.fillStyle(FACE, 1);
  g.fillCircle(-8, y, radius);
  g.fillCircle(8, y, radius);
}

function angryBrows(g: Phaser.GameObjects.Graphics, y: number): void {
  g.lineStyle(2.5, FACE, 1);
  g.beginPath();
  g.moveTo(-15, y - 8);
  g.lineTo(-3, y - 3);
  g.moveTo(15, y - 8);
  g.lineTo(3, y - 3);
  g.strokePath();
}

function smile(g: Phaser.GameObjects.Graphics, y: number): void {
  g.lineStyle(2.5, FACE, 1);
  g.beginPath();
  g.arc(0, y - 2, 6, 0.15 * Math.PI, 0.85 * Math.PI, false);
  g.strokePath();
}

function frown(g: Phaser.GameObjects.Graphics, y: number): void {
  g.lineStyle(2.5, FACE, 1);
  g.beginPath();
  g.arc(0, y + 6, 6, 1.15 * Math.PI, 1.85 * Math.PI, false);
  g.strokePath();
}

function heart(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, fill: number): void {
  drawHeart(g, x, y, size * 1.2, FACE);
  drawHeart(g, x, y, size, fill);
}

function drawHeart(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number, fill: number): void {
  g.fillStyle(fill, 1);
  g.fillCircle(x - size * 0.32, y, size * 0.36);
  g.fillCircle(x + size * 0.32, y, size * 0.36);
  g.fillTriangle(x - size * 0.68, y + size * 0.12, x + size * 0.68, y + size * 0.12, x, y + size * 0.95);
}

function shadow(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0x241c16, 0.08);
  g.fillEllipse(0, 48, 54, 12);
}

function blob(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: number,
): void {
  g.fillStyle(fill, 1);
  g.fillEllipse(x, y, w, h);
  g.lineStyle(3, FACE, 1);
  g.strokeEllipse(x, y, w, h);
}

function tri(
  g: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  fill: number,
): void {
  g.fillStyle(fill, 1);
  g.fillTriangle(x1, y1, x2, y2, x3, y3);
  g.lineStyle(3, FACE, 1);
  g.strokeTriangle(x1, y1, x2, y2, x3, y3);
}

function tree(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  leaf: number,
  trunk: number,
): void {
  g.fillStyle(trunk, 1);
  g.fillRect(x - 4, y, 8, 22);
  blob(g, x, y - 8, 36, 32, leaf);
}

function pennant(g: Phaser.GameObjects.Graphics, x: number, color: number): void {
  g.fillStyle(0x6b4a32, 1);
  g.fillRect(x - 2, -36, 4, 46);
  g.fillStyle(color, 1);
  g.fillTriangle(x + 2, -34, x + 22, -24, x + 2, -14);
  g.lineStyle(2, FACE, 1);
  g.strokeTriangle(x + 2, -34, x + 22, -24, x + 2, -14);
}

function card(g: Phaser.GameObjects.Graphics, fill: number): void {
  const x = -PLACE_ART.w / 2;
  const y = -PLACE_ART.h / 2;
  g.fillStyle(fill, 1);
  g.fillRoundedRect(x, y, PLACE_ART.w, PLACE_ART.h, 12);
  g.lineStyle(3, INK, 1);
  g.strokeRoundedRect(x, y, PLACE_ART.w, PLACE_ART.h, 12);
}

function banner(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(0xfffaf0, 0.94);
  g.fillRoundedRect(-42, 30, 84, 18, 8);
  g.lineStyle(2, INK, 1);
  g.strokeRoundedRect(-42, 30, 84, 18, 8);
}

function soften(color: number, ghost: boolean): number {
  if (!ghost) return color;
  const mix = (channel: number, toward: number) => Math.round(channel * 0.35 + toward * 0.65);
  const red = (color >> 16) & 255;
  const green = (color >> 8) & 255;
  const blue = color & 255;
  return (mix(red, 210) << 16) | (mix(green, 224) << 8) | mix(blue, 232);
}
