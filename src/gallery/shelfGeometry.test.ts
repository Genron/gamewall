import {Vector3} from 'three';
import {rack, rackWidth} from './prototypeLayout';
import {shelfSectorGeometry} from './shelfGeometry';

test('builds a closed shelf segment with concentric arcs and outward faces', () => {
  const inner = rack.radius;
  const outer = inner + rack.depth;
  const width = rackWidth(5);
  const geometry = shelfSectorGeometry(inner, outer, width, rack.board, inner);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const indices = geometry.getIndex()!;
  const angles = Array.from({length: positions.count}, (_, index) => {
    const {x, z} = new Vector3().fromBufferAttribute(positions, index);
    const radius = Math.hypot(x, z);
    expect(Math.min(Math.abs(radius - inner), Math.abs(radius - outer))).toBeLessThan(0.00001);
    return Math.atan2(x, -z);
  });
  expect((Math.max(...angles) - Math.min(...angles)) * inner).toBeCloseTo(width);
  expect(angles.some(angle => Math.abs(angle) < 0.02)).toBe(true);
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
