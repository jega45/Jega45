import crypto from 'node:crypto';
import { buildSubsetFontCss } from './fonts.mjs';

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Deterministic PRNG for reproducible contribution noise and animations.
 */
export function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

/**
 * Wrap long text cleanly into maxLines of <= maxChars without external measurement.
 */
export function wrapLines(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length > maxChars - 1 ? last.slice(0, maxChars - 1).trimEnd() + '…' : last + '…';
  }
  return lines;
}

export function renderSampleBadge({ x, y, palette }) {
  return [
    `<g class="sample-badge" transform="translate(${x}, ${y})">`,
    `  <rect width="104" height="22" rx="6" fill="${palette.tagBg}" stroke="${palette.border}" stroke-width="1"/>`,
    `  <rect x="9" y="7" width="8" height="8" rx="2" fill="${palette.accent}"/>`,
    `  <text x="23" y="15" font-size="10.5" font-weight="700" fill="${palette.secondary}">Sample data</text>`,
    `</g>`,
  ].join('\n');
}

/**
 * Build a complete standalone animated SVG with embedded subsetted JetBrains Mono,
 * card background/border, and prefers-reduced-motion resting state.
 */
export async function buildCardSvg({
  width,
  height,
  title,
  palette,
  textUsed,
  css,
  body,
}) {
  const fontCss = await buildSubsetFontCss(textUsed + (title || ''));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>
${fontCss}
    svg {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      shape-rendering: geometricPrecision;
    }
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
${css}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="16" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
${body}
</svg>
`;
}
