import { backdrops } from '../data/backdrops.ts';
import { characters } from '../data/characters.ts';
import type { LevelDef } from '../data/levels.ts';
import type { BackdropId, CharacterId, VisualState } from '../data/types.ts';
import type { Piece } from './board.ts';

export const placeArt = (id: BackdropId): string => `/assets/folio/${id}.webp`;
export const castArt = (id: CharacterId, state?: VisualState): string =>
  `/assets/folio/${id}-${state?.alive === false ? 'ghost' : state?.mood ?? 'calm'}.webp`;

export function pieceInfo(piece: Piece) {
  return piece.kind === 'place' ? backdrops[piece.id] : characters[piece.id];
}

export function pieceTile(piece: Piece): string {
  const { name } = pieceInfo(piece);
  const art = `/assets/folio/${piece.id}-${piece.kind === 'place' ? 'stamp' : 'portrait'}.webp`;
  return `<button type="button" class="piece piece--${piece.kind}" data-piece="${piece.id}" aria-pressed="false">
    <img class="piece-art" src="${art}" alt="" draggable="false">
    <span class="piece-name">${name}</span>
  </button>`;
}

const icons = {
  book: '<path d="M12 5.5c-3.5-2.2-6.5-2.5-9.5-1.5v14c3-1 6.5-.5 9.5 1.8 3-2.3 6.5-2.8 9.5-1.8V4c-3-1-6-.7-9.5 1.5zM12 5.5v14.3"/><path d="M6 8.5c1.1 0 2.2.3 3 1m-3 3c1.1 0 2.2.3 3 1m6-4c.8-.7 1.9-1 3-1m-3 5c.8-.7 1.9-1 3-1"/>',
  hint: '<path d="M12 2v5m0 10v5M2 12h5m10 0h5M12 7c0 3-2 5-5 5 3 0 5 2 5 5 0-3 2-5 5-5-3 0-5-2-5-5z"/>',
  reset: '<path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/>',
  place: '<path d="M4 20V5c0-1.4 1-2 2.5-2h11C19 3 20 3.6 20 5v15m-16 0c0 1.5 1.2 1.6 2.5 1.6V19h11v2.6c1.3 0 2.5-.1 2.5-1.6"/><path d="m7 15 3-3 2 2 3-4 2 3m-8-5h.02"/>',
  cast: '<path d="M12 5v14M5 12h14"/>',
  crown: '<path d="m3.5 6 5 4 3.5-5 3.5 5 5-4-2 12h-13zM6 21h12"/>',
  heart: '<path d="M12 21 3.9 13C-1.8 7.3 6.7 1.6 12 7.2 17.3 1.6 25.8 7.3 20.1 13z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export function icon(name: keyof typeof icons): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

function panelMarkup(index: number): string {
  return `<li class="story-panel" data-panel="${index}">
    <div class="scene-window">
      <img class="scene-backdrop" alt="" draggable="false" hidden>
      <span class="scene-number" aria-hidden="true">${index + 1}</span>
      <button type="button" class="slot slot--place" data-slot="0" aria-describedby="caption-${index}">
        <span class="slot-placeholder">${icon('place')}</span><span class="setting-tab" aria-hidden="true">${icon('place')}</span>
      </button>
      ${[1, 2].map((slot) => `<button type="button" class="slot slot--cast" data-slot="${slot}" aria-describedby="caption-${index}">
        <span class="slot-placeholder">${icon('cast')}</span>
        <img class="scene-figure" alt="" draggable="false" hidden>
      </button>`).join('')}
      <span class="scene-glyph" aria-hidden="true" hidden>${icon('heart')}</span>
      <p class="panel-caption" id="caption-${index}"></p>
      <p class="panel-feedback" hidden></p>
    </div>
  </li>`;
}

export function stageMarkup(level: LevelDef): string {
  return `
    <main class="book">
      <i class="book-corner corner-nw" aria-hidden="true"></i>
      <i class="book-corner corner-ne" aria-hidden="true"></i>
      <i class="book-corner corner-sw" aria-hidden="true"></i>
      <i class="book-corner corner-se" aria-hidden="true"></i>
      <button type="button" class="wordmark" data-action="cover" aria-label="Storytell cover" title="Storytell cover">${icon('book')}</button>
      <nav class="toolbar" aria-label="Puzzle controls">
        <button type="button" class="tool" data-action="reset" aria-label="Reset" title="Reset">${icon('reset')}</button>
        <button type="button" class="tool" data-action="hint" aria-label="Hint" title="Hint">${icon('hint')}</button>
      </nav>
      <header class="chapter">
        <h1><span class="goal-seal" aria-hidden="true">${icon('crown')}</span>${level.title}</h1>
        <p class="premise">${level.premise}</p>
        <p class="sr-only progress-label"></p>
      </header>
      <section class="story" aria-label="Story panels">
        <ol class="story-panels">${Array.from({ length: level.panels }, (_, index) => panelMarkup(index)).join('')}</ol>
        <p class="sr-only goal-note" hidden></p>
      </section>
      <section class="tray" aria-label="Story pieces">
        <div class="piece-group piece-group--places" role="group" aria-label="Places">
          ${level.backdropIds.map((id) => pieceTile({ kind: 'place', id })).join('')}
        </div>
        <div class="piece-group piece-group--cast" role="group" aria-label="Cast">
          ${level.characterIds.map((id) => pieceTile({ kind: 'cast', id })).join('')}
        </div>
      </section>
      <p class="piece-note"></p>
    </main>
    <button type="button" class="selection-bar" data-action="cancel-selection" aria-label="Cancel selection" hidden><span></span>${icon('close')}</button>
    <p class="sr-only announcer" role="status"></p>
    <dialog class="book-dialog" aria-labelledby="dialog-title"></dialog>
  `;
}
