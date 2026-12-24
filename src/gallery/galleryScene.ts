import * as THREE from 'three';
import {CSS3DObject, CSS3DRenderer} from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import type {Item} from '../collection/types';
import {boxColor, boxSize, cameraFieldOfView, coverSize, pedestal, rack, rackHeight, shortestTurn, slotKey, slotPosition} from './prototypeLayout';
import type {PrototypeShelf, ShelfId} from './prototypeLayout';

interface DisplayBox {
  game: Item;
  mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial[]>;
  home: THREE.Vector3;
  facing: number;
  cover: CSS3DObject;
  coverReady: boolean;
}

interface GalleryEvents {
  select: (game: Item | null) => void;
  face: (shelf: ShelfId) => void;
}

export function createGalleryScene(host: HTMLDivElement, shelves: PrototypeShelf[], events: GalleryEvents) {
  const renderer = new THREE.WebGLRenderer({antialias: true});
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0xe1e6d3);
  host.appendChild(canvas);
  const coverLayer = new CSS3DRenderer();
  coverLayer.domElement.className = 'gallery-prototype__covers';
  coverLayer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(coverLayer.domElement);
  const foreground = new CSS3DRenderer();
  foreground.domElement.className = 'gallery-prototype__covers gallery-prototype__covers--foreground';
  foreground.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(foreground.domElement);
  const foregroundScene = new THREE.Scene();
  const focusImage = document.createElement('img');
  focusImage.alt = '';
  focusImage.className = 'gallery-prototype__cover';
  const focusCover = new CSS3DObject(focusImage);
  focusCover.visible = false;
  foregroundScene.add(focusCover);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 24);
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  const occluders: THREE.Mesh[] = [];
  const boxes = new Map<string, DisplayBox>();
  const rayTargets = new Map<THREE.Object3D, DisplayBox>();
  const shelfLevels = Math.max(rack.levels, ...shelves.map(shelf => shelf.rows.length));
  const shelfHeight = rackHeight(shelfLevels);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  geometries.add(unitBox);

  function material(color: THREE.ColorRepresentation, roughness = 0.84) {
    const result = new THREE.MeshStandardMaterial({color, roughness});
    materials.add(result);
    return result;
  }

  function mesh(geometry: THREE.BufferGeometry, surface: THREE.Material, parent: THREE.Object3D) {
    geometries.add(geometry);
    const object = new THREE.Mesh(geometry, surface);
    parent.add(object);
    return object;
  }

  function block(parent: THREE.Object3D, surface: THREE.Material, size: number[], position: number[]) {
    const object = mesh(unitBox, surface, parent);
    object.scale.set(size[0], size[1], size[2]);
    object.position.set(position[0], position[1], position[2]);
    return object;
  }

  const categorySign = {width: 0.91, height: 0.112};
  const rowSign = {width: 0.63, height: rack.board - 0.006};

  function label(text: string, background: string, type: 'header' | 'row' | 'cover') {
    const image = document.createElement('canvas');
    image.height = type === 'row' ? 72 : type === 'header' ? 128 : 512;
    const sign = type === 'row' ? rowSign : type === 'header' ? categorySign : null;
    image.width = sign ? Math.round(image.height * sign.width / sign.height) : image.height;
    const textWidth = image.width - 72;
    const context = image.getContext('2d')!;
    context.fillStyle = background;
    context.fillRect(0, 0, image.width, image.height);
    context.fillStyle = type === 'cover' ? '#fff3df' : '#413123';
    context.font = type === 'row' ? '700 53px system-ui' : type === 'header' ? '600 49px system-ui' : '700 44px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && context.measureText(next).width > textWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
    lines.forEach((value, index) => {
      context.fillText(value, image.width / 2, image.height / 2 + (index - (lines.length - 1) / 2) * 54, textWidth);
    });
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.add(texture);
    return texture;
  }

  const floor = mesh(new THREE.CircleGeometry(5.1, 80), material(0xd8c8b3), scene);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const ring = mesh(new THREE.RingGeometry(rack.radius - 0.19, rack.radius - 0.175, 96), material(0xa68d6e), scene);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;

  const stone = mesh(new THREE.CylinderGeometry(pedestal.radius, pedestal.radius + 0.025, pedestal.height, 64),
    material(0xf0dfc9), scene);
  stone.position.y = pedestal.height / 2;
  stone.castShadow = true;
  stone.receiveShadow = true;

  // Fixed mullions give the turn depth cues around the whole room.
  const frameMaterial = material(0x827a61);
  const bottomRail = mesh(new THREE.CylinderGeometry(4.52, 4.52, 0.05, 72, 1, true), frameMaterial, scene);
  const topRail = mesh(new THREE.CylinderGeometry(4.52, 4.52, 0.10, 72, 1, true), frameMaterial, scene);
  frameMaterial.side = THREE.DoubleSide;
  bottomRail.position.y = 0.18;
  topRail.position.y = 2.74;
  const foliage = [material(0xa6b087), material(0x899c73), material(0xc1c99f)];
  const lawn = mesh(new THREE.CircleGeometry(16, 64), material(0xa6ac7d), scene);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.04;
  const foliageShape = new THREE.IcosahedronGeometry(1, 2);
  for (let index = 0; index < 18; index++) {
    const angle = index * Math.PI / 9;
    const radius = 6 + index % 4 * 0.51;
    const crown = mesh(foliageShape, foliage[index % foliage.length], scene);
    crown.position.set(Math.sin(angle + 0.06) * radius, 1.12 + index % 3 * 0.47, -Math.cos(angle + 0.06) * radius);
    crown.scale.set(1.13, 1.26 + index % 4 * 0.12, 1.1);
    const mullion = block(scene, frameMaterial, [0.035, 2.72, 0.07],
      [Math.sin(angle) * 4.52, 1.37, -Math.cos(angle) * 4.52]);
    mullion.rotation.y = -angle;
  }

  const light = new THREE.DirectionalLight(0xffebce, 2.15);
  light.position.set(-2.6, 5.5, 3.2);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 14});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.025;
  scene.add(new THREE.HemisphereLight(0xf8f4eb, 0x9c8064, 2.15), light);

  const wood = material(0xe9d3b6);
  const back = material(0x9d7f60);
  const plaque = material(0xf2e1ca);
  const sideMaterials = new Map<number, THREE.MeshStandardMaterial>();
  let disposed = false;

  shelves.forEach(shelf => {
    const group = new THREE.Group();
    group.position.set(Math.sin(shelf.angle) * rack.radius, 0, -Math.cos(shelf.angle) * rack.radius);
    group.rotation.y = -shelf.angle;
    scene.add(group);

    function structure(surface: THREE.Material, size: number[], position: number[]) {
      const part = block(group, surface, size, position);
      part.castShadow = true;
      part.receiveShadow = true;
      occluders.push(part);
    }
    structure(wood, [rack.width, rack.plinth, rack.depth], [0, rack.plinth / 2, -rack.depth / 2]);
    structure(back, [rack.width, shelfHeight, 0.05], [0, shelfHeight / 2, -rack.depth + 0.025]);
    const cellPitch = rack.clearOpening + rack.divider;
    const top = shelfHeight - rack.header;
    const panelHeight = top - rack.lowerOpening;
    for (let index = 0; index <= rack.columns; index++) {
      const x = (index - rack.columns / 2) * cellPitch;
      structure(wood, [rack.divider, panelHeight, rack.depth], [x, rack.lowerOpening + panelHeight / 2, -rack.depth / 2]);
    }
    for (let level = 0; level <= shelfLevels; level++) {
      const boardY = rack.lowerOpening + level * rack.levelPitch - rack.board / 2;
      structure(wood, [rack.width, rack.board, rack.depth], [0, boardY, -rack.depth / 2]);
    }
    const signY = top + rack.header / 2;
    structure(wood, [rack.width, rack.header, rack.depth], [0, signY, -rack.depth / 2]);
    block(group, plaque, [0.97, 0.115, 0.025], [0, signY, 0.012]).castShadow = true;
    const sign = material(0xffffff);
    sign.map = label(shelf.name, '#efdec6', 'header');
    const signMesh = mesh(new THREE.PlaneGeometry(categorySign.width, categorySign.height), sign, group);
    signMesh.position.set(0, signY, 0.026);
    shelf.rows.forEach(({label: text}, row) => {
      const tag = new THREE.MeshBasicMaterial({color: 0xffffff});
      tag.map = label(text, '#efdec6', 'row');
      materials.add(tag);
      const tagMesh = mesh(new THREE.PlaneGeometry(rowSign.width, rowSign.height), tag, group);
      const {bottom} = slotPosition(row * rack.columns, shelfLevels);
      tagMesh.position.set(0, bottom - rack.board / 2, 0.004);
    });
  });
  scene.updateMatrixWorld(true);

  shelves.forEach(shelf => {
    const orientation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -shelf.angle);
    const front = new THREE.Vector3(Math.sin(shelf.angle) * rack.radius, 0, -Math.cos(shelf.angle) * rack.radius);
    shelf.rows.forEach(({games}, row) => games.forEach((game, column) => {
      const slot = row * rack.columns + column;
      const {x, bottom} = slotPosition(slot, shelfLevels);
      const color = boxColor(game.id);
      const face = material(0xffffff);
      face.map = label(game.name, color, 'cover');
      const side = sideMaterials.get(game.id) ?? material(color);
      sideMaterials.set(game.id, side);
      const box = new THREE.Mesh(unitBox, [side, side, side, side, face, side]);
      box.castShadow = true;
      box.rotation.y = -shelf.angle;
      box.scale.set(boxSize.longEdge, boxSize.longEdge, boxSize.depth);
      const home = new THREE.Vector3(x, bottom + boxSize.longEdge / 2 + boxSize.clearance, -boxSize.inset)
        .applyQuaternion(orientation).add(front);
      box.position.copy(home);
      const image = document.createElement('img');
      image.alt = '';
      image.decoding = 'async';
      image.className = 'gallery-prototype__cover';
      const cover = new CSS3DObject(image);
      cover.position.z = boxSize.coverOffset;
      cover.scale.setScalar(1 / 300);
      cover.visible = false;
      box.add(cover);
      scene.add(box);
      const placement: DisplayBox = {game, mesh: box, home, facing: -shelf.angle, cover, coverReady: false};
      boxes.set(slotKey(shelf.id, slot), placement);
      rayTargets.set(box, placement);
    }));
  });

  const coverSources = new Map<number, DisplayBox[]>();
  boxes.forEach(placement => {
    const matching = coverSources.get(placement.game.id) ?? [];
    matching.push(placement);
    coverSources.set(placement.game.id, matching);
  });

  const pendingCovers = new Set<HTMLImageElement>();
  const detailCovers = new Map<number, HTMLImageElement>();

  function applyCover(placement: DisplayBox, source: HTMLImageElement) {
    if (!placement.coverReady) {
      const size = coverSize(source.naturalWidth, source.naturalHeight);
      placement.home.y += (size.height - placement.mesh.scale.y) / 2;
      placement.mesh.scale.set(size.width, size.height, boxSize.depth);
      placement.mesh.position.copy(placement.home);
      placement.coverReady = true;
    }
    const image = placement.cover.element as HTMLImageElement;
    if (image.src !== source.src) image.src = source.src;
  }

  function loadDetailCover({game}: DisplayBox) {
    const url = game.backgroundImage;
    if (!url || url === game.thumbnail || detailCovers.has(game.id)) return;
    const source = new Image();
    detailCovers.set(game.id, source);
    pendingCovers.add(source);
    source.addEventListener('load', () => {
      pendingCovers.delete(source);
      if (disposed || !source.naturalWidth || !source.naturalHeight) return;
      coverSources.get(game.id)?.forEach(placement => applyCover(placement, source));
      renderSoon();
    }, {once: true});
    source.addEventListener('error', () => {
      pendingCovers.delete(source);
      detailCovers.delete(game.id);
    }, {once: true});
    source.src = url;
  }
  coverSources.forEach(placements => {
    const {game} = placements[0];
    const urls = Array.from(new Set([game.thumbnail, game.backgroundImage].filter(Boolean)));
    if (urls.length === 0) return;
    const source = new Image();
    pendingCovers.add(source);
    let index = 0;
    source.addEventListener('load', () => {
      pendingCovers.delete(source);
      if (disposed || !source.naturalWidth || !source.naturalHeight) return;
      const detail = detailCovers.get(game.id);
      const best = detail?.naturalWidth ? detail : source;
      placements.forEach(placement => applyCover(placement, best));
      renderSoon();
    }, {once: true});
    const onError = () => {
      index++;
      if (!disposed && index < urls.length) source.src = urls[index];
      else pendingCovers.delete(source);
    };
    source.addEventListener('error', onError);
    source.src = urls[index];
  });

  let yaw = 0;
  let targetYaw = 0;
  let displayed: DisplayBox | null = null;
  let closing = false;
  let focus = 0;
  let fieldOfView = cameraFieldOfView(1, shelfLevels);
  let activeShelf: ShelfId = 'K1';
  let frame = 0;
  let previousTime = 0;
  const look = new THREE.Vector3();
  const destination = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const coverCentre = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();
  const coverRay = new THREE.Raycaster();

  function draw(time: number) {
    frame = 0;
    const elapsed = previousTime ? Math.min(0.04, (time - previousTime) / 1000) : 1 / 60;
    previousTime = time;
    const instant = reducedMotion.matches;
    yaw = instant ? targetYaw : THREE.MathUtils.damp(yaw, targetYaw, 15, elapsed);
    const focusTarget = displayed && !closing ? 1 : 0;
    focus = instant ? focusTarget : THREE.MathUtils.clamp(focus + Math.sign(focusTarget - focus) * elapsed / 0.82, 0, 1);
    if (Math.abs(focus - focusTarget) < 0.025) focus = focusTarget;
    const progress = THREE.MathUtils.smoothstep(focus, 0, 1);
    direction.set(Math.sin(yaw), 0, -Math.cos(yaw));
    const fov = THREE.MathUtils.lerp(fieldOfView.browse, fieldOfView.detail, progress);
    if (fov !== camera.fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(direction).multiplyScalar(-1.14 * progress);
    const pedestalFocus = pedestal.height + (displayed?.mesh.scale.y ?? boxSize.longEdge) / 2 + 0.002;
    camera.position.y = THREE.MathUtils.lerp(shelfHeight / 2 + 0.14, pedestalFocus, progress);
    look.copy(camera.position).add(direction);
    look.y -= 0.058 * (1 - progress);
    camera.lookAt(look);

    if (displayed) {
      const body = displayed.mesh;
      const facing = displayed.facing;
      destination.set(0, pedestal.height + body.scale.y / 2 + 0.002, 0);
      body.position.lerpVectors(displayed.home, destination, progress);
      body.position.y += Math.sin(progress * Math.PI) * 0.39;
      body.rotation.y = facing + shortestTurn(facing, -yaw) * progress;
      if (closing && focus === 0) {
        body.position.copy(displayed.home);
        body.rotation.y = facing;
        displayed = null;
        closing = false;
        events.select(null);
      }
    }
    renderer.render(scene, camera);
    focusCover.visible = false;
    boxes.forEach(placement => {
      if (!placement.coverReady) return;
      const {cover, mesh: body} = placement;
      cover.visible = placement !== displayed;
      if (placement !== displayed) return;
      cover.getWorldPosition(coverCentre);
      faceNormal.set(Math.sin(body.rotation.y), 0, Math.cos(body.rotation.y));
      look.subVectors(coverCentre, camera.position);
      const distance = look.length();
      if (faceNormal.dot(look) >= 0) return;
      coverRay.set(camera.position, look.normalize());
      coverRay.far = distance;
      const visible = coverRay.intersectObjects(occluders, false).length === 0;
      if (visible) {
        cover.matrixWorld.decompose(focusCover.position, focusCover.quaternion, focusCover.scale);
        const source = (cover.element as HTMLImageElement).src;
        if (focusImage.src !== source) focusImage.src = source;
        focusCover.visible = true;
      }
    });
    // DOM covers lack a WebGL depth buffer. Cut out the moving box silhouette
    // behind its foreground cover, leaving the rendered sides and lid visible.
    coverLayer.domElement.style.clipPath = displayed ? coverCutout(displayed.mesh, camera) : 'none';
    coverLayer.render(scene, camera);
    foreground.render(foregroundScene, camera);
    if (focus !== focusTarget || Math.abs(yaw - targetYaw) > 0.0005) {
      renderSoon();
    } else {
      previousTime = 0;
    }
  }

  function renderSoon() {
    if (!disposed && !frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const {clientWidth, clientHeight} = host;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    fieldOfView = cameraFieldOfView(camera.aspect, shelfLevels);
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
    coverLayer.setSize(clientWidth, clientHeight);
    foreground.setSize(clientWidth, clientHeight);
    renderSoon();
  }

  function turnTo(angle: number) {
    if (displayed) return;
    targetYaw = angle;
    const next = shelves.reduce((closest, shelf) =>
      Math.abs(shortestTurn(angle, shelf.angle)) < Math.abs(shortestTurn(angle, closest.angle)) ? shelf : closest);
    if (activeShelf !== next.id) {
      activeShelf = next.id;
      events.face(next.id);
    }
    renderSoon();
  }

  function open(placement: DisplayBox) {
    if (displayed) return;
    displayed = placement;
    targetYaw = yaw;
    events.select(placement.game);
    loadDetailCover(placement);
    renderSoon();
  }

  function openSlot(key: string) {
    const placement = boxes.get(key);
    if (placement) open(placement);
  }

  function close() {
    if (!displayed) return;
    closing = true;
    renderSoon();
  }

  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const pickable = Array.from(rayTargets.keys());
  function hit(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hitObject = ray.intersectObjects(pickable, false)[0]?.object;
    return hitObject ? rayTargets.get(hitObject) : undefined;
  }

  let drag: {id: number; x: number; startYaw: number; moved: boolean} | null = null;
  function pointerDown(event: PointerEvent) {
    if (displayed || !event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, startYaw: targetYaw, moved: false};
    canvas.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) {
      canvas.style.cursor = !displayed && hit(event) ? 'pointer' : 'grab';
      return;
    }
    const offset = event.clientX - drag.x;
    if (drag.moved || Math.abs(offset) >= 5) {
      drag.moved = true;
      canvas.style.cursor = 'grabbing';
      turnTo(drag.startYaw - offset * 0.0037);
    }
  }

  function pointerEnd(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    if (event.type === 'pointerup' && !drag.moved) {
      const placement = hit(event);
      if (placement) open(placement);
    }
    drag = null;
    canvas.style.cursor = 'grab';
  }

  function wheel(event: WheelEvent) {
    if (displayed || event.ctrlKey) return;
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const unit = event.deltaMode === 1 ? 0.025 : event.deltaMode === 2 ? 0.28 : 0.0018;
    turnTo(targetYaw + THREE.MathUtils.clamp(delta * unit, -0.48, 0.48));
  }

  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerEnd);
  canvas.addEventListener('pointercancel', pointerEnd);
  canvas.addEventListener('lostpointercapture', pointerEnd);
  canvas.addEventListener('wheel', wheel, {passive: false});
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return {
    openSlot,
    close,
    step: (direction: number) => turnTo(targetYaw + direction * rack.pitch),
    face: (shelf: ShelfId) => {
      const angle = shelves.find(entry => entry.id === shelf)!.angle;
      turnTo(targetYaw + shortestTurn(targetYaw, angle));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', pointerDown);
      canvas.removeEventListener('pointermove', pointerMove);
      canvas.removeEventListener('pointerup', pointerEnd);
      canvas.removeEventListener('pointercancel', pointerEnd);
      canvas.removeEventListener('lostpointercapture', pointerEnd);
      canvas.removeEventListener('wheel', wheel);
      pendingCovers.forEach(source => source.removeAttribute('src'));
      pendingCovers.clear();
      detailCovers.clear();
      coverLayer.domElement.remove();
      foreground.domElement.remove();
      textures.forEach(texture => texture.dispose());
      materials.forEach(surface => surface.dispose());
      geometries.forEach(geometry => geometry.dispose());
      light.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

function coverCutout(box: THREE.Mesh, camera: THREE.PerspectiveCamera) {
  const screen: THREE.Vector2[] = [];
  for (const x of [-0.5, 0.5]) {
    for (const y of [-0.5, 0.5]) {
      for (const z of [-0.5, 0.5]) {
        const corner = new THREE.Vector3(x, y, z).applyMatrix4(box.matrixWorld);
        if (corner.clone().applyMatrix4(camera.matrixWorldInverse).z >= -camera.near) return 'none';
        corner.project(camera);
        screen.push(new THREE.Vector2((corner.x + 1) * 50, (1 - corner.y) * 50));
      }
    }
  }
  screen.sort((a, b) => a.x - b.x || a.y - b.y);
  function edge(points: THREE.Vector2[]) {
    const result: THREE.Vector2[] = [];
    for (const next of points) {
      while (result.length >= 2) {
        const a = result[result.length - 2];
        const b = result[result.length - 1];
        if ((b.x - a.x) * (next.y - a.y) > (b.y - a.y) * (next.x - a.x)) break;
        result.pop();
      }
      result.push(next);
    }
    return result.slice(0, -1);
  }
  const outline = [...edge(screen), ...edge(screen.reverse())];
  const polygon = [...outline, outline[0]].map(({x, y}) => x.toFixed(3) + '% ' + y.toFixed(3) + '%');
  return 'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ' + polygon.join(', ') + ', 0 0)';
}
