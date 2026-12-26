import {BufferGeometry, Float32BufferAttribute, Vector3} from 'three';

export function ringPoint(angle: number, radius: number, height: number) {
  return new Vector3(Math.sin(angle) * radius, height, -Math.cos(angle) * radius);
}

export function shelfFloorPatch(inner: number, outer: number, width: number, frontRadius: number) {
  const span = width / frontRadius;
  const segments = Math.max(1, Math.ceil(span / (Math.PI / 90)));
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index <= segments; index++) {
    const u = index / segments;
    const angle = (u - 0.5) * span;
    positions.push(...ringPoint(angle, inner, 0.0015).toArray(), ...ringPoint(angle, outer, 0.0015).toArray());
    uvs.push(u, 0, u, 1);
    if (index < segments) {
      const offset = index * 2;
      indices.push(offset, offset + 2, offset + 3, offset, offset + 3, offset + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function shelfSectorGeometry(inner: number, outer: number, width: number, height: number, frontRadius: number) {
  const span = width / frontRadius;
  const segments = Math.ceil(span / (Math.PI / 90));
  const bottom = -height / 2;
  const top = height / 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  function quad(vertices: Vector3[], directions: Vector3[], reverse: boolean, left = 0, right = 1) {
    const offset = positions.length / 3;
    vertices.forEach(({x, y, z}, index) => {
      positions.push(x, y, z);
      const normal = directions[index];
      normals.push(normal.x, normal.y, normal.z);
    });
    uvs.push(left, 0, right, 0, right, 1, left, 1);
    const triangles = reverse ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    indices.push(...triangles.map(index => offset + index));
  }

  const up = new Vector3(0, 1, 0);
  const down = new Vector3(0, -1, 0);
  for (let index = 0; index < segments; index++) {
    const left = index / segments;
    const right = (index + 1) / segments;
    const a = (left - 0.5) * span;
    const b = (right - 0.5) * span;
    const radialA = ringPoint(a, 1, 0);
    const radialB = ringPoint(b, 1, 0);
    const inwardA = radialA.clone().negate();
    const inwardB = radialB.clone().negate();

    const innerBottomA = ringPoint(a, inner, bottom);
    const innerBottomB = ringPoint(b, inner, bottom);
    const innerTopA = ringPoint(a, inner, top);
    const innerTopB = ringPoint(b, inner, top);
    quad([innerBottomA, innerBottomB, innerTopB, innerTopA],
      [inwardA, inwardB, inwardB, inwardA], false, left, right);
    if (inner === outer) continue;

    const outerBottomA = ringPoint(a, outer, bottom);
    const outerBottomB = ringPoint(b, outer, bottom);
    const outerTopA = ringPoint(a, outer, top);
    const outerTopB = ringPoint(b, outer, top);
    quad([outerBottomA, outerBottomB, outerTopB, outerTopA], [radialA, radialB, radialB, radialA], true);
    quad([innerTopA, innerTopB, outerTopB, outerTopA], [up, up, up, up], false, left, right);
    quad([innerBottomA, innerBottomB, outerBottomB, outerBottomA], [down, down, down, down], true, left, right);

    if (index === 0) {
      const normal = new Vector3(-Math.cos(a), 0, -Math.sin(a));
      quad([innerBottomA, outerBottomA, outerTopA, innerTopA], [normal, normal, normal, normal], true);
    }
    if (index === segments - 1) {
      const normal = new Vector3(Math.cos(b), 0, Math.sin(b));
      quad([innerBottomB, outerBottomB, outerTopB, innerTopB], [normal, normal, normal, normal], false);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}
