import {boxContact, circularContact, liningOcclusion, occlusionTexture, rearOcclusion, shelfContact} from './galleryOcclusion';

test('occludes cubby corners and deep lining while keeping the opening and centre light', () => {
  expect(rearOcclusion(0.5, 0.5)).toBe(1);
  expect(rearOcclusion(0.04, 0.04)).toBeLessThan(rearOcclusion(0.04, 0.5));
  expect(rearOcclusion(0.04, 0.5)).toBeLessThan(rearOcclusion(0.5, 0.5));
  expect(liningOcclusion(0.5, 0)).toBeGreaterThan(liningOcclusion(0.5, 1));
  expect(liningOcclusion(0.02, 1)).toBeLessThan(liningOcclusion(0.5, 1));
});

test('contact decals fade to transparent at their boundaries', () => {
  for (const sample of [circularContact, shelfContact, boxContact]) {
    expect(sample(0.5, 0.5)).toBe(1);
    expect(sample(0, 0.5)).toBe(0);
    expect(sample(0.5, 1)).toBe(0);
    const texture = occlusionTexture(sample, 17);
    const {data} = texture.image;
    expect(data[0]).toBe(0);
    expect(data[4 * (8 * 17 + 8)]).toBe(255);
    texture.dispose();
  }
});
