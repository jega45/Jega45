import path from 'node:path';
import sharp from 'sharp';

/**
 * Sample the avatar photo into an 80x80 grid of levels 0..7:
 * - 0 means plain background (rendered as an empty square)
 * - 1..7 represent 7 tonal shades mapped to the theme's portrait palette
 *   (flipped between light and dark mode so facial features stay legible).
 * Preserves crisp neutral highlights (eye sclera and catchlights) across downsampling.
 */
export async function sampleAvatarGrid(rootDir, config) {
  const avatarPath = path.resolve(rootDir, config.avatar || 'profile/avatar.jpg');
  const image = sharp(avatarPath).rotate();
  const meta = await image.metadata();
  const imgW = meta.width || 512;
  const imgH = meta.height || 512;

  const crop = config.avatarCrop;
  let extractOpts = null;

  if (crop && crop.width && crop.height) {
    const left = Math.max(0, Math.min(imgW - 10, Math.round((crop.left ?? 0) * imgW)));
    const top = Math.max(0, Math.min(imgH - 10, Math.round((crop.top ?? 0) * imgH)));
    const width = Math.max(10, Math.min(imgW - left, Math.round(crop.width * imgW)));
    const height = Math.max(10, Math.min(imgH - top, Math.round(crop.height * imgH)));
    extractOpts = { left, top, width, height };
  }

  const size = 80;
  const makeBase = () => {
    const p = sharp(avatarPath).rotate();
    return extractOpts ? p.extract(extractOpts) : p;
  };

  const [{ data: fullData, info: fullInfo }, { data }] = await Promise.all([
    makeBase().removeAlpha().raw().toBuffer({ resolveWithObject: true }),
    makeBase()
      .sharpen({ sigma: 0.9, m1: 0, m2: 2.5 })
      .resize(size, size, { fit: 'cover', kernel: 'lanczos3' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ]);

  // Sample average corner color to detect plain light background
  const cornerIdx = [0, size - 1, (size - 1) * size, size * size - 1];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const idx of cornerIdx) {
    bgR += data[idx * 3];
    bgG += data[idx * 3 + 1];
    bgB += data[idx * 3 + 2];
  }
  bgR /= cornerIdx.length;
  bgG /= cornerIdx.length;
  bgB /= cornerIdx.length;
  const cornerLuma = 0.2126 * bgR + 0.7152 * bgG + 0.0722 * bgB;
  const hasPlainCornerBg = cornerLuma > 210;

  const luminances = new Float32Array(size * size);
  const isBg = new Uint8Array(size * size);

  for (let i = 0; i < size * size; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    luminances[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  // Flood-fill plain exterior background from corners so interior whites (eyes) are never treated as bg
  if (hasPlainCornerBg) {
    const queue = [...cornerIdx];
    const seen = new Uint8Array(size * size);
    for (const idx of queue) seen[idx] = 1;
    while (queue.length > 0) {
      const i = queue.pop();
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      const luma = luminances[i];
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const distFromCorner = Math.hypot(r - bgR, g - bgG, b - bgB);
      if ((distFromCorner < 175 && luma > 155) || (luma > 195 && chroma < 40)) {
        isBg[i] = 1;
        const x = i % size;
        const y = Math.floor(i / size);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
            const ni = ny * size + nx;
            if (!seen[ni]) {
              seen[ni] = 1;
              queue.push(ni);
            }
          }
        }
      }
    }
  } else {
    for (let i = 0; i < size * size; i++) {
      const r = data[i * 3];
      const g = data[i * 3 + 1];
      const b = data[i * 3 + 2];
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (luminances[i] > 236 && chroma < 24) {
        isBg[i] = 1;
      }
    }
  }

  // Exclude 2-pixel rim near exterior background from sclera highlight boost
  const nearBg = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (isBg[i]) {
        nearBg[i] = 1;
        continue;
      }
      for (let dy = -2; dy <= 2 && !nearBg[i]; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= size || ny < 0 || ny >= size || isBg[ny * size + nx]) {
            nearBg[i] = 1;
            break;
          }
        }
      }
    }
  }

  const activeVals = [];
  for (let i = 0; i < size * size; i++) {
    if (!isBg[i]) activeVals.push(luminances[i]);
  }

  // Contrast-stretch active pixels between 4th and 98.5th percentile
  activeVals.sort((a, b) => a - b);
  const pLow = activeVals[Math.floor(activeVals.length * 0.04)] ?? 20;
  const pHigh = activeVals[Math.floor(activeVals.length * 0.985)] ?? 235;
  const span = Math.max(12, pHigh - pLow);

  // Prevent sharpen overshoot at the exterior background boundary from creating bright rim dots
  const rimMaxLuma = pLow + span * 0.58;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (isBg[i]) continue;
      let touchesBg = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= size || ny < 0 || ny >= size || isBg[ny * size + nx]) {
          touchesBg = true;
          break;
        }
      }
      if (touchesBg && luminances[i] > rimMaxLuma) {
        luminances[i] = rimMaxLuma;
      }
    }
  }

  // Preserve crisp neutral eye sclera and catchlights that otherwise wash out in downsampling
  const cellW = fullInfo.width / size;
  const cellH = fullInfo.height / size;
  const scleraCells = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (isBg[i] || nearBg[i]) continue;
      const x0 = Math.floor(x * cellW);
      const x1 = Math.min(fullInfo.width, Math.ceil((x + 1) * cellW));
      const y0 = Math.floor(y * cellH);
      const y1 = Math.min(fullInfo.height, Math.ceil((y + 1) * cellH));
      let scleraPx = 0;
      let darkPx = 0;
      let total = 0;
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          const pi = (py * fullInfo.width + px) * 3;
          const r = fullData[pi];
          const g = fullData[pi + 1];
          const b = fullData[pi + 2];
          const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          if (luma > 125 && chroma < 28) scleraPx++;
          if (luma < 45) darkPx++;
          total++;
        }
      }
      if (total > 0 && scleraPx / total >= 0.12 && darkPx / total < 0.62) {
        scleraCells[i] = 1;
      }
    }
  }

  const grid = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (isBg[i]) {
        row.push(0);
        continue;
      }
      if (scleraCells[i]) {
        row.push(1);
        continue;
      }
      // Normalized brightness: 0 = darkest feature (hair/eyes), 1 = brightest highlight
      const norm = Math.max(0, Math.min(1, (luminances[i] - pLow) / span));
      // Map to 1..7 (light mode maps bright->1, dark->7; dark mode reverses via palette order)
      const level = Math.min(7, Math.max(1, Math.round((1 - norm) * 6) + 1));
      row.push(level);
    }
    grid.push(row);
  }

  return grid;
}
