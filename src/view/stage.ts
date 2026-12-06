import { describePerson } from '../data/cast.ts';
import type { LevelDef } from '../data/levels.ts';
import { evaluateLevel } from '../rules/evaluate.ts';
import type { LevelEval } from '../rules/evaluate.ts';
import { placePiece, readPanel, sameSlot, slotKind } from './board.ts';
import type { Address, Draft, Piece, SlotIndex } from './board.ts';
import { bindDrag, bindGamepad } from './controls.ts';
import { castArt, icon, pieceInfo, pieceTile, placeArt, stageMarkup } from './stageMarkup.ts';

const instructions = 'Drag a piece onto the page, or pick one and tap a panel.';
const choose = <T extends Element>(root: ParentNode, query: string): T => root.querySelector<T>(query)!;

type PanelView = {
  root: HTMLElement;
  image: HTMLImageElement;
  slots: HTMLButtonElement[];
  glyph: HTMLElement;
  caption: HTMLElement;
  feedback: HTMLElement;
};

export function mountStage(root: HTMLElement, level: LevelDef): void {
  root.innerHTML = stageMarkup(level);
  const board = Array.from({ length: level.panels }, (): Draft => [null, null, null]);
  const book = choose<HTMLElement>(root, '.book');
  const tray = choose<HTMLElement>(root, '.tray');
  const dialog = choose<HTMLDialogElement>(root, 'dialog');
  const note = choose<HTMLElement>(root, '.piece-note');
  const announcer = choose<HTMLElement>(root, '.announcer');
  const progress = choose<HTMLElement>(root, '.progress-label');
  const goal = choose<HTMLElement>(root, '.goal-note');
  const selectionBar = choose<HTMLElement>(root, '.selection-bar');
  const selectionCopy = choose<HTMLElement>(selectionBar, 'span');
  const tiles = tray.querySelectorAll<HTMLButtonElement>('[data-piece]');
  const panels: PanelView[] = Array.from(root.querySelectorAll<HTMLElement>('[data-panel]'), (panel) => ({
    root: panel,
    image: choose(panel, '.scene-backdrop'),
    slots: Array.from(panel.querySelectorAll('[data-slot]')),
    glyph: choose(panel, '.scene-glyph'),
    caption: choose(panel, '.panel-caption'),
    feedback: choose(panel, '.panel-feedback'),
  }));
  const pieces = new Map<string, Piece>();
  for (const id of level.backdropIds) pieces.set(id, { kind: 'place', id });
  for (const id of level.characterIds) pieces.set(id, { kind: 'cast', id });

  let selected: Piece | undefined;
  let choice: Address | undefined;
  let hint = 0;
  let won = false;
  let latest: LevelEval;
  let dialogKind = '';
  let dropHighlight: HTMLElement | undefined;
  let feedbackTimer: number | undefined;

  function addressOf(target: Element | null): Address | undefined {
    const slot = target?.closest<HTMLElement>('[data-slot]');
    const panel = slot?.closest<HTMLElement>('[data-panel]');
    if (slot && panel) return { panel: Number(panel.dataset.panel), slot: Number(slot.dataset.slot) as SlotIndex };
  }

  function slotAt(address: Address): HTMLButtonElement {
    return panels[address.panel].slots[address.slot];
  }

  function sceneAddress(scene: Element, kind: Piece['kind'], x: number): Address {
    const panel = Number(scene.closest<HTMLElement>('[data-panel]')?.dataset.panel);
    if (kind === 'place') return { panel, slot: 0 };
    const bounds = scene.getBoundingClientRect();
    return { panel, slot: x < bounds.left + bounds.width / 2 ? 1 : 2 };
  }

  function pieceAt(target: Element): Piece | undefined {
    return pieces.get(target.closest<HTMLElement>('[data-piece]')?.dataset.piece ?? '');
  }

  function tell(message: string) {
    announcer.textContent = message;
  }

  function updateNote() {
    note.textContent = selected ? pieceInfo(selected).blurb : goal.hidden ? instructions : goal.textContent;
  }

  function clearFeedback() {
    window.clearTimeout(feedbackTimer);
    for (const panel of panels) panel.feedback.hidden = true;
  }

  function select(piece?: Piece) {
    clearFeedback();
    selected = piece;
    root.dataset.selectedKind = piece?.kind ?? '';
    for (const tile of tiles) tile.setAttribute('aria-pressed', String(tile.dataset.piece === piece?.id));
    for (const panel of panels) {
      for (const slot of panel.slots) {
        slot.classList.toggle('is-available', !!piece && slotKind(Number(slot.dataset.slot) as SlotIndex) === piece.kind);
      }
    }
    selectionBar.hidden = !piece;
    selectionCopy.textContent = piece ? `${pieceInfo(piece).name} · Choose a panel` : '';
    updateNote();
    if (piece) tell(selectionCopy.textContent);
  }

  function showDialog(kind: string, title: string, body: string) {
    dialogKind = kind;
    dialog.dataset.kind = kind;
    dialog.innerHTML = `<button type="button" class="dialog-close" data-action="close" aria-label="Close">${icon('close')}</button>
      <h2 id="dialog-title" tabindex="-1">${title}</h2>${body}`;
    if (!dialog.open) dialog.showModal();
    choose<HTMLElement>(dialog, '#dialog-title').focus();
  }

  function openChoice(address: Address) {
    choice = address;
    const current = board[address.panel][address.slot];
    const kind = slotKind(address.slot);
    const partner = board[address.panel][address.slot === 1 ? 2 : 1];
    const options = Array.from(pieces.values()).filter((piece) =>
      piece.kind === kind && (kind === 'place' || piece.id !== partner?.id),
    );
    showDialog('choice', kind === 'place' ? 'Choose a place' : 'Choose a character', `
      <p class="dialog-copy">Panel ${address.panel + 1}</p>
      <div class="choice-grid">${options.map(pieceTile).join('')}</div>
      ${current ? `<button type="button" class="button button--secondary" data-action="remove">Remove ${pieceInfo(current).name}</button>` : ''}
    `);
    for (const tile of dialog.querySelectorAll<HTMLButtonElement>('[data-piece]')) {
      const piece = pieceAt(tile)!;
      tile.setAttribute('aria-pressed', String(piece.id === current?.id));
      const info = pieceInfo(piece);
      tile.title = info.blurb;
      const detail = document.createElement('span');
      detail.className = 'choice-detail';
      detail.textContent = 'rule' in info ? info.rule : info.role;
      tile.append(detail);
    }
  }

  function openHint(advance: boolean) {
    if (advance) hint = Math.min(hint + 1, level.hints.length - 1);
    showDialog('hint', 'A little nudge', `
      <p class="dialog-copy">${level.hints[hint] ?? instructions}</p>
      <div class="dialog-actions">
        ${hint + 1 < level.hints.length ? '<button class="button button--secondary" data-action="next-hint">Another hint</button>' : ''}
        <button class="button" data-action="close">Back to the story</button>
      </div>`);
  }

  function openEnding(result: LevelEval) {
    showDialog('ending', 'The tale is told', `
      <p class="dialog-copy">${level.title}</p>
      <ol class="ending-story">${result.panels.map((panel) => `<li>${panel.caption}</li>`).join('')}</ol>
      <div class="dialog-actions">
        <button class="button button--secondary" data-action="restart">Tell it again</button>
        <button class="button" data-action="close">View the page</button>
      </div>`);
  }

  function refresh() {
    const inputs = board.map(readPanel);
    const result = evaluateLevel(level, inputs);
    latest = result;
    book.dataset.won = String(result.won);
    panels.forEach((panel, index) => {
      const outcome = result.panels[index];
      panel.root.dataset.tone = outcome.tone;
      panel.root.dataset.place = String(!!inputs[index].backdropId);
      const started = board[index].some(Boolean);
      panel.caption.textContent = started ? outcome.caption : '';
      const [left, right] = inputs[index].characterIds;
      const previous = result.panels[index - 1]?.cast;
      const newlyInLove = inputs[index].backdropId === 'grove' && outcome.tone === 'shift' && left && right &&
        outcome.cast[left].loves === right && outcome.cast[right].loves === left;
      const newlyWed = inputs[index].backdropId === 'throne' && outcome.tone === 'good' && left && right &&
        outcome.cast[left].marriedTo === right && previous?.[left].marriedTo !== right;
      panel.glyph.hidden = !newlyInLove && !newlyWed;
      panel.glyph.innerHTML = newlyWed ? icon('crown') : icon('heart');
      panel.slots.forEach((slot, position) => {
        const piece = board[index][position];
        const name = piece ? pieceInfo(piece).name : '';
        const placeholder = choose<HTMLElement>(slot, '.slot-placeholder');
        const image = position === 0 ? panel.image : choose<HTMLImageElement>(slot, '.scene-figure');
        const figure = piece?.kind === 'cast' ? outcome.cast[piece.id] : undefined;
        const label = figure && !figure.alive ? 'Ghost of ' + name : name;
        const role = position === 0 ? 'place' : position === 1 ? 'left character' : 'right character';

        placeholder.hidden = !!piece;
        slot.dataset.occupied = String(!!piece);
        slot.setAttribute('aria-label', `Panel ${index + 1}, ${role}: ${label || 'empty'}`);
        slot.title = label || (position === 0 ? 'Choose a place' : 'Choose a character');
        image.hidden = !piece;
        if (piece) {
          const url = piece.kind === 'place' ? placeArt(piece.id) : castArt(piece.id, figure);
          if (image.getAttribute('src') !== url) image.src = url;
        }
      });
    });

    const filled = result.panels.filter((panel) => panel.filled).length;
    progress.textContent = `${filled} of ${level.panels} panels filled`;
    const { a, b } = level.win;
    const married = result.finalState[a].marriedTo === b && result.finalState[b].marriedTo === a;
    goal.hidden = !married && !result.complete;
    goal.dataset.won = String(result.won);
    goal.textContent = result.won ? 'The title came true.' : married
      ? 'They are wed. Fill every panel to finish the page.'
      : 'Every panel is filled. Keep revising until the title comes true.';
    updateNote();
    return result;
  }

  function commit(piece: Piece, target: Address, origin?: Address) {
    const verdict = placePiece(board, piece, target, origin);
    if (verdict !== 'placed') {
      clearFeedback();
      const message = verdict === 'wrong-kind' ? 'Choose a slot that matches the piece.' :
        verdict === 'duplicate' ? 'That character is already in this panel.' :
        'That swap would put the same character in a panel twice.';
      tell(message);
      const feedback = panels[target.panel].feedback;
      feedback.textContent = message;
      feedback.hidden = false;
      feedbackTimer = window.setTimeout(clearFeedback, 3500);
      return;
    }
    const wonBefore = won;
    if (dialog.open && dialogKind === 'choice') dialog.close();
    select();
    const result = refresh();
    won = result.won;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const sticker = target.slot === 0 ? panels[target.panel].image : slotAt(target).querySelector('img');
      sticker?.animate(
        target.slot === 0 ? [{ opacity: .72 }, { opacity: 1 }] : [{ translate: '0 -4px' }, { translate: '0 0' }],
        { duration: 160, easing: 'ease-out' },
      );
    }
    tell(`Panel ${target.panel + 1}. ${result.panels[target.panel].caption} ${progress.textContent}.`);
    if (result.won && !wonBefore) openEnding(result);
  }

  function remove(address: Address) {
    const piece = board[address.panel][address.slot];
    if (!piece) return;
    board[address.panel][address.slot] = null;
    if (dialog.open) dialog.close();
    select();
    won = refresh().won;
    tell(`${pieceInfo(piece).name} removed from panel ${address.panel + 1}.`);
  }

  function reset() {
    for (const panel of board) panel.fill(null);
    hint = 0;
    won = false;
    dialog.close();
    select();
    refresh();
    panels[0]?.slots[0]?.focus();
    tell('Story reset.');
  }

  function openCover() {
    showDialog('cover', 'Storytell', `
      <img class="cover-art" src="${placeArt('grove')}" alt="">
      <p class="dialog-copy">A picture-book puzzle of love, jealousy, and second chances.</p>
      <details class="cast-details"><summary>Where the cast stands</summary>
        <ul>${level.characterIds.map((id) => `<li>${describePerson(id, latest.finalState[id])}</li>`).join('')}</ul>
      </details>
      <p class="dialog-copy cover-credit">An original homage to Storyteller.</p>
      <button class="button" data-action="close">Return to the tale</button>
    `);
  }

  function back() {
    if (dialog.open) dialog.close();
    else if (selected) select();
    else if (!root.classList.contains('is-dragging')) openCover();
  }

  bindDrag(root, (target) => {
    if (dialog.open) return;
    const origin = addressOf(target);
    const piece = origin ? board[origin.panel][origin.slot] : pieceAt(target);
    if (!piece) return;
    const preview = document.createElement('div');
    preview.className = `drag-preview drag-preview--${piece.kind}`;
    preview.setAttribute('aria-hidden', 'true');
    const img = document.createElement('img');
    const tile = tray.querySelector<HTMLButtonElement>(`[data-piece="${piece.id}"]`);
    img.src = choose<HTMLImageElement>(tile ?? tray, 'img').src;
    img.alt = '';
    preview.append(img);

    function dropAddress(element: Element | null, x: number): Address | undefined {
      const scene = element?.closest('.scene-window');
      if (scene && piece) return sceneAddress(scene, piece.kind, x);
    }

    return {
      preview,
      start() {
        root.dataset.dragKind = piece.kind;
      },
      end() {
        delete root.dataset.dragKind;
      },
      hover(element, x) {
        dropHighlight?.classList.remove('is-drop-target');
        const address = x === undefined ? undefined : dropAddress(element, x);
        dropHighlight = address && slotAt(address);
        dropHighlight?.classList.add('is-drop-target');
      },
      release(element, x) {
        const target = dropAddress(element, x);
        if (target && (!origin || !sameSlot(origin, target))) commit(piece, target, origin);
        else if (origin && element?.closest('.tray')) remove(origin);
      },
    };
  });

  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const action = target.closest<HTMLElement>('[data-action]')?.dataset.action;
    switch (action) {
      case 'hint': openHint(false); return;
      case 'next-hint': openHint(true); return;
      case 'cover': openCover(); return;
      case 'close': dialog.close(); return;
      case 'cancel-selection': select(); return;
      case 'remove': if (choice) remove(choice); return;
      case 'restart': reset(); return;
      case 'reset':
        if (board.some((panel) => panel.some(Boolean))) {
          showDialog('reset', 'Start over?', '<p class="dialog-copy">This clears all four panels.</p><div class="dialog-actions"><button class="button button--secondary" data-action="close">Keep the story</button><button class="button" data-action="restart">Reset the page</button></div>');
        } else reset();
        return;
    }
    const piece = pieceAt(target);
    if (piece) {
      if (dialog.open && dialogKind === 'choice' && choice) commit(piece, choice);
      else select(selected?.id === piece.id ? undefined : piece);
      return;
    }
    const address = addressOf(target);
    const scene = target.closest('.scene-window');
    const blankPlace = address?.slot === 0 && !board[address.panel][0];
    const clickedScene = event.detail !== 0 && (!address || blankPlace);
    if (selected && scene && (selected.kind === 'place' || clickedScene)) {
      commit(selected, sceneAddress(scene, selected.kind, event.clientX));
    } else if (selected && address && selected.kind === slotKind(address.slot)) {
      commit(selected, address);
    } else if (address) {
      openChoice(address);
    }
  });

  root.addEventListener('contextmenu', (event) => {
    const address = addressOf(event.target as Element);
    if (!address || !board[address.panel][address.slot]) return;
    event.preventDefault();
    remove(address);
  });

  for (const tile of tiles) {
    const piece = pieceAt(tile)!;
    tile.addEventListener('pointerenter', () => { note.textContent = pieceInfo(piece).blurb; });
    tile.addEventListener('pointerleave', updateNote);
    tile.addEventListener('focus', () => { note.textContent = pieceInfo(piece).blurb; });
    tile.addEventListener('blur', updateNote);
  }

  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || dialog.open) return;
    const key = event.key.toLowerCase();
    if (key === 'escape') back();
    if (key === 'n') openHint(false);
    if (key === 'r') choose<HTMLButtonElement>(root, '[data-action="reset"]').click();
    if (key === 'delete' || key === 'backspace') {
      const address = addressOf(event.target as Element);
      if (!address) return;
      event.preventDefault();
      remove(address);
    }
  });

  bindGamepad(root, dialog, back);
  select();
  refresh();
}
