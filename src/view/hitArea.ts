export interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface HitRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StickerLayout {
  box: { w: number; h: number };
  image: { w: number; h: number; y: number };
  label?: { w: number; h: number; y: number };
  pad?: number;
}

/** Extra local pixels so the inked edge of a sticker still catches the pointer. */
export const DRAG_PAD = 4;

export function unionBounds(parts: Bounds[]): Bounds {
  const first = parts[0];
  if (!first) {
    return { left: 0, top: 0, right: 0, bottom: 0 };
  }
  return parts.reduce(
    (bounds, part) => ({
      left: Math.min(bounds.left, part.left),
      top: Math.min(bounds.top, part.top),
      right: Math.max(bounds.right, part.right),
      bottom: Math.max(bounds.bottom, part.bottom),
    }),
    { ...first },
  );
}

export function padBounds(bounds: Bounds, pad: number): Bounds {
  return {
    left: bounds.left - pad,
    top: bounds.top - pad,
    right: bounds.right + pad,
    bottom: bounds.bottom + pad,
  };
}

/**
 * Local bounds of a palette sticker: the design card, the painted image, and the name band.
 * The image may sit slightly above the card, and a long name may be wider than the card.
 */
export function stickerBounds(layout: StickerLayout): Bounds {
  const { box, image } = layout;
  const parts: Bounds[] = [
    { left: -box.w / 2, top: -box.h / 2, right: box.w / 2, bottom: box.h / 2 },
    {
      left: -image.w / 2,
      top: image.y - image.h / 2,
      right: image.w / 2,
      bottom: image.y + image.h / 2,
    },
  ];
  const label = layout.label;
  if (label) {
    parts.push({
      left: -label.w / 2,
      top: label.y - label.h / 2,
      right: label.w / 2,
      bottom: label.y + label.h / 2,
    });
  }
  return padBounds(unionBounds(parts), layout.pad ?? DRAG_PAD);
}

/**
 * Phaser container hit tests add (width / 2, height / 2) before Rectangle.Contains.
 * A rectangle centered on the container therefore only covers its top-left.
 */
export function containerHitRect(bounds: Bounds, width: number, height: number): HitRect {
  return {
    x: bounds.left + width * 0.5,
    y: bounds.top + height * 0.5,
    width: bounds.right - bounds.left,
    height: bounds.bottom - bounds.top,
  };
}

/** True when a point in container-local space would start a drag. */
export function containerPointHits(
  hit: HitRect,
  localX: number,
  localY: number,
  width: number,
  height: number,
): boolean {
  if (hit.width <= 0 || hit.height <= 0) return false;
  const x = localX + width * 0.5;
  const y = localY + height * 0.5;
  return hit.x <= x && hit.x + hit.width >= x && hit.y <= y && hit.y + hit.height >= y;
}

export function fittedSprite(box: { w: number; h: number }, textureWidth: number, textureHeight: number): { w: number; h: number } {
  const fit = Math.min(box.w / textureWidth, box.h / textureHeight);
  return { w: textureWidth * fit, h: textureHeight * fit };
}
