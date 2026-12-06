import Phaser from 'phaser';
import { backdrops, isBackdropId } from '../data/backdrops.ts';
import { describeCast } from '../data/cast.ts';
import { characters, isCharacterId } from '../data/characters.ts';
import type { LevelDef } from '../data/levels.ts';
import { openingLevel } from '../data/levels.ts';
import type { BackdropId, CharacterId, Tone } from '../data/types.ts';
import { evaluateLevel } from '../rules/evaluate.ts';
import type { LevelEval, PanelInput } from '../rules/evaluate.ts';
import { FONT_DISPLAY, INK, INK_CSS, textStyle } from '../theme.ts';
import { captionAnchor, createPanelLayouts, palettePoints } from '../view/layout.ts';
import type { PanelLayout } from '../view/layout.ts';
import { FIGURE, GAME_WIDTH, PLACE_ART } from '../view/metrics.ts';
import type { TokenKind } from '../view/metrics.ts';
import { StoryToken } from '../view/StoryToken.ts';
import { addButton, drawPlaque, drawTable } from '../view/widgets.ts';

const HOW_TO = 'Drag a place and two people into each panel. Drag a piece off the page, or right-click it, to remove it. Keys: N nudge, R reset, Esc cover.';

interface BoardSlot {
  panel: number;
  role: TokenKind;
  index: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  occupant: StoryToken | null;
  placeholder: Phaser.GameObjects.Text;
}

export class PlayScene extends Phaser.Scene {
  private level: LevelDef = openingLevel;
  private slots: BoardSlot[] = [];
  private captions: Phaser.GameObjects.Text[] = [];
  private dragging: StoryToken | null = null;
  private origin: BoardSlot | null = null;
  private hintIndex = 0;
  private hoverNote: string | null = null;
  private stickyNote: string | null = null;
  private goalNote: string | null = null;
  private endingOpen = false;
  private endingObjects: Phaser.GameObjects.GameObject[] = [];
  private frames!: Phaser.GameObjects.Graphics;
  private highlight!: Phaser.GameObjects.Graphics;
  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  constructor() {
    super('play');
  }

  init(): void {
    this.level = openingLevel;
    this.slots = [];
    this.captions = [];
    this.dragging = null;
    this.origin = null;
    this.hintIndex = 0;
    this.hoverNote = null;
    this.stickyNote = null;
    this.goalNote = null;
    this.endingOpen = false;
    this.endingObjects = [];
  }

  create(): void {
    drawTable(this);
    this.frames = this.add.graphics().setDepth(3);
    const shelf = this.add.graphics().setDepth(2);
    shelf.fillStyle(0x2a2118, 0.08);
    shelf.fillRoundedRect(36, 692, GAME_WIDTH - 72, 164, 18);
    shelf.lineStyle(2, 0xc4b08a, 0.85);
    shelf.strokeRoundedRect(36, 692, GAME_WIDTH - 72, 164, 18);
    this.highlight = this.add.graphics().setDepth(25);

    this.add.text(40, 28, 'PANELWRIGHT', textStyle(13, { color: '#8a6844' })).setDepth(10);
    this.titleText = this.add.text(40, 46, this.level.title, textStyle(30, { font: FONT_DISPLAY })).setDepth(10);
    this.add.text(40, 92, this.level.premise, textStyle(16, { wrap: 900 })).setDepth(10);

    addButton(this, 990, 48, 100, 40, 'Nudge', () => this.nudge(), { fontSize: 16 }).setDepth(12);
    addButton(this, 1104, 48, 100, 40, 'Reset', () => this.scene.restart(), { fontSize: 16 }).setDepth(12);
    addButton(this, 1218, 48, 100, 40, 'Cover', () => this.scene.start('menu'), { fontSize: 16 }).setDepth(12);

    const layouts = createPanelLayouts(this.level.panels);
    this.buildPanels(layouts);
    this.buildPalette();

    this.statusText = this.add.text(40, 582, '', textStyle(14, { wrap: 1200, color: '#3d342c' })).setDepth(10);
    this.hintText = this.add.text(40, 640, HOW_TO, textStyle(15, { wrap: 1200, color: '#5e5348' })).setDepth(10);

    this.bindInput();
    this.refreshStory();
  }

  private buildPanels(layouts: PanelLayout[]): void {
    for (const layout of layouts) {
      this.add.text(layout.x + layout.w / 2, layout.y + 16, `${layout.index + 1}`, textStyle(16))
        .setOrigin(0.5, 0)
        .setDepth(5);
      const caption = this.add.text(layout.captionX, layout.captionY, '', textStyle(13, {
        wrap: layout.captionW,
        align: 'center',
        color: '#5e5348',
      })).setOrigin(0.5, 0).setDepth(6);
      this.captions.push(caption);

      for (const geom of layout.slots) {
        const placeholder = this.add.text(geom.cx, geom.cy, geom.role === 'backdrop' ? 'place' : 'person', textStyle(14, { color: '#b5a58a' }))
          .setOrigin(0.5)
          .setDepth(4);
        this.slots.push({
          panel: layout.index,
          role: geom.role,
          index: geom.index,
          cx: geom.cx,
          cy: geom.cy,
          w: geom.w,
          h: geom.h,
          occupant: null,
          placeholder,
        });
      }
    }
  }

  private buildPalette(): void {
    const points = palettePoints(this.level.backdropIds.length, this.level.characterIds.length);
    const firstPlace = points.places[0];
    const firstPerson = points.people[0];
    if (firstPlace) {
      this.add.text(firstPlace.x - 40, firstPlace.y - 58, 'Places', textStyle(14, { color: '#8a6844' })).setDepth(10);
    }
    if (firstPerson) {
      this.add.text(firstPerson.x - 36, firstPerson.y - 68, 'People', textStyle(14, { color: '#8a6844' })).setDepth(10);
    }

    this.level.backdropIds.forEach((id, index) => {
      const point = points.places[index];
      if (!point) return;
      this.spawn('backdrop', id, point.x, point.y);
      const anchor = captionAnchor('backdrop', point);
      this.add.text(anchor.x, anchor.y, backdrops[id].rule, textStyle(12, {
        wrap: 142,
        align: 'center',
        color: '#5e5348',
      })).setOrigin(0.5, 0).setDepth(10);
    });

    this.level.characterIds.forEach((id, index) => {
      const point = points.people[index];
      if (!point) return;
      this.spawn('character', id, point.x, point.y);
      const anchor = captionAnchor('character', point);
      this.add.text(anchor.x, anchor.y, characters[id].role, textStyle(13, { color: '#5e5348' }))
        .setOrigin(0.5, 0)
        .setDepth(10);
    });
  }

  private spawn(kind: TokenKind, refId: string, x: number, y: number): StoryToken {
    const token = new StoryToken(this, kind, refId, x, y, 'palette');
    token.on('pointerover', () => this.showBlurb(token));
    token.on('pointerout', () => this.clearHover());
    token.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 2 || this.dragging) return;
      if (token.home === 'board') this.removeToken(token);
    });
    return token;
  }

  private bindInput(): void {
    this.input.dragDistanceThreshold = 8;
    this.input.setTopOnly(true);
    this.input.mouse?.disableContextMenu();

    this.input.on(
      'dragstart',
      (pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
        if (!(obj instanceof StoryToken) || pointer.rightButtonDown() || this.endingOpen) return;
        this.lift(obj);
      },
    );
    this.input.on(
      'drag',
      (pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
        if (!(obj instanceof StoryToken) || obj !== this.dragging) return;
        obj.setPosition(dragX, dragY);
        this.moveHighlight(pointer, obj);
      },
    );
    this.input.on(
      'dragend',
      (pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.GameObject) => {
        if (!(obj instanceof StoryToken) || obj !== this.dragging) return;
        this.drop(pointer, obj);
      },
    );

    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    keyboard.on('keydown-R', (event: KeyboardEvent) => {
      if (event.repeat) return;
      this.scene.restart();
    });
    keyboard.on('keydown-N', (event: KeyboardEvent) => {
      if (event.repeat || this.endingOpen) return;
      this.nudge();
    });
    keyboard.on('keydown-ESC', (event: KeyboardEvent) => {
      if (event.repeat) return;
      this.scene.start('menu');
    });
  }

  private lift(token: StoryToken): void {
    this.dragging = token;
    if (token.home === 'palette') {
      const clone = this.spawn(token.kind, token.refId, token.x, token.y);
      clone.setScale(token.scaleX, token.scaleY);
      token.home = 'board';
      this.origin = null;
    } else {
      this.origin = this.slots.find((slot) => slot.occupant === token) ?? null;
      if (this.origin) this.origin.occupant = null;
      this.syncPlaceholders();
    }
    token.setDepth(1000);
    token.setScale(token.scaleX * 1.05, token.scaleY * 1.05);
  }

  private drop(pointer: Phaser.Input.Pointer, token: StoryToken): void {
    const origin = this.origin;
    this.origin = null;
    this.dragging = null;
    this.highlight.clear();

    const slot = this.slotAt(pointer.worldX, pointer.worldY);
    if (!slot || slot.role !== token.kind || this.blocked(slot, token)) {
      if (slot && slot.role === token.kind && this.blocked(slot, token)) {
        this.flash('That person is already in this panel.');
      }
      if (origin) this.sit(token, origin);
      else token.destroy();
      if (origin) this.refreshStory();
      return;
    }

    const previous = slot.occupant;
    if (previous && previous !== token) {
      slot.occupant = null;
      if (origin && origin.role === previous.kind) this.sit(previous, origin);
      else previous.destroy();
    }
    this.sit(token, slot);
    this.refreshStory();
    const caption = this.captions[slot.panel]?.text ?? '';
    if (caption.toLowerCase().includes('duel')) this.cameras.main.shake(150, 0.003);
  }

  private sit(token: StoryToken, slot: BoardSlot): void {
    slot.occupant = token;
    token.home = 'board';
    const design = token.kind === 'character' ? FIGURE : PLACE_ART;
    const fitted = Math.min(slot.w / design.w, slot.h / design.h) * 0.92;
    token.setPosition(slot.cx, slot.cy);
    token.setDepth(30);
    this.tweens.killTweensOf(token);
    token.setScale(fitted * 1.16, fitted * 0.84);
    this.tweens.add({
      targets: token,
      scaleX: fitted,
      scaleY: fitted,
      duration: 260,
      ease: 'Back.easeOut',
    });
    this.syncPlaceholders();
  }

  private removeToken(token: StoryToken): void {
    const slot = this.slots.find((item) => item.occupant === token);
    if (!slot) return;
    slot.occupant = null;
    token.destroy();
    this.refreshStory();
  }

  private refreshStory(): void {
    const result = evaluateLevel(this.level, this.readPanels());
    this.paintFrames(result);
    this.paintCaptions(result);
    this.paintPeople(result);
    this.statusText.setText(describeCast(result.finalState));
    this.updateGoal(result);
    if (result.won) this.openEnding(result);
    else this.closeEnding();
  }

  private readPanels(): PanelInput[] {
    const panels: PanelInput[] = [];
    for (let index = 0; index < this.level.panels; index += 1) {
      const backdrop = this.slots.find((slot) => slot.panel === index && slot.role === 'backdrop');
      const seats = this.slots
        .filter((slot) => slot.panel === index && slot.role === 'character')
        .sort((left, right) => left.index - right.index);
      const characterIds: CharacterId[] = [];
      for (const seat of seats) {
        if (seat.occupant && isCharacterId(seat.occupant.refId)) characterIds.push(seat.occupant.refId);
      }
      const backdropId = backdropIdOf(backdrop?.occupant ?? null);
      panels.push({ backdropId, characterIds });
    }
    return panels;
  }

  private paintFrames(result: LevelEval): void {
    const layouts = createPanelLayouts(this.level.panels);
    this.frames.clear();
    layouts.forEach((layout, index) => {
      const outcome = result.panels[index];
      const border = borderColor(outcome?.tone ?? 'idle', outcome?.filled ?? false);
      this.frames.fillStyle(0x2a2118, 0.14);
      this.frames.fillRoundedRect(layout.x + 4, layout.y + 6, layout.w, layout.h, 16);
      this.frames.fillStyle(0xfff8ee, 1);
      this.frames.fillRoundedRect(layout.x, layout.y, layout.w, layout.h, 16);
      this.frames.lineStyle(4, border, 1);
      this.frames.strokeRoundedRect(layout.x, layout.y, layout.w, layout.h, 16);
      this.frames.lineStyle(2, 0xf6e7c8, 0.95);
      this.frames.strokeRoundedRect(layout.x + 6, layout.y + 6, layout.w - 12, layout.h - 12, 12);
      for (const slot of layout.slots) {
        this.frames.fillStyle(0xefe0c4, 1);
        this.frames.fillRoundedRect(slot.cx - slot.w / 2, slot.cy - slot.h / 2, slot.w, slot.h, 10);
        this.frames.lineStyle(2, 0xcbb892, 1);
        this.frames.strokeRoundedRect(slot.cx - slot.w / 2, slot.cy - slot.h / 2, slot.w, slot.h, 10);
      }
    });
  }

  private paintCaptions(result: LevelEval): void {
    this.captions.forEach((caption, index) => {
      const outcome = result.panels[index];
      caption.setText(outcome?.caption ?? '');
      caption.setColor(toneColor(outcome?.tone ?? 'idle'));
    });
  }

  private paintPeople(result: LevelEval): void {
    for (const slot of this.slots) {
      const token = slot.occupant;
      if (!token || token.kind !== 'character' || !isCharacterId(token.refId)) continue;
      const cast = result.panels[slot.panel]?.cast;
      if (!cast) continue;
      const person = cast[token.refId];
      token.redraw({ alive: person.alive, mood: person.mood });
    }
    this.syncPlaceholders();
  }

  private updateGoal(result: LevelEval): void {
    const pip = result.finalState.pip;
    const bramble = result.finalState.bramble;
    const married = pip.marriedTo === 'bramble' && bramble.marriedTo === 'pip';
    if (result.won) {
      this.titleText.setColor('#1e5c3a');
      this.goalNote = null;
    } else if (married) {
      this.titleText.setColor(INK_CSS);
      this.goalNote = 'They are wed. Fill every panel to finish the page.';
    } else {
      this.titleText.setColor(INK_CSS);
      this.goalNote = null;
    }
    this.renderHint();
  }

  private nudge(): void {
    const hints = this.level.hints;
    const index = Math.min(this.hintIndex, hints.length - 1);
    this.stickyNote = hints[index] ?? HOW_TO;
    if (this.hintIndex < hints.length) this.hintIndex += 1;
    this.hoverNote = null;
    this.renderHint();
  }

  private showBlurb(token: StoryToken): void {
    if (this.dragging) return;
    this.hoverNote = blurbFor(token);
    this.renderHint();
  }

  private clearHover(): void {
    if (this.dragging) return;
    this.hoverNote = null;
    this.renderHint();
  }

  private renderHint(): void {
    const note = this.hoverNote ?? this.stickyNote ?? this.goalNote ?? HOW_TO;
    const goalOnly = this.goalNote !== null && this.hoverNote === null && this.stickyNote === null;
    this.hintText.setColor(goalOnly ? '#1e5c3a' : '#5e5348');
    this.hintText.setText(note);
  }

  private flash(message: string): void {
    this.hintText.setColor('#8d2b2b');
    this.hintText.setText(message);
    this.time.delayedCall(1500, () => this.renderHint());
  }

  private openEnding(result: LevelEval): void {
    if (this.endingOpen) return;
    this.endingOpen = true;
    const objects: Phaser.GameObjects.GameObject[] = [];
    const dim = this.add.rectangle(GAME_WIDTH / 2, 440, GAME_WIDTH, 880, 0x2a2118, 0.55).setDepth(400).setInteractive();
    const card = drawPlaque(this, 250, 160, 780, 540, 410);
    const heading = this.add.text(640, 200, 'The tale is told', textStyle(40, { font: FONT_DISPLAY, color: '#1e5c3a' }))
      .setOrigin(0.5)
      .setDepth(420);
    const subtitle = this.add.text(640, 252, this.level.title, textStyle(24, { font: FONT_DISPLAY }))
      .setOrigin(0.5)
      .setDepth(420);
    const story = result.panels.map((panel, index) => `${index + 1}.  ${panel.caption}`).join('\n');
    const body = this.add.text(640, 310, story, textStyle(18, { wrap: 680, align: 'center', lineSpacing: 8 }))
      .setOrigin(0.5, 0)
      .setDepth(420);
    const again = addButton(this, 500, 630, 230, 56, 'Tell it again', () => this.scene.restart(), { fontSize: 20 }).setDepth(430);
    const cover = addButton(this, 780, 630, 250, 56, 'Back to the cover', () => this.scene.start('menu'), { fontSize: 20 }).setDepth(430);
    this.arm(again);
    this.arm(cover);
    objects.push(dim, card, heading, subtitle, body, again, cover);
    this.endingObjects = objects;
  }

  private arm(button: Phaser.GameObjects.Container): void {
    if (button.input) button.input.enabled = false;
    this.time.delayedCall(280, () => {
      if (button.active && button.input) button.input.enabled = true;
    });
  }

  private closeEnding(): void {
    if (!this.endingOpen) return;
    for (const obj of this.endingObjects) obj.destroy();
    this.endingObjects = [];
    this.endingOpen = false;
  }

  private slotAt(x: number, y: number): BoardSlot | null {
    for (const slot of this.slots) {
      if (Math.abs(x - slot.cx) <= slot.w / 2 && Math.abs(y - slot.cy) <= slot.h / 2) return slot;
    }
    return null;
  }

  private blocked(slot: BoardSlot, token: StoryToken): boolean {
    if (token.kind !== 'character') return false;
    return this.slots.some(
      (other) =>
        other !== slot
        && other.panel === slot.panel
        && other.role === 'character'
        && other.occupant?.refId === token.refId,
    );
  }

  private moveHighlight(pointer: Phaser.Input.Pointer, token: StoryToken): void {
    const slot = this.slotAt(pointer.worldX, pointer.worldY);
    this.highlight.clear();
    if (!slot || slot.role !== token.kind || this.blocked(slot, token)) return;
    this.highlight.lineStyle(4, 0xe3a008, 1);
    this.highlight.strokeRoundedRect(
      slot.cx - slot.w / 2 - 3,
      slot.cy - slot.h / 2 - 3,
      slot.w + 6,
      slot.h + 6,
      12,
    );
  }

  private syncPlaceholders(): void {
    for (const slot of this.slots) slot.placeholder.setVisible(slot.occupant === null);
  }
}

function backdropIdOf(token: StoryToken | null): BackdropId | null {
  if (!token || !isBackdropId(token.refId)) return null;
  return token.refId;
}

function blurbFor(token: StoryToken): string {
  if (token.kind === 'character' && isCharacterId(token.refId)) return characters[token.refId].blurb;
  if (token.kind === 'backdrop' && isBackdropId(token.refId)) return backdrops[token.refId].blurb;
  return '';
}

function toneColor(tone: Tone): string {
  switch (tone) {
    case 'idle':
      return '#5e5348';
    case 'shift':
      return '#8a4f16';
    case 'good':
      return '#1e5c3a';
    case 'bad':
      return '#8d2b2b';
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}

function borderColor(tone: Tone, filled: boolean): number {
  if (!filled) return 0xcbbd9f;
  switch (tone) {
    case 'idle':
      return INK;
    case 'shift':
      return 0xc47b2b;
    case 'good':
      return 0x2f6b4f;
    case 'bad':
      return 0xa33b3b;
    default: {
      const exhaustive: never = tone;
      return exhaustive;
    }
  }
}
