import {classicGalleryPath, isClassicGallery} from './galleryView';

test.each(['', '?ansicht=3d', '?ansicht=unbekannt'])('opens the 3D gallery for "%s"', search => {
  expect(isClassicGallery(new URLSearchParams(search))).toBe(false);
});

test('opens the classic gallery from its direct link under the Pages base path', () => {
  const url = new URL('/gamewall' + classicGalleryPath, 'https://genron.github.io');

  expect(isClassicGallery(url.searchParams)).toBe(true);
});
