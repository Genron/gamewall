import {Group, HemisphereLight, PointLight, Scene} from 'three';

export function createCameraLights(scene: Scene, ringRadius: number, shelfHeight: number) {
  const rig = new Group();
  scene.add(rig);

  // Use a room-centred studio rig rather than distant directional lights.
  // Both sources remain inside the shelf ring, even when the camera retreats
  // for the detail view. Shelves cannot block the light reaching the pedestal.
  const key = new PointLight(0xfff1e8, 2.55, 0, 0);
  key.position.set(ringRadius * 0.86, shelfHeight + 0.42, ringRadius * 0.10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 5.5;
  key.shadow.intensity = 0.87;
  key.shadow.camera.near = 0.08;
  key.shadow.camera.far = 3 * ringRadius + 2;
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.009;
  rig.add(key);

  const fill = new PointLight(0xfff8f2, 0.72, 0, 0);
  fill.position.set(ringRadius * 0.32, shelfHeight + 1.35, ringRadius * 0.62);
  rig.add(fill);

  // Simulate diffuse light reflected by the pale floor and furnishings.
  const bounce = new HemisphereLight(0xfff6f1, 0xeedfd5, 1.20);
  scene.add(bounce);

  return {
    key, fill, bounce,
    rotateTo(yaw: number) {
      // Keep the light heights fixed while orbiting with the camera's azimuth.
      rig.rotation.y = -yaw;
    },
    dispose() {
      key.dispose();
      fill.dispose();
      bounce.dispose();
      rig.removeFromParent();
      bounce.removeFromParent();
    },
  };
}
