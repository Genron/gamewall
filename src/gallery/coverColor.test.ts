import {dominantCoverColor, validCoverColor} from './coverColor';

function pixels(width: number, height: number, color: (x: number, y: number) => number[]) {
  return Uint8ClampedArray.from(Array.from({length: width * height}, (_, i) =>
    color(i % width, Math.floor(i / width))).flat());
}

test.each([
  [17, 93, 201, '#115dc9'],
  [243, 240, 233, '#f3f0e9'],
  [0, 0, 0, '#000000'],
])('keeps the actual cover colour (%i, %i, %i)', (r, g, b, expected) => {
  expect(dominantCoverColor(pixels(10, 10, () => [r, g, b, 255]), 10, 10)).toBe(expected);
});

test('prefers the outer cover colours over a contrasting centre illustration', () => {
  const data = pixels(10, 10, (x, y) => x === 0 || x === 9 || y === 0 || y === 9
    ? [22, 107, 84, 255] : [235, 45, 30, 255]);
  expect(dominantCoverColor(data, 10, 10)).toBe('#166b54');
});

test('averages similar shades and ignores transparent pixels', () => {
  const data = pixels(4, 4, (x, y) => y === 0 || y === 3 ? [255, 255, 255, 0]
    : x < 2 ? [32, 64, 96, 255] : [42, 74, 106, 255]);
  expect(dominantCoverColor(data, 4, 4)).toBe('#254565');
  expect(dominantCoverColor(pixels(2, 2, () => [0, 0, 0, 0]), 2, 2)).toBeUndefined();
});

test('accepts stored RGB colours but not missing or malformed catalogue values', () => {
  expect(validCoverColor('#aBc123')).toBe(true);
  expect(validCoverColor(undefined)).toBe(false);
  expect(validCoverColor('red')).toBe(false);
});
