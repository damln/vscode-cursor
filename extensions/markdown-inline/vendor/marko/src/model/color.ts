const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const ZERO_WIDTH_CURSOR_SENTINELS = /[\u200b-\u200d\ufeff]/g;

export function normalizeHexColor(value: unknown) {
  const color = String(value).replace(ZERO_WIDTH_CURSOR_SENTINELS, '').trim();
  return HEX_COLOR.test(color) ? color.toLowerCase() : null;
}

export function findHexColors(value: unknown) {
  const pattern = /(?<![\p{L}\p{N}_/#?=&%-])#(?:[0-9a-f][​-‍﻿]*){3,6}(?![\p{L}\p{N}_-])/giu;
  return Array.from(String(value).matchAll(pattern)).flatMap((match) => {
    const color = normalizeHexColor(match[0]);
    return color ? [{ from: match.index, to: match.index + match[0].length, color }] : [];
  });
}
