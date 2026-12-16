import path from 'node:path';
import sharp from 'sharp';

/**
 * Sample the avatar photo into a 40x40 grid of levels 0..7:
 * - 0 means plain background (rendered as an empty square)
 * - 1..7 represent 7 tonal shades mapped to the theme's portrait palette
 *   (flipped between light and dark mode so facial features stay legible).
 */
export async function sampleAvatarGrid(rootDir, config) {
  const avatarPath = path.resolve(rootDir, config.avatar || 'profile/avatar.jpg');
  const image = sharp(avatarPath).rotate();
  const meta = await image.metadata();
  const imgW = meta.width || 512;
  const imgH = meta.height || 512;

  const crop = config.avatarCrop;
  let pipeline = image;

  if (crop && crop.width && crop.height) {
    const left = Math.max(0, Math.min(imgW - 10, Math.round((crop.left ?? 0) * imgW)));
    const top = Math.max(0, Math.min(imgH - 10, Math.round((crop.top ?? 0) * imgH)));
    const width = Math.max(10, Math.min(imgW - left, Math.round(crop.width * imgW)));
    const height = Math.max(10, Math.min(imgH - top, Math.round(crop.height * imgH)));
    pipeline = pipeline.extract({ left, top, width, height });
  }

  const size = 40;
  const { data } = await pipeline
    .resize(size, size, { fit: 'cover', position: 'attention' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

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
  const activeVals = [];

  for (let i = 0; i < size * size; i++) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    luminances[i] = luma;

    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;
    const distFromCorner = Math.hypot(r - bgR, g - bgG, b - bgB);

    if (
      (hasPlainCornerBg && distFromCorner < 34 && luma > 205) ||
      (luma > 236 && chroma < 24)
    ) {
      isBg[i] = 1;
    } else {
      activeVals.push(luma);
    }
  }

  // Contrast-stretch active pixels between 4th and 96th percentile
  activeVals.sort((a, b) => a - b);
  const pLow = activeVals[Math.floor(activeVals.length * 0.04)] ?? 20;
  const pHigh = activeVals[Math.floor(activeVals.length * 0.96)] ?? 235;
  const span = Math.max(12, pHigh - pLow);

  const grid = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      if (isBg[i]) {
        row.push(0);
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
