import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const FONTS_DIR = path.join(
  path.dirname(require.resolve('@fontsource/jetbrains-mono/package.json')),
  'files',
);

let regularBufPromise = null;
let boldBufPromise = null;

async function getFontBuffers() {
  if (!regularBufPromise) {
    regularBufPromise = fs.readFile(path.join(FONTS_DIR, 'jetbrains-mono-latin-400-normal.woff2'));
  }
  if (!boldBufPromise) {
    boldBufPromise = fs.readFile(path.join(FONTS_DIR, 'jetbrains-mono-latin-700-normal.woff2'));
  }
  const [regular, bold] = await Promise.all([regularBufPromise, boldBufPromise]);
  return { regular, bold };
}

/**
 * Build base64-embedded @font-face rules for JetBrains Mono (400 & 700),
 * subsetted strictly to the characters present in the card.
 * @param {string} textContent
 */
export async function buildSubsetFontCss(textContent) {
  const uniqueChars = [...new Set([...(textContent || ''), ' ', '0', '1', 'A', 'a'])].join('');
  const { regular, bold } = await getFontBuffers();

  const [subRegular, subBold] = await Promise.all([
    subsetFont(regular, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(bold, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  return [
    `@font-face {`,
    `  font-family: 'JetBrains Mono';`,
    `  font-style: normal;`,
    `  font-weight: 400;`,
    `  font-display: block;`,
    `  src: url(data:font/woff2;base64,${subRegular.toString('base64')}) format('woff2');`,
    `}`,
    `@font-face {`,
    `  font-family: 'JetBrains Mono';`,
    `  font-style: normal;`,
    `  font-weight: 700;`,
    `  font-display: block;`,
    `  src: url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');`,
    `}`,
  ].join('\n');
}
