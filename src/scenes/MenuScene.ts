import Phaser from 'phaser';
import { openingLevel } from '../data/levels.ts';
import { FONT_BODY, FONT_DISPLAY, textStyle } from '../theme.ts';
import { queueStoryArt } from '../view/art.ts';
import { GAME_WIDTH } from '../view/metrics.ts';
import { StoryToken } from '../view/StoryToken.ts';
import { addButton, drawPlaque, drawTable } from '../view/widgets.ts';

const HOW_TO = [
  'Drag a place into the wide slot and two people into the seats.',
  'Panels read left to right. Love, jealousy, and ghosts carry forward.',
  'Fill all four panels until the title is true. Hover a piece to learn its rule.',
].join('\n');

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  preload(): void {
    queueStoryArt(this);
  }

  create(): void {
    drawTable(this);

    const pip = new StoryToken(this, 'character', 'pip', 168, 176, 'decor');
    pip.setScale(1.05);
    pip.redraw({ alive: true, mood: 'lovestruck' });
    const bramble = new StoryToken(this, 'character', 'bramble', 1112, 176, 'decor');
    bramble.setScale(1.05);
    bramble.redraw({ alive: true, mood: 'lovestruck' });
    this.tweens.add({
      targets: pip,
      y: pip.y - 12,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
    this.tweens.add({
      targets: bramble,
      y: bramble.y - 12,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      delay: 240,
      ease: 'Sine.inOut',
    });

    this.add.text(GAME_WIDTH / 2, 78, 'PANELWRIGHT', textStyle(18, { color: '#8a6844', align: 'center' }))
      .setOrigin(0.5)
      .setDepth(5);
    this.add.text(GAME_WIDTH / 2, 132, 'Panelwright', textStyle(68, { font: FONT_DISPLAY, align: 'center' }))
      .setOrigin(0.5)
      .setDepth(5);
    this.add.text(
      GAME_WIDTH / 2,
      196,
      'A picture-book puzzle of love, jealousy, and second chances.',
      textStyle(20, { align: 'center', wrap: 760 }),
    ).setOrigin(0.5).setDepth(5);

    drawPlaque(this, 250, 250, 780, 300, 2);

    this.add.text(GAME_WIDTH / 2, 292, 'Today’s tale', textStyle(16, { color: '#8a6844' }))
      .setOrigin(0.5)
      .setDepth(5);
    this.add.text(GAME_WIDTH / 2, 338, openingLevel.title, textStyle(34, { font: FONT_DISPLAY, align: 'center', wrap: 700 }))
      .setOrigin(0.5)
      .setDepth(5);
    this.add.text(GAME_WIDTH / 2, 410, openingLevel.premise, textStyle(20, { align: 'center', wrap: 680, font: FONT_BODY }))
      .setOrigin(0.5)
      .setDepth(5);
    this.add.text(GAME_WIDTH / 2, 490, HOW_TO, textStyle(16, { align: 'center', wrap: 680, color: '#5e5348', lineSpacing: 6 }))
      .setOrigin(0.5)
      .setDepth(5);

    addButton(this, GAME_WIDTH / 2, 620, 280, 64, 'Begin the tale', () => this.scene.start('play'), { fontSize: 26 })
      .setDepth(6);

    this.add.text(GAME_WIDTH / 2, 678, 'Enter', textStyle(14, { color: '#8a6844' }))
      .setOrigin(0.5)
      .setDepth(5);
    this.add.text(
      GAME_WIDTH / 2,
      800,
      'An original homage. Not affiliated with Netflix or Storyteller.',
      textStyle(13, { color: '#8a7b68' }),
    ).setOrigin(0.5).setDepth(5);

    this.input.keyboard?.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (event.repeat) return;
      this.scene.start('play');
    });
    this.input.keyboard?.on('keydown-SPACE', (event: KeyboardEvent) => {
      if (event.repeat) return;
      event.preventDefault();
      this.scene.start('play');
    });
  }
}
