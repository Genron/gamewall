import {ShaderChunk} from 'three';
import {floorShadowChunk, softPointShadowChunk} from './softShadows';

test('adds penumbra filtering only to the point shadow branch of the pinned shader', () => {
  const original = ShaderChunk.shadowmap_pars_fragment;
  const result = softPointShadowChunk(original);
  const pointFunction = original.indexOf('float getPointShadow(');
  expect(result.slice(0, pointFunction)).toEqual(original.slice(0, pointFunction));
  expect(result).toContain('blockerDistance');
  expect(result).toContain('filterDisk[48]');
  expect(result).toContain('shadow /= float(48)');
  expect(result).toContain('#else');
  expect(result).toContain('receiverPlaneOffset');
  expect(result).toContain('return mix( 1.0, shadow, shadowIntensity )');
});

test('leaves other shader versions intact if the expected point shadow block is missing', () => {
  expect(softPointShadowChunk('unrecognized shader')).toBe('unrecognized shader');
});

test('limits the outer-room fill to the point-light shadow strength on the floor', () => {
  const original = softPointShadowChunk(ShaderChunk.shadowmap_pars_fragment);
  const floor = floorShadowChunk(original);
  expect(floor).toContain('varying vec3 galleryWorldPosition;');
  expect(floor).toContain('smoothstep(1.15, 2.25, length(galleryWorldPosition.xz))');
  expect(floor.slice(0, floor.indexOf('varying vec3 galleryWorldPosition;')))
    .toEqual(original.slice(0, original.indexOf('float getPointShadow(')));
});
