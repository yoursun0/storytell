type DragPlacement = {
  preview: HTMLElement;
  start: () => void;
  hover: (target: Element | null, x?: number) => void;
  release: (target: Element | null, x: number) => void;
  end: () => void;
};

export function bindDrag(
  root: HTMLElement,
  prepare: (target: Element) => DragPlacement | undefined,
): void {
  let suppressClick = false;
  root.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.stopImmediatePropagation();
  }, true);

  root.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.pointerType === 'touch' || !event.isPrimary) return;
    const drag = prepare(event.target as Element);
    if (!drag) return;
    const { preview } = drag;
    let active = false;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    const targetAt = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY);

    const finish = (e?: PointerEvent) => {
      listeners.abort();
      if (!active) return;
      preview.remove();
      root.classList.remove('is-dragging');
      drag.hover(null);
      drag.end();
      if (e) drag.release(targetAt(e), e.clientX);
      setTimeout(() => { suppressClick = false; }, 0);
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== event.pointerId) return;
      if (!active) {
        if (Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 8) return;
        document.body.append(preview);
        root.classList.add('is-dragging');
        drag.start();
        suppressClick = true;
        active = true;
      }
      preview.style.left = e.clientX + 'px';
      preview.style.top = e.clientY + 'px';
      drag.hover(targetAt(e), e.clientX);
    }, options);
    window.addEventListener('pointerup', (e) => {
      if (e.pointerId === event.pointerId) finish(e);
    }, options);
    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === event.pointerId) finish();
    }, options);
    window.addEventListener('blur', () => finish(), options);
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !active) return;
      e.preventDefault();
      finish();
    }, options);
  });
}

export function bindGamepad(root: HTMLElement, dialog: HTMLDialogElement, back: () => void): void {
  const previous = new Set<number>();
  const watched = [0, 1, 12, 13, 14, 15];
  let frame = 0;

  function poll() {
    const pad = Array.from(navigator.getGamepads()).find((device) => device?.mapping === 'standard');
    if (!pad) {
      previous.clear();
      frame = 0;
      return;
    }

    for (const button of watched) {
      const pressed = pad.buttons[button]?.pressed;
      if (pressed && !previous.has(button)) navigate(button);
      if (pressed) previous.add(button);
      else previous.delete(button);
    }
    frame = requestAnimationFrame(poll);
  }

  function navigate(button: number) {
    root.classList.add('using-gamepad');
    if (button === 1) {
      back();
      return;
    }
    const scope = dialog.open ? dialog : root;
    const controls = Array.from(scope.querySelectorAll<HTMLElement>('button:not(:disabled), summary'))
      .filter((control) => control.getClientRects().length);
    const index = controls.findIndex((control) => control === document.activeElement);
    if (index < 0) controls[dialog.open && controls.length > 1 ? 1 : 0]?.focus();
    else if (button === 0) controls[index].click();
    else {
      const step = button === 12 || button === 14 ? -1 : 1;
      controls[(index + step + controls.length) % controls.length].focus();
    }
  }

  if (!navigator.getGamepads) return;
  root.addEventListener('pointerdown', () => root.classList.remove('using-gamepad'));
  const start = () => { if (!frame) poll(); };
  window.addEventListener('gamepadconnected', start);
  start();
}
