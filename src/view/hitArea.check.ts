import { BACKDROP_SCALE, CHARACTER_SCALE, FIGURE, PLACE_ART } from './metrics.ts';
import {
  containerHitRect,
  containerPointHits,
  fittedSprite,
  stickerBounds,
} from './hitArea.ts';
import type { HitRect } from './hitArea.ts';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function hits(hit: HitRect, x: number, y: number, width: number, height: number): boolean {
  return containerPointHits(hit, x, y, width, height);
}

/** The old rectangle was centered on the container. Phaser's origin shift made the bottom and right miss. */
function legacyHit(width: number, height: number): HitRect {
  return { x: -width / 2, y: -height / 2, width, height };
}

function expectInside(hit: HitRect, width: number, height: number, name: string, x: number, y: number): void {
  assert(hits(hit, x, y, width, height), `${name} (${x}, ${y}) should be draggable`);
}

const labelHeight = 22;

function characterHit(textureWidth: number, textureHeight: number, labelWidth: number): HitRect {
  const image = fittedSprite(FIGURE, textureWidth, textureHeight);
  const bounds = stickerBounds({
    box: FIGURE,
    image: { w: image.w, h: image.h, y: -6 },
    label: { w: labelWidth, h: labelHeight, y: FIGURE.h / 2 - 14 },
  });
  return containerHitRect(bounds, FIGURE.w, FIGURE.h);
}

function placeHit(textureWidth: number, textureHeight: number, labelWidth: number): HitRect {
  const image = fittedSprite(PLACE_ART, textureWidth, textureHeight);
  const bounds = stickerBounds({
    box: PLACE_ART,
    image: { w: image.w, h: image.h, y: 0 },
    label: { w: labelWidth, h: labelHeight, y: PLACE_ART.h / 2 - 14 },
  });
  return containerHitRect(bounds, PLACE_ART.w, PLACE_ART.h);
}

const pip = characterHit(448, 921, 52);
const luma = characterHit(705, 925, 58);
const bramble = characterHit(520, 980, 160);
const grove = placeHit(1280, 720, 70);
const throne = placeHit(1280, 720, 180);

const pipImage = fittedSprite(FIGURE, 448, 921);
const groveImage = fittedSprite(PLACE_ART, 1280, 720);

const characterPoints: Array<[string, number, number]> = [
  ['center', 0, 0],
  ['top of the head', 0, -6 - pipImage.h / 2],
  ['left edge', -pipImage.w / 2, 0],
  ['right edge', pipImage.w / 2, 0],
  ['left foot', -pipImage.w / 2 + 1, -6 + pipImage.h / 2],
  ['right foot', pipImage.w / 2, -6 + pipImage.h / 2],
  ['name', 0, FIGURE.h / 2 - 14],
  ['card bottom-right', FIGURE.w / 2, FIGURE.h / 2],
  ['card top-left', -FIGURE.w / 2, -FIGURE.h / 2],
];

for (const [name, x, y] of characterPoints) {
  expectInside(pip, FIGURE.w, FIGURE.h, `Pip ${name}`, x, y);
  expectInside(luma, FIGURE.w, FIGURE.h, `Luma ${name}`, x, y);
}

expectInside(bramble, FIGURE.w, FIGURE.h, 'wide name left', -80, FIGURE.h / 2 - 14);
expectInside(bramble, FIGURE.w, FIGURE.h, 'wide name right', 80, FIGURE.h / 2 - 14);

const placePoints: Array<[string, number, number]> = [
  ['center of the picture', 0, 0],
  ['picture top-left', -groveImage.w / 2, -groveImage.h / 2],
  ['picture top-right', groveImage.w / 2, -groveImage.h / 2],
  ['picture bottom-left', -groveImage.w / 2, groveImage.h / 2],
  ['picture bottom-right', groveImage.w / 2, groveImage.h / 2],
  ['name', 0, PLACE_ART.h / 2 - 14],
  ['card bottom-right', PLACE_ART.w / 2, PLACE_ART.h / 2],
  ['card top-left', -PLACE_ART.w / 2, -PLACE_ART.h / 2],
];

for (const [name, x, y] of placePoints) {
  expectInside(grove, PLACE_ART.w, PLACE_ART.h, `Grove ${name}`, x, y);
  expectInside(throne, PLACE_ART.w, PLACE_ART.h, `Throne ${name}`, x, y);
}

expectInside(throne, PLACE_ART.w, PLACE_ART.h, 'wide place name left', -90, PLACE_ART.h / 2 - 14);
expectInside(throne, PLACE_ART.w, PLACE_ART.h, 'wide place name right', 90, PLACE_ART.h / 2 - 14);

assert(
  !containerPointHits(legacyHit(FIGURE.w, FIGURE.h), FIGURE.w / 2, FIGURE.h / 2, FIGURE.w, FIGURE.h),
  'the old hit rectangle misses a character\'s bottom-right',
);
assert(
  !containerPointHits(legacyHit(PLACE_ART.w, PLACE_ART.h), PLACE_ART.w / 2, PLACE_ART.h / 2, PLACE_ART.w, PLACE_ART.h),
  'the old hit rectangle misses a place\'s bottom-right',
);
assert(
  containerPointHits(pip, FIGURE.w / 2, FIGURE.h / 2, FIGURE.w, FIGURE.h),
  'the fixed rectangle includes a character\'s bottom-right',
);
assert(
  containerPointHits(grove, PLACE_ART.w / 2, PLACE_ART.h / 2, PLACE_ART.w, PLACE_ART.h),
  'the fixed rectangle includes a place\'s bottom-right',
);

function scaledEdgeHits(hit: HitRect, box: { w: number; h: number }, scale: number): boolean {
  const localX = box.w / 2;
  const localY = box.h / 2;
  const worldX = 500 + localX * scale;
  const worldY = 700 + localY * scale;
  const backX = (worldX - 500) / scale;
  const backY = (worldY - 700) / scale;
  return containerPointHits(hit, backX, backY, box.w, box.h);
}

assert(scaledEdgeHits(pip, FIGURE, CHARACTER_SCALE), 'a character\'s on-screen bottom-right stays draggable');
assert(scaledEdgeHits(grove, PLACE_ART, BACKDROP_SCALE), 'a place\'s on-screen bottom-right stays draggable');

assert(
  !containerPointHits(pip, FIGURE.w, 0, FIGURE.w, FIGURE.h),
  'empty space beside a person does not start a drag',
);
assert(
  !containerPointHits(grove, 0, PLACE_ART.h, PLACE_ART.w, PLACE_ART.h),
  'empty space below a place does not start a drag',
);

console.log('All drag hit-area checks passed');
