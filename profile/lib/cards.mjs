import { getPalette } from './palette.mjs';
import { renderIcon } from './icons.mjs';
import { textToPixelMatrix } from './pixel-font.mjs';
import {
  buildCardSvg,
  escapeXml,
  hashString,
  mulberry32,
  renderSampleBadge,
  shortHash,
  wrapLines,
} from './svg-base.mjs';

const CYCLE_SEC = 12;

function getGridSquareColor(palette, level) {
  return palette.squares[Math.max(0, Math.min(4, level))];
}

/**
 * 1. Header Card (1280 x 420)
 * Left: 40x40 square portrait (7 shades + empty background, flipped between light/dark).
 * Right: 5x7 pixel-font name on a contribution graph that starts random, lights up L->R,
 * and gets a soft light sweep, with role & location underneath.
 */
export async function renderHeaderCard({ config, avatarGrid, mode }) {
  const width = 1280;
  const height = 420;
  const palette = getPalette(config.theme?.accent, mode);

  // Portrait geometry (scales dynamically to avatarGrid resolution, e.g. 80x80)
  const gridSize = avatarGrid.length || 40;
  const totalSpan = 338.5;
  const pGap = gridSize >= 70 ? 0.8 : gridSize >= 56 ? 1.1 : 1.5;
  const pStep = (totalSpan + pGap) / gridSize;
  const pCell = (pStep - pGap).toFixed(2);
  const pRx = gridSize >= 64 ? '0.9' : '1.8';
  const pOriginX = 46;
  const pOriginY = 41;

  const portraitRects = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      const level = avatarGrid[y][x];
      // For dark mode, flip the tonal index so bright features pop against dark card
      let fill;
      if (level === 0) {
        fill = palette.squares[0];
      } else {
        const idx = mode === 'dark' ? 7 - level : level - 1;
        fill = palette.portrait[Math.max(0, Math.min(6, idx))];
      }
      const rx = (pOriginX + x * pStep).toFixed(1);
      const ry = (pOriginY + y * pStep).toFixed(1);
      const delay = ((x + y) * (40 / gridSize) * 0.016).toFixed(3);
      const cls = level === 0 ? 'px-bg' : 'px-face';
      portraitRects.push(
        `<rect class="${cls}" x="${rx}" y="${ry}" width="${pCell}" height="${pCell}" rx="${pRx}" fill="${fill}" style="animation-delay:${delay}s"/>`,
      );
    }
  }

  // Name pixel-font contribution grid on the right
  const nameText = String(config.name || 'DEV').slice(0, 8);
  const matrix = textToPixelMatrix(nameText);
  const cols = Math.max(43, matrix.width + 6);
  const rows = 11;
  const padLeft = Math.floor((cols - matrix.width) / 2);
  const padTop = 2;

  const rightX = 440;
  const rightW = width - rightX - 46;
  const nGap = 3;
  const nCell = Math.min(16, Math.floor((rightW - (cols - 1) * nGap) / cols));
  const nStep = nCell + nGap;
  const gridTotalW = cols * nStep - nGap;
  const nOriginX = rightX + Math.floor((rightW - gridTotalW) / 2);
  const nOriginY = 58;

  const rand = mulberry32(hashString(nameText + '-header'));
  const nameBgRects = [];
  const nameLitRects = [];
  const nameSweepRects = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const mr = r - padTop;
      const mc = c - padLeft;
      const isLetter =
        mr >= 0 && mr < matrix.height && mc >= 0 && mc < matrix.width && matrix.rows[mr][mc];

      const roll = rand();
      const bgLevel = roll < 0.55 ? 0 : roll < 0.85 ? 1 : 2;
      const x = (nOriginX + c * nStep).toFixed(1);
      const y = (nOriginY + r * nStep).toFixed(1);
      const baseDelay = (c * 0.022 + r * 0.018).toFixed(3);

      nameBgRects.push(
        `<rect class="ng-base" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${getGridSquareColor(palette, bgLevel)}" style="animation-delay:${baseDelay}s"/>`,
      );

      if (isLetter) {
        const litDelay = (1.1 + (c - padLeft) * 0.032 + r * 0.01).toFixed(3);
        const sweepDelay = (2.6 + (c - padLeft) * 0.028).toFixed(3);
        const litColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];
        const sweepColor = mode === 'dark' ? '#FFFFFF' : '#FFE4E1';
        nameLitRects.push(
          `<rect class="ng-lit" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${litColor}" style="animation-delay:${litDelay}s"/>`,
        );
        nameSweepRects.push(
          `<rect class="ng-sweep" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3" fill="${sweepColor}" style="animation-delay:${sweepDelay}s"/>`,
        );
      }
    }
  }

  const infoY = nOriginY + rows * nStep + 40;
  const roleLines = wrapLines(config.role, 54, 2);
  const locationText = String(config.location || '');
  const usernameTag = config.username ? `@${config.username}` : '';

  const textUsed = [nameText, ...roleLines, locationText, usernameTag].join('');

  const css = `
    .px-bg {
      animation: pxBgPop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .px-face {
      animation: pxFacePop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .ng-base {
      animation: gridPop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .ng-lit {
      animation: nameLight ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .ng-sweep {
      opacity: 0;
      animation: nameSweep ${CYCLE_SEC}s ease-in-out infinite backwards;
    }
    .meta-fade {
      animation: metaPop ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes pxBgPop {
      0% { opacity: 0; transform: scale(0.4); }
      4% { opacity: 0.72; transform: scale(1); }
      84% { opacity: 0.72; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes pxFacePop {
      0% { opacity: 0; transform: scale(0.3); }
      4% { opacity: 1; transform: scale(1.08); }
      7% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes gridPop {
      0% { opacity: 0; transform: scale(0.4); }
      5% { opacity: 0.9; transform: scale(1); }
      14% { opacity: 0.45; transform: scale(1); }
      84% { opacity: 0.45; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.4); }
      100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes nameLight {
      0% { opacity: 0; transform: scale(0.5); }
      4% { opacity: 1; transform: scale(1.1); }
      7% { opacity: 1; transform: scale(1); }
      74% { opacity: 1; transform: scale(1); }
      82% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes nameSweep {
      0%, 100% { opacity: 0; }
      6% { opacity: 0.75; }
      14% { opacity: 0; }
      38% { opacity: 0; }
      44% { opacity: 0.55; }
      52% { opacity: 0; }
    }
    @keyframes metaPop {
      0% { opacity: 0; transform: translateY(6px); }
      6% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-4px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .ng-base { opacity: 0.45 !important; }
      .ng-sweep { opacity: 0 !important; }
    }
  `;

  const body = `
  <rect x="34" y="29" width="363" height="362" rx="12" fill="${palette.cardAlt}" stroke="${palette.border}" stroke-width="1"/>
  <g>${portraitRects.join('')}</g>
  <g>
    ${nameBgRects.join('')}
    ${nameLitRects.join('')}
    ${nameSweepRects.join('')}
  </g>
  <g class="meta-fade" style="animation-delay:1.7s">
    ${roleLines
      .map(
        (line, i) =>
          `<text x="${nOriginX}" y="${infoY + i * 26}" font-size="18" font-weight="700" fill="${palette.text}">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
    <g transform="translate(${nOriginX}, ${infoY + roleLines.length * 26 + 10})">
      <rect x="0" y="2" width="12" height="12" rx="2.5" fill="${palette.accent}"/>
      <text x="20" y="13" font-size="14" font-weight="400" fill="${palette.secondary}">${escapeXml(locationText)}${usernameTag ? `  ·  ${escapeXml(usernameTag)}` : ''}</text>
    </g>
  </g>
`;

  return buildCardSvg({
    width,
    height,
    title: `${nameText} — Profile Header`,
    palette,
    textUsed,
    css,
    body,
  });
}

/**
 * 2. About Card (1280 x 300)
 * git log --graph panel with deterministic short hashes, (HEAD -> main), and drawing branch line.
 */
export async function renderAboutCard({ config, mode }) {
  const width = 1280;
  const commits = (config.about || []).slice(0, 5);
  const rowH = 52;
  const topOffset = 82;
  const height = Math.max(260, topOffset + commits.length * rowH + 26);
  const palette = getPalette(config.theme?.accent, mode);

  const lineStartY = topOffset;
  const lineEndY = topOffset + Math.max(0, commits.length - 1) * rowH;
  const lineLen = Math.max(1, lineEndY - lineStartY);

  const textParts = ['$ git log --graph --oneline', '(HEAD -> main)'];
  const commitRows = commits.map((item, idx) => {
    const msg = typeof item === 'string' ? item : item.message || '';
    const date = typeof item === 'string' ? '' : item.date || '';
    const hash = shortHash(`${idx}:${msg}:${date}`);
    textParts.push(hash, msg, date);

    const y = topOffset + idx * rowH;
    const delay = (0.35 + idx * 0.28).toFixed(2);
    const nodeColor = idx === 0 ? palette.accent : palette.squares[3];
    const headBadge =
      idx === 0
        ? `<g transform="translate(152, -13)">
             <rect width="124" height="22" rx="5" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-width="1"/>
             <text x="62" y="15" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.accent}">(HEAD -&gt; main)</text>
           </g>`
        : '';
    const msgX = idx === 0 ? 290 : 152;
    const maxMsgChars = idx === 0 ? 72 : 84;
    const displayMsg = msg.length > maxMsgChars ? msg.slice(0, maxMsgChars - 1) + '…' : msg;

    return `
    <g transform="translate(46, ${y})">
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="0" y="-8" width="16" height="16" rx="3.5" fill="${nodeColor}" stroke="${palette.card}" stroke-width="2.5"/>
        <text x="34" y="4" font-size="14" font-weight="700" fill="${palette.accent}">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="4" font-size="15" font-weight="400" fill="${palette.text}">${escapeXml(displayMsg)}</text>
        <text x="${width - 92}" y="4" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondary}">${escapeXml(date)}</text>
      </g>
    </g>`;
  });

  const css = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch ${CYCLE_SEC}s ease-out infinite;
    }
    .commit-row {
      animation: rowReveal ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes drawBranch {
      0% { stroke-dashoffset: ${lineLen}; opacity: 0.3; }
      14% { stroke-dashoffset: 0; opacity: 1; }
      85% { stroke-dashoffset: 0; opacity: 1; }
      92% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
      100% { stroke-dashoffset: ${lineLen}; opacity: 0.2; }
    }
    @keyframes rowReveal {
      0% { opacity: 0; transform: translateY(8px); }
      5% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
  <rect x="1" y="1" width="${width - 2}" height="48" rx="15" fill="${palette.cardAlt}"/>
  <rect x="1" y="34" width="${width - 2}" height="16" fill="${palette.cardAlt}"/>
  <line x1="1" y1="50" x2="${width - 1}" y2="50" stroke="${palette.border}" stroke-width="1.2"/>
  <rect x="26" y="19" width="11" height="11" rx="2.5" fill="${palette.squares[4]}"/>
  <rect x="43" y="19" width="11" height="11" rx="2.5" fill="${palette.squares[3]}"/>
  <rect x="60" y="19" width="11" height="11" rx="2.5" fill="${palette.squares[2]}"/>
  <text x="88" y="30" font-size="14" font-weight="700" fill="${palette.secondary}">$ git log --graph --oneline</text>
  <line class="branch-line" x1="54" y1="${lineStartY}" x2="54" y2="${lineEndY}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
  ${commitRows.join('\n')}
`;

  return buildCardSvg({
    width,
    height,
    title: 'About — git log',
    palette,
    textUsed: textParts.join(''),
    css,
    body,
  });
}

/**
 * 3. Stack Card (1280 wide)
 * 8 square tiles per row with logo + name, flipping in one by one.
 */
export async function renderStackCard({ config, mode }) {
  const width = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileSize = 132;
  const gap = 16;
  const padX = Math.floor((width - (cols * tileSize + (cols - 1) * gap)) / 2);
  const topY = 74;
  const height = topY + rows * tileSize + (rows - 1) * gap + 32;
  const palette = getPalette(config.theme?.accent, mode);

  const textParts = ['Stack', `${tools.length} tools`];

  const tiles = tools.map((tool, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (tileSize + gap);
    const y = topY + row * (tileSize + gap);
    const delay = (0.1 + i * 0.08).toFixed(2);
    const shortName = tool.length > 14 ? tool.slice(0, 13) + '…' : tool;
    textParts.push(shortName);

    const iconMarkup = renderIcon(tool, {
      x: tileSize / 2 - 20,
      y: 26,
      size: 40,
      color: palette.accent,
      mode,
      useBrandColor: true,
    });

    return `
    <g transform="translate(${x}, ${y})">
      <g class="stack-tile" style="animation-delay:${delay}s">
        <rect width="${tileSize}" height="${tileSize}" rx="12" fill="${palette.cardAlt}" stroke="${palette.border}" stroke-width="1.3"/>
        <rect x="10" y="10" width="8" height="8" rx="2" fill="${palette.squares[Math.min(4, (i % 4) + 1)]}"/>
        ${iconMarkup}
        <text x="${tileSize / 2}" y="104" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.text}">${escapeXml(shortName)}</text>
      </g>
    </g>`;
  });

  const css = `
    .stack-tile {
      animation: tileFlip ${CYCLE_SEC}s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    @keyframes tileFlip {
      0% { opacity: 0; transform: scaleX(0.08) scaleY(0.9); }
      5% { opacity: 1; transform: scaleX(1.03) scaleY(1); }
      7% { opacity: 1; transform: scaleX(1) scaleY(1); }
      84% { opacity: 1; transform: scaleX(1) scaleY(1); }
      91% { opacity: 0; transform: scaleX(0.08) scaleY(0.9); }
      100% { opacity: 0; transform: scaleX(0.08) scaleY(0.9); }
    }
  `;

  const body = `
  <rect x="28" y="26" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <text x="50" y="37" font-size="16" font-weight="700" fill="${palette.text}">Stack</text>
  <text x="${width - 30}" y="37" text-anchor="end" font-size="13" font-weight="400" fill="${palette.secondary}">${tools.length} tools</text>
  ${tiles.join('\n')}
`;

  return buildCardSvg({
    width,
    height,
    title: 'Stack',
    palette,
    textUsed: textParts.join(''),
    css,
    body,
  });
}

/**
 * 4. Stats Card (630 x 360, half width)
 * Commits, PRs, issues, stars and repos as log-scale towers of stacked blocks dropping in.
 */
export async function renderStatsCard({ config, githubData, mode }) {
  const width = 630;
  const height = 360;
  const palette = getPalette(config.theme?.accent, mode);
  const stats = githubData.stats;

  const items = [
    { label: 'Commits', value: stats.commits },
    { label: 'PRs', value: stats.pullRequests },
    { label: 'Issues', value: stats.issues },
    { label: 'Stars', value: stats.stars },
    { label: 'Repos', value: stats.repos },
  ];

  const maxBlocks = 10;
  const blockW = 54;
  const blockH = 16;
  const blockGap = 4;
  const stepY = blockH + blockGap;
  const colSpacing = 108;
  const startX = 68;
  const baseY = 304;

  const textParts = ['GitHub Stats', 'Sample data'];
  const columns = [];

  items.forEach((item, colIdx) => {
    const val = Math.max(0, Number(item.value) || 0);
    // Log scale so small numbers still show clearly
    const filled =
      val === 0 ? 1 : Math.min(maxBlocks, Math.max(1, Math.round((Math.log10(val + 1) / 3.2) * maxBlocks)));
    const cx = startX + colIdx * colSpacing;
    const valText = val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(val);
    textParts.push(item.label, valText);

    const blocks = [];
    for (let b = 0; b < maxBlocks; b++) {
      const y = baseY - (b + 1) * stepY;
      if (b < filled) {
        const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 4));
        const delay = (colIdx * 0.14 + b * 0.065).toFixed(3);
        blocks.push(
          `<rect class="drop-block" x="${cx}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`,
        );
      } else {
        blocks.push(
          `<rect x="${cx}" y="${y}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[0]}" opacity="0.45"/>`,
        );
      }
    }

    const numY = baseY - filled * stepY - 10;
    const numDelay = (colIdx * 0.14 + filled * 0.065 + 0.12).toFixed(3);

    columns.push(`
    <g>
      ${blocks.join('\n      ')}
      <text class="tower-val" x="${cx + blockW / 2}" y="${numY}" text-anchor="middle" font-size="14" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${valText}</text>
      <text x="${cx + blockW / 2}" y="${baseY + 22}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.secondary}">${item.label}</text>
    </g>`);
  });

  const css = `
    .drop-block {
      animation: blockDrop ${CYCLE_SEC}s cubic-bezier(0.22, 1, 0.36, 1) infinite backwards;
    }
    .tower-val {
      animation: valPop ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes blockDrop {
      0% { opacity: 0; transform: translateY(-48px); }
      5% { opacity: 1; transform: translateY(2px); }
      7% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(14px); }
      100% { opacity: 0; transform: translateY(14px); }
    }
    @keyframes valPop {
      0% { opacity: 0; transform: translateY(-8px); }
      5% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(0); }
      100% { opacity: 0; transform: translateY(0); }
    }
  `;

  const body = `
  <rect x="26" y="26" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <text x="48" y="37" font-size="16" font-weight="700" fill="${palette.text}">GitHub Stats</text>
  ${githubData.isSample ? renderSampleBadge({ x: width - 130, y: 20, palette }) : ''}
  ${columns.join('\n')}
`;

  return buildCardSvg({
    width,
    height,
    title: 'GitHub Stats',
    palette,
    textUsed: textParts.join(''),
    css,
    body,
  });
}

/**
 * 5. Languages Card (630 x 360, half width)
 * 10x10 grid (1 square = 1%) filling in square by square, with a legend.
 */
export async function renderLanguagesCard({ config, githubData, mode }) {
  const width = 630;
  const height = 360;
  const palette = getPalette(config.theme?.accent, mode);

  const rawLangs = (githubData.languages || []).slice(0, 5);
  // Allocate exact integer percentages summing to 100
  const sumRaw = rawLangs.reduce((s, l) => s + (l.percent || 0), 0) || 1;
  const allocated = rawLangs.map((l) => ({
    name: l.name,
    color: l.color || palette.accent,
    exact: ((l.percent || 0) / sumRaw) * 100,
    count: Math.floor(((l.percent || 0) / sumRaw) * 100),
  }));
  let remainder = 100 - allocated.reduce((s, l) => s + l.count, 0);
  const byFrac = [...allocated].sort((a, b) => (b.exact - b.count) - (a.exact - a.count));
  for (let i = 0; i < remainder && byFrac.length; i++) {
    byFrac[i % byFrac.length].count += 1;
  }

  // Build 100 square assignments
  const cells = [];
  for (const lang of allocated) {
    for (let k = 0; k < lang.count; k++) {
      cells.push({ color: lang.color, name: lang.name });
    }
  }
  while (cells.length < 100) {
    cells.push({ color: palette.squares[1], name: 'Other' });
  }

  const sq = 22;
  const gap = 4;
  const step = sq + gap;
  const gridX = 36;
  const gridY = 66;

  const squareEls = cells.slice(0, 100).map((cell, idx) => {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const x = gridX + c * step;
    const y = gridY + r * step;
    const delay = (0.1 + idx * 0.016).toFixed(3);
    return `<rect class="lang-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${cell.color}" style="animation-delay:${delay}s"/>`;
  });

  const textParts = ['Languages', 'Sample data', '1 square = 1%'];
  const legendX = 330;
  const legendY = 82;
  const legendRows = allocated.map((lang, i) => {
    const y = legendY + i * 44;
    const delay = (0.3 + i * 0.16).toFixed(2);
    const pct = `${lang.count}%`;
    textParts.push(lang.name, pct);
    return `
    <g transform="translate(${legendX}, ${y})">
      <g class="lang-legend" style="animation-delay:${delay}s">
        <rect x="0" y="-12" width="16" height="16" rx="4" fill="${lang.color}"/>
        <text x="26" y="1" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(lang.name)}</text>
        <text x="264" y="1" text-anchor="end" font-size="14" font-weight="700" fill="${palette.secondary}">${pct}</text>
        <rect x="26" y="11" width="238" height="4" rx="2" fill="${palette.squares[0]}"/>
        <rect x="26" y="11" width="${Math.max(4, Math.round((lang.count / 100) * 238))}" height="4" rx="2" fill="${lang.color}"/>
      </g>
    </g>`;
  });

  const css = `
    .lang-sq {
      animation: langPop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .lang-legend {
      animation: legFade ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes langPop {
      0% { opacity: 0; transform: scale(0.35); }
      4% { opacity: 1; transform: scale(1.08); }
      7% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes legFade {
      0% { opacity: 0; transform: translateX(10px); }
      5% { opacity: 1; transform: translateX(0); }
      84% { opacity: 1; transform: translateX(0); }
      91% { opacity: 0; transform: translateX(-6px); }
      100% { opacity: 0; transform: translateX(-6px); }
    }
  `;

  const body = `
  <rect x="26" y="26" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <text x="48" y="37" font-size="16" font-weight="700" fill="${palette.text}">Languages</text>
  ${githubData.isSample ? renderSampleBadge({ x: width - 130, y: 20, palette }) : ''}
  ${squareEls.join('\n  ')}
  <text x="${gridX}" y="${gridY + 10 * step + 18}" font-size="11.5" fill="${palette.secondary}">1 square = 1% of repo bytes</text>
  ${legendRows.join('\n')}
`;

  return buildCardSvg({
    width,
    height,
    title: 'Languages',
    palette,
    textUsed: textParts.join(''),
    css,
    body,
  });
}

/**
 * 6. Streak Card (1280 x 330)
 * Full year contribution graph + longest streak lighting up day by day + totals & dates.
 */
export async function renderStreakCard({ config, githubData, mode }) {
  const width = 1280;
  const height = 336;
  const palette = getPalette(config.theme?.accent, mode);
  const { weeks, totalContributions, streaks } = githubData.calendar;

  const sq = 13;
  const gap = 3;
  const step = sq + gap;
  const graphX = 44;
  const graphY = 74;

  const longestStart = streaks.longest.start;
  const longestEnd = streaks.longest.end;

  const baseRects = [];
  const streakGlowRects = [];
  const monthLabels = [];
  const monthsSeen = new Set();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let streakDayIndex = 0;
  weeks.slice(0, 53).forEach((week, wIdx) => {
    const firstDate = week[0]?.date;
    if (firstDate) {
      const m = new Date(firstDate + 'T00:00:00Z').getUTCMonth();
      const key = `${firstDate.slice(0, 4)}-${m}`;
      if (!monthsSeen.has(key) && wIdx < 51) {
        monthsSeen.add(key);
        monthLabels.push(
          `<text x="${graphX + wIdx * step}" y="${graphY - 10}" font-size="11" fill="${palette.secondary}">${monthNames[m]}</text>`,
        );
      }
    }

    week.forEach((day, dIdx) => {
      const x = graphX + wIdx * step;
      const y = graphY + dIdx * step;
      const delay = (wIdx * 0.014 + dIdx * 0.01).toFixed(3);
      baseRects.push(
        `<rect class="cal-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${getGridSquareColor(palette, day.level)}" style="animation-delay:${delay}s"/>`,
      );

      if (longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd) {
        const sDelay = (1.1 + streakDayIndex * 0.045).toFixed(3);
        streakDayIndex += 1;
        streakGlowRects.push(
          `<rect class="streak-sq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.8" fill="${palette.accent}" stroke="${palette.text}" stroke-width="1" style="animation-delay:${sDelay}s"/>`,
        );
      }
    });
  });

  // 3 stat boxes on the right side
  const panelX = graphX + 53 * step + 28; // ~920
  const panelW = width - panelX - 36;
  const statCards = [
    {
      label: 'Total Contributions',
      value: totalContributions.toLocaleString('en-US'),
      sub: 'Past 12 months',
    },
    {
      label: 'Current Streak',
      value: `${streaks.current.length} days`,
      sub: streaks.current.start ? `${streaks.current.start} → ${streaks.current.end}` : 'No active streak',
    },
    {
      label: 'Longest Streak',
      value: `${streaks.longest.length} days`,
      sub: streaks.longest.start ? `${streaks.longest.start} → ${streaks.longest.end}` : '—',
    },
  ];

  const textParts = ['Contributions & Streak', 'Sample data', ...monthNames];
  const statPanels = statCards.map((sc, i) => {
    const sy = 64 + i * 80;
    const delay = (0.4 + i * 0.2).toFixed(2);
    textParts.push(sc.label, sc.value, sc.sub);
    return `
    <g transform="translate(${panelX}, ${sy})">
      <g class="stat-box" style="animation-delay:${delay}s">
        <rect width="${panelW}" height="68" rx="10" fill="${palette.cardAlt}" stroke="${palette.border}" stroke-width="1.2"/>
        <text x="16" y="23" font-size="12" font-weight="700" fill="${palette.secondary}">${escapeXml(sc.label)}</text>
        <text x="${panelW - 16}" y="25" text-anchor="end" font-size="18" font-weight="700" fill="${i === 2 ? palette.accent : palette.text}">${escapeXml(sc.value)}</text>
        <text x="16" y="49" font-size="11.5" fill="${palette.secondary}">${escapeXml(sc.sub)}</text>
      </g>
    </g>`;
  });

  const css = `
    .cal-sq {
      animation: calPop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .streak-sq {
      animation: streakLight ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .stat-box {
      animation: boxIn ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes calPop {
      0% { opacity: 0; transform: scale(0.35); }
      4% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes streakLight {
      0% { opacity: 0; transform: scale(0.4); }
      4% { opacity: 1; transform: scale(1.18); }
      8% { opacity: 1; transform: scale(1); }
      76% { opacity: 1; transform: scale(1); }
      84% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
    @keyframes boxIn {
      0% { opacity: 0; transform: translateY(8px); }
      5% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
  <rect x="26" y="24" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <text x="48" y="35" font-size="16" font-weight="700" fill="${palette.text}">Contributions &amp; Streak</text>
  ${githubData.isSample ? renderSampleBadge({ x: 290, y: 18, palette }) : ''}
  ${monthLabels.join('\n  ')}
  ${baseRects.join('\n  ')}
  ${streakGlowRects.join('\n  ')}
  <g transform="translate(${graphX}, ${graphY + 7 * step + 28})">
    <text x="0" y="11" font-size="11.5" fill="${palette.secondary}">Less</text>
    ${palette.squares
      .map((c, idx) => `<rect x="${36 + idx * 17}" y="0" width="13" height="13" rx="2.5" fill="${c}"/>`)
      .join('')}
    <text x="${36 + 5 * 17 + 6}" y="11" font-size="11.5" fill="${palette.secondary}">More</text>
    <rect x="190" y="0" width="13" height="13" rx="2.5" fill="${palette.accent}" stroke="${palette.text}" stroke-width="1"/>
    <text x="210" y="11" font-size="11.5" fill="${palette.secondary}">Longest streak highlighted</text>
  </g>
  ${statPanels.join('\n')}
`;

  return buildCardSvg({
    width,
    height,
    title: 'Contributions and Streak',
    palette,
    textUsed: textParts.join('') + 'LessMoreLongest streak highlighted',
    css,
    body,
  });
}

/**
 * 7a. Projects Heading Card (1280 x 72)
 */
export async function renderProjectsHeadingCard({ config, mode }) {
  const width = 1280;
  const height = 72;
  const palette = getPalette(config.theme?.accent, mode);
  const count = (config.projects || []).length;
  const squares = Array.from({ length: 6 }, (_, i) => {
    const delay = (i * 0.08).toFixed(2);
    const fill = palette.squares[Math.min(4, (i % 4) + 1)];
    return `<rect class="hd-sq" x="${width - 140 + i * 18}" y="29" width="13" height="13" rx="3" fill="${fill}" style="animation-delay:${delay}s"/>`;
  });

  const css = `
    .hd-sq {
      animation: hdPop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    @keyframes hdPop {
      0% { opacity: 0; transform: scale(0.35); }
      5% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
  `;

  const body = `
  <rect x="26" y="30" width="12" height="12" rx="3" fill="${palette.accent}"/>
  <text x="48" y="42" font-size="17" font-weight="700" fill="${palette.text}">Featured Projects</text>
  <text x="236" y="41" font-size="13" fill="${palette.secondary}">(${count} repositories)</text>
  ${squares.join('\n  ')}
`;

  return buildCardSvg({
    width,
    height,
    title: 'Featured Projects',
    palette,
    textUsed: `Featured Projects (${count} repositories)`,
    css,
    body,
  });
}

/**
 * 7b. Individual Project Card (630 x 214, half width)
 */
export async function renderProjectCard({ project, index, config, mode }) {
  const width = 630;
  const height = 214;
  const palette = getPalette(config.theme?.accent, mode);

  const descLines = wrapLines(project.description, 54, 2);
  const tags = (project.tags || []).slice(0, 3);
  const accentSquares = Array.from({ length: 4 }, (_, i) => {
    const delay = (index * 0.14 + i * 0.08).toFixed(2);
    return `<rect class="prj-sq" x="${width - 96 + i * 16}" y="27" width="11" height="11" rx="2.5" fill="${palette.squares[Math.min(4, i + 1)]}" style="animation-delay:${delay}s"/>`;
  });

  let tagX = 30;
  const tagEls = tags.map((tag, i) => {
    const w = tag.length * 8 + 20;
    const delay = (0.35 + index * 0.12 + i * 0.08).toFixed(2);
    const el = `
    <g transform="translate(${tagX}, 160)">
      <g class="prj-el" style="animation-delay:${delay}s">
        <rect width="${w}" height="24" rx="6" fill="${palette.tagBg}" stroke="${palette.border}" stroke-width="1"/>
        <text x="10" y="16" font-size="11.5" font-weight="700" fill="${palette.secondary}">${escapeXml(tag)}</text>
      </g>
    </g>`;
    tagX += w + 8;
    return el;
  });

  const textParts = [project.name, ...descLines, project.language || '', ...tags, '->'];

  const css = `
    .prj-sq {
      animation: prjSq ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .prj-el {
      animation: prjFade ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes prjSq {
      0% { opacity: 0; transform: scale(0.35); }
      5% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes prjFade {
      0% { opacity: 0; transform: translateY(6px); }
      5% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
  <g class="prj-el" style="animation-delay:${(index * 0.12).toFixed(2)}s">
    <rect x="28" y="25" width="16" height="16" rx="4" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-width="1.4"/>
    <rect x="33" y="30" width="6" height="6" rx="1.5" fill="${palette.accent}"/>
    <text x="54" y="39" font-size="18" font-weight="700" fill="${palette.text}">${escapeXml(project.name)}</text>
  </g>
  ${accentSquares.join('\n  ')}
  <g class="prj-el" style="animation-delay:${(0.15 + index * 0.12).toFixed(2)}s">
    ${descLines
      .map(
        (line, i) =>
          `<text x="30" y="${80 + i * 24}" font-size="14" fill="${palette.secondary}">${escapeXml(line)}</text>`,
      )
      .join('\n    ')}
  </g>
  ${tagEls.join('\n')}
  <g transform="translate(${width - 30}, 176)">
    <g class="prj-el" style="animation-delay:${(0.45 + index * 0.12).toFixed(2)}s">
      <circle cx="-110" cy="-4" r="5" fill="${project.languageColor || palette.accent}"/>
      <text x="-98" y="0" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(project.language || 'Code')}</text>
    </g>
  </g>
`;

  return buildCardSvg({
    width,
    height,
    title: `Project — ${project.name}`,
    palette,
    textUsed: textParts.join(''),
    css,
    body,
  });
}

/**
 * 8. Link Button Card (300 x 84)
 */
export async function renderLinkCard({ link, index, config, mode }) {
  const width = 300;
  const height = 84;
  const palette = getPalette(config.theme?.accent, mode);
  const delay = (0.1 + index * 0.12).toFixed(2);
  const iconSvg = renderIcon(link.icon || link.label, {
    x: 24,
    y: 26,
    size: 28,
    color: palette.accent,
    mode,
    useBrandColor: true,
  });

  const handle = link.handle || link.label;
  const displayHandle = handle.length > 25 ? handle.slice(0, 24) + '…' : handle;
  const handleFontSize = displayHandle.length > 18 ? 11 : 12;

  const css = `
    .lnk-inner {
      animation: lnkPop ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .lnk-dot {
      animation: dotPulse ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    @keyframes lnkPop {
      0% { opacity: 0; transform: translateY(6px); }
      5% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-4px); }
    }
    @keyframes dotPulse {
      0% { opacity: 0; transform: scale(0.3); }
      6% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.3); }
      100% { opacity: 0; transform: scale(0.3); }
    }
  `;

  const body = `
  <g class="lnk-inner" style="animation-delay:${delay}s">
    <rect x="14" y="16" width="48" height="48" rx="10" fill="${palette.cardAlt}" stroke="${palette.border}" stroke-width="1.2"/>
    ${iconSvg}
    <text x="76" y="37" font-size="15" font-weight="700" fill="${palette.text}">${escapeXml(link.label)}</text>
    <text x="76" y="57" font-size="${handleFontSize}" fill="${palette.secondary}">${escapeXml(displayHandle)}</text>
  </g>
  <rect class="lnk-dot" x="${width - 28}" y="35" width="10" height="10" rx="2.5" fill="${palette.accent}" style="animation-delay:${(0.2 + index * 0.12).toFixed(2)}s"/>
`;

  return buildCardSvg({
    width,
    height,
    title: `${link.label} — ${displayHandle}`,
    palette,
    textUsed: link.label + displayHandle,
    css,
    body,
  });
}

/**
 * 9. Footer Card (1280 x 134)
 * "git push origin main", a progress bar of squares filling up, then "Everything up-to-date".
 */
export async function renderFooterCard({ config, mode }) {
  const width = 1280;
  const height = 134;
  const palette = getPalette(config.theme?.accent, mode);

  const barSquares = 60;
  const sq = 16;
  const gap = 4;
  const startX = 44;
  const barY = 60;

  const rects = [];
  for (let i = 0; i < barSquares; i++) {
    const x = startX + i * (sq + gap);
    const delay = (0.3 + i * 0.028).toFixed(3);
    const shade = palette.squares[Math.min(4, 1 + Math.floor((i / barSquares) * 4))];
    rects.push(
      `<rect x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[0]}"/>`,
      `<rect class="foot-sq" x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`,
    );
  }

  const css = `
    .foot-cmd {
      animation: cmdIn ${CYCLE_SEC}s ease-out infinite backwards;
    }
    .foot-sq {
      animation: barFill ${CYCLE_SEC}s ease-out infinite backwards;
      transform-box: fill-box;
      transform-origin: center;
    }
    .foot-done {
      animation: doneIn ${CYCLE_SEC}s ease-out infinite backwards;
    }
    @keyframes cmdIn {
      0% { opacity: 0; transform: translateX(-6px); }
      4% { opacity: 1; transform: translateX(0); }
      84% { opacity: 1; transform: translateX(0); }
      91% { opacity: 0; transform: translateX(0); }
      100% { opacity: 0; transform: translateX(0); }
    }
    @keyframes barFill {
      0% { opacity: 0; transform: scale(0.35); }
      4% { opacity: 1; transform: scale(1.08); }
      7% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      91% { opacity: 0; transform: scale(0.35); }
      100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes doneIn {
      0% { opacity: 0; transform: translateY(6px); }
      5% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      91% { opacity: 0; transform: translateY(-4px); }
      100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
  <g class="foot-cmd">
    <rect x="26" y="25" width="10" height="10" rx="2.5" fill="${palette.accent}"/>
    <text x="44" y="35" font-size="14" font-weight="700" fill="${palette.text}">$ git push origin main</text>
  </g>
  ${rects.join('\n  ')}
  <g class="foot-done" style="animation-delay:2.05s">
    <rect x="44" y="94" width="12" height="12" rx="3" fill="${palette.success}"/>
    <text x="64" y="105" font-size="13.5" font-weight="700" fill="${palette.secondary}">Everything up-to-date</text>
    <text x="${width - 34}" y="105" text-anchor="end" font-size="12" fill="${palette.secondary}">100% · built with squares</text>
  </g>
`;

  return buildCardSvg({
    width,
    height,
    title: 'Footer — git push origin main',
    palette,
    textUsed: '$ git push origin main Everything up-to-date 100% · built with squares',
    css,
    body,
  });
}
