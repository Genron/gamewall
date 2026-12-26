// A small, square sample is sufficient to estimate the printed box colour.
export const coverSampleSize = 32;
export const neutralBoxColor = '#777777';

/**
 * Finds the dominant colour, weighting the outer fifth of the cover more
 * heavily so the box sides match the artwork at its edges.
 * @param {ArrayLike<number>} rgba
 * @param {number} width
 * @param {number} height
 * @returns {string | undefined}
 */
export function dominantCoverColor(rgba, width, height) {
  const bins = new Map();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b, a] = [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]];
      if (!(a >= 128)) continue;
      const edgeDistance = Math.min((x + 0.5) / width, (width - x - 0.5) / width,
        (y + 0.5) / height, (height - y - 0.5) / height);
      const weight = (1 + 5 * Math.max(0, 1 - edgeDistance * 5)) * a / 255;
      const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
      const bin = bins.get(key) ?? {r: 0, g: 0, b: 0, weight: 0};
      bin.r += r * weight;
      bin.g += g * weight;
      bin.b += b * weight;
      bin.weight += weight;
      bins.set(key, bin);
    }
  }
  let dominant;
  for (const bin of bins.values()) {
    if (!dominant || bin.weight > dominant.weight) dominant = bin;
  }
  if (!dominant) return undefined;
  const hex = value => Math.round(value / dominant.weight).toString(16).padStart(2, '0');
  return '#' + hex(dominant.r) + hex(dominant.g) + hex(dominant.b);
}

/** @param {string | undefined} color @returns {color is string} */
export function validCoverColor(color) {
  return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
}
