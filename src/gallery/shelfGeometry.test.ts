import {Vector3} from 'three';
import {rack, rackWidth} from './prototypeLayout';
import {shelfFloorPatch, shelfSectorGeometry} from './shelfGeometry';

test('builds a closed shelf segment with concentric arcs and outward faces', () => {
  const inner = rack.radius;
  const outer = inner + rack.depth;
  const width = rackWidth(5);
  const geometry = shelfSectorGeometry(inner, outer, width, rack.board, inner);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const indices = geometry.getIndex()!;
  const uv = geometry.getAttribute('uv');
  const angles = Array.from({length: positions.count}, (_, index) => {
    const {x, z} = new Vector3().fromBufferAttribute(positions, index);
    const radius = Math.hypot(x, z);
    expect(Math.min(Math.abs(radius - inner), Math.abs(radius - outer))).toBeLessThan(0.00001);
    return Math.atan2(x, -z);
  });
  expect((Math.max(...angles) - Math.min(...angles)) * inner).toBeCloseTo(width);
  expect(angles.some(angle => Math.abs(angle) < 0.02)).toBe(true);
  angles.forEach((angle, index) => {
    if (Math.abs(normals.getY(index)) > 0.9) {
      expect(uv.getX(index)).toBeCloseTo(angle * inner / width + 0.5);
    }
  });
  for (let index = 0; index < indices.count; index += 3) {
    const first = indices.getX(index);
    const a = new Vector3().fromBufferAttribute(positions, first);
    const b = new Vector3().fromBufferAttribute(positions, indices.getX(index + 1));
    const c = new Vector3().fromBufferAttribute(positions, indices.getX(index + 2));
    const normal = new Vector3().fromBufferAttribute(normals, first);
    expect(b.sub(a).cross(c.sub(a)).dot(normal)).toBeGreaterThan(0);
  }
  geometry.dispose();
});

test('makes a single upward-facing contact patch following the shelf arc', () => {
  const inner = rack.radius - 0.12;
  const outer = rack.radius + rack.depth + 0.1;
  const width = rackWidth(4) + 0.24;
  const geometry = shelfFloorPatch(inner, outer, width, rack.radius);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < positions.count; i++) {
    const radius = Math.hypot(positions.getX(i), positions.getZ(i));
    expect(radius).toBeCloseTo(i % 2 === 0 ? inner : outer);
    expect(normals.getY(i)).toBeCloseTo(1);
    expect(uv.getY(i)).toBe(i % 2);
  }
  expect(uv.getX(0)).toBe(0);
  expect(uv.getX(positions.count - 1)).toBe(1);
  geometry.dispose();
});
