import Phaser from 'phaser';
import { isBackdropId } from '../data/backdrops.ts';
import { isCharacterId } from '../data/characters.ts';
import type { VisualState } from '../data/types.ts';
import { BASE_VISUAL } from '../data/types.ts';
import { FONT_BODY, TEXT_RESOLUTION } from '../theme.ts';
import { characterTextureKey } from './art.ts';
import { backdropName, characterName, paintBackdrop, paintCharacter } from './draw.ts';
import { containerHitRect, stickerBounds } from './hitArea.ts';
import type { TokenKind } from './metrics.ts';
import { BACKDROP_SCALE, CHARACTER_SCALE, FIGURE, PLACE_ART } from './metrics.ts';

export class StoryToken extends Phaser.GameObjects.Container {
  readonly kind: TokenKind;
  readonly refId: string;
  home: 'palette' | 'board' | 'decor';
  private readonly dragHit = new Phaser.Geom.Rectangle(0, 0, 1, 1);

  constructor(
    scene: Phaser.Scene,
    kind: TokenKind,
    refId: string,
    x: number,
    y: number,
    home: 'palette' | 'decor',
  ) {
    super(scene, x, y);
    this.kind = kind;
    this.refId = refId;
    this.home = home;
    scene.add.existing(this);
    const box = kind === 'character' ? FIGURE : PLACE_ART;
    this.setSize(box.w, box.h);
    this.redraw(BASE_VISUAL);
    if (home !== 'palette') {
      this.setDepth(8);
      return;
    }

    this.setScale(kind === 'character' ? CHARACTER_SCALE : BACKDROP_SCALE);
    this.setInteractive(this.dragHit, Phaser.Geom.Rectangle.Contains);
    if (this.input) this.input.cursor = 'pointer';
    scene.input.setDraggable(this, true);
    this.setDepth(20);
  }

  redraw(view: VisualState): void {
    this.removeAll(true);
    const box = this.kind === 'character' ? FIGURE : PLACE_ART;
    const imageY = this.kind === 'character' ? -6 : 0;
    const key = this.textureKey(view);
    let imageW = box.w;
    let imageH = box.h;
    if (key) {
      const image = new Phaser.GameObjects.Image(this.scene, 0, imageY, key);
      const fit = Math.min(box.w / image.width, box.h / image.height);
      image.setScale(fit);
      imageW = image.displayWidth;
      imageH = image.displayHeight;
      this.add(image);
    } else {
      const graphics = new Phaser.GameObjects.Graphics(this.scene);
      if (this.kind === 'character' && isCharacterId(this.refId)) {
        paintCharacter(graphics, this.refId, view);
      } else if (this.kind === 'backdrop' && isBackdropId(this.refId)) {
        paintBackdrop(graphics, this.refId);
      }
      this.add(graphics);
    }
    const label = this.makeLabel(view, box.h);
    if (label) this.add(label.root);
    const bounds = stickerBounds({
      box,
      image: { w: imageW, h: imageH, y: imageY },
      label: label ? { w: label.width, h: label.height, y: label.y } : undefined,
    });
    const hit = containerHitRect(bounds, box.w, box.h);
    this.dragHit.setTo(hit.x, hit.y, hit.width, hit.height);
    if (this.input) this.input.hitArea = this.dragHit;
  }

  private textureKey(view: VisualState): string | null {
    if (this.kind === 'character' && isCharacterId(this.refId)) {
      const key = characterTextureKey(this.refId, view);
      return this.scene.textures.exists(key) ? key : null;
    }
    if (this.kind === 'backdrop' && isBackdropId(this.refId) && this.scene.textures.exists(this.refId)) {
      return this.refId;
    }
    return null;
  }

  private makeLabel(
    view: VisualState,
    boxHeight: number,
  ): { root: Phaser.GameObjects.Container; width: number; height: number; y: number } | null {
    const named = this.labelCopy(view);
    if (!named) return null;
    const y = boxHeight / 2 - 14;
    const text = new Phaser.GameObjects.Text(this.scene, 0, y, named.text, {
      fontFamily: FONT_BODY,
      fontSize: '15px',
      color: named.color,
      fontStyle: 'bold',
      resolution: TEXT_RESOLUTION,
    });
    text.setOrigin(0.5);
    const width = Math.max(56, text.width + 18);
    const height = 22;
    const band = new Phaser.GameObjects.Graphics(this.scene);
    band.fillStyle(0xfffaf0, 0.94);
    band.fillRoundedRect(-width / 2, y - height / 2, width, height, 9);
    band.lineStyle(2, 0x241c16, 0.55);
    band.strokeRoundedRect(-width / 2, y - height / 2, width, height, 9);
    return {
      root: new Phaser.GameObjects.Container(this.scene, 0, 0, [band, text]),
      width,
      height,
      y,
    };
  }

  private labelCopy(view: VisualState): { text: string; color: string } | null {
    if (this.kind === 'character' && isCharacterId(this.refId)) {
      return characterName(this.refId, view.alive);
    }
    if (this.kind === 'backdrop' && isBackdropId(this.refId)) {
      return { text: backdropName(this.refId), color: '#241c16' };
    }
    return null;
  }
}
