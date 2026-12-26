import {PointLight, Scene, Vector3} from 'three';
import {createCameraLights} from './cameraLighting';
import {rack, rackHeight} from './prototypeLayout';

test('uses a strong right-hand key, a higher weak fill, and soft indirect illumination', () => {
  const scene = new Scene();
  const {key, fill, bounce} = createCameraLights(scene, rack.radius, rackHeight());
  expect(key).toBeInstanceOf(PointLight);
  expect(fill).toBeInstanceOf(PointLight);
  expect(key.position.x).toBeGreaterThan(fill.position.x);
  expect(fill.position.x).toBeGreaterThan(0);
  expect(fill.position.y).toBeGreaterThan(key.position.y);
  expect(key.intensity).toBeGreaterThan(fill.intensity);
  expect(key.castShadow).toBe(true);
  expect(fill.castShadow).toBe(false);
  expect(bounce.castShadow).toBe(false);
});

test('lights orbit at a fixed height inside the shelf ring, never behind the shelves', () => {
  const scene = new Scene();
  for (const ringRadius of [rack.radius, 3.5, 5]) {
    const lighting = createCameraLights(scene, ringRadius, rackHeight());
    const lights = [lighting.key, lighting.fill];
    const initial = lights.map(light => light.getWorldPosition(new Vector3()));
    for (let yaw = 0; yaw <= 2 * Math.PI; yaw += Math.PI / 8) {
      lighting.rotateTo(yaw);
      scene.updateMatrixWorld(true);
      lights.forEach((light, index) => {
        const position = light.getWorldPosition(new Vector3());
        expect(Math.hypot(position.x, position.z)).toBeLessThan(ringRadius - 0.02);
        expect(position.y).toBeGreaterThan(rackHeight());
        const relative = position.applyAxisAngle(new Vector3(0, 1, 0), yaw);
        expect(relative.distanceTo(initial[index])).toBeLessThan(1e-10);
      });
    }
    lighting.dispose();
  }
  expect(scene.children).toHaveLength(0);
});
