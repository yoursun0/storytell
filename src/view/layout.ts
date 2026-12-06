import {
  BACKDROP_SCALE,
  CHARACTER_SCALE,
  FIGURE,
  GAME_WIDTH,
  PALETTE_Y,
  PLACE_ART,
} from './metrics.ts';
import type { TokenKind } from './metrics.ts';

export interface SlotGeom {
  role: TokenKind;
  index: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

export interface PanelLayout {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  captionX: number;
  captionY: number;
  captionW: number;
  slots: SlotGeom[];
}

const PANEL_W = 292;
const PANEL_H = 436;
const PANEL_GAP = 16;
const PANEL_TOP = 136;

export function createPanelLayouts(count: number): PanelLayout[] {
  const total = count * PANEL_W + Math.max(0, count - 1) * PANEL_GAP;
  const x0 = (GAME_WIDTH - total) / 2;
  const layouts: PanelLayout[] = [];

  for (let index = 0; index < count; index += 1) {
    const x = x0 + index * (PANEL_W + PANEL_GAP);
    const y = PANEL_TOP;
    const innerX = x + 14;
    const innerW = PANEL_W - 28;
    const backdropH = 116;
    const backdropTop = y + 34;
    const seatGap = 8;
    const seatTop = backdropTop + backdropH + 10;
    const seatH = 156;
    const seatW = (innerW - seatGap) / 2;
    layouts.push({
      index,
      x,
      y,
      w: PANEL_W,
      h: PANEL_H,
      captionX: x + PANEL_W / 2,
      captionY: y + PANEL_H - 70,
      captionW: innerW,
      slots: [
        {
          role: 'backdrop',
          index: 0,
          cx: x + PANEL_W / 2,
          cy: backdropTop + backdropH / 2,
          w: innerW,
          h: backdropH,
        },
        {
          role: 'character',
          index: 0,
          cx: innerX + seatW / 2,
          cy: seatTop + seatH / 2,
          w: seatW,
          h: seatH,
        },
        {
          role: 'character',
          index: 1,
          cx: innerX + seatW + seatGap + seatW / 2,
          cy: seatTop + seatH / 2,
          w: seatW,
          h: seatH,
        },
      ],
    });
  }

  return layouts;
}

export interface PalettePoint {
  x: number;
  y: number;
}

export function palettePoints(backdropCount: number, characterCount: number): {
  places: PalettePoint[];
  people: PalettePoint[];
} {
  const placeGap = 164;
  const personGap = 104;
  const groupGap = 176;
  const placesSpan = Math.max(0, backdropCount - 1) * placeGap;
  const peopleSpan = Math.max(0, characterCount - 1) * personGap;
  const total = placesSpan + (backdropCount > 0 && characterCount > 0 ? groupGap : 0) + peopleSpan;
  let cursor = (GAME_WIDTH - total) / 2;
  const places = Array.from({ length: backdropCount }, (_, index) => ({
    x: cursor + index * placeGap,
    y: PALETTE_Y - 6,
  }));
  cursor += placesSpan + groupGap;
  const people = Array.from({ length: characterCount }, (_, index) => ({
    x: cursor + index * personGap,
    y: PALETTE_Y + 4,
  }));
  return { places, people };
}

export function captionAnchor(kind: TokenKind, point: PalettePoint): PalettePoint {
  const design = kind === 'character' ? FIGURE.h : PLACE_ART.h;
  const scale = kind === 'character' ? CHARACTER_SCALE : BACKDROP_SCALE;
  return { x: point.x, y: point.y + (design * scale) / 2 + 8 };
}
