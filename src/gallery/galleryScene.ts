import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {CSS3DObject, CSS3DRenderer} from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import type {Item} from '../collection/types';
import {adjacentShelf, boxColor, boxSize, cameraFieldOfView, coverSize, detailBox, detailCamera, pedestal, rack, rackHeight, rackWidth, shelfRingRadius, shortestTurn, slotKey, slotPosition} from './prototypeLayout';
import type {PrototypeShelf, ShelfId} from './prototypeLayout';

interface DisplayBox {
  game: Item;
  shelfId: ShelfId;
  compartment: Compartment;
  mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial[]>;
  home: THREE.Vector3;
  homeScale: THREE.Vector3;
  facing: number;
  cover: CSS3DObject;
  coverReady: boolean;
  brightness: number;
}

interface Compartment {
  lamp: THREE.MeshStandardMaterial;
  interior: THREE.MeshStandardMaterial;
  rear: THREE.MeshStandardMaterial;
  level: number;
  target: number;
}

interface GalleryEvents {
  select: (game: Item | null) => void;
  face: (shelf: ShelfId) => void;
  switching: (active: boolean) => void;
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
  const foregroundCovers = Array.from({length: 2}, () => {
    const image = document.createElement('img');
    image.alt = '';
    image.className = 'gallery-prototype__cover';
    const cover = new CSS3DObject(image);
    foregroundScene.add(cover);
    return {image, cover};
  });
  // DOM covers lack a WebGL depth buffer. A luminance mask subtracts both
  // moving silhouettes from the shelf covers, even when they overlap on screen.
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const maskDefinitions = document.createElementNS(svgNamespace, 'svg');
  maskDefinitions.setAttribute('width', '0');
  maskDefinitions.setAttribute('height', '0');
  maskDefinitions.setAttribute('aria-hidden', 'true');
  maskDefinitions.style.position = 'absolute';
  const mask = document.createElementNS(svgNamespace, 'mask');
  mask.id = `gallery-covers-${THREE.MathUtils.generateUUID()}`;
  mask.setAttribute('maskContentUnits', 'objectBoundingBox');
  const maskBackground = document.createElementNS(svgNamespace, 'rect');
  maskBackground.setAttribute('width', '1');
  maskBackground.setAttribute('height', '1');
  maskBackground.setAttribute('fill', 'white');
  mask.append(maskBackground);
  const cutouts = foregroundCovers.map(() => {
    const polygon = document.createElementNS(svgNamespace, 'polygon');
    polygon.setAttribute('fill', 'black');
    mask.append(polygon);
    return polygon;
  });
  maskDefinitions.append(mask);
  host.append(maskDefinitions);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 24);
  const textures = new Set<THREE.Texture>();
  const materials = new Set<THREE.Material>();
  const geometries = new Set<THREE.BufferGeometry>();
  const occluders: THREE.Mesh[] = [];
  const compartments = new Map<string, Compartment>();
  const boxes = new Map<string, DisplayBox>();
  const rayTargets = new Map<THREE.Object3D, DisplayBox>();
  const shelfHeight = rackHeight();
  const ringRadius = shelfRingRadius(shelves);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const roundedBoxes = new Map<string, RoundedBoxGeometry>();
  let disposed = false;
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

  function roundedBlock(parent: THREE.Object3D, surface: THREE.Material, size: number[], position: number[], radius: number) {
    const [width, height, depth] = size;
    const key = [...size, radius].join(':');
    let geometry = roundedBoxes.get(key);
    if (!geometry) {
      geometry = new RoundedBoxGeometry(width, height, depth, 2, radius);
      roundedBoxes.set(key, geometry);
    }
    const object = mesh(geometry, surface, parent);
    object.position.set(position[0], position[1], position[2]);
    return object;
  }

  const signHeight = 0.112;
  function label(text: string, background: string, sign?: {width: number; twoLines: boolean}) {
    const image = document.createElement('canvas');
    image.height = sign ? 128 : 512;
    image.width = sign ? Math.round(image.height * sign.width / signHeight) : image.height;
    const textWidth = image.width - (sign ? 32 : 72);
    const context = image.getContext('2d')!;
    if (!sign) {
      context.fillStyle = background;
      context.fillRect(0, 0, image.width, image.height);
    }
    context.fillStyle = sign ? '#413123' : '#fff3df';
    context.font = sign ? '600 49px system-ui' : '700 44px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const words = text.split(' ');
    let lines: string[] = [];
    if (sign) {
      lines = [text];
      if (words.length > 1 && (sign.twoLines || context.measureText(text).width > textWidth)) {
        let shortestWidth = Infinity;
        for (let split = 1; split < words.length; split++) {
          const candidate = [words.slice(0, split).join(' '), words.slice(split).join(' ')];
          const width = Math.max(...candidate.map(line => context.measureText(line).width));
          if (width < shortestWidth) {
            lines = candidate;
            shortestWidth = width;
          }
        }
      }
    } else {
      let line = '';
      for (const word of words) {
        const next = line ? line + ' ' + word : word;
        if (line && context.measureText(next).width > textWidth) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      }
      lines.push(line);
    }
    lines.forEach((value, index) => {
      context.fillText(value, image.width / 2, image.height / 2 + (index - (lines.length - 1) / 2) * 54, textWidth);
    });
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.add(texture);
    return texture;
  }

  const windowRadius = Math.max(4.52, ringRadius + rack.depth + 0.35);
  const floor = mesh(new THREE.CircleGeometry(windowRadius + 0.1, 96), material(0xcbbdb3, 0.88), scene);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const innerRing = 0.963;
  const outerRing = 0.99;
  const ringEdge = material(0x9c8064);
  const ringInlay = material(0xc7a885, 0.72);
  for (const [inner, outer, surface] of [
    [innerRing, innerRing + 0.004, ringEdge],
    [innerRing + 0.004, outerRing - 0.004, ringInlay],
    [outerRing - 0.004, outerRing, ringEdge],
  ] as const) {
    const ring = mesh(new THREE.RingGeometry(inner, outer, 128), surface, scene);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
  }

  const {radius: stoneRadius, height: stoneHeight} = pedestal;
  const stoneProfile = [
    [0, 0], [stoneRadius - 0.018, 0], [stoneRadius - 0.006, 0.004],
    [stoneRadius, 0.014], [stoneRadius, stoneHeight - 0.019],
    [stoneRadius - 0.003, stoneHeight - 0.009], [stoneRadius - 0.01, stoneHeight - 0.002],
    [stoneRadius - 0.02, stoneHeight], [0, stoneHeight],
  ].map(([radius, height]) => new THREE.Vector2(radius, height));
  const stone = mesh(new THREE.LatheGeometry(stoneProfile, 96), material(0xead9ca, 0.91), scene);
  stone.castShadow = true;
  stone.receiveShadow = true;

  const frameMaterial = material(0x938675, 0.68);
  const windowHeight = 5.9;
  const ceilingMaterial = new THREE.MeshBasicMaterial({color: 0xf2e9df});
  materials.add(ceilingMaterial);
  const ceiling = mesh(new THREE.CircleGeometry(windowRadius + 0.04, 108), ceilingMaterial, scene);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = windowHeight;
  const bottomRail = mesh(new THREE.CylinderGeometry(windowRadius, windowRadius, 0.064, 108, 1, true), frameMaterial, scene);
  const topRail = mesh(new THREE.CylinderGeometry(windowRadius, windowRadius, 0.1, 108, 1, true), frameMaterial, scene);
  frameMaterial.side = THREE.DoubleSide;
  bottomRail.position.y = 0.035;
  topRail.position.y = windowHeight;
  for (let index = 0; index < shelves.length; index++) {
    const shelf = shelves[index];
    const next = shelves[(index + 1) % shelves.length];
    const rightEdge = shelf.angle + Math.atan(rackWidth(shelf.columns) / (2 * ringRadius));
    const nextAngle = index + 1 === shelves.length ? next.angle + 2 * Math.PI : next.angle;
    const leftEdge = nextAngle - Math.atan(rackWidth(next.columns) / (2 * ringRadius));
    const angle = (rightEdge + leftEdge) / 2;
    const mullion = roundedBlock(scene, frameMaterial, [0.048, windowHeight, 0.075],
      [Math.sin(angle) * windowRadius, windowHeight / 2, -Math.cos(angle) * windowRadius], 0.006);
    mullion.rotation.y = -angle;
  }

  // Mirroring a second copy preserves the garden proportions and closes the wrap.
  const gardenRadius = windowRadius + 0.13;
  const gardenMaterial = new THREE.MeshBasicMaterial({color: 0xb2b895, side: THREE.BackSide});
  materials.add(gardenMaterial);
  const garden = mesh(new THREE.CylinderGeometry(gardenRadius, gardenRadius, windowHeight + 0.5, 108, 1, true), gardenMaterial, scene);
  garden.position.y = windowHeight / 2;
  const glazing = new THREE.MeshBasicMaterial({
    color: 0xdfcfe9, side: THREE.BackSide, transparent: true, opacity: 0.17, depthWrite: false,
  });
  materials.add(glazing);
  const glass = mesh(new THREE.CylinderGeometry(windowRadius + 0.02, windowRadius + 0.02, windowHeight, 108, 1, true), glazing, scene);
  glass.position.y = windowHeight / 2;
  const gardenTexture = new THREE.TextureLoader().load(
    `${process.env.PUBLIC_URL}/gallery-garden.jpg`,
    texture => {
      if (disposed) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.MirroredRepeatWrapping;
      texture.repeat.x = 2;
      gardenMaterial.map = texture;
      gardenMaterial.color.setHex(0xffffff);
      gardenMaterial.needsUpdate = true;
      renderSoon();
    },
    undefined,
    () => { /* The solid backdrop remains visible if the image fails to load. */ },
  );
  textures.add(gardenTexture);

  const light = new THREE.DirectionalLight(0xfff1e6, 1.35);
  light.position.set(-2.6, 5.5, 3.2);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.radius = 4;
  Object.assign(light.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 14});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.normalBias = 0.025;
  scene.add(new THREE.HemisphereLight(0xfffaf4, 0xd1c2b7, 2.9), light);

  const wood = material(0xf7ece3);
  const trim = material(0xfbf1e9, 0.82);
  const back = material(0xe6d2c2);
  const plaque = material(0xfaf0e6, 0.78);
  const interiorDim = new THREE.Color(0x514234);
  const interiorLit = new THREE.Color(0x81664d);
  const lampDim = new THREE.Color(0x64523f);
  const lampLit = new THREE.Color(0xffdfa3);
  const lampGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.01, 24);
  const lightImage = document.createElement('canvas');
  lightImage.width = lightImage.height = 128;
  const lightContext = lightImage.getContext('2d')!;
  const falloff = lightContext.createRadialGradient(64, 7, 4, 64, 7, 110);
  falloff.addColorStop(0, '#ffffff');
  falloff.addColorStop(0.35, '#adadad');
  falloff.addColorStop(0.7, '#525252');
  falloff.addColorStop(1, '#000000');
  lightContext.fillStyle = falloff;
  lightContext.fillRect(0, 0, 128, 128);
  const rearLight = new THREE.CanvasTexture(lightImage);
  rearLight.colorSpace = THREE.SRGBColorSpace;
  textures.add(rearLight);

  shelves.forEach(shelf => {
    const {columns} = shelf;
    const width = rackWidth(columns);
    const group = new THREE.Group();
    group.position.set(Math.sin(shelf.angle) * ringRadius, 0, -Math.cos(shelf.angle) * ringRadius);
    group.rotation.y = -shelf.angle;
    scene.add(group);

    function structure(surface: THREE.Material, size: number[], position: number[], radius = 0) {
      const part = radius ? roundedBlock(group, surface, size, position, radius) : block(group, surface, size, position);
      part.castShadow = true;
      part.receiveShadow = true;
      occluders.push(part);
    }
    structure(wood, [width, rack.plinth, rack.depth], [0, rack.plinth / 2, -rack.depth / 2], 0.006);
    structure(trim, [width + 0.04, 0.046, rack.depth + 0.032], [0, 0.024, -rack.depth / 2], 0.008);
    structure(back, [width, shelfHeight, 0.05], [0, shelfHeight / 2, -rack.depth + 0.025]);
    const cellPitch = rack.clearOpening + rack.divider;
    const top = shelfHeight - rack.header;
    const panelHeight = top - rack.lowerOpening;
    for (let index = 0; index <= columns; index++) {
      const x = (index - columns / 2) * cellPitch;
      structure(wood, [rack.divider, panelHeight, rack.depth], [x, rack.lowerOpening + panelHeight / 2, -rack.depth / 2], 0.003);
    }
    for (let level = 0; level <= rack.levels; level++) {
      const boardY = rack.lowerOpening + level * rack.levelPitch - rack.board / 2;
      structure(wood, [width, rack.board, rack.depth], [0, boardY, -rack.depth / 2], 0.004);
    }
    for (let slot = 0; slot < rack.levels * columns; slot++) {
      const {x, bottom} = slotPosition(slot, columns);
      const opening = rack.clearOpening;
      const interiorDepth = rack.depth - 0.053;
      const interior = material(interiorDim);
      interior.emissive.setHex(0xeab475);
      interior.emissiveIntensity = 0;
      const rear = material(interiorDim);
      rear.emissive.setHex(0xffbb72);
      rear.emissiveMap = rearLight;
      rear.emissiveIntensity = 0;
      const lining = 0.002;
      const middle = bottom + opening / 2;
      const depthCentre = -interiorDepth / 2;
      block(group, rear, [opening, opening, lining], [x, middle, -interiorDepth]).receiveShadow = true;
      for (const edge of [-1, 1]) {
        block(group, interior, [opening, lining, interiorDepth],
          [x, middle + edge * (opening - lining) / 2, depthCentre]).receiveShadow = true;
        block(group, interior, [lining, opening, interiorDepth],
          [x + edge * (opening - lining) / 2, middle, depthCentre]).receiveShadow = true;
      }
      const lamp = material(lampDim);
      lamp.emissive.copy(lampLit);
      lamp.emissiveIntensity = 0;
      mesh(lampGeometry, lamp, group).position.set(x, bottom + opening - 0.006, -0.055);
      compartments.set(slotKey(shelf.id, slot), {lamp, interior, rear, level: 0, target: 0});
    }
    const signY = top + rack.header / 2;
    const signWidth = Math.min(width - 0.1, 1.45);
    structure(wood, [width, rack.header, rack.depth], [0, signY, -rack.depth / 2], 0.005);
    structure(trim, [width + 0.04, 0.035, rack.depth + 0.04], [0, shelfHeight - 0.013, -rack.depth / 2], 0.008);
    roundedBlock(group, plaque, [signWidth + 0.045, 0.123, 0.028], [0, signY, 0.013], 0.012).castShadow = true;
    const sign = material(0xffffff);
    sign.map = label(shelf.name, '', {width: signWidth, twoLines: columns <= 2});
    sign.alphaTest = 0.2;
    const signMesh = mesh(new THREE.PlaneGeometry(signWidth, signHeight), sign, group);
    signMesh.position.set(0, signY, 0.028);
  });
  scene.updateMatrixWorld(true);

  shelves.forEach(shelf => {
    const orientation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -shelf.angle);
    const front = new THREE.Vector3(Math.sin(shelf.angle) * ringRadius, 0, -Math.cos(shelf.angle) * ringRadius);
    shelf.games.forEach((game, slot) => {
      const {x, bottom} = slotPosition(slot, shelf.columns);
      const color = boxColor(game.id);
      const face = material(0xffffff);
      face.map = label(game.name, color);
      const side = material(color);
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
      const key = slotKey(shelf.id, slot);
      const placement: DisplayBox = {
        game, shelfId: shelf.id, compartment: compartments.get(key)!, mesh: box, home, facing: -shelf.angle,
        homeScale: box.scale.clone(), cover, coverReady: false, brightness: 1,
      };
      boxes.set(key, placement);
      rayTargets.set(box, placement);
    });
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
      placement.home.y += (size.height - placement.homeScale.y) / 2;
      placement.homeScale.set(size.width, size.height, boxSize.depth);
      returnHome(placement);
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
  const browseHeight = shelfHeight / 2 + 0.14;
  const browsePitch = Math.atan2(shelfHeight / 2 - browseHeight, ringRadius);
  let pitch = browsePitch;
  let targetPitch = browsePitch;
  let displayed: DisplayBox | null = null;
  let closing = false;
  let hitSwitch: {outgoing: DisplayBox; elapsed: number; initialProgress: number;
    initialYaw: number; initialPitch: number; lateral: THREE.Vector3} | null = null;
  let focus = 0;
  let activeShelf = shelves.find(shelf => shelf.angle === 0)!;
  const shelfFieldOfView = () => {
    const neighbors = ([-1, 1] as const).map(direction => {
      const shelf = adjacentShelf(shelves, activeShelf.id, direction);
      return {angle: shortestTurn(activeShelf.angle, shelf.angle), columns: shelf.columns};
    });
    return cameraFieldOfView(camera.aspect, ringRadius, activeShelf.columns, neighbors);
  };
  let fieldOfView = shelfFieldOfView();
  let browseFov = fieldOfView.browse;
  let frame = 0;
  let previousTime = 0;
  const look = new THREE.Vector3();
  const destination = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const coverCentre = new THREE.Vector3();
  const faceNormal = new THREE.Vector3();
  const coverRay = new THREE.Raycaster();

  function moveBox(placement: DisplayBox, progress: number, lateral?: THREE.Vector3, lateralProgress = 0) {
    const {mesh: body, facing} = placement;
    const arc = Math.sin(progress * Math.PI);
    const scale = THREE.MathUtils.lerp(1, detailBox.scale, THREE.MathUtils.smoothstep(progress, 0.4, 1));
    body.scale.copy(placement.homeScale).multiplyScalar(scale);
    destination.set(0, pedestal.height + body.scale.y / 2 + 0.002, 0);
    body.position.lerpVectors(placement.home, destination, progress);
    body.position.y += arc * 0.39;
    if (lateral) body.position.addScaledVector(lateral, lateralProgress);
    body.rotation.y = facing + shortestTurn(facing, -yaw + detailBox.yaw) * progress;
  }

  function draw(time: number) {
    frame = 0;
    const elapsed = previousTime ? Math.min(0.04, (time - previousTime) / 1000) : 1 / 60;
    previousTime = time;
    const instant = reducedMotion.matches;
    const focusTarget = displayed && !closing ? 1 : 0;
    let returningProgress = 0;
    if (hitSwitch) {
      hitSwitch.elapsed += elapsed;
      focus = instant ? 1 : Math.min(hitSwitch.elapsed / 1.2, 1);
      const blend = THREE.MathUtils.smoothstep(focus, 0, 1);
      yaw = THREE.MathUtils.lerp(hitSwitch.initialYaw, targetYaw, blend);
      pitch = THREE.MathUtils.lerp(hitSwitch.initialPitch, targetPitch, blend);
      returningProgress = hitSwitch.initialProgress * (1 - blend);
    } else {
      yaw = instant ? targetYaw : THREE.MathUtils.damp(yaw, targetYaw, 15, elapsed);
      pitch = instant ? targetPitch : THREE.MathUtils.damp(pitch, targetPitch, 15, elapsed);
      focus = instant ? focusTarget : THREE.MathUtils.clamp(focus + Math.sign(focusTarget - focus) * elapsed / 0.82, 0, 1);
      if (Math.abs(focus - focusTarget) < 0.025) focus = focusTarget;
    }
    const cameraTurning = Math.abs(yaw - targetYaw) > 0.001 || Math.abs(pitch - targetPitch) > 0.001;
    const progress = THREE.MathUtils.smoothstep(focus, 0, 1);
    const lateralProgress = Math.sin(progress * Math.PI);
    const cameraProgress = hitSwitch
      ? Math.max(0, returningProgress + progress - 0.48 * lateralProgress)
      : progress;
    direction.set(Math.sin(yaw), 0, -Math.cos(yaw));
    browseFov = instant || Math.abs(browseFov - fieldOfView.browse) < 0.01
      ? fieldOfView.browse : THREE.MathUtils.damp(browseFov, fieldOfView.browse, 12, elapsed);
    const fov = THREE.MathUtils.lerp(browseFov, fieldOfView.detail, cameraProgress);
    if (fov !== camera.fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(direction).multiplyScalar(-detailCamera.distance * cameraProgress);
    camera.position.y = THREE.MathUtils.lerp(browseHeight, detailCamera.height, cameraProgress);
    look.copy(camera.position).add(direction);
    look.y += Math.tan(THREE.MathUtils.lerp(pitch, detailCamera.pitch, cameraProgress));
    camera.lookAt(look);

    if (displayed) {
      moveBox(displayed, progress, hitSwitch?.lateral, lateralProgress);
      if (closing && focus === 0) {
        returnHome(displayed);
        displayed = null;
        closing = false;
        events.select(null);
      }
    }
    if (hitSwitch) {
      moveBox(hitSwitch.outgoing, returningProgress, hitSwitch.lateral, -lateralProgress);
      if (focus === 1) {
        returnHome(hitSwitch.outgoing);
        hitSwitch = null;
        events.switching(false);
      }
    }
    let lightingChanging = false;
    compartments.forEach(compartment => {
      const {level, target, lamp, interior, rear} = compartment;
      if (level === target) return;
      const next = instant ? target : THREE.MathUtils.damp(level, target, 12, elapsed);
      compartment.level = Math.abs(next - target) < 0.003 ? target : next;
      lightingChanging ||= compartment.level !== target;
      interior.color.lerpColors(interiorDim, interiorLit, compartment.level);
      interior.emissiveIntensity = 0.08 * compartment.level;
      rear.color.copy(interior.color);
      rear.emissiveIntensity = 0.76 * compartment.level;
      lamp.color.lerpColors(lampDim, lampLit, compartment.level);
      lamp.emissiveIntensity = 0.75 * compartment.level;
    });
    boxes.forEach(placement => {
      const boxProgress = placement === displayed ? progress : placement === hitSwitch?.outgoing ? returningProgress : 0;
      const lightLevel = THREE.MathUtils.lerp(placement.compartment.level, 1, boxProgress);
      const brightness = THREE.MathUtils.lerp(0.56, 1, lightLevel);
      if (brightness === placement.brightness) return;
      placement.brightness = brightness;
      placement.cover.element.style.filter = brightness === 1 ? '' : `brightness(${brightness})`;
      placement.mesh.material[0].color.set(boxColor(placement.game.id)).multiplyScalar(brightness ** 2);
      placement.mesh.material[4].color.setScalar(brightness ** 2);
    });
    renderer.render(scene, camera);
    boxes.forEach(placement => {
      placement.cover.visible = placement.coverReady && placement !== displayed && placement !== hitSwitch?.outgoing;
    });
    const foregroundBoxes = [displayed, hitSwitch?.outgoing];
    foregroundCovers.forEach(({cover: focusCover, image: focusImage}, index) => {
      const placement = foregroundBoxes[index];
      focusCover.visible = false;
      cutouts[index].setAttribute('points', placement ? coverCutout(placement.mesh, camera) : '');
      if (!placement?.coverReady) return;
      const {cover, mesh: body} = placement;
      cover.getWorldPosition(coverCentre);
      faceNormal.set(Math.sin(body.rotation.y), 0, Math.cos(body.rotation.y));
      look.subVectors(coverCentre, camera.position);
      const distance = look.length();
      if (faceNormal.dot(look) >= 0) return;
      coverRay.set(camera.position, look.normalize());
      coverRay.far = distance;
      const otherBox = foregroundBoxes[1 - index]?.mesh;
      const visible = coverRay.intersectObjects(occluders, false).length === 0
        && (!otherBox || coverRay.intersectObject(otherBox, false).length === 0);
      if (visible) {
        cover.matrixWorld.decompose(focusCover.position, focusCover.quaternion, focusCover.scale);
        const source = (cover.element as HTMLImageElement).src;
        if (focusImage.src !== source) focusImage.src = source;
        focusImage.style.filter = cover.element.style.filter;
        focusCover.visible = true;
      }
    });
    coverLayer.domElement.style.maskImage = displayed ? `url("#${mask.id}")` : 'none';
    coverLayer.render(scene, camera);
    foreground.render(foregroundScene, camera);
    if (hitSwitch || lightingChanging || focus !== focusTarget || cameraTurning || browseFov !== fieldOfView.browse) {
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
    fieldOfView = shelfFieldOfView();
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
    coverLayer.setSize(clientWidth, clientHeight);
    foreground.setSize(clientWidth, clientHeight);
    renderSoon();
  }

  function aim(angle: number, elevation: number) {
    targetYaw = angle;
    targetPitch = elevation;
    const distance = (shelf: PrototypeShelf) => Math.abs(shortestTurn(angle, shelf.angle))
      - Math.atan(rackWidth(shelf.columns) / (2 * ringRadius));
    const next = shelves.reduce((closest, shelf) => distance(shelf) < distance(closest) ? shelf : closest);
    if (activeShelf !== next) {
      activeShelf = next;
      fieldOfView = shelfFieldOfView();
      events.face(next.id);
    }
    renderSoon();
  }

  function turnTo(angle: number) {
    if (hitSwitch || (displayed && !closing)) return;
    aim(angle, browsePitch);
  }

  function aimAtBox(placement: DisplayBox) {
    const {x, y, z} = placement.home;
    const angle = Math.atan2(x, -z);
    aim(yaw + shortestTurn(yaw, angle), Math.atan2(y - browseHeight, Math.hypot(x, z)));
  }

  function aimAtDisplayShelf(placement: DisplayBox) {
    aim(yaw + shortestTurn(yaw, -placement.facing), browsePitch);
  }

  function faceShelf(shelfId: ShelfId) {
    const angle = shelves.find(entry => entry.id === shelfId)!.angle;
    turnTo(targetYaw + shortestTurn(targetYaw, angle));
  }

  function returnHome(placement: DisplayBox) {
    placement.mesh.position.copy(placement.home);
    placement.mesh.scale.copy(placement.homeScale);
    placement.mesh.rotation.y = placement.facing;
  }

  function show(placement: DisplayBox) {
    displayed = placement;
    events.select(placement.game);
    loadDetailCover(placement);
    renderSoon();
  }

  function open(placement: DisplayBox) {
    if (displayed || hitSwitch) return;
    aimAtDisplayShelf(placement);
    show(placement);
  }

  function openSlot(key: string) {
    const placement = boxes.get(key);
    if (placement) open(placement);
  }

  function close() {
    if (!displayed || closing || hitSwitch) return;
    closing = true;
    if (displayed.shelfId !== activeShelf.id) faceShelf(displayed.shelfId);
    else targetPitch = browsePitch;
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
    if (displayed || hitSwitch || !event.isPrimary || event.button !== 0) return;
    drag = {id: event.pointerId, x: event.clientX, startYaw: targetYaw, moved: false};
    canvas.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) {
      canvas.style.cursor = !displayed && !hitSwitch && hit(event) ? 'pointer' : 'grab';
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
    if (displayed || hitSwitch || event.ctrlKey) return;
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
    setLitSlots(slots: ReadonlySet<string>) {
      compartments.forEach((compartment, key) => {
        compartment.target = slots.has(key) ? 1 : 0;
      });
      renderSoon();
    },
    lookAtSlot(key: string) {
      const placement = boxes.get(key);
      if (placement && !displayed && !hitSwitch) aimAtBox(placement);
    },
    replaceSlot(key: string) {
      const placement = boxes.get(key);
      if (!placement || !displayed || closing || hitSwitch || displayed === placement) return;
      aimAtDisplayShelf(placement);
      if (reducedMotion.matches) {
        returnHome(displayed);
        show(placement);
        return;
      }
      const midYaw = (yaw + targetYaw) / 2;
      const lateral = new THREE.Vector3(Math.cos(midYaw), 0, Math.sin(midYaw));
      const separation = lateral.dot(new THREE.Vector3().subVectors(placement.home, displayed.home));
      lateral.multiplyScalar(separation < 0 ? -0.27 : 0.27);
      hitSwitch = {
        outgoing: displayed, elapsed: 0, initialProgress: THREE.MathUtils.smoothstep(focus, 0, 1),
        initialYaw: yaw, initialPitch: pitch, lateral,
      };
      events.switching(true);
      show(placement);
    },
    step: (direction: -1 | 1) => faceShelf(adjacentShelf(shelves, activeShelf.id, direction).id),
    face: faceShelf,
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
      maskDefinitions.remove();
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
        if (corner.clone().applyMatrix4(camera.matrixWorldInverse).z >= -camera.near) return '';
        corner.project(camera);
        screen.push(new THREE.Vector2((corner.x + 1) / 2, (1 - corner.y) / 2));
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
  return outline.map(({x, y}) => `${x.toFixed(5)},${y.toFixed(5)}`).join(' ');
}
