export const INK = 0x241c16;
export const INK_CSS = '#241c16';
export const PAPER = 0xfffaf0;
export const PAGE = 0xf6edd8;
export const TABLE = 0xe4d3ae;

export const FONT_DISPLAY = 'Fraunces, Georgia, serif';
export const FONT_BODY = 'Nunito, "Segoe UI", sans-serif';

export const TEXT_RESOLUTION = Math.min(globalThis.devicePixelRatio || 1, 2);

export interface StoryTextStyle {
  fontFamily: string;
  fontSize: string;
  color: string;
  fontStyle: string;
  align?: string;
  resolution: number;
  wordWrap?: { width: number; useAdvancedWrap: boolean };
  lineSpacing?: number;
}

export function textStyle(
  size: number,
  options?: {
    color?: string;
    font?: string;
    align?: string;
    wrap?: number;
    lineSpacing?: number;
  },
): StoryTextStyle {
  return {
    fontFamily: options?.font ?? FONT_BODY,
    fontSize: `${size}px`,
    color: options?.color ?? INK_CSS,
    fontStyle: 'bold',
    align: options?.align,
    resolution: TEXT_RESOLUTION,
    lineSpacing: options?.lineSpacing,
    wordWrap: options?.wrap ? { width: options.wrap, useAdvancedWrap: true } : undefined,
  };
}
