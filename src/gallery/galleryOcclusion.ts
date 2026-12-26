import {DataTexture, LinearFilter, RGBAFormat, UnsignedByteType} from 'three';

function smooth(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function edge(position: number, reach: number) {
  return 1 - smooth(0, reach, Math.min(position, 1 - position));
}

// Baked, view-independent ambient occlusion for each identical cubby. These
// gradients supplement the dynamic shadow map, including on the shadowless fill.
export function rearOcclusion(u: number, v: number) {
  return (1 - 0.43 * edge(u, 0.24)) * (1 - 0.38 * edge(v, 0.24));
}

export function liningOcclusion(across: number, depth: number) {
  return (1 - 0.38 * edge(across, 0.22)) * (1 - 0.44 * smooth(0, 1, depth));
}

// Ground-contact decals fade before their geometry ends, leaving no hard edge.
export function circularContact(u: number, v: number) {
  return 1 - smooth(0.86, 1, Math.hypot(2 * u - 1, 2 * v - 1));
}

export function shelfContact(u: number, v: number) {
  return smooth(0, 0.12, Math.min(u, 1 - u)) * smooth(0, 0.24, Math.min(v, 1 - v));
}

export function boxContact(u: number, v: number) {
  return smooth(0, 0.13, Math.min(u, 1 - u)) * smooth(0, 0.32, Math.min(v, 1 - v));
}

export function occlusionTexture(sample: (u: number, v: number) => number, size = 128) {
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const value = Math.round(Math.max(0, Math.min(1, sample(x / (size - 1), y / (size - 1)))) * 255);
      const index = 4 * (y * size + x);
      pixels.set([value, value, value, 255], index);
    }
  }
  const texture = new DataTexture(pixels, size, size, RGBAFormat, UnsignedByteType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
